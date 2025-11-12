import React, { createContext, useState, useEffect, useCallback, ReactNode, useContext } from 'react';
import { api } from '../services/api';
import { School } from '../types';

interface SchoolContextType {
  school: School | null;
  updateSchool: (data: Partial<Omit<School, 'name'>>) => Promise<void>;
  clearSchool: () => void;
  isLoading: boolean;
}

const SchoolContext = createContext<SchoolContextType | undefined>(undefined);

export const SchoolProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [school, setSchoolState] = useState<School | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const initializeSchool = async () => {
      try {
        const schoolData = await api.getSchool();
        setSchoolState(schoolData);
      } catch (e) {
        console.error("Failed to load school data", e);
      } finally {
        setIsLoading(false);
      }
    };
    
    setIsLoading(true);
    initializeSchool();
  }, []);
  
  const updateSchool = useCallback(async (data: Partial<Omit<School, 'name'>>) => {
      const updatedSchoolData = await api.updateSchool(data);
      setSchoolState(updatedSchoolData);
  }, []);
  
  const clearSchool = useCallback(() => {
    // This is used for the hard reset functionality.
    // It will clear the state, and the AuthProvider will handle logging out the user
    // and effectively forcing a page reload/re-initialization.
    setSchoolState(null);
  }, []);

  const value = { school, isLoading, updateSchool, clearSchool };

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