import { ModulePlaceholder } from "@/components/ModulePlaceholder";

export default function PrepPage() {
  return <ModulePlaceholder eyebrow="Opportunity prep" title="Get ready for what comes next" description="Build the materials and confidence to talk about your work and make your first applications count." step="4" bullets={["Prepare a resume and portfolio that show your real strengths.", "Practice interviews with questions tailored to your target role.", "Organise internships, entry-level roles, and application resources."]} nextHref="/progress" nextLabel="Progress tracker" />;
}
