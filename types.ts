export interface Question {
  id: string;
  expression: string; // The function to differentiate, e.g., "x^2"
  solution?: string; // Optional: The analytical solution for display, if available
}

export interface AppConfig {
  testTimeSeconds: number; // Default 300 (5 mins)
  passThresholdPercent: number; // Default 80
  questionsPerTest: number; // Default 10
}

export enum AppMode {
  MENU = 'MENU',
  TRAINING = 'TRAINING',
  TEST = 'TEST',
  SETTINGS = 'SETTINGS',
}

export interface TestResult {
  score: number;
  total: number;
  passed: boolean;
  history: {
    question: string;
    userAnswer: string;
    correct: boolean;
  }[];
}