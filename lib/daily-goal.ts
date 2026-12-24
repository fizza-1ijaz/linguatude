import { collection, getDocs, query, where } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { getAggregates } from "@/lib/aggregates";
import { typeFromItemId } from "@/lib/attempt-history";
import { getDailyGoalMinutes, getStudyPlan } from "@/lib/plan";
import { learnerExamIds } from "@/lib/exam-ids";
import { getUserProfile } from "@/lib/user-profile";

export type DailyGoalProgress = {
  dateKey: string;
  reached: boolean;
  streakDays: number | null;
  scoredToday: number;
  completedMinutes: number;
  goalMinutes: number | null;
};

function dateKeyInZone(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function asDate(value: unknown): Date | null {
  if (value && typeof value === "object" && "toDate" in value) {
    const toDate = (value as { toDate?: () => Date }).toDate;
    if (typeof toDate === "function") return toDate.call(value);
  }
  return null;
}

function attemptType(data: Record<string, unknown>): string | null {
  if (typeof data.type === "string" && data.type) return data.type;
  if (typeof data.itemType === "string" && data.itemType) return data.itemType;
  if (typeof data.itemId === "string") return typeFromItemId(data.itemId);
  return null;
}

async function learnerZone(uid: string): Promise<string> {
  try {
    const profile = await getUserProfile(uid);
    const settings = profile?.settings;
    if (settings && typeof settings.timezone === "string" && settings.timezone.trim()) {
      return settings.timezone;
    }
  } catch {
    /* use the browser zone */
  }
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

/** Today's goal is complete only when every queued lesson has a scored attempt today. */
export async function loadDailyGoalProgress(
  examId: string,
  uid = auth.currentUser?.uid,
): Promise<DailyGoalProgress | null> {
  if (!uid) return null;
  const zone = await learnerZone(uid);
  const dateKey = dateKeyInZone(new Date(), zone);
  const examIds = new Set(learnerExamIds(examId));
  const [plan, aggregates, attempts, goalMinutes] = await Promise.all([
    getStudyPlan(examId, uid),
    getAggregates(examId, uid),
    getDocs(query(collection(db, "attempts"), where("uid", "==", uid))),
    getDailyGoalMinutes(examId, uid),
  ]);

  const queue = (plan?.todayQueue ?? [])
    .filter((task): task is Record<string, unknown> => typeof task === "object" && task !== null)
    .map((task) => ({
      type: String(task.type ?? ""),
      minutes: typeof task.minutes === "number" ? task.minutes : 0,
    }))
    .filter((task) => task.type);

  const doneTypes = new Set<string>();
  let scoredToday = 0;
  for (const row of attempts.docs) {
    const data = row.data() as Record<string, unknown>;
    if (typeof data.examId !== "string" || !examIds.has(data.examId) || data.status !== "scored") continue;
    if (data.mode === "diagnostic") continue;
    const when = asDate(data.scoredAt) ?? asDate(data.createdAt);
    if (!when || dateKeyInZone(when, zone) !== dateKey) continue;
    scoredToday += 1;
    const type = attemptType(data);
    if (type) doneTypes.add(type);
  }

  const queueIsToday = !plan?.queueDate || plan.queueDate === dateKey;
  const completedMinutes = queue
    .filter((task) => doneTypes.has(task.type))
    .reduce((sum, task) => sum + task.minutes, 0);
  const reached =
    queueIsToday &&
    !plan?.restDay &&
    queue.length > 0 &&
    queue.every((task) => doneTypes.has(task.type));

  const streak = aggregates?.streak?.current;
  return {
    dateKey,
    reached,
    streakDays: typeof streak === "number" && streak > 0 ? streak : null,
    scoredToday,
    completedMinutes,
    goalMinutes,
  };
}

export function streakMilestone(days: number | null): number | null {
  if (days == null) return null;
  return [7, 15, 30, 50, 100].includes(days) ? days : null;
}
