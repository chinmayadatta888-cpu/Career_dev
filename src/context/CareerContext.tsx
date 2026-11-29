"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type {
  CareerPathRecommendation,
  AssessmentQuestion,
  ActivityLogItem,
  LearningRoadmap,
  PrepResource,
  ProgressState,
  ProjectRecommendation,
  RoadmapPhase,
  RoadmapTask,
  SkillAssessmentResult,
  SkillGapReport,
  StudentProfile,
} from "@/types/career";

const STORAGE_KEY = "career_companion_v1";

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
  prepResources: PrepResource[];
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
  setPrepResources: (resources: PrepResource[]) => void;
  setProgress: (progress: ProgressState) => void;
  loadDemoProfile: () => void;
  resetAll: () => void;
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
  prepResources: [],
  progress: { activityLog: [] },
});

function createActivity(label: string, category: ActivityLogItem["category"]): ActivityLogItem {
  const timestamp = new Date().toISOString();
  return { id: `activity-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, timestamp, label, category };
}

function appendActivity(progress: ProgressState, ...items: ActivityLogItem[]): ProgressState {
  return { ...progress, activityLog: [...progress.activityLog, ...items].slice(-100) };
}

const CareerContext = createContext<CareerContextValue | null>(null);

export function CareerProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedCareerState>(initialState);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as Partial<PersistedCareerState>;
          const storedActivityLog = (parsed.progress as ProgressState | undefined)?.activityLog;
          setState({
            ...initialState(),
            ...parsed,
            profile: { ...emptyProfile(), ...parsed.profile },
            progress: { activityLog: Array.isArray(storedActivityLog) ? storedActivityLog : [] },
          });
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
    }));
  }, []);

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
    setProjectRecommendations: (projectRecommendations) => setState((current) => ({ ...current, projectRecommendations })),
    setPrepResources: (prepResources) => setState((current) => ({ ...current, prepResources })),
    setProgress: (progress) => setState((current) => ({ ...current, progress })),
    loadDemoProfile,
    resetAll,
  }), [state, hydrated, updateProfile, setCareerRecommendations, setSelectedTargetRole, setLearningRoadmap, toggleRoadmapTask, markSkillAcquired, loadDemoProfile, resetAll]);

  return <CareerContext.Provider value={value}>{children}</CareerContext.Provider>;
}

export function useCareerContext() {
  const context = useContext(CareerContext);
  if (!context) throw new Error("useCareerContext must be used inside CareerProvider");
  return context;
}

export { STORAGE_KEY };
