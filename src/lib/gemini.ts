import { GoogleGenAI } from "@google/genai";

export const GEMINI_MODEL = "gemini-3.8-flash";
export const GEMINI_FALLBACK_MODEL = "gemini-3.5-flash-lite";

function statusCode(error: unknown) {
  if (error && typeof error === "object" && "status" in error && typeof error.status === "number") return error.status;
  const message = error instanceof Error ? error.message : "";
  const match = message.match(/\"code\"\s*:\s*(\d{3})/);
  return match ? Number(match[1]) : undefined;
}

async function requestJson<T>(ai: GoogleGenAI, model: string, systemInstruction: string, userPrompt: string) {
  const response = await ai.models.generateContent({
    model,
    contents: [{ role: "user", parts: [{ text: userPrompt }] }],
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      temperature: 0.7,
    },
  });
  const text = response.text;
  if (!text) throw new Error("Gemini returned an empty response.");
  return JSON.parse(text) as T;
}

export async function generateJsonWithModel<T>(systemInstruction: string, userPrompt: string): Promise<{ data: T; model: string }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing. Add your key to .env.local to enable personalized AI recommendations.");
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 12_000,
      retryOptions: { attempts: 1 },
    },
  });
  try {
    return { data: await requestJson<T>(ai, GEMINI_MODEL, systemInstruction, userPrompt), model: GEMINI_MODEL };
  } catch (error) {
    const status = statusCode(error);
    if (status !== 429 && status !== 503 && status !== 504 && status !== 404) {
      throw new Error(status ? `Gemini request failed with HTTP ${status}. Check the API key and model access.` : "Gemini returned an invalid response. Please try again.");
    }
    try {
      return { data: await requestJson<T>(ai, GEMINI_FALLBACK_MODEL, systemInstruction, userPrompt), model: GEMINI_FALLBACK_MODEL };
    } catch (fallbackError) {
      const fallbackStatus = statusCode(fallbackError);
      throw new Error(fallbackStatus ? `Gemini is temporarily unavailable (HTTP ${fallbackStatus}). Please retry shortly.` : "Gemini is temporarily unavailable. Please retry shortly.");
    }
  }
}

export async function generateJson<T>(systemInstruction: string, userPrompt: string): Promise<T> {
  const result = await generateJsonWithModel<T>(systemInstruction, userPrompt);
  return result.data;
}
