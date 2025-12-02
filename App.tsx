import React, { useState, useEffect } from 'react';
import { Dashboard } from './components/Dashboard';
import { RitualPlayer } from './components/RitualPlayer';
import { Login } from './components/Login';
import { AppState, Goal, Recommendation, DailyLog, RitualStepType } from './types';
import * as storageService from './services/storageService';
import { auth } from './services/firebase';
import { onAuthStateChanged, User, signOut } from 'firebase/auth';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);

  const [goals, setGoals] = useState<Goal[]>([]);
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [isRitualActive, setIsRitualActive] = useState(false);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
      
      if (currentUser) {
        setDataLoading(true);
        try {
          const state = await storageService.fetchUserData(currentUser.uid);
          setGoals(state.goals);
          setLogs(state.logs);
          setRecommendations(state.lastRecommendations);
        } catch (error) {
          console.error("Error loading user data:", error);
        } finally {
          setDataLoading(false);
        }
      } else {
        // Reset state on logout
        setGoals([]);
        setLogs([]);
        setRecommendations([]);
      }
    });
    return () => unsubscribe();
  }, []);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Error signing out", error);
    }
  };

  const handleAddGoal = async (text: string) => {
    if (!user) return;
    try {
      // Optimistic update could go here, but waiting is safer for consistency
      const newGoal = await storageService.addGoal(user.uid, text);
      setGoals(prev => [...prev, newGoal]);
    } catch (error) {
      console.error("Error adding goal", error);
    }
  };

  const handleDeleteGoal = async (id: string) => {
    if (!user) return;
    try {
      const updatedGoals = goals.filter(g => g.id !== id);
      setGoals(updatedGoals); // Optimistic update
      await storageService.updateGoals(user.uid, updatedGoals);
    } catch (error) {
      console.error("Error deleting goal", error);
      // Revert if needed, or just reload
    }
  };

  const handleStartRitual = () => {
    setIsRitualActive(true);
  };

  const handleCompleteRitual = async () => {
    if (!user) return;
    const todayLog: DailyLog = {
      date: new Date().toISOString().split('T')[0],
      completedSteps: Object.values(RitualStepType),
      notes: ""
    };
    
    try {
      const updatedLogs = await storageService.saveLog(user.uid, todayLog, logs);
      setLogs(updatedLogs);
      setIsRitualActive(false);
    } catch (error) {
      console.error("Error saving log", error);
      setIsRitualActive(false); // Close anyway
    }
  };

  const handleExitRitual = () => {
    if (window.confirm("Are you sure you want to exit? Your progress won't be saved.")) {
      setIsRitualActive(false);
    }
  };

  const handleUpdateRecommendations = (recs: Recommendation[]) => {
    setRecommendations(recs);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  if (dataLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
           <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
           <p className="text-slate-500 font-medium">Loading your journal...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {isRitualActive ? (
        <RitualPlayer 
          goals={goals} 
          onComplete={handleCompleteRitual} 
          onExit={handleExitRitual}
          userId={user.uid}
        />
      ) : (
        <Dashboard 
          goals={goals}
          onStartRitual={handleStartRitual}
          onAddGoal={handleAddGoal}
          onDeleteGoal={handleDeleteGoal}
          recommendations={recommendations}
          logs={logs}
          onUpdateRecommendations={handleUpdateRecommendations}
          onSignOut={handleSignOut}
          userId={user.uid}
        />
      )}
    </>
  );
};

export default App;