import { db } from './firebase';
import { doc, getDoc, setDoc, updateDoc, arrayUnion } from 'firebase/firestore';
import { AppState, Goal, DailyLog, Recommendation, TaskBreakdown } from '../types';

const getUserRef = (uid: string) => doc(db, 'users', uid);

export const fetchUserData = async (uid: string): Promise<AppState> => {
  try {
    const docRef = getUserRef(uid);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      return docSnap.data() as AppState;
    } else {
      // Initialize new user data
      const defaultState: AppState = {
        goals: [],
        logs: [],
        lastBreakdown: null,
        lastRecommendations: []
      };
      await setDoc(docRef, defaultState);
      return defaultState;
    }
  } catch (e) {
    console.error("Failed to fetch user data", e);
    throw e;
  }
};

export const addGoal = async (uid: string, text: string): Promise<Goal> => {
  const newGoal: Goal = {
    id: crypto.randomUUID(),
    text,
    createdAt: Date.now(),
    completed: false
  };
  
  await updateDoc(getUserRef(uid), {
    goals: arrayUnion(newGoal)
  });
  
  return newGoal;
};

export const updateGoals = async (uid: string, goals: Goal[]) => {
  await updateDoc(getUserRef(uid), { goals });
};

export const saveLog = async (uid: string, log: DailyLog, currentLogs: DailyLog[]) => {
  // Filter out existing log for today locally then append
  let updatedLogs = currentLogs.filter(l => l.date !== log.date);
  updatedLogs.push(log);
  
  // Keep only last 60 days
  if (updatedLogs.length > 60) {
    updatedLogs = updatedLogs.slice(-60);
  }

  await updateDoc(getUserRef(uid), { logs: updatedLogs });
  return updatedLogs;
};

export const saveRecommendations = async (uid: string, recs: Recommendation[]) => {
  await updateDoc(getUserRef(uid), { lastRecommendations: recs });
};

export const saveBreakdown = async (uid: string, breakdown: TaskBreakdown) => {
  await updateDoc(getUserRef(uid), { lastBreakdown: breakdown });
};