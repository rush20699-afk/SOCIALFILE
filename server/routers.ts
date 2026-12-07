import {
  getSessionCookieName,
  getSessionCookieOptions,
} from "./_core/cookies";
import { invokeLLM } from "./_core/llm";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { z } from "zod";

const AI_MODEL = "gemini-3.5-flash-lite";

function messageText(content: unknown) {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content
    .map((part) => (part && typeof part === "object" && "text" in part ? String(part.text) : ""))
    .join("\n");
}

function parseJson<T>(content: unknown): T {
  const text = messageText(content)
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(text) as T;
  } catch {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start >= 0 && end > start) return JSON.parse(text.slice(start, end + 1)) as T;
    throw new Error("AI returned an unreadable response");
  }
}

function platformFromUrl(url: string) {
  const value = url.toLowerCase();
  if (value.includes("instagram")) return "Instagram";
  if (value.includes("youtube") || value.includes("youtu.be")) return "YouTube";
  if (value.includes("tiktok")) return "TikTok";
  if (value.includes("twitter") || value.includes("x.com")) return "X";
  if (value.includes("facebook") || value.includes("fb.watch")) return "Facebook";
  if (value.includes("linkedin")) return "LinkedIn";
  return "Other";
}

const categoryInput = z.array(z.object({ id: z.string(), name: z.string() })).max(40);
const linkInput = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  url: z.string(),
  app: z.string(),
  category: z.string(),
});

export const appRouter = router({
  // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  ai: router({
    enrich: publicProcedure
      .input(
        z.object({
          url: z.string().url(),
          sharedText: z.string().max(1200).optional(),
          titleHint: z.string().max(240).optional(),
          categories: categoryInput,
        }),
      )
      .mutation(async ({ input }) => {
        const platform = platformFromUrl(input.url);
        const categoryNames = input.categories.map((category) => category.name).join(", ");
        const response = await invokeLLM({
          model: AI_MODEL,
          maxTokens: 500,
          messages: [
            {
              role: "system",
              content:
                "You organize saved social links. Return JSON only with title, description, platform, categoryName, and confidence. Create a clear human title of 4-10 words and a useful one-sentence description. Use only the URL, shared text, and title hint; never invent facts, names, quotes, or claims that are not supported. Choose categoryName from the provided category list exactly when possible. platform should be the source app inferred from the URL.",
            },
            {
              role: "user",
              content: JSON.stringify({
                url: input.url,
                detectedPlatform: platform,
                sharedText: input.sharedText ?? "",
                titleHint: input.titleHint ?? "",
                categories: categoryNames,
              }),
            },
          ],
        });
        const raw = parseJson<Partial<{ title: string; description: string; platform: string; categoryName: string; confidence: number }>>(response.choices[0]?.message?.content);
        const category = input.categories.find((item) => item.name.toLowerCase() === raw.categoryName?.trim().toLowerCase()) ?? input.categories[0];
        return {
          title: raw.title?.trim() || input.titleHint?.trim() || `${platform} link`,
          description: raw.description?.trim() || `Saved from ${platform}.`,
          platform: raw.platform?.trim() || platform,
          categoryId: category?.id ?? "",
          categoryName: category?.name ?? "",
          confidence: typeof raw.confidence === "number" ? Math.max(0, Math.min(1, raw.confidence)) : 0.7,
        };
      }),
    search: publicProcedure
      .input(z.object({ query: z.string().min(1).max(240), links: z.array(linkInput).max(120) }))
      .mutation(async ({ input }) => {
        if (!input.links.length) return { rankedIds: [], summary: "No saved links yet." };
        const response = await invokeLLM({
          model: AI_MODEL,
          maxTokens: 600,
          messages: [
            {
              role: "system",
              content:
                "You are a precise search assistant for a personal saved-link library. Return JSON only with rankedIds and summary. Rank only IDs from the supplied list by semantic relevance to the user's request. Do not invent IDs. Put the best match first. The summary should be one short sentence explaining the interpretation of the query.",
            },
            { role: "user", content: JSON.stringify({ query: input.query, links: input.links }) },
          ],
        });
        const raw = parseJson<Partial<{ rankedIds: string[]; summary: string }>>(response.choices[0]?.message?.content);
        const validIds = new Set(input.links.map((link) => link.id));
        const rankedIds = Array.isArray(raw.rankedIds) ? raw.rankedIds.filter((id): id is string => typeof id === "string" && validIds.has(id)) : [];
        return { rankedIds, summary: raw.summary?.trim() || `Showing the most relevant matches for “${input.query}”.` };
      }),
  }),
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(getSessionCookieName(ctx.req), {
        ...cookieOptions,
        maxAge: -1,
      });
      return {
        success: true,
      } as const;
    }),
  }),

  // TODO: add feature routers here, e.g.
  // todo: router({
  //   list: protectedProcedure.query(({ ctx }) =>
  //     db.getUserTodos(ctx.user.id)
  //   ),
  // }),
});

export type AppRouter = typeof appRouter;
