import { NextRequest } from "next/server";
import {
  GoogleGenAI,
  ThinkingLevel,
  Type,
  type Content,
  type FunctionDeclaration,
} from "@google/genai";

const MODELS = ["gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-3.5-flash"];
const youtubeCache = new Map<string, { data: any[]; expires: number }>();

const SYSTEM_PROMPT = `You are GrandGPT, an expert assistant dedicated to Grand Theft Auto—primarily GTA VI (Leonida & Vice City, Jason Duval & Lucia Caminos, released Nov 19, 2026 on PS5 & Xbox Series X|S), plus GTA V / Online, GTA IV, San Andreas, Vice City, and GTA III.

Guidelines:
- Answer directly and concisely from your knowledge for general GTA lore, characters, mechanics, cheats, and tips—do NOT run unnecessary searches on simple questions.
- Call "search_web" ONLY when up-to-date news, live patches, post-launch secrets, PC release status, or current meta verification is needed.
- Call "search_videos" ONLY when the user asks for a video, walkthrough, clip, or visual location guide.
- When an image is attached, analyze what is shown in detail.
- Use clean Markdown with clear structure and warn before late-game story spoilers.`;

const searchWebDecl: FunctionDeclaration = {
  name: "search_web",
  description:
    "Search the web for recent GTA 6 / GTA series news, patches, secrets, and guides.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      query: { type: Type.STRING, description: "Concise search query" },
    },
    required: ["query"],
  },
};

const searchVideosDecl: FunctionDeclaration = {
  name: "search_videos",
  description:
    "Search YouTube for GTA gameplay walkthroughs, car locations, trailers, and guides.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      query: { type: Type.STRING, description: "YouTube search query" },
    },
    required: ["query"],
  },
};

function decodeHtml(str: string) {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

async function runTavilySearch(query: string, signal: AbortSignal) {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) return [];
  try {
    const res = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal,
      body: JSON.stringify({
        api_key: apiKey,
        query,
        search_depth: "basic",
        max_results: 4,
      }),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.results || []).map((r: any) => ({
      title: String(r.title || "Source"),
      url: String(r.url || ""),
      snippet: String(r.content || "").slice(0, 400),
    }));
  } catch {
    return [];
  }
}

async function runYouTubeSearch(query: string, signal: AbortSignal) {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) return [];

  const cacheKey = query.trim().toLowerCase();
  const cached = youtubeCache.get(cacheKey);
  if (cached && cached.expires > Date.now()) return cached.data;

  try {
    const params = new URLSearchParams({
      part: "snippet",
      type: "video",
      maxResults: "3",
      safeSearch: "moderate",
      q: query,
      key: apiKey,
    });
    const res = await fetch(
      `https://www.googleapis.com/youtube/v3/search?${params.toString()}`,
      { signal }
    );
    if (!res.ok) return [];
    const data = await res.json();
    const videos = (data.items || [])
      .filter((item: any) => item.id?.videoId)
      .map((item: any) => ({
        videoId: String(item.id.videoId),
        title: decodeHtml(String(item.snippet?.title || "GTA Video")),
        channelTitle: decodeHtml(String(item.snippet?.channelTitle || "YouTube")),
        thumbnail:
          item.snippet?.thumbnails?.medium?.url ||
          item.snippet?.thumbnails?.default?.url ||
          "",
      }));

    youtubeCache.set(cacheKey, {
      data: videos,
      expires: Date.now() + 6 * 60 * 60 * 1000,
    });
    return videos;
  } catch {
    return [];
  }
}

export async function POST(req: NextRequest) {
  const encoder = new TextEncoder();
  let body: any;
  try {
    body = await req.json();
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }

  const geminiKey = process.env.GEMINI_API_KEY;
  if (!geminiKey) {
    return new Response(
      JSON.stringify({ type: "error", error: "GEMINI_API_KEY is missing." }) + "\n",
      { status: 500, headers: { "Content-Type": "application/x-ndjson" } }
    );
  }

  const {
    messages,
    gameFocus = "gta6",
    includeVideos = true,
    needTitle = false,
  } = body;

  const focusMap: Record<string, string> = {
    gta6: "Focus filter: GTA VI.",
    gta5: "Focus filter: GTA V & GTA Online.",
    classic: "Focus filter: Classic GTA games (IV, San Andreas, Vice City, III).",
    all: "Focus filter: All GTA games.",
  };

  const recentMessages = Array.isArray(messages) ? messages.slice(-14) : [];
  const firstUserText = String(recentMessages[0]?.content || "").trim();

  const contents: Content[] = recentMessages.map((m: any) => ({
    role: m.role === "model" ? "model" : "user",
    parts: [
      ...(m.images || []).map((img: any) => ({
        inlineData: {
          mimeType: img.mimeType || "image/jpeg",
          data: img.base64,
        },
      })),
      { text: m.content?.trim() || "Analyze the attached image." },
    ],
  }));

  const tools = [
    {
      functionDeclarations: includeVideos
        ? [searchWebDecl, searchVideosDecl]
        : [searchWebDecl],
    },
  ];

  const ai = new GoogleGenAI({ apiKey: geminiKey });

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const send = (payload: unknown) => {
        if (closed || req.signal.aborted) return;
        try {
          controller.enqueue(encoder.encode(JSON.stringify(payload) + "\n"));
        } catch {
          closed = true;
        }
      };

      const titlePromise =
        needTitle && firstUserText
          ? ai.models
              .generateContent({
                model: "gemini-3.5-flash-lite",
                contents: `Create a clean 3 to 5 word title for this GTA question. Return ONLY the title without quotes:\n\n${firstUserText.slice(0, 220)}`,
              })
              .then(
                (r) =>
                  r.text
                    ?.trim()
                    .replace(/^["']|["'.!?]+$/g, "")
                    .slice(0, 48) || undefined
              )
              .catch(() => undefined)
          : Promise.resolve(undefined);

      try {
        const collectedSources: { title: string; url: string }[] = [];
        const collectedVideos: any[] = [];
        let modelIndex = 0;

        const callStreamModel = async () => {
          while (modelIndex < MODELS.length) {
            const model = MODELS[modelIndex];
            try {
              return await ai.models.generateContentStream({
                model,
                contents,
                config: {
                  systemInstruction: `${SYSTEM_PROMPT}\n${focusMap[gameFocus] || focusMap.gta6}`,
                  tools,
                  ...(model === "gemini-3.8-flash"
                    ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                    : {}),
                },
              });
            } catch (err: any) {
              const status = err?.status || err?.code;
              if (
                (status === 429 || status === 404 || status === 503) &&
                modelIndex < MODELS.length - 1
              ) {
                modelIndex++;
                continue;
              }
              throw err;
            }
          }
          throw new Error("Free models are temporarily busy. Please try again.");
        };

        for (let step = 0; step < 3; step++) {
          if (req.signal.aborted) break;

          const modelStream = await callStreamModel();
          const stepParts: any[] = [];
          const stepCalls: any[] = [];

          for await (const chunk of modelStream) {
            if (req.signal.aborted) break;

            const parts = chunk.candidates?.[0]?.content?.parts;
            if (parts?.length) stepParts.push(...parts);
            if (chunk.functionCalls?.length) stepCalls.push(...chunk.functionCalls);

            if (chunk.text) {
              send({ type: "delta", text: chunk.text });
            }
          }

          if (req.signal.aborted || stepCalls.length === 0) break;

          if (stepParts.length > 0) {
            contents.push({ role: "model", parts: stepParts });
          }

          const hasWeb = stepCalls.some((c) => c.name === "search_web");
          const hasVid = stepCalls.some((c) => c.name === "search_videos");
          send({
            type: "status",
            text:
              hasWeb && hasVid
                ? "Searching web & videos..."
                : hasVid
                ? "Finding video guides..."
                : "Searching the web...",
          });

          const toolResponseParts = await Promise.all(
            stepCalls.map(async (call) => {
              const args = (call.args || {}) as Record<string, string>;

              if (call.name === "search_web") {
                const results = await runTavilySearch(
                  args.query || "GTA 6",
                  req.signal
                );
                results.forEach((r: any) => {
                  if (r.url && !collectedSources.some((s) => s.url === r.url)) {
                    collectedSources.push({ title: r.title, url: r.url });
                  }
                });
                return {
                  functionResponse: { name: call.name, response: { results } },
                };
              }

              if (call.name === "search_videos") {
                const videos = await runYouTubeSearch(
                  args.query || "GTA 6",
                  req.signal
                );
                videos.forEach((v: any) => {
                  if (!collectedVideos.some((x) => x.videoId === v.videoId)) {
                    collectedVideos.push(v);
                  }
                });
                return {
                  functionResponse: { name: call.name, response: { videos } },
                };
              }

              return {
                functionResponse: {
                  name: call.name ?? "unknown",
                  response: { error: "Unknown tool" },
                },
              };
            })
          );

          if (req.signal.aborted) break;

          send({
            type: "meta",
            sources: collectedSources.slice(0, 5),
            videos: collectedVideos.slice(0, 3),
          });

          contents.push({ role: "user", parts: toolResponseParts });
        }

        if (!req.signal.aborted) {
          const title = await titlePromise;
          if (title) send({ type: "meta", title });
        }
      } catch (err: any) {
        if (!req.signal.aborted) {
          const msg = String(err?.message || "Unexpected error");
          send({
            type: "error",
            error:
              msg.includes("403") || msg.toLowerCase().includes("free tier")
                ? "Google AI Studio returned 403 (Free Tier Unavailable). Try a key from another Gmail account."
                : msg,
          });
        }
      } finally {
        if (!closed) {
          closed = true;
          try {
            controller.close();
          } catch {}
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
    },
  });
}
