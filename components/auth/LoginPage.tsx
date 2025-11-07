import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useSchool } from '../../context/SchoolContext';
import { api } from '../../services/api';
import { School } from '../../types';
import Button from '../common/Button';
import Input from '../common/Input';
import Spinner from '../common/Spinner';

type LoginMode = 'staff' | 'student';

const LoginPage: React.FC = () => {
    const { login, loginStudent } = useAuth();
    const { setSchool } = useSchool();
    
    const [schools, setSchools] = useState<School[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedSchoolName, setSelectedSchoolName] = useState('');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [admissionNumber, setAdmissionNumber] = useState('');
    const [rememberMe, setRememberMe] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isLoggingIn, setIsLoggingIn] = useState(false);
    const [loginMode, setLoginMode] = useState<LoginMode>('staff');

    useEffect(() => {
        const fetchSchools = async () => {
            setIsLoading(true);
            try {
                const registeredSchools = await api.getRegisteredSchools();
                setSchools(registeredSchools);
                if (registeredSchools.length > 0) {
                    setSelectedSchoolName(registeredSchools[0].name);
                }
            } catch (err) {
                setError('Could not fetch list of schools.');
            } finally {
                setIsLoading(false);
            }
        };
        fetchSchools();
    }, []);

    const handleLogin = async () => {
        setIsLoggingIn(true);
        setError(null);
        try {
            if (loginMode === 'staff') {
                await login(username, password, rememberMe);
            } else {
                await loginStudent(admissionNumber, rememberMe);
            }
        } catch (err: any) {
            setError(err.message || 'Login failed. Please check your credentials.');
        } finally {
            setIsLoggingIn(false);
        }
    };
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedSchoolName) {
            setError("Please select a school.");
            return;
        }

        const schoolToLogin = schools.find(s => s.name === selectedSchoolName);
        if (!schoolToLogin) {
            setError("Selected school not found.");
            return;
        }
        
        setSchool(schoolToLogin);
        
        // Use a timeout to ensure school context is set before login attempt
        setTimeout(handleLogin, 100);
    };

    const selectedSchool = schools.find(s => s.name === selectedSchoolName);

    const tabClasses = (mode: LoginMode) => 
        `w-full py-2.5 text-sm font-medium leading-5 rounded-lg
        focus:outline-none focus:ring-2 ring-offset-2 ring-offset-primary-400 ring-white ring-opacity-60
        ${loginMode === mode
            ? 'bg-white shadow text-primary-700'
            : 'text-blue-100 hover:bg-white/[0.12] hover:text-white'}`;
            
    return (
        <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-md w-full space-y-8 p-10 bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg shadow-xl rounded-2xl border border-white/20 dark:border-gray-700/50">
                {isLoading ? <div className="flex justify-center p-8"><Spinner size="lg" /></div> : (
                    <div className="animate-fade-in">
                        <div>
                           {selectedSchool?.logoUrl && (
                               <div className="flex justify-center mb-4">
                                   <img src={selectedSchool.logoUrl} alt={`${selectedSchool.name} logo`} className="h-16 w-auto object-contain" />
                               </div>
                           )}
                           <h2 className="text-center text-3xl font-extrabold text-gray-900 dark:text-white">
                               Welcome
                           </h2>
                        </div>
                        
                        <div className="w-full max-w-md px-2 py-4 sm:px-0">
                            <div className="flex space-x-1 rounded-xl bg-primary-900/20 p-1">
                                <button onClick={() => setLoginMode('staff')} className={tabClasses('staff')}>
                                    Staff Login
                                </button>
                                <button onClick={() => setLoginMode('student')} className={tabClasses('student')}>
                                    Student Login
                                </button>
                            </div>
                        </div>

                        <form className="mt-4 space-y-6" onSubmit={handleSubmit}>
                             {schools.length > 1 && (
                                <div>
                                    <label htmlFor="school-select" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Select School</label>
                                    <select
                                        id="school-select"
                                        value={selectedSchoolName}
                                        onChange={(e) => setSelectedSchoolName(e.target.value)}
                                        className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                        required
                                    >
                                        {schools.map(s => <option key={s.name} value={s.name}>{s.name}</option>)}
                                    </select>
                                </div>
                            )}

                            {loginMode === 'staff' ? (
                                <>
                                    <Input label="Username" id="username" value={username} onChange={(e) => setUsername(e.target.value)} required autoComplete="username" />
                                    <Input label="Password" id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
                                </>
                            ) : (
                                <Input label="Admission Number" id="admissionNumber" value={admissionNumber} onChange={(e) => setAdmissionNumber(e.target.value)} required />
                            )}
                            
                            <div className="flex items-center">
                                <input id="remember-me" name="remember-me" type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 dark:border-gray-600 rounded" />
                                <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">Remember me</label>
                            </div>
                            {error && <p className="text-sm text-red-500 text-center">{error}</p>}
                            <div>
                                <Button type="submit" className="w-full" isLoading={isLoggingIn}>Sign in</Button>
                            </div>
                        </form>
                    </div>
                )}
            </div>
        </div>
    );
};

export default LoginPage;