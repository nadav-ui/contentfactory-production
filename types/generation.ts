import type { Platform, GenerationMode } from "@/lib/platforms";
import type { DisclaimerMode } from "@/types/client";

export type GenerationStatus =
  | "pending"
  | "processing"
  | "done"
  | "error"
  | "partial_success";

export interface Generation {
  id: string;
  user_id: string;
  client_id: string;
  generation_mode: GenerationMode;
  srt_filename: string | null;
  srt_content: string | null;
  platforms: Platform[];
  disclaimer_mode: DisclaimerMode;
  status: GenerationStatus;
  error_message: string | null;
  created_at: string;
}

export interface GeneratedContent {
  id: string;
  generation_id: string;
  platform: Platform;
  content: string | null;
  word_count: number | null;
  is_approved: boolean;
  edited_content: string | null;
  final_approved_version: string | null;
  created_at: string;
}
