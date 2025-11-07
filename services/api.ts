
import { Role, User, Exam, Question, Token, Answer, StudentExamSession, School, ExamAttempt, TokenStatus } from '../types';
import { db, auth, storage } from './firebase';
import { 
    collection, getDocs, doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc, query, where, writeBatch, Timestamp
} from 'firebase/firestore';
import { 
    createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut 
} from 'firebase/auth';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

// Helper to convert Firestore docs to our types
const fromDoc = <T,>(d: any): T => ({ ...d.data(), id: d.id } as T);
const generateId = () => doc(collection(db, 'id')).id;

class ApiService {
  private currentSchool: string | null = null;

  setSchool(schoolName: string | null) {
      this.currentSchool = schoolName;
  }
  
  private _getSchool(): string {
      if (!this.currentSchool) throw new Error("No school selected for API call.");
      return this.currentSchool;
  }

  // --- School Methods ---
  async getRegisteredSchools(): Promise<School[]> {
      const q = collection(db, 'schools');
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(d => fromDoc<School>(d));
  }

  async registerSchool(name: string, logoUrl: string): Promise<School> {
      const schoolRef = doc(db, 'schools', name);
      const schoolDoc = await getDoc(schoolRef);
      if (schoolDoc.exists()) throw new Error('A school with this name already exists.');
      
      this.setSchool(name); // Set school context before creating users
      
      const newSchool: Omit<School, 'id'> = { name, logoUrl };
      await setDoc(schoolRef, newSchool);
      
      // Create default users
      await this.createUser({ name: 'Admin User', username: 'admin', role: Role.ADMIN }, 'password');
      await this.createUser({ name: 'Teacher User', username: 'teacher', role: Role.TEACHER }, 'password');
      await this.createUser({ name: 'Student User', username: 'MHS-001', admissionNumber: 'MHS-001', role: Role.STUDENT });

      return { ...newSchool, name };
  }
  
  async updateSchool(schoolName: string, data: Partial<Omit<School, 'name' | 'backgroundUrl'>> & { backgroundUrl?: string | null }): Promise<School> {
      const schoolRef = doc(db, 'schools', schoolName);
      await updateDoc(schoolRef, data);
      const updatedDoc = await getDoc(schoolRef);
      return fromDoc<School>(updatedDoc);
  }

  async resetSchool(): Promise<void> {
    const schoolName = this._getSchool();
    const collectionsToDelete = ['users', 'exams', 'questions', 'tokens', 'attempts'];
    const batch = writeBatch(db);

    for (const coll of collectionsToDelete) {
        const q = collection(db, 'schools', schoolName, coll);
        const snapshot = await getDocs(q);
        snapshot.docs.forEach(d => batch.delete(d.ref));
    }
    
    await batch.commit();
    
    // Re-create default admin
    await this.createUser({ name: 'Admin User', username: 'admin', role: Role.ADMIN }, 'password');
  }

  // --- File Uploads ---
  private async _uploadFile(path: string, file: File): Promise<string> {
      const storageRef = ref(storage, path);
      await uploadBytes(storageRef, file);
      return await getDownloadURL(storageRef);
  }

  async uploadSchoolLogo(file: File): Promise<string> {
    return this._uploadFile(`schools/${this._getSchool()}/logo`, file);
  }

  async uploadBackgroundImage(file: File): Promise<string> {
    return this._uploadFile(`schools/${this._getSchool()}/background`, file);
  }

  async uploadProfilePhoto(file: File): Promise<string> {
      return this._uploadFile(`schools/${this._getSchool()}/profile-photos/${generateId()}`, file);
  }

  async uploadQuestionImage(file: File): Promise<string> {
      return this._uploadFile(`schools/${this._getSchool()}/question-images/${generateId()}`, file);
  }
  
  // --- Auth Methods ---
  async login(username: string, password: string): Promise<User> {
    const schoolName = this._getSchool();
    // Firebase auth uses email format, so we append a dummy domain
    const email = `${username}@${schoolName.toLowerCase().replace(/\s/g, '')}.school`;
    
    await signInWithEmailAndPassword(auth, email, password);

    const usersRef = collection(db, 'schools', schoolName, 'users');
    const q = query(usersRef, where('username', '==', username), where('role', 'in', [Role.ADMIN, Role.TEACHER]));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
        throw new Error('User data not found in database.');
    }

    return fromDoc<User>(querySnapshot.docs[0]);
  }

  async loginStudent(admissionNumber: string): Promise<User> {
    const schoolName = this._getSchool();
    const usersRef = collection(db, 'schools', schoolName, 'users');
    const q = query(usersRef, where('admissionNumber', '==', admissionNumber), where('role', '==', Role.STUDENT));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
        throw new Error('Invalid admission number.');
    }
    return fromDoc<User>(querySnapshot.docs[0]);
  }

  async logout(): Promise<void> {
    await signOut(auth);
  }

  async getUserByUsername(username: string): Promise<User | null> {
    const schoolName = this._getSchool();
    if (!schoolName) return null; // Can't search without a school
    const usersRef = collection(db, 'schools', schoolName, 'users');
    const q = query(usersRef, where('username', '==', username));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
        return null;
    }
    return fromDoc<User>(querySnapshot.docs[0]);
  }

  // --- User Methods ---
  async getUsersByRole(role: Role): Promise<User[]> {
      const usersRef = collection(db, 'schools', this._getSchool(), 'users');
      const q = query(usersRef, where('role', '==', role));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(d => fromDoc<User>(d));
  }

  async updateUser(userId: string, userData: Partial<User>): Promise<User> {
      const userRef = doc(db, 'schools', this._getSchool(), 'users', userId);
      await updateDoc(userRef, userData);
      const updatedDoc = await getDoc(userRef);
      return fromDoc<User>(updatedDoc);
  }

  async createUser(userData: Omit<User, 'id'>, password?: string): Promise<User> {
    const schoolName = this._getSchool();
    const usersRef = collection(db, 'schools', schoolName, 'users');
    const q = query(usersRef, where('username', '==', userData.username));
    const existing = await getDocs(q);
    if (!existing.empty) throw new Error('Username already exists.');

    if (password && userData.role !== Role.STUDENT) {
        const email = `${userData.username}@${schoolName.toLowerCase().replace(/\s/g, '')}.school`;
        try {
            await createUserWithEmailAndPassword(auth, email, password);
        } catch (error: any) {
            if (error.code === 'auth/email-already-in-use') {
                 // Ignore if auth user already exists, focus on creating Firestore doc.
            } else {
                throw error; // Rethrow other auth errors
            }
        }
    }
    
    const docRef = await addDoc(usersRef, userData);
    const newDoc = await getDoc(docRef);
    return fromDoc<User>(newDoc);
  }

  async deleteUser(userId: string): Promise<void> {
    // Note: This only deletes the Firestore user doc, not the Firebase Auth user.
    // For a real-world app, a Cloud Function would be needed to handle Auth user deletion.
    await deleteDoc(doc(db, 'schools', this._getSchool(), 'users', userId));
  }

  async bulkCreateUsers(users: Omit<User, 'id'>[]): Promise<{ successCount: number; errors: string[] }> {
    let successCount = 0;
    const errors: string[] = [];
    // Note: Firebase Auth does not have a bulk user creation SDK for clients.
    // This will only create the database entries. Passwords must be set separately if needed.
    for (const user of users) {
        try {
            await this.createUser(user);
            successCount++;
        } catch (e: any) {
            errors.push(`Failed for ${user.username}: ${e.message}`);
        }
    }
    return { successCount, errors };
  }

  // --- Exam/Question/Token/Result Methods (Simplified examples) ---
  // A helper function to reduce boilerplate for collection references
  private _collection<T>(collectionName: string) {
      return collection(db, 'schools', this._getSchool(), collectionName);
  }
  
  private async _getAll<T>(collectionName: string, teacherId?: string): Promise<T[]> {
      let q = query(this._collection(collectionName));
      if (teacherId) {
          q = query(q, where('teacherId', '==', teacherId));
      }
      const snapshot = await getDocs(q);
      return snapshot.docs.map(d => fromDoc<T>(d));
  }

  private async _create<T>(collectionName: string, data: Omit<T, 'id'>): Promise<T> {
      const docRef = await addDoc(this._collection(collectionName), data);
      const newDoc = await getDoc(docRef);
      return fromDoc<T>(newDoc);
  }

  // Fix: Changed `data` type to be less strict to avoid type inference issues.
  private async _update<T>(collectionName: string, id: string, data: { [field: string]: any }): Promise<T> {
      const docRef = doc(db, 'schools', this._getSchool(), collectionName, id);
      await updateDoc(docRef, data);
      const updatedDoc = await getDoc(docRef);
      return fromDoc<T>(updatedDoc);
  }

  private async _delete(collectionName: string, id: string): Promise<void> {
      await deleteDoc(doc(db, 'schools', this._getSchool(), collectionName, id));
  }

  getAllExams = () => this._getAll<Exam>('exams');
  getExamsForTeacher = (teacherId: string) => this._getAll<Exam>('exams', teacherId);
  createExam = (examData: Omit<Exam, 'id'>) => this._create<Exam>('exams', examData);
  updateExam = (examId: string, examData: Partial<Exam>) => this._update<Exam>('exams', examId, examData);
  deleteExam = (examId: string) => this._delete('exams', examId);

  getQuestionBankForTeacher = (teacherId: string) => this._getAll<Question>('questions', teacherId);
  async getQuestionsForExam(examId: string): Promise<Question[]> {
      const exam = fromDoc<Exam>(await getDoc(doc(db, 'schools', this._getSchool(), 'exams', examId)));
      if (!exam.questionIds || exam.questionIds.length === 0) return [];
      
      // Firestore 'in' queries are limited to 30 items. For larger exams, this would need pagination or a different data model.
      if (exam.questionIds.length > 30) {
        console.warn("Exam has more than 30 questions. Firestore 'in' query might be truncated.");
      }

      const q = query(this._collection('questions'), where('__name__', 'in', exam.questionIds.slice(0, 30)));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(d => fromDoc<Question>(d));
  }
  createQuestion = (questionData: Omit<Question, 'id'>) => this._create<Question>('questions', { ...questionData, createdAt: new Date().toISOString() });
  updateQuestion = (questionId: string, questionData: Partial<Question>) => this._update<Question>('questions', questionId, questionData);
  async deleteQuestion(questionId: string): Promise<void> {
      await this._delete('questions', questionId);
      // Optional: remove from all exams that use it (can be slow)
  }
  async bulkCreateQuestions(questions: Omit<Question, 'id'>[]): Promise<Question[]> {
    const newQuestions: Question[] = [];
    for(const q of questions) {
        const newQ = await this.createQuestion(q);
        newQuestions.push(newQ);
    }
    return newQuestions;
  }
  
  getTokens = () => this._getAll<Token>('tokens');
  async createExamToken(examId: string, studentId: string, expiresInHours: number): Promise<Token> {
    const expiresAt = Timestamp.fromMillis(Date.now() + expiresInHours * 60 * 60 * 1000);
    const data = {
        token: generateId().substring(0, 6).toUpperCase(),
        examId, studentId, status: TokenStatus.ACTIVE, expiresAt
    };
    return this._create('tokens', data);
  }
  async createBulkExamTokens(examId: string, studentIds: string[], expiresInHours: number): Promise<Token[]> {
    const tokens: Token[] = [];
    for (const studentId of studentIds) {
        const token = await this.createExamToken(examId, studentId, expiresInHours);
        tokens.push(token);
    }
    return tokens;
  }
  async revokeToken(tokenValue: string): Promise<void> {
    const q = query(this._collection('tokens'), where('token', '==', tokenValue));
    const snapshot = await getDocs(q);
    if (snapshot.empty) throw new Error('Token not found.');
    const tokenId = snapshot.docs[0].id;
    await this._update('tokens', tokenId, { status: TokenStatus.REVOKED });
  }

  async getExamDetailsByToken(username: string, tokenValue: string): Promise<Exam> {
      const tokensRef = this._collection('tokens');
      const q = query(tokensRef, where('token', '==', tokenValue));
      const snapshot = await getDocs(q);
      if (snapshot.empty) throw new Error('Token is invalid.');
      const token = fromDoc<Token>(snapshot.docs[0]);
      
      if (new Date(token.expiresAt) < new Date()) {
          this._update('tokens', snapshot.docs[0].id, { status: TokenStatus.EXPIRED });
          throw new Error('Token has expired.');
      }
      if (token.status !== TokenStatus.ACTIVE) {
          throw new Error(`This token has already been ${token.status}.`);
      }

      const examRef = doc(db, 'schools', this._getSchool(), 'exams', token.examId);
      const examDoc = await getDoc(examRef);
      if (!examDoc.exists()) throw new Error('Exam associated with token not found.');
      return fromDoc<Exam>(examDoc);
  }

  async startExamWithToken(username: string, tokenValue: string): Promise<StudentExamSession> {
      const exam = await this.getExamDetailsByToken(username, tokenValue);
      const student = (await this.loginStudent(username))!;
      
      const q = query(this._collection('tokens'), where('token', '==', tokenValue));
      const tokenDoc = (await getDocs(q)).docs[0];

      const questions = await this.getQuestionsForExam(exam.id);
      
      const attemptData: Omit<ExamAttempt, 'id'> = {
          studentId: student.id,
          examId: exam.id,
          startTime: new Date().toISOString(),
          questions,
      };
      const attempt = await this._create<ExamAttempt>('attempts', attemptData);
      
      await this._update('tokens', tokenDoc.id, { status: TokenStatus.USED });

      return { exam, questions, attempt };
  }

  async submitExam(attemptId: string, answers: Answer[]): Promise<ExamAttempt> {
    const attemptRef = doc(db, 'schools', this._getSchool(), 'attempts', attemptId);
    const attemptDoc = await getDoc(attemptRef);
    const attempt = fromDoc<ExamAttempt>(attemptDoc);

    const exam = fromDoc<Exam>(await getDoc(doc(db, 'schools', this._getSchool(), 'exams', attempt.examId)));

    let correctCount = 0;
    answers.forEach(ans => {
        const question = attempt.questions?.find(q => q.id === ans.questionId);
        if (question && question.correctAnswer == ans.answer) {
            correctCount++;
        }
    });

    const score = attempt.questions ? Math.round((correctCount / attempt.questions.length) * 100) : 0;
    
    return this._update('attempts', attemptId, {
        endTime: new Date().toISOString(),
        answers,
        score
    });
  }

  async getExamResults(examId: string): Promise<ExamAttempt[]> {
    const q = query(this._collection('attempts'), where('examId', '==', examId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(d => fromDoc<ExamAttempt>(d));
  }

  getAllAttempts = () => this._getAll<ExamAttempt>('attempts');
  
  async getAttemptsForStudent(studentId: string): Promise<ExamAttempt[]> {
    const q = query(this._collection('attempts'), where('studentId', '==', studentId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(d => fromDoc<ExamAttempt>(d));
  }
}

export const api = new ApiService();
