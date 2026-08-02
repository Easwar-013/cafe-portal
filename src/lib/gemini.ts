import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  console.warn("⚠️ GEMINI_API_KEY is missing in environment variables.");
}

// Instantiate the official Google Gen AI SDK client
export const ai = new GoogleGenAI({ apiKey: apiKey || "" });

// Helper for structured JSON generation
export async function generateStructuredAIResponse(
  prompt: string,
  responseSchema: any,
) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash", // Fast, low-latency reasoning model
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        temperature: 0.2, // Low temperature for factual analytical output
      },
    });

    return JSON.parse(response.text || "{}");
  } catch (error: any) {
    console.error("Gemini AI API Error:", error);
    throw new Error(`AI Insights Generation Failed: ${error.message}`);
  }
}
