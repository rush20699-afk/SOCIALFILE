import { createTRPCClient } from "@/lib/trpc";

const client = createTRPCClient();

export function enrichLink(input: {
  url: string;
  sharedText?: string;
  titleHint?: string;
  categories: Array<{ id: string; name: string }>;
}) {
  return client.ai.enrich.mutate(input);
}

export function searchLinks(input: {
  query: string;
  links: Array<{
    id: string;
    title: string;
    description: string;
    url: string;
    app: string;
    category: string;
  }>;
}) {
  return client.ai.search.mutate(input);
}
