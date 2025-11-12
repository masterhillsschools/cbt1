



import React, { useState, useEffect, useCallback, useRef, ChangeEvent, useMemo } from 'react';
import { api } from '../../services/api';
import { User, Role, Exam, Token, TokenStatus } from '../../types';
import { useToast } from '../../hooks/useToast';
import useCsvParser from '../../hooks/useCsvParser';
import Button from '../common/Button';
import Spinner from '../common/Spinner';
import Input from '../common/Input';
import AnimatedComponent from '../common/AnimatedComponent';
import ExamResults from '../common/ExamResults';
import { useSchool } from '../../context/SchoolContext';
import StudentProfilePage from './StudentProfilePage';

type AdminView = 'teachers' | 'students' | 'tokens' | 'results' | 'settings';

const UserFormModal: React.FC<{
    user: User | null;
    role: Role;
    onClose: () => void;
    onSave: () => void;
}> = ({ user, role, onClose, onSave }) => {
    const [formData, setFormData] = useState({
        name: user?.name || '',
        username: user?.username || '',
        password: '',
        admissionNumber: user?.admissionNumber || user?.username || '',
    });
    const [isSaving, setIsSaving] = useState(false);
    const { addToast } = useToast();
    const [profilePhoto, setProfilePhoto] = useState<File | null>(null);

    const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setProfilePhoto(e.target.files[0]);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const isCreating = !user;
        const passwordRequired = isCreating && role !== Role.STUDENT;

        if (!formData.name || !formData.username || (passwordRequired && !formData.password)) {
            addToast({id: 'form-err', type: 'error', title: 'Missing fields', message: 'Please fill out all required fields.'});
            return;
        }
        setIsSaving(true);
        try {
            let photoUrl = user?.profilePhotoUrl;
            if (profilePhoto) {
                photoUrl = await api.uploadProfilePhoto(profilePhoto);
            }

            if (user) { // Update user
                const updatePayload: Partial<User> = { name: formData.name, username: formData.username, profilePhotoUrl: photoUrl };
                if (role === Role.STUDENT) {
                    updatePayload.admissionNumber = formData.username;
                }
                // Password update for staff is handled by ProfileModal or would need re-authentication for security.
                // We will not handle password updates here to keep it simple.
                await api.updateUser(user.id, updatePayload);
                addToast({id: 'user-upd-ok', type: 'success', title: 'User Updated', message: `Successfully updated ${formData.name}.`});
            } else { // Create user
                const { password, ...restOfFormData } = formData;
                const newUserPayload: Omit<User, 'id'> = {
                    ...restOfFormData,
                    role,
                    profilePhotoUrl: photoUrl,
                };
                if (role === Role.STUDENT) {
                    newUserPayload.admissionNumber = formData.username;
                }
                await api.createUser(newUserPayload, password); // Pass password separately
                addToast({id: 'user-crt-ok', type: 'success', title: 'User Created', message: `Successfully created ${formData.name}.`});
            }
            onSave();
            onClose();
        } catch (err: any) {
            addToast({id: 'user-save-err', type: 'error', title: 'Save Error', message: err.message || 'Failed to save user.'});
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 z-40 flex justify-center items-center" onClick={onClose}>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-md m-4" onClick={e => e.stopPropagation()}>
                <h3 className="text-xl font-semibold mb-4">{user ? 'Edit' : 'Create'} {role === Role.TEACHER ? 'Teacher' : 'Student'}</h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <Input label="Full Name" name="name" value={formData.name} onChange={handleInputChange} required />
                    <Input label={role === Role.STUDENT ? "Username / Admission Number" : "Username"} name="username" value={formData.username} onChange={handleInputChange} required />
                    {role !== Role.STUDENT && (
                        <Input label={user ? 'New Password (leave blank to keep same)' : 'Password'} name="password" type="password" value={formData.password} onChange={handleInputChange} required={!user} />
                    )}
                    <Input label="Profile Photo (optional)" type="file" onChange={handleFileChange} accept="image/*" />
                    <div className="flex justify-end space-x-3 pt-4">
                        <Button type="button" variant="secondary" onClick={onClose} disabled={isSaving}>Cancel</Button>
                        <Button type="submit" isLoading={isSaving}>Save</Button>
                    </div>
                </form>
            </div>
        </div>
    );
};

// Fix: Define a specific type for the parsed CSV data to handle optional passwords for teachers.
type UserCsvData = {
    name: string;
    username: string;
    password?: string;
};

const ManageUsers: React.FC<{ role: Role; onViewProfile?: (user: User) => void; }> = ({ role, onViewProfile }) => {
    const [users, setUsers] = useState<User[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const { addToast } = useToast();
    const { parse } = useCsvParser<UserCsvData>();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const roleTitle = role === Role.TEACHER ? 'Teachers' : 'Students';
    const roleTitleSingular = role === Role.TEACHER ? 'Teacher' : 'Student';

    const fetchData = useCallback(async () => {
        setIsLoading(true);
        try {
            const data = await api.getUsersByRole(role);
            setUsers(data);
        } catch (err: any) {
            addToast({id: 'fetch-err', type: 'error', title: 'Error Fetching Data', message: err.message});
        } finally {
            setIsLoading(false);
        }
    }, [role, addToast]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const filteredUsers = useMemo(() => {
        if (!searchTerm.trim()) {
            return users;
        }
        const lowercasedFilter = searchTerm.toLowerCase();
        return users.filter(user =>
            user.name.toLowerCase().includes(lowercasedFilter) ||
            (user.admissionNumber && user.admissionNumber.toLowerCase().includes(lowercasedFilter)) ||
            (user.username && user.username.toLowerCase().includes(lowercasedFilter))
        );
    }, [users, searchTerm]);

    const handleDelete = async (user: User) => {
        if (window.confirm(`Are you sure you want to delete ${user.name}? This will delete their data but not their login credentials.`)) {
            try {
                await api.deleteUser(user.id);
                addToast({id: 'del-ok', type: 'success', title: 'User Deleted', message: `${user.name} has been deleted.`});
                fetchData();
            } catch (err: any) {
                addToast({id: 'del-err', type: 'error', title: 'Deletion Error', message: err.message});
            }
        }
    };
    
    const handleBulkUpload = async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (e) => {
            const text = e.target?.result as string;
            // Fix: Cast headers to the keys of the specific CSV data type to resolve the type error.
            const headers = role === Role.STUDENT ? ['name', 'username'] : ['name', 'username', 'password'];
            const { data, errors } = parse(text, { headers: headers as (keyof UserCsvData)[] });

            if (errors.length > 0) {
                addToast({id: 'csv-parse-err', type: 'error', title: 'CSV Parsing Error', message: errors.join(' ')});
                return;
            }
            
            // Fix: Replaced api.bulkCreateUsers with a loop calling api.createUser to support password creation.
            let successCount = 0;
            const errorMessages: string[] = [];
            for (const u of data) {
                try {
                    const { password, ...restOfUser } = u;
                    const userPayload: Omit<User, 'id'> = {
                        ...restOfUser,
                        role,
                    };
                    if (role === Role.STUDENT) {
                        userPayload.admissionNumber = u.username;
                    }
                    await api.createUser(userPayload, password);
                    successCount++;
                } catch (e: any) {
                    errorMessages.push(`Failed for ${u.username}: ${e.message}`);
                }
            }
            const result = { successCount, errors: errorMessages };

            try {
                addToast({id: 'bulk-ok', type: 'success', title: 'Bulk Upload Successful', message: `${result.successCount} users created.`});
                if (result.errors.length > 0) {
                     addToast({id: 'bulk-err', type: 'warning', title: 'Some Users Failed', message: `${result.errors.join('. ')}`});
                }
                fetchData();
                setIsBulkModalOpen(false);
            } catch(err: any) {
                addToast({id: 'bulk-api-err', type: 'error', title: 'Bulk Upload Failed', message: err.message});
            }
        };
        reader.readAsText(file);
        if(fileInputRef.current) fileInputRef.current.value = ""; // Reset file input
    };

    const handleDownloadSampleCsv = () => {
        const isStudent = role === Role.STUDENT;
        const csvHeader = isStudent ? "name,username" : "name,username,password";
        const csvExample = isStudent ? "John Doe,MHS-003" : "Jane Smith,janesmith,securepass";
        const csvContent = `data:text/csv;charset=utf-8,${csvHeader}\n${csvExample}`;
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `${role}_upload_sample.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="p-6 bg-white/70 dark:bg-gray-800/70 backdrop-blur-md rounded-xl shadow-2xl border border-white/20 dark:border-gray-700/40">
            {isModalOpen && <UserFormModal user={editingUser} role={role} onClose={() => setIsModalOpen(false)} onSave={fetchData} />}
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-semibold">Manage {roleTitle}</h3>
                <div className="space-x-2">
                    <Button size="sm" variant="secondary" onClick={() => setIsBulkModalOpen(true)}>Bulk Upload</Button>
                    <Button size="sm" onClick={() => { setEditingUser(null); setIsModalOpen(true); }}>Add New {roleTitleSingular}</Button>
                </div>
            </div>
            {isBulkModalOpen && (
                 <div className="fixed inset-0 bg-black/50 z-40 flex justify-center items-center" onClick={() => setIsBulkModalOpen(false)}>
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-lg m-4" onClick={e => e.stopPropagation()}>
                        <h3 className="text-xl font-semibold mb-2">Bulk Upload Users</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                            Upload a CSV file with columns: <code>{role === Role.STUDENT ? 'name, username' : 'name, username, password'}</code>. The first row must be the header.
                        </p>
                        <div className="mb-4">
                            <button onClick={handleDownloadSampleCsv} className="text-sm text-primary-600 hover:text-primary-500 dark:text-primary-400 dark:hover:text-primary-300 font-medium">
                                Download Sample CSV
                            </button>
                        </div>
                        <Input type="file" accept=".csv" onChange={handleBulkUpload} ref={fileInputRef}/>
                        <div className="text-right mt-4">
                            <Button variant="secondary" onClick={() => setIsBulkModalOpen(false)}>Close</Button>
                        </div>
                    </div>
                </div>
            )}
            <div className="mb-4">
                <Input
                    type="search"
                    placeholder={`Search ${roleTitle.toLowerCase()} by name or ID...`}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
            {isLoading ? <div className="flex justify-center p-8"><Spinner /></div> : (
                <>
                    {filteredUsers.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="bg-primary-50/50 dark:bg-gray-700/50 border-b-2 border-primary-200 dark:border-gray-700">
                                    <tr>
                                        <th className="px-4 py-3 text-left text-xs font-semibold text-primary-800 dark:text-primary-300 uppercase tracking-wider">Name</th>
                                        <th className="px-4 py-3 text-left text-xs font-semibold text-primary-800 dark:text-primary-300 uppercase tracking-wider">{role === Role.STUDENT ? 'Admission No.' : 'Username'}</th>
                                        <th className="px-4 py-3 text-left text-xs font-semibold text-primary-800 dark:text-primary-300 uppercase tracking-wider">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredUsers.map(user => (
                                        <tr key={user.id} className="border-b dark:border-gray-700 hover:bg-primary-50/50 dark:hover:bg-gray-900/20 transition-colors duration-200">
                                            <td className="px-4 py-2 flex items-center space-x-4">
                                                <img src={user.profilePhotoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=4f46e5&color=fff`} alt={user.name} className="w-10 h-10 rounded-full object-cover ring-2 ring-white dark:ring-gray-800" />
                                                <span className="font-medium">{user.name}</span>
                                            </td>
                                            <td className="px-4 py-2 font-mono text-sm text-gray-600 dark:text-gray-400">{user.admissionNumber || user.username}</td>
                                            <td className="px-4 py-2">
                                                <div className="space-x-2">
                                                    {role === Role.STUDENT && onViewProfile && (
                                                        <Button size="sm" variant="secondary" onClick={() => onViewProfile(user)}>Profile</Button>
                                                    )}
                                                    <Button size="sm" variant="secondary" onClick={() => { setEditingUser(user); setIsModalOpen(true); }}>Edit</Button>
                                                    <Button size="sm" variant="danger" onClick={() => handleDelete(user)}>Delete</Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className="text-center text-gray-500 py-6">
                            {users.length > 0 ? `No ${roleTitle.toLowerCase()} match your search.` : `No ${roleTitle.toLowerCase()} found.`}
                        </p>
                    )}
                </>
            )}
        </div>
    );
};


const ManageTokens: React.FC = () => {
    const [tokens, setTokens] = useState<Token[]>([]);
    const [exams, setExams] = useState<Exam[]>([]);
    const [students, setStudents] = useState<User[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isCreating, setIsCreating] = useState(false);
    const [selectedExamId, setSelectedExamId] = useState('');
    const [selectedStudentId, setSelectedStudentId] = useState('');
    const [expiresInHours, setExpiresInHours] = useState(24);
    const [tokenMode, setTokenMode] = useState<'single' | 'bulk'>('single');
    const { addToast } = useToast();

    const fetchData = useCallback(async () => {
        try {
            const data = await api.getTokens();
            setTokens(data);
        } catch (err: any) {
            addToast({ id: 'fetch-tokens-err', type: 'error', title: 'Error', message: 'Could not fetch tokens.' });
        }
    }, [addToast]);

    useEffect(() => {
        const loadData = async () => {
            setIsLoading(true);
            try {
                const [tokensData, examsData, studentsData] = await Promise.all([
                    api.getTokens(),
                    api.getAllExams(),
                    api.getUsersByRole(Role.STUDENT),
                ]);
                setTokens(tokensData);
                setExams(examsData);
                setStudents(studentsData);
            } catch (err: any) {
                addToast({id: 'fetch-all-err', type: 'error', title: 'Error', message: 'Could not load necessary data.'});
            } finally {
                setIsLoading(false);
            }
        };
        loadData();
    }, [addToast]);
    
    const handleCreateToken = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedExamId || !selectedStudentId) {
            addToast({id: 'token-form-err', type: 'warning', title: 'Missing Selection', message: 'Please select an exam and a student.'});
            return;
        }
        setIsCreating(true);
        try {
            await api.createExamToken(selectedExamId, selectedStudentId, expiresInHours);
            addToast({id: 'token-ok', type: 'success', title: 'Token Created', message: 'A new exam token has been generated.'});
            setSelectedExamId('');
            setSelectedStudentId('');
            fetchData();
        } catch(err: any) {
            addToast({id: 'token-err', type: 'error', title: 'Error', message: err.message || 'Failed to create token.'});
        } finally {
            setIsCreating(false);
        }
    };

    const handleBulkCreateTokens = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedExamId) {
            addToast({id: 'bulk-token-form-err', type: 'warning', title: 'Missing Selection', message: 'Please select an exam.'});
            return;
        }
        if (students.length === 0) {
            addToast({id: 'bulk-token-no-students-err', type: 'error', title: 'No Students', message: 'There are no students to generate tokens for.'});
            return;
        }
        
        setIsCreating(true);
        try {
            const studentIds = students.map(s => s.id);
            const newTokens = await api.createBulkExamTokens(selectedExamId, studentIds, expiresInHours);
            addToast({id: 'bulk-token-ok', type: 'success', title: 'Tokens Created', message: `${newTokens.length} new exam tokens have been generated.`});
            setSelectedExamId('');
            fetchData();
        } catch(err: any) {
            addToast({id: 'bulk-token-err', type: 'error', title: 'Error', message: err.message || 'Failed to create bulk tokens.'});
        } finally {
            setIsCreating(false);
        }
    };

    const handleRevokeToken = async (tokenValue: string) => {
        if (window.confirm('Are you sure you want to revoke this token? This action cannot be undone.')) {
            try {
                await api.revokeToken(tokenValue);
                addToast({ id: 'revoke-ok', type: 'success', title: 'Token Revoked', message: 'The token has been successfully revoked.' });
                fetchData();
            } catch (err: any) {
                addToast({ id: 'revoke-err', type: 'error', title: 'Error', message: err.message || 'Failed to revoke token.' });
            }
        }
    };

    const statusColors: Record<TokenStatus, string> = {
        [TokenStatus.ACTIVE]: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
        [TokenStatus.USED]: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
        [TokenStatus.REVOKED]: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
        [TokenStatus.EXPIRED]: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
    };

    const tabButtonClasses = (buttonMode: 'single' | 'bulk') => 
        `px-4 py-2 text-sm font-medium rounded-md transition-colors ${
        tokenMode === buttonMode 
            ? 'bg-primary-600 text-white shadow' 
            : 'text-gray-600 hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-gray-700'
        }`;
    
    return (
        <div className="p-6 bg-white/70 dark:bg-gray-800/70 backdrop-blur-md rounded-xl shadow-2xl border border-white/20 dark:border-gray-700/40 space-y-6">
            <div>
                <h3 className="text-xl font-semibold mb-4">Generate New Exam Token</h3>
                
                <div className="p-2 bg-gray-100 dark:bg-gray-900 rounded-lg inline-flex space-x-1 mb-4">
                    <button onClick={() => setTokenMode('single')} className={tabButtonClasses('single')}>
                        Single Token
                    </button>
                    <button onClick={() => setTokenMode('bulk')} className={tabButtonClasses('bulk')}>
                        Bulk Generation
                    </button>
                </div>

                {tokenMode === 'single' ? (
                    <AnimatedComponent key="single-token-form">
                        <form onSubmit={handleCreateToken} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                            <div className="flex-grow">
                                 <label htmlFor="exam-select" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Exam</label>
                                 <select id="exam-select" value={selectedExamId} onChange={e => setSelectedExamId(e.target.value)} className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600">
                                     <option value="">Select Exam</option>
                                     {exams.map(exam => <option key={exam.id} value={exam.id}>{exam.title}</option>)}
                                 </select>
                            </div>
                             <div className="flex-grow">
                                 <label htmlFor="student-select" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Student</label>
                                 <select id="student-select" value={selectedStudentId} onChange={e => setSelectedStudentId(e.target.value)} className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600">
                                     <option value="">Select Student</option>
                                     {students.map(student => <option key={student.id} value={student.id}>{student.name} ({student.admissionNumber})</option>)}
                                 </select>
                            </div>
                            <div className="flex-grow">
                                <label htmlFor="expiry-hours" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Expires in (hours)</label>
                                <Input 
                                    id="expiry-hours"
                                    type="number"
                                    value={expiresInHours}
                                    onChange={e => setExpiresInHours(parseInt(e.target.value, 10) || 24)}
                                    min="1"
                                    required
                                />
                            </div>
                            <Button type="submit" isLoading={isCreating}>Generate Token</Button>
                        </form>
                    </AnimatedComponent>
                ) : (
                    <AnimatedComponent key="bulk-token-form">
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Generate a unique exam token for all registered students for the selected exam.</p>
                        <form onSubmit={handleBulkCreateTokens} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                            <div className="flex-grow">
                                 <label htmlFor="exam-select-bulk" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Exam</label>
                                 <select id="exam-select-bulk" value={selectedExamId} onChange={e => setSelectedExamId(e.target.value)} className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600">
                                     <option value="">Select Exam</option>
                                     {exams.map(exam => <option key={exam.id} value={exam.id}>{exam.title}</option>)}
                                 </select>
                            </div>
                            <div className="flex-grow">
                                <label htmlFor="expiry-hours-bulk" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Expires in (hours)</label>
                                <Input 
                                    id="expiry-hours-bulk"
                                    type="number"
                                    value={expiresInHours}
                                    onChange={e => setExpiresInHours(parseInt(e.target.value, 10) || 24)}
                                    min="1"
                                    required
                                />
                            </div>
                            <Button type="submit" isLoading={isCreating}>Generate for All {students.length} Students</Button>
                        </form>
                    </AnimatedComponent>
                )}
            </div>
            <div>
                <h3 className="text-xl font-semibold mb-4">Generated Tokens</h3>
                {isLoading ? <div className="flex justify-center p-8"><Spinner /></div> : (
                     <div className="overflow-x-auto max-h-96">
                        <table className="w-full text-left">
                            <thead className="bg-gray-50/50 dark:bg-gray-900/50 sticky top-0">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-primary-800 dark:text-primary-300 uppercase tracking-wider">Token</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-primary-800 dark:text-primary-300 uppercase tracking-wider">Student</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-primary-800 dark:text-primary-300 uppercase tracking-wider">Exam</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-primary-800 dark:text-primary-300 uppercase tracking-wider">Expires At</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-primary-800 dark:text-primary-300 uppercase tracking-wider">Status</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-primary-800 dark:text-primary-300 uppercase tracking-wider">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {tokens.map(token => {
                                    const student = students.find(s => s.id === token.studentId);
                                    const exam = exams.find(e => e.id === token.examId);
                                    return (
                                        <tr key={token.token} className="border-b dark:border-gray-700">
                                            <td className="px-4 py-2 font-mono text-sm">{token.token}</td>
                                            <td className="px-4 py-2">{student?.name || 'N/A'}</td>
                                            <td className="px-4 py-2">{exam?.title || 'N/A'}</td>
                                            <td className="px-4 py-2 text-sm">{new Date(token.expiresAt).toLocaleString()}</td>
                                            <td className="px-4 py-2"><span className={`px-2 py-1 text-xs font-bold rounded-full ${statusColors[token.status]}`}>{token.status}</span></td>
                                            <td className="px-4 py-2">
                                                {token.status === TokenStatus.ACTIVE && (
                                                    <Button size="sm" variant="danger" onClick={() => handleRevokeToken(token.token)}>Revoke</Button>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

const ManageResults: React.FC = () => {
    const [exams, setExams] = useState<Exam[]>([]);
    const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const { addToast } = useToast();

    useEffect(() => {
        const fetchExams = async () => {
            try {
                const examsData = await api.getAllExams();
                setExams(examsData);
            } catch (err: any) {
                addToast({ id: 'fetch-exams-admin-err', type: 'error', title: 'Error', message: 'Could not fetch exams.' });
            } finally {
                setIsLoading(false);
            }
        };
        fetchExams();
    }, [addToast]);

    const handleExamSelect = (examId: string) => {
        const exam = exams.find(e => e.id === examId);
        setSelectedExam(exam || null);
    };

    return (
        <div className="p-6 bg-white/70 dark:bg-gray-800/70 backdrop-blur-md rounded-xl shadow-2xl border border-white/20 dark:border-gray-700/40 space-y-6">
            <h3 className="text-xl font-semibold">View Exam Results</h3>
            {isLoading ? <div className="flex justify-center p-8"><Spinner /></div> : (
                 <div className="max-w-md">
                    <label htmlFor="exam-select-results" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Select an Exam</label>
                    <select 
                        id="exam-select-results" 
                        onChange={e => handleExamSelect(e.target.value)} 
                        className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600"
                        defaultValue=""
                    >
                        <option value="" disabled>-- Choose an exam --</option>
                        {exams.map(exam => <option key={exam.id} value={exam.id}>{exam.title}</option>)}
                    </select>
                </div>
            )}
           
            {selectedExam && (
                <AnimatedComponent key={selectedExam.id} className="mt-6">
                    <h4 className="text-lg font-semibold mb-4 pb-2 border-b dark:border-gray-700">Results for: {selectedExam.title}</h4>
                    <ExamResults exam={selectedExam} />
                </AnimatedComponent>
            )}
        </div>
    );
};

const ManageBrandingAndBackground: React.FC = () => {
    const { school, updateSchool } = useSchool();
    const { addToast } = useToast();
    const [isSaving, setIsSaving] = useState(false);
    
    const [logoFile, setLogoFile] = useState<File | null>(null);
    const [logoPreview, setLogoPreview] = useState<string | null>(school?.logoUrl || null);
    
    const [backgroundFile, setBackgroundFile] = useState<File | null>(null);
    const [backgroundPreview, setBackgroundPreview] = useState<string | null>(school?.backgroundUrl || null);

    const themeColors = [
        { name: 'Indigo', hex: '#4f46e5' }, { name: 'Slate', hex: '#475569' },
        { name: 'Red', hex: '#dc2626' }, { name: 'Orange', hex: '#f97316' },
        { name: 'Amber', hex: '#f59e0b' }, { name: 'Green', hex: '#16a34a' },
        { name: 'Teal', hex: '#0d9488' }, { name: 'Blue', hex: '#2563eb' },
        { name: 'Purple', hex: '#9333ea' }, { name: 'Pink', hex: '#db2777' },
    ];

    const handleLogoFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            if (file.size > 1 * 1024 * 1024) {
                addToast({ id: 'logo-size-err', type: 'error', title: 'File too large', message: 'Logo image must be under 1MB.' });
                return;
            }
            setLogoFile(file);
            setLogoPreview(URL.createObjectURL(file));
        }
    };

    const handleLogoSave = async () => {
        if (!logoFile) return;
        setIsSaving(true);
        try {
            const logoUrl = await api.uploadSchoolLogo(logoFile);
            await updateSchool({ logoUrl });
            addToast({id: 'logo-ok', type: 'success', title: 'Logo Updated', message: 'The new school logo has been saved.'});
            setLogoFile(null);
        } catch (error: any) {
            addToast({id: 'logo-err', type: 'error', title: 'Upload Failed', message: error.message || 'The logo image could not be saved.'});
        } finally {
            setIsSaving(false);
        }
    };

    const handleColorSelect = async (color: string | undefined) => {
        setIsSaving(true);
        try {
            await updateSchool({ themeColor: color });
            addToast({ id: 'theme-updated', type: 'success', title: 'Theme Updated', message: 'The primary color theme has been updated.' });
        } catch (error: any) {
            addToast({ id: 'theme-update-err', type: 'error', title: 'Error', message: 'Could not update theme.' });
        } finally {
            setIsSaving(false);
        }
    };
    
    const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setBackgroundFile(file);
            setBackgroundPreview(URL.createObjectURL(file));
        }
    };
    
    const handleBackgroundSave = async () => {
        if (!backgroundFile) return;
        setIsSaving(true);
        try {
            const backgroundUrl = await api.uploadBackgroundImage(backgroundFile);
            await updateSchool({ backgroundUrl });
            addToast({id: 'bg-ok', type: 'success', title: 'Background Updated', message: 'The new background has been saved.'});
            setBackgroundFile(null);
        } catch (error) {
            addToast({id: 'bg-err', type: 'error', title: 'Upload Failed', message: 'The background image could not be saved.'});
        } finally {
            setIsSaving(false);
        }
    };
    
    const handleBackgroundRemove = async () => {
        setIsSaving(true);
        try {
            await updateSchool({ backgroundUrl: null });
            addToast({id: 'bg-remove-ok', type: 'success', title: 'Background Removed', message: 'The background has been removed.'});
            setBackgroundPreview(null);
        } catch (error) {
             addToast({id: 'bg-remove-err', type: 'error', title: 'Error', message: 'Failed to remove the background.'});
        } finally {
            setIsSaving(false);
        }
    };

    const activeColor = school?.themeColor;

    return (
        <div className="p-6 bg-white/70 dark:bg-gray-800/70 backdrop-blur-md rounded-xl shadow-2xl border border-white/20 dark:border-gray-700/40">
            <h3 className="text-xl font-semibold mb-6">Theme & Branding</h3>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-8">
                    <div>
                        <h4 className="font-semibold mb-2">Manage Logo</h4>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Upload a custom logo for the school (max 1MB).</p>
                        <Input type="file" onChange={handleLogoFileChange} accept="image/png, image/jpeg, image/svg+xml" />
                        {logoPreview && (
                            <div className="mt-4 space-y-3">
                                <p className="text-sm font-medium">Preview:</p>
                                <div className="p-4 bg-gray-200 dark:bg-gray-700 rounded-lg flex justify-center items-center">
                                    <img src={logoPreview} alt="Logo preview" className="h-16 w-auto object-contain" />
                                </div>
                                <div className="flex space-x-2">
                                    {logoFile && <Button onClick={handleLogoSave} isLoading={isSaving} size="sm">Save New Logo</Button>}
                                </div>
                            </div>
                        )}
                    </div>
                    <div>
                        <h4 className="font-semibold mb-2">Manage Background</h4>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Upload a custom background image for the entire application.</p>
                        <Input type="file" onChange={handleFileChange} accept="image/*" />
                        {backgroundPreview && (
                            <div className="mt-4 space-y-3">
                                <p className="text-sm font-medium">Preview:</p>
                                <img src={backgroundPreview} alt="Background preview" className="w-full h-32 object-cover rounded-lg shadow-md" />
                                <div className="flex space-x-2">
                                    {backgroundFile && <Button onClick={handleBackgroundSave} isLoading={isSaving} size="sm">Save New Background</Button>}
                                    {school?.backgroundUrl && <Button onClick={handleBackgroundRemove} isLoading={isSaving} variant="danger" size="sm">Remove</Button>}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div>
                    <h4 className="font-semibold mb-2">Primary Color</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Choose a primary color for buttons and highlights.</p>
                    <div className="mb-4">
                        <Button onClick={() => handleColorSelect(undefined)} variant="secondary" disabled={isSaving || !activeColor} size="sm">
                            Reset to Logo Color
                        </Button>
                    </div>
                    <div className="grid grid-cols-5 gap-3">
                        {themeColors.map(({ name, hex }) => (
                            <button
                                key={name}
                                onClick={() => handleColorSelect(hex)}
                                disabled={isSaving}
                                className="w-10 h-10 rounded-full shadow-md transition-transform transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-gray-800 focus:ring-blue-500 relative"
                                style={{ backgroundColor: hex }}
                                title={`Set theme to ${name}`}
                            >
                                {activeColor === hex && <div className="absolute inset-0 flex items-center justify-center bg-black/30 rounded-full"><svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg></div>}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

const ManageSettings: React.FC = () => {
    const { school, clearSchool } = useSchool();
    const { addToast } = useToast();
    const [isResetModalOpen, setIsResetModalOpen] = useState(false);
    const [isResetting, setIsResetting] = useState(false);
    const [resetConfirmationText, setResetConfirmationText] = useState('');

    const handleReset = async () => {
        if (!school || resetConfirmationText !== school.name) {
            addToast({ id: 'reset-confirm-err', type: 'error', title: 'Confirmation Failed', message: 'The school name does not match.' });
            return;
        }
        setIsResetting(true);
        try {
            await api.resetSchool();
            addToast({ id: 'reset-ok', type: 'success', title: 'School Reset Successful', message: `${school.name} has been reset. You will be redirected.` });
            setTimeout(() => {
                clearSchool(); // This clears school and user and reloads the page.
            }, 2000);
        } catch (err: any) {
            addToast({ id: 'reset-err', type: 'error', title: 'Reset Failed', message: err.message });
            setIsResetting(false);
        }
    };

    return (
        <div className="space-y-8">
            <ManageBrandingAndBackground />

            <div className="p-6 bg-white/70 dark:bg-gray-800/70 backdrop-blur-md rounded-xl shadow-2xl border-2 border-red-500/50 mt-8">
                <h3 className="text-xl font-semibold text-red-600 dark:text-red-400">Danger Zone</h3>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                    This action is destructive and cannot be undone. It will permanently delete all data for this school.
                </p>
                <div className="mt-4">
                    <Button variant="danger" onClick={() => setIsResetModalOpen(true)}>
                        Reset School Data
                    </Button>
                </div>
            </div>

            {isResetModalOpen && school && (
                <div className="fixed inset-0 bg-black/60 z-50 flex justify-center items-center p-4" onClick={() => setIsResetModalOpen(false)}>
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-lg animate-fade-in" onClick={e => e.stopPropagation()}>
                        <h3 className="text-lg font-bold text-red-600 mb-2">Are you absolutely sure?</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                            This action is irreversible. It will permanently delete all teachers, students, exams, questions, tokens, and results for <strong>{school.name}</strong>. All user accounts will be removed, except for the default admin account.
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                            To confirm, please type <strong className="font-mono text-red-500">{school.name}</strong> into the box below.
                        </p>
                        <Input
                            value={resetConfirmationText}
                            onChange={(e) => setResetConfirmationText(e.target.value)}
                            placeholder={`Type "${school.name}" to confirm`}
                        />
                        <div className="flex justify-end space-x-4 mt-6">
                            <Button variant="secondary" onClick={() => setIsResetModalOpen(false)} disabled={isResetting}>
                                Cancel
                            </Button>
                            <Button
                                variant="danger"
                                onClick={handleReset}
                                isLoading={isResetting}
                                disabled={resetConfirmationText !== school.name}
                            >
                                I understand, reset this school
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const AdminDashboard: React.FC = () => {
    const [view, setView] = useState<AdminView>('teachers');
    const [viewingStudent, setViewingStudent] = useState<User | null>(null);

    const handleViewProfile = (student: User) => {
        setViewingStudent(student);
    };

    const handleBackToList = () => {
        setViewingStudent(null);
    };

    const handleSetView = (newView: AdminView) => {
        setView(newView);
        setViewingStudent(null);
    };

    const renderView = () => {
        if (viewingStudent) {
            return <StudentProfilePage student={viewingStudent} onBack={handleBackToList} />;
        }
        switch (view) {
            case 'teachers':
                return <ManageUsers key="teachers" role={Role.TEACHER} />;
            case 'students':
                return <ManageUsers key="students" role={Role.STUDENT} onViewProfile={handleViewProfile} />;
            case 'tokens':
                return <ManageTokens />;
            case 'results':
                return <ManageResults />;
            case 'settings':
                return <ManageSettings />;
            default:
                return null;
        }
    };

    const navButtonClasses = (buttonView: AdminView) => 
        `px-4 py-2 text-sm font-medium rounded-md transition-colors ${
        view === buttonView && !viewingStudent
            ? 'bg-primary-600 text-white shadow' 
            : 'text-gray-600 hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-gray-700'
        }`;

    return (
        <AnimatedComponent className="space-y-6">
            <h2 className="text-3xl font-bold text-gray-800 dark:text-gray-100">Admin Dashboard</h2>

            <div className="p-2 bg-white/70 dark:bg-gray-800/70 backdrop-blur-md rounded-xl shadow-lg border border-white/20 dark:border-gray-700/40">
                <nav className="flex space-x-2 flex-wrap">
                    <button onClick={() => handleSetView('teachers')} className={navButtonClasses('teachers')}>Manage Teachers</button>
                    <button onClick={() => handleSetView('students')} className={navButtonClasses('students')}>Manage Students</button>
                    <button onClick={() => handleSetView('tokens')} className={navButtonClasses('tokens')}>Manage Exam Tokens</button>
                    <button onClick={() => handleSetView('results')} className={navButtonClasses('results')}>View Results</button>
                    <button onClick={() => handleSetView('settings')} className={navButtonClasses('settings')}>Settings</button>
                </nav>
            </div>
            
            <div className="mt-4">
                {renderView()}
            </div>
        </AnimatedComponent>
    );
};

export default AdminDashboard;