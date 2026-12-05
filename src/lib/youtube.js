
import { supabase } from "./supabase";

export async function searchYouTube({
  query = "",
  categoryId,
  pageToken,
  order = "relevance",
  maxResults = 20,
} = {}) {
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) throw sessionError;

  if (!session) {
    throw new Error("Please sign in to search YouTube.");
  }

  const params = new URLSearchParams({
    q: query,
    order,
    maxResults: String(maxResults),
  });

  if (categoryId) params.set("categoryId", categoryId);
  if (pageToken) params.set("pageToken", pageToken);

  const response = await fetch(
    `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/youtube-search?${params}`,
    {
      headers: {
        apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${session.access_token}`,
      },
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "YouTube search failed.");
  }

  return data;
}
