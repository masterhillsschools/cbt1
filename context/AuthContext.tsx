import React, { createContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { api } from '../services/api';
import { User } from '../types';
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
  const { school, isLoading: isSchoolLoading } = useSchool(); // Needed for getting user data

  useEffect(() => {
    if (isSchoolLoading) return;

    setIsLoading(true);
    // Because there's no central auth state like Firebase, we rely on what's in storage.
    // The school context is the primary driver. If school changes, user should be cleared.
    const sessionUserJson = sessionStorage.getItem('user');
    if (sessionUserJson && school) {
        try {
            const sessionUser: User = JSON.parse(sessionUserJson);
            // We'll just trust the session storage for now, as re-validating would be complex without a backend.
            // The original implementation already did this for students. We'll extend it to all roles.
            setUser(sessionUser);
        } catch (e) {
            setUser(null);
            sessionStorage.removeItem('user');
            localStorage.removeItem('user');
        }
    } else {
        // Clear user if no school or no session
        setUser(null);
        sessionStorage.removeItem('user');
        localStorage.removeItem('user');
    }
    setIsLoading(false);
  }, [school, isSchoolLoading]); // Rerun when school changes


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
      const loggedInUser = await api.login(username, password);
      setUser(loggedInUser);
      const userString = JSON.stringify(loggedInUser);
      sessionStorage.setItem('user', userString);
      if (rememberMe) {
        localStorage.setItem('user', userString);
      } else {
        localStorage.removeItem('user');
      }
    } catch (error) {
      console.error('Login failed:', error);
      setIsLoading(false); // Stop loading on error
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loginStudent = useCallback(async (admissionNumber: string, rememberMe: boolean) => {
    setIsLoading(true);
    try {
      const loggedInUser = await api.loginStudent(admissionNumber);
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
    await api.logout(); 
    setUser(null);
    sessionStorage.removeItem('user');
    localStorage.removeItem('user');
    setIsLoading(false);
  }, []);

  const value = { user, isLoading, login, logout, setUserSession, loginStudent };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};