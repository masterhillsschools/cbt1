
import React, { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useSchool } from '../../context/SchoolContext';
import { useTheme } from '../../context/ThemeContext';
import Button from './Button';
import ProfileModal from './ProfileModal';
import Logo from './Logo';

const Header: React.FC = () => {
    const { user, logout } = useAuth();
    const { school } = useSchool();
    const { theme, toggleTheme } = useTheme();
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    if (!user || !school) {
        return null;
    }

    return (
        <header className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-md shadow-md sticky top-0 z-30 border-b border-white/20 dark:border-gray-700/40">
            {isProfileModalOpen && <ProfileModal user={user} onClose={() => setIsProfileModalOpen(false)} />}
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    {/* School Info */}
                    <div className="flex items-center space-x-4">
                        <img src={school.logoUrl} alt={`${school.name} logo`} className="h-10 w-auto" />
                        <div>
                             <h1 className="text-lg font-bold text-gray-800 dark:text-gray-100 hidden sm:block">{school.name}</h1>
                             <p className="text-xs text-gray-500 dark:text-gray-400 hidden sm:block">Exam Portal</p>
                        </div>
                    </div>

                    {/* User Info & Actions */}
                    <div className="flex items-center space-x-4">
                        <button onClick={toggleTheme} className="p-2 rounded-full text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700 dark:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500">
                            {theme === 'dark' ? (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                            ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
                            )}
                        </button>
                        <div className="relative">
                            <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="flex items-center space-x-2">
                                <span className="font-medium text-right hidden md:inline">{user.name}</span>
                                <img src={user.profilePhotoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=4f46e5&color=fff`} alt={user.name} className="w-10 h-10 rounded-full object-cover ring-2 ring-primary-500/50" />
                            </button>
                            {isMenuOpen && (
                                <div className="origin-top-right absolute right-0 mt-2 w-48 rounded-md shadow-lg py-1 bg-white dark:bg-gray-800 ring-1 ring-black ring-opacity-5 focus:outline-none animate-fade-in-fast">
                                    <div className="px-4 py-3 border-b dark:border-gray-700">
                                        <p className="text-sm font-medium truncate">{user.name}</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user.username}</p>
                                    </div>
                                    <button onClick={() => { setIsProfileModalOpen(true); setIsMenuOpen(false); }} className="w-full text-left block px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700">
                                        Edit Profile
                                    </button>
                                    <button onClick={logout} className="w-full text-left block px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/50">
                                        Logout
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </header>
    );
};

export default Header;