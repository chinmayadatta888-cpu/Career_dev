import { NextResponse } from "next/server";
import { generateJson, geminiErrorPayload } from "@/lib/gemini";
import type { CareerPathRecommendation, StudentProfile } from "@/types/career";

const systemInstruction = `You are an experienced India-focused technology career coach for college students and recent graduates. Return only valid JSON: an array of exactly four distinct CareerPathRecommendation objects. Each object must have id, title, matchScore (integer 0-100), summary, whyItFits, requiredSkills (array of strings), suggestedNextStep, starterAction, salaryRangeIndia (India entry-level annual LPA range such as ₹6–12 LPA), and demandLevel (exactly High, Very High, or Growing). Make recommendations realistic, beginner-friendly when appropriate, tailored to the student's stated education, existing skills, interests, available hours, timeline, and career goal. Do not invent credentials or make guarantees. Avoid duplicate or nearly identical roles.`;

function isRecommendationArray(value: unknown): value is CareerPathRecommendation[] {
  return Array.isArray(value) && value.length === 4 && value.every((item) => {
    if (!item || typeof item !== "object") return false;
    const path = item as Record<string, unknown>;
    return typeof path.id === "string" && typeof path.title === "string" &&
      typeof path.matchScore === "number" && path.matchScore >= 0 && path.matchScore <= 100 &&
      typeof path.summary === "string" && typeof path.whyItFits === "string" &&
      Array.isArray(path.requiredSkills) && path.requiredSkills.every((skill) => typeof skill === "string") &&
      typeof path.suggestedNextStep === "string" && typeof path.starterAction === "string" &&
      typeof path.salaryRangeIndia === "string" && ["High", "Very High", "Growing"].includes(String(path.demandLevel));
  });
}

export async function POST(request: Request) {
  let profile: StudentProfile;
  try {
    profile = await request.json() as StudentProfile;
  } catch {
    return NextResponse.json({ error: "Please send a valid student profile." }, { status: 400 });
  }

  if (!profile || typeof profile.name !== "string" || !Array.isArray(profile.currentSkills) || !Array.isArray(profile.interests)) {
    return NextResponse.json({ error: "Your profile is incomplete. Add your name, skills, and interests first." }, { status: 400 });
  }

  try {
    const recommendations = await generateJson<unknown>(systemInstruction, `Create career recommendations for this student.\n${JSON.stringify(profile)}`);
    if (!isRecommendationArray(recommendations)) {
      return NextResponse.json({ error: "The AI returned an unexpected format. Please try again." }, { status: 502 });
    }
    return NextResponse.json({ recommendations });
  } catch (error) {
    const message = error instanceof Error && error.message.startsWith("GEMINI_API_KEY") ? error.message : "Unable to generate career paths.";
    const status = message.startsWith("GEMINI_API_KEY") ? 503 : 502;
    return NextResponse.json(geminiErrorPayload(error, message), { status });
  }
}
