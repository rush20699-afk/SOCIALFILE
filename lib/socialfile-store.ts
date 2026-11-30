import AsyncStorage from "@react-native-async-storage/async-storage";

export type Category = {
  id: string;
  name: string;
  color: string;
  isDefault?: boolean;
};

export type SocialLink = {
  id: string;
  title: string;
  description: string;
  url: string;
  app: string;
  categoryId: string;
  savedAt: string;
};

export type SocialFileData = {
  categories: Category[];
  links: SocialLink[];
};

const STORAGE_KEY = "socialfile.data.v1";

export const APP_OPTIONS = ["Instagram", "YouTube", "TikTok", "X", "Facebook", "LinkedIn", "Other"];

export const APP_COLORS: Record<string, string> = {
  Instagram: "#F05D8B",
  YouTube: "#FF5E69",
  TikTok: "#61E6DB",
  X: "#E3E9FF",
  Facebook: "#6C8BFF",
  LinkedIn: "#55A8FF",
  Other: "#B7A8FF",
};

export const DEFAULT_CATEGORIES: Category[] = [
  { id: "cat-inspiration", name: "Inspiration", color: "#8B7CFF", isDefault: true },
  { id: "cat-watch", name: "Watch later", color: "#52D7C5", isDefault: true },
  { id: "cat-read", name: "Read soon", color: "#F0B86E", isDefault: true },
  { id: "cat-work", name: "Work ideas", color: "#6C8BFF", isDefault: true },
];

export const DEFAULT_LINKS: SocialLink[] = [
  {
    id: "link-aurora",
    title: "The quiet power of a good reference",
    description: "A thoughtful visual essay on collecting ideas without losing your own point of view.",
    url: "https://www.instagram.com/p/aurora-reference",
    app: "Instagram",
    categoryId: "cat-inspiration",
    savedAt: "2026-11-28T09:30:00.000Z",
  },
  {
    id: "link-studio",
    title: "Designing calm digital spaces",
    description: "Notes from a studio talk about rhythm, texture, and interfaces that get out of the way.",
    url: "https://www.youtube.com/watch?v=calm-studio",
    app: "YouTube",
    categoryId: "cat-watch",
    savedAt: "2026-11-27T17:10:00.000Z",
  },
  {
    id: "link-systems",
    title: "A tiny system for better bookmarks",
    description: "A short thread about naming, grouping, and returning to what you save.",
    url: "https://x.com/fieldnotes/status/121212",
    app: "X",
    categoryId: "cat-work",
    savedAt: "2026-11-25T12:40:00.000Z",
  },
  {
    id: "link-ideas",
    title: "Save the idea, not the scroll",
    description: "A useful reminder to capture the reason a post mattered before moving on.",
    url: "https://www.tiktok.com/@ideas/video/909090",
    app: "TikTok",
    categoryId: "cat-read",
    savedAt: "2026-11-22T08:05:00.000Z",
  },
];

export const EMPTY_DATA: SocialFileData = { categories: DEFAULT_CATEGORIES, links: DEFAULT_LINKS };

export async function loadSocialFile(): Promise<SocialFileData> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_DATA;
    const parsed = JSON.parse(raw) as Partial<SocialFileData>;
    return {
      categories: Array.isArray(parsed.categories) && parsed.categories.length ? parsed.categories : DEFAULT_CATEGORIES,
      links: Array.isArray(parsed.links) ? parsed.links : DEFAULT_LINKS,
    };
  } catch {
    return EMPTY_DATA;
  }
}

export async function persistSocialFile(data: SocialFileData) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function categoryForLink(data: SocialFileData, categoryId: string) {
  return data.categories.find((category) => category.id === categoryId)?.name ?? "Unsorted";
}

export function domainFromUrl(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url.replace(/^https?:\/\//, "").split("/")[0];
  }
}

export function formatSavedDate(value: string) {
  const date = new Date(value);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - date.getTime()) / 86_400_000);
  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function detectAppFromUrl(url: string) {
  const value = url.toLowerCase();
  if (value.includes("instagram")) return "Instagram";
  if (value.includes("youtube") || value.includes("youtu.be")) return "YouTube";
  if (value.includes("tiktok")) return "TikTok";
  if (value.includes("twitter") || value.includes("x.com")) return "X";
  if (value.includes("facebook") || value.includes("fb.watch")) return "Facebook";
  if (value.includes("linkedin")) return "LinkedIn";
  return "Other";
}
