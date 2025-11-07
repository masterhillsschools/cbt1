
import React, { useState, useEffect } from 'react';
import { useAuth } from './hooks/useAuth';
import { Role, StudentExamSession } from './types';
import LoginPage from './components/auth/LoginPage';
import SchoolSetupPage from './components/auth/SchoolSetupPage';
import AdminDashboard from './components/admin/AdminDashboard';
import TeacherDashboard from './components/teacher/TeacherDashboard';
import StudentDashboard from './components/student/StudentDashboard';
import Header from './components/common/Header';
import Spinner from './components/common/Spinner';
import ExamTaker from './components/student/ExamTaker';
import { useSchool } from './context/SchoolContext';
import { getDominantColor, generatePalette } from './utils/colorUtils';
import { api } from './services/api';

// This component dynamically sets the theme based on the school's logo.
const ThemeManager: React.FC = () => {
    const { school } = useSchool();

    useEffect(() => {
        const defaultPalette = generatePalette('#4f46e5'); // Default: indigo-600

        const applyTheme = (palette: Record<string, string> | null) => {
            const root = document.documentElement;
            const theme = palette || defaultPalette;
            if (theme) {
                Object.keys(theme).forEach(key => {
                    root.style.setProperty(`--color-primary-${key}`, theme[key]);
                });
            }
        };

        if (school?.themeColor) {
            const palette = generatePalette(school.themeColor);
            applyTheme(palette);
        } else if (school?.logoUrl) {
            getDominantColor(school.logoUrl)
                .then(dominantColor => {
                    const palette = generatePalette(dominantColor);
                    applyTheme(palette);
                })
                .catch(error => {
                    console.error("Failed to generate theme from logo:", error);
                    applyTheme(defaultPalette);
                });
        } else {
            // No school selected or no theme preference, apply default theme
            applyTheme(defaultPalette);
        }
    }, [school]);

    return null; // This component doesn't render anything
};

const DynamicBackground: React.FC = () => {
    const { school } = useSchool();

    // Prioritize custom background, then logo, then solid color.
    const backgroundStyle = {
        backgroundImage: school?.backgroundUrl ? `url(${school.backgroundUrl})` : (school?.logoUrl ? `url(${school.logoUrl})` : 'none'),
    };

    // Apply less blur to the custom background, more to the logo fallback.
    const backdropClass = school?.backgroundUrl ? "backdrop-blur-sm" : "backdrop-blur-2xl";

    return (
        <>
            {school?.backgroundUrl || school?.logoUrl ? (
                <div 
                    className="fixed inset-0 -z-10 bg-cover bg-center transition-all duration-500"
                    style={backgroundStyle}
                >
                    {/* Overlay for tint to ensure readability */}
                    <div className={`absolute inset-0 bg-white/70 dark:bg-gray-900/70 ${backdropClass}`}></div>
                </div>
            ) : (
                // Fallback solid color background if no logo or background is present
                <div className="fixed inset-0 -z-10 bg-primary-200 dark:bg-primary-900"></div>
            )}
        </>
    );
};


const App: React.FC = () => {
  const { user, isLoading: isAuthLoading } = useAuth();
  const { isLoading: isSchoolLoading } = useSchool();
  const [studentExamSession, setStudentExamSession] = useState<StudentExamSession | null>(null);
  
  const [isInitialSetupDone, setIsInitialSetupDone] = useState<boolean | null>(null);

  useEffect(() => {
    const checkInitialSetup = async () => {
        try {
            const schools = await api.getRegisteredSchools();
            setIsInitialSetupDone(schools.length > 0);
        } catch {
            setIsInitialSetupDone(false);
        }
    };
    checkInitialSetup();
  }, []);

  const handleStartExamSession = (sessionData: StudentExamSession) => {
    setStudentExamSession(sessionData);
  };
  
  const handleExamFinish = () => {
    setStudentExamSession(null);
  };

  const renderLogin = () => {
      // On first load, only the admin domain can set up the school
      if (isInitialSetupDone === false) {
          return <SchoolSetupPage onSetupComplete={() => setIsInitialSetupDone(true)} />;
      }

      // After setup, show the unified login page
      return <LoginPage />;
  };

  const renderContent = () => {
    if (user) {
      if (user.role === Role.STUDENT && studentExamSession) {
        return (
          <ExamTaker 
            exam={studentExamSession.exam}
            questions={studentExamSession.questions}
            attempt={studentExamSession.attempt}
            onForceSubmit={handleExamFinish}
          />
        );
      }

      switch (user.role) {
        case Role.ADMIN:
          return <AdminDashboard />;
        case Role.TEACHER:
          return <TeacherDashboard />;
        case Role.STUDENT:
          return <StudentDashboard onStartExamSession={handleStartExamSession} />;
        default:
          return renderLogin();
      }
    }
    return renderLogin();
  };

  if (isAuthLoading || isSchoolLoading || isInitialSetupDone === null) {
    return (
      <div className="relative min-h-screen flex justify-center items-center">
        <DynamicBackground />
        <ThemeManager />
        <Spinner size="lg" />
      </div>
    );
  }
  
  const showHeader = user && !studentExamSession;

  return (
    <div className="relative min-h-screen text-gray-900 dark:text-gray-100">
      <DynamicBackground />
      <ThemeManager />
      {showHeader && <Header />}
      <main className={showHeader ? "container mx-auto p-4 sm:p-6 lg:p-8" : ""}>
        {renderContent()}
      </main>
    </div>
  );
};

export default App;
