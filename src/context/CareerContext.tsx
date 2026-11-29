"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type {
  CareerPathRecommendation,
  AssessmentQuestion,
  ActivityLogItem,
  AnswerEvaluation,
  CommitteeVerdict,
  GitHubVerification,
  HiringCommitteeSession,
  LearningRoadmap,
  PrepPackage,
  ProgressState,
  ProjectRecommendation,
  ReviewerVote,
  ResumeProject,
  RoadmapPatch,
  RoadmapPhase,
  RoadmapTask,
  SkillAssessmentResult,
  SkillGapReport,
  StudentProfile,
} from "@/types/career";
import { useToast } from "@/context/ToastContext";
import { fallbackTaskResources } from "@/lib/fallbackData";

const STORAGE_KEY = "career_companion_v1";
const ARCHIVED_PROFILES_KEY = "career_companion_profiles_v1";

const emptyProfile = (): StudentProfile => ({
  name: "",
  education: "",
  currentSkills: [],
  interests: [],
  careerGoal: "",
  experienceLevel: "Beginner",
  weeklyHours: 10,
  targetTimelineWeeks: 12,
  selectedTargetRole: null,
});

interface PersistedCareerState {
  profile: StudentProfile;
  careerRecommendations: CareerPathRecommendation[];
  selectedTargetRole: string | null;
  assessmentResult: SkillAssessmentResult | null;
  assessmentQuestions: AssessmentQuestion[];
  skillGapReport: SkillGapReport | null;
  learningRoadmap: LearningRoadmap | null;
  projectRecommendations: ProjectRecommendation[];
  prepPackage: PrepPackage | null;
  answerEvaluations: Record<string, AnswerEvaluation>;
  prepAnswers: Record<string, string>;
  committeeSession: HiringCommitteeSession | null;
  resumeProjects: ResumeProject[];
  githubVerification: GitHubVerification | null;
  progress: ProgressState;
}

interface CareerContextValue extends PersistedCareerState {
  hydrated: boolean;
  updateProfile: (profile: StudentProfile) => void;
  setCareerRecommendations: (recommendations: CareerPathRecommendation[]) => void;
  setSelectedTargetRole: (role: string | null) => void;
  setAssessmentResult: (result: SkillAssessmentResult | null) => void;
  setAssessmentQuestions: (questions: AssessmentQuestion[]) => void;
  setSkillGapReport: (report: SkillGapReport | null) => void;
  setLearningRoadmap: (roadmap: LearningRoadmap | null) => void;
  toggleRoadmapTask: (phaseId: string, taskId: string) => void;
  markSkillAcquired: (skill: string) => void;
  setProjectRecommendations: (projects: ProjectRecommendation[]) => void;
  updateProjectStatus: (projectId: string, status: ProjectRecommendation["status"]) => void;
  setPrepPackage: (prepPackage: PrepPackage | null) => void;
  togglePrepChecklistItem: (itemId: string) => void;
  setAnswerEvaluation: (questionId: string, evaluation: AnswerEvaluation) => void;
  setPrepAnswer: (questionId: string, answer: string) => void;
  setCommitteeSession: (session: HiringCommitteeSession | null) => void;
  setResumeProjects: (projects: ResumeProject[]) => void;
  setGithubVerification: (verification: GitHubVerification | null) => void;
  applyRoadmapPatches: (patches: RoadmapPatch[]) => void;
  recordVetoChallengeResult: (vetoId: string, passed: boolean, verifiedProof: string, updatedVotes: ReviewerVote[], newVerdict: CommitteeVerdict) => void;
  setProgress: (progress: ProgressState) => void;
  loadDemoProfile: () => void;
  resetAll: () => void;
  resetForNewProfile: () => void;
  tryRestoreProfileByName: (name: string) => boolean;
  resetVersion: number;
}

const initialState = (): PersistedCareerState => ({
  profile: emptyProfile(),
  careerRecommendations: [],
  selectedTargetRole: null,
  assessmentResult: null,
  assessmentQuestions: [],
  skillGapReport: null,
  learningRoadmap: null,
  projectRecommendations: [],
  prepPackage: null,
  answerEvaluations: {},
  prepAnswers: {},
  committeeSession: null,
  resumeProjects: [],
  githubVerification: null,
  progress: { activityLog: [] },
});

function profileArchiveKey(name: string) {
  return name.trim().toLowerCase().replace(/\s+/g, "");
}

function normalizePersistedState(parsed: Partial<PersistedCareerState>): PersistedCareerState {
  const defaults = initialState();
  const storedActivityLog = (parsed.progress as ProgressState | undefined)?.activityLog;
  return {
    ...defaults,
    ...parsed,
    profile: { ...emptyProfile(), ...parsed.profile },
    progress: { activityLog: Array.isArray(storedActivityLog) ? storedActivityLog : [] },
  };
}

function createActivity(label: string, category: ActivityLogItem["category"]): ActivityLogItem {
  const timestamp = new Date().toISOString();
  return { id: `activity-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, timestamp, label, category };
}

function appendActivity(progress: ProgressState, ...items: ActivityLogItem[]): ProgressState {
  return { ...progress, activityLog: [...progress.activityLog, ...items].slice(-100) };
}

const CareerContext = createContext<CareerContextValue | null>(null);

export function CareerProvider({ children }: { children: ReactNode }) {
  const { showToast } = useToast();
  const [state, setState] = useState<PersistedCareerState>(initialState);
  const [hydrated, setHydrated] = useState(false);
  const [resetVersion, setResetVersion] = useState(0);
  const skipPersistForStateRef = useRef<PersistedCareerState | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as Partial<PersistedCareerState>;
          setState(normalizePersistedState(parsed));
        }
      } catch {
        // Keep the in-memory workspace usable when browser storage is unavailable or stale.
      } finally {
        setHydrated(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (state === skipPersistForStateRef.current) return;
    skipPersistForStateRef.current = null;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // The current session still works when browser storage is disabled or full.
    }
  }, [hydrated, state]);

  const updateProfile = useCallback((profile: StudentProfile) => {
    setState((current) => {
      const baselineChanged = current.profile.education !== profile.education ||
        current.profile.experienceLevel !== profile.experienceLevel || current.profile.careerGoal !== profile.careerGoal ||
        JSON.stringify(current.profile.currentSkills) !== JSON.stringify(profile.currentSkills) ||
        JSON.stringify(current.profile.interests) !== JSON.stringify(profile.interests);
      return {
        ...current,
        profile: { ...profile, selectedTargetRole: current.selectedTargetRole },
        assessmentResult: baselineChanged ? null : current.assessmentResult,
        assessmentQuestions: baselineChanged ? [] : current.assessmentQuestions,
        skillGapReport: baselineChanged ? null : current.skillGapReport,
        projectRecommendations: baselineChanged ? [] : current.projectRecommendations,
        prepPackage: baselineChanged ? null : current.prepPackage,
        answerEvaluations: baselineChanged ? {} : current.answerEvaluations,
        prepAnswers: baselineChanged ? {} : current.prepAnswers,
        committeeSession: baselineChanged ? null : current.committeeSession,
      };
    });
  }, []);
  const setCareerRecommendations = useCallback((careerRecommendations: CareerPathRecommendation[]) => {
    setState((current) => ({ ...current, careerRecommendations }));
  }, []);
  const setSelectedTargetRole = useCallback((selectedTargetRole: string | null) => {
    setState((current) => ({
      ...current,
      selectedTargetRole,
      profile: { ...current.profile, selectedTargetRole },
      assessmentResult: current.selectedTargetRole === selectedTargetRole ? current.assessmentResult : null,
      assessmentQuestions: current.selectedTargetRole === selectedTargetRole ? current.assessmentQuestions : [],
      skillGapReport: current.selectedTargetRole === selectedTargetRole ? current.skillGapReport : null,
      learningRoadmap: current.selectedTargetRole === selectedTargetRole ? current.learningRoadmap : null,
      projectRecommendations: current.selectedTargetRole === selectedTargetRole ? current.projectRecommendations : [],
      prepPackage: current.selectedTargetRole === selectedTargetRole ? current.prepPackage : null,
      answerEvaluations: current.selectedTargetRole === selectedTargetRole ? current.answerEvaluations : {},
      prepAnswers: current.selectedTargetRole === selectedTargetRole ? current.prepAnswers : {},
      committeeSession: current.selectedTargetRole === selectedTargetRole ? current.committeeSession : null,
    }));
    if (selectedTargetRole && selectedTargetRole !== state.selectedTargetRole) showToast(`Target role locked: ${selectedTargetRole}`);
  }, [showToast, state.selectedTargetRole]);

  const setLearningRoadmap = useCallback((learningRoadmap: LearningRoadmap | null) => {
    setState((current) => ({
      ...current,
      learningRoadmap,
      progress: learningRoadmap
        ? appendActivity(current.progress, createActivity(`Generated a learning roadmap for ${learningRoadmap.targetRole}`, "Roadmap"))
        : current.progress,
    }));
  }, []);

  const toggleRoadmapTask = useCallback((phaseId: string, taskId: string) => {
    setState((current) => {
      if (!current.learningRoadmap) return current;
      const phase = current.learningRoadmap.phases.find((item) => item.id === phaseId);
      const task = phase?.tasks.find((item) => item.id === taskId);
      if (!phase || !task) return current;
      const wasComplete = phase.tasks.every((item) => item.completed);
      const completed = !task.completed;
      const completedAt = new Date().toISOString();
      const phases: RoadmapPhase[] = current.learningRoadmap.phases.map((item) => item.id !== phaseId ? item : {
        ...item,
        tasks: item.tasks.map((roadmapTask: RoadmapTask) => {
          if (roadmapTask.id !== taskId) return roadmapTask;
          const { completedAt: previousCompletedAt, ...withoutCompletionDate } = roadmapTask;
          void previousCompletedAt;
          return completed ? { ...withoutCompletionDate, completed: true, completedAt } : { ...withoutCompletionDate, completed: false };
        }),
      });
      const updatedPhase = phases.find((item) => item.id === phaseId);
      const reachedMilestone = !wasComplete && Boolean(updatedPhase?.tasks.length) && updatedPhase?.tasks.every((item) => item.completed);
      const taskLabel = completed ? `Completed: ${task.title}` : `Reopened: ${task.title}`;
      const logItems = [createActivity(taskLabel, "Roadmap")];
      if (reachedMilestone) logItems.push(createActivity(`Reached milestone: ${phase.milestone}`, "Milestone"));
      return {
        ...current,
        learningRoadmap: { ...current.learningRoadmap, phases },
        progress: appendActivity(current.progress, ...logItems),
      };
    });
  }, []);

  const markSkillAcquired = useCallback((skill: string) => {
    const cleanSkill = skill.trim();
    if (!cleanSkill) return;
    setState((current) => {
      if (current.profile.currentSkills.some((item) => item.toLowerCase() === cleanSkill.toLowerCase())) return current;
      return {
        ...current,
        profile: { ...current.profile, currentSkills: [...current.profile.currentSkills, cleanSkill] },
        skillGapReport: null,
        progress: appendActivity(current.progress, createActivity(`Added ${cleanSkill} to your skills`, "Skill")),
      };
    });
  }, []);

  const updateProjectStatus = useCallback((projectId: string, status: ProjectRecommendation["status"]) => {
    setState((current) => {
      const project = current.projectRecommendations.find((item) => item.id === projectId);
      if (!project || project.status === status) return current;
      const logItem = status === "In Progress"
        ? createActivity(`Started project: ${project.title}`, "Milestone")
        : status === "Completed"
          ? createActivity(`Completed project: ${project.title}`, "Milestone")
          : null;
      return {
        ...current,
        projectRecommendations: current.projectRecommendations.map((item) => item.id === projectId ? { ...item, status } : item),
        progress: logItem ? appendActivity(current.progress, logItem) : current.progress,
      };
    });
  }, []);

  const setPrepPackage = useCallback((prepPackage: PrepPackage | null) => {
    setState((current) => {
      if (!prepPackage) return { ...current, prepPackage: null, answerEvaluations: {}, prepAnswers: {} };
      const previousChecks = current.prepPackage?.targetRole.toLowerCase() === prepPackage.targetRole.toLowerCase()
        ? new Map(current.prepPackage.readinessChecklist.map((item) => [item.label, item.checked]))
        : new Map<string, boolean>();
      return {
        ...current,
        prepPackage: {
          ...prepPackage,
          readinessChecklist: prepPackage.readinessChecklist.map((item) => ({ ...item, checked: previousChecks.get(item.label) ?? item.checked })),
        },
        answerEvaluations: {},
        prepAnswers: {},
      };
    });
  }, []);

  const togglePrepChecklistItem = useCallback((itemId: string) => {
    setState((current) => !current.prepPackage ? current : ({
      ...current,
      prepPackage: {
        ...current.prepPackage,
        readinessChecklist: current.prepPackage.readinessChecklist.map((item) => item.id === itemId ? { ...item, checked: !item.checked } : item),
      },
    }));
  }, []);

  const setAnswerEvaluation = useCallback((questionId: string, evaluation: AnswerEvaluation) => {
    setState((current) => ({ ...current, answerEvaluations: { ...current.answerEvaluations, [questionId]: evaluation } }));
  }, []);

  const setPrepAnswer = useCallback((questionId: string, answer: string) => {
    setState((current) => ({ ...current, prepAnswers: { ...current.prepAnswers, [questionId]: answer } }));
  }, []);

  const setCommitteeSession = useCallback((committeeSession: HiringCommitteeSession | null) => {
    setState((current) => ({ ...current, committeeSession }));
  }, []);

  const setResumeProjects = useCallback((resumeProjects: ResumeProject[]) => {
    setState((current) => ({ ...current, resumeProjects }));
  }, []);

  const setGithubVerification = useCallback((githubVerification: GitHubVerification | null) => {
    setState((current) => ({ ...current, githubVerification }));
  }, []);

  const applyRoadmapPatches = useCallback((patches: RoadmapPatch[]) => {
    if (!patches.length) return;
    setState((current) => {
      const targetRole = current.committeeSession?.targetRole || current.selectedTargetRole || "Your target role";
      const baseRoadmap: LearningRoadmap = current.learningRoadmap ?? {
        targetRole,
        weeklyHours: current.profile.weeklyHours,
        targetTimelineWeeks: current.profile.targetTimelineWeeks,
        generatedAt: new Date().toISOString(),
        overview: "A focused sprint built from your hiring committee's challengeable risks.",
        phases: [{
          id: `veto-sprint-${Date.now()}`,
          timelineLabel: "Veto-Killer Sprint",
          learningFocus: "Prove the skills that changed the hiring decision",
          milestone: "Demonstrate verified, independent problem-solving on the active veto skills.",
          skillsTargeted: [...new Set(patches.map((patch) => patch.newTaskTitle.split(/[:—-]/)[0].trim()).filter(Boolean))],
          tasks: [],
        }],
      };
      const phases: RoadmapPhase[] = baseRoadmap.phases.map((phase) => ({ ...phase, tasks: [...phase.tasks] }));
      for (const patch of [...patches].reverse()) {
        if (!phases.length) continue;
        const phaseIndex = Math.max(0, Math.min(patch.phaseIndex, phases.length - 1));
        const phase = phases[phaseIndex];
        const replaceIndex = patch.replaceTaskTitle
          ? phase.tasks.findIndex((task) => task.title.trim().toLowerCase() === patch.replaceTaskTitle?.trim().toLowerCase())
          : -1;
        const taskTitle = replaceIndex >= 0 ? patch.newTaskTitle : `[Veto-Killer] ${patch.newTaskTitle}`;
        const newTask: RoadmapTask = {
          id: replaceIndex >= 0 ? phase.tasks[replaceIndex].id : `veto-task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          title: taskTitle,
          type: patch.taskType,
          estimatedHours: patch.estimatedHours,
          resources: fallbackTaskResources(targetRole, patch.newTaskTitle),
          suggestedResource: patch.suggestedResource,
          completed: false,
        };
        const tasks = [...phase.tasks];
        if (replaceIndex >= 0) tasks.splice(replaceIndex, 1, newTask);
        else tasks.unshift(newTask);
        phases[phaseIndex] = { ...phase, tasks };
      }
      return {
        ...current,
        learningRoadmap: { ...baseRoadmap, phases },
        committeeSession: current.committeeSession ? { ...current.committeeSession, roadmapPatched: true } : null,
        progress: appendActivity(current.progress, createActivity("Applied hiring committee veto-killer tasks to the roadmap", "Milestone")),
      };
    });
  }, []);

  const recordVetoChallengeResult = useCallback((vetoId: string, passed: boolean, verifiedProof: string, updatedVotes: ReviewerVote[], newVerdict: CommitteeVerdict) => {
    setState((current) => {
      if (!current.committeeSession) return current;
      const veto = current.committeeSession.vetoes.find((item) => item.id === vetoId);
      if (!veto) return current;
      const vetoes = current.committeeSession.vetoes.map((item) => item.id !== vetoId ? item : passed
        ? { ...item, status: "Overturned" as const, verifiedProof }
        : item);
      const actionLabel = passed ? `Overturned hiring committee veto: ${veto.title}` : `Attempted hiring committee challenge: ${veto.title}`;
      return {
        ...current,
        committeeSession: { ...current.committeeSession, vetoes, votes: updatedVotes, finalVerdict: newVerdict },
        progress: appendActivity(current.progress, createActivity(actionLabel, "Milestone")),
      };
    });
  }, []);

  const loadDemoProfile = useCallback(() => {
    const profile: StudentProfile = {
      name: "Aarav Sharma",
      education: "B.Tech Computer Science, 2nd Year",
      currentSkills: ["Python", "Basic Mathematics"],
      interests: ["Artificial Intelligence", "Problem Solving"],
      careerGoal: "Not sure",
      experienceLevel: "Beginner",
      weeklyHours: 10,
      targetTimelineWeeks: 12,
      selectedTargetRole: null,
    };
    setState({ ...initialState(), profile });
  }, []);

  const resetAll = useCallback(() => setState(initialState()), []);

  const resetForNewProfile = useCallback(() => {
    let workspaceToArchive = state;
    if (!hydrated) {
      try {
        const current = window.localStorage.getItem(STORAGE_KEY);
        if (current) workspaceToArchive = normalizePersistedState(JSON.parse(current) as Partial<PersistedCareerState>);
      } catch {
        // Continue with the in-memory state if saved data cannot be read.
      }
    }

    const archiveKey = profileArchiveKey(workspaceToArchive.profile.name);
    if (archiveKey) {
      try {
        const storedProfiles = window.localStorage.getItem(ARCHIVED_PROFILES_KEY);
        let profiles: Record<string, PersistedCareerState> = {};
        if (storedProfiles) {
          try {
            const parsed = JSON.parse(storedProfiles) as unknown;
            if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
              profiles = parsed as Record<string, PersistedCareerState>;
            }
          } catch {
            // Replace invalid archive data with a valid archive.
          }
        }
        profiles[archiveKey] = workspaceToArchive;
        window.localStorage.setItem(ARCHIVED_PROFILES_KEY, JSON.stringify(profiles));
      } catch {
        // Clear active data even if this browser cannot archive the old workspace.
      }
    }
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // The in-memory workspace still resets if browser storage is unavailable.
    }

    const clearedState = initialState();
    skipPersistForStateRef.current = clearedState;
    setState(clearedState);
    setHydrated(true);
    setResetVersion((version) => version + 1);
  }, [hydrated, state]);

  const tryRestoreProfileByName = useCallback((name: string) => {
    const archiveKey = profileArchiveKey(name);
    if (!archiveKey) return false;
    try {
      const storedProfiles = window.localStorage.getItem(ARCHIVED_PROFILES_KEY);
      if (!storedProfiles) return false;
      const profiles = JSON.parse(storedProfiles) as Record<string, Partial<PersistedCareerState>>;
      const archived = profiles[archiveKey];
      if (!archived?.profile?.name) return false;
      const restoredState = normalizePersistedState(archived);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(restoredState));
      setState(restoredState);
      return true;
    } catch {
      return false;
    }
  }, []);

  const value = useMemo<CareerContextValue>(() => ({
    ...state,
    hydrated,
    updateProfile,
    setCareerRecommendations,
    setSelectedTargetRole,
    setAssessmentResult: (assessmentResult) => setState((current) => ({
      ...current,
      assessmentResult,
      skillGapReport: null,
      assessmentQuestions: assessmentResult ? current.assessmentQuestions : [],
      progress: assessmentResult ? appendActivity(current.progress, createActivity(`Completed skill assessment for ${assessmentResult.targetRole}`, "Assessment")) : current.progress,
    })),
    setAssessmentQuestions: (assessmentQuestions) => setState((current) => ({ ...current, assessmentQuestions })),
    setSkillGapReport: (skillGapReport) => setState((current) => ({ ...current, skillGapReport })),
    setLearningRoadmap,
    toggleRoadmapTask,
    markSkillAcquired,
    setProjectRecommendations: (projectRecommendations) => setState((current) => {
      const statuses = new Map(current.projectRecommendations.map((project) => [project.title.toLowerCase(), project.status]));
      return { ...current, projectRecommendations: projectRecommendations.map((project) => ({ ...project, status: statuses.get(project.title.toLowerCase()) ?? "Not Started" })) };
    }),
    updateProjectStatus,
    setPrepPackage,
    togglePrepChecklistItem,
    setAnswerEvaluation,
    setPrepAnswer,
    setCommitteeSession,
    setResumeProjects,
    setGithubVerification,
    applyRoadmapPatches,
    recordVetoChallengeResult,
    setProgress: (progress) => setState((current) => ({ ...current, progress })),
    loadDemoProfile,
    resetAll,
    resetForNewProfile,
    tryRestoreProfileByName,
    resetVersion,
  }), [state, hydrated, updateProfile, setCareerRecommendations, setSelectedTargetRole, setLearningRoadmap, toggleRoadmapTask, markSkillAcquired, updateProjectStatus, setPrepPackage, togglePrepChecklistItem, setAnswerEvaluation, setPrepAnswer, setCommitteeSession, setResumeProjects, setGithubVerification, applyRoadmapPatches, recordVetoChallengeResult, loadDemoProfile, resetAll, resetForNewProfile, tryRestoreProfileByName, resetVersion]);

  return <CareerContext.Provider value={value}>{children}</CareerContext.Provider>;
}

export function useCareerContext() {
  const context = useContext(CareerContext);
  if (!context) throw new Error("useCareerContext must be used inside CareerProvider");
  return context;
}

export { STORAGE_KEY };
