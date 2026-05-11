/**
 * Test script for the SRT parser.
 * Run with:  npx tsx scripts/test-srt-parser.ts
 *
 * Note: uses .ts (not .mjs) because package.json has no "type":"module",
 * so tsx compiles TypeScript as CJS — and .mjs native-ESM cannot do named
 * imports from CJS modules.
 */

import { parseSRT } from "../lib/parsers/srt";

// ── Sample SRT strings ────────────────────────────────────────────────────────

const srtHebrew = `\
1
00:00:01,000 --> 00:00:04,500
שלום לכולם, ברוכים הבאים לפרויקט ContentFactory.

2
00:00:05,000 --> 00:00:09,000
היום נדבר על ניהול תוכן מקצועי לרשתות חברתיות.

3
00:00:10,000 --> 00:00:14,500
נלמד איך להפיק תוכן איכותי, ערכי ולא-שיווקי.

4
00:00:15,000 --> 00:00:19,000
תודה שהצטרפתם לשיחה המרתקת הזאת.
`;

const srtDotTimestamps = `\
1
00:00:01.000 --> 00:00:04.500
Welcome to our content generation demo.

2
00:00:05.000 --> 00:00:09.000
Today we explore professional social media content.
`;

const srtExtraBlankLines = `\
1
00:00:01,000 --> 00:00:04,500
First block — before extra blank lines.



2
00:00:05,000 --> 00:00:08,000
Second block — after three blank lines.


3
00:00:09,000 --> 00:00:12,000
Third block — back to normal spacing.
`;

// ── Helpers ───────────────────────────────────────────────────────────────────

function runTest(label: string, fn: () => unknown) {
  try {
    const result = fn();
    console.log(`\n✅  ${label}`);
    console.log(JSON.stringify(result, null, 2));
  } catch (err) {
    console.error(`\n❌  ${label}: ${(err as Error).message}`);
  }
}

function runExpectError(label: string, fn: () => unknown) {
  try {
    fn();
    console.error(`\n❌  ${label}: expected an error but got none`);
  } catch (err) {
    console.log(`\n✅  ${label} — threw as expected: "${(err as Error).message}"`);
  }
}

// ── Tests ─────────────────────────────────────────────────────────────────────

console.log("═══════════════════════════════════════");
console.log("  SRT Parser — Test Suite");
console.log("═══════════════════════════════════════");

runTest("Valid Hebrew SRT (comma timestamps, 4 blocks)", () =>
  parseSRT(srtHebrew)
);

runTest("Valid English SRT (dot timestamps, 2 blocks)", () =>
  parseSRT(srtDotTimestamps)
);

runTest("SRT with multiple blank lines between blocks", () =>
  parseSRT(srtExtraBlankLines)
);

runExpectError("Empty string → should throw", () => parseSRT(""));

runExpectError("Non-SRT content → should throw", () =>
  parseSRT("this is not an srt file at all")
);

console.log("\n═══════════════════════════════════════");
console.log("  Done");
console.log("═══════════════════════════════════════\n");
