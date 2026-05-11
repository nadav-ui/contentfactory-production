export type DisclaimerMode = "none" | "end_only" | "double";

export type Platform = "linkedin" | "facebook" | "instagram" | "blog";

export interface Client {
  id: string;
  user_id: string;
  name: string;
  profession: string;
  description: string | null;
  tone: string;
  language: string;
  is_active: boolean;
  enabled_platforms: Platform[];
  forbidden_words: string[];
  disclaimer_mode: DisclaimerMode;
  disclaimer_text: string | null;
  style_memory: string | null;
  created_at: string;
}

export interface ClientFormData {
  name: string;
  profession: string;
  description?: string;
  tone: string;
  language: string;
  is_active: boolean;
  enabled_platforms: Platform[];
  forbidden_words: string[];
  disclaimer_mode: DisclaimerMode;
  disclaimer_text?: string;
}
