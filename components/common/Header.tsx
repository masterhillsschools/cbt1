import React, { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import Button from './Button';
import { Role } from '../../types';
import ProfileModal from './ProfileModal';
import { useSchool } from '../../context/SchoolContext';
import { useTheme } from '../../context/ThemeContext';

const ThemeToggleButton: React.FC = () => {
    const { theme, toggleTheme } = useTheme();

    return (
        <button
            onClick={toggleTheme}
            className="p-2 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 dark:focus:ring-offset-gray-800"
            aria-label="Toggle theme"
        >
            {theme === 'light' ? (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
            ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
            )}
        </button>
    );
};

const Header: React.FC = () => {
  const { user, logout } = useAuth();
  const { school } = useSchool();
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  const isAdmin = user?.role === Role.ADMIN;

  const handleProfileClick = () => {
    if (isAdmin) {
      setIsProfileModalOpen(true);
    }
  };

  return (
    <>
      <header className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-md shadow-lg border-b-2 border-primary-500/50 sticky top-0 z-30">
        <div className="container mx-auto px-4 py-3 flex justify-between items-center">
          <div className="flex items-center space-x-4">
            {school?.logoUrl && <img src={school.logoUrl} alt={`${school.name} logo`} className="h-10 w-auto object-contain" />}
            <h1 className="text-xl font-bold text-gray-800 dark:text-white">{school?.name || 'CBT'}</h1>
          </div>
          {user && (
            <div className="flex items-center space-x-4">
               <ThemeToggleButton />
               <button
                onClick={handleProfileClick}
                disabled={!isAdmin}
                className={`flex items-center space-x-4 rounded-lg p-1 -m-1 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-800 focus:ring-primary-500 ${isAdmin ? 'cursor-pointer' : 'cursor-default'}`}
                title={isAdmin ? 'Edit your profile' : ''}
              >
                <span className="text-gray-600 dark:text-gray-300">Welcome, {user.name} ({user.role})</span>
                <img 
                  src={user.profilePhotoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=4f46e5&color=fff`} 
                  alt={user.name}
                  className="w-9 h-9 rounded-full object-cover ring-2 ring-offset-2 ring-offset-white dark:ring-offset-gray-800 ring-primary-500"
                />
              </button>
              <Button onClick={logout} size="sm" variant="secondary">
                Logout
              </Button>
            </div>
          )}
        </div>
      </header>
      {isProfileModalOpen && user && (
        <ProfileModal user={user} onClose={() => setIsProfileModalOpen(false)} />
      )}
    </>
  );
};

export default Header;