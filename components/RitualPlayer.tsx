import React, { useState, useEffect, useRef } from 'react';
import { RITUAL_STEPS } from '../constants';
import { RitualStepType, Goal, TaskBreakdown } from '../types';
import { generateAffirmation, generateTaskBreakdown } from '../services/geminiService';
import * as storageService from '../services/storageService';

interface RitualPlayerProps {
  goals: Goal[];
  onComplete: () => void;
  onExit: () => void;
  userId: string;
}

export const RitualPlayer: React.FC<RitualPlayerProps> = ({ goals, onComplete, onExit, userId }) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(RITUAL_STEPS[0].defaultDurationSeconds);
  const [isActive, setIsActive] = useState(false);
  const [affirmation, setAffirmation] = useState<string>("Loading affirmation...");
  const [taskBreakdown, setTaskBreakdown] = useState<TaskBreakdown | null>(null);
  const [isGeneratingTask, setIsGeneratingTask] = useState(false);

  const step = RITUAL_STEPS[currentStepIndex];
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Initialize data for specific steps
  useEffect(() => {
    // Generate Affirmation on mount
    const fetchAffirmation = async () => {
      const text = await generateAffirmation(goals);
      setAffirmation(text);
    };
    fetchAffirmation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run once

  // Timer Logic
  useEffect(() => {
    let interval: number | null = null;
    if (isActive && timeLeft > 0) {
      interval = window.setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      setIsActive(false);
      // Optional: Play a soft chime here
      if(audioRef.current) audioRef.current.play().catch(() => {});
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isActive, timeLeft]);

  const handleNext = () => {
    if (currentStepIndex < RITUAL_STEPS.length - 1) {
      setCurrentStepIndex((prev) => prev + 1);
      setTimeLeft(RITUAL_STEPS[currentStepIndex + 1].defaultDurationSeconds);
      setIsActive(false);
    } else {
      onComplete();
    }
  };

  const handlePrevious = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex((prev) => prev - 1);
      setTimeLeft(RITUAL_STEPS[currentStepIndex - 1].defaultDurationSeconds);
      setIsActive(false);
    }
  };

  const toggleTimer = () => setIsActive(!isActive);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleGenerateBreakdown = async (goal: Goal) => {
    setIsGeneratingTask(true);
    try {
      const breakdown = await generateTaskBreakdown(goal);
      if (breakdown) {
        setTaskBreakdown(breakdown);
        await storageService.saveBreakdown(userId, breakdown);
      }
    } catch (e) {
      console.error("Error generating breakdown", e);
    }
    setIsGeneratingTask(false);
  };

  // Render specific content based on step type
  const renderStepContent = () => {
    switch (step.type) {
      case RitualStepType.SILENCE:
        return (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-6 animate-fade-in">
            <div className="w-24 h-24 rounded-full bg-white/20 flex items-center justify-center animate-pulse">
              <svg className="w-12 h-12 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
            <p className="text-xl font-light opacity-90">Close your eyes. Focus on your breath.</p>
          </div>
        );
      case RitualStepType.AFFIRMATIONS:
        return (
          <div className="flex flex-col items-center justify-center h-full text-center p-4 animate-fade-in">
             <h3 className="text-sm uppercase tracking-widest opacity-60 mb-4">Your Daily Affirmation</h3>
             <blockquote className="text-2xl md:text-3xl font-serif italic leading-relaxed">
               "{affirmation}"
             </blockquote>
             <p className="mt-8 text-sm opacity-70">Repeat this aloud with conviction.</p>
          </div>
        );
      case RitualStepType.VISUALIZATION:
        return (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-4 animate-fade-in">
            <h3 className="text-xl font-medium">Visualize Success</h3>
            <p className="opacity-80 max-w-md">
              See yourself achieving your goals. Feel the emotions of success. 
              Picture the perfect execution of today's tasks.
            </p>
            {goals.length > 0 && (
              <div className="mt-4 p-4 bg-white/10 rounded-lg max-w-sm w-full">
                <p className="text-xs uppercase opacity-60 mb-2">Focus Goal</p>
                <p className="font-medium">{goals[0].text}</p>
              </div>
            )}
          </div>
        );
      case RitualStepType.SCRIBING:
        return (
          <div className="flex flex-col h-full w-full max-w-2xl mx-auto space-y-4 animate-fade-in overflow-y-auto glass-scroll p-2">
            <h3 className="text-center text-xl font-medium">Plan Your Day</h3>
            
            {!taskBreakdown ? (
              <div className="space-y-4">
                <p className="text-center opacity-80">Select a goal to generate an action plan for today:</p>
                <div className="grid gap-2">
                  {goals.slice(0, 3).map(goal => (
                    <button 
                      key={goal.id}
                      onClick={() => handleGenerateBreakdown(goal)}
                      disabled={isGeneratingTask}
                      className="p-3 bg-white/10 hover:bg-white/20 rounded-lg text-left transition-colors flex justify-between items-center"
                    >
                      <span className="truncate mr-2">{goal.text}</span>
                      {isGeneratingTask ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <svg className="w-5 h-5 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-white/10 p-6 rounded-xl space-y-4">
                <div className="flex justify-between items-center mb-2">
                   <h4 className="font-bold text-lg">Today's Action Plan</h4>
                   <button onClick={() => setTaskBreakdown(null)} className="text-xs underline opacity-60">Reset</button>
                </div>
                <ul className="space-y-3">
                  {taskBreakdown.tasks.map((task, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <div className="mt-1 w-5 h-5 rounded border border-white/40 flex-shrink-0" />
                      <span>{task}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        );
      default:
        return (
          <div className="flex flex-col items-center justify-center h-full text-center p-6 animate-fade-in">
             <h3 className="text-2xl font-medium mb-4">{step.label}</h3>
             <p className="text-lg opacity-80 max-w-lg leading-relaxed">{step.description}</p>
          </div>
        );
    }
  };

  // Safe colors for dynamic classes
  const getGradient = (type: RitualStepType) => {
    switch (type) {
        case RitualStepType.SILENCE: return "from-indigo-600 to-slate-900";
        case RitualStepType.AFFIRMATIONS: return "from-blue-600 to-slate-900";
        case RitualStepType.VISUALIZATION: return "from-teal-600 to-slate-900";
        case RitualStepType.EXERCISE: return "from-emerald-600 to-slate-900";
        case RitualStepType.READING: return "from-orange-600 to-slate-900";
        case RitualStepType.SCRIBING: return "from-rose-600 to-slate-900";
        default: return "from-slate-700 to-slate-900";
    }
  };

  return (
    <div className={`fixed inset-0 z-50 flex flex-col bg-gradient-to-br ${getGradient(step.type)} text-white transition-colors duration-1000`}>
      {/* Header */}
      <div className="flex items-center justify-between p-6">
        <button onClick={onExit} className="p-2 rounded-full hover:bg-white/10 transition">
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <div className="flex gap-1">
          {RITUAL_STEPS.map((s, idx) => (
            <div 
              key={s.type} 
              className={`h-1 w-8 rounded-full transition-all duration-300 ${idx === currentStepIndex ? 'bg-white' : idx < currentStepIndex ? 'bg-white/50' : 'bg-white/10'}`} 
            />
          ))}
        </div>
        <div className="w-10" /> {/* Spacer for centering */}
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col relative overflow-hidden">
        {/* Background Ambient Element */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-white/5 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex-1 flex flex-col p-6">
           {renderStepContent()}
        </div>
      </div>

      {/* Controls */}
      <div className="p-8 flex flex-col items-center space-y-6 pb-12">
        <div className="text-6xl font-thin font-mono tracking-tighter tabular-nums">
          {formatTime(timeLeft)}
        </div>
        
        <div className="flex items-center gap-6">
          <button 
            onClick={handlePrevious} 
            disabled={currentStepIndex === 0}
            className={`p-4 rounded-full bg-white/10 backdrop-blur-sm hover:bg-white/20 transition ${currentStepIndex === 0 ? 'opacity-0 pointer-events-none' : ''}`}
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <button 
            onClick={toggleTimer}
            className="w-20 h-20 rounded-full bg-white text-slate-900 flex items-center justify-center hover:scale-105 active:scale-95 transition shadow-lg shadow-white/20"
          >
            {isActive ? (
              <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
              </svg>
            ) : (
              <svg className="w-8 h-8 ml-1" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            )}
          </button>

          <button 
            onClick={handleNext}
            className="p-4 rounded-full bg-white/10 backdrop-blur-sm hover:bg-white/20 transition"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
        <p className="text-xs opacity-50 uppercase tracking-widest">{step.label}</p>
      </div>

      {/* Hidden Audio for Chime */}
      {/* Using a reliable placeholder sound or could use WebAudio API. 
          For this demo, we assume the user notices the timer stop visually if sound fails. */}
      <audio ref={audioRef} src="https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3" preload="auto" />
    </div>
  );
};