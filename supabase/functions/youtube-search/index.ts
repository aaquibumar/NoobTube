
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get("YOUTUBE_API_KEY");

    if (!apiKey) {
      throw new Error("YouTube API key is not configured.");
    }

    const requestUrl = new URL(req.url);

    const query = requestUrl.searchParams.get("q") || "";
    const categoryId = requestUrl.searchParams.get("categoryId");
    const pageToken = requestUrl.searchParams.get("pageToken");
    const order = requestUrl.searchParams.get("order") || "relevance";

    const requestedLimit = Number(
      requestUrl.searchParams.get("maxResults") || "20"
    );

    const maxResults = Math.min(
      Math.max(requestedLimit, 1),
      50
    );

    const allowedOrders = [
      "date",
      "rating",
      "relevance",
      "title",
      "viewCount",
    ];

    const safeOrder = allowedOrders.includes(order)
      ? order
      : "relevance";

    const params = new URLSearchParams({
      part: "snippet",
      type: "video",
      maxResults: String(maxResults),
      order: safeOrder,
      safeSearch: "moderate",
      videoEmbeddable: "true",
      regionCode: "IN",
      key: apiKey,
    });

    if (query.trim()) {
      params.set("q", query.trim());
    }

    if (categoryId) {
      params.set("videoCategoryId", categoryId);
    }

    if (pageToken) {
      params.set("pageToken", pageToken);
    }

    const youtubeResponse = await fetch(
      `https://www.googleapis.com/youtube/v3/search?${params.toString()}`
    );

    const youtubeData = await youtubeResponse.json();

    if (!youtubeResponse.ok) {
      console.error("YouTube API error:", youtubeData);

      return new Response(
        JSON.stringify({
          error:
            youtubeData.error?.message ||
            "YouTube search request failed.",
        }),
        {
          status: youtubeResponse.status,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    return new Response(JSON.stringify(youtubeData), {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    console.error("Search function error:", error);

    return new Response(
      JSON.stringify({
        error:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred.",
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});
