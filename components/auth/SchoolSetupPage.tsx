import React, { useState, ChangeEvent } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { api } from '../../services/api';
import Button from '../common/Button';
import Input from '../common/Input';
import Logo from '../common/Logo';
import { useToast } from '../../hooks/useToast';

interface SchoolSetupPageProps {
    onSetupComplete: () => void;
}

const SchoolSetupPage: React.FC<SchoolSetupPageProps> = ({ onSetupComplete }) => {
    const { setSchool } = useSchool();
    const { addToast } = useToast();
    const [isRegistering, setIsRegistering] = useState(false);
    
    // Registration form state
    const [schoolName, setSchoolName] = useState('');
    const [schoolLogo, setSchoolLogo] = useState<File | null>(null);
    const [logoPreview, setLogoPreview] = useState<string | null>(null);

    const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setSchoolLogo(file);
            setLogoPreview(URL.createObjectURL(file));
        }
    };
    
    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!schoolName.trim() || !schoolLogo) {
            addToast({id: 'reg-form-err', type: 'error', title: 'Missing fields', message: 'Please provide a school name and a logo.'});
            return;
        }
        setIsRegistering(true);
        try {
            const logoUrl = await api.uploadSchoolLogo(schoolLogo);
            await api.registerSchool(schoolName.trim(), logoUrl);
            addToast({id: 'reg-ok', type: 'success', title: 'Registration Successful', message: `Welcome! Please log in as the default admin (admin/password).`});
            onSetupComplete();
        } catch (err: any) {
             addToast({id: 'reg-err', type: 'error', title: 'Registration Failed', message: err.message});
             setIsRegistering(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-md w-full space-y-8 p-10 bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg shadow-xl rounded-2xl border border-white/20 dark:border-gray-700/50 animate-fade-in">
                <div className="text-center">
                    <div className="flex justify-center"> <Logo className="h-12 w-auto" /> </div>
                    <h2 className="mt-6 text-3xl font-extrabold text-gray-900 dark:text-white">
                        Initial School Setup
                    </h2>
                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                        Register the first school to begin.
                    </p>
                </div>
                 <form className="space-y-6" onSubmit={handleRegister}>
                    <Input
                        label="School Name"
                        id="schoolName"
                        value={schoolName}
                        onChange={(e) => setSchoolName(e.target.value)}
                        placeholder="e.g., MasterHills College"
                        required
                    />
                     <div>
                        <Input
                            label="School Logo"
                            id="schoolLogo"
                            type="file"
                            accept="image/*"
                            onChange={handleFileChange}
                            required
                        />
                        {logoPreview && <img src={logoPreview} alt="logo preview" className="mt-2 h-16 w-16 object-contain" />}
                     </div>
                    <div>
                        <Button type="submit" className="w-full" isLoading={isRegistering}>
                            Register and Continue to Login
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default SchoolSetupPage;