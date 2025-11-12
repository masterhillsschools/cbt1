
import React, { useState, useEffect } from 'react';
import { useAuth } from './hooks/useAuth';
import { useSchool } from './context/SchoolContext';
import LoginPage from './components/auth/LoginPage';
import AdminDashboard from './components/admin/AdminDashboard';
import TeacherDashboard from './components/teacher/TeacherDashboard';
import StudentDashboard from './components/student/StudentDashboard';
import Spinner from './components/common/Spinner';
import { Role, StudentExamSession } from './types';
import Header from './components/common/Header';
import ExamTaker from './components/student/ExamTaker';
import { applyThemeColor } from './utils/colorUtils';

const App: React.FC = () => {
    const { user, isLoading: isAuthLoading } = useAuth();
    const { school, isLoading: isSchoolLoading } = useSchool();
    const [examSession, setExamSession] = useState<StudentExamSession | null>(null);

    useEffect(() => {
        // Apply the school's theme color whenever it changes
        if (school?.themeColor) {
            applyThemeColor(school.themeColor);
        } else {
            // Reset to default if no color is set
            applyThemeColor(null);
        }
    }, [school?.themeColor]);

    const handleStartExam = (sessionData: StudentExamSession) => {
        setExamSession(sessionData);
    };

    const handleEndExam = () => {
        setExamSession(null);
    };

    const renderContent = () => {
        if (isAuthLoading || isSchoolLoading) {
            return (
                <div className="flex justify-center items-center h-screen">
                    <Spinner size="lg" />
                </div>
            );
        }

        if (examSession) {
            return <ExamTaker exam={examSession.exam} questions={examSession.questions} attempt={examSession.attempt} onForceSubmit={handleEndExam} />;
        }
        
        if (!school || !user) {
            return <LoginPage />;
        }

        return (
            <div className="container mx-auto p-4 sm:p-6 lg:p-8">
                {
                    {
                        [Role.ADMIN]: <AdminDashboard />,
                        [Role.TEACHER]: <TeacherDashboard />,
                        [Role.STUDENT]: <StudentDashboard onStartExamSession={handleStartExam} />,
                    }[user.role]
                }
            </div>
        );
    };

    return (
        <div 
          className="min-h-screen bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-gray-100 transition-colors duration-300"
          style={{
            backgroundImage: school?.backgroundUrl ? `url(${school.backgroundUrl})` : 'none',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundAttachment: 'fixed'
          }}
        >
          <div className="min-h-screen bg-gray-100/50 dark:bg-gray-900/50 backdrop-blur-sm">
            {user && school && !examSession && <Header />}
            {renderContent()}
          </div>
        </div>
    );
};

export default App;