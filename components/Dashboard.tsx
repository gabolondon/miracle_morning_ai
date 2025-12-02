import React, { useState, useEffect } from 'react';
import { Goal, Recommendation, DailyLog } from '../types';
import { generateRecommendations } from '../services/geminiService';
import * as storageService from '../services/storageService';

interface DashboardProps {
  goals: Goal[];
  onStartRitual: () => void;
  onAddGoal: (text: string) => void;
  onDeleteGoal: (id: string) => void;
  recommendations: Recommendation[];
  logs: DailyLog[];
  onUpdateRecommendations: (recs: Recommendation[]) => void;
  onSignOut: () => void;
  userId: string;
}

export const Dashboard: React.FC<DashboardProps> = ({ 
  goals, 
  onStartRitual, 
  onAddGoal, 
  onDeleteGoal,
  recommendations,
  logs,
  onUpdateRecommendations,
  onSignOut,
  userId
}) => {
  const [newGoalText, setNewGoalText] = useState("");
  const [loadingRecs, setLoadingRecs] = useState(false);

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (newGoalText.trim()) {
      onAddGoal(newGoalText);
      setNewGoalText("");
    }
  };

  // Refresh recommendations if we have goals but no recs, or user manually requests
  const handleRefreshRecommendations = async () => {
    if (goals.length === 0) return;
    setLoadingRecs(true);
    try {
      const recs = await generateRecommendations(goals);
      onUpdateRecommendations(recs);
      await storageService.saveRecommendations(userId, recs);
    } catch (error) {
      console.error("Failed to update recommendations", error);
    } finally {
      setLoadingRecs(false);
    }
  };

  useEffect(() => {
    // Initial fetch if empty and we have goals
    if (recommendations.length === 0 && goals.length > 0) {
      handleRefreshRecommendations();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goals.length]); 

  // Calculate Streak
  const getStreak = () => {
     if(logs.length === 0) return 0;
     // Basic streak calculation logic could be improved, but suffice for now
     // Check if last log was today or yesterday to maintain streak
     const today = new Date().toISOString().split('T')[0];
     const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
     
     const sortedLogs = [...logs].sort((a, b) => b.date.localeCompare(a.date));
     const lastLog = sortedLogs[0];
     
     if (lastLog.date !== today && lastLog.date !== yesterday) {
         return 0; 
     }
     
     // Count consecutive days
     let streak = 0;
     let currentCheckDate = new Date();
     
     // Normalize to midnight
     currentCheckDate.setHours(0,0,0,0);
     
     // Allow streak to continue if done today
     const hasToday = logs.some(l => l.date === today);
     if (!hasToday) {
       currentCheckDate.setDate(currentCheckDate.getDate() - 1);
     }

     for (let i = 0; i < logs.length; i++) {
        const checkStr = currentCheckDate.toISOString().split('T')[0];
        if (logs.some(l => l.date === checkStr)) {
          streak++;
          currentCheckDate.setDate(currentCheckDate.getDate() - 1);
        } else {
          break;
        }
     }
     return streak;
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-6 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-orange-500 to-indigo-600">
            Miracle Morning AI
          </h1>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-slate-500">Streak</span>
              <span className="px-2 py-1 bg-orange-100 text-orange-700 rounded-md font-bold text-sm">
                {getStreak()} Days
              </span>
            </div>
            <button 
              onClick={onSignOut}
              className="text-sm text-slate-500 hover:text-slate-800 font-medium"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8 space-y-10">
        
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-indigo-900 to-slate-800 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-orange-500 rounded-full blur-[100px] opacity-20 transform translate-x-1/2 -translate-y-1/2"></div>
          
          <div className="relative z-10">
            <h2 className="text-3xl font-light mb-2">Good Morning, Achiever.</h2>
            <p className="text-indigo-200 mb-8 max-w-lg">
              Start your day with purpose. 6 steps to upgrade your life.
            </p>
            <button 
              onClick={onStartRitual}
              className="group bg-orange-500 hover:bg-orange-600 text-white px-8 py-4 rounded-xl font-semibold shadow-lg shadow-orange-500/30 transition-all flex items-center gap-3 transform hover:scale-105 active:scale-95"
            >
              <span>Start Ritual</span>
              <svg className="w-5 h-5 group-hover:translate-x-1 transition" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </button>
          </div>
        </section>

        {/* Goals Section */}
        <section>
          <div className="flex justify-between items-end mb-4">
            <h3 className="text-xl font-bold text-slate-800">Your Goals</h3>
            <span className="text-sm text-slate-500">{goals.length} Active</span>
          </div>
          
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
            <form onSubmit={handleAddGoal} className="flex gap-3 mb-6">
              <input
                type="text"
                value={newGoalText}
                onChange={(e) => setNewGoalText(e.target.value)}
                placeholder="I want to achieve..."
                className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
              />
              <button 
                type="submit"
                disabled={!newGoalText.trim()}
                className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-6 py-3 rounded-lg font-medium transition"
              >
                Add
              </button>
            </form>

            <div className="space-y-3">
              {goals.length === 0 ? (
                <div className="text-center py-8 text-slate-400">
                  <p>No goals set yet. Add one to generate affirmations.</p>
                </div>
              ) : (
                goals.map(goal => (
                  <div key={goal.id} className="group flex items-center justify-between p-3 hover:bg-slate-50 rounded-lg border border-transparent hover:border-slate-100 transition">
                    <span className="text-slate-700">{goal.text}</span>
                    <button 
                      onClick={() => onDeleteGoal(goal.id)}
                      className="text-slate-300 hover:text-red-500 transition opacity-0 group-hover:opacity-100"
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* AI Recommendations Section */}
        <section>
          <div className="flex justify-between items-center mb-4">
             <h3 className="text-xl font-bold text-slate-800">Study Recommendations</h3>
             <button 
               onClick={handleRefreshRecommendations}
               disabled={loadingRecs || goals.length === 0}
               className="text-sm font-medium text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
             >
               {loadingRecs ? (
                 <span className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
               ) : (
                 <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                 </svg>
               )}
               Refresh AI
             </button>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {recommendations.length > 0 ? (
              recommendations.map((rec, idx) => (
                <div key={idx} className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm hover:shadow-md transition">
                  <div className="flex items-start justify-between mb-2">
                    <span className={`text-xs font-bold px-2 py-1 rounded uppercase tracking-wide ${
                      rec.type === 'BOOK' ? 'bg-blue-100 text-blue-700' :
                      rec.type === 'TOPIC' ? 'bg-emerald-100 text-emerald-700' :
                      'bg-purple-100 text-purple-700'
                    }`}>
                      {rec.type}
                    </span>
                  </div>
                  <h4 className="font-bold text-slate-800 mb-1">{rec.title}</h4>
                  <p className="text-sm text-slate-500 italic mb-3">{rec.authorOrSource}</p>
                  <p className="text-sm text-slate-600 leading-relaxed border-t border-slate-50 pt-3">
                    {rec.reason}
                  </p>
                </div>
              ))
            ) : (
              <div className="col-span-2 bg-slate-50 border border-dashed border-slate-200 rounded-xl p-8 text-center text-slate-500">
                {goals.length === 0 
                  ? "Add goals to get personalized AI study recommendations." 
                  : "Click 'Refresh AI' to analyze your goals and suggest reading materials."}
              </div>
            )}
          </div>
        </section>

      </main>
    </div>
  );
};