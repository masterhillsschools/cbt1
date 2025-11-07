import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Exam, Question, ExamAttempt, QuestionType } from '../../types';
import Button from '../common/Button';
import useFullScreen from '../../hooks/useFullScreen';
import useAntiCheat from '../../hooks/useAntiCheat';
import { useAuth } from '../../hooks/useAuth';
import { api } from '../../services/api';
import { useToast } from '../../hooks/useToast';
import AnimatedComponent from '../common/AnimatedComponent';
import ConfirmationModal from '../common/ConfirmationModal';

interface ExamTakerProps {
  exam: Exam;
  questions: Question[];
  attempt: ExamAttempt;
  onForceSubmit: () => void;
}

const ExamTaker: React.FC<ExamTakerProps> = ({ exam, questions, attempt, onForceSubmit }) => {
  const [answers, setAnswers] = useState<Record<string, string | number>>({});
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(exam.durationMinutes * 60);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const { addToast } = useToast();
  const { user } = useAuth();
  const hasStartedRef = useRef(false);

  const examContainerRef = useRef<HTMLDivElement>(null);
  const { isFullScreen, requestFullScreen } = useFullScreen(examContainerRef);

  const forceSubmit = useCallback(async () => {
    setIsSubmitting(true);
    // Fix: Use Object.keys to create a properly typed array of answers.
    const formattedAnswers = Object.keys(answers).map((questionId) => ({ questionId, answer: answers[questionId] }));
    try {
      await api.submitExam(attempt.id, formattedAnswers);
      addToast({id: 'force_submit_ok', type: 'info', title: 'Exam Submitted', message: 'Your exam was submitted due to a violation or time running out.'});
    } catch (err: any) {
       addToast({id: 'force_submit_err', type: 'error', title: 'Submission Error', message: err.message});
    } finally {
        setIsSubmitting(false);
        onForceSubmit();
    }
  }, [answers, attempt.id, onForceSubmit, addToast]);

  const { violations, limit } = useAntiCheat(forceSubmit);
  const currentQuestion = questions[currentQuestionIndex];

  useEffect(() => {
    if (!isFullScreen) {
      return; // Timer is paused if not in fullscreen
    }

    if (!hasStartedRef.current) {
      hasStartedRef.current = true; // Mark exam as started
    }

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          forceSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isFullScreen, forceSubmit]);

  useEffect(() => {
    // Show warning only once when user leaves fullscreen after starting.
    if (!isFullScreen && hasStartedRef.current) {
       addToast({
           id: 'fullscreen_warn', 
           type: 'warning', 
           title: 'Full Screen Required', 
           message: 'Please re-enter full screen mode to continue the exam.',
           duration: 7000,
        });
    }
  }, [isFullScreen, addToast]);

  useEffect(() => {
    // We don't want to show a toast for 0 violations on page load, or when the limit is reached (forceSubmit shows its own toast).
    if (violations > 0 && violations < limit) {
        addToast({
            id: `violation-warning-${violations}`,
            type: 'warning',
            title: 'Anti-Cheat Violation Warning',
            message: `You have ${violations} of ${limit} violations. Exceeding the limit will automatically submit your exam.`,
            duration: 7000,
        });
    }
  }, [violations, limit, addToast]);

  const handleAnswerChange = (questionId: string, answer: string | number) => {
    setAnswers(prev => ({ ...prev, [currentQuestionId]: answer }));
  };

  const executeSubmit = useCallback(async () => {
    setIsSubmitting(true);
    // Fix: Use Object.keys to create a properly typed array of answers.
    const formattedAnswers = Object.keys(answers).map((questionId) => ({ questionId, answer: answers[questionId] }));
    try {
      await api.submitExam(attempt.id, formattedAnswers);
      addToast({ id: 'submit_ok', type: 'success', title: 'Exam Submitted', message: 'Your answers have been submitted successfully.' });
      onForceSubmit(); // This will navigate away
    } catch (err: any) {
      addToast({ id: 'submit_err', type: 'error', title: 'Submission Error', message: err.message });
      setIsSubmitting(false);
    }
  }, [answers, attempt.id, onForceSubmit, addToast]);
  
  const handleFinalSubmit = useCallback(() => {
    setIsConfirmModalOpen(true);
  }, []);
  
  // Keyboard shortcuts effect
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isFullScreen || !currentQuestion) return;

      const target = event.target as HTMLElement;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) {
        return;
      }

      const key = event.key.toLowerCase();

      // Answer selection: A, B, C, D
      if (['a', 'b', 'c', 'd'].includes(key) && currentQuestion.choices) {
        event.preventDefault();
        const choiceIndex = key.charCodeAt(0) - 'a'.charCodeAt(0);
        if (choiceIndex < currentQuestion.choices.length) {
          handleAnswerChange(currentQuestion.id, choiceIndex);
        }
        return;
      }

      // Navigation and Submission
      switch (key) {
        case 'enter':
        case 'n':
          event.preventDefault();
          if (currentQuestionIndex < questions.length - 1) {
            setCurrentQuestionIndex(i => i + 1);
          } else {
            handleFinalSubmit(); // On last question, trigger submit
          }
          break;
        case 'p':
          event.preventDefault();
          if (currentQuestionIndex > 0) {
            setCurrentQuestionIndex(i => i - 1);
          }
          break;
        case 's':
          event.preventDefault();
          handleFinalSubmit(); // Allow submitting from any question
          break;
        default:
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isFullScreen, currentQuestionIndex, questions.length, handleFinalSubmit, currentQuestion]);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  
  const currentQuestionId = currentQuestion ? currentQuestion.id : '';

  return (
    <div ref={examContainerRef} className="bg-white dark:bg-gray-900 min-h-screen p-4 sm:p-8 flex flex-col">
      {!isFullScreen ? (
        <div className="flex flex-col items-center justify-center flex-grow text-center animate-fade-in">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-yellow-500 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <h2 className="text-3xl font-bold text-gray-800 dark:text-gray-100 mb-3">Full-Screen Mode Required</h2>
            <p className="text-gray-600 dark:text-gray-400 max-w-md mb-8">
                To ensure a fair and focused testing environment, please enter full-screen mode to begin your exam.
            </p>
            <Button onClick={requestFullScreen} size="lg">
                Enter Full Screen
            </Button>
        </div>
      ) : (
        <>
          <header className="flex justify-between items-center mb-4 p-4 bg-gray-100 dark:bg-gray-800 rounded-lg shadow">
            <div>
                <h1 className="text-2xl font-bold">{exam.title}</h1>
                <p className="text-sm text-gray-500">Question {currentQuestionIndex + 1} of {questions.length}</p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-center">
                  <div className={`text-2xl font-bold ${timeLeft < 300 ? 'text-red-500' : ''}`}>
                      {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
                  </div>
                  <div className="text-xs text-red-500">Violations: {violations}/{limit}</div>
              </div>
              {user && (
                <img 
                  src={user.profilePhotoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=4f46e5&color=fff`} 
                  alt={user.name} 
                  className="w-10 h-10 rounded-full object-cover ring-2 ring-offset-2 ring-offset-gray-100 dark:ring-offset-gray-800 ring-primary-500" 
                  title={`Taking exam as ${user.name}`}
                />
              )}
            </div>
          </header>
          
          <main className="flex-grow p-6 bg-gray-50 dark:bg-gray-800 rounded-lg shadow-inner overflow-y-auto">
            {currentQuestion && <AnimatedComponent key={currentQuestion.id}>
              <div className="prose dark:prose-invert max-w-none">
                {currentQuestion.imageUrl && (
                    <div className="mb-4 flex justify-center">
                        <img src={currentQuestion.imageUrl} alt="Question illustration" className="max-w-full md:max-w-md max-h-80 object-contain rounded-lg shadow-md" />
                    </div>
                )}
                <p className="text-lg font-semibold mb-4">{currentQuestion.text}</p>
                <div className="space-y-3">
                  {currentQuestion.choices?.map((choice, index) => {
                    const shortcutKey = String.fromCharCode(65 + index); // A, B, C, D
                    return (
                        <label key={index} className="flex items-center p-3 border rounded-lg cursor-pointer hover:bg-gray-100 dark:border-gray-600 dark:hover:bg-gray-700">
                            <input
                                type="radio"
                                name={currentQuestion.id}
                                value={index}
                                checked={answers[currentQuestion.id] === index}
                                onChange={() => handleAnswerChange(currentQuestion.id, index)}
                                className="h-4 w-4 text-primary-600 border-gray-300 focus:ring-primary-500"
                            />
                            <span className="ml-3 text-base flex justify-between w-full items-center">
                                <span>{choice}</span>
                                <kbd className="hidden sm:inline-block px-2 py-1.5 text-xs font-semibold text-gray-800 bg-gray-100 border border-gray-200 rounded-lg dark:bg-gray-600 dark:text-gray-100 dark:border-gray-500">
                                    {shortcutKey}
                                </kbd>
                            </span>
                        </label>
                    )
                  })}
                </div>
              </div>
            </AnimatedComponent>}
          </main>

          <footer className="mt-4 p-4 bg-gray-100 dark:bg-gray-800 rounded-lg shadow flex flex-col items-center space-y-4">
            <div className="flex flex-wrap justify-center gap-2 max-w-full">
                {questions.map((question, index) => {
                    const isAttempted = answers[question.id] !== undefined;
                    const isCurrent = currentQuestionIndex === index;
                    
                    let buttonClasses = 'w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded font-bold transition-all text-xs sm:text-sm ';
                    if (isCurrent) {
                        buttonClasses += 'ring-2 ring-offset-2 ring-primary-500 dark:ring-offset-gray-800 ';
                    }
                    if (isAttempted) {
                        buttonClasses += 'bg-green-500 text-white';
                    } else {
                        buttonClasses += 'bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-500';
                    }
                    
                    return (
                        <button
                            key={question.id}
                            onClick={() => setCurrentQuestionIndex(index)}
                            className={buttonClasses}
                            aria-label={`Go to question ${index + 1}`}
                        >
                            {index + 1}
                        </button>
                    );
                })}
            </div>
             <div className="w-full flex justify-between items-center pt-4 border-t border-gray-200 dark:border-gray-700">
                <Button
                    onClick={() => setCurrentQuestionIndex(i => i - 1)}
                    disabled={currentQuestionIndex === 0}
                    variant="secondary"
                >
                Previous <span className="hidden sm:inline-block text-xs opacity-75 ml-1">(P)</span>
                </Button>
                {currentQuestionIndex === questions.length - 1 ? (
                    <Button onClick={handleFinalSubmit} isLoading={isSubmitting} variant="primary">
                        Submit Exam <span className="hidden sm:inline-block text-xs opacity-75 ml-1">(S)</span>
                    </Button>
                ) : (
                    <Button
                        onClick={() => setCurrentQuestionIndex(i => i + 1)}
                        disabled={currentQuestionIndex === questions.length - 1}
                    >
                    Next <span className="hidden sm:inline-block text-xs opacity-75 ml-1">(N/Enter)</span>
                    </Button>
                )}
             </div>
          </footer>
        </>
      )}

      <ConfirmationModal
        isOpen={isConfirmModalOpen}
        onClose={() => setIsConfirmModalOpen(false)}
        onConfirm={executeSubmit}
        title="Confirm Submission"
        message="Are you sure you want to submit your exam? You will not be able to make any changes after this."
        confirmText="Yes, Submit Exam"
        isConfirming={isSubmitting}
      />
    </div>
  );
};

export default ExamTaker;