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

export const DEFAULT_LINKS: SocialLink[] = [];

const PRESEEDED_LINK_IDS = new Set(["link-aurora", "link-studio", "link-systems", "link-ideas"]);

export const EMPTY_DATA: SocialFileData = { categories: DEFAULT_CATEGORIES, links: DEFAULT_LINKS };

export async function loadSocialFile(): Promise<SocialFileData> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_DATA;
    const parsed = JSON.parse(raw) as Partial<SocialFileData>;
    return {
      categories: Array.isArray(parsed.categories) && parsed.categories.length ? parsed.categories : DEFAULT_CATEGORIES,
      links: Array.isArray(parsed.links) ? parsed.links.filter((link) => !PRESEEDED_LINK_IDS.has(link.id)) : DEFAULT_LINKS,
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
