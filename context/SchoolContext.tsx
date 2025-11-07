import React, { createContext, useState, useEffect, useCallback, ReactNode, useContext } from 'react';
import { api } from '../services/api';
import { School } from '../types';

interface SchoolContextType {
  school: School | null;
  setSchool: (school: School) => void;
  updateSchool: (data: Partial<Omit<School, 'name'>>) => void;
  clearSchool: () => void;
  isLoading: boolean;
}

const SchoolContext = createContext<SchoolContextType | undefined>(undefined);

export const SchoolProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [school, setSchoolState] = useState<School | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const initializeSchool = () => {
      const persistentSchool = localStorage.getItem('school');
      if (persistentSchool) {
        try {
          const schoolData: School = JSON.parse(persistentSchool);
          setSchoolState(schoolData);
          api.setSchool(schoolData.name);
        } catch (e) {
          console.error("Failed to parse school data from localStorage", e);
          localStorage.removeItem('school');
        }
      }
      setIsLoading(false);
    };

    setIsLoading(true);
    initializeSchool();
  }, []);

  const setSchool = useCallback((schoolToSet: School) => {
    setSchoolState(schoolToSet);
    api.setSchool(schoolToSet.name);
    // Persist school selection across all sessions.
    localStorage.setItem('school', JSON.stringify(schoolToSet));
  }, []);
  
  const updateSchool = useCallback(async (data: Partial<Omit<School, 'name'>>) => {
      if (!school) return;
      
      const updatedSchoolData = await api.updateSchool(school.name, data);
      
      setSchoolState(updatedSchoolData);
      localStorage.setItem('school', JSON.stringify(updatedSchoolData));
  }, [school]);

  const clearSchool = useCallback(() => {
    setSchoolState(null);
    api.setSchool(null);
    localStorage.removeItem('school');
    // Also clear user on school change for security
    sessionStorage.removeItem('user');
    localStorage.removeItem('user');
    window.location.reload(); // Reload to reset auth state
  }, []);
  
  const value = { school, setSchool, clearSchool, isLoading, updateSchool };

  return (
    <SchoolContext.Provider value={value}>
      {children}
    </SchoolContext.Provider>
  );
};

export const useSchool = () => {
  const context = useContext(SchoolContext);
  if (context === undefined) {
    throw new Error('useSchool must be used within a SchoolProvider');
  }
  return context;
};