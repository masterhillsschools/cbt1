import { User, Role, School, Question, Exam, Token, TokenStatus, ExamAttempt, Answer, StudentExamSession, QuestionType } from '../types';

const DB_KEY = 'masterhills_cbt_db_v3';

// Base64 encoded assets for MasterHills School
const MASTERHILLS_LOGO_B64 = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMDAgMjAwIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImdyYWQxIiB4MT0iMCUiIHkxPSIwJSIgeDI9IjEwMCUiIHkyPSIxMDAlIj48c3RvcCBvZmZzZXQ9IjAlIiBzdHlsZT0ic3RvcC1jb2xvcjojM2I4MmY2O3N0b3Atb3BhY2l0eToxIiAvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3R5bGU9InN0b3AtY29sb3I6IzFkNGVkODtzdG9wLW9wYWNpdHk6MSIgLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48Y2lyY2xlIGN4PSIxMDAiIGN5PSIxMDAiIHI9Ijk1IiBmaWxsPSJ1cmwoI2dyYWQxKSIvPjxwYXRoIGQ9Ik0gNTAsMTMwIEMgNzAsOTAgOTAsOTAgMTAwLDExMCBDIDExMCw5MCAxMzAsOTAgMTUwLDEzMCBMIDE1MCwxNDAgTCA1MCwxNDAgWiIgZmlsbD0id2hpdGUiIG9wYWNpdHk9IjAuMiIvPjxwYXRoIGQ9Ik0gNDUsMTI1IEMgNzAsODAgOTUsODAgMTAwLDEwMCBDIDEwNSw4MCAxMzAsODAgMTU1LDEyNSIgc3Ryb2tlPSJ3aGl0ZSIgc3Ryb2tlLXdpZHRoPSIxMiIgZmlsbD0ibm9uZSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIi8+PHRleHQgeD0iMTAwIiB5PSI4MCIgZm9udC1mYW1pbHk9IidTZWdvZSBVSScsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iNTAiIGZpbGw9IndoaXRlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXdlaWdodD0iYm9sZCI+TUg8L3RleHQ+PC9zdmc+";
const MASTERHILLS_BG_B64 = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"; // Placeholder background

// --- DB STRUCTURE & HELPERS ---

interface Db {
    school: School;
    users: User[];
    passwords: Record<string, string>; // userId -> password
    questions: Question[];
    exams: Exam[];
    tokens: Token[];
    attempts: ExamAttempt[];
}

const uuid = () => {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0, v = c === 'x' ? r : ((r & 0x3) | 0x8);
        return v.toString(16);
    });
}

const saveDb = (db: Db) => {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
};

const createCleanDb = (): Db => {
    const defaultSchool: School = {
        name: 'MasterHills School',
        logoUrl: MASTERHILLS_LOGO_B64,
        backgroundUrl: MASTERHILLS_BG_B64
    };
    const defaultAdmin: User = {
        id: 'admin-001',
        name: 'Admin User',
        username: 'admin',
        role: Role.ADMIN,
    };
    const db: Db = {
        school: defaultSchool,
        users: [defaultAdmin],
        passwords: { 'admin-001': 'password' },
        questions: [],
        exams: [],
        tokens: [],
        attempts: []
    };
    saveDb(db);
    return db;
};


const initializeDemoDb = (): Db => {
    const school = {
        name: 'MasterHills School',
        logoUrl: MASTERHILLS_LOGO_B64,
        backgroundUrl: MASTERHILLS_BG_B64,
        themeColor: '#4f46e5',
    };
    const adminUser = { id: 'admin-001', name: 'Admin User', username: 'admin', role: Role.ADMIN };
    const teacher1 = { id: 'teacher-001', name: 'Mr. Harrison Ford', username: 'hford', role: Role.TEACHER };
    const teacher2 = { id: 'teacher-002', name: 'Ms. Carrie Fisher', username: 'cfisher', role: Role.TEACHER };
    
    const students = [
        { id: 'student-001', name: 'Luke Skywalker', username: 'MHS-001', role: Role.STUDENT, admissionNumber: 'MHS-001' },
        { id: 'student-002', name: 'Leia Organa', username: 'MHS-002', role: Role.STUDENT, admissionNumber: 'MHS-002' },
        { id: 'student-003', name: 'Han Solo', username: 'MHS-003', role: Role.STUDENT, admissionNumber: 'MHS-003' },
        { id: 'student-004', name: 'Chewbacca', username: 'MHS-004', role: Role.STUDENT, admissionNumber: 'MHS-004' },
        { id: 'student-005', name: 'Darth Vader', username: 'MHS-005', role: Role.STUDENT, admissionNumber: 'MHS-005' },
        { id: 'student-006', name: 'Obi-Wan Kenobi', username: 'MHS-006', role: Role.STUDENT, admissionNumber: 'MHS-006' },
        { id: 'student-007', name: 'Yoda', username: 'MHS-007', role: Role.STUDENT, admissionNumber: 'MHS-007' },
        { id: 'student-008', name: 'R2-D2', username: 'MHS-008', role: Role.STUDENT, admissionNumber: 'MHS-008' },
    ];

    const gkQuestions: Question[] = [
        { id: uuid(), teacherId: teacher1.id, subject: 'General Knowledge', text: 'What is the capital of Japan?', type: QuestionType.OBJECTIVE, choices: ['Beijing', 'Seoul', 'Tokyo', 'Bangkok'], correctAnswer: 2, createdAt: new Date().toISOString() },
        { id: uuid(), teacherId: teacher1.id, subject: 'General Knowledge', text: 'Which planet is known as the Red Planet?', type: QuestionType.OBJECTIVE, choices: ['Earth', 'Mars', 'Jupiter', 'Venus'], correctAnswer: 1, createdAt: new Date().toISOString() },
        { id: uuid(), teacherId: teacher1.id, subject: 'General Knowledge', text: 'Who wrote the play "Romeo and Juliet"?', type: QuestionType.OBJECTIVE, choices: ['Charles Dickens', 'William Shakespeare', 'Mark Twain', 'Jane Austen'], correctAnswer: 1, createdAt: new Date().toISOString() },
        { id: uuid(), teacherId: teacher1.id, subject: 'General Knowledge', text: 'What is the largest mammal in the world?', type: QuestionType.OBJECTIVE, choices: ['Elephant', 'Blue Whale', 'Giraffe', 'Great White Shark'], correctAnswer: 1, createdAt: new Date().toISOString() },
        { id: uuid(), teacherId: teacher1.id, subject: 'General Knowledge', text: 'How many continents are there?', type: QuestionType.OBJECTIVE, choices: ['5', '6', '7', '8'], correctAnswer: 2, createdAt: new Date().toISOString() },
    ];

    const mathQuestions: Question[] = [
        { id: uuid(), teacherId: teacher1.id, subject: 'Basic Mathematics', text: 'What is 12 * 12?', type: QuestionType.OBJECTIVE, choices: ['124', '144', '156', '132'], correctAnswer: 1, createdAt: new Date().toISOString() },
        { id: uuid(), teacherId: teacher1.id, subject: 'Basic Mathematics', text: 'What is the value of Pi (to two decimal places)?', type: QuestionType.OBJECTIVE, choices: ['3.12', '3.14', '3.16', '3.18'], correctAnswer: 1, createdAt: new Date().toISOString() },
        { id: uuid(), teacherId: teacher1.id, subject: 'Basic Mathematics', text: 'How many sides does a triangle have?', type: QuestionType.OBJECTIVE, choices: ['2', '3', '4', '5'], correctAnswer: 1, createdAt: new Date().toISOString() },
        { id: uuid(), teacherId: teacher1.id, subject: 'Basic Mathematics', text: 'What is 100 divided by 4?', type: QuestionType.OBJECTIVE, choices: ['20', '25', '30', '50'], correctAnswer: 1, createdAt: new Date().toISOString() },
    ];
    
    const gkExam: Exam = { id: 'exam-gk-01', title: 'General Knowledge Quiz', description: 'A quiz to test your general knowledge.', durationMinutes: 10, teacherId: teacher1.id, randomizeQuestions: true, questionIds: gkQuestions.map(q => q.id), passingScore: 60 };
    const mathExam: Exam = { id: 'exam-math-01', title: 'Math Fundamentals Test', description: 'Test your basic math skills.', durationMinutes: 15, teacherId: teacher1.id, randomizeQuestions: false, questionIds: mathQuestions.map(q => q.id), passingScore: 50, retakeLimit: 1 };
    
    const attempts: ExamAttempt[] = [
        { id: uuid(), studentId: students[0].id, examId: gkExam.id, startTime: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), endTime: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000 + 5 * 60 * 1000).toISOString(), score: 80, questions: gkQuestions, answers: [{questionId: gkQuestions[0].id, answer: 2},{questionId: gkQuestions[1].id, answer: 1},{questionId: gkQuestions[2].id, answer: 1},{questionId: gkQuestions[3].id, answer: 1},{questionId: gkQuestions[4].id, answer: 1}] },
        { id: uuid(), studentId: students[1].id, examId: gkExam.id, startTime: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), endTime: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000 + 7 * 60 * 1000).toISOString(), score: 40, questions: gkQuestions, answers: [{questionId: gkQuestions[0].id, answer: 2},{questionId: gkQuestions[1].id, answer: 0},{questionId: gkQuestions[2].id, answer: 1},{questionId: gkQuestions[3].id, answer: 2},{questionId: gkQuestions[4].id, answer: 2}] },
        { id: uuid(), studentId: students[2].id, examId: gkExam.id, startTime: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), endTime: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000 + 8 * 60 * 1000).toISOString(), score: 100, questions: gkQuestions, answers: [{questionId: gkQuestions[0].id, answer: 2},{questionId: gkQuestions[1].id, answer: 1},{questionId: gkQuestions[2].id, answer: 1},{questionId: gkQuestions[3].id, answer: 1},{questionId: gkQuestions[4].id, answer: 2}] },
        { id: uuid(), studentId: students[0].id, examId: mathExam.id, startTime: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), endTime: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000 + 10 * 60 * 1000).toISOString(), score: 75, questions: mathQuestions, answers: [{questionId: mathQuestions[0].id, answer: 1},{questionId: mathQuestions[1].id, answer: 1},{questionId: mathQuestions[2].id, answer: 1},{questionId: mathQuestions[3].id, answer: 0}] },
        { id: uuid(), studentId: students[3].id, examId: mathExam.id, startTime: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), endTime: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000 + 12 * 60 * 1000).toISOString(), score: 50, questions: mathQuestions, answers: [{questionId: mathQuestions[0].id, answer: 1},{questionId: mathQuestions[1].id, answer: 1},{questionId: mathQuestions[2].id, answer: 0},{questionId: mathQuestions[3].id, answer: 0}] },
    ];

    const tokens: Token[] = [
        ...attempts.map((attempt, i) => ({ id: uuid(), token: `TKN-USED${i}`, examId: attempt.examId, studentId: attempt.studentId, status: TokenStatus.USED, expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() })),
        { id: uuid(), token: `TKN-ACTIVE1`, examId: mathExam.id, studentId: students[4].id, status: TokenStatus.ACTIVE, expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString() },
        { id: uuid(), token: `TKN-ACTIVE2`, examId: mathExam.id, studentId: students[5].id, status: TokenStatus.ACTIVE, expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString() },
        { id: uuid(), token: `TKN-EXPIRED`, examId: mathExam.id, studentId: students[6].id, status: TokenStatus.EXPIRED, expiresAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString() },
    ];
    
    const db: Db = {
        school,
        users: [adminUser, teacher1, teacher2, ...students],
        passwords: { 'admin-001': 'password', 'teacher-001': 'password', 'teacher-002': 'password' },
        questions: [...gkQuestions, ...mathQuestions],
        exams: [gkExam, mathExam],
        tokens,
        attempts
    };

    saveDb(db);
    return db;
};


const getDb = (): Db => {
    try {
        const dbJson = localStorage.getItem(DB_KEY);
        if (dbJson) {
            const db = JSON.parse(dbJson);
            if (!db.passwords) { // Simple migration for old DB structure
                db.passwords = { 'admin-001': 'password' };
                saveDb(db);
            }
            return db;
        }
    } catch (e) {
        console.error("Failed to parse DB from localStorage", e);
    }
    return initializeDemoDb();
};

const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
    });
};

// --- API FUNCTIONS ---

// School
const getSchool = async (): Promise<School> => {
    await delay(200);
    const db = getDb();
    return db.school;
};

const updateSchool = async (data: Partial<Omit<School, 'name'>>): Promise<School> => {
    await delay(500);
    const db = getDb();
    db.school = { ...db.school, ...data };
    saveDb(db);
    return db.school;
};

const resetSchool = async (): Promise<void> => {
    await delay(1000);
    createCleanDb();
};


// Auth
const login = async (username: string, password: string): Promise<User> => {
    await delay(500);
    const db = getDb();
    const user = db.users.find(u => u.username === username && u.role !== Role.STUDENT);
    if (!user) throw new Error('User not found.');
    
    const storedPassword = db.passwords[user.id];
    if (storedPassword !== password) throw new Error('Invalid password.');

    return user;
};

const loginStudent = async (admissionNumber: string): Promise<User> => {
    await delay(500);
    const db = getDb();
    const user = db.users.find(u => u.admissionNumber === admissionNumber && u.role === Role.STUDENT);
    if (!user) throw new Error('Student with that admission number not found.');
    return user;
};

const logout = async (): Promise<void> => {
    await delay(200);
    return Promise.resolve();
};

// Users
const getUsers = async (): Promise<User[]> => {
    await delay(300);
    const db = getDb();
    return db.users;
}

const getUsersByRole = async (role: Role): Promise<User[]> => {
    await delay(300);
    const db = getDb();
    return db.users.filter(user => user.role === role);
};

const createUser = async (userData: Omit<User, 'id'>, password?: string): Promise<User> => {
    await delay(500);
    const db = getDb();
    if (db.users.some(u => u.username === userData.username)) {
        throw new Error(`Username "${userData.username}" already exists.`);
    }
    const newUser: User = {
        ...userData,
        id: uuid(),
    };
    db.users.push(newUser);
    if (password && newUser.role !== Role.STUDENT) {
        db.passwords[newUser.id] = password;
    }
    saveDb(db);
    return newUser;
};

const updateUser = async (userId: string, updates: Partial<User>): Promise<User> => {
    await delay(500);
    const db = getDb();
    const userIndex = db.users.findIndex(u => u.id === userId);
    if (userIndex === -1) throw new Error("User not found");
    db.users[userIndex] = { ...db.users[userIndex], ...updates };
    saveDb(db);
    return db.users[userIndex];
};

const deleteUser = async (userId: string): Promise<void> => {
    await delay(500);
    const db = getDb();
    db.users = db.users.filter(u => u.id !== userId);
    delete db.passwords[userId];
    // Also remove their attempts and tokens
    db.attempts = db.attempts.filter(a => a.studentId !== userId);
    db.tokens = db.tokens.filter(t => t.studentId !== userId);
    saveDb(db);
};

// Exams
const createExam = async (examData: Omit<Exam, 'id'>): Promise<Exam> => {
    await delay(500);
    const db = getDb();
    const newExam: Exam = { ...examData, id: uuid() };
    db.exams.push(newExam);
    saveDb(db);
    return newExam;
};

const updateExam = async (examId: string, updates: Partial<Exam>): Promise<Exam> => {
    await delay(500);
    const db = getDb();
    const examIndex = db.exams.findIndex(e => e.id === examId);
    if (examIndex === -1) throw new Error("Exam not found");
    db.exams[examIndex] = { ...db.exams[examIndex], ...updates };
    saveDb(db);
    return db.exams[examIndex];
};

const deleteExam = async (examId: string): Promise<void> => {
    await delay(500);
    const db = getDb();
    db.exams = db.exams.filter(e => e.id !== examId);
    // Also remove associated attempts and tokens
    db.attempts = db.attempts.filter(a => a.examId !== examId);
    db.tokens = db.tokens.filter(t => t.examId !== examId);
    saveDb(db);
};

const getAllExams = async (): Promise<Exam[]> => {
    await delay(400);
    const db = getDb();
    return db.exams;
};

const getExamsForTeacher = async (teacherId: string): Promise<Exam[]> => {
    await delay(400);
    const db = getDb();
    return db.exams.filter(e => e.teacherId === teacherId);
};

// Questions
const createQuestion = async (questionData: Omit<Question, 'id' | 'createdAt'>): Promise<Question> => {
    await delay(500);
    const db = getDb();
    const newQuestion: Question = { ...questionData, id: uuid(), createdAt: new Date().toISOString() };
    db.questions.push(newQuestion);
    saveDb(db);
    return newQuestion;
};

const updateQuestion = async (questionId: string, updates: Partial<Question>): Promise<Question> => {
    await delay(500);
    const db = getDb();
    const qIndex = db.questions.findIndex(q => q.id === questionId);
    if (qIndex === -1) throw new Error("Question not found");
    db.questions[qIndex] = { ...db.questions[qIndex], ...updates };
    saveDb(db);
    return db.questions[qIndex];
};

const deleteQuestion = async (questionId: string): Promise<void> => {
    await delay(500);
    const db = getDb();
    db.questions = db.questions.filter(q => q.id !== questionId);
    // Remove this question from all exams that use it
    db.exams.forEach(exam => {
        exam.questionIds = exam.questionIds.filter(id => id !== questionId);
    });
    saveDb(db);
};

const getQuestionBankForTeacher = async (teacherId: string): Promise<Question[]> => {
    await delay(400);
    const db = getDb();
    return db.questions.filter(q => q.teacherId === teacherId);
};

const getQuestionsForExam = async (examId: string): Promise<Question[]> => {
    await delay(400);
    const db = getDb();
    const exam = db.exams.find(e => e.id === examId);
    if (!exam) return [];
    const questions = db.questions.filter(q => exam.questionIds.includes(q.id));
    return exam.randomizeQuestions ? questions.sort(() => Math.random() - 0.5) : questions;
};

const bulkCreateQuestions = async (questionsData: (Omit<Question, 'id' | 'createdAt'>)[]): Promise<Question[]> => {
    await delay(1000);
    const db = getDb();
    const newQuestions: Question[] = questionsData.map(qData => ({
        ...qData,
        id: uuid(),
        createdAt: new Date().toISOString(),
    }));
    db.questions.push(...newQuestions);
    saveDb(db);
    return newQuestions;
};


// Tokens
const getTokens = async (): Promise<Token[]> => {
    await delay(400);
    const db = getDb();
    const now = new Date();
    // Update expired tokens before returning
    db.tokens.forEach(token => {
        if (token.status === TokenStatus.ACTIVE && new Date(token.expiresAt) < now) {
            token.status = TokenStatus.EXPIRED;
        }
    });
    saveDb(db);
    return db.tokens.sort((a,b) => new Date(b.expiresAt).getTime() - new Date(a.expiresAt).getTime());
};

const createExamToken = async (examId: string, studentId: string, expiresInHours: number): Promise<Token> => {
    await delay(500);
    const db = getDb();
    const expiresAt = new Date(Date.now() + expiresInHours * 60 * 60 * 1000).toISOString();
    const newToken: Token = {
        id: uuid(),
        token: `TKN-${uuid().substring(0, 8).toUpperCase()}`,
        examId,
        studentId,
        status: TokenStatus.ACTIVE,
        expiresAt,
    };
    db.tokens.push(newToken);
    saveDb(db);
    return newToken;
};

const createBulkExamTokens = async (examId: string, studentIds: string[], expiresInHours: number): Promise<Token[]> => {
    await delay(1500);
    const db = getDb();
    const expiresAt = new Date(Date.now() + expiresInHours * 60 * 60 * 1000).toISOString();
    const newTokens: Token[] = studentIds.map(studentId => ({
        id: uuid(),
        token: `TKN-${uuid().substring(0, 8).toUpperCase()}`,
        examId,
        studentId,
        status: TokenStatus.ACTIVE,
        expiresAt,
    }));
    db.tokens.push(...newTokens);
    saveDb(db);
    return newTokens;
};

const revokeToken = async (tokenValue: string): Promise<void> => {
    await delay(300);
    const db = getDb();
    const token = db.tokens.find(t => t.token === tokenValue);
    if (!token) throw new Error("Token not found");
    if (token.status !== TokenStatus.ACTIVE) throw new Error("Only active tokens can be revoked.");
    token.status = TokenStatus.REVOKED;
    saveDb(db);
};

// Exam Taking
const getExamDetailsByToken = async (admissionNumber: string, tokenValue: string): Promise<Exam> => {
    await delay(500);
    const db = getDb();
    const student = db.users.find(u => u.admissionNumber === admissionNumber);
    if (!student) throw new Error("Invalid student admission number.");

    const token = db.tokens.find(t => t.token === tokenValue);
    if (!token) throw new Error("Invalid token.");
    if (token.studentId !== student.id) throw new Error("This token is not assigned to you.");
    if (token.status !== TokenStatus.ACTIVE) throw new Error(`This token is no longer active. Status: ${token.status}`);
    if (new Date(token.expiresAt) < new Date()) {
        token.status = TokenStatus.EXPIRED;
        saveDb(db);
        throw new Error("This token has expired.");
    }
    
    const exam = db.exams.find(e => e.id === token.examId);
    if (!exam) throw new Error("Exam associated with this token not found.");

    // Check retake limits
    const studentAttemptsForExam = db.attempts.filter(a => a.studentId === student.id && a.examId === exam.id);
    if (exam.retakeLimit && exam.retakeLimit > 0 && studentAttemptsForExam.length >= exam.retakeLimit) {
        throw new Error(`You have reached the retake limit of ${exam.retakeLimit} for this exam.`);
    }

    return exam;
};

const startExamWithToken = async (admissionNumber: string, tokenValue: string): Promise<StudentExamSession> => {
    // This function re-validates and then creates an attempt
    const exam = await getExamDetailsByToken(admissionNumber, tokenValue);
    const student = getDb().users.find(u => u.admissionNumber === admissionNumber)!;
    
    const questions = await getQuestionsForExam(exam.id);

    const newAttempt: ExamAttempt = {
        id: uuid(),
        studentId: student.id,
        examId: exam.id,
        startTime: new Date().toISOString(),
    };
    
    const db = getDb();
    db.attempts.push(newAttempt);
    saveDb(db);

    return {
        exam,
        questions,
        attempt: newAttempt,
    };
};

const submitExam = async (attemptId: string, answers: Answer[]): Promise<ExamAttempt> => {
    await delay(1000);
    const db = getDb();
    const attemptIndex = db.attempts.findIndex(a => a.id === attemptId);
    if (attemptIndex === -1) throw new Error("Attempt not found.");
    
    const attempt = db.attempts[attemptIndex];
    if (attempt.endTime) throw new Error("This exam has already been submitted.");

    const exam = db.exams.find(e => e.id === attempt.examId);
    if (!exam) throw new Error("Exam not found for this attempt.");

    const questions = db.questions.filter(q => exam.questionIds.includes(q.id));
    
    let correctCount = 0;
    answers.forEach(answer => {
        const question = questions.find(q => q.id === answer.questionId);
        // Use == for type coercion between number and string from input
        if (question && question.correctAnswer == answer.answer) {
            correctCount++;
        }
    });

    const score = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;
    
    const updatedAttempt: ExamAttempt = {
        ...attempt,
        endTime: new Date().toISOString(),
        answers,
        score,
        questions, // Storing questions with the attempt for review
    };
    db.attempts[attemptIndex] = updatedAttempt;

    // Mark token as used. Find the latest active token for this student/exam.
    const tokenIndex = db.tokens.findIndex(t => t.studentId === attempt.studentId && t.examId === attempt.examId && t.status === TokenStatus.ACTIVE);
    if (tokenIndex > -1) {
        db.tokens[tokenIndex].status = TokenStatus.USED;
    }

    saveDb(db);
    return updatedAttempt;
};


// Results & Attempts
const getAttemptsForStudent = async (studentId: string): Promise<ExamAttempt[]> => {
    await delay(400);
    const db = getDb();
    return db.attempts.filter(a => a.studentId === studentId && a.endTime);
};

const getExamResults = async (examId: string): Promise<ExamAttempt[]> => {
    await delay(500);
    const db = getDb();
    return db.attempts.filter(a => a.examId === examId && a.endTime);
};

const getAllAttempts = async (): Promise<ExamAttempt[]> => {
    await delay(500);
    const db = getDb();
    return db.attempts;
};

// File Uploads
const uploadProfilePhoto = async (file: File): Promise<string> => {
    await delay(1000);
    if (file.size > 2 * 1024 * 1024) throw new Error("File size exceeds 2MB limit.");
    return fileToBase64(file);
};

const uploadBackgroundImage = async (file: File): Promise<string> => {
    await delay(1000);
    if (file.size > 5 * 1024 * 1024) throw new Error("File size exceeds 5MB limit.");
    return fileToBase64(file);
};

const uploadSchoolLogo = async (file: File): Promise<string> => {
    await delay(1000);
    if (file.size > 1 * 1024 * 1024) throw new Error("File size exceeds 1MB limit.");
    return fileToBase64(file);
};

const uploadQuestionImage = async (file: File): Promise<string> => {
    await delay(1000);
    if (file.size > 2 * 1024 * 1024) throw new Error("File size exceeds 2MB limit.");
    return fileToBase64(file);
};


// --- API EXPORT ---
export const api = {
    getSchool,
    updateSchool,
    resetSchool,
    login,
    loginStudent,
    logout,
    getUsers,
    getUsersByRole,
    createUser,
    updateUser,
    deleteUser,
    createExam,
    updateExam,
    deleteExam,
    getAllExams,
    getExamsForTeacher,
    createQuestion,
    updateQuestion,
    deleteQuestion,
    getQuestionBankForTeacher,
    getQuestionsForExam,
    bulkCreateQuestions,
    getTokens,
    createExamToken,
    createBulkExamTokens,
    revokeToken,
    getExamDetailsByToken,
    startExamWithToken,
    submitExam,
    getAttemptsForStudent,
    getExamResults,
    getAllAttempts,
    uploadProfilePhoto,
    uploadBackgroundImage,
    uploadSchoolLogo,
    uploadQuestionImage
};