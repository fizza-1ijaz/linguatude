/** The question's words say "the chart below". On screen the chart may sit
 *  somewhere else: "above" replaces "below", and null leaves the word out. */
export function placeChart(prompt: string, where: string | null): string {
  return prompt.replace(
    /(?<=\b(?:chart|graph|diagram|table|picture|figure)s?) below\b/i,
    where == null ? "" : ` ${where}`,
  );
}
