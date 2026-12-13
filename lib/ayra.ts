import {
  callAskAyra,
  functionsErrorCode,
  functionsErrorMessage,
} from "@/lib/functions-learning";

export type AyraChatMessage = {
  role: "user" | "assistant";
  text: string;
};

export class AyraError extends Error {
  limitReached: boolean;
  constructor(message: string, limitReached = false) {
    super(message);
    this.name = "AyraError";
    this.limitReached = limitReached;
  }
}

const FALLBACK =
  "Sorry, I can't answer right now. Please check your connection and try again.";

export async function askAyra(
  history: AyraChatMessage[],
  examId?: string,
): Promise<{ reply: string; remainingToday?: number }> {
  try {
    const data = await callAskAyra({
      messages: history.map((m) => ({
        role: m.role,
        text: m.text.slice(0, 1000),
      })),
      examId,
    });
    const reply = data.reply?.trim();
    if (!reply) throw new AyraError(FALLBACK);
    return { reply, remainingToday: data.remainingToday };
  } catch (err) {
    if (err instanceof AyraError) throw err;
    const limit = functionsErrorCode(err).includes("resource-exhausted");
    const msg = functionsErrorMessage(err);
    throw new AyraError(
      limit || functionsErrorCode(err).includes("invalid-argument")
        ? msg || FALLBACK
        : FALLBACK,
      limit,
    );
  }
}
