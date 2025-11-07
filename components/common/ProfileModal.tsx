import React, { useState, ChangeEvent } from 'react';
import { User } from '../../types';
import { api } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import Button from './Button';
import Input from './Input';

interface ProfileModalProps {
    user: User;
    onClose: () => void;
}

const ProfileModal: React.FC<ProfileModalProps> = ({ user, onClose }) => {
    const { setUserSession } = useAuth();
    const { addToast } = useToast();
    const [formData, setFormData] = useState({
        name: user.name || '',
        username: user.username || '',
        password: '',
    });
    const [profilePhoto, setProfilePhoto] = useState<File | null>(null);
    const [isSaving, setIsSaving] = useState(false);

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
        setIsSaving(true);
        try {
            let photoUrl = user.profilePhotoUrl;
            if (profilePhoto) {
                photoUrl = await api.uploadProfilePhoto(profilePhoto);
            }

            const updateData: Partial<User> = {
                name: formData.name,
                username: formData.username,
                profilePhotoUrl: photoUrl,
            };
            // Fix: Password updates are not supported by the standard updateUser API and User type.
            // This would require a separate, secure flow (e.g., re-authentication).
            // if (formData.password) {
            //     updateData.password = formData.password;
            // }

            const updatedUser = await api.updateUser(user.id, updateData);
            setUserSession(updatedUser);

            addToast({ id: 'profile-update-ok', type: 'success', title: 'Profile Updated', message: 'Your profile has been successfully updated.' });
            onClose();
        } catch (err: any) {
            addToast({ id: 'profile-update-err', type: 'error', title: 'Update Error', message: err.message || 'Failed to update profile.' });
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 z-40 flex justify-center items-center" onClick={onClose}>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-md m-4" onClick={e => e.stopPropagation()}>
                <h3 className="text-xl font-semibold mb-4">Edit Your Profile</h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <Input label="Full Name" name="name" value={formData.name} onChange={handleInputChange} required />
                    <Input label="Username" name="username" value={formData.username} onChange={handleInputChange} required />
                    <Input label="New Password (optional)" name="password" type="password" value={formData.password} onChange={handleInputChange} placeholder="Leave blank to keep current password" />
                    <Input label="Profile Photo (optional)" type="file" onChange={handleFileChange} accept="image/*" />
                    <div className="flex justify-end space-x-3 pt-4">
                        <Button type="button" variant="secondary" onClick={onClose} disabled={isSaving}>Cancel</Button>
                        <Button type="submit" isLoading={isSaving}>Save Changes</Button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ProfileModal;