import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/api';
import { ExamAttempt, User, Role, Exam } from '../../types';
import Spinner from './Spinner';
import { useToast } from '../../hooks/useToast';
import Button from './Button';
import AttemptReviewModal from './AttemptReviewModal';

interface ExamResultsProps {
    exam: Exam;
}

const ExamResults: React.FC<ExamResultsProps> = ({ exam }) => {
    const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
    const [students, setStudents] = useState<User[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const { addToast } = useToast();
    const [reviewingAttempt, setReviewingAttempt] = useState<ExamAttempt | null>(null);

    const fetchData = useCallback(async () => {
        if (!exam) return;
        setIsLoading(true);
        try {
            const [attemptsData, studentsData] = await Promise.all([
                api.getExamResults(exam.id),
                api.getUsersByRole(Role.STUDENT),
            ]);
            setAttempts(attemptsData);
            setStudents(studentsData);
        } catch (err: any) {
            addToast({ id: `fetch-results-err-${exam.id}`, type: 'error', title: 'Error', message: 'Could not fetch exam results.' });
        } finally {
            setIsLoading(false);
        }
    }, [exam, addToast]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const getStudent = (studentId: string) => {
        return students.find(s => s.id === studentId);
    };

    if (isLoading) {
        return <div className="flex justify-center p-8"><Spinner /></div>;
    }

    if (attempts.length === 0) {
        return <p className="text-gray-500 text-center py-4">No attempts have been submitted for this exam yet.</p>;
    }

    return (
        <>
            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="bg-primary-50 dark:bg-gray-700/50 border-b-2 border-primary-200 dark:border-gray-700">
                        <tr>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-primary-800 dark:text-primary-300 uppercase tracking-wider">Student</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-primary-800 dark:text-primary-300 uppercase tracking-wider">Score</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-primary-800 dark:text-primary-300 uppercase tracking-wider">Submitted At</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-primary-800 dark:text-primary-300 uppercase tracking-wider">Status</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-primary-800 dark:text-primary-300 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {attempts.sort((a, b) => (b.score ?? -1) - (a.score ?? -1)).map((attempt, index) => (
                            <tr 
                                key={attempt.id} 
                                className="border-b dark:border-gray-700 hover:bg-primary-50/50 dark:hover:bg-gray-700/50 transition-colors duration-200 animate-fade-in"
                                style={{ animationDelay: `${index * 50}ms` }}
                            >
                                <td className="px-4 py-2 font-medium">{getStudent(attempt.studentId)?.name || 'Unknown Student'}</td>
                                <td className="px-4 py-2">
                                    <span className={`font-bold ${attempt.score !== undefined && attempt.score >= 50 ? 'text-green-600' : 'text-red-600'}`}>
                                        {attempt.score !== undefined ? `${attempt.score}%` : 'N/A'}
                                    </span>
                                </td>
                                <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400">
                                    {attempt.endTime ? new Date(attempt.endTime).toLocaleString() : 'N/A'}
                                </td>
                                <td className="px-4 py-2">
                                    <span className={`px-2 py-1 text-xs font-semibold rounded-full ${attempt.endTime ? 'bg-green-200 text-green-800' : 'bg-yellow-200 text-yellow-800'}`}>
                                        {attempt.endTime ? 'Completed' : 'In Progress'}
                                    </span>
                                </td>
                                <td className="px-4 py-2">
                                    {attempt.endTime && (
                                        <Button size="sm" variant="secondary" onClick={() => setReviewingAttempt(attempt)}>
                                            View
                                        </Button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {reviewingAttempt && getStudent(reviewingAttempt.studentId) && (
                <AttemptReviewModal
                    attempt={reviewingAttempt}
                    student={getStudent(reviewingAttempt.studentId)!}
                    onClose={() => setReviewingAttempt(null)}
                />
            )}
        </>
    );
};

export default ExamResults;