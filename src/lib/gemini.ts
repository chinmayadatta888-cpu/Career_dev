import { GoogleGenAI } from "@google/genai";

export const GEMINI_MODEL = "gemini-2.5-flash";
export const GEMINI_FALLBACK_MODEL = "gemini-2.5-flash-lite";

const MODEL_CANDIDATES = [
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-2.0-flash",
  // Keep the models already proven against this project's key as compatibility fallbacks.
  "gemini-3.8-flash",
  "gemini-3.5-flash-lite",
];
const RETRY_DELAYS_MS = [800, 1500];

class InvalidGeminiJsonError extends Error {}

function statusCode(error: unknown) {
  if (error && typeof error === "object") {
    if ("status" in error && typeof error.status === "number") return error.status;
    if ("code" in error && typeof error.code === "number") return error.code;
  }
  const message = error instanceof Error ? error.message : String(error);
  const match = message.match(/(?:\"code\"\s*:\s*|\bHTTP\s+)(\d{3})/i);
  return match ? Number(match[1]) : undefined;
}

function isUnavailable(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return /\bUNAVAILABLE\b/i.test(message);
}

function isRetryable(error: unknown) {
  const status = statusCode(error);
  return status === 429 || status === 500 || status === 503 || status === 504 || isUnavailable(error);
}

function stripCodeFence(value: string) {
  const trimmed = value.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return (fenced?.[1] ?? trimmed).trim();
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
  if (!text) throw new InvalidGeminiJsonError("Gemini returned an empty response.");
  try {
    return JSON.parse(stripCodeFence(text)) as T;
  } catch {
    throw new InvalidGeminiJsonError("Gemini returned malformed JSON.");
  }
}

function userFacingError(error: unknown) {
  const status = statusCode(error);
  if (status) return `Gemini request failed with HTTP ${status}. Check the API key and model access.`;
  return "Gemini returned an invalid response. Please try again.";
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
  let lastError: unknown;
  for (const model of MODEL_CANDIDATES) {
    for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt += 1) {
      try {
        return { data: await requestJson<T>(ai, model, systemInstruction, userPrompt), model };
      } catch (error) {
        lastError = error;
        const status = statusCode(error);
        if (error instanceof InvalidGeminiJsonError || status === 404) break;
        if (!isRetryable(error)) throw new Error(userFacingError(error));
        const delay = RETRY_DELAYS_MS[attempt];
        if (delay === undefined) break;
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  const status = statusCode(lastError);
  throw new Error(status ? `Gemini is temporarily unavailable (HTTP ${status}) across the configured models. Please retry shortly.` : "Gemini is temporarily unavailable across the configured models. Please retry shortly.");
}

export async function generateJson<T>(systemInstruction: string, userPrompt: string): Promise<T> {
  const result = await generateJsonWithModel<T>(systemInstruction, userPrompt);
  return result.data;
}
