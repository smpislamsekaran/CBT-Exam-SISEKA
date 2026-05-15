export type Role = 'ADMIN' | 'TEACHER' | 'STUDENT';

export interface User {
  id: string;
  name: string;
  username: string;
  role: Role;
  teacherId?: string;
  studentId?: string;
}

export interface Room {
  id: string;
  name: string;
  code: string;
}

export interface Session {
  id: string;
  name: string; // e.g., Pagi, Siang
  startTime: string;
  endTime: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
}

export interface Class {
  id: string;
  name: string;
  departmentId: string;
  teacherId?: string; // Wali Kelas
}

export interface Subject {
  id: string;
  name: string;
  code: string;
}

export interface Student {
  id: string;
  name: string;
  username: string;
  nis: string;
  classId: string;
  religion: string;
  photo?: string;
  hasAcceptedPDP?: boolean;
  hasSeenOnboarding?: boolean;
}

export interface Teacher {
  id: string;
  name: string;
  username: string;
  password?: string;
  nip: string;
  subjectIds: string[]; // Mapels taught
  classIds: string[]; // Classes taught
}

export type QuestionType = 
  | 'PG' // Pilihan Ganda
  | 'ESSAY' 
  | 'BS' // Benar/Salah
  | 'IS' // Isian Singkat
  | 'PGK' // PG Kompleks (Multi Select)
  | 'MATCH' // Menjodohkan
  | 'DRAG' // Drag and Drop
  | 'ORDER'; // Mengurutkan

export interface Option {
  id: string;
  text: string;
  isCorrect: boolean;
  image?: string;
}

export interface Question {
  id: string;
  type: QuestionType;
  text: string;
  image?: string;
  audio?: string;
  options?: Option[];
  correctAnswer?: string | string[]; // For Essay, Isian, matching
  points: number;
  category?: string;
  status?: 'DRAFT' | 'APPROVED' | 'REJECTED';
}

export interface QuestionBank {
  id: string;
  name: string;
  subjectId: string;
  classId: string;
  teacherId: string;
  examType: string; // UTS, UAS, etc.
  questions: Question[];
  createdAt: string;
  status?: 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED';
}

export interface ExamSchedule {
  id: string;
  questionBankId: string;
  name: string;
  date: string;
  startTime: string;
  endTime: string;
  duration: number; // in minutes
  securityKey: string;
  isActive: boolean;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  dynamicToken?: string;
  lockdownMode?: boolean;
  sessionId?: string; // For session-based load balancing
}

export interface ExamResult {
  id: string;
  scheduleId: string;
  studentId: string;
  startTime: string;
  endTime?: string;
  score: number;
  answers: {
      questionId: string;
      answer: any;
      isCorrect?: boolean;
      isDoubt?: boolean;
  }[];
  violations: {
      type: string;
      message: string;
      time: string;
  }[];
  snapshots?: string[]; // Base64 images
  status: 'PROGRESS' | 'DONE';
}
