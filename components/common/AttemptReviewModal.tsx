import React from 'react';
import { ExamAttempt, User } from '../../types';
import Button from './Button';

interface AttemptReviewModalProps {
    attempt: ExamAttempt;
    student: User;
    onClose: () => void;
}

const AttemptReviewModal: React.FC<AttemptReviewModalProps> = ({ attempt, student, onClose }) => {
    const { questions = [], answers = [] } = attempt;

    const getAnswerForQuestion = (questionId: string) => {
        return answers.find(a => a.questionId === questionId);
    };

    return (
        <div className="fixed inset-0 bg-black/70 z-50 flex justify-center items-center p-4 animate-fade-in" onClick={onClose}>
            <div 
                className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-3xl h-[90vh] flex flex-col" 
                onClick={e => e.stopPropagation()}
            >
                <header className="p-4 border-b dark:border-gray-700 flex justify-between items-center flex-shrink-0">
                    <div>
                        <h3 className="text-xl font-semibold">Reviewing Attempt for {student.name}</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">Score: <span className="font-bold">{attempt.score}%</span></p>
                    </div>
                    <button onClick={onClose} className="text-2xl text-gray-500 hover:text-gray-800 dark:hover:text-gray-200">&times;</button>
                </header>
                
                <main className="flex-grow overflow-y-auto p-6 space-y-6">
                    {questions.map((question, index) => {
                        const studentAnswer = getAnswerForQuestion(question.id);
                        const studentChoiceIndex = studentAnswer ? Number(studentAnswer.answer) : -1;
                        const correctChoiceIndex = Number(question.correctAnswer);

                        return (
                            <div key={question.id} className="p-4 border rounded-lg dark:border-gray-600 bg-gray-50 dark:bg-gray-700/50">
                                <p className="font-semibold mb-3"><span className="font-bold">{index + 1}.</span> {question.text}</p>
                                {question.imageUrl && (
                                    <div className="mb-3">
                                        <img src={question.imageUrl} alt="Question visual" className="max-h-40 rounded-md shadow-sm" />
                                    </div>
                                )}
                                <div className="space-y-2">
                                    {question.choices?.map((choice, choiceIndex) => {
                                        const isStudentAnswer = choiceIndex === studentChoiceIndex;
                                        const isCorrectAnswer = choiceIndex === correctChoiceIndex;
                                        
                                        let choiceClasses = "flex items-center p-2 border rounded-md text-sm ";
                                        if (isCorrectAnswer) {
                                            choiceClasses += "bg-green-100 dark:bg-green-900/50 border-green-400 dark:border-green-600 font-medium text-green-800 dark:text-green-200";
                                        } else if (isStudentAnswer) {
                                            choiceClasses += "bg-red-100 dark:bg-red-900/50 border-red-400 dark:border-red-600 font-medium text-red-800 dark:text-red-200";
                                        } else {
                                            choiceClasses += "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-600";
                                        }

                                        return (
                                            <div key={choiceIndex} className={choiceClasses}>
                                                {isCorrectAnswer && (
                                                    <svg className="w-5 h-5 mr-2 text-green-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                                                    </svg>
                                                )}
                                                {isStudentAnswer && !isCorrectAnswer && (
                                                    <svg className="w-5 h-5 mr-2 text-red-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                                    </svg>
                                                )}
                                                <span>{choice}</span>
                                            </div>
                                        );
                                    })}
                                    {studentChoiceIndex === -1 && (
                                        <div className="p-2 border rounded-md text-sm bg-yellow-100 dark:bg-yellow-900/50 border-yellow-400 dark:border-yellow-600 text-yellow-800 dark:text-yellow-200">
                                            Not Answered
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </main>

                <footer className="p-4 border-t dark:border-gray-700 text-right flex-shrink-0">
                    <Button onClick={onClose} variant="primary">Close</Button>
                </footer>
            </div>
        </div>
    );
};

export default AttemptReviewModal;
