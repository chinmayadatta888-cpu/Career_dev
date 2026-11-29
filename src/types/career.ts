export interface StudentProfile {
  name: string;
  education: string;
  currentSkills: string[];
  interests: string[];
  careerGoal: string;
  experienceLevel: "Beginner" | "Intermediate" | "Advanced";
  weeklyHours: number;
  targetTimelineWeeks: number;
  selectedTargetRole: string | null;
}

export interface ResumeProject {
  name: string;
  summary: string;
  techStack: string[];
}

export interface GitHubRepository {
  name: string;
  description: string;
  language: string | null;
  stars: number;
  updatedAt: string;
  url: string;
}

export interface GitHubVerification {
  username: string;
  publicRepoCount: number;
  topLanguages: string[];
  repos: GitHubRepository[];
  verifiedAt: string;
}

export interface CareerPathRecommendation {
  id: string;
  title: string;
  matchScore: number;
  summary: string;
  whyItFits: string;
  requiredSkills: string[];
  suggestedNextStep: string;
  starterAction: string;
  salaryRangeIndia: string;
  demandLevel: "High" | "Very High" | "Growing";
}

export interface AssessmentQuestion {
  id: string;
  skillTag: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  type: "mcq" | "scenario";
  question: string;
  options?: string[];
  correctOptionIndex?: number;
  rubric?: string;
  explanation: string;
}

export interface SkillScore {
  skill: string;
  score: number;
  targetScore: number;
  level: "Beginner" | "Developing" | "Proficient" | "Strong";
}

export interface QuestionReview {
  questionId: string;
  isCorrect: boolean;
  feedback: string;
}

export interface SkillAssessmentResult {
  targetRole: string;
  completedAt: string;
  overallScore: number;
  skillBreakdown: SkillScore[];
  strengths: string[];
  weaknesses: string[];
  summary: string;
  questionReviews: QuestionReview[];
}

export interface ExistingSkillItem {
  skill: string;
  category: string;
  status: "Verified" | "Self-Reported";
}

export interface MissingSkillItem {
  skill: string;
  category: string;
  priority: "Critical" | "Important" | "Nice-to-have";
  currentLevel: number;
  requiredLevel: number;
  whyItMatters: string;
  estimatedHours: number;
}

export interface SkillGapReport {
  targetRole: string;
  readinessScore: number;
  existingSkills: ExistingSkillItem[];
  missingSkills: MissingSkillItem[];
  identifiedGapSummary: string;
  recommendedNextStep: string;
}

export interface RoadmapTask {
  id: string;
  title: string;
  type: "Learn" | "Practice" | "Build" | "Review";
  estimatedHours: number;
  resources: {
    free: { title: string; platform: string; note: string; searchUrl: string }[];
    paid: { title: string; platform: string; priceHint: string; note: string; searchUrl: string }[];
  };
  suggestedResource?: string;
  completed: boolean;
  completedAt?: string;
}

export interface RoadmapPhase {
  id: string;
  timelineLabel: string;
  learningFocus: string;
  milestone: string;
  skillsTargeted: string[];
  tasks: RoadmapTask[];
}

export interface LearningRoadmap {
  targetRole: string;
  weeklyHours: number;
  targetTimelineWeeks: number;
  generatedAt: string;
  overview: string;
  phases: RoadmapPhase[];
}

export interface ActivityLogItem {
  id: string;
  timestamp: string;
  label: string;
  category: "Assessment" | "Roadmap" | "Milestone" | "Skill";
}

export interface ProjectRecommendation {
  id: string;
  title: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  estimatedHours: number;
  summary: string;
  skillsApplied: string[];
  gapsAddressed: string[];
  architectureSteps: string[];
  deliverables: string[];
  resumeBullet: string;
  status: "Not Started" | "In Progress" | "Completed";
}

export interface InterviewQuestion {
  id: string;
  category: "Technical" | "Scenario" | "Behavioural";
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  question: string;
  whatInterviewersLookFor: string;
  sampleStrongAnswer: string;
}

export interface AnswerEvaluation {
  score: number;
  strengths: string[];
  improvements: string[];
  refinedAnswer: string;
}

export interface PrepPackage {
  targetRole: string;
  generatedAt: string;
  questions: InterviewQuestion[];
  studyTopics: { topic: string; priority: "High" | "Medium"; focus: string }[];
  resumeTips: string[];
  readinessChecklist: { id: string; label: string; checked: boolean }[];
}

export type ReviewerRole = "Recruiter" | "Staff Engineer" | "Bar Raiser";

export type VoteDecision = "Strong No Hire" | "Leaning No" | "Leaning Hire" | "Hire";

export interface DebateTurn {
  turn: number;
  speaker: ReviewerRole;
  stance: string;
  message: string;
}

export interface ReviewerVote {
  reviewer: ReviewerRole;
  vote: VoteDecision;
  hasVetoPower: boolean;
  oneLineReason: string;
}

export interface RoadmapPatch {
  phaseIndex: number;
  replaceTaskTitle?: string;
  newTaskTitle: string;
  taskType: "Practice" | "Build" | "Review";
  estimatedHours: number;
  suggestedResource: string;
}

export interface CommitteeVeto {
  id: string;
  raisedBy: ReviewerRole;
  title: string;
  pastTenseReason: string;
  severity: "Veto" | "Major Risk";
  skillToProve: string;
  status: "Active" | "Overturned";
  verifiedProof?: string;
}

export type CommitteeVerdict = "NO HIRE" | "VERDICT FLIPPED: HIRE";

export interface HiringCommitteeSession {
  targetRole: string;
  simulatedDateLabel: string;
  finalVerdict: CommitteeVerdict;
  primaryKillReason: string;
  votes: ReviewerVote[];
  debate: DebateTurn[];
  vetoes: CommitteeVeto[];
  roadmapPatches: RoadmapPatch[];
  roadmapPatched: boolean;
}

export interface BrokenCodeChallenge {
  vetoId: string;
  language: string;
  title: string;
  context: string;
  codeLines: string[];
  buggyLineNumbers: number[];
  canonicalFixSummary: string;
  rootCauseRubric: string;
}

export interface VetoChallengeEvaluation {
  passed: boolean;
  score: number;
  feedback: string;
  canonicalFixSummary: string;
  verifiedProof: string;
  updatedVotes: ReviewerVote[];
  finalVerdict: CommitteeVerdict;
  committeeReaction: string;
}

export interface ProgressState {
  activityLog: ActivityLogItem[];
}
