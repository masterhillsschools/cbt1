import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../../services/api';
import { User, ExamAttempt, Exam, Role } from '../../types';
import { useToast } from '../../hooks/useToast';
import Spinner from '../common/Spinner';
import Input from '../common/Input';
import Button from '../common/Button';
import AttemptReviewModal from '../common/AttemptReviewModal';

const StudentPerformanceView: React.FC = () => {
    const [students, setStudents] = useState<User[]>([]);
    const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
    const [exams, setExams] = useState<Exam[]>([]);
    const [selectedStudent, setSelectedStudent] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const { addToast } = useToast();
    const [reviewingAttempt, setReviewingAttempt] = useState<ExamAttempt | null>(null);

    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true);
            try {
                const [studentsData, attemptsData, examsData] = await Promise.all([
                    api.getUsersByRole(Role.STUDENT),
                    api.getAllAttempts(),
                    api.getAllExams(),
                ]);
                setStudents(studentsData);
                setAttempts(attemptsData);
                setExams(examsData);
            } catch (err: any) {
                addToast({ id: 'fetch-perf-err', type: 'error', title: 'Error', message: 'Could not load student performance data.' });
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, [addToast]);

    const filteredStudents = useMemo(() => {
        return students.filter(student => 
            student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            student.admissionNumber?.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [students, searchTerm]);

    const studentPerformanceData = useMemo(() => {
        if (!selectedStudent) return null;
        
        const studentAttempts = attempts
            .filter(a => a.studentId === selectedStudent.id && a.endTime)
            .sort((a, b) => new Date(b.endTime!).getTime() - new Date(a.endTime!).getTime());
            
        const totalExamsTaken = studentAttempts.length;

        if (totalExamsTaken === 0) {
            return {
                totalExamsTaken: 0,
                averageScore: 0,
                attemptsWithDetails: []
            };
        }
        
        const totalScore = studentAttempts.reduce((sum, a) => sum + (a.score || 0), 0);
        const averageScore = Math.round(totalScore / totalExamsTaken);

        const attemptsWithDetails = studentAttempts.map(attempt => {
            const exam = exams.find(e => e.id === attempt.examId);
            const passingScore = exam?.passingScore ?? 50;
            const passed = attempt.score !== undefined && attempt.score >= passingScore;
            return {
                ...attempt,
                examTitle: exam?.title || 'Unknown Exam',
                passed,
            };
        });

        return {
            totalExamsTaken,
            averageScore,
            attemptsWithDetails,
        };
    }, [selectedStudent, attempts, exams]);


    const renderStudentDetails = () => {
        if (!selectedStudent) {
            return (
                <div className="flex items-center justify-center h-full text-center text-gray-500 dark:text-gray-400">
                    <div>
                        <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                        <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">Select a student</h3>
                        <p className="mt-1 text-sm text-gray-500">Choose a student from the list to view their performance details.</p>
                    </div>
                </div>
            );
        }

        if (!studentPerformanceData) return null;

        const { totalExamsTaken, averageScore, attemptsWithDetails } = studentPerformanceData;

        return (
             <div className="animate-fade-in">
                <div className="flex items-center space-x-4 mb-6 pb-4 border-b dark:border-gray-700">
                    <img 
                        src={selectedStudent.profilePhotoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(selectedStudent.name)}&background=4f46e5&color=fff`} 
                        alt={selectedStudent.name} 
                        className="w-16 h-16 rounded-full object-cover"
                    />
                    <div>
                        <h3 className="text-2xl font-bold">{selectedStudent.name}</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 font-mono">{selectedStudent.admissionNumber}</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                    <div className="bg-gray-100 dark:bg-gray-900 p-4 rounded-lg text-center">
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Exams Taken</p>
                        <p className="text-3xl font-bold text-primary-600 dark:text-primary-400">{totalExamsTaken}</p>
                    </div>
                     <div className="bg-gray-100 dark:bg-gray-900 p-4 rounded-lg text-center">
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Average Score</p>
                        <p className={`text-3xl font-bold ${averageScore >= 50 ? 'text-green-600' : 'text-red-500'}`}>{averageScore}%</p>
                    </div>
                </div>

                <h4 className="text-lg font-semibold mb-2">Exam History</h4>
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
                                <tr 
                                    key={attempt.id}
                                    className="animate-fade-in"
                                    style={{ animationDelay: `${index * 50}ms` }}
                                >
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
                                            View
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
            </div>
        );
    };

    if (isLoading) {
        return <div className="flex justify-center items-center p-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg"><Spinner size="lg" /></div>;
    }

    return (
        <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-1 bg-white dark:bg-gray-800 p-4 rounded-lg shadow-lg">
                    <h3 className="text-xl font-semibold mb-4">Students</h3>
                    <Input
                        type="search"
                        placeholder="Search students..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="mb-4"
                    />
                    <div className="overflow-y-auto max-h-[60vh]">
                        <ul className="space-y-2 pr-2">
                            {filteredStudents.map(student => (
                                <li key={student.id}>
                                    <button 
                                        onClick={() => setSelectedStudent(student)}
                                        className={`w-full text-left p-2 rounded-md flex items-center space-x-3 transition-colors ${selectedStudent?.id === student.id ? 'bg-primary-600 text-white' : 'hover:bg-gray-100 dark:hover:bg-gray-700'}`}
                                    >
                                        <img src={student.profilePhotoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(student.name)}&background=4f46e5&color=fff`} alt={student.name} className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
                                        <span className="font-medium truncate">{student.name}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
                <div className="md:col-span-2 bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg">
                    {renderStudentDetails()}
                </div>
            </div>
            {reviewingAttempt && selectedStudent && (
                <AttemptReviewModal
                    attempt={reviewingAttempt}
                    student={selectedStudent}
                    onClose={() => setReviewingAttempt(null)}
                />
            )}
        </>
    );
};

export default StudentPerformanceView;