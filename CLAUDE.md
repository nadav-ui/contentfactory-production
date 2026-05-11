# ContentFactory AI — CLAUDE.md

## Project Status

| Stage | Status | Description |
|-------|--------|-------------|
| Stage 1 | ✅ Done | Authentication (Login, Register, Logout) |
| Stage 2 | ✅ Done | Dashboard Layout (Sidebar, nav, placeholder pages) |
| i18n | ✅ Done | Global bilingual Hebrew/English, RTL/LTR, localStorage |
| Stage 3 | ✅ Done | Client Management — full CRUD, RLS, Safety Delete |
| Stage 4 | ✅ Done | Generation Flow UI — SRT parser, file upload, mode selection, smart platform filtering |
| Stage 5 | 🔜 Next | AI Generation Core (prompts, OpenAI, DB write) |
| Stage 6 | 🔜 | Content editing & approval |
| Stage 7 | 🔜 | Generation history |
| Stage 8 | 🔜 | Learning Loop (Style Memory) |

---

## Important Project Conventions

- **Server Actions only** — no API routes for data mutations. All DB operations go through `"use server"` functions (see `app/(dashboard)/dashboard/clients/actions.ts` as the pattern).
- **Hard delete with safety confirmation** — to delete a client the user must type `[Client Name] DELETE` (case-sensitive, exact match). No soft-delete / `is_active = false` pattern.
- **i18n** — all UI strings live in `lib/i18n.ts`. Language state is in `lib/LangContext.tsx` (stored in `localStorage` under key `cf-lang`). Access with `useLangContext()` hook.
- **No `npm run build` while dev server is running** — it corrupts `.next/`. Use `npx tsc --noEmit` for type checking only.
- **Default long_form_platforms**: `["linkedin", "facebook", "instagram"]` — short_form_platforms defaults to `[]`.
- **Tone values stored in Hebrew** in DB (`"מקצועי"`, `"חברותי"`, `"אקדמי"`, `"פורמלי"`) — injected directly into Hebrew GPT-4o prompts.
- **RTL default** — root `<html>` has `dir="rtl"`. LTR switches dynamically via `LangContext`.
- **Platform config centralized** in `lib/platforms.ts` — `PLATFORM_LIMITS`, helper functions `isPlatformAvailable`, `getPlatformsForMode`, `getPlatformLimit`.

---

## Decisions Log

| Decision | Choice | Reason |
|----------|--------|--------|
| Mutation pattern | Server Actions | Consistent with auth; no extra HTTP layer |
| Delete safety | Text confirmation `[name] DELETE` | Prevents accidental data loss |
| Platforms | 7: linkedin, facebook, instagram, youtube, tiktok, spotify, blog | Covers all relevant channels for professional freelancers |
| Content language | Single language per client (`he` or `en`) | Simplifies prompts; one language at a time |
| Agency model | Single agency (no `agency_name` field) | One agency per account; not multi-tenant |
| Disclaimer | Split into `_website` + `_social` | Blog = "official site"; social platforms have different legal exposure |
| URL fields | 7 optional URL fields per client | Enables future link insertion in generated content |
| Generation mode | Chosen **at generation time**, not per-client | Flexibility — same client can produce both long posts and reels |
| Platform lists | Two per client: `long_form_platforms` + `short_form_platforms` | Separate configurations for long content vs. short reels |
| Auto-select mode | If only one mode has platforms → auto-select it | Reduces friction; user only chooses when both are available |
| Disclaimer per generation | Selected at generation time; default from `client.disclaimer_mode` | Each generation can have a different disclaimer setting |
| Platform config | `lib/platforms.ts` with `PLATFORM_LIMITS` record | Single source of truth for limits, units, HTML support |

---

## Platform Limits

Defined in `lib/platforms.ts` → `PLATFORM_LIMITS`.

| Platform  | Long Form         | Short Form      | HTML |
|-----------|-------------------|-----------------|------|
| blog      | 1500 words        | not available   | yes  |
| linkedin  | 500 words         | not available   | no   |
| facebook  | 500 words         | available (no limit) | no |
| instagram | 1100 chars        | available (no limit) | no |
| youtube   | 4000 chars        | available (no limit) | no |
| tiktok    | 50 words          | available (no limit) | no |
| spotify   | 300 words         | not available   | yes  |

Short form = "no limit" (`maxLength: 0`) — short and punchy, no minimum, no HTML.

---

## תיאור המערכת

מערכת SaaS לניהול תוכן עבור סוכנות שיווק הפועלת עם בעלי מקצועות חופשיים (עורכי דין, רואי חשבון, יועצי משכנתאות, פסיכולוגים וכו'). המערכת מקבלת קבצי SRT (תמלולי ראיונות עם לקוחות), מעבדת אותם דרך GPT-4o, ומפיקה תוכן מקצועי ולא-שיווקי לפלטפורמות שונות.

### תזרים עבודה עיקרי
1. בחירת לקוח פעיל
2. העלאת קובץ SRT של ראיון
3. בחירת סוג תוכן: `long_form` (פוסט מלא) או `short_form` (רילסים)
4. בחירת פלטפורמות יעד (מסוננות לפי הmode שנבחר)
5. בחירת disclaimer mode
6. הפקת תוכן אוטומטית דרך GPT-4o (שלב 5)
7. עריכה ידנית ואישור (שלב 6)
8. שמירת היסטוריית הפקות (שלב 7)

---

## ארכיטקטורה ברמה גבוהה

```
┌─────────────────────────────────────────────────────────┐
│                    Vercel (Hosting)                      │
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │              Next.js 14 App Router               │   │
│  │                                                 │   │
│  │  /app                                           │   │
│  │  ├── (auth)/          → Login/Register pages    │   │
│  │  ├── (dashboard)/     → Main app pages          │   │
│  │  │   ├── clients/     → Client management       │   │
│  │  │   ├── generate/    → Content generation      │   │
│  │  │   └── history/     → Generation history      │   │
│  │  └── api/             → Future webhooks only    │   │
│  └─────────────────────────────────────────────────┘   │
│                                                         │
└─────────────────────────────────────────────────────────┘
         │                              │
         ▼                              ▼
┌──────────────────┐          ┌──────────────────┐
│    Supabase       │          │   OpenAI GPT-4o  │
│  - PostgreSQL DB  │          │  - Text generation│
│  - Auth           │          │  - SRT processing │
│  - Storage (SRT)  │          └──────────────────┘
└──────────────────┘
```

---

## החלטות טכניות

| נושא | בחירה | הסיבה |
|------|--------|--------|
| Framework | Next.js 14 App Router | Server Components, Server Actions, קל לדפלוי ב-Vercel |
| Database + Auth | Supabase | PostgreSQL + Auth מובנה + Storage + Real-time |
| AI | OpenAI GPT-4o | איכות הפקת טקסט עברית + אנגלית |
| Hosting | Vercel | אינטגרציה מושלמת עם Next.js |
| Styling | Tailwind CSS + Base UI | RTL support, קומפוננטות מוכנות, מהיר לפיתוח |
| Language | TypeScript | Type safety לפרויקט SaaS |

### עקרונות פיתוח
- RTL ברירת מחדל לעברית
- Server Components לכל מה שלא צריך interactivity
- Row Level Security (RLS) ב-Supabase לכל טבלה
- Prompt templates מוגדרים בקובץ נפרד, לא hardcoded
- תוכן מופק תמיד לא-שיווקי, מקצועי, ערכי

---

## מבנה תיקיות (מצב נוכחי)

```
contentfactory-ai/
├── app/
│   ├── (auth)/
│   │   ├── actions.ts            ← Server Actions: login, register, logout
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx            ← Sidebar + nav (server component)
│   │   └── dashboard/
│   │       ├── page.tsx          ← Dashboard home
│   │       ├── clients/
│   │       │   ├── actions.ts    ← Server Actions: getClients, createClient, updateClient, deleteClient
│   │       │   ├── page.tsx      ← Client list (async server component)
│   │       │   ├── new/page.tsx  ← Add client
│   │       │   └── [id]/page.tsx ← Edit client (server component → EditClientView)
│   │       ├── generate/
│   │       │   └── page.tsx      ← Async server component → GenerateForm
│   │       └── history/
│   │           └── page.tsx      ← Placeholder (Stage 7)
│   ├── layout.tsx                ← Root layout, RTL, Heebo font, Sonner Toaster
│   └── globals.css
├── components/
│   ├── ui/                       ← button, input, label, card, textarea
│   ├── layout/                   ← Sidebar, DashboardShell
│   ├── dashboard/                ← DashboardContent
│   ├── clients/
│   │   ├── ClientsList.tsx       ← Grid/empty state (use client)
│   │   ├── ClientForm.tsx        ← Create/edit form (use client)
│   │   ├── EditClientView.tsx    ← Form + SafetyDelete wrapper (use client)
│   │   └── SafetyDelete.tsx      ← Danger zone with text confirmation (use client)
│   └── generate/
│       └── GenerateForm.tsx      ← Full generation flow UI (use client)
├── lib/
│   ├── supabase/
│   │   ├── client.ts             ← Browser Supabase client
│   │   └── server.ts             ← Server Supabase client (uses cookies())
│   ├── parsers/
│   │   └── srt.ts                ← SRT → cleanText + stats (parseSRT)
│   ├── platforms.ts              ← PLATFORM_LIMITS, GenerationMode, helper functions
│   ├── i18n.ts                   ← All UI strings (he + en)
│   ├── LangContext.tsx           ← Language provider + useLangContext hook
│   └── utils.ts                  ← cn() helper
├── types/
│   └── client.ts                 ← Client interface; re-exports Platform, GenerationMode from lib/platforms
├── scripts/
│   ├── test-client-actions.mjs  ← DB smoke test (node --env-file=.env.local)
│   └── test-srt-parser.ts       ← SRT parser unit tests (npx tsx)
├── .env.local                    ← Never commit!
├── CLAUDE.md
├── next.config.ts
├── tailwind.config.ts
└── package.json
```

---

## סכמת בסיס הנתונים

### טבלה: `profiles`
מקושרת 1:1 לטבלת `auth.users` של Supabase. נוצרת אוטומטית ע"י trigger.
```sql
id          uuid  (PK, FK → auth.users.id ON DELETE CASCADE)
email       text
full_name   text
created_at  timestamptz
```

### טבלה: `clients`
```sql
id                      uuid        (PK, default gen_random_uuid())
user_id                 uuid        (FK → profiles.id ON DELETE CASCADE)
name                    text        NOT NULL
profession              text        NOT NULL
description             text
tone                    text        NOT NULL DEFAULT 'מקצועי'
language                text        NOT NULL DEFAULT 'he'
is_active               boolean     NOT NULL DEFAULT true
long_form_platforms     text[]      NOT NULL DEFAULT '{"linkedin","facebook","instagram"}'
short_form_platforms    text[]      NOT NULL DEFAULT '{}'
forbidden_words         text[]      NOT NULL DEFAULT '{}'
disclaimer_mode         text        NOT NULL DEFAULT 'none'  CHECK IN ('none','end_only','double')
disclaimer_text_website text        -- הצהרה לבלוג / אתר רשמי
disclaimer_text_social  text        -- הצהרה לרשתות חברתיות
style_memory            text        -- תובנות סגנון מצטברות (Learning Loop)
website_url             text
linkedin_url            text
facebook_url            text
instagram_url           text
youtube_url             text
tiktok_url              text
spotify_url             text
created_at              timestamptz NOT NULL DEFAULT now()
```

**RLS:** משתמש רואה/עורך/מוחק רק שורות שבהן `user_id = auth.uid()`.

### טבלה: `generations`
```sql
id              uuid (PK)
user_id         uuid (FK → profiles.id)
client_id       uuid (FK → clients.id)
generation_mode text        -- "long_form" | "short_form"
srt_filename    text
srt_content     text        -- תוכן קובץ ה-SRT המקורי
platforms       text[]      -- ["linkedin", "facebook", "blog"]
disclaimer_mode text        -- "none" | "end_only" | "double"
status          text        -- "pending", "processing", "done", "error"
error_message   text
created_at      timestamptz
```

### טבלה: `generated_content`
```sql
id                     uuid (PK)
generation_id          uuid (FK → generations.id)
platform               text   -- "linkedin", "facebook", "instagram", "youtube", "tiktok", "spotify", "blog"
content                text   -- התוכן שהופק מה-AI
word_count             int
is_approved            boolean
edited_content         text   -- אחרי עריכה ידנית
final_approved_version text   -- הגרסה הסופית שאושרה (משמשת ל-Learning Loop)
created_at             timestamptz
```

---

## Environment Variables

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# OpenAI
OPENAI_API_KEY=

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## לוגיקות עסקיות מרכזיות

### Generation Mode Logic
- בוחרים `long_form` או `short_form` **בעת ההפקה** (לא ברמת הלקוח)
- כל לקוח מחזיק שתי רשימות: `long_form_platforms` ו-`short_form_platforms`
- ב-GenerateForm: אם רק mode אחד זמין (רשימה לא-ריקה) — auto-select
- אם שניהם זמינים — המשתמש בוחר
- הפלטפורמות המוצגות מסוננות לפי ה-mode הנבחר

### Disclaimer Logic
- `disclaimer_mode = "none"` — אין disclaimer
- `disclaimer_mode = "end_only"` — הדיסקליימר מוסף בסוף הפוסט בלבד
  - לבלוג: `disclaimer_text_website`
  - לרשתות: `disclaimer_text_social`
- `disclaimer_mode = "double"` — **שני disclaimers:**
  1. Disclaimer טבעי ומשולב (לא רשמי) ב-20% הראשונים של הפוסט
  2. Disclaimer רשמי בסוף הפוסט
- Default בהפקה: לפי `client.disclaimer_mode`, ניתן לשנות per-generation
- הלוגיקה תמומש ב-`lib/openai/prompts.ts`

### Forbidden Words
- **רשימה גלובלית** ב-`lib/openai/prompts.ts` — מילים שיווקיות שאסורות תמיד:
  - דוגמאות: "הטוב ביותר", "מומחה מוביל", "מספר אחד", "ללא תחרות", "מובטח"
- **רשימה פר-לקוח** — `clients.forbidden_words` מוסיפה מילים נוספות
- שתי הרשימות מאוחדות ב-runtime ומוזרקות ל-prompt

### Learning Loop (Style Memory)
- לאחר אישור גרסה סופית (`final_approved_version`), ניתן להריץ ניתוח השוואתי
- ה-AI משווה בין `content` המקורי לבין `final_approved_version`
- תובנות הסגנון נשמרות ב-`clients.style_memory` (append, לא replace)
- ב-generations עתידיים, `style_memory` מוזרק ל-system prompt

---

## שלבי הבנייה

### שלב 4 — Generation Flow UI ✅ הושלם
- `lib/parsers/srt.ts` — פרסור SRT לטקסט נקי + סטטיסטיקות
- `lib/platforms.ts` — PLATFORM_LIMITS, GenerationMode, helpers
- `components/generate/GenerateForm.tsx` — זרימה מלאה:
  1. בחירת לקוח (כרטיסים + badge שפה)
  2. העלאת SRT (drag & drop + validation + preview)
  3. בחירת generation mode (auto-select חכם)
  4. בחירת פלטפורמות (מסוננות לפי mode)
  5. בחירת disclaimer mode
  6. כפתור "הפק" (disabled — ממתין לשלב 5)

### שלב 5 — AI Generation Core (הבא)
- `lib/openai/client.ts` — אתחול OpenAI client
- `lib/openai/prompts.ts` — prompt templates לפי פלטפורמה + mode
  - שילוב: srt_content + platform limits + tone + forbidden words + disclaimer + style_memory
- Server Action: `generateContent(params)` — שולח ל-GPT-4o, שומר תוצאות
- יצירת שורות ב-`generations` + `generated_content`
- ה-payload מה-UI: `{ clientId, srtContent, generationMode, selectedPlatforms, disclaimerMode }`

### שלב 6 — Content Editing & Approval
- דף `generate/[id]/page.tsx` — הצגת תוכן מופק לפי פלטפורמה
- עריכה ידנית → שמירה ב-`edited_content`
- אישור סופי → שמירה ב-`final_approved_version`

### שלב 7 — Generation History
- דף `history/page.tsx` — רשימת כל ה-generations
- סינון לפי לקוח / פלטפורמה / תאריך / mode

### שלב 8 — Learning Loop
- Server Action: `learnFromApproval(generationId)`
- משווה `content` מקורי vs `final_approved_version`
- שולח ל-GPT-4o לחילוץ תובנות סגנון
- מעדכן `clients.style_memory` (append)
- **נקודת אימות:** אחרי 2-3 אישורים, ה-AI מפיק תוכן שמשקף את הסגנון המועדף
