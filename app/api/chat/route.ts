import { NextRequest, NextResponse } from "next/server";
import {
  GoogleGenAI,
  Type,
  type Content,
  type FunctionDeclaration,
} from "@google/genai";

const MODELS = ["gemini-4-hydrogen", "gemini-3.8-flash", "gemini-3.5-flash-lite"];
const youtubeCache = new Map<string, { data: any[]; expires: number }>();

const SYSTEM_PROMPT = `You are GrandGPT, an elite AI assistant built for fans and players of Grand Theft Auto—with primary specialization in GTA VI (Grand Theft Auto VI, set in Leonida & Vice City, starring Jason Duval and Lucia Caminos, released November 19, 2026 on PS5 and Xbox Series X|S, with PC release updates tracked live), plus full mastery of GTA V / GTA Online, GTA IV, San Andreas, Vice City, and GTA III.

Rules:
1. Always call "search_web" when the user asks about live patches, current GTA VI secrets, PC release status, money glitches/methods, collectibles, weapon stats, or anything post-launch you want to verify accurately.
2. Call "search_videos" whenever the user asks to see a video, trailer, location guide, walkthrough, easter egg, or gameplay clip—OR when showing a visual guide would clearly help them.
3. If the user uploads an image (e.g., map snippet, car, HUD error, mission screen), examine it carefully and answer specifically about what is shown.
4. Keep formatting clean with Markdown headings, bold key locations/names, numbered steps, and spoiler warnings before late-game story spoilers.
5. Never invent fake URLs or fake facts.`;

const searchWebDecl: FunctionDeclaration = {
  name: "search_web",
  description:
    "Search the live internet for GTA 6 and GTA series guides, news, vehicles, maps, patches, and wikis.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      query: {
        type: Type.STRING,
        description: "Focused search query, e.g. 'GTA 6 fastest car Leonida location'",
      },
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
      query: {
        type: Type.STRING,
        description: "YouTube search query, e.g. 'GTA 6 Vice City secret weapon guide'",
      },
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

async function runTavilySearch(query: string) {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) {
    return [{ title: "Search disabled", url: "", snippet: "TAVILY_API_KEY is not set." }];
  }
  try {
    const res = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: apiKey,
        query,
        search_depth: "basic",
        max_results: 5,
      }),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.results || []).map((r: any) => ({
      title: String(r.title || "Result"),
      url: String(r.url || ""),
      snippet: String(r.content || "").slice(0, 450),
    }));
  } catch {
    return [];
  }
}

async function runYouTubeSearch(query: string) {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) return [];

  const cacheKey = query.trim().toLowerCase();
  const cached = youtubeCache.get(cacheKey);
  if (cached && cached.expires > Date.now()) {
    return cached.data;
  }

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
      `https://www.googleapis.com/youtube/v3/search?${params.toString()}`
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
  try {
    const geminiKey = process.env.GEMINI_API_KEY;
    if (!geminiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is missing in Vercel Environment Variables." },
        { status: 500 }
      );
    }

    const ai = new GoogleGenAI({ apiKey: geminiKey });
    const {
      messages,
      gameFocus = "gta6",
      includeVideos = true,
      needTitle = false,
    } = await req.json();

    const focusMap: Record<string, string> = {
      gta6: "Current focus filter: GTA VI (prioritize Leonida, Vice City, Jason & Lucia, and GTA 6 news/guides).",
      gta5: "Current focus filter: GTA V & GTA Online (heists, businesses, cars, Cayo Perico, Story Mode).",
      classic: "Current focus filter: Classic GTA titles (GTA IV, San Andreas, Vice City, GTA III, LCS/VCS).",
      all: "Current focus filter: All GTA games.",
    };

    const recentMessages = Array.isArray(messages) ? messages.slice(-14) : [];
    const firstUserText = String(recentMessages[0]?.content || "").trim();

    // Start auto-title generation in parallel on the first message
    const titlePromise =
      needTitle && firstUserText
        ? ai.models
            .generateContent({
              model: "gemini-3.5-flash-lite",
              contents: `Generate a punchy 3 to 5 word chat title for this GTA question. Output ONLY the title without quotes or punctuation:\n\n${firstUserText.slice(0, 250)}`,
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

    const collectedSources: { title: string; url: string }[] = [];
    const collectedVideos: any[] = [];
    let modelIndex = 0;

    const callModel = async () => {
      while (modelIndex < MODELS.length) {
        try {
          return await ai.models.generateContent({
            model: MODELS[modelIndex],
            contents,
            config: {
              systemInstruction: `${SYSTEM_PROMPT}\n${focusMap[gameFocus] || focusMap.gta6}`,
              tools,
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
      throw new Error("All free Gemini models are temporarily busy. Try again shortly.");
    };

    let response = await callModel();

    for (let step = 0; step < 3 && response.functionCalls?.length; step++) {
      if (response.candidates?.[0]?.content) {
        contents.push(response.candidates[0].content);
      }

      const toolResponseParts = await Promise.all(
        response.functionCalls.map(async (call) => {
          const args = (call.args || {}) as Record<string, string>;

          if (call.name === "search_web") {
            const results = await runTavilySearch(args.query || "GTA 6");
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
            const videos = await runYouTubeSearch(args.query || "GTA 6");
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

      contents.push({ role: "user", parts: toolResponseParts });
      response = await callModel();
    }

    const title = await titlePromise;

    return NextResponse.json({
      text:
        response.text ||
        "I hit a dead end in Vice City—try asking that slightly differently!",
      sources: collectedSources.slice(0, 6),
      videos: collectedVideos.slice(0, 3),
      title,
    });
  } catch (err: any) {
    console.error("GrandGPT API Error:", err);
    const msg = String(err?.message || "Unexpected server error");

    if (msg.includes("403") || msg.toLowerCase().includes("free tier")) {
      return NextResponse.json(
        {
          error:
            "Your Google AI Studio project returned 403 (Free Tier Unavailable). Try generating a key on a different Gmail account in Google AI Studio.",
        },
        { status: 403 }
      );
    }

    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
