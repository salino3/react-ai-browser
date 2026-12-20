import { VITE_FIRECRAWL_API_KEY } from "../constants";

export interface SearchResult {
  title: string;
  link: string;
  snippet: string;
}

interface FirecrawlWebResult {
  title?: string;
  url?: string;
  description?: string;
}

interface FirecrawlResponse {
  success?: boolean;
  data?: {
    web?: FirecrawlWebResult[];
  };
  error?: string;
}

// Search the web through Firecrawl and return only the small part the AI needs.
export async function searchWeb(query: string): Promise<SearchResult[]> {
  const apiKey = VITE_FIRECRAWL_API_KEY;

  if (!apiKey) {
    throw new Error("Missing VITE_FIRECRAWL_API_KEY in .env");
  }

  const response = await fetch("https://api.firecrawl.dev/v2/search", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query,
      limit: 5,
      country: "IT",
      highlights: false,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Firecrawl error (${response.status}): ${errText}`);
  }

  const data = (await response.json()) as FirecrawlResponse;

  if (!data.success) {
    throw new Error(`Firecrawl error: ${data.error || "search failed"}`);
  }

  const results: SearchResult[] = [];

  for (const item of data.data?.web ?? []) {
    if (!item.title || !item.url) continue;

    results.push({
      title: item.title,
      link: item.url,
      snippet: item.description || "",
    });
  }

  return results.slice(0, 5);
}
