import { GoogleGenAI } from "@google/genai";

export const GEMINI_MODEL = "gemini-2.5-flash";
export const GEMINI_FALLBACK_MODEL = "gemini-2.5-flash-lite";

// Keep the requested order first. The last two entries are compatibility
// models that have already been verified with this project's API key.
const MODEL_CANDIDATES = [
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-2.5-pro",
  "gemini-2.0-flash",
  "gemini-3.8-flash",
  "gemini-3.5-flash-lite",
];
const TRANSIENT_FAILOVER_DELAY_MS = 1_000;
type InlineData = { mimeType: string; data: string };
type JsonValidator<T> = (value: unknown) => value is T;

class InvalidGeminiJsonError extends Error {}

export class GeminiFallbackError extends Error {
  readonly status?: number;
  readonly detail: string;

  constructor(status: number | undefined, detail: string) {
    super("Gemini is temporarily unavailable across the configured models.");
    this.name = "GeminiFallbackError";
    this.status = status;
    this.detail = detail;
  }
}

export function isGeminiFallbackError(error: unknown): error is GeminiFallbackError {
  return error instanceof GeminiFallbackError;
}

export function geminiErrorPayload(error: unknown, message: string) {
  if (error instanceof GeminiFallbackError && process.env.NODE_ENV === "development") {
    return { error: message, detail: error.detail, status: error.status };
  }
  return { error: error instanceof Error && error.message.startsWith("GEMINI_API_KEY") ? error.message : message };
}

function statusCode(error: unknown) {
  if (error && typeof error === "object") {
    if ("status" in error && typeof error.status === "number") return error.status;
    if ("code" in error && typeof error.code === "number") return error.code;
    if ("error" in error && error.error && typeof error.error === "object") return statusCode(error.error);
  }
  const message = errorMessage(error);
  const match = message.match(/(?:\"code\"\s*:\s*|\bHTTP\s+)(\d{3})/i);
  return match ? Number(match[1]) : undefined;
}

function errorMessage(error: unknown) {
  if (error instanceof Error) return error.message || error.name || "Unknown Gemini error";
  if (error && typeof error === "object") {
    if ("message" in error && typeof error.message === "string") return error.message;
    if ("error" in error && error.error && typeof error.error === "object") return errorMessage(error.error);
    try {
      const properties = Object.getOwnPropertyNames(error);
      const serialized = JSON.stringify(error, properties);
      if (serialized && serialized !== "{}") return serialized;
    } catch { /* Fall through to a string representation. */ }
    return String(error) || "Unknown Gemini error";
  }
  return String(error);
}

function isInvalidArgument400(error: unknown) {
  return statusCode(error) === 400 && /invalid[ _-]?argument/i.test(errorMessage(error));
}

function stripCodeFence(value: string) {
  const trimmed = value.trim();
  return (trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)?.[1] ?? trimmed).trim();
}

async function requestJson<T>(
  ai: GoogleGenAI,
  model: string,
  systemInstruction: string,
  userPrompt: string,
  inlineData?: InlineData,
  includeThinkingConfig = true,
  validate?: JsonValidator<T>,
) {
  const supportsDisabledThinking = model === "gemini-2.5-flash" || model === "gemini-2.5-flash-lite";
  const response = await ai.models.generateContent({
    model,
    contents: [{ role: "user", parts: [{ text: userPrompt }, ...(inlineData ? [{ inlineData }] : [])] }],
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      temperature: 0.7,
      ...(includeThinkingConfig && supportsDisabledThinking ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
    },
  });
  const text = response.text;
  if (!text) throw new InvalidGeminiJsonError("Gemini returned an empty response.");
  try {
    const parsed: unknown = JSON.parse(stripCodeFence(text));
    if (validate && !validate(parsed)) throw new InvalidGeminiJsonError("Gemini returned JSON that did not match the expected response format.");
    return parsed as T;
  } catch (error) {
    if (error instanceof InvalidGeminiJsonError) throw error;
    throw new InvalidGeminiJsonError("Gemini returned malformed JSON.");
  }
}

async function generateWithCandidates<T>(systemInstruction: string, userPrompt: string, inlineData?: InlineData, validate?: JsonValidator<T>): Promise<{ data: T; model: string }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is missing. Add your key to .env.local to enable personalized AI recommendations.");

  const ai = new GoogleGenAI({ apiKey, httpOptions: { timeout: 12_000, retryOptions: { attempts: 1 } } });
  let lastError: unknown;
  for (const model of MODEL_CANDIDATES) {
    try {
      const data = await requestJson<T>(ai, model, systemInstruction, userPrompt, inlineData, true, validate);
      console.info("[Gemini] success", model);
      return { data, model };
    } catch (error) {
      lastError = error;
      let modelFailure: unknown = error;
      const err = `HTTP ${statusCode(error) ?? "unknown"}: ${errorMessage(error)}`;
      console.error("[Gemini]", model, err);

      // Some 2.5 endpoints reject the thinking option for particular requests.
      // Retry the same model exactly once with thinkingConfig omitted.
      if (isInvalidArgument400(error)) {
        try {
          const data = await requestJson<T>(ai, model, systemInstruction, userPrompt, inlineData, false, validate);
          console.info("[Gemini] success", model, "without thinkingConfig");
          return { data, model };
        } catch (retryError) {
          lastError = retryError;
          modelFailure = retryError;
          const retryErr = `HTTP ${statusCode(retryError) ?? "unknown"}: ${errorMessage(retryError)}`;
          console.error("[Gemini]", model, retryErr);
        }
      }

      const status = statusCode(modelFailure);
      if ((status === 429 || status === 503) && model !== MODEL_CANDIDATES[MODEL_CANDIDATES.length - 1]) {
        await new Promise((resolve) => setTimeout(resolve, TRANSIENT_FAILOVER_DELAY_MS));
      }
    }
  }

  throw new GeminiFallbackError(statusCode(lastError), errorMessage(lastError ?? "No Gemini model returned a response."));
}

export function generateJsonWithModel<T>(systemInstruction: string, userPrompt: string, validate?: JsonValidator<T>): Promise<{ data: T; model: string }> {
  return generateWithCandidates<T>(systemInstruction, userPrompt, undefined, validate);
}

export async function generateJsonWithInlineData<T>(systemInstruction: string, userPrompt: string, inlineData: InlineData): Promise<T> {
  const result = await generateWithCandidates<T>(systemInstruction, userPrompt, inlineData);
  return result.data;
}

export async function generateJson<T>(systemInstruction: string, userPrompt: string, validate?: JsonValidator<T>): Promise<T> {
  const result = await generateJsonWithModel<T>(systemInstruction, userPrompt, validate);
  return result.data;
}
