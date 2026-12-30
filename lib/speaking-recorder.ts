/**
 * Browser MediaRecorder helpers for speaking practice.
 * Upload path matches mobile: create attempt → Storage audio/{uid}/{attemptId}.*
 * (onAudioUploaded scores; client must not patch the attempt).
 */

export type RecorderHandle = {
  stop: () => Promise<Blob>;
  cancel: () => void;
};

export async function startSpeakingRecorder(): Promise<RecorderHandle> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
    ? "audio/webm;codecs=opus"
    : MediaRecorder.isTypeSupported("audio/webm")
      ? "audio/webm"
      : "";
  const recorder = new MediaRecorder(
    stream,
    mime ? { mimeType: mime } : undefined,
  );
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };
  recorder.start(250);

  function release() {
    stream.getTracks().forEach((t) => t.stop());
  }

  return {
    stop: () =>
      new Promise<Blob>((resolve, reject) => {
        recorder.onstop = () => {
          release();
          const type = recorder.mimeType || "audio/webm";
          resolve(new Blob(chunks, { type }));
        };
        recorder.onerror = () => {
          release();
          reject(new Error("Recording failed."));
        };
        if (recorder.state !== "inactive") recorder.stop();
        else {
          release();
          resolve(new Blob(chunks, { type: recorder.mimeType || "audio/webm" }));
        }
      }),
    cancel: () => {
      try {
        if (recorder.state !== "inactive") recorder.stop();
      } catch {
        /* ignore */
      }
      release();
    },
  };
}

export async function submitSpeakingRecording(input: {
  examId: string;
  itemId: string;
  blob: Blob;
  mode?: string;
  sessionId?: string;
}): Promise<string> {
  const { requireAiConsent } = await import("@/lib/ai-consent");
  await requireAiConsent();
  const { createSpeakingAttempt, uploadSpeakingAudioForAttempt } = await import(
    "@/lib/attempts"
  );
  const attemptId = await createSpeakingAttempt({
    examId: input.examId,
    itemId: input.itemId,
    mode: input.mode,
    sessionId: input.sessionId,
  });
  await uploadSpeakingAudioForAttempt(attemptId, input.blob);
  const { recordWebFreeCreditUse } = await import("@/lib/free-credits");
  await recordWebFreeCreditUse();
  return attemptId;
}
