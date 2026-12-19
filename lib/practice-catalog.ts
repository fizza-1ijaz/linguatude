/** Practice task catalog shared by hubs, home queue, and the live runner. */

export type PracticeKind = "objective" | "writing" | "speaking";

export type PracticeTask = {
  type: string;
  title: string;
  about: string;
  kind: PracticeKind;
  examId: "pte" | "ielts_ac";
  href: string;
};

export const PTE_TASKS: PracticeTask[] = [
  { type: "read_aloud", title: "Read Aloud", about: "Speak a written text.", kind: "speaking", examId: "pte", href: "/dashboard/pte/read-aloud" },
  { type: "repeat_sentence", title: "Repeat Sentence", about: "Hear a sentence and repeat it.", kind: "speaking", examId: "pte", href: "/dashboard/pte/repeat-sentence" },
  { type: "describe_image", title: "Describe Image", about: "Describe the chart or image.", kind: "speaking", examId: "pte", href: "/dashboard/pte/describe-image" },
  { type: "retell_lecture", title: "Re-tell Lecture", about: "Hear a lecture, then retell it.", kind: "speaking", examId: "pte", href: "/dashboard/pte/retell-lecture" },
  { type: "answer_short_question", title: "Answer Short Question", about: "Give a short spoken answer.", kind: "speaking", examId: "pte", href: "/dashboard/pte/short-question" },
  { type: "summarize_written_text", title: "Summarize Written Text", about: "Write one sentence, 5–75 words.", kind: "writing", examId: "pte", href: "/dashboard/pte/summarize-text" },
  { type: "essay", title: "Essay", about: "Write a 200–300 word essay.", kind: "writing", examId: "pte", href: "/dashboard/pte/essay" },
  { type: "rw_fill_blanks", title: "R&W Fill in the Blanks", about: "Choose the best word for each gap.", kind: "objective", examId: "pte", href: "/dashboard/pte/fill-blanks" },
  { type: "mcq_multiple_r", title: "MCQ Multiple · Reading", about: "Select all correct options.", kind: "objective", examId: "pte", href: "/dashboard/pte/mcq-multiple" },
  { type: "reorder_paragraphs", title: "Re-order Paragraphs", about: "Put the paragraphs in order.", kind: "objective", examId: "pte", href: "/dashboard/pte/reorder-paragraphs" },
  { type: "reading_fill_blanks", title: "Reading Fill in the Blanks", about: "Fill each gap from the word bank.", kind: "objective", examId: "pte", href: "/dashboard/pte/reading-fib" },
  { type: "mcq_single_r", title: "MCQ Single · Reading", about: "Choose the one correct answer.", kind: "objective", examId: "pte", href: "/dashboard/pte/mcq-single" },
  { type: "summarize_spoken_text", title: "Summarize Spoken Text", about: "Write a 50–70 word summary.", kind: "writing", examId: "pte", href: "/dashboard/pte/summarize-spoken" },
  { type: "listening_fill_blanks", title: "Listening Fill in the Blanks", about: "Type the missing words.", kind: "objective", examId: "pte", href: "/dashboard/pte/listening-fib" },
  { type: "highlight_correct_summary", title: "Highlight Correct Summary", about: "Choose the summary that matches the recording.", kind: "objective", examId: "pte", href: "/dashboard/pte/highlight-summary" },
  { type: "mcq_single_l", title: "MCQ Single · Listening", about: "Listen, then choose one answer.", kind: "objective", examId: "pte", href: "/dashboard/skills/listening?type=mcq_single_l" },
  { type: "mcq_multiple_l", title: "MCQ Multiple · Listening", about: "Listen, then choose every correct answer.", kind: "objective", examId: "pte", href: "/dashboard/skills/listening?type=mcq_multiple_l" },
  { type: "select_missing_word", title: "Select Missing Word", about: "Choose the missing ending.", kind: "objective", examId: "pte", href: "/dashboard/pte/select-missing-word" },
  { type: "highlight_incorrect_words", title: "Highlight Incorrect Words", about: "Click words that differ from the audio.", kind: "objective", examId: "pte", href: "/dashboard/pte/highlight-incorrect" },
  { type: "write_from_dictation", title: "Write from Dictation", about: "Type the sentence you hear.", kind: "objective", examId: "pte", href: "/dashboard/pte/write-dictation" },
];

export const IELTS_TASKS: PracticeTask[] = [
  { type: "reading_mcq_single", title: "Multiple choice (one answer)", about: "Choose the one correct answer.", kind: "objective", examId: "ielts_ac", href: "/dashboard/skills/reading?type=reading_mcq_single" },
  { type: "reading_mcq_multiple", title: "Multiple choice (more than one)", about: "Choose all the correct answers.", kind: "objective", examId: "ielts_ac", href: "/dashboard/skills/reading?type=reading_mcq_multiple" },
  { type: "reading_tfng", title: "True / False / Not Given", about: "Judge each statement from the text.", kind: "objective", examId: "ielts_ac", href: "/dashboard/skills/reading?type=reading_tfng" },
  { type: "reading_matching_headings", title: "Matching headings", about: "Match each paragraph to a heading.", kind: "objective", examId: "ielts_ac", href: "/dashboard/skills/reading?type=reading_matching_headings" },
  { type: "reading_sentence_completion", title: "Sentence completion", about: "Finish each sentence with words from the text.", kind: "objective", examId: "ielts_ac", href: "/dashboard/skills/reading?type=reading_sentence_completion" },
  { type: "reading_short_answer", title: "Short answer questions", about: "Answer in a few words.", kind: "objective", examId: "ielts_ac", href: "/dashboard/skills/reading?type=reading_short_answer" },
  { type: "listening_mcq_single", title: "Listening · one answer", about: "Listen, then choose the one correct answer.", kind: "objective", examId: "ielts_ac", href: "/dashboard/skills/listening?type=listening_mcq_single" },
  { type: "listening_mcq_multiple", title: "Listening · more than one", about: "Listen, then choose all the correct answers.", kind: "objective", examId: "ielts_ac", href: "/dashboard/skills/listening?type=listening_mcq_multiple" },
  { type: "listening_note_completion", title: "Note completion", about: "Listen and fill in the notes.", kind: "objective", examId: "ielts_ac", href: "/dashboard/skills/listening?type=listening_note_completion" },
  { type: "writing_task1", title: "Writing Task 1", about: "Describe the chart, graph, or process.", kind: "writing", examId: "ielts_ac", href: "/dashboard/writing/task1/write?task=writing_task1" },
  { type: "writing_task2", title: "Writing Task 2", about: "Write an essay of at least 250 words.", kind: "writing", examId: "ielts_ac", href: "/dashboard/writing/task1/write?task=writing_task2" },
  { type: "speaking_part1", title: "Speaking Part 1", about: "Answer short questions about yourself.", kind: "speaking", examId: "ielts_ac", href: "/dashboard/speak/session?type=speaking_part1" },
  { type: "speaking_part2", title: "Speaking Part 2", about: "Speak for up to two minutes on a cue card.", kind: "speaking", examId: "ielts_ac", href: "/dashboard/speak/session?type=speaking_part2" },
  { type: "speaking_part3", title: "Speaking Part 3", about: "Discuss the topic in more depth.", kind: "speaking", examId: "ielts_ac", href: "/dashboard/speak/session?type=speaking_part3" },
];

const ALL = [...PTE_TASKS, ...IELTS_TASKS];

export function taskForType(type: string): PracticeTask | undefined {
  return ALL.find((t) => t.type === type);
}

/** IELTS plan queue uses skill-node keys, not live item types. */
const IELTS_NODE_HREF: Record<string, string> = {
  reading_vocabulary_expansion: "/dashboard/skills/vocabulary",
  reading_skimming_scanning: "/dashboard/skills/reading",
  reading_detailed_comprehension: "/dashboard/skills/reading",
  reading_question_objective: "/dashboard/skills/reading?type=reading_mcq_single",
  reading_question_matching: "/dashboard/skills/reading?type=reading_matching_headings",
  reading_question_completion: "/dashboard/skills/reading?type=reading_sentence_completion",
  writing_sentence_structure: "/dashboard/writing/task1/write?task=writing_task2",
  writing_grammar_precision: "/dashboard/writing/task1/write?task=writing_task2",
  writing_paragraph_development: "/dashboard/writing/task1/write?task=writing_task2",
  writing_task1: "/dashboard/writing/task1/write?task=writing_task1",
  writing_task2_essay: "/dashboard/writing/task1/write?task=writing_task2",
  writing_lexical_resource: "/dashboard/writing/task1/write?task=writing_task2",
  listening_main_ideas: "/dashboard/skills/listening",
  listening_detail_recognition: "/dashboard/skills/listening",
  listening_accent_familiarity: "/dashboard/skills/listening",
  listening_note_taking: "/dashboard/skills/listening?type=listening_note_completion",
  listening_question_practice: "/dashboard/skills/listening?type=listening_mcq_single",
  speaking_pronunciation: "/dashboard/speak/session?type=speaking_part1",
  speaking_fluency: "/dashboard/speak/session?type=speaking_part2",
  speaking_task_strategies: "/dashboard/speak/session?type=speaking_part2",
  speaking_vocabulary: "/dashboard/speak/session?type=speaking_part3",
  speaking_coherence: "/dashboard/speak/session?type=speaking_part3",
};

export function practiceHref(type: string, examId: string): string {
  const hit = ALL.find((t) => t.type === type && t.examId === examId) ?? taskForType(type);
  if (hit) return hit.href;
  if (examId !== "pte" && IELTS_NODE_HREF[type]) return IELTS_NODE_HREF[type];
  if (examId === "pte") return "/dashboard/pte";
  return "/dashboard/skills";
}

const TITLE_FIX: Record<string, string> = {
  mcq: "MCQ",
  rw: "R&W",
  ielts: "IELTS",
  task1: "Task 1",
  task2: "Task 2",
};

export function queueTaskTitle(type: string, skill: string): string {
  const known = taskForType(type);
  if (known) return known.title;
  let words = type.split("_").filter(Boolean);
  if (words.length > 1 && words[0] === skill) words = words.slice(1);
  if (words.length > 1 && (words[words.length - 1] === "r" || words[words.length - 1] === "l")) {
    words = words.slice(0, -1);
  }
  return words
    .map((w) => TITLE_FIX[w] ?? w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

const SPEAKING = new Set([
  "read_aloud",
  "repeat_sentence",
  "describe_image",
  "retell_lecture",
  "answer_short_question",
  "speaking_prompt",
  "speaking_part1",
  "speaking_part2",
  "speaking_part3",
]);

const WRITING = new Set([
  "essay",
  "summarize_written_text",
  "summarize_spoken_text",
  "writing_task1",
  "writing_task2",
]);

export function kindForType(type: string): PracticeKind {
  if (SPEAKING.has(type)) return "speaking";
  if (WRITING.has(type)) return "writing";
  return "objective";
}

export function needsItemAudio(type: string): boolean {
  return (
    type.startsWith("listening_") ||
    type === "repeat_sentence" ||
    type === "retell_lecture" ||
    type === "answer_short_question" ||
    type === "summarize_spoken_text" ||
    type === "listening_fill_blanks" ||
    type === "highlight_correct_summary" ||
    type === "select_missing_word" ||
    type === "highlight_incorrect_words" ||
    type === "write_from_dictation" ||
    type === "mcq_single_l" ||
    type === "mcq_multiple_l"
  );
}
