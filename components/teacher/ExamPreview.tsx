
import React, { useState } from 'react';
import { Exam, Question } from '../../types';
import Button from '../common/Button';
import AnimatedComponent from '../common/AnimatedComponent';

interface ExamPreviewProps {
  exam: Exam;
  questions: Question[];
  onClose: () => void;
}

const ExamPreview: React.FC<ExamPreviewProps> = ({ exam, questions, onClose }) => {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);

  const currentQuestion = questions[currentQuestionIndex];

  return (
    <div className="fixed inset-0 bg-gray-900/90 z-50 flex flex-col p-4 sm:p-8 animate-fade-in">
      {/* Header */}
      <header className="flex-shrink-0 flex justify-between items-center mb-4 p-4 bg-gray-100 dark:bg-gray-800 rounded-lg shadow-lg">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">Preview: {exam.title}</h1>
          <p className="text-sm text-gray-500">
            Question {currentQuestionIndex + 1} of {questions.length} ({exam.durationMinutes} minutes)
          </p>
        </div>
        <Button onClick={onClose} variant="secondary" size="sm">
          Close Preview
        </Button>
      </header>

      {/* Main Content */}
      <main className="flex-grow p-4 sm:p-6 bg-white dark:bg-gray-800 rounded-lg shadow-inner overflow-y-auto">
        {questions.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500">
            <p>This exam has no questions yet.</p>
          </div>
        ) : (
          currentQuestion && (
            <AnimatedComponent key={currentQuestion.id}>
              <div className="prose dark:prose-invert max-w-none">
                {currentQuestion.imageUrl && (
                  <div className="mb-4 flex justify-center">
                    <img
                      src={currentQuestion.imageUrl}
                      alt="Question illustration"
                      className="max-w-full md:max-w-md max-h-80 object-contain rounded-lg shadow-md"
                    />
                  </div>
                )}
                <p className="text-lg font-semibold mb-4">{currentQuestion.text}</p>
                <div className="space-y-3 not-prose">
                  {currentQuestion.choices?.map((choice, index) => {
                    const isCorrect = index === currentQuestion.correctAnswer;
                    return (
                      <div
                        key={index}
                        className={`flex items-center p-3 border rounded-lg
                          ${isCorrect
                            ? 'bg-green-100 dark:bg-green-900/50 border-green-400 dark:border-green-600'
                            : 'bg-gray-50 dark:bg-gray-700/50 border-gray-200 dark:border-gray-600'
                          }`}
                      >
                        <span className={`font-medium ${isCorrect ? 'text-green-800 dark:text-green-200' : ''}`}>
                          {choice} {isCorrect && '(Correct Answer)'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </AnimatedComponent>
          )
        )}
      </main>

      {/* Footer */}
      {questions.length > 0 && (
          <footer className="flex-shrink-0 mt-4 p-4 bg-gray-100 dark:bg-gray-800 rounded-lg shadow-lg flex justify-between items-center">
          <Button
            onClick={() => setCurrentQuestionIndex((i) => i - 1)}
            disabled={currentQuestionIndex === 0}
            variant="secondary"
          >
            Previous
          </Button>
          <Button
            onClick={() => setCurrentQuestionIndex((i) => i + 1)}
            disabled={currentQuestionIndex === questions.length - 1}
          >
            Next
          </Button>
        </footer>
      )}
    </div>
  );
};

export default ExamPreview;
