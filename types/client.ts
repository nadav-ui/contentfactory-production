import type { Platform, GenerationMode } from "@/lib/platforms";

export type { Platform, GenerationMode };

export type DisclaimerMode = "none" | "end_only" | "double";

export interface Client {
  id: string;
  user_id: string;
  name: string;
  profession: string;
  description: string | null;
  tone: string;
  language: string;
  is_active: boolean;
  long_form_platforms: Platform[];
  short_form_platforms: Platform[];
  forbidden_words: string[];
  disclaimer_mode: DisclaimerMode;
  disclaimer_text_website: string | null;
  disclaimer_text_social: string | null;
  style_memory: string | null;
  style_notes: string | null;
  website_url: string | null;
  linkedin_url: string | null;
  facebook_url: string | null;
  instagram_url: string | null;
  youtube_url: string | null;
  tiktok_url: string | null;
  spotify_url: string | null;
  created_at: string;
}
