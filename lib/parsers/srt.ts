export type SRTParseResult = {
  cleanText: string;
  wordCount: number;
  charCount: number;
  estimatedReadingMinutes: number;
  blockCount: number;
};

const TIMESTAMP_RE =
  /^\d{2}:\d{2}:\d{2}[,.]\d{3}\s*-->\s*\d{2}:\d{2}:\d{2}[,.]\d{3}/;
const BLOCK_NUMBER_RE = /^\d+$/;

export function parseSRT(content: string): SRTParseResult {
  if (!content || typeof content !== "string") {
    throw new Error("Invalid input: expected a non-empty string");
  }

  const trimmed = content.trim();
  if (!trimmed) {
    throw new Error("SRT content is empty");
  }

  // Split into raw blocks separated by one or more blank lines
  const rawBlocks = trimmed.split(/\n[ \t]*\n/);
  const textLines: string[] = [];
  let blockCount = 0;

  for (const raw of rawBlocks) {
    const lines = raw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length < 2) continue;

    let idx = 0;

    // Optional block-number line
    if (BLOCK_NUMBER_RE.test(lines[idx])) {
      idx++;
    }

    // Timestamp line is required
    if (idx >= lines.length || !TIMESTAMP_RE.test(lines[idx])) continue;
    idx++;

    // Remaining lines are subtitle text
    const text = lines.slice(idx);
    if (text.length === 0) continue;

    blockCount++;
    textLines.push(...text);
  }

  if (blockCount === 0) {
    throw new Error("Invalid SRT format: no valid subtitle blocks found");
  }

  const cleanText = textLines.join(" ");
  const words = cleanText.split(/\s+/).filter((w) => w.length > 0);
  const wordCount = words.length;
  const charCount = cleanText.length;
  const estimatedReadingMinutes = Math.max(1, Math.ceil(wordCount / 200));

  return { cleanText, wordCount, charCount, estimatedReadingMinutes, blockCount };
}
