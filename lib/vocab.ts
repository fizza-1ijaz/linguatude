import {
  collection,
  doc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  Timestamp,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

export type VocabCard = {
  id: string;
  word: string;
  meaning: string;
  example?: string | null;
  ease: number;
  intervalDays: number;
  reps: number;
  lapses: number;
  dueAt: Date;
  lastReviewedAt?: Date | null;
};

const STARTER: Array<{ word: string; meaning: string; example?: string }> = [
  { word: "analyse", meaning: "To examine something carefully", example: "Analyse the chart before writing." },
  { word: "significant", meaning: "Important or large enough to notice", example: "There was a significant increase." },
  { word: "contrast", meaning: "A clear difference between two things", example: "In contrast, City B stayed cooler." },
  { word: "trend", meaning: "A general direction of change", example: "The overall trend is upward." },
  { word: "approximately", meaning: "Close to a particular number", example: "Approximately 30% agreed." },
];

function asDate(raw: unknown): Date | null {
  if (
    typeof raw === "object" &&
    raw !== null &&
    "toDate" in raw &&
    typeof (raw as { toDate: unknown }).toDate === "function"
  ) {
    return (raw as { toDate: () => Date }).toDate();
  }
  return null;
}

function parseCard(id: string, data: Record<string, unknown>): VocabCard {
  return {
    id,
    word: String(data.word ?? ""),
    meaning: String(data.meaning ?? ""),
    example: typeof data.example === "string" ? data.example : null,
    ease: typeof data.ease === "number" ? data.ease : 2.5,
    intervalDays: typeof data.intervalDays === "number" ? data.intervalDays : 0,
    reps: typeof data.reps === "number" ? data.reps : 0,
    lapses: typeof data.lapses === "number" ? data.lapses : 0,
    dueAt: asDate(data.dueAt) ?? new Date(),
    lastReviewedAt: asDate(data.lastReviewedAt),
  };
}

export async function listVocabCards(
  uid = auth.currentUser?.uid,
): Promise<VocabCard[]> {
  if (!uid) return [];
  const snap = await getDocs(collection(db, "users", uid, "vocab"));
  return snap.docs.map((d) => parseCard(d.id, d.data() as Record<string, unknown>));
}

export async function ensureStarterDeck(
  uid = auth.currentUser?.uid,
): Promise<void> {
  if (!uid) return;
  const existing = await listVocabCards(uid);
  if (existing.length) return;
  const batch = writeBatch(db);
  const now = Timestamp.now();
  for (const card of STARTER) {
    const ref = doc(collection(db, "users", uid, "vocab"));
    batch.set(ref, {
      ...card,
      ease: 2.5,
      intervalDays: 0,
      reps: 0,
      lapses: 0,
      dueAt: now,
      lastReviewedAt: null,
    });
  }
  await batch.commit();
}

export async function dueCards(
  uid = auth.currentUser?.uid,
): Promise<VocabCard[]> {
  const cards = await listVocabCards(uid);
  const now = Date.now();
  return cards.filter((c) => c.dueAt.getTime() <= now);
}

/** SM-2-ish update. quality: 1 = forgot, 4 = knew. */
export async function reviewVocabCard(
  cardId: string,
  quality: 1 | 4,
  uid = auth.currentUser?.uid,
): Promise<void> {
  if (!uid) throw new Error("You must be signed in.");
  const cards = await listVocabCards(uid);
  const card = cards.find((c) => c.id === cardId);
  if (!card) throw new Error("Card not found.");

  let { ease, intervalDays, reps, lapses } = card;
  const q = quality;
  if (q < 3) {
    lapses += 1;
    reps = 0;
    intervalDays = 1;
  } else {
    reps += 1;
    if (reps === 1) intervalDays = 1;
    else if (reps === 2) intervalDays = 6;
    else intervalDays = Math.max(1, Math.round(intervalDays * ease));
  }
  ease = ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  if (ease < 1.3) ease = 1.3;
  ease = Number(ease.toFixed(4));

  const dueAt = new Date();
  dueAt.setDate(dueAt.getDate() + intervalDays);

  await updateDoc(doc(db, "users", uid, "vocab", cardId), {
    ease,
    intervalDays,
    reps,
    lapses,
    dueAt: Timestamp.fromDate(dueAt),
    lastReviewedAt: serverTimestamp(),
  });
}

export async function addVocabCard(input: {
  word: string;
  meaning: string;
  example?: string;
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("You must be signed in.");
  const ref = doc(collection(db, "users", uid, "vocab"));
  await setDoc(ref, {
    word: input.word.trim(),
    meaning: input.meaning.trim(),
    example: input.example?.trim() || null,
    ease: 2.5,
    intervalDays: 0,
    reps: 0,
    lapses: 0,
    dueAt: Timestamp.now(),
    lastReviewedAt: null,
  });
  return ref.id;
}
