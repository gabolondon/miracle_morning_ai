import { GoogleGenAI, Type, SchemaType } from "@google/genai";
import { Goal, Recommendation, TaskBreakdown } from "../types";

// Initialize Gemini
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const MODEL_NAME = 'gemini-2.5-flash';

export const generateAffirmation = async (goals: Goal[]): Promise<string> => {
  if (goals.length === 0) {
    return "I am disciplined, focused, and ready to create my own success.";
  }

  // Create a context string from active goals
  const goalsText = goals.filter(g => !g.completed).map(g => g.text).join("; ");

  const prompt = `
    Based on the following user goals: "${goalsText}".
    Create a single, powerful, first-person present-tense affirmation sentence.
    It should be inspiring and emotional. Do not use quotes. Keep it under 25 words.
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
    });
    return response.text?.trim() || "I am capable of achieving anything I set my mind to.";
  } catch (error) {
    console.error("Gemini Affirmation Error:", error);
    return "I am making progress every single day.";
  }
};

export const generateTaskBreakdown = async (goal: Goal): Promise<TaskBreakdown | null> => {
  const prompt = `
    The user has a goal: "${goal.text}".
    Break this down into 3 specific, small, punctual tasks they can do TODAY or this week to move forward.
    Make them actionable.
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tasks: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "List of 3 actionable tasks"
            }
          },
          required: ["tasks"]
        }
      }
    });

    const jsonStr = response.text;
    if (!jsonStr) return null;
    
    const result = JSON.parse(jsonStr);
    return {
      goalId: goal.id,
      tasks: result.tasks || []
    };

  } catch (error) {
    console.error("Gemini Breakdown Error:", error);
    return null;
  }
};

export const generateRecommendations = async (recentGoals: Goal[]): Promise<Recommendation[]> => {
  if (recentGoals.length === 0) return [];

  const goalsList = recentGoals.map(g => g.text).join("; ");
  const prompt = `
    Based on these user goals from the last 30 days: "${goalsList}".
    Recommend 3 study resources (Books, specific Topics, or Articles) that would help them achieve these.
    Provide the title, author (or source), and a very brief reason why.
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              authorOrSource: { type: Type.STRING },
              type: { type: Type.STRING, enum: ["BOOK", "TOPIC", "ARTICLE"] },
              reason: { type: Type.STRING }
            },
            required: ["title", "authorOrSource", "type", "reason"]
          }
        }
      }
    });

    const jsonStr = response.text;
    if (!jsonStr) return [];
    
    return JSON.parse(jsonStr) as Recommendation[];

  } catch (error) {
    console.error("Gemini Recommendation Error:", error);
    return [];
  }
};
