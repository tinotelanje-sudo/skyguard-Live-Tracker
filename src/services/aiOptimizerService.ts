import { GoogleGenAI, Type } from "@google/genai";
import { RadarConfig } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const optimizeConfiguration = async (currentConfig: RadarConfig, systemLogs: string[], detectedObjectsCount: number) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: `You are the Claude-integrated AI System Optimizer for SkyGuard Radar. 
      Analyze the current system state and suggest the most optimal radar configuration.
      
      Current Configuration: ${JSON.stringify(currentConfig)}
      System Logs (last 10): ${JSON.stringify(systemLogs.slice(0, 10))}
      Detected Objects: ${detectedObjectsCount}
      
      Consider:
      1. If many objects are detected, increase sensitivity and frequency.
      2. If "CRITICAL" threats are in logs, switch to "active" mode and "UHF" module.
      3. If system load is high, suggest "passive" mode.
      
      Return the optimized configuration in JSON format.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            frequency: { type: Type.NUMBER },
            sensitivity: { type: Type.NUMBER },
            mode: { type: Type.STRING, enum: ["active", "passive", "stealth"] },
            module: { type: Type.STRING, enum: ["WiFi", "LoRa", "UHF", "VHF", "AM/FM"] },
            reasoning: { type: Type.STRING, description: "Brief explanation of why these changes were made" }
          },
          required: ["frequency", "sensitivity", "mode", "module", "reasoning"]
        }
      }
    });

    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("AI Optimization Error:", error);
    return null;
  }
};
