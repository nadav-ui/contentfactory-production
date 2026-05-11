export type Platform =
  | "linkedin"
  | "facebook"
  | "instagram"
  | "youtube"
  | "tiktok"
  | "spotify"
  | "blog";

export type GenerationMode = "long_form" | "short_form";

export type LengthUnit = "words" | "chars";

export interface PlatformLimit {
  maxLength: number;
  unit: LengthUnit;
  htmlAllowed: boolean;
}

export interface PlatformConfig {
  long_form: PlatformLimit | null;
  short_form: PlatformLimit | null;
}

export const PLATFORM_LIMITS: Record<Platform, PlatformConfig> = {
  blog: {
    long_form: { maxLength: 1500, unit: "words", htmlAllowed: true },
    short_form: null,
  },
  linkedin: {
    long_form: { maxLength: 500, unit: "words", htmlAllowed: false },
    short_form: null,
  },
  facebook: {
    long_form: { maxLength: 500, unit: "words", htmlAllowed: false },
    short_form: { maxLength: 0, unit: "words", htmlAllowed: false },
  },
  instagram: {
    long_form: { maxLength: 1100, unit: "chars", htmlAllowed: false },
    short_form: { maxLength: 0, unit: "words", htmlAllowed: false },
  },
  youtube: {
    long_form: { maxLength: 4000, unit: "chars", htmlAllowed: false },
    short_form: { maxLength: 0, unit: "words", htmlAllowed: false },
  },
  tiktok: {
    long_form: { maxLength: 50, unit: "words", htmlAllowed: false },
    short_form: { maxLength: 0, unit: "words", htmlAllowed: false },
  },
  spotify: {
    long_form: { maxLength: 300, unit: "words", htmlAllowed: true },
    short_form: null,
  },
};

export function isPlatformAvailable(
  platform: Platform,
  mode: GenerationMode
): boolean {
  return PLATFORM_LIMITS[platform][mode] !== null;
}

export function getPlatformsForMode(mode: GenerationMode): Platform[] {
  return (Object.keys(PLATFORM_LIMITS) as Platform[]).filter(
    (p) => PLATFORM_LIMITS[p][mode] !== null
  );
}

export function getPlatformLimit(
  platform: Platform,
  mode: GenerationMode
): PlatformLimit | null {
  return PLATFORM_LIMITS[platform][mode];
}
