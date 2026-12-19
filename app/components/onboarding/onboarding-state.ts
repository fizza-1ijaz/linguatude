export type ExamChoice = "academic" | "pte" | "ukvi" | null;
export type UkviLevel = "a1" | "a2" | "b1" | null;

export type FocusChoice =
  | "auto"
  | "speaking"
  | "writing"
  | "reading"
  | "listening"
  | null;

/** IELTS band 0–9 in 0.5 steps */
export type BandScore = number | null;

export type SkillBands = {
  reading: BandScore;
  writing: BandScore;
  listening: BandScore;
  speaking: BandScore;
};

export type StudyDayId = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

export type OnboardingState = {
  exam: ExamChoice;
  ukviLevel: UkviLevel;
  /** Why the learner is taking the exam (required, step 2) */
  purposeDone: boolean;
  /** Daily study commitment in minutes (step 2) */
  dailyMinutes: number | null;
  /** True when the learner has never taken the exam before */
  isFirstIelts: boolean;
  previousScores: SkillBands;
  /** Optional overall previous result for PTE (10–90) */
  previousPteOverall: number | null;
  /** Optional overall previous IELTS band (0–9) */
  previousIeltsOverall: BandScore;
  /** Whether step 3 (prior experience) was completed */
  experienceDone: boolean;
  /** Per-skill target bands (step 4) */
  targetScores: SkillBands;
  sameTargetAll: boolean;
  notSureTarget: boolean;
  /** ISO date string yyyy-mm-dd, or null */
  testDate: string | null;
  noTestDate: boolean;
  /** Whether step 4 (goals + date) was completed */
  goalsDone: boolean;
  /** Selected study weekdays (step 5) */
  studyDays: StudyDayId[];
  studyDaysDone: boolean;
  /** Learning focus preference (step 6) */
  focus: FocusChoice;
  focusDone: boolean;
  completed: boolean;
};

export const ONBOARDING_STORAGE_KEY = "linguatude_onboarding_v1";

export const emptySkillBands: SkillBands = {
  reading: null,
  writing: null,
  listening: null,
  speaking: null,
};

/** Default overall when user skips selecting targets */
export const DEFAULT_TARGET_BAND = 7.0;
/** Default PTE overall when user skips selecting targets */
export const DEFAULT_TARGET_PTE_SCORE = 65;

export const defaultOnboardingState: OnboardingState = {
  exam: null,
  ukviLevel: null,
  purposeDone: false,
  dailyMinutes: null,
  isFirstIelts: true,
  previousScores: emptySkillBands,
  previousPteOverall: null,
  previousIeltsOverall: null,
  experienceDone: false,
  targetScores: emptySkillBands,
  sameTargetAll: false,
  notSureTarget: false,
  testDate: null,
  noTestDate: false,
  goalsDone: false,
  studyDays: ["mon", "tue", "wed", "thu"],
  studyDaysDone: false,
  focus: "auto",
  focusDone: false,
  completed: false,
};

export function readOnboardingState(): OnboardingState {
  if (typeof window === "undefined") return defaultOnboardingState;
  try {
    const raw = window.localStorage.getItem(ONBOARDING_STORAGE_KEY);
    if (!raw) return defaultOnboardingState;
    const parsed = JSON.parse(raw) as Partial<OnboardingState>;
    return {
      ...defaultOnboardingState,
      ...parsed,
      previousScores: {
        ...emptySkillBands,
        ...(parsed.previousScores ?? {}),
      },
      targetScores: {
        ...emptySkillBands,
        ...(parsed.targetScores ?? {}),
      },
      studyDays: Array.isArray(parsed.studyDays)
        ? (parsed.studyDays as StudyDayId[])
        : defaultOnboardingState.studyDays,
    };
  } catch {
    return defaultOnboardingState;
  }
}

export function writeOnboardingState(partial: Partial<OnboardingState>) {
  if (typeof window === "undefined") return;
  const next = { ...readOnboardingState(), ...partial };
  window.localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(next));
  return next;
}

/**
 * Progress bar / step labels (9 total).
 * Listening + Reading + Writing + Speaking diagnostic screens count as ONE step (9).
 *
 * 1 Exam · 2 Purpose · 3 Study time · 4 Prior scores · 5 Goals · 6 Study days ·
 * 7 Focus · 8 Diagnostic intro · 9 Diagnostic test
 */
export const ONBOARDING_TOTAL_STEPS = 9;

/** Progress index for the multi-skill diagnostic test screens. */
export const ONBOARDING_DIAGNOSTIC_TEST_STEP = 9;

export const ONBOARDING_ROUTES = {
  exam: "/onboarding",
  purpose: "/onboarding/purpose",
  /** Daily study routine */
  level: "/onboarding/level",
  routine: "/onboarding/level",
  goal: "/onboarding/goal",
  schedule: "/onboarding/schedule",
  /** Step 5 — choose study days */
  days: "/onboarding/days",
  /** Step 6 — learning focus */
  focus: "/onboarding/focus",
  /** Step 7 — diagnostic intro */
  diagnostic: "/onboarding/diagnostic",
  /** Step 8 — diagnostic test (all skills) */
  diagnosticTest: "/onboarding/diagnostic/test",
  diagnosticReading: "/onboarding/diagnostic/test/reading",
  diagnosticWriting: "/onboarding/diagnostic/test/writing",
  diagnosticSpeaking: "/onboarding/diagnostic/test/speaking",
  diagnosticAnalysing: "/onboarding/diagnostic/analysing",
  diagnosticResults: "/onboarding/diagnostic/results",
  diagnosticPlan: "/onboarding/diagnostic/plan",
} as const;

/** Demo estimated IELTS bands shown after the quick diagnostic (Figma). */
export const DIAGNOSTIC_ESTIMATED_BANDS: SkillBands = {
  reading: 6.0,
  writing: 5.5,
  listening: 6.5,
  speaking: 6.0,
};

/** Demo estimated PTE scores (out of 90) after the quick diagnostic (Figma). */
export const DIAGNOSTIC_ESTIMATED_PTE_SCORES: SkillBands & {
  overall: number;
} = {
  overall: 64,
  reading: 68,
  writing: 62,
  listening: 60,
  speaking: 58,
};

export const ESTIMATE_DISCLAIMER =
  "Estimated by Linguatude from your practice performance. Not an official test result.";

/** IELTS overall = mean of 4 skills, rounded to nearest 0.5 */
export function calculateIeltsOverall(scores: SkillBands): number | null {
  const values = [
    scores.reading,
    scores.writing,
    scores.listening,
    scores.speaking,
  ];
  if (values.some((v) => v == null)) return null;
  const avg =
    (values as number[]).reduce((sum, n) => sum + n, 0) / values.length;
  return Math.round(avg * 2) / 2;
}

/** PTE overall = mean of 4 skills, rounded to nearest whole score */
export function calculatePteOverall(scores: SkillBands): number | null {
  const values = [
    scores.reading,
    scores.writing,
    scores.listening,
    scores.speaking,
  ];
  if (values.some((v) => v == null)) return null;
  const avg =
    (values as number[]).reduce((sum, n) => sum + n, 0) / values.length;
  return Math.round(avg);
}

export function withDefaultTargets(
  scores: SkillBands,
  exam: ExamChoice = "academic",
): SkillBands {
  const overall =
    exam === "pte"
      ? calculatePteOverall(scores)
      : calculateIeltsOverall(scores);
  if (overall != null) return scores;
  const fallback =
    exam === "pte" ? DEFAULT_TARGET_PTE_SCORE : DEFAULT_TARGET_BAND;
  return {
    reading: fallback,
    writing: fallback,
    listening: fallback,
    speaking: fallback,
  };
}

export const IELTS_BAND_OPTIONS: number[] = Array.from(
  { length: 19 },
  (_, i) => i * 0.5,
);

/** PTE Academic overall score options (10–90) */
export const PTE_SCORE_OPTIONS: number[] = Array.from(
  { length: 81 },
  (_, i) => i + 10,
);

/** @deprecated Use SkillBands — kept for older localStorage reads */
export type PreviousScores = SkillBands;
export const emptyPreviousScores = emptySkillBands;
