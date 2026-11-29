import { NextResponse } from "next/server";
import { generateJsonWithModel, geminiErrorPayload } from "@/lib/gemini";

export async function GET(request: Request) {
  // Reading request-specific data keeps the external Gemini probe out of build-time prerendering.
  const responseHeaders = { "Cache-Control": "no-store", ...(request.headers.get("accept") ? { Vary: "Accept" } : {}) };
  const startedAt = Date.now();
  try {
    const result = await generateJsonWithModel<{ status: string }>(
      'Reply with a JSON object only: {"status":"ok"}.',
      'Reply with JSON: {"status":"ok"}',
    );
    if (result.data.status !== "ok") throw new Error("Gemini health check returned an unexpected response.");
    return NextResponse.json({ ok: true, model: result.model, latencyMs: Date.now() - startedAt }, { headers: responseHeaders });
  } catch (error) {
    const message = error instanceof Error && error.message.startsWith("GEMINI_API_KEY") ? error.message : "Gemini health check failed.";
    return NextResponse.json({ ok: false, ...geminiErrorPayload(error, message) }, { status: 500, headers: responseHeaders });
  }
}
