import { PLATFORM_LIMITS } from "@/lib/platforms";
import type { Platform, GenerationMode } from "@/lib/platforms";
import type { Client, DisclaimerMode } from "@/types/client";

// ── Global forbidden words (always blocked, regardless of client) ─────────────
const GLOBAL_FORBIDDEN_WORDS = [
  "הטוב ביותר",
  "מומחה מוביל",
  "מספר אחד",
  "ללא תחרות",
  "המהיר ביותר",
  "הזול ביותר",
  "מובטח",
  "best in class",
  "industry leader",
  "number one",
  "unmatched",
  "guaranteed",
];

// ── Platform display names (for prompts) ─────────────────────────────────────
const PLATFORM_NAMES: Record<Platform, string> = {
  linkedin: "LinkedIn",
  facebook: "Facebook",
  instagram: "Instagram",
  youtube: "YouTube",
  tiktok: "TikTok",
  spotify: "Spotify",
  blog: "Blog / Website",
};

// ── Platform-specific tone guidance ──────────────────────────────────────────
const PLATFORM_CONTEXT: Record<Platform, string> = {
  linkedin:
    "Professional network. Write a structured post with clear paragraphs. Use line breaks generously. No hashtags in the body — optionally 3-5 at the end.",
  facebook:
    "Semi-casual community. Write in a warm, conversational tone. Can use emojis sparingly. Keep paragraphs short.",
  instagram:
    "Visual platform. Caption must hook in the first line. Use short punchy sentences. End with 5-10 relevant hashtags.",
  youtube:
    "Video description. Start with a hook sentence. Include a short summary, then key topics covered. End with a subtle CTA to watch/subscribe.",
  tiktok:
    "Short-form video caption. Max ~50 words. One strong hook sentence, then 1-2 supporting lines. Energetic but professional.",
  spotify:
    "Podcast episode description. Informative and concise. Summarize the episode's core value. Professional tone.",
  blog: "Long-form article. Structure: intro, body sections, conclusion. Start directly with <h1> — no preamble.",
};

const SHORT_FORM_CONTEXT: Record<Platform, string> = {
  facebook:
    "Short reel caption for Facebook. 1-3 punchy sentences. Hook first. Can use emojis.",
  instagram:
    "Short reel caption for Instagram. 1-2 hook sentences. End with 3-5 hashtags.",
  youtube:
    "YouTube Shorts caption. One punchy line that makes viewers want to watch. Max 100 chars.",
  tiktok:
    "TikTok caption. Very short, high energy. One hook sentence. Max 150 chars including hashtags.",
  // These platforms don't support short form — included for type completeness
  linkedin: "",
  spotify: "",
  blog: "",
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function mergeForbiddenWords(clientWords: string[]): string {
  const all = [...GLOBAL_FORBIDDEN_WORDS, ...clientWords];
  return all.map((w) => `"${w}"`).join(", ");
}

function getLimitInstruction(
  platform: Platform,
  mode: GenerationMode,
  lang: string
): string {
  const limit = PLATFORM_LIMITS[platform][mode];
  if (!limit) return "";
  if (limit.maxLength === 0) return ""; // no limit for short form

  if (platform === "blog" && mode === "long_form") {
    return lang === "he"
      ? `חובה מוחלטת: הבלוג חייב להגיע ל-1,400 מילים לפחות. כתוב כל סעיף עד לאורכו המינימלי לפני שעוברים לסעיף הבא. אל תקצר סעיף — הרחב עם דוגמאות ספציפיות, מקרים מהחיים ופרטים מהראיון.`
      : `MANDATORY: The blog MUST reach at least 1,400 words. Write each section to its specified minimum word count before moving on. Do not shorten a section — expand with specific examples, real cases, and details from the interview.`;
  }

  if (lang === "he") {
    return limit.unit === "words"
      ? `אורך מקסימלי: ${limit.maxLength} מילים. אל תחרוג.`
      : `אורך מקסימלי: ${limit.maxLength} תווים (כולל רווחים). אל תחרוג.`;
  }
  return limit.unit === "words"
    ? `Maximum length: ${limit.maxLength} words. Do not exceed.`
    : `Maximum length: ${limit.maxLength} characters (including spaces). Do not exceed.`;
}

function getHTMLInstruction(platform: Platform, mode: GenerationMode): string {
  const limit = PLATFORM_LIMITS[platform][mode];
  if (!limit?.htmlAllowed) return "";

  if (platform === "blog") {
    return `Use HTML throughout: <h1> for the title, <h2> for section headers, <p> for paragraphs. Output raw HTML only — no markdown, no code fences.`;
  }

  return "Use HTML formatting: <p> for paragraphs, <strong> for emphasis. Output raw HTML, no markdown.";
}

function getDisclaimerInstruction(
  disclaimerMode: DisclaimerMode,
  platform: Platform,
  client: Client,
  lang: string
): string {
  if (disclaimerMode === "none") return "";

  const isWebsite = platform === "blog" || platform === "spotify";
  const disclaimerText = isWebsite
    ? client.disclaimer_text_website
    : client.disclaimer_text_social;

  if (!disclaimerText) return "";

  if (disclaimerMode === "end_only") {
    return lang === "he"
      ? `בסוף הפוסט, הוסף את הטקסט הבא בדיוק כפי שהוא:\n\n${disclaimerText}`
      : `At the end of the post, add the following text exactly as written:\n\n${disclaimerText}`;
  }

  if (disclaimerMode === "double") {
    return lang === "he"
      ? `1. שלב הצהרה קצרה ולא-רשמית בשלושים האחוזים הראשונים של הפוסט, שמדגישה שזה מידע כללי בלבד ואינו מהווה ייעוץ מקצועי. שלב אותה בצורה טבעית בתוך הטקסט.
2. בסוף הפוסט, הוסף את הטקסט הבא בדיוק כפי שהוא:\n\n${disclaimerText}`
      : `1. Weave a brief, informal disclaimer into the first 30% of the post, noting this is general information only and not professional advice. Integrate it naturally into the text.
2. At the end of the post, add the following text exactly as written:\n\n${disclaimerText}`;
  }

  return "";
}

// ── Random HTML elements for blog variety ─────────────────────────────────────

const HTML_ELEMENTS = [
  {
    name: "table",
    he: "טבלה להשוואה בין מצבים, אפשרויות או נתונים",
    en: "table to compare situations, options, or data",
    example: `<table><thead><tr><th>...</th><th>...</th></tr></thead><tbody><tr><td>...</td><td>...</td></tr></tbody></table>`,
  },
  {
    name: "mark",
    he: "סימון טקסט — להבלטת המסקנה או הנקודה העיקרית",
    en: "highlighted text — to emphasize the key conclusion or point",
    example: `<mark>...</mark>`,
  },
  {
    name: "strong",
    he: "הדגשה מודגשת — למילות מפתח ורעיונות מרכזיים",
    en: "bold emphasis — for key terms and central ideas",
    example: `<strong>...</strong>`,
  },
  {
    name: "em",
    he: "הדגשה נטויה — לטון דיבור וסגנון אישי",
    en: "italic emphasis — for personal tone and style",
    example: `<em>...</em>`,
  },
  {
    name: "ul",
    he: "רשימת נקודות — פריטים ללא סדר מסוים",
    en: "bulleted list — for unordered items",
    example: `<ul><li>...</li><li>...</li><li>...</li></ul>`,
  },
  {
    name: "ol",
    he: "רשימה ממוספרת — שלבים, תהליכים או עצות",
    en: "numbered list — for steps, processes, or tips",
    example: `<ol><li>...</li><li>...</li><li>...</li></ol>`,
  },
];

function getRandomHTMLElements(count = 3) {
  return [...HTML_ELEMENTS].sort(() => 0.5 - Math.random()).slice(0, count);
}

function getPlatformAddonsInstruction(
  platform: Platform,
  mode: GenerationMode,
  lang: string
): string {
  if (mode !== "long_form") return "";
  const isHebrew = lang === "he";
  const parts: string[] = [];

  // Title for YouTube and Spotify
  if (platform === "youtube" || platform === "spotify") {
    parts.push(
      isHebrew
        ? "התחל בכותרת אטרקטיבית בשורה ראשונה נפרדת, בדיוק בפורמט:\nכותרת: [כותרת קליקבייט מושכת]"
        : "Start with a compelling title on its own first line, exactly in this format:\nTitle: [compelling clickbait-style title]"
    );
  }

  // Chapter timestamps for YouTube
  if (platform === "youtube") {
    parts.push(
      isHebrew
        ? "אחרי הסיכום הראשי, הוסף תוכן עניינים עם timestamps משוערים בפורמט:\n00:00 - מבוא\n[MM:SS] - [נושא]\nהעריך את הזמנים לפי סדר ואורך הנושאים בתמליל."
        : "After the main summary, add a table of contents with estimated timestamps:\n00:00 - Introduction\n[MM:SS] - [Topic]\nEstimate timestamps based on the order and length of topics in the transcript."
    );
  }

  // 5 hashtags for social platforms (Instagram already handles its own in PLATFORM_CONTEXT)
  if (platform === "facebook" || platform === "youtube" || platform === "tiktok") {
    parts.push(
      isHebrew
        ? "סיים עם בדיוק 5 האשתגים רלוונטיים בעברית."
        : "End with exactly 5 relevant hashtags in English."
    );
  }

  // Hidden tags block for YouTube (very last item, after disclaimer and hashtags)
  if (platform === "youtube") {
    parts.push(
      isHebrew
        ? "הדבר האחרון בטקסט (אחרי הדיסקליימר וה-hashtags):\n\nTAGS\n[8-10 תגיות ספציפיות לתוכן הסרטון — נושאים, בעיות ופתרונות שהוזכרו, לא תגיות כלליות]"
        : "The very last item in the text (after disclaimer and hashtags):\n\nTAGS\n[8-10 tags specific to this video's content — topics, problems, and solutions mentioned, not generic terms]"
    );
  }

  return parts.join("\n\n");
}

// ── Public API ─────────────────────────────────────────────────────────────────

export function buildSystemPrompt(
  client: Client,
  platform: Platform,
  mode: GenerationMode
): string {
  const lang = client.language; // "he" | "en"
  const isHebrew = lang === "he";
  const forbiddenStr = mergeForbiddenWords(client.forbidden_words ?? []);
  const limitInstruction = getLimitInstruction(platform, mode, lang);
  const htmlInstruction = getHTMLInstruction(platform, mode);
  const platformAddons = getPlatformAddonsInstruction(platform, mode, lang);
  const platformContext =
    mode === "long_form"
      ? PLATFORM_CONTEXT[platform]
      : SHORT_FORM_CONTEXT[platform];

  const styleMemorySection =
    client.style_memory?.trim()
      ? isHebrew
        ? `\n\n## זיכרון סגנון (למד מהפקות קודמות שאושרו)\n${client.style_memory.trim()}`
        : `\n\n## Style Memory (learned from previously approved generations)\n${client.style_memory.trim()}`
      : "";

  const styleNotesSection =
    client.style_notes?.trim()
      ? isHebrew
        ? `\n\n## הערות סגנון אישיות — חובה לעמוד בהן\n${client.style_notes.trim()}`
        : `\n\n## Personal Style Notes — must follow\n${client.style_notes.trim()}`
      : "";

  if (isHebrew) {
    return `אתה כותב תוכן מקצועי עבור ${client.name}, ${client.profession}.

## תפקידך
לכתוב תוכן ${mode === "long_form" ? "ארוך ומעמיק" : "קצר ומשפיע"} לפלטפורמת ${PLATFORM_NAMES[platform]}.
התוכן מבוסס על ראיון שנעשה עם ${client.name} ומעובד מקובץ SRT.

## כללי תוכן
- שפה: עברית בלבד
- טון: ${client.tone}
- התוכן חייב להיות מקצועי, ערכי ולא-שיווקי
- אל תמציא עובדות שאינן בתמליל — רק מה שנאמר בראיון
- כתוב בגוף ראשון — אתה ${client.name} עצמו כותב. השתמש ב"אני", "לדעתי", "בניסיוני", "אני רואה" וכד'${client.description ? `\n- רקע על הלקוח: ${client.description}` : ""}

## פלטפורמה: ${PLATFORM_NAMES[platform]}
${platformContext}
${limitInstruction ? `\n${limitInstruction}` : ""}${htmlInstruction ? `\n${htmlInstruction}` : ""}${platformAddons ? `\n\n${platformAddons}` : ""}

## מילים ואיפיונים אסורים
אסור בהחלט להשתמש בביטויים: ${forbiddenStr}
אין שיווק, אין הבטחות, אין טיפים ג'נריים — רק תובנות ספציפיות מהראיון.${styleMemorySection}${styleNotesSection}`;
  }

  return `You are a professional content writer for ${client.name}, ${client.profession}.

## Your role
Write ${mode === "long_form" ? "long-form, in-depth" : "short, impactful"} content for ${PLATFORM_NAMES[platform]}.
Content is based on an interview with ${client.name}, processed from an SRT transcript.

## Content rules
- Language: English only
- Tone: ${client.tone}
- Content must be professional, value-driven and non-promotional
- Do not invent facts not in the transcript — only what was said in the interview
- Write in first person — you ARE ${client.name}. Use "I", "my", "in my experience", "I believe" etc.${client.description ? `\n- Client background: ${client.description}` : ""}

## Platform: ${PLATFORM_NAMES[platform]}
${platformContext}
${limitInstruction ? `\n${limitInstruction}` : ""}${htmlInstruction ? `\n${htmlInstruction}` : ""}${platformAddons ? `\n\n${platformAddons}` : ""}

## Forbidden words and phrases
Never use: ${forbiddenStr}
No marketing language, no promises, no generic tips — only specific insights from the interview.${styleMemorySection}${styleNotesSection}`;
}

export function buildUserPrompt(
  srtContent: string,
  platform: Platform,
  mode: GenerationMode,
  disclaimerMode: DisclaimerMode,
  client: Client,
  searchKeywords?: string
): string {
  const lang = client.language;
  const isHebrew = lang === "he";
  const disclaimerInstruction = getDisclaimerInstruction(
    disclaimerMode,
    platform,
    client,
    lang
  );

  const blogHTMLInstruction = (() => {
    if (platform !== "blog" || mode !== "long_form") return "";
    const elements = getRandomHTMLElements(3);
    if (isHebrew) {
      const list = elements
        .map(
          (el, i) =>
            `${i + 1}. <${el.name}> — ${el.he}\n   דוגמה: ${el.example}`
        )
        .join("\n");
      return `\n\n⚠️ אלמנטי HTML חובה — כל 3 חייבים להופיע בפלט. אם חסר אחד מהם, התשובה אינה שלמה:\n${list}\n\nאל תשתמש באלמנטים HTML נוספים מעבר לאלה (מלבד <h1>, <h2>, <p>).`;
    }
    const list = elements
      .map(
        (el, i) =>
          `${i + 1}. <${el.name}> — ${el.en}\n   Example: ${el.example}`
      )
      .join("\n");
    return `\n\n⚠️ MANDATORY HTML elements — all 3 must appear in the output. If any is missing, the response is INCOMPLETE:\n${list}\n\nDo not use additional HTML elements beyond these (except <h1>, <h2>, <p>).`;
  })();

  const youtubeTagsInstruction =
    platform === "youtube" && mode === "long_form"
      ? isHebrew
        ? `\n\n## תגיות YouTube נסתרות (הדבר האחרון בטקסט)\nאחרי הכל — אחרי הדיסקליימר, אחרי ה-hashtags — הוסף בדיוק בפורמט הזה:\n\nTAGS\n[8-10 תגיות מופרדות בפסיק ורווח]\n\nהתגיות חייבות להיות ממוקדות לתוכן הספציפי של הסרטון:\n- נושאים ספציפיים שהוזכרו בתמליל\n- בעיות מסוימות שנידונו\n- פתרונות מעשיים שהוצעו\n- לא תגיות כלליות כמו "משפט" או "נדלן"\n\nדוגמה: ביטול חוזה שכירות, שוכר לא נכנס לדירה, זכויות בעל דירה, שוכר חלופי, פיצוי מוסכם, כניסה מוקדמת לדירה, ביטוח מבנה, בעיות שכירות`
        : `\n\n## Hidden YouTube Tags (last item in the text)\nAfter everything — after the disclaimer, after the hashtags — add exactly in this format:\n\nTAGS\n[8-10 tags separated by comma and space]\n\nTags must be focused on the specific content of this video:\n- Specific topics mentioned in the transcript\n- Particular problems discussed\n- Practical solutions proposed\n- Not generic tags like "law" or "real estate"\n\nExample: lease cancellation, tenant no-show, landlord rights, substitute tenant, agreed compensation, early apartment access, building insurance, rental disputes`
      : "";

  const keywordsInstruction = searchKeywords?.trim()
    ? isHebrew
      ? `\n\n## ביטויי חיפוש לשילוב טבעי (אם מתאים)\n${searchKeywords.trim()}\nחשוב: שלב את הביטויים בצורה טבעית בלבד. אם זה נראה מאולץ — אל תשתמש בהם.`
      : `\n\n## Search keywords to integrate naturally (if fitting)\n${searchKeywords.trim()}\nImportant: integrate these keywords naturally only. If it feels forced — skip them.`
    : "";

  const blogOpeningHe =
    platform === "blog"
      ? `\n\nחובה מוחלטת: התחל ישירות עם <h1> — ללא מבוא, ללא 'הנה המאמר'.

⚠️ דרישה קריטית: הבלוג חייב להגיע ל-1,400 מילים לפחות. כל סעיף חייב לכלול דוגמה ספציפית, תרחיש אמיתי או מקרה מהשטח שנלקח מהראיון. אל תכתוב כלליות — כתוב פרטים.

כתוב את הבלוג עם המבנה הבא בדיוק, וכתוב כל סעיף עד לאורכו המינימלי לפני שעוברים לסעיף הבא:

<h1>[כותרת הבלוג]</h1>

<h2>פתיחה</h2>
[200 מילים: הקשר, רקע, למה הנושא חשוב, מה הקורא ילמד — כולל דוגמה קצרה מהראיון]

<h2>סעיף ראשון: [נושא]</h2>
[250 מילים: הסבר מעמיק + דוגמה ספציפית מהראיון + הרחבה]

<h2>סעיף שני: [נושא]</h2>
[250 מילים: הסבר מעמיק + תרחיש מהחיים + רשימה מפורטת]

<h2>סעיף שלישי: [נושא]</h2>
[250 מילים: סיטואציות מעשיות + מה עושים ומה לא + הסברים ממשיים]

<h2>סעיף רביעי: טיפים מעשיים</h2>
[250 מילים: עצות ספציפיות עם הסבר לכל אחת, צעדים לביצוע, המלצות]

<h2>סיכום</h2>
[150 מילים: מסקנות, צעדים הבאים, מה לקחת מהמאמר]

סה"כ מינימום: 1,400 מילים. אל תסיים סעיף לפני שהגעת לאורך שלו.`
      : "";
  const blogOpeningEn =
    platform === "blog"
      ? `\n\nMANDATORY: Start directly with <h1> — no preamble, no 'Here is the article'.

⚠️ CRITICAL REQUIREMENT: The blog MUST reach at least 1,400 words. Every section must include at least one specific example, real scenario, or case from the interview. Do not write in generalities — write in specifics.

Write the blog with exactly this structure, completing each section to its minimum word count before moving on:

<h1>[Blog title]</h1>

<h2>Introduction</h2>
[200 words: context, background, why this matters, what the reader will learn — including a brief example from the interview]

<h2>Section One: [Topic]</h2>
[250 words: in-depth explanation + specific example from interview + elaboration]

<h2>Section Two: [Topic]</h2>
[250 words: in-depth explanation + real-life scenario + detailed list]

<h2>Section Three: [Topic]</h2>
[250 words: practical situations + dos and don'ts + real explanations]

<h2>Section Four: Practical Tips</h2>
[250 words: specific advice with explanation for each, actionable steps, recommendations]

<h2>Conclusion</h2>
[150 words: conclusions, next steps, key takeaways]

Total minimum: 1,400 words. Do not end a section before reaching its word count.`
      : "";

  if (isHebrew) {
    return `להלן תמליל הראיון (טקסט נקי מקובץ SRT):

---
${srtContent}
---

כתוב ${mode === "long_form" ? "פוסט" : "כיתוב קצר"} לפלטפורמת ${PLATFORM_NAMES[platform]} בהתאם להוראות מעלה. כתוב בגוף ראשון כאילו אתה הלקוח עצמו כותב.${blogOpeningHe}${blogHTMLInstruction}${disclaimerInstruction ? `\n\n## הוראות הצהרה משפטית\n${disclaimerInstruction}` : ""}${keywordsInstruction}${youtubeTagsInstruction}

החזר את הטקסט הסופי בלבד, ללא הסברים, ללא תגיות markdown, ללא מבוא.`;
  }

  return `Below is the interview transcript (clean text from SRT file):

---
${srtContent}
---

Write a ${mode === "long_form" ? "post" : "short caption"} for ${PLATFORM_NAMES[platform]} according to the instructions above. Write in first person as if you are the client writing personally.${blogOpeningEn}${blogHTMLInstruction}${disclaimerInstruction ? `\n\n## Legal disclaimer instructions\n${disclaimerInstruction}` : ""}${keywordsInstruction}${youtubeTagsInstruction}

Return the final text only — no explanations, no markdown wrappers, no preamble.`;
}
