export enum RitualStepType {
  SILENCE = 'SILENCE',
  AFFIRMATIONS = 'AFFIRMATIONS',
  VISUALIZATION = 'VISUALIZATION',
  EXERCISE = 'EXERCISE',
  READING = 'READING',
  SCRIBING = 'SCRIBING'
}

export interface RitualStep {
  type: RitualStepType;
  label: string;
  description: string;
  defaultDurationSeconds: number;
  color: string;
}

export interface Goal {
  id: string;
  text: string;
  createdAt: number;
  completed: boolean;
}

export interface TaskBreakdown {
  goalId: string;
  tasks: string[];
}

export interface Recommendation {
  title: string;
  authorOrSource: string;
  reason: string;
  type: 'BOOK' | 'TOPIC' | 'ARTICLE';
}

export interface DailyLog {
  date: string; // ISO Date string YYYY-MM-DD
  completedSteps: RitualStepType[];
  notes: string;
}

export interface AppState {
  goals: Goal[];
  logs: DailyLog[];
  lastBreakdown: TaskBreakdown | null;
  lastRecommendations: Recommendation[];
}