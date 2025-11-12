
import React, { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useSchool } from '../../context/SchoolContext';
import Button from '../common/Button';
import Input from '../common/Input';
import Logo from '../common/Logo';
import Spinner from '../common/Spinner';
import { useToast } from '../../hooks/useToast';

type LoginView = 'staff' | 'student';

const LoginPage: React.FC = () => {
    const { login, loginStudent } = useAuth();
    const { school, isLoading: isSchoolLoading } = useSchool();
    const { addToast } = useToast();

    const [isLoading, setIsLoading] = useState(false);
    const [view, setView] = useState<LoginView>('staff');

    // Staff form state
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [rememberMe, setRememberMe] = useState(false);

    // Student form state
    const [admissionNumber, setAdmissionNumber] = useState('');
    const [rememberStudent, setRememberStudent] = useState(false);
    
    const handleStaffLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            await login(username, password, rememberMe);
            addToast({id: 'login-ok', type: 'success', title: 'Login Successful', message: 'Welcome back!'});
        } catch (err: any) {
            addToast({id: 'login-err', type: 'error', title: 'Login Failed', message: err.message || 'Invalid username or password.'});
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleStudentLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            await loginStudent(admissionNumber, rememberStudent);
             addToast({id: 'login-stud-ok', type: 'success', title: 'Login Successful', message: 'Welcome!'});
        } catch (err: any) {
            addToast({id: 'login-stud-err', type: 'error', title: 'Login Failed', message: err.message || 'Invalid admission number.'});
        } finally {
            setIsLoading(false);
        }
    };
    
    const TabButton: React.FC<{
        loginView: LoginView;
        label: string;
    }> = ({ loginView, label }) => (
        <button
            type="button"
            onClick={() => setView(loginView)}
            className={`w-full py-2.5 text-sm font-medium leading-5 rounded-lg transition-colors
                ${view === loginView ? 'bg-primary-600 text-white shadow' : 'text-gray-700 hover:bg-white/50 dark:text-gray-300 dark:hover:bg-gray-900/50'}`
            }
        >
            {label}
        </button>
    );


    return (
        <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-md w-full space-y-8 p-10 bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg shadow-xl rounded-2xl border border-white/20 dark:border-gray-700/50 animate-fade-in">
                <div className="text-center">
                    <div className="flex justify-center">
                        {isSchoolLoading ? <Spinner /> : school?.logoUrl ? <img src={school.logoUrl} alt="logo" className="h-12 w-auto" /> : <Logo className="h-12 w-auto" />}
                    </div>
                    <h2 className="mt-6 text-3xl font-extrabold text-gray-900 dark:text-white uppercase">
                        {school?.name} Examination
                    </h2>
                     <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                        Sign in to your account
                    </p>
                </div>
                
                <form className="space-y-6">
                    <div className="flex space-x-1 rounded-xl bg-gray-200/70 dark:bg-gray-900/70 p-1">
                        <TabButton loginView="staff" label="Staff Login" />
                        <TabButton loginView="student" label="Student Login" />
                    </div>

                    {view === 'staff' ? (
                        <div className="space-y-4 animate-fade-in-fast" onSubmit={handleStaffLogin}>
                            <Input label="Username" id="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
                            <Input label="Password" id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                            <div className="flex items-center justify-between">
                                <div className="flex items-center">
                                    <input id="remember-me" name="remember-me" type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded" />
                                    <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-900 dark:text-gray-300">Remember me</label>
                                </div>
                            </div>
                            <Button type="submit" className="w-full" isLoading={isLoading} onClick={handleStaffLogin}>Sign in</Button>
                        </div>
                    ) : (
                        <div className="space-y-4 animate-fade-in-fast" onSubmit={handleStudentLogin}>
                            <Input label="Admission Number" id="admissionNumber" value={admissionNumber} onChange={(e) => setAdmissionNumber(e.target.value)} required />
                             <div className="flex items-center">
                                <input id="remember-student" name="remember-student" type="checkbox" checked={rememberStudent} onChange={(e) => setRememberStudent(e.target.checked)} className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded" />
                                <label htmlFor="remember-student" className="ml-2 block text-sm text-gray-900 dark:text-gray-300">Remember me</label>
                            </div>
                            <Button type="submit" className="w-full" isLoading={isLoading} onClick={handleStudentLogin}>Sign in</Button>
                        </div>
                    )}
                </form>
            </div>
        </div>
    );
};

export default LoginPage;