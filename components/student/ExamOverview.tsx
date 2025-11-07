
import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { api } from '../../services/api';
import { Exam, ExamAttempt } from '../../types';
import Spinner from '../common/Spinner';
import Button from '../common/Button';
import AnimatedComponent from '../common/AnimatedComponent';

interface ExamOverviewProps {
    onBack: () => void;
}

const ExamOverview: React.FC<ExamOverviewProps> = ({ onBack }) => {
    const { user } = useAuth();
    const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
    const [exams, setExams] = useState<Exam[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (user) {
            setLoading(true);
            Promise.all([
                api.getAttemptsForStudent(user.id),
                api.getAllExams()
            ]).then(([attemptsData, examsData]) => {
                setAttempts(attemptsData.sort((a, b) => new Date(b.endTime!).getTime() - new Date(a.endTime!).getTime()));
                setExams(examsData);
            }).finally(() => setLoading(false));
        }
    }, [user]);

    const getExamForAttempt = (attempt: ExamAttempt) => exams.find(e => e.id === attempt.examId);

    const renderContent = () => {
        if (loading) {
            return <div className="flex justify-center py-8"><Spinner size="lg" /></div>;
        }

        if (attempts.length === 0) {
            return <p className="text-center text-gray-500 dark:text-gray-400 py-8">You have no completed exam history.</p>;
        }

        return (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {attempts.map((attempt, index) => {
                    const exam = getExamForAttempt(attempt);
                    if (!exam) return null;

                    return (
                        <div 
                            key={attempt.id} 
                            className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 flex flex-col hover:shadow-xl hover:-translate-y-1 transition-all duration-300 border-l-4 border-primary-500 animate-fade-in"
                            style={{ animationDelay: `${index * 50}ms` }}
                        >
                            <h4 className="text-xl font-bold text-primary-600 dark:text-primary-400">{exam.title}</h4>
                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 mb-3">
                                Completed: {new Date(attempt.endTime!).toLocaleString()}
                            </p>
                            <div className="flex-grow flex items-center justify-center my-4">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                            <div className="text-center font-semibold p-2 rounded-md bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-200">
                                Status: Completed
                            </div>
                        </div>
                    );
                })}
            </div>
        );
    };

    return (
        <AnimatedComponent>
            <div className="space-y-6">
                <div className="flex justify-between items-center">
                    <div>
                        <h2 className="text-3xl font-bold">My Exam History</h2>
                        <p className="text-lg text-gray-600 dark:text-gray-400">A detailed log of all your completed exams.</p>
                    </div>
                    <Button onClick={onBack} variant="secondary">
                        &larr; Back to Dashboard
                    </Button>
                </div>
                {renderContent()}
            </div>
        </AnimatedComponent>
    );
};

export default ExamOverview;