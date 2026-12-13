/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useRef, useState } from "react";
import Dexie, { type Table } from "dexie";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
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
  Send,
  Sparkles,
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

function GrandLogo({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      className={className}
      aria-label="GrandGPT Logo"
    >
      <defs>
        <linearGradient id="vBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#14072B" />
          <stop offset="55%" stopColor="#300B45" />
          <stop offset="100%" stopColor="#090514" />
        </linearGradient>
        <linearGradient id="sGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFD166" />
          <stop offset="45%" stopColor="#FF5E7E" />
          <stop offset="100%" stopColor="#FF2E93" />
        </linearGradient>
        <linearGradient id="cNeon" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#00F0FF" />
          <stop offset="100%" stopColor="#FF2E93" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="108" fill="url(#vBg)" />
      <rect
        x="10"
        y="10"
        width="492"
        height="492"
        rx="100"
        fill="none"
        stroke="url(#cNeon)"
        strokeWidth="8"
      />
      <circle cx="256" cy="220" r="135" fill="url(#sGrad)" />
      <rect x="115" y="255" width="282" height="10" fill="#14072B" />
      <rect x="115" y="280" width="282" height="14" fill="#14072B" />
      <rect x="115" y="310" width="282" height="18" fill="#14072B" />
      <g fill="#090514">
        <path d="M168 355 Q190 250 175 165 L192 165 Q208 250 192 355 Z" />
        <path d="M182 168 Q125 135 90 170 Q135 160 182 175 Z" />
        <path d="M184 166 Q140 105 110 120 Q150 135 184 170 Z" />
        <path d="M186 165 Q230 110 265 130 Q220 138 186 172 Z" />
        <path d="M188 170 Q245 155 275 190 Q225 178 188 178 Z" />
      </g>
      <text
        x="295"
        y="255"
        textAnchor="middle"
        fontFamily="Impact, Arial Black, sans-serif"
        fontSize="145"
        fontWeight="900"
        fill="#FFFFFF"
        stroke="#090514"
        strokeWidth="10"
      >
        VI
      </text>
      <rect
        x="86"
        y="365"
        width="340"
        height="72"
        rx="18"
        fill="#090514"
        stroke="#00F0FF"
        strokeWidth="4"
      />
      <text
        x="256"
        y="414"
        textAnchor="middle"
        fontFamily="Impact, Arial Black, sans-serif"
        fontSize="42"
        letterSpacing="3"
        fill="#FFFFFF"
      >
        GRAND<tspan fill="#FF2E93">GPT</tspan>
      </text>
    </svg>
  );
}

function VideoCard({ video }: { video: VideoResult }) {
  const [playing, setPlaying] = useState(false);

  if (playing) {
    return (
      <div className="overflow-hidden rounded-xl border border-[#FF2E93]/60 bg-black shadow-lg shadow-[#FF2E93]/15">
        <div className="aspect-video w-full">
          <iframe
            className="h-full w-full"
            src={`https://www.youtube-nocookie.com/embed/${video.videoId}?autoplay=1`}
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
        <div className="flex items-center justify-between gap-2 bg-[#130B24] px-3 py-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-white">{video.title}</p>
            <p className="truncate text-[11px] text-[#00F0FF]">{video.channelTitle}</p>
          </div>
          <a
            href={`https://www.youtube.com/watch?v=${video.videoId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 text-[11px] text-[#B8A9D9] hover:text-white"
          >
            Open YT
          </a>
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      className="group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0D071B] text-left transition hover:border-[#00F0FF] hover:shadow-md hover:shadow-[#00F0FF]/10"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-black">
        {video.thumbnail && (
          <img
            src={video.thumbnail}
            alt={video.title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        )}
        <div className="absolute inset-0 flex items-center justify-center bg-black/35 transition group-hover:bg-black/15">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FF2E93] text-white shadow-lg shadow-[#FF2E93]/50 transition group-hover:scale-110">
            <Play className="ml-0.5 h-5 w-5 fill-current" />
          </span>
        </div>
        <span className="absolute right-2 top-2 flex items-center gap-1 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-medium text-white">
          <Video className="h-3 w-3 text-[#FF2E93]" />
          Play
        </span>
      </div>
      <div className="p-2.5">
        <p className="line-clamp-2 text-xs font-semibold leading-snug text-white">
          {video.title}
        </p>
        <p className="mt-1 truncate text-[11px] text-[#00F0FF]">
          {video.channelTitle}
        </p>
      </div>
    </button>
  );
}

const GAME_MODES: { id: GameFocus; label: string }[] = [
  { id: "gta6", label: "GTA VI" },
  { id: "gta5", label: "GTA V / Online" },
  { id: "classic", label: "Classic GTAs" },
  { id: "all", label: "All GTA" },
];

const STARTER_PROMPTS = [
  "Best ways to make money early in GTA 6 Leonida?",
  "Show me videos of the fastest cars and secret locations in GTA 6",
  "What is the latest news on GTA 6 PC release?",
  "Compare Vice City in GTA 6 vs original GTA Vice City",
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
  }, [messages, loading]);

  const refreshChats = async () => {
    const list = await getDB().chats.orderBy("updatedAt").reverse().toArray();
    setChats(list);
  };

  const loadChat = async (id: string) => {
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

  const sendMessage = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if ((!text && pendingImages.length === 0) || loading) return;

    setErrorMsg(null);
    setLoading(true);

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
    setMessages(nextHistory);
    setInput("");
    setPendingImages([]);
    await getDB().messages.add(userMsg);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameFocus,
          includeVideos,
          needTitle: isFirstTurn && Boolean(text),
          messages: nextHistory.map((m) => ({
            role: m.role,
            content: m.content,
            images: m.images,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to contact GrandGPT.");

      const aiMsg: ChatMessage = {
        id: crypto.randomUUID(),
        chatId,
        role: "model",
        content: data.text,
        sources: data.sources,
        videos: data.videos,
        createdAt: Date.now(),
      };

      await getDB().messages.add(aiMsg);
      setMessages((prev) => [...prev, aiMsg]);
      await getDB().chats.update(chatId, {
        updatedAt: Date.now(),
        ...(data.title ? { title: data.title } : {}),
      });
      await refreshChats();
    } catch (err: any) {
      setErrorMsg(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const regenerateLast = async () => {
    if (loading || messages.length < 2 || !activeChatId) return;
    const last = messages[messages.length - 1];
    if (last.role !== "model") return;

    await getDB().messages.delete(last.id);
    const trimmed = messages.slice(0, -1);
    setMessages(trimmed);
    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameFocus,
          includeVideos,
          messages: trimmed.map((m) => ({
            role: m.role,
            content: m.content,
            images: m.images,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to regenerate.");

      const aiMsg: ChatMessage = {
        id: crypto.randomUUID(),
        chatId: activeChatId,
        role: "model",
        content: data.text,
        sources: data.sources,
        videos: data.videos,
        createdAt: Date.now(),
      };
      await getDB().messages.add(aiMsg);
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const filteredChats = chats.filter((c) =>
    c.title.toLowerCase().includes(chatSearch.toLowerCase())
  );

  return (
    <div className="flex h-dvh overflow-hidden bg-[#090514]">
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/65 backdrop-blur-xs md:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-white/10 bg-[#0D071B] transition-transform duration-200 md:static md:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <GrandLogo className="h-9 w-9 rounded-lg shadow-md shadow-[#FF2E93]/30" />
            <div>
              <h1 className="font-display text-2xl leading-none tracking-wide text-white">
                GRAND<span className="text-[#FF2E93]">GPT</span>
              </h1>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-[#00F0FF]">
                Leonida AI
              </p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-[#B8A9D9] hover:bg-white/10 md:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-3">
          <button
            onClick={() => {
              startNewChat();
              setSidebarOpen(false);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF2E93] to-[#FF7A59] px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-[#FF2E93]/25 transition hover:brightness-110"
          >
            <Plus className="h-4 w-4" />
            New GTA Chat
          </button>

          <div className="relative mt-3">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#B8A9D9]/60" />
            <input
              type="text"
              value={chatSearch}
              onChange={(e) => setChatSearch(e.target.value)}
              placeholder="Search saved chats..."
              className="w-full rounded-lg border border-white/10 bg-[#150C2B] py-2 pl-9 pr-3 text-xs text-white placeholder-[#B8A9D9]/50 outline-none focus:border-[#00F0FF]"
            />
          </div>
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto px-2.5 pb-4">
          {filteredChats.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-[#B8A9D9]/60">
              {chats.length === 0
                ? "No saved chats yet. Ask about Leonida!"
                : "No chats match your search."}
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
                  className={`group flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm transition ${
                    active
                      ? "border border-[#FF2E93]/50 bg-[#1F103D] text-white"
                      : "border border-transparent text-[#D6CBEB] hover:bg-white/5"
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <MessageSquare
                      className={`h-4 w-4 shrink-0 ${
                        active ? "text-[#00F0FF]" : "text-[#B8A9D9]/60"
                      }`}
                    />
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
                          className="w-full rounded bg-[#090514] px-2 py-0.5 text-xs text-white outline-none ring-1 ring-[#00F0FF]"
                        />
                        <button
                          onClick={() => commitRename(chat.id)}
                          className="p-0.5 text-[#00F0FF]"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium">{chat.title}</p>
                        <p className="text-[10px] uppercase text-[#B8A9D9]/60">
                          {chat.gameFocus === "gta6"
                            ? "GTA VI"
                            : chat.gameFocus === "gta5"
                            ? "GTA V"
                            : chat.gameFocus === "classic"
                            ? "Classic"
                            : "All GTA"}
                        </p>
                      </div>
                    )}
                  </div>

                  {editingId !== chat.id && (
                    <div className="flex shrink-0 items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingId(chat.id);
                          setEditText(chat.title);
                        }}
                        className="rounded p-1 text-[#B8A9D9] hover:bg-white/10 hover:text-white"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteChat(chat.id);
                        }}
                        className="rounded p-1 text-[#B8A9D9] hover:bg-[#FF2E93]/20 hover:text-[#FF2E93]"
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

        <div className="border-t border-white/10 p-3">
          {installPrompt && (
            <button
              onClick={handleInstallApp}
              className="mb-2 flex w-full items-center justify-center gap-2 rounded-xl border border-[#00F0FF]/50 bg-[#00F0FF]/10 px-3 py-2 text-xs font-semibold text-[#00F0FF] hover:bg-[#00F0FF]/20"
            >
              <Download className="h-4 w-4" />
              Install GrandGPT App
            </button>
          )}
          <p className="text-center text-[10px] text-[#B8A9D9]/55">
            Chats saved locally in your browser
          </p>
        </div>
      </aside>

      {/* Main Chat Panel */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-52 bg-gradient-to-b from-[#FF2E93]/10 via-[#7B2CBF]/5 to-transparent" />

        <header className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#090514]/90 px-3 py-2.5 backdrop-blur-md sm:px-5">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-1.5 text-[#D6CBEB] hover:bg-white/10 md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {GAME_MODES.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setGameFocus(m.id)}
                  className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold transition ${
                    gameFocus === m.id
                      ? "bg-[#FF2E93] text-white shadow-sm shadow-[#FF2E93]/50"
                      : "bg-[#150C2B] text-[#B8A9D9] hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => setIncludeVideos((v) => !v)}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
              includeVideos
                ? "border-[#00F0FF]/50 bg-[#00F0FF]/10 text-[#00F0FF]"
                : "border-white/15 text-[#B8A9D9]/70"
            }`}
          >
            <Video className="h-3.5 w-3.5" />
            Videos {includeVideos ? "ON" : "OFF"}
          </button>
        </header>

        <main className="relative z-10 flex-1 overflow-y-auto px-3 py-5 sm:px-6">
          <div className="mx-auto max-w-3xl space-y-6">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center py-8 text-center sm:py-14">
                <GrandLogo className="mb-4 h-24 w-24 rounded-2xl shadow-2xl shadow-[#FF2E93]/35" />
                <h2 className="font-display text-4xl tracking-wider text-white sm:text-5xl">
                  WELCOME TO{" "}
                  <span className="bg-gradient-to-r from-[#FF2E93] via-[#FF8A5B] to-[#00F0FF] bg-clip-text text-transparent">
                    GRANDGPT
                  </span>
                </h2>
                <p className="mt-2 max-w-md text-sm text-[#B8A9D9]">
                  Your Vice City AI specialist. Ask about GTA VI secrets, cars, missions,
                  upload screenshots, search the live web, and watch video guides.
                </p>

                <div className="mt-8 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {STARTER_PROMPTS.map((p) => (
                    <button
                      key={p}
                      onClick={() => sendMessage(p)}
                      className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-[#130B24] p-3.5 text-left text-xs text-[#E4DBF7] transition hover:border-[#FF2E93]/60 hover:bg-[#1B1033]"
                    >
                      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#00F0FF]" />
                      <span>{p}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg, idx) => {
                const isUser = msg.role === "user";
                const isLastAI = !isUser && idx === messages.length - 1;

                return (
                  <div
                    key={msg.id}
                    className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[92%] sm:max-w-[85%] ${
                        isUser
                          ? "rounded-2xl rounded-br-sm bg-gradient-to-br from-[#FF2E93] to-[#C51B7D] px-4 py-3 text-white shadow-lg shadow-[#FF2E93]/20"
                          : "w-full rounded-2xl rounded-bl-sm border border-white/10 bg-[#130B24] px-4 py-3.5 text-[#F4EEFF]"
                      }`}
                    >
                      {msg.images && msg.images.length > 0 && (
                        <div className="mb-2.5 flex flex-wrap gap-2">
                          {msg.images.map((img, i) => (
                            <img
                              key={i}
                              src={`data:${img.mimeType};base64,${img.base64}`}
                              alt="Uploaded GTA screenshot"
                              className="max-h-52 rounded-lg border border-white/20 object-cover"
                            />
                          ))}
                        </div>
                      )}

                      {isUser ? (
                        <p className="whitespace-pre-wrap text-sm leading-relaxed">
                          {msg.content}
                        </p>
                      ) : (
                        <>
                          <div className="vice-markdown text-sm">
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                              {msg.content}
                            </ReactMarkdown>
                          </div>

                          {msg.videos && msg.videos.length > 0 && (
                            <div className="mt-4">
                              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#FF2E93]">
                                <Video className="h-3.5 w-3.5" />
                                Video Guides
                              </p>
                              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                {msg.videos.map((v) => (
                                  <VideoCard key={v.videoId} video={v} />
                                ))}
                              </div>
                            </div>
                          )}

                          {msg.sources && msg.sources.length > 0 && (
                            <div className="mt-4 border-t border-white/10 pt-2.5">
                              <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#00F0FF]">
                                <Globe className="h-3 w-3" />
                                Web Sources
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                {msg.sources.map((s, i) => (
                                  <a
                                    key={i}
                                    href={s.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="max-w-[230px] truncate rounded-full border border-[#00F0FF]/35 bg-[#00F0FF]/10 px-2.5 py-0.5 text-[11px] text-[#00F0FF] hover:bg-[#00F0FF]/20"
                                  >
                                    {s.title}
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}

                          <div className="mt-3 flex items-center gap-2 border-t border-white/5 pt-2 text-[#B8A9D9]">
                            <button
                              onClick={() => copyMessage(msg.id, msg.content)}
                              className="flex items-center gap-1 rounded px-2 py-1 text-[11px] hover:bg-white/10 hover:text-white"
                            >
                              {copiedId === msg.id ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-[#00F0FF]" />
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
                              className="flex items-center gap-1 rounded px-2 py-1 text-[11px] hover:bg-white/10 hover:text-white"
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                              Listen
                            </button>
                            {isLastAI && (
                              <button
                                onClick={regenerateLast}
                                disabled={loading}
                                className="flex items-center gap-1 rounded px-2 py-1 text-[11px] hover:bg-white/10 hover:text-white disabled:opacity-40"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Retry
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {loading && (
              <div className="flex justify-start">
                <div className="flex items-center gap-2.5 rounded-2xl border border-[#00F0FF]/30 bg-[#130B24] px-4 py-3 text-xs text-[#00F0FF]">
                  <span className="h-2.5 w-2.5 animate-ping rounded-full bg-[#FF2E93]" />
                  Scanning Leonida &amp; searching the web...
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-xl border border-red-500/40 bg-red-950/50 px-4 py-3 text-xs text-red-200">
                <strong>Error:</strong> {errorMsg}
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        </main>

        <footer className="relative z-10 border-t border-white/10 bg-[#090514]/95 px-3 py-3 backdrop-blur-md sm:px-6">
          <div className="mx-auto max-w-3xl">
            {pendingImages.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-2">
                {pendingImages.map((img, i) => (
                  <div key={i} className="relative">
                    <img
                      src={`data:${img.mimeType};base64,${img.base64}`}
                      alt="Preview"
                      className="h-16 w-16 rounded-lg border border-[#00F0FF]/60 object-cover"
                    />
                    <button
                      onClick={() =>
                        setPendingImages((prev) => prev.filter((_, idx) => idx !== i))
                      }
                      className="absolute -right-1.5 -top-1.5 rounded-full bg-[#FF2E93] p-0.5 text-white shadow"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-end gap-2 rounded-2xl border border-white/15 bg-[#130B24] p-2 focus-within:border-[#00F0FF]/70">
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
                title="Upload GTA screenshot"
                className="rounded-xl p-2 text-[#B8A9D9] hover:bg-white/10 hover:text-[#00F0FF]"
              >
                <ImagePlus className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={toggleVoice}
                title="Voice input"
                className={`rounded-xl p-2 transition ${
                  listening
                    ? "animate-pulse bg-[#FF2E93]/20 text-[#FF2E93]"
                    : "text-[#B8A9D9] hover:bg-white/10 hover:text-white"
                }`}
              >
                {listening ? (
                  <MicOff className="h-5 w-5" />
                ) : (
                  <Mic className="h-5 w-5" />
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
                    sendMessage();
                  }
                }}
                placeholder="Ask GrandGPT about GTA 6, upload or paste a screenshot..."
                className="max-h-32 flex-1 resize-none bg-transparent py-2 text-sm text-white placeholder-[#B8A9D9]/50 outline-none"
              />

              <button
                type="button"
                disabled={loading || (!input.trim() && pendingImages.length === 0)}
                onClick={() => sendMessage()}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-[#FF2E93] to-[#FF7A59] text-white shadow-md shadow-[#FF2E93]/30 hover:brightness-110 disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
