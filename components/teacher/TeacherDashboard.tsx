
import React, { useState, useEffect, useCallback, ChangeEvent, useRef, useMemo } from 'react';
import { api } from '../../services/api';
import { Exam, Question, QuestionType } from '../../types';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import Button from '../common/Button';
import Spinner from '../common/Spinner';
import Input from '../common/Input';
import AnimatedComponent from '../common/AnimatedComponent';
import ExamResults from '../common/ExamResults';
import ExamPreview from './ExamPreview';
import StudentPerformanceView from './StudentPerformanceView';

// Exam Form Modal
const ExamFormModal: React.FC<{
    exam: Exam | null;
    onClose: () => void;
    onSave: () => void;
}> = ({ exam, onClose, onSave }) => {
    const { user } = useAuth();
    const { addToast } = useToast();
    const [title, setTitle] = useState(exam?.title || '');
    const [description, setDescription] = useState(exam?.description || '');
    const [durationMinutes, setDurationMinutes] = useState(exam?.durationMinutes || 60);
    const [randomizeQuestions, setRandomizeQuestions] = useState(exam?.randomizeQuestions ?? true);
    const [isSaving, setIsSaving] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title || !user) return;
        setIsSaving(true);
        try {
            if (exam) {
                await api.updateExam(exam.id, { title, description, durationMinutes, randomizeQuestions });
                addToast({id: 'exam-upd-ok', type: 'success', title: 'Exam Updated', message: 'Exam details saved.'});
            } else {
                await api.createExam({ title, description, durationMinutes, teacherId: user.id, randomizeQuestions, questionIds: [] });
                addToast({id: 'exam-crt-ok', type: 'success', title: 'Exam Created', message: 'New exam has been created.'});
            }
            onSave();
            onClose();
        } catch (err: any) {
            addToast({id: 'exam-save-err', type: 'error', title: 'Save Error', message: err.message});
        } finally {
            setIsSaving(false);
        }
    };
    
    return (
        <div className="fixed inset-0 bg-black/50 z-40 flex justify-center items-center" onClick={onClose}>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
                <h3 className="text-xl font-semibold mb-4">{exam ? 'Edit Exam' : 'Create New Exam'}</h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <Input label="Exam Title" value={title} onChange={e => setTitle(e.target.value)} required />
                     <div>
                        <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description (Optional)</label>
                        <textarea
                            id="description"
                            value={description}
                            onChange={e => setDescription(e.target.value)}
                            rows={3}
                            className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
                            placeholder="A brief overview of the exam..."
                        />
                    </div>
                    <Input label="Duration (minutes)" type="number" value={durationMinutes} onChange={e => setDurationMinutes(parseInt(e.target.value, 10))} required />
                    <div className="flex items-center space-x-2 pt-2">
                        <input
                            id="randomize"
                            type="checkbox"
                            checked={randomizeQuestions}
                            onChange={e => setRandomizeQuestions(e.target.checked)}
                            className="h-4 w-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                        />
                        <label htmlFor="randomize" className="text-sm font-medium text-gray-700 dark:text-gray-300 select-none">
                            Randomize question order for each attempt
                        </label>
                    </div>
                    <div className="flex justify-end space-x-3 pt-4">
                        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
                        <Button type="submit" isLoading={isSaving}>Save Exam</Button>
                    </div>
                </form>
            </div>
        </div>
    );
};


// Question Form Modal (for Question Bank)
const QuestionFormModal: React.FC<{
    question: Question | null;
    onClose: () => void;
    onSave: () => void;
    examContext?: Exam | null;
}> = ({ question, onClose, onSave, examContext }) => {
    const { addToast } = useToast();
    const { user } = useAuth();
    const [text, setText] = useState(question?.text || '');
    const [subject, setSubject] = useState(question?.subject || '');
    const [choices, setChoices] = useState<string[]>(question?.choices || ['', '', '', '']);
    const [correctAnswer, setCorrectAnswer] = useState(question?.correctAnswer ?? 0);
    const [isSaving, setIsSaving] = useState(false);
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(question?.imageUrl || null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const handleRemoveImage = () => {
        setImageFile(null);
        setImagePreview(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    const handleChoiceChange = (index: number, value: string) => {
        const newChoices = [...choices];
        newChoices[index] = value;
        setChoices(newChoices);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;
        setIsSaving(true);
        
        let uploadedImageUrl = question?.imageUrl;

        try {
            if (imageFile) {
                uploadedImageUrl = await api.uploadQuestionImage(imageFile);
            } else if (!imagePreview && question?.imageUrl) {
                uploadedImageUrl = undefined;
            }

            const finalSubject = (examContext ? examContext.title.split(' ')[0] : subject.trim()) || 'General';

            const questionData: Omit<Question, 'id'|'teacherId'|'createdAt'> & {teacherId?: string} = {
                text,
                subject: finalSubject,
                type: QuestionType.OBJECTIVE,
                choices: choices.filter(c => c.trim() !== ''),
                correctAnswer: correctAnswer,
                imageUrl: uploadedImageUrl,
            };

            if (question) {
                await api.updateQuestion(question.id, questionData);
                addToast({id: 'q-upd-ok', type: 'success', title: 'Question Updated', message: 'Question saved successfully.'});
            } else {
                const newQuestion = await api.createQuestion({ ...questionData, teacherId: user.id });
                addToast({id: 'q-crt-ok', type: 'success', title: 'Question Added', message: 'New question added to the bank.'});
                
                if (examContext) {
                    const updatedQuestionIds = [...examContext.questionIds, newQuestion.id];
                    await api.updateExam(examContext.id, { questionIds: updatedQuestionIds });
                    addToast({ id: 'exam-q-add-ok', type: 'info', title: 'Exam Updated', message: `The new question was also added to ${examContext.title}.` });
                }
            }
            onSave();
            onClose();
        } catch (err: any) {
            addToast({id: 'q-save-err', type: 'error', title: 'Save Error', message: err.message});
        } finally {
            setIsSaving(false);
        }
    };
    
    return (
        <div className="fixed inset-0 bg-black/50 z-40 flex justify-center items-center" onClick={onClose}>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-lg" onClick={e => e.stopPropagation()}>
                <h3 className="text-xl font-semibold mb-4">{question ? 'Edit Question' : 'Add New Question to Bank'}</h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <Input label="Question Text" value={text} onChange={e => setText(e.target.value)} required />
                    {!examContext && (
                        <Input label="Subject" placeholder="e.g., Algebra, World History" value={subject} onChange={e => setSubject(e.target.value)} required />
                    )}
                    <div>
                        <Input label="Question Image (Optional)" type="file" accept="image/*" onChange={handleImageChange} ref={fileInputRef} />
                        {imagePreview && (
                            <div className="mt-2 relative w-fit">
                                <img src={imagePreview} alt="Question preview" className="max-h-40 rounded-md shadow-sm" />
                                <button 
                                    type="button" 
                                    onClick={handleRemoveImage} 
                                    className="absolute top-1 right-1 bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-lg font-bold leading-none hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500"
                                    title="Remove Image"
                                >
                                    &times;
                                </button>
                            </div>
                        )}
                    </div>
                    <div className="space-y-2 p-3 border rounded-md dark:border-gray-600">
                        <h4 className="font-medium">Choices & Correct Answer</h4>
                        {choices.map((choice, index) => (
                            <div key={index} className="flex items-center space-x-2">
                                <input type="radio" name="correctAnswer" checked={correctAnswer === index} onChange={() => setCorrectAnswer(index)} className="h-4 w-4 text-primary-600 border-gray-300 focus:ring-primary-500" />
                                <Input placeholder={`Choice ${index + 1}`} value={choice} onChange={e => handleChoiceChange(index, e.target.value)} />
                            </div>
                        ))}
                    </div>
                    <div className="flex justify-end space-x-3 pt-4">
                        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
                        <Button type="submit" isLoading={isSaving}>Save Question</Button>
                    </div>
                </form>
            </div>
        </div>
    );
};

// Add Question From Bank Modal
const AddFromBankModal: React.FC<{
    exam: Exam;
    onClose: () => void;
    onSave: () => void;
}> = ({ exam, onClose, onSave }) => {
    const { user } = useAuth();
    const { addToast } = useToast();
    const [bank, setBank] = useState<Question[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set(exam.questionIds));

    useEffect(() => {
        if (user) {
            api.getQuestionBankForTeacher(user.id)
                .then(setBank)
                .catch(() => addToast({ id: 'fetch-bank-err', type: 'error', title: 'Error', message: 'Could not load question bank.' }))
                .finally(() => setIsLoading(false));
        }
    }, [user, addToast]);

    const handleToggle = (id: string) => {
        setSelectedIds(prev => {
            const newSet = new Set(prev);
            if (newSet.has(id)) {
                newSet.delete(id);
            } else {
                newSet.add(id);
            }
            return newSet;
        });
    };

    const handleSave = async () => {
        try {
            await api.updateExam(exam.id, { questionIds: Array.from(selectedIds) });
            addToast({ id: 'exam-q-upd-ok', type: 'success', title: 'Exam Updated', message: 'Questions have been updated for this exam.' });
            onSave();
            onClose();
        } catch (err: any) {
            addToast({ id: 'exam-q-upd-err', type: 'error', title: 'Error', message: 'Could not update exam questions.' });
        }
    };
    
    return (
        <div className="fixed inset-0 bg-black/50 z-40 flex justify-center items-center" onClick={onClose}>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-2xl h-5/6 flex flex-col" onClick={e => e.stopPropagation()}>
                <h3 className="text-xl font-semibold mb-4">Add Questions from Bank</h3>
                {isLoading ? <Spinner /> : (
                    <div className="flex-grow overflow-y-auto pr-2">
                        <ul className="space-y-2">
                            {bank.map(q => (
                                <li key={q.id} className="p-2 border rounded-md dark:border-gray-700 flex items-center space-x-3">
                                    <input
                                        type="checkbox"
                                        checked={selectedIds.has(q.id)}
                                        onChange={() => handleToggle(q.id)}
                                        className="h-4 w-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                                    />
                                    <div className="flex-grow">
                                        <p className="font-medium">{q.text}</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">Subject: {q.subject}</p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
                 <div className="flex justify-end space-x-3 pt-4 border-t dark:border-gray-700 mt-4">
                    <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
                    <Button onClick={handleSave}>Save Changes</Button>
                </div>
            </div>
        </div>
    );
};

const BulkUploadModal: React.FC<{
    exam: Exam | null, // can be null if uploading from bank view
    onClose: () => void;
    onSave: () => void;
}> = ({ exam, onClose, onSave }) => {
    const { addToast } = useToast();
    const { user } = useAuth();
    const [isUploading, setIsUploading] = useState(false);
    const [subject, setSubject] = useState('');
    const fileInputRef = useRef<HTMLInputElement>(null);

    const parseTxt = (content: string): Omit<Question, 'id' | 'teacherId' | 'subject' | 'createdAt'>[] => {
        const questions: Omit<Question, 'id' | 'teacherId' | 'subject' | 'createdAt'>[] = [];
        const blocks = content.trim().split(/\n\s*\n/);
        for (const block of blocks) {
            const lines = block.split('\n').filter(l => l.trim() !== '');
            if (lines.length === 0) continue;
            
            const text = lines[0];
            const choices = lines.slice(1).map(l => l.startsWith('*') ? l.substring(1) : l);
            const correctAnswerIndex = lines.slice(1).findIndex(l => l.startsWith('*'));
            if (correctAnswerIndex === -1 || choices.length === 0) {
                throw new Error(`Objective question "${text.substring(0,20)}..." is missing choices or a correct answer marker (*).`);
            }
            questions.push({
                text,
                type: QuestionType.OBJECTIVE,
                choices,
                correctAnswer: correctAnswerIndex,
            });
        }
        return questions;
    };
    
    const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file || !user) return;

        setIsUploading(true);
        try {
            const content = await file.text();
            let parsedQuestions: Omit<Question, 'id' | 'teacherId' | 'subject' | 'createdAt'>[] = [];

            if (file.name.endsWith('.txt')) {
                parsedQuestions = parseTxt(content);
            } else {
                throw new Error("Unsupported file type. Please use .txt");
            }

            if(parsedQuestions.length === 0) {
                throw new Error("No questions found in the file.");
            }
            
            const finalSubject = (exam ? exam.title.split(' ')[0] : subject.trim()) || 'General';
            const questionsToCreate = parsedQuestions.map(q => ({...q, teacherId: user.id, subject: finalSubject}));
            const newQuestions = await api.bulkCreateQuestions(questionsToCreate);
            addToast({id: 'bulk-ok', type: 'success', title: 'Upload Successful', message: `${newQuestions.length} questions were added to the bank.`});
            
            if (exam) {
                const newQuestionIds = newQuestions.map(q => q.id);
                const updatedQuestionIds = [...new Set([...exam.questionIds, ...newQuestionIds])];
                await api.updateExam(exam.id, { questionIds: updatedQuestionIds });
                addToast({id: 'bulk-exam-add-ok', type: 'info', title: 'Exam Updated', message: `The new questions were also added to ${exam.title}.`});
            }

            onSave();
            onClose();

        } catch (err: any) {
             addToast({id: 'bulk-err', type: 'error', title: 'Upload Failed', message: err.message});
        } finally {
            setIsUploading(false);
            if(fileInputRef.current) fileInputRef.current.value = "";
        }
    };

    const handleDownloadSampleTxt = () => {
        const txtContent = `What is the capital of France?\nLondon\nBerlin\n*Paris\nMadrid\n\nWhich planet is known as the Red Planet?\n*Mars\nJupiter\nSaturn\nVenus`;
        const blob = new Blob([txtContent], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", "question_upload_sample.txt");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };
    
    return (
        <div className="fixed inset-0 bg-black/50 z-40 flex justify-center items-center" onClick={onClose}>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-lg" onClick={e => e.stopPropagation()}>
                <h3 className="text-xl font-semibold mb-4">Bulk Upload Questions</h3>
                <div className="space-y-4 text-sm text-gray-600 dark:text-gray-400">
                    <p>Upload a <code>.txt</code> file with questions formatted as shown below. Each question and its choices should be separated by a blank line.</p>
                    <div className="p-3 bg-gray-100 dark:bg-gray-900 rounded-md text-xs font-mono">
                        <p>What is the capital of France?</p>
                        <p>London</p>
                        <p className="text-green-600 dark:text-green-400">*Paris</p>
                        <p>Madrid</p>
                        <br />
                        <p>Which planet is the Red Planet?</p>
                        <p className="text-green-600 dark:text-green-400">*Mars</p>
                        <p>Jupiter</p>
                    </div>
                    <p>Mark the correct answer by prefixing it with an asterisk (<code>*</code>).</p>
                    <button onClick={handleDownloadSampleTxt} className="text-sm text-primary-600 hover:text-primary-500 dark:text-primary-400 dark:hover:text-primary-300 font-medium">
                        Download Sample .txt
                    </button>
                    {!exam && (
                        <Input 
                            label="Subject for all uploaded questions" 
                            placeholder="e.g. General Science" 
                            value={subject} 
                            onChange={e => setSubject(e.target.value)} 
                            required
                        />
                    )}
                    <Input type="file" accept=".txt" onChange={handleFileChange} ref={fileInputRef} disabled={isUploading} />
                </div>
                <div className="flex justify-end space-x-3 pt-4 mt-2">
                    <Button type="button" variant="secondary" onClick={onClose} disabled={isUploading}>Close</Button>
                </div>
            </div>
        </div>
    );
};

// Exam Settings Component
const ExamSettings: React.FC<{
    exam: Exam;
    onSave: (updatedExam: Exam) => void;
}> = ({ exam, onSave }) => {
    const { addToast } = useToast();
    const [settings, setSettings] = useState({
        passingScore: exam.passingScore ?? 50,
        retakeLimit: exam.retakeLimit ?? 1,
        startDate: exam.startDate,
        endDate: exam.endDate,
    });
    const [isSaving, setIsSaving] = useState(false);
    
    // Helper to format ISO string to datetime-local string
    const toDateTimeLocal = (isoString: string | null | undefined): string => {
        if (!isoString) return '';
        const date = new Date(isoString);
        // Adjust for timezone offset to display correctly in the input
        date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
        try {
            return date.toISOString().slice(0, 16);
        } catch (e) {
            return '';
        }
    };

    const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
        const { name, value, type } = e.target;
        setSettings(prev => ({
            ...prev,
            [name]: type === 'number' ? parseInt(value, 10) : value,
        }));
    };
    
    const handleDateChange = (e: ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        // Convert local datetime string back to ISO string (UTC)
        const isoValue = value ? new Date(value).toISOString() : null;
        setSettings(prev => ({ ...prev, [name]: isoValue }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        try {
            const updatedExam = await api.updateExam(exam.id, settings);
            addToast({id: 'settings-save-ok', type: 'success', title: 'Settings Saved', message: 'Exam settings have been updated.'});
            onSave(updatedExam);
        } catch (err: any) {
            addToast({id: 'settings-save-err', type: 'error', title: 'Save Error', message: err.message});
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <AnimatedComponent>
            <form onSubmit={handleSubmit} className="space-y-6 max-w-lg">
                <Input
                    label="Passing Score (%)"
                    name="passingScore"
                    type="number"
                    min="0"
                    max="100"
                    value={settings.passingScore}
                    onChange={handleInputChange}
                    required
                />
                <Input
                    label="Retake Limit (0 for unlimited)"
                    name="retakeLimit"
                    type="number"
                    min="0"
                    value={settings.retakeLimit}
                    onChange={handleInputChange}
                    required
                />
                <Input
                    label="Availability Start Date"
                    name="startDate"
                    type="datetime-local"
                    value={toDateTimeLocal(settings.startDate)}
                    onChange={handleDateChange}
                />
                <Input
                    label="Availability End Date"
                    name="endDate"
                    type="datetime-local"
                    value={toDateTimeLocal(settings.endDate)}
                    onChange={handleDateChange}
                />
                <div className="flex justify-end">
                    <Button type="submit" isLoading={isSaving}>Save Settings</Button>
                </div>
            </form>
        </AnimatedComponent>
    );
};


// Main Component
const TeacherDashboard: React.FC = () => {
    const { user } = useAuth();
    const { addToast } = useToast();
    
    // Global state
    const [managementView, setManagementView] = useState<'exams' | 'bank' | 'studentPerformance'>('exams');
    const [isLoading, setIsLoading] = useState(true);

    // Exam-related state
    const [exams, setExams] = useState<Exam[]>([]);
    const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
    const [examQuestions, setExamQuestions] = useState<Question[]>([]);
    const [examStatusFilter, setExamStatusFilter] = useState<'all' | 'active' | 'upcoming' | 'past'>('all');


    // Bank-related state
    const [questionBank, setQuestionBank] = useState<Question[]>([]);
    const [bankSearchTerm, setBankSearchTerm] = useState('');
    const [bankSubjectFilter, setBankSubjectFilter] = useState('');

    // Modal states
    const [isExamModalOpen, setIsExamModalOpen] = useState(false);
    const [editingExam, setEditingExam] = useState<Exam | null>(null);
    const [isQuestionModalOpen, setIsQuestionModalOpen] = useState(false);
    const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
    const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
    const [isAddFromBankModalOpen, setIsAddFromBankModalOpen] = useState(false);
    const [selectedExamView, setSelectedExamView] = useState<'questions' | 'results' | 'settings'>('questions');
    const [isPreviewing, setIsPreviewing] = useState(false);

    const getExamStatus = useCallback((exam: Exam): 'active' | 'upcoming' | 'past' => {
        const now = new Date();
        const start = exam.startDate ? new Date(exam.startDate) : null;
        const end = exam.endDate ? new Date(exam.endDate) : null;

        if (end && end < now) return 'past';
        if (start && start > now) return 'upcoming';
        if ((!start || start <= now) && (!end || end >= now)) return 'active';
        return 'past'; // Default for invalid ranges
    }, []);

    const filteredExams = useMemo(() => {
        if (examStatusFilter === 'all') {
            return exams;
        }
        return exams.filter(exam => getExamStatus(exam) === examStatusFilter);
    }, [exams, examStatusFilter, getExamStatus]);

    const bankSubjects = useMemo(() => {
        const subjects = new Set(questionBank.map(q => q.subject));
        return ['All Subjects', ...Array.from(subjects).sort()];
    }, [questionBank]);

    const filteredQuestionBank = useMemo(() => {
        return questionBank.filter(question => {
            const matchesSubject = bankSubjectFilter === '' || bankSubjectFilter === 'All Subjects' || question.subject === bankSubjectFilter;
            const matchesSearch = bankSearchTerm.trim() === '' || question.text.toLowerCase().includes(bankSearchTerm.toLowerCase());
            return matchesSubject && matchesSearch;
        });
    }, [questionBank, bankSearchTerm, bankSubjectFilter]);

    const fetchExams = useCallback(async () => {
        if (!user) return;
        setIsLoading(true);
        try {
            const data = await api.getExamsForTeacher(user.id);
            setExams(data);
        } catch (err: any) {
            addToast({id: 'fetch-exams-err', type: 'error', title: 'Error', message: 'Could not fetch exams.'});
        } finally {
            setIsLoading(false);
        }
    }, [user, addToast]);
    
    const fetchQuestionBank = useCallback(async () => {
        if (!user) return;
        setIsLoading(true);
        try {
            const data = await api.getQuestionBankForTeacher(user.id);
            setQuestionBank(data);
        } catch (err: any) {
            addToast({id: 'fetch-bank-err', type: 'error', title: 'Error', message: 'Could not fetch question bank.'});
        } finally {
            setIsLoading(false);
        }
    }, [user, addToast]);

    const fetchExamQuestions = useCallback(async (exam: Exam) => {
        setIsLoading(true);
        try {
            const data = await api.getQuestionsForExam(exam.id);
            setExamQuestions(data);
            const refreshedExam = { ...exam, questionIds: data.map(q => q.id) };
            setSelectedExam(refreshedExam);
            setExams(prev => prev.map(e => e.id === exam.id ? refreshedExam : e));
        } catch (err: any) {
            addToast({id: 'fetch-q-err', type: 'error', title: 'Error', message: 'Could not fetch exam questions.'});
        } finally {
            setIsLoading(false);
        }
    }, [addToast]);

    useEffect(() => {
        if (managementView === 'exams') fetchExams();
        else if(managementView === 'bank') fetchQuestionBank();
    }, [managementView, fetchExams, fetchQuestionBank]);

    const handleSelectExam = (exam: Exam) => {
        setSelectedExam(exam);
        setSelectedExamView('questions');
        fetchExamQuestions(exam);
    };

    const handleDeleteExam = async (examId: string) => {
        if (window.confirm('Are you sure you want to delete this exam? Questions will remain in the bank.')) {
            try {
                await api.deleteExam(examId);
                addToast({id: 'del-exam-ok', type: 'success', title: 'Exam Deleted', message: 'The exam was successfully deleted.'});
                fetchExams();
                if (selectedExam?.id === examId) setSelectedExam(null);
            } catch (err: any) {
                 addToast({id: 'del-exam-err', type: 'error', title: 'Error', message: 'Could not delete exam.'});
            }
        }
    };
    
    const handleDeleteQuestionFromBank = async (questionId: string) => {
        if (window.confirm('Are you sure you want to delete this question from the bank? It will also be removed from all exams.')) {
            try {
                await api.deleteQuestion(questionId);
                addToast({id: 'del-q-ok', type: 'success', title: 'Question Deleted', message: 'The question was deleted.'});
                fetchQuestionBank();
                if (selectedExam) fetchExamQuestions(selectedExam);
            } catch (err: any) {
                 addToast({id: 'del-q-err', type: 'error', title: 'Error', message: 'Could not delete question.'});
            }
        }
    };
    
    const handleRemoveQuestionFromExam = async (questionId: string) => {
        if (!selectedExam) return;
        const updatedQuestionIds = selectedExam.questionIds.filter(id => id !== questionId);
        try {
            await api.updateExam(selectedExam.id, { questionIds: updatedQuestionIds });
            addToast({ id: 'q-remove-ok', type: 'success', title: 'Question Removed', message: 'Question removed from this exam.' });
            fetchExamQuestions(selectedExam);
        } catch(err: any) {
            addToast({ id: 'q-remove-err', type: 'error', title: 'Error', message: 'Could not remove question.' });
        }
    };
    
    const handleSaveSettings = (updatedExam: Exam) => {
        setSelectedExam(updatedExam);
        setExams(prev => prev.map(e => e.id === updatedExam.id ? updatedExam : e));
    };

    const renderExamsManagement = () => {
        const statusDotClasses: Record<'active' | 'upcoming' | 'past', string> = {
            active: 'bg-green-500',
            upcoming: 'bg-blue-500',
            past: 'bg-gray-400',
        };
    
        const FilterButton: React.FC<{
            filter: 'all' | 'active' | 'upcoming' | 'past';
            label: string;
            count: number;
        }> = ({ filter, label, count }) => (
            <button
                onClick={() => setExamStatusFilter(filter)}
                className={`px-3 py-1 text-xs font-medium rounded-full transition-colors flex items-center space-x-1.5 ${
                    examStatusFilter === filter
                        ? 'bg-primary-600 text-white'
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600'
                }`}
            >
                <span>{label}</span>
                <span className="text-xs opacity-75">{count}</span>
            </button>
        );

        return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-1 bg-white/70 dark:bg-gray-800/70 backdrop-blur-md rounded-xl shadow-2xl p-4 border border-white/20 dark:border-gray-700/40 flex flex-col">
                <div className="flex justify-between items-center mb-2">
                    <h3 className="text-xl font-semibold">My Exams</h3>
                    <Button size="sm" onClick={() => { setEditingExam(null); setIsExamModalOpen(true); }}>New Exam</Button>
                </div>
                <div className="flex space-x-2 mb-4 flex-wrap gap-y-2">
                    <FilterButton filter="all" label="All" count={exams.length} />
                    <FilterButton filter="active" label="Active" count={exams.filter(e => getExamStatus(e) === 'active').length} />
                    <FilterButton filter="upcoming" label="Upcoming" count={exams.filter(e => getExamStatus(e) === 'upcoming').length} />
                    <FilterButton filter="past" label="Past" count={exams.filter(e => getExamStatus(e) === 'past').length} />
                </div>
                {isLoading ? <div className="flex-grow flex items-center justify-center"><Spinner /></div> : (
                    <div className="flex-grow overflow-y-auto pr-1 -mr-1">
                        <ul className="space-y-2">
                            {filteredExams.map(exam => (
                                <li key={exam.id} onClick={() => handleSelectExam(exam)} className={`p-3 rounded-md cursor-pointer transition-colors ${selectedExam?.id === exam.id ? 'bg-primary-600 text-white' : 'hover:bg-primary-500/10 dark:hover:bg-gray-700'}`}>
                                    <div className="flex items-center space-x-3">
                                        <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${statusDotClasses[getExamStatus(exam)]}`} title={getExamStatus(exam).charAt(0).toUpperCase() + getExamStatus(exam).slice(1)}></span>
                                        <div className="flex-grow overflow-hidden">
                                            <h4 className="font-semibold truncate">{exam.title}</h4>
                                            <p className="text-sm opacity-80">{exam.durationMinutes} minutes</p>
                                        </div>
                                    </div>
                                    {exam.description && <p className="text-xs opacity-70 mt-1 truncate pl-[22px]">{exam.description}</p>}
                                </li>
                            ))}
                             {filteredExams.length === 0 && !isLoading && (
                                <p className="text-center text-sm text-gray-500 py-6">No exams match the current filter.</p>
                            )}
                        </ul>
                    </div>
                )}
            </div>
            <div className="md:col-span-2 bg-white/70 dark:bg-gray-800/70 backdrop-blur-md rounded-xl shadow-2xl p-4 border border-white/20 dark:border-gray-700/40">
                {selectedExam ? (
                    <div>
                        <div className="flex justify-between items-center mb-4 border-b pb-2 dark:border-gray-700">
                            <h3 className="text-xl font-semibold">{selectedExam.title}</h3>
                            <div className="flex items-center space-x-2 flex-wrap">
                                <Button size="sm" variant="secondary" onClick={() => setIsPreviewing(true)} disabled={examQuestions.length === 0} title={examQuestions.length === 0 ? "Add questions to enable preview" : "Preview Exam"}>Preview Exam</Button>
                                <Button size="sm" variant="secondary" onClick={() => { setEditingExam(selectedExam); setIsExamModalOpen(true); }}>Edit Details</Button>
                                <Button size="sm" variant="danger" onClick={() => handleDeleteExam(selectedExam.id)}>Delete Exam</Button>
                            </div>
                        </div>
                        <div className="border-b border-gray-200 dark:border-gray-700">
                            <nav className="-mb-px flex space-x-4" aria-label="Tabs">
                                <button onClick={() => setSelectedExamView('questions')} className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm ${selectedExamView === 'questions' ? 'border-primary-500 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}>
                                    Questions ({examQuestions.length})
                                </button>
                                <button onClick={() => setSelectedExamView('results')} className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm ${selectedExamView === 'results' ? 'border-primary-500 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}>
                                    Results
                                </button>
                                <button onClick={() => setSelectedExamView('settings')} className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm ${selectedExamView === 'settings' ? 'border-primary-500 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}>
                                    Settings
                                </button>
                            </nav>
                        </div>
                        <div className="pt-4">
                            {selectedExamView === 'questions' ? (
                                <AnimatedComponent key="questions-view">
                                    <div className="flex justify-end space-x-2 mb-4">
                                        <Button size="sm" variant="secondary" onClick={() => setIsAddFromBankModalOpen(true)}>Add from Bank</Button>
                                        <Button size="sm" variant="secondary" onClick={() => setIsBulkModalOpen(true)}>Bulk Upload & Add</Button>
                                        <Button size="sm" onClick={() => { setEditingQuestion(null); setIsQuestionModalOpen(true); }}>Create & Add</Button>
                                    </div>
                                    {isLoading ? <Spinner /> : (
                                        <ul className="space-y-3">
                                            {examQuestions.map((q, index) => (
                                                <li key={q.id} className="p-3 bg-gray-50 dark:bg-gray-900/40 rounded-md">
                                                    <div className="flex justify-between items-start">
                                                        <p className="font-medium flex-1 mr-4"><span className="font-bold">{index + 1}.</span> {q.text}</p>
                                                        <div className="flex space-x-2 ml-auto flex-shrink-0">
                                                            <Button size="sm" variant="secondary" onClick={() => { setEditingQuestion(q); setIsQuestionModalOpen(true); }}>Edit</Button>
                                                            <Button size="sm" variant="danger" onClick={() => handleRemoveQuestionFromExam(q.id)}>Remove</Button>
                                                        </div>
                                                    </div>
                                                </li>
                                            ))}
                                            {examQuestions.length === 0 && <p className="text-gray-500 text-center py-4">No questions yet. Add some from your question bank.</p>}
                                        </ul>
                                    )}
                                </AnimatedComponent>
                            ) : selectedExamView === 'results' ? (
                                <AnimatedComponent key="results-view">
                                    <ExamResults exam={selectedExam} />
                                </AnimatedComponent>
                            ) : (
                                <AnimatedComponent key="settings-view">
                                    <ExamSettings exam={selectedExam} onSave={handleSaveSettings} />
                                </AnimatedComponent>
                            )}
                        </div>
                    </div>
                ) : <div className="flex items-center justify-center h-full text-gray-500"><p>Select an exam to manage.</p></div>}
            </div>
        </div>
    );
    }
    
    const renderQuestionBank = () => {
        let questionCounter = 0;
        const groupedQuestions = filteredQuestionBank
          .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()) // Sort newest first
          .reduce((acc, question) => {
            const date = new Date(question.createdAt || 0).toLocaleDateString(undefined, {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            });
            if (!acc[date]) {
              acc[date] = [];
            }
            acc[date].push(question);
            return acc;
          }, {} as Record<string, Question[]>);
          
        return (
             <div className="p-6 bg-white/70 dark:bg-gray-800/70 backdrop-blur-md rounded-xl shadow-2xl border border-white/20 dark:border-gray-700/40">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-semibold">Question Bank</h3>
                     <div className="space-x-2">
                        <Button size="sm" variant="secondary" onClick={() => setIsBulkModalOpen(true)}>Bulk Upload</Button>
                        <Button size="sm" onClick={() => { setEditingQuestion(null); setIsQuestionModalOpen(true); }}>Add New Question</Button>
                    </div>
                </div>
                 <div className="flex flex-col sm:flex-row gap-4 mb-4 pb-4 border-b dark:border-gray-700">
                    <div className="flex-grow">
                        <Input
                            type="search"
                            placeholder="Search questions by keyword..."
                            value={bankSearchTerm}
                            onChange={(e) => setBankSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="sm:w-1/3">
                        <label htmlFor="subject-filter" className="sr-only">Filter by subject</label>
                        <select
                            id="subject-filter"
                            value={bankSubjectFilter}
                            onChange={(e) => setBankSubjectFilter(e.target.value)}
                            className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        >
                            {bankSubjects.map(subject => (
                                <option key={subject} value={subject}>{subject}</option>
                            ))}
                        </select>
                    </div>
                </div>
                {isLoading ? <Spinner /> : (
                  Object.keys(groupedQuestions).length > 0 ? (
                    <div className="space-y-6">
                      {/* Fix: Refactor to use Object.keys to avoid type inference issues with Object.entries. */}
                      {Object.keys(groupedQuestions).map((date) => {
                        const questionsOnDate = groupedQuestions[date];
                        return (
                        <div key={date} className="animate-fade-in">
                          <h4 className="text-md font-semibold text-gray-500 dark:text-gray-400 pb-2 mb-3 border-b-2 border-gray-200 dark:border-gray-700">{date}</h4>
                          <ul className="space-y-3">
                            {questionsOnDate.map((q) => {
                                questionCounter++;
                                return (
                                    <li key={q.id} className="p-3 bg-gray-50 dark:bg-gray-900/40 rounded-md">
                                        <div className="flex justify-between items-start">
                                            <div className="flex-1 mr-4">
                                                <p className="font-medium"><span className="font-bold">{questionCounter}.</span> {q.text}</p>
                                                <p className="text-xs font-semibold text-primary-600 dark:text-primary-400 mt-1">Subject: {q.subject}</p>
                                                {q.imageUrl && <img src={q.imageUrl} alt="Question visual" className="mt-2 max-h-32 rounded-md shadow-sm object-contain" />}
                                            </div>
                                            <div className="flex space-x-2 ml-auto flex-shrink-0">
                                                <Button size="sm" variant="secondary" onClick={() => { setEditingQuestion(q); setIsQuestionModalOpen(true);}}>Edit</Button>
                                                <Button size="sm" variant="danger" onClick={() => handleDeleteQuestionFromBank(q.id)}>Del</Button>
                                            </div>
                                        </div>
                                    </li>
                                );
                            })}
                          </ul>
                        </div>
                      )})}
                    </div>
                  ) : (
                    <p className="text-gray-500 text-center py-4">
                        {questionBank.length > 0
                            ? 'No questions match your search or filter criteria.'
                            : 'Your question bank is empty. Add a question to get started.'}
                    </p>
                  )
                )}
            </div>
        );
    };
    
    const renderContent = () => {
        switch (managementView) {
            case 'exams':
                return renderExamsManagement();
            case 'bank':
                return renderQuestionBank();
            case 'studentPerformance':
                return <StudentPerformanceView />;
            default:
                return null;
        }
    }

    const navButtonClasses = (buttonView: 'exams' | 'bank' | 'studentPerformance') => 
        `px-4 py-2 text-sm font-medium rounded-md transition-colors ${
        managementView === buttonView 
            ? 'bg-primary-600 text-white shadow' 
            : 'text-gray-600 hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-gray-700'
        }`;
        
    return (
        <AnimatedComponent className="space-y-6">
            {isExamModalOpen && <ExamFormModal exam={editingExam} onClose={() => setIsExamModalOpen(false)} onSave={fetchExams} />}
            {isQuestionModalOpen && <QuestionFormModal 
                question={editingQuestion} 
                onClose={() => setIsQuestionModalOpen(false)} 
                onSave={managementView === 'bank' ? fetchQuestionBank : () => {if(selectedExam) fetchExamQuestions(selectedExam)}} 
                examContext={managementView === 'exams' ? selectedExam : null}
            />}
            {isBulkModalOpen && <BulkUploadModal exam={selectedExam} onClose={() => setIsBulkModalOpen(false)} onSave={() => { fetchQuestionBank(); if(selectedExam) fetchExamQuestions(selectedExam); }} />}
            {isAddFromBankModalOpen && selectedExam && <AddFromBankModal exam={selectedExam} onClose={() => setIsAddFromBankModalOpen(false)} onSave={() => fetchExamQuestions(selectedExam)} />}
            {isPreviewing && selectedExam && (
                <ExamPreview 
                    exam={selectedExam} 
                    questions={examQuestions} 
                    onClose={() => setIsPreviewing(false)} 
                />
            )}
            
            <h2 className="text-3xl font-bold text-gray-800 dark:text-gray-100">Teacher Dashboard</h2>
            
            <div className="p-2 bg-white/70 dark:bg-gray-800/70 backdrop-blur-md rounded-xl shadow-lg border border-white/20 dark:border-gray-700/40">
                <nav className="flex space-x-2">
                    <button onClick={() => setManagementView('exams')} className={navButtonClasses('exams')}>Exams Management</button>
                    <button onClick={() => setManagementView('bank')} className={navButtonClasses('bank')}>Question Bank</button>
                    <button onClick={() => setManagementView('studentPerformance')} className={navButtonClasses('studentPerformance')}>Student Performance</button>
                </nav>
            </div>
            
            {renderContent()}
        </AnimatedComponent>
    );
};

export default TeacherDashboard;