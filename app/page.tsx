/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useRef, useState } from "react";
import Dexie, { type Table } from "dexie";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ArrowUp,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Globe,
  ImagePlus,
  Menu,
  MessageSquare,
  Mic,
  MicOff,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Search,
  Square,
  Trash2,
  Video,
  Volume2,
  X,
} from "lucide-react";

type GameFocus = "gta6" | "gta5" | "classic" | "all";

interface VideoResult {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
}

interface WebSource {
  title: string;
  url: string;
}

interface ImageAttachment {
  mimeType: string;
  base64: string;
}

interface ChatMessage {
  id: string;
  chatId: string;
  role: "user" | "model";
  content: string;
  images?: ImageAttachment[];
  videos?: VideoResult[];
  sources?: WebSource[];
  createdAt: number;
}

interface ChatSession {
  id: string;
  title: string;
  gameFocus: GameFocus;
  createdAt: number;
  updatedAt: number;
}

class GrandGPTDB extends Dexie {
  chats!: Table<ChatSession, string>;
  messages!: Table<ChatMessage, string>;

  constructor() {
    super("grandgpt_db");
    this.version(1).stores({
      chats: "id, updatedAt",
      messages: "id, chatId, createdAt",
    });
  }
}

let _db: GrandGPTDB | null = null;
function getDB() {
  if (!_db) _db = new GrandGPTDB();
  return _db;
}

async function compressImage(
  file: File,
  maxWidth = 1024
): Promise<ImageAttachment> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxWidth / img.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas unavailable"));
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
      resolve({ mimeType: "image/jpeg", base64: dataUrl.split(",")[1] });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to read image"));
    };
    img.src = url;
  });
}

function GrandMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      className={className}
      aria-label="GrandGPT"
    >
      <defs>
        <linearGradient id="viceSunset" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="50%" stopColor="#F43F5E" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
      </defs>
      <rect
        width="64"
        height="64"
        rx="16"
        fill="#13131B"
        stroke="rgba(255,255,255,0.12)"
        strokeWidth="2"
      />
      <rect x="12" y="46" width="40" height="3" rx="1.5" fill="url(#viceSunset)" />
      <text
        x="32"
        y="39"
        textAnchor="middle"
        fontFamily="Impact, Arial Black, sans-serif"
        fontSize="29"
        letterSpacing="1"
        fill="#FFFFFF"
      >
        VI
      </text>
    </svg>
  );
}

function VideoCard({ video }: { video: VideoResult }) {
  const [playing, setPlaying] = useState(false);

  if (playing) {
    return (
      <div className="overflow-hidden rounded-xl border border-white/15 bg-black">
        <div className="aspect-video w-full">
          <iframe
            className="h-full w-full"
            src={`https://www.youtube-nocookie.com/embed/${video.videoId}?autoplay=1`}
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
        <div className="flex items-center justify-between gap-2 bg-[#14141D] px-3 py-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-zinc-100">{video.title}</p>
            <p className="truncate text-[11px] text-zinc-400">{video.channelTitle}</p>
          </div>
          <a
            href={`https://www.youtube.com/watch?v=${video.videoId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 text-[11px] text-sky-400 hover:underline"
          >
            YouTube
          </a>
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      className="group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#12121A] text-left transition hover:border-white/25"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-black">
        {video.thumbnail && (
          <img
            src={video.thumbnail}
            alt={video.title}
            className="h-full w-full object-cover opacity-90 transition duration-300 group-hover:scale-105 group-hover:opacity-100"
          />
        )}
        <div className="absolute inset-0 flex items-center justify-center bg-black/30 transition group-hover:bg-black/15">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-zinc-950 shadow-lg transition group-hover:scale-110">
            <Play className="ml-0.5 h-4 w-4 fill-current" />
          </span>
        </div>
      </div>
      <div className="p-2.5">
        <p className="line-clamp-2 text-xs font-medium leading-snug text-zinc-100">
          {video.title}
        </p>
        <p className="mt-1 truncate text-[11px] text-zinc-400">
          {video.channelTitle}
        </p>
      </div>
    </button>
  );
}

const GAME_MODES: { id: GameFocus; label: string }[] = [
  { id: "gta6", label: "GTA VI" },
  { id: "gta5", label: "GTA V" },
  { id: "classic", label: "Classic" },
  { id: "all", label: "All" },
];

const STARTER_PROMPTS = [
  "Best early-game money methods in GTA VI",
  "Show me videos of fast cars and secret locations in GTA 6",
  "Latest updates on GTA 6 PC release",
  "Compare Vice City in GTA VI vs the original Vice City",
];

export default function GrandGPTPage() {
  const [chats, setChats] = useState<ChatSession[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [gameFocus, setGameFocus] = useState<GameFocus>("gta6");
  const [includeVideos, setIncludeVideos] = useState(true);

  const [input, setInput] = useState("");
  const [pendingImages, setPendingImages] = useState<ImageAttachment[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [chatSearch, setChatSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<any>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(console.error);
    }
    getDB()
      .chats.orderBy("updatedAt")
      .reverse()
      .toArray()
      .then((list) => setChats(list))
      .catch(console.error);

    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, statusText]);

  const refreshChats = async () => {
    const list = await getDB().chats.orderBy("updatedAt").reverse().toArray();
    setChats(list);
  };

  const loadChat = async (id: string) => {
    if (loading) return;
    setErrorMsg(null);
    setActiveChatId(id);
    const chat = await getDB().chats.get(id);
    if (chat) setGameFocus(chat.gameFocus);
    const msgs = await getDB()
      .messages.where("chatId")
      .equals(id)
      .sortBy("createdAt");
    setMessages(msgs);
  };

  const startNewChat = () => {
    abortRef.current?.abort();
    setLoading(false);
    setStatusText("");
    setActiveChatId(null);
    setMessages([]);
    setPendingImages([]);
    setErrorMsg(null);
  };

  const commitRename = async (id: string) => {
    const trimmed = editText.trim();
    if (trimmed) {
      await getDB().chats.update(id, { title: trimmed, updatedAt: Date.now() });
      await refreshChats();
    }
    setEditingId(null);
  };

  const handleDeleteChat = async (id: string) => {
    await getDB().messages.where("chatId").equals(id).delete();
    await getDB().chats.delete(id);
    if (activeChatId === id) startNewChat();
    await refreshChats();
  };

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const handleFiles = async (files: FileList | File[]) => {
    const arr = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (!arr.length) return;
    const slice = arr.slice(0, Math.max(0, 3 - pendingImages.length));
    try {
      const compressed = await Promise.all(slice.map((f) => compressImage(f)));
      setPendingImages((prev) => [...prev, ...compressed]);
    } catch {
      setErrorMsg("Could not process one of the selected images.");
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const files: File[] = [];
    for (const item of Array.from(items)) {
      if (item.type.startsWith("image/")) {
        const f = item.getAsFile();
        if (f) files.push(f);
      }
    }
    if (files.length) {
      e.preventDefault();
      handleFiles(files);
    }
  };

  const toggleVoice = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    const SpeechRec =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setErrorMsg("Voice input is not supported in this browser.");
      return;
    }
    const rec = new SpeechRec();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const speakText = (text: string) => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text.replace(/[#*`_\[\]]/g, ""));
    utter.rate = 1.02;
    window.speechSynthesis.speak(utter);
  };

  const copyMessage = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const stopGeneration = () => {
    abortRef.current?.abort();
  };

  const runAssistantStream = async (
    chatId: string,
    historyToSend: ChatMessage[],
    needTitle: boolean
  ) => {
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setStatusText("Thinking...");
    setErrorMsg(null);

    const aiMsgId = crypto.randomUUID();
    let streamedText = "";
    let sources: WebSource[] | undefined;
    let videos: VideoResult[] | undefined;

    const placeholderMsg: ChatMessage = {
      id: aiMsgId,
      chatId,
      role: "model",
      content: "",
      createdAt: Date.now(),
    };

    setMessages([...historyToSend, placeholderMsg]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          gameFocus,
          includeVideos,
          needTitle,
          messages: historyToSend.map((m) => ({
            role: m.role,
            content: m.content,
            images: m.images,
          })),
        }),
      });

      if (!res.ok || !res.body) {
        const errText = await res.text();
        throw new Error(errText || "Failed to connect to GrandGPT.");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.trim()) continue;
          let evt: any;
          try {
            evt = JSON.parse(line);
          } catch {
            continue;
          }

          if (evt.type === "status") {
            setStatusText(evt.text || "");
          } else if (evt.type === "delta" && evt.text) {
            setStatusText("");
            streamedText += evt.text;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === aiMsgId ? { ...m, content: streamedText } : m
              )
            );
          } else if (evt.type === "meta") {
            if (evt.sources) sources = evt.sources;
            if (evt.videos) videos = evt.videos;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === aiMsgId
                  ? { ...m, sources: sources ?? m.sources, videos: videos ?? m.videos }
                  : m
              )
            );
            if (evt.title) {
              await getDB().chats.update(chatId, { title: evt.title });
              await refreshChats();
            }
          } else if (evt.type === "error") {
            throw new Error(evt.error || "Generation failed.");
          }
        }
      }
    } catch (err: any) {
      if (err?.name !== "AbortError") {
        setErrorMsg(err?.message || "Something went wrong.");
      }
    } finally {
      abortRef.current = null;
      setLoading(false);
      setStatusText("");

      if (streamedText.trim() || sources?.length || videos?.length) {
        const finalMsg: ChatMessage = {
          id: aiMsgId,
          chatId,
          role: "model",
          content: streamedText || "Generation stopped.",
          sources,
          videos,
          createdAt: Date.now(),
        };
        await getDB().messages.put(finalMsg);
        await getDB().chats.update(chatId, { updatedAt: Date.now() });
        await refreshChats();
      } else {
        setMessages((prev) => prev.filter((m) => m.id !== aiMsgId));
      }
    }
  };

  const sendMessage = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if ((!text && pendingImages.length === 0) || loading) return;

    let chatId = activeChatId;
    const isFirstTurn = !chatId;

    if (!chatId) {
      chatId = crypto.randomUUID();
      await getDB().chats.add({
        id: chatId,
        title: text.slice(0, 36) || "Image Analysis",
        gameFocus,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      setActiveChatId(chatId);
      await refreshChats();
    } else {
      await getDB().chats.update(chatId, { updatedAt: Date.now(), gameFocus });
    }

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      chatId,
      role: "user",
      content: text,
      images: pendingImages.length ? [...pendingImages] : undefined,
      createdAt: Date.now(),
    };

    const nextHistory = [...messages, userMsg];
    setInput("");
    setPendingImages([]);
    await getDB().messages.add(userMsg);

    await runAssistantStream(
      chatId,
      nextHistory,
      isFirstTurn && Boolean(text)
    );
  };

  const regenerateLast = async () => {
    if (loading || messages.length < 2 || !activeChatId) return;
    const last = messages[messages.length - 1];
    if (last.role !== "model") return;

    await getDB().messages.delete(last.id);
    const trimmed = messages.slice(0, -1);
    await runAssistantStream(activeChatId, trimmed, false);
  };

  const filteredChats = chats.filter((c) =>
    c.title.toLowerCase().includes(chatSearch.toLowerCase())
  );

  return (
    <div className="flex h-dvh overflow-hidden bg-[#0A0A0F] text-zinc-100">
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/70 backdrop-blur-xs md:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-white/[0.07] bg-[#0F0F16] transition-transform duration-200 md:static md:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <GrandMark className="h-7 w-7" />
            <span className="font-display text-xl tracking-wide text-white">
              GRAND<span className="text-rose-400">GPT</span>
            </span>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-zinc-400 hover:bg-white/5 hover:text-white md:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-3 pb-3">
          <button
            onClick={() => {
              startNewChat();
              setSidebarOpen(false);
            }}
            className="flex w-full items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-white transition hover:bg-white/[0.08]"
          >
            <Plus className="h-4 w-4 text-rose-400" />
            New chat
          </button>

          <div className="relative mt-2.5">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-500" />
            <input
              type="text"
              value={chatSearch}
              onChange={(e) => setChatSearch(e.target.value)}
              placeholder="Search chats..."
              className="w-full rounded-lg border border-white/[0.07] bg-[#0A0A0F] py-2 pl-8 pr-3 text-xs text-zinc-200 placeholder-zinc-500 outline-none focus:border-white/20"
            />
          </div>
        </div>

        <div className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-4">
          {filteredChats.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-zinc-500">
              {chats.length === 0 ? "No chats yet" : "No matches"}
            </p>
          ) : (
            filteredChats.map((chat) => {
              const active = chat.id === activeChatId;
              return (
                <div
                  key={chat.id}
                  onClick={() => {
                    if (editingId !== chat.id) {
                      loadChat(chat.id);
                      setSidebarOpen(false);
                    }
                  }}
                  className={`group flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs transition ${
                    active
                      ? "bg-white/[0.08] text-white"
                      : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <MessageSquare className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                    {editingId === chat.id ? (
                      <div
                        className="flex flex-1 items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          autoFocus
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") commitRename(chat.id);
                            if (e.key === "Escape") setEditingId(null);
                          }}
                          className="w-full rounded bg-[#0A0A0F] px-2 py-0.5 text-xs text-white outline-none ring-1 ring-white/25"
                        />
                        <button
                          onClick={() => commitRename(chat.id)}
                          className="p-0.5 text-sky-400"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <p className="truncate font-medium">{chat.title}</p>
                    )}
                  </div>

                  {editingId !== chat.id && (
                    <div className="flex shrink-0 items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingId(chat.id);
                          setEditText(chat.title);
                        }}
                        className="rounded p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteChat(chat.id);
                        }}
                        className="rounded p-1 text-zinc-400 hover:bg-rose-500/15 hover:text-rose-400"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="border-t border-white/[0.07] p-3">
          {installPrompt && (
            <button
              onClick={handleInstallApp}
              className="mb-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-white/[0.08]"
            >
              <Download className="h-3.5 w-3.5" />
              Install App
            </button>
          )}
          <p className="text-center text-[11px] text-zinc-500">
            Stored locally on device
          </p>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="flex items-center justify-between gap-2 border-b border-white/[0.07] bg-[#0A0A0F]/90 px-3 py-2.5 backdrop-blur-md sm:px-5">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/5 hover:text-white md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#111118] p-0.5">
              {GAME_MODES.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setGameFocus(m.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                    gameFocus === m.id
                      ? "bg-white/10 text-white"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => setIncludeVideos((v) => !v)}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
              includeVideos
                ? "border-white/15 bg-white/[0.06] text-zinc-100"
                : "border-transparent text-zinc-500 hover:text-zinc-300"
            }`}
          >
            <Video className="h-3.5 w-3.5 text-rose-400" />
            <span>Videos</span>
          </button>
        </header>

        {/* Chat Stream */}
        <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
          <div className="mx-auto max-w-2xl space-y-6">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center pt-10 text-center sm:pt-20">
                <GrandMark className="mb-5 h-14 w-14 shadow-xl" />
                <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                  Ask anything about GTA VI
                </h2>
                <p className="mt-2 max-w-md text-sm text-zinc-400">
                  Live web lookup, video guides, and screenshot analysis for Leonida
                  and classic GTA titles.
                </p>

                <div className="mt-8 grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
                  {STARTER_PROMPTS.map((p) => (
                    <button
                      key={p}
                      onClick={() => sendMessage(p)}
                      className="group flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#111118] px-4 py-3 text-left text-xs text-zinc-300 transition hover:border-white/20 hover:bg-[#161620] hover:text-white"
                    >
                      <span className="line-clamp-2">{p}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-zinc-500 transition group-hover:text-white" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg, idx) => {
                const isUser = msg.role === "user";
                const isLastAI = !isUser && idx === messages.length - 1;

                if (isUser) {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[85%] rounded-2xl border border-white/[0.08] bg-[#1B1B26] px-4 py-2.5 text-sm text-zinc-100">
                        {msg.images && msg.images.length > 0 && (
                          <div className="mb-2 flex flex-wrap gap-2">
                            {msg.images.map((img, i) => (
                              <img
                                key={i}
                                src={`data:${img.mimeType};base64,${img.base64}`}
                                alt="Attachment"
                                className="max-h-48 rounded-lg border border-white/10 object-cover"
                              />
                            ))}
                          </div>
                        )}
                        {msg.content && (
                          <p className="whitespace-pre-wrap leading-relaxed">
                            {msg.content}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className="group flex items-start gap-3.5">
                    <GrandMark className="mt-0.5 h-7 w-7 shrink-0" />
                    <div className="min-w-0 flex-1">
                      {isLastAI && loading && statusText && (
                        <div className="mb-2 flex items-center gap-2 text-xs text-zinc-400">
                          <span className="h-2 w-2 animate-pulse rounded-full bg-rose-400" />
                          <span>{statusText}</span>
                        </div>
                      )}

                      {msg.content && (
                        <div className="vice-markdown text-[15px]">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {msg.content}
                          </ReactMarkdown>
                        </div>
                      )}

                      {msg.videos && msg.videos.length > 0 && (
                        <div className="mt-4">
                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                            {msg.videos.map((v) => (
                              <VideoCard key={v.videoId} video={v} />
                            ))}
                          </div>
                        </div>
                      )}

                      {msg.sources && msg.sources.length > 0 && (
                        <div className="mt-3 flex flex-wrap items-center gap-1.5">
                          <Globe className="mr-0.5 h-3.5 w-3.5 text-zinc-500" />
                          {msg.sources.map((s, i) => (
                            <a
                              key={i}
                              href={s.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="max-w-[210px] truncate rounded-md border border-white/[0.08] bg-[#12121A] px-2 py-0.5 text-[11px] text-zinc-300 transition hover:border-white/25 hover:text-white"
                            >
                              {s.title}
                            </a>
                          ))}
                        </div>
                      )}

                      {(!loading || !isLastAI) && msg.content && (
                        <div className="mt-2.5 flex items-center gap-1 text-zinc-500">
                          <button
                            onClick={() => copyMessage(msg.id, msg.content)}
                            className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] hover:bg-white/[0.06] hover:text-zinc-200"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-sky-400" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                Copy
                              </>
                            )}
                          </button>
                          <button
                            onClick={() => speakText(msg.content)}
                            className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] hover:bg-white/[0.06] hover:text-zinc-200"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                            Read
                          </button>
                          {isLastAI && (
                            <button
                              onClick={regenerateLast}
                              className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] hover:bg-white/[0.06] hover:text-zinc-200"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Retry
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {errorMsg && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-xs text-rose-200">
                {errorMsg}
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        </main>

        {/* Composer */}
        <footer className="bg-[#0A0A0F] px-3 pb-4 pt-2 sm:px-6">
          <div className="mx-auto max-w-2xl">
            {pendingImages.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-2">
                {pendingImages.map((img, i) => (
                  <div key={i} className="relative">
                    <img
                      src={`data:${img.mimeType};base64,${img.base64}`}
                      alt="Preview"
                      className="h-14 w-14 rounded-lg border border-white/15 object-cover"
                    />
                    <button
                      onClick={() =>
                        setPendingImages((prev) => prev.filter((_, idx) => idx !== i))
                      }
                      className="absolute -right-1.5 -top-1.5 rounded-full bg-zinc-800 p-0.5 text-white ring-1 ring-white/20"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-end gap-1.5 rounded-2xl border border-white/10 bg-[#13131B] p-2 transition focus-within:border-white/25">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files) handleFiles(e.target.files);
                  e.target.value = "";
                }}
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Attach image"
                className="rounded-xl p-2 text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100"
              >
                <ImagePlus className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={toggleVoice}
                title="Voice input"
                className={`rounded-xl p-2 transition ${
                  listening
                    ? "bg-rose-500/20 text-rose-400"
                    : "text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100"
                }`}
              >
                {listening ? (
                  <MicOff className="h-4 w-4" />
                ) : (
                  <Mic className="h-4 w-4" />
                )}
              </button>

              <textarea
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onPaste={handlePaste}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    if (!loading) sendMessage();
                  }
                }}
                placeholder="Message GrandGPT..."
                className="max-h-36 flex-1 resize-none bg-transparent py-1.5 text-sm text-zinc-100 placeholder-zinc-500 outline-none"
              />

              {loading ? (
                <button
                  type="button"
                  onClick={stopGeneration}
                  title="Stop generating"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-zinc-950 transition hover:bg-zinc-200"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!input.trim() && pendingImages.length === 0}
                  onClick={() => sendMessage()}
                  title="Send"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-zinc-950 transition hover:bg-zinc-200 disabled:bg-white/15 disabled:text-zinc-500"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
