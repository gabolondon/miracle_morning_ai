import { RitualStep, RitualStepType } from './types';

export const RITUAL_STEPS: RitualStep[] = [
  {
    type: RitualStepType.SILENCE,
    label: 'Silence',
    description: 'Meditation, prayer, or deep breathing to calm the mind.',
    defaultDurationSeconds: 300, // 5 mins
    color: 'bg-indigo-500'
  },
  {
    type: RitualStepType.AFFIRMATIONS,
    label: 'Affirmations',
    description: 'Speak your goals and identity into existence.',
    defaultDurationSeconds: 300, // 5 mins
    color: 'bg-blue-500'
  },
  {
    type: RitualStepType.VISUALIZATION,
    label: 'Visualization',
    description: 'Mentally rehearse your success and perfect day.',
    defaultDurationSeconds: 300, // 5 mins
    color: 'bg-teal-500'
  },
  {
    type: RitualStepType.EXERCISE,
    label: 'Exercise',
    description: 'Get the blood flowing. Jumping jacks, yoga, or a walk.',
    defaultDurationSeconds: 1200, // 20 mins
    color: 'bg-green-500'
  },
  {
    type: RitualStepType.READING,
    label: 'Reading',
    description: 'Learn from experts. Read 10 pages of a book.',
    defaultDurationSeconds: 1200, // 20 mins
    color: 'bg-orange-500'
  },
  {
    type: RitualStepType.SCRIBING,
    label: 'Scribing',
    description: 'Journaling, planning the day, and tracking goals.',
    defaultDurationSeconds: 300, // 5 mins
    color: 'bg-pink-500'
  }
];

export const STORAGE_KEY = 'miracle_morning_data_v1';
