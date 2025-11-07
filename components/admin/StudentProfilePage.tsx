import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../../services/api';
import { User, ExamAttempt, Exam } from '../../types';
import { useToast } from '../../hooks/useToast';
import Spinner from '../common/Spinner';
import Button from '../common/Button';
import AttemptReviewModal from '../common/AttemptReviewModal';
import AnimatedComponent from '../common/AnimatedComponent';

interface StudentProfilePageProps {
    student: User;
    onBack: () => void;
}

const StudentProfilePage: React.FC<StudentProfilePageProps> = ({ student, onBack }) => {
    const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
    const [exams, setExams] = useState<Exam[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const { addToast } = useToast();
    const [reviewingAttempt, setReviewingAttempt] = useState<ExamAttempt | null>(null);

    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true);
            try {
                const [attemptsData, examsData] = await Promise.all([
                    api.getAllAttempts(),
                    api.getAllExams(),
                ]);
                setAttempts(attemptsData);
                setExams(examsData);
            } catch (err: any) {
                addToast({ id: 'fetch-profile-err', type: 'error', title: 'Error', message: 'Could not load student profile data.' });
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, [addToast]);

    const studentPerformanceData = useMemo(() => {
        const studentAttempts = attempts
            .filter(a => a.studentId === student.id && a.endTime)
            .sort((a, b) => new Date(b.endTime!).getTime() - new Date(a.endTime!).getTime());
            
        const totalExamsTaken = studentAttempts.length;

        if (totalExamsTaken === 0) {
            return {
                totalExamsTaken: 0,
                averageScore: 0,
                passRate: 0,
                attemptsWithDetails: []
            };
        }
        
        const totalScore = studentAttempts.reduce((sum, a) => sum + (a.score || 0), 0);
        const averageScore = Math.round(totalScore / totalExamsTaken);

        const attemptsWithDetails = studentAttempts.map(attempt => {
            const exam = exams.find(e => e.id === attempt.examId);
            const passingScore = exam?.passingScore ?? 50;
            const passed = attempt.score !== undefined && attempt.score >= passingScore;
            return { ...attempt, examTitle: exam?.title || 'Unknown Exam', passed };
        });

        const passedCount = attemptsWithDetails.filter(a => a.passed).length;
        const passRate = Math.round((passedCount / totalExamsTaken) * 100);

        return { totalExamsTaken, averageScore, passRate, attemptsWithDetails };
    }, [student, attempts, exams]);

    if (isLoading) {
        return (
            <div className="flex justify-center items-center p-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg min-h-[50vh]">
                <Spinner size="lg" />
            </div>
        );
    }
    
    const { totalExamsTaken, averageScore, passRate, attemptsWithDetails } = studentPerformanceData;

    return (
        <>
            <AnimatedComponent className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg">
                <div className="flex justify-between items-start mb-6">
                    <div className="flex items-center space-x-4">
                         <img 
                            src={student.profilePhotoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(student.name)}&background=4f46e5&color=fff`} 
                            alt={student.name} 
                            className="w-20 h-20 rounded-full object-cover ring-4 ring-primary-200 dark:ring-primary-800"
                        />
                        <div>
                            <h2 className="text-3xl font-bold">{student.name}</h2>
                            <p className="text-md text-gray-500 dark:text-gray-400 font-mono">{student.admissionNumber}</p>
                        </div>
                    </div>
                    <Button onClick={onBack} variant="secondary">
                        &larr; Back to Student List
                    </Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8 text-center">
                    <div className="bg-gray-100 dark:bg-gray-900 p-4 rounded-lg">
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Exams Taken</p>
                        <p className="text-3xl font-bold text-primary-600 dark:text-primary-400">{totalExamsTaken}</p>
                    </div>
                    <div className="bg-gray-100 dark:bg-gray-900 p-4 rounded-lg">
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Average Score</p>
                        <p className={`text-3xl font-bold ${averageScore >= 50 ? 'text-green-600' : 'text-red-500'}`}>{averageScore}%</p>
                    </div>
                     <div className="bg-gray-100 dark:bg-gray-900 p-4 rounded-lg">
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Pass Rate</p>
                        <p className={`text-3xl font-bold ${passRate >= 50 ? 'text-green-600' : 'text-red-500'}`}>{passRate}%</p>
                    </div>
                </div>

                <h3 className="text-xl font-semibold mb-4">Exam History</h3>
                <div className="overflow-x-auto max-h-96">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 dark:bg-gray-700/50 sticky top-0">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-primary-800 dark:text-primary-300 uppercase tracking-wider">Exam Title</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-primary-800 dark:text-primary-300 uppercase tracking-wider">Score</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-primary-800 dark:text-primary-300 uppercase tracking-wider">Status</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-primary-800 dark:text-primary-300 uppercase tracking-wider">Date Taken</th>
                                <th className="px-4 py-3 text-left text-xs font-semibold text-primary-800 dark:text-primary-300 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y dark:divide-gray-700">
                            {attemptsWithDetails.map((attempt, index) => (
                                <tr key={attempt.id}>
                                    <td className="px-4 py-3 font-medium">{attempt.examTitle}</td>
                                    <td className="px-4 py-3"><span className={`font-bold ${attempt.passed ? 'text-green-600' : 'text-red-500'}`}>{attempt.score}%</span></td>
                                    <td className="px-4 py-3">
                                        <span className={`px-2 py-1 text-xs font-bold rounded-full ${attempt.passed ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'}`}>
                                            {attempt.passed ? 'Passed' : 'Failed'}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">{new Date(attempt.endTime!).toLocaleDateString()}</td>
                                    <td className="px-4 py-3">
                                        <Button size="sm" variant="secondary" onClick={() => setReviewingAttempt(attempt)}>
                                            View Attempt
                                        </Button>
                                    </td>
                                </tr>
                            ))}
                             {attemptsWithDetails.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="text-center py-6 text-gray-500">This student has not completed any exams yet.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </AnimatedComponent>

            {reviewingAttempt && (
                <AttemptReviewModal
                    attempt={reviewingAttempt}
                    student={student}
                    onClose={() => setReviewingAttempt(null)}
                />
            )}
        </>
    );
};

export default StudentProfilePage;
