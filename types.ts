
export enum Language {
  RUSSIAN = 'Russian',
  KYRGYZ = 'Kyrgyz'
}

export enum Grade {
  PRE_K = 'Pre-K',
  KINDERGARTEN = 'Kindergarten',
  FIRST = '1st Grade',
  SECOND = '2nd Grade',
  THIRD = '3rd Grade',
  FOURTH = '4th Grade',
  FIFTH = '5th Grade'
}

export enum Difficulty {
  EASY = 'Easy',
  MEDIUM = 'Medium',
  HARD = 'Hard'
}

export enum AppView {
  LANDING = 'landing',
  DASHBOARD = 'dashboard',
  TUTOR = 'tutor',
  GAMES = 'games',
  LIBRARY = 'library',
  PRICING = 'pricing'
}

export enum TutorMode {
  CHAT = 'chat',
  VOCAB_MATCH = 'vocab_match',
  SENTENCE_BUILDER = 'sentence_builder',
  LISTEN_REPEAT = 'listen_repeat',
  IDENTIFY_SOUND = 'identify_sound',
  IMAGE_QUIZ = 'image_quiz',
  CULTURE_QUIZ = 'culture_quiz'
}

export interface LearnedWord {
  native: string;
  translation: string;
  date: string;
  isFavorite?: boolean;
}

export interface Progress {
  vocabularyCount: number;
  lessonsCompleted: number;
  streakDays: number;
  lastLanguage: Language;
  currentGrade: Grade;
  learnedWords: LearnedWord[];
  savedStories?: Story[];
}

export interface StoryPage {
  text: string;
  translation: string;
  imagePrompt: string;
  imageUrl?: string;
}

export interface Story {
  id: string;
  title: string;
  titleTranslation: string;
  pages: StoryPage[];
  language: Language;
  coverImage?: string;
  dateCreated?: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  isAudio?: boolean;
}

export interface VocabPair {
  native: string;
  translation: string;
}

export interface SentenceGame {
  english: string;
  native: string;
  scrambled: string[];
}

export interface SoundIdentifyGame {
  soundOnomatopoeia: string;
  correctAnswer: string;
  translation: string;
  options: string[];
}

export interface ImageQuizGame {
  targetWord: string;
  translation: string;
  imageUrl: string;
  options: string[];
}

export interface CultureQuizGame {
  question: string;
  correctAnswer: string;
  translation: string;
  options: string[];
  explanation: string;
}

export interface GameStats {
  played: number;
  totalScore: number;
  totalAccuracy: number;
}

export interface StatsStorage {
  [TutorMode.VOCAB_MATCH]?: GameStats;
  [TutorMode.SENTENCE_BUILDER]?: GameStats;
  [TutorMode.LISTEN_REPEAT]?: GameStats;
  [TutorMode.IDENTIFY_SOUND]?: GameStats;
  [TutorMode.IMAGE_QUIZ]?: GameStats;
  [TutorMode.CULTURE_QUIZ]?: GameStats;
}
