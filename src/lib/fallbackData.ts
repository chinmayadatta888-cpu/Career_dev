import type { AssessmentQuestion, StudentProfile } from "@/types/career";

function roleSkills(targetRole: string) {
  const role = targetRole.toLowerCase();
  if (/data|analyst|machine learning|ml|ai/.test(role)) return ["SQL and data modeling", "Python data workflows", "Statistical reasoning", "Model evaluation", "Data communication"];
  if (/design|ux|product/.test(role)) return ["User research", "Interaction design", "Accessibility", "Prototyping", "Product metrics"];
  if (/devops|cloud|sre|platform/.test(role)) return ["Linux and networking", "Cloud fundamentals", "CI/CD", "Observability", "Infrastructure as code"];
  if (/backend|api|server/.test(role)) return ["API design", "Data modeling", "Authentication and security", "Testing", "Performance and reliability"];
  if (/frontend|front-end|web|react/.test(role)) return ["Accessible interfaces", "State and data flow", "API integration", "Component testing", "Web performance"];
  return ["Problem decomposition", "Data structures", "Testing and debugging", "System design", "Technical communication"];
}

export function fallbackAssessmentQuestions(targetRole: string, profile: StudentProfile): AssessmentQuestion[] {
  const skills = roleSkills(targetRole);
  const difficulty = profile.experienceLevel === "Beginner" ? "Beginner" : profile.experienceLevel === "Advanced" ? "Advanced" : "Intermediate";
  const prompts = [
    { question: `When starting a small ${targetRole} task with an unclear requirement, what is the best first step?`, options: ["Clarify the expected behavior and constraints", "Choose a framework before understanding the need", "Implement every possible option", "Skip validation until launch"], correct: 0, explanation: "Clarifying behavior and constraints reduces rework and gives you a testable goal." },
    { question: `A ${targetRole} feature passes the happy-path check. What is the most useful next test?`, options: ["Repeat the same input many times", "Check boundary cases and expected failures", "Remove the test to reduce maintenance", "Assume production data will match the example"], correct: 1, explanation: "Boundary and failure cases reveal defects that a happy-path check misses." },
    { question: `Which approach best supports a maintainable ${targetRole} implementation?`, options: ["Keep all logic in one large function", "Hide assumptions in global state", "Separate responsibilities and name assumptions clearly", "Avoid documenting decisions"], correct: 2, explanation: "Clear boundaries and explicit assumptions make changes and reviews safer." },
    { question: `A user reports an intermittent ${targetRole} bug. What should you do first?`, options: ["Rewrite the whole feature immediately", "Collect a reproducible case and inspect relevant evidence", "Change several variables at once", "Close the report if it cannot be reproduced once"], correct: 1, explanation: "A reproducible case and focused evidence help isolate the root cause." },
    { question: `How should you compare two valid solutions for a ${targetRole} problem?`, options: ["Choose the one with the most dependencies", "Compare constraints, trade-offs, and measurable outcomes", "Choose whichever was written first", "Ignore future maintenance needs"], correct: 1, explanation: "A sound decision makes constraints and trade-offs explicit." },
  ];
  const questions: AssessmentQuestion[] = prompts.map((prompt, index) => ({
    id: `demo-assessment-${index + 1}`,
    skillTag: skills[index],
    difficulty,
    type: "mcq",
    question: prompt.question,
    options: prompt.options,
    correctOptionIndex: prompt.correct,
    explanation: prompt.explanation,
  }));
  questions.push({
    id: "demo-assessment-scenario",
    skillTag: skills[0],
    difficulty,
    type: "scenario",
    question: `A small ${targetRole} change works locally but fails for one group of users. Explain how you would investigate, reduce risk while fixing it, and verify the result.`,
    rubric: "Award credit for reproducing the issue, checking relevant logs or inputs, isolating a likely cause, testing a focused fix and a regression case, and communicating any remaining risk.",
    explanation: "A strong response shows a repeatable investigation, a focused fix, and evidence that the regression is covered.",
  });
  return questions;
}

export function fallbackScenarioEvaluation(answer: string, targetRole: string, skillTag: string) {
  const normalized = answer.trim();
  const lengthScore = Math.min(45, Math.floor(normalized.length / 12));
  const signals = [
    { pattern: /reproduc|repeat|steps/i, feedback: "Add a repeatable reproduction step." },
    { pattern: /log|inspect|measure|trace/i, feedback: "Name the evidence you would inspect." },
    { pattern: /test|verify|regression/i, feedback: "Include a regression test or verification check." },
    { pattern: /risk|rollback|communicat/i, feedback: "Explain how you would communicate or contain risk." },
    { pattern: /cause|isolate|hypoth/i, feedback: "State how you would isolate the underlying cause." },
  ];
  const signalScore = signals.filter((signal) => signal.pattern.test(normalized)).length * 10;
  const score = Math.min(95, normalized ? Math.max(25, lengthScore + signalScore) : 20);
  const strengths = normalized.length > 80 ? ["You outlined a practical starting point."] : ["You engaged with the role-specific scenario."];
  if (signals[0].pattern.test(normalized)) strengths.push("You considered how to reproduce the issue.");
  if (signals[2].pattern.test(normalized)) strengths.push("You included a way to verify the fix.");
  const weaknesses = signals.filter((signal) => !signal.pattern.test(normalized)).map((signal) => signal.feedback).slice(0, 3);
  return {
    score,
    feedback: normalized
      ? `Your ${skillTag} response gives a useful starting point for ${targetRole}. To make it stronger, connect the investigation to concrete evidence, a focused change, and a regression check.`
      : `No scenario answer was provided, so this score reflects the missing evidence rather than your overall ability. Try outlining how you would investigate and verify a ${targetRole} issue.`,
    strengths,
    weaknesses,
    summary: `This demo assessment is a structured starting estimate for ${targetRole}; use a live AI evaluation or a human review for a personalized judgment.`,
  };
}

export function fallbackSkillGapData(targetRole: string, profile: StudentProfile, assessment: { overallScore?: number; weaknesses?: string[] } | null) {
  const current = new Set(profile.currentSkills.map((skill) => skill.toLowerCase()));
  const gaps = roleSkills(targetRole).filter((skill) => !current.has(skill.toLowerCase())).slice(0, 5);
  const missing = (gaps.length ? gaps : ["Testing and debugging", "Role-specific system design", "Documented project evidence"]).map((skill, index) => ({
    skill,
    category: "Role competency",
    priority: index < 2 ? "Critical" : index < 4 ? "Important" : "Nice-to-have",
    currentLevel: 25 + index * 5,
    requiredLevel: 75,
    whyItMatters: `${skill} is commonly demonstrated in practical ${targetRole} work and helps reviewers assess readiness.`,
    estimatedHours: 8 + index * 3,
  }));
  return {
    targetRole,
    readinessScore: assessment?.overallScore ?? Math.max(25, Math.min(65, 42 + profile.currentSkills.length * 3)),
    existingSkills: profile.currentSkills.map((skill) => ({ skill, category: "Current skills", status: "Self-Reported" })),
    missingSkills: missing,
    identifiedGapSummary: `This demo report compares your listed skills with common ${targetRole} expectations. Treat the scores as planning estimates and validate them with work samples.`,
    recommendedNextStep: `Build a small, tested ${targetRole} deliverable that demonstrates ${missing[0]?.skill ?? "a core role skill"}.`,
  };
}

export function safeResourceSearchUrl(platform: string, title: string, taskTitle: string) {
  const query = encodeURIComponent(`${platform} ${title} ${taskTitle} official course`);
  return `https://www.google.com/search?q=${query}`;
}

export function fallbackTaskResources(targetRole: string, taskTitle: string) {
  const role = targetRole.toLowerCase();
  const freePlatforms = /data|analyst|machine learning|ml|ai/.test(role)
    ? [{ title: "Kaggle Learn: Practical Micro-courses", platform: "Kaggle Learn" }, { title: "Google Machine Learning Crash Course", platform: "Google Developers" }]
    : /front.?end|web|react|ui/.test(role)
      ? [{ title: "MDN Web Docs: Learn Web Development", platform: "MDN" }, { title: "The Odin Project: Foundations", platform: "The Odin Project" }]
      : /back.?end|api|full.?stack/.test(role)
        ? [{ title: "Full Stack Open", platform: "University of Helsinki" }, { title: "freeCodeCamp Curriculum", platform: "freeCodeCamp" }]
        : [{ title: "CS50: Introduction to Computer Science", platform: "Harvard CS50" }, { title: "freeCodeCamp Curriculum", platform: "freeCodeCamp" }];
  const paidPlatforms = /data|analyst|machine learning|ml|ai/.test(role)
    ? [{ title: "Machine Learning Specialization", platform: "Coursera / DeepLearning.AI" }, { title: "Python and Data Science Courses", platform: "DataCamp" }]
    : /front.?end|web|react|ui/.test(role)
      ? [{ title: "Frontend Development Courses", platform: "Frontend Masters" }, { title: "Role-focused Web Development Course", platform: "Udemy" }]
      : /system|cloud|devops|platform/.test(role)
        ? [{ title: "System Design Learning Paths", platform: "Educative" }, { title: "System Design Courses", platform: "ByteByteGo" }]
        : [{ title: `${targetRole} Learning Path`, platform: "Coursera" }, { title: `${targetRole} Practical Course`, platform: "Udemy" }];
  return {
    free: freePlatforms.map((resource) => ({
      ...resource,
      note: `Free learning material to support ${taskTitle.toLowerCase()}.`,
      searchUrl: safeResourceSearchUrl(resource.platform, resource.title, taskTitle),
    })),
    paid: paidPlatforms.map((resource) => ({
      ...resource,
      priceHint: "Paid option; check the platform for current pricing.",
      note: `Structured instruction and exercises for ${taskTitle.toLowerCase()}.`,
      searchUrl: safeResourceSearchUrl(resource.platform, resource.title, taskTitle),
    })),
  };
}

export function fallbackRoadmapData(targetRole: string, gaps: string[]) {
  const focus = gaps.length ? gaps : roleSkills(targetRole);
  const phaseNames = ["Strengthen foundations", "Practise core workflows", "Build portfolio evidence", "Review and prepare"];
  return {
    overview: `A practical, demo-safe plan to build ${targetRole} skills and reviewable evidence in four stages.`,
    phases: phaseNames.map((learningFocus, index) => ({
      id: `demo-phase-${index + 1}`,
      learningFocus,
      milestone: ["Explain the core concepts", "Complete focused exercises", "Publish a tested role-relevant project", "Present decisions and lessons clearly"][index],
      skillsTargeted: [focus[index % focus.length]],
      tasks: [
        { title: `Study ${focus[index % focus.length]} for ${targetRole}`, type: "Learn", estimatedHours: 2, resources: fallbackTaskResources(targetRole, `Study ${focus[index % focus.length]} for ${targetRole}`) },
        { title: `Practise ${focus[index % focus.length]} with a small exercise`, type: "Practice", estimatedHours: 2, resources: fallbackTaskResources(targetRole, `Practise ${focus[index % focus.length]} with a small exercise`) },
        { title: index === 2 ? `Build a tested ${targetRole} portfolio feature` : `Write a short note on ${focus[index % focus.length]} trade-offs`, type: index === 2 ? "Build" : "Review", estimatedHours: 2, resources: fallbackTaskResources(targetRole, index === 2 ? `Build a tested ${targetRole} portfolio feature` : `Write a short note on ${focus[index % focus.length]} trade-offs`) },
      ],
    })),
  };
}

export function fallbackProjectsData(targetRole: string, skills: string[]) {
  const focus = skills.length ? skills : roleSkills(targetRole);
  return [
    { title: `Evidence-backed ${targetRole} workflow`, difficulty: "Beginner", estimatedHours: 12, summary: `Build a small workflow that solves a concrete ${targetRole} user problem with visible validation.`, skill: focus[0] },
    { title: `Real-data ${targetRole} dashboard or service`, difficulty: "Intermediate", estimatedHours: 20, summary: `Create a role-relevant interface or service using a documented sample dataset and clear error handling.`, skill: focus[1 % focus.length] },
    { title: `Reliable ${targetRole} feature with tests`, difficulty: "Advanced", estimatedHours: 28, summary: `Implement a focused feature, compare a design trade-off, and cover important failure cases.`, skill: focus[2 % focus.length] },
    { title: `Improve and document an existing ${targetRole} project`, difficulty: "Intermediate", estimatedHours: 16, summary: `Choose an existing project and add one measurable, tested improvement with a concise design note.`, skill: focus[3 % focus.length] },
  ].map((project, index) => ({
    id: `demo-project-${index + 1}`,
    title: project.title,
    difficulty: project.difficulty,
    estimatedHours: project.estimatedHours,
    summary: project.summary,
    skillsApplied: [project.skill, "Testing and documentation"],
    gapsAddressed: [project.skill],
    architectureSteps: ["Define one user problem and a success check.", "Sketch the smallest end-to-end design and record a trade-off.", "Build a working vertical slice.", "Add tests for the main path and one failure case.", "Document setup and show the result."],
    deliverables: ["Working repository with tests", "README with setup and design notes"],
    resumeBullet: `Built a ${targetRole} project demonstrating ${project.skill}; add verified outcomes after completing it.`,
    status: "Not Started",
  }));
}

export function fallbackPrepData(targetRole: string) {
  const questions = [
    `How would you break down a new ${targetRole} problem before choosing an implementation?`,
    `Which core concepts would you reach for in a common ${targetRole} task, and why?`,
    `How would you test and debug a feature in a ${targetRole} codebase?`,
    "A requirement is unclear and a deadline is close. How would you reduce uncertainty?",
    "A teammate prefers a different design. How would you compare the options?",
    "Describe how you would learn a missing skill and show evidence of progress.",
  ];
  return {
    questions: questions.map((question, index) => ({ id: `demo-prep-${index + 1}`, question, difficulty: "Intermediate", whatInterviewersLookFor: `Clear reasoning, practical detail, and an example relevant to ${targetRole}.`, sampleStrongAnswer: "A strong answer explains the context, the choices considered, and how the result would be checked. Adapt this pattern to verified experience." })),
    studyTopics: roleSkills(targetRole).map((topic, index) => ({ topic, priority: index < 2 ? "High" : "Medium", focus: `Review the fundamentals and practise explaining how ${topic} applies to ${targetRole}.` })),
    resumeTips: ["Use only accomplishments and metrics you can verify.", "Put the most role-relevant projects and skills near the top.", "Link projects with clear setup instructions and readable documentation.", "Use concise bullets that explain your contribution and outcome."],
    readinessChecklist: ["Tailor the resume summary to the target role", "Link at least one working project", "Verify every skill and project claim", "Prepare a concise introduction", "Practice explaining one technical trade-off", "Review the job description"].map((label, index) => ({ id: `demo-check-${index + 1}`, label, checked: false })),
  };
}

export function fallbackCommitteeData(targetRole: string, profile: StudentProfile) {
  const proofSkill = profile.currentSkills[0] || roleSkills(targetRole)[0];
  const reviewers = ["Recruiter", "Staff Engineer", "Bar Raiser"];
  const speeches = [
    "The packet had not connected the listed skills to a clear outcome expected in this role. A concise project summary would have made the alignment easier to assess.",
    "The available evidence had not shown how the candidate tested or debugged the work. A focused demonstration would have reduced uncertainty.",
    `The packet had not independently demonstrated ${proofSkill}. The bar raiser had kept the evidence gap as a veto until a practical proof task was completed.`,
    "The profile had shown a starting skill base, but the packet had not made the timeline and recent outcomes easy to verify. A targeted resume pass would have helped.",
    "The committee had not seen a clear comparison of design alternatives or the constraints behind the chosen approach. A short decision note would have strengthened the case.",
    "The reviewers had recorded practical next steps so the candidate could return with work samples. The concerns were specific and could be addressed with focused evidence.",
  ];
  return {
    primaryKillReason: `The committee had not seen enough independently reviewable evidence of ${proofSkill} for ${targetRole}.`,
    votes: reviewers.map((reviewer) => ({ reviewer, vote: reviewer === "Recruiter" ? "Leaning No" : "Strong No Hire", hasVetoPower: reviewer === "Bar Raiser", oneLineReason: `The packet had not yet shown enough verified, role-specific evidence for ${targetRole}.` })),
    debate: speeches.map((message, index) => ({ turn: index + 1, speaker: reviewers[index % reviewers.length], stance: ["Role Fit Review", "Evidence Gap", "Veto Invoked", "Timeline Concern", "Trade-Off Risk", "Proof Plan"][index], message })),
    vetoes: [
      { id: "demo-veto-proof", raisedBy: "Bar Raiser", title: "Independent Skill Proof Missing", pastTenseReason: `The packet had not included a reviewable demonstration of ${proofSkill}, so the bar raiser could not verify the skill beyond the profile claim.`, severity: "Veto", skillToProve: proofSkill },
      { id: "demo-veto-tradeoffs", raisedBy: "Staff Engineer", title: "Design Trade-Offs Were Unclear", pastTenseReason: "The available project summaries had not explained a design alternative, constraints, and a verified result.", severity: "Major Risk", skillToProve: "Testing and system design" },
      { id: "demo-veto-alignment", raisedBy: "Recruiter", title: "Role Alignment Was Hard to Scan", pastTenseReason: `The packet had not clearly connected the candidate's experience with day-to-day ${targetRole} outcomes.`, severity: "Major Risk", skillToProve: roleSkills(targetRole)[0] },
    ],
    roadmapPatches: [
      { phaseIndex: 0, newTaskTitle: `Complete a focused ${proofSkill} exercise and explain the result`, taskType: "Practice", estimatedHours: 3, suggestedResource: `Official documentation and a small ${proofSkill} exercise` },
      { phaseIndex: 1, newTaskTitle: `Build and test a small ${targetRole} feature`, taskType: "Build", estimatedHours: 6, suggestedResource: "A reviewable project with tests and a README" },
      { phaseIndex: 2, newTaskTitle: "Write a short design note covering alternatives and trade-offs", taskType: "Review", estimatedHours: 2, suggestedResource: "A one-page architecture decision record" },
    ],
  };
}
