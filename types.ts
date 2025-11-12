

export enum Role {
    ADMIN = 'admin',
    TEACHER = 'teacher',
    STUDENT = 'student',
}

export enum QuestionType {
    OBJECTIVE = 'objective',
}

export enum TokenStatus {
    ACTIVE = 'active',
    USED = 'used',
    REVOKED = 'revoked',
    EXPIRED = 'expired',
}

export interface School {
    name: string;
    logoUrl: string;
    themeColor?: string;
    backgroundUrl?: string;
}

export interface User {
    id: string;
    name: string;
    username: string;
    // Password is removed as it's handled by Firebase Auth
    role: Role;
    admissionNumber?: string;
    profilePhotoUrl?: string;
}

export interface Question {
    id: string;
    teacherId: string;
    subject: string;
    text: string;
    type: QuestionType;
    choices?: string[];
    correctAnswer?: number | string;
    imageUrl?: string;
    createdAt?: string;
}

export interface Exam {
    id: string;
    title: string;
    description: string;
    durationMinutes: number;
    teacherId: string;
    randomizeQuestions: boolean;
    questionIds: string[];
    passingScore?: number;
    retakeLimit?: number;
    startDate?: string | null;
    endDate?: string | null;
}

export interface Token {
    // FIX: Added 'id' property to make the Token type consistent with other Firestore-backed models.
    id: string;
    token: string;
    examId: string;
    studentId: string;
    status: TokenStatus;
    expiresAt: string;
}

export interface Answer {
    questionId: string;
    answer: string | number;
}

export interface ExamAttempt {
    id:string;
    studentId: string;
    examId: string;
    startTime: string;
    endTime?: string | null;
    score?: number;
    questions?: Question[];
    answers?: Answer[];
}

export interface StudentExamSession {
    exam: Exam;
    questions: Question[];
    attempt: ExamAttempt;
}