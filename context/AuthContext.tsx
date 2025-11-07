
import React, { createContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { api } from '../services/api';
import { User } from '../types';
import { auth } from '../services/firebase';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { useSchool } from './SchoolContext';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (username: string, password: string, rememberMe: boolean) => Promise<void>;
  loginStudent: (admissionNumber: string, rememberMe: boolean) => Promise<void>;
  logout: () => void;
  setUserSession: (user: User) => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { school } = useSchool(); // Needed for getting user data from firestore

  // Effect to listen to Firebase Auth state changes for staff
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
      setIsLoading(true);
      if (firebaseUser) { // A staff user is logged into Firebase
        if (school) { // We need school context to fetch their data
            try {
              const username = firebaseUser.email?.split('@')[0];
              if (username) {
                const appUser = await api.getUserByUsername(username);
                if (appUser) {
                  setUser(appUser);
                } else {
                  // Mismatch between Auth and DB, sign out.
                  await api.logout();
                  setUser(null);
                }
              }
            } catch (error) {
                console.error("Error fetching user data from Firestore:", error);
                await api.logout();
                setUser(null);
            }
        }
        // If there's a firebaseUser but no school, we can't do anything yet.
        // The effect will re-run when school is set.
      } else { // No staff user logged into Firebase. Check for a student session.
        const sessionUserJson = sessionStorage.getItem('user');
        if (sessionUserJson) {
            const sessionUser: User = JSON.parse(sessionUserJson);
            if (sessionUser.role === 'student') {
                setUser(sessionUser); // Restore student session
            } else {
                // Was a staff session that is now logged out
                setUser(null);
                sessionStorage.removeItem('user');
                localStorage.removeItem('user');
            }
        } else {
          setUser(null); // No one is logged in
        }
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [school]); // Rerun when school changes


  const setUserSession = useCallback((userToSet: User) => {
    setUser(userToSet);
    const userString = JSON.stringify(userToSet);
    sessionStorage.setItem('user', userString);
    if (localStorage.getItem('user')) {
        localStorage.setItem('user', userString);
    }
  }, []);

  const login = useCallback(async (username: string, password: string, rememberMe: boolean) => {
    setIsLoading(true);
    try {
      // api.login will sign in with Firebase, which triggers onAuthStateChanged listener
      const loggedInUser = await api.login(username, password);
      if (rememberMe) {
        // This is mainly for remembering the user across browser sessions for the listener to pick up.
        localStorage.setItem('user', JSON.stringify(loggedInUser));
      } else {
        localStorage.removeItem('user');
      }
      // Set session storage for quicker reloads within the same session
      sessionStorage.setItem('user', JSON.stringify(loggedInUser));
    } catch (error) {
      console.error('Login failed:', error);
      setIsLoading(false); // Stop loading on error
      throw error;
    }
    // The onAuthStateChanged listener will handle setting the user and final loading state.
  }, []);

  const loginStudent = useCallback(async (admissionNumber: string, rememberMe: boolean) => {
    setIsLoading(true);
    try {
      const loggedInUser = await api.loginStudent(admissionNumber);
      // Student login doesn't use Firebase Auth, so we manage state manually.
      setUser(loggedInUser);
      const userString = JSON.stringify(loggedInUser);
      sessionStorage.setItem('user', userString);
      if (rememberMe) {
        localStorage.setItem('user', userString);
      } else {
        localStorage.removeItem('user');
      }
    } catch (error) {
      console.error('Student login failed:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setIsLoading(true);
    // api.logout signs out of Firebase, which triggers onAuthStateChanged for staff
    await api.logout(); 
    // Manually clear everything for students and for instant UI update
    setUser(null);
    sessionStorage.removeItem('user');
    localStorage.removeItem('user');
    // Listener will set loading to false.
  }, []);

  const value = { user, isLoading, login, logout, setUserSession, loginStudent };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
