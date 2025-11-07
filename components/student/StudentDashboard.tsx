
import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { api } from '../../services/api';
// Fix: Import StudentExamSession from types.ts
import { Exam, StudentExamSession, ExamAttempt } from '../../types';
import Spinner from '../common/Spinner';
import Button from '../common/Button';
import Input from '../common/Input';
// Fix: Removed import from App.tsx
import { useToast } from '../../hooks/useToast';
import ExamOverview from './ExamOverview';
import ConfirmationModal from '../common/ConfirmationModal';
import { ANTI_CHEAT_VIOLATION_LIMIT } from '../../constants';

interface StudentDashboardProps {
    onStartExamSession: (sessionData: StudentExamSession) => void;
}

const StudentDashboard: React.FC<StudentDashboardProps> = ({ onStartExamSession }) => {
  const { user } = useAuth();
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [allExams, setAllExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [isStartingExam, setIsStartingExam] = useState(false); // for token validation
  const [isConfirmingStart, setIsConfirmingStart] = useState(false); // for final start
  const [token, setToken] = useState('');
  const [confirmingExam, setConfirmingExam] = useState<Exam | null>(null);
  const { addToast } = useToast();
  const [view, setView] = useState<'dashboard' | 'overview'>('dashboard');

  useEffect(() => {
    if (user && view === 'dashboard') {
      setLoading(true);
      Promise.all([
          api.getAttemptsForStudent(user.id),
          api.getAllExams(),
      ]).then(([attemptsData, examsData]) => {
          setAttempts(attemptsData.sort((a, b) => new Date(b.endTime!).getTime() - new Date(a.endTime!).getTime()));
          setAllExams(examsData);
      }).catch(() => {
          addToast({ id: 'fetch-student-data-err', type: 'error', title: 'Error', message: 'Could not load your data.' });
      }).finally(() => {
          setLoading(false);
      });
    }
  }, [user, view, addToast]);

  const handleTokenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !user) return;
    setIsStartingExam(true);
    try {
        const examDetails = await api.getExamDetailsByToken(user.username, token);
        setConfirmingExam(examDetails);
    } catch(err: any) {
        addToast({id: 'exam-token-err', type: 'error', title: 'Token Error', message: err.message || 'Could not validate exam token.'});
    } finally {
        setIsStartingExam(false);
    }
  };

  const handleConfirmStart = async () => {
    if (!token || !user) return;
    setIsConfirmingStart(true);
    try {
        const sessionData = await api.startExamWithToken(user.username, token);
        addToast({id: 'exam-start-ok', type: 'success', title: 'Success!', message: 'Your exam is starting now.'});
        onStartExamSession(sessionData);
    } catch(err: any) {
        addToast({id: 'exam-start-err', type: 'error', title: 'Error', message: err.message || 'Could not start exam.'});
        setIsConfirmingStart(false);
        setConfirmingExam(null);
    }
  };

  const handleCloseModal = () => {
    setConfirmingExam(null);
  };

  const getExamForAttempt = (attempt: ExamAttempt) => allExams.find(e => e.id === attempt.examId);

  const confirmationMessage = (
    <div className="text-left space-y-3">
        <p>You are about to start an exam with a duration of <strong>{confirmingExam?.durationMinutes} minutes</strong>. The timer will begin immediately once you confirm.</p>
        <div className="p-3 bg-yellow-50 dark:bg-gray-700/50 border-l-4 border-yellow-400 dark:border-yellow-500 rounded-r-lg">
            <h4 className="font-bold text-yellow-800 dark:text-yellow-200">Important Exam Rules</h4>
            <ul className="list-disc list-inside text-xs text-yellow-700 dark:text-yellow-300 mt-1 space-y-1">
                <li>The exam must be taken in <strong>full-screen mode</strong>.</li>
                <li>Switching tabs, minimizing the browser, or opening other applications is <strong>not allowed</strong>.</li>
                <li>Using system features like copy/paste is disabled.</li>
                <li>Each violation will be recorded. Reaching the limit of {ANTI_CHEAT_VIOLATION_LIMIT} violations will <strong>automatically submit</strong> your exam.</li>
            </ul>
        </div>
        <p className="text-center font-semibold pt-2">Are you ready to proceed?</p>
    </div>
  );

  if (view === 'overview') {
    return <ExamOverview onBack={() => setView('dashboard')} />;
  }

  return (
    <div className="space-y-8">
        <div>
            <h2 className="text-3xl font-bold">Student Dashboard</h2>
            <p className="text-lg text-gray-600 dark:text-gray-400">Welcome, {user?.name}!</p>
        </div>

      <div className="p-6 bg-white/70 dark:bg-gray-800/70 backdrop-blur-md rounded-xl shadow-2xl border border-white/20 dark:border-gray-700/40 animate-fade-in">
        <h3 className="text-xl font-semibold mb-4 border-b pb-2 border-gray-200 dark:border-gray-700">Start a New Exam</h3>
        <form onSubmit={handleTokenSubmit} className="space-y-4 md:flex md:space-y-0 md:space-x-4 md:items-end">
            <div className="flex-grow">
                <Input
                    label="Enter Exam Token"
                    id="token-input"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    placeholder="Enter token provided by your admin"
                    required
                />
            </div>
            <Button type="submit" isLoading={isStartingExam} className="w-full md:w-auto">
                Start Exam
            </Button>
        </form>
         <p className="mt-3 text-xs text-gray-500 italic">You must get a unique token for each exam attempt from your administrator.</p>
      </div>

       <div className="p-6 bg-white/70 dark:bg-gray-800/70 backdrop-blur-md rounded-xl shadow-2xl border border-white/20 dark:border-gray-700/40 animate-fade-in">
         <div className="flex justify-between items-center mb-4">
             <h3 className="text-xl font-semibold">Recent Exam History</h3>
             <Button size="sm" variant="secondary" onClick={() => setView('overview')} disabled={loading || attempts.length === 0}>
                View Full History &rarr;
            </Button>
         </div>
         {loading ? <div className="flex justify-center py-4"><Spinner /></div> : (
            <>
                <ul className="space-y-3">
                {attempts.slice(0, 3).map((attempt, index) => {
                    const exam = getExamForAttempt(attempt);
                    if (!exam) return null;
                    return (
                        <li 
                            key={attempt.id} 
                            className="p-3 bg-gray-50 dark:bg-gray-900/40 rounded-md flex justify-between items-center border-l-4 border-primary-500 animate-fade-in"
                            style={{ animationDelay: `${index * 100}ms` }}
                        >
                            <div>
                                <span className="font-semibold text-gray-800 dark:text-gray-200">{exam.title}</span>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                  Completed on {new Date(attempt.endTime!).toLocaleDateString()}
                                </p>
                            </div>
                            <div className="text-right flex-shrink-0 ml-4">
                                <span className="px-3 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-200">
                                    Completed
                                </span>
                            </div>
                        </li>
                    );
                })}
                </ul>
                {attempts.length > 3 && (
                    <p className="text-center text-sm text-gray-500 mt-4">...and {attempts.length - 3} more.</p>
                )}
                {attempts.length === 0 && (
                    <p className="text-center text-sm text-gray-500 py-2">You haven't completed any exams yet. Enter a token to start one!</p>
                )}
            </>
         )}
       </div>
       <ConfirmationModal
          isOpen={!!confirmingExam}
          onClose={handleCloseModal}
          onConfirm={handleConfirmStart}
          title={`Confirm Start: ${confirmingExam?.title}`}
          message={confirmationMessage}
          confirmText="Yes, Start Exam"
          isConfirming={isConfirmingStart}
        />
    </div>
  );
};

export default StudentDashboard;