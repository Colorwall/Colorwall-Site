"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { useTheme } from "@/app/contexts/ThemeContext";
import { useAuth } from "@/app/contexts/AuthContext";
import { LoginWall } from "@/app/components/auth/LoginWall";
import {
    Play,
    Pause,
    RotateCw,
    MousePointer2,
    Globe,
    Clock,
    Flame,
    Loader2,
    ArrowLeft,
    Sun,
    Moon,
    ShieldAlert,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { SessionDetail, SessionSummary, QuantizedEvent } from "@/lib/sessions";

function formatDuration(ms: number): string {
    const secs = Math.max(1, Math.round(ms / 1000));
    if (secs < 60) return `${secs}s`;
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins}m ${rem}s`;
}

function formatTime(iso: string): string {
    try {
        return new Date(iso).toLocaleString(undefined, {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    } catch {
        return iso;
    }
}

const regionFormatter =
    typeof Intl !== "undefined" ? new Intl.DisplayNames(["en"], { type: "region" }) : null;

function formatCountry(code?: string): string {
    if (!code || code === "LOCAL") return "Local";
    try {
        return regionFormatter?.of(code.toUpperCase()) || code;
    } catch {
        return code;
    }
}

function formatEntryExit(routes?: string[]): string {
    if (!routes || routes.length === 0) return "/";
    const entry = routes[0];
    const exit = routes[routes.length - 1];
    if (routes.length === 1 || entry === exit) return entry;
    return `${entry} -> ${exit}`;
}

interface TimelinePoint {
    t: number;
    x: number;
    y: number;
    type: QuantizedEvent[3];
    route: string;
}

const ALLOWED_SESSION_EMAILS = new Set([
    "gk5598507@gmail.com",
    "cooleissad@gmail.com",
]);

// full-screen dedicated clarity-style session dashboard gated to allowlisted moderator gmails
export function SessionsClient() {
    const { theme, toggleTheme } = useTheme();
    const { user, loading: authLoading } = useAuth();
    const isDark = theme === "dark";
    const isAuthorized = !!(user && ALLOWED_SESSION_EMAILS.has(user.email.toLowerCase()));

    const [sessions, setSessions] = useState<SessionSummary[]>([]);
    const [loadingList, setLoadingList] = useState(true);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [detail, setDetail] = useState<SessionDetail | null>(null);
    const [loadingDetail, setLoadingDetail] = useState(false);

    const [isPlaying, setIsPlaying] = useState(false);
    const [speed, setSpeed] = useState<1 | 2 | 4>(1);
    const [showHeatmap, setShowHeatmap] = useState(true);
    const [playheadMs, setPlayheadMs] = useState(0);

    const rafRef = useRef<number | null>(null);
    const lastFrameRef = useRef<number>(0);
    const iframeRef = useRef<HTMLIFrameElement | null>(null);

    const fetchSessions = async () => {
        if (!isAuthorized) return;
        setLoadingList(true);
        try {
            const res = await fetch("/api/sessions");
            const json = await res.json();
            if (json.success && Array.isArray(json.sessions)) {
                setSessions(json.sessions);
                if (!selectedId && json.sessions.length > 0) {
                    setSelectedId(json.sessions[0].sessionId);
                }
            }
        } catch {
            // ignore network errors
        } finally {
            setLoadingList(false);
        }
    };

    useEffect(() => {
        if (isAuthorized) {
            fetchSessions();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isAuthorized]);

    useEffect(() => {
        if (!selectedId || !isAuthorized) return;
        setLoadingDetail(true);
        setIsPlaying(false);
        setPlayheadMs(0);

        fetch(`/api/sessions?id=${encodeURIComponent(selectedId)}`)
            .then((r) => r.json())
            .then((json) => {
                if (json.success && json.session) {
                    setDetail(json.session);
                } else {
                    setDetail(null);
                }
            })
            .catch(() => setDetail(null))
            .finally(() => setLoadingDetail(false));
    }, [selectedId]);

    // build cumulative timeline points from delta-encoded events
    const { timeline, totalDurationMs } = useMemo(() => {
        if (!detail?.events?.length) return { timeline: [] as TimelinePoint[], totalDurationMs: 0 };
        let acc = 0;
        const pts: TimelinePoint[] = detail.events.map(([dt, x, y, type, route], idx) => {
            if (idx > 0) acc += Math.max(0, Math.min(6000, dt));
            return { t: acc, x, y, type, route };
        });
        return { timeline: pts, totalDurationMs: Math.max(acc, 500) };
    }, [detail]);

    useEffect(() => {
        if (!isPlaying || totalDurationMs <= 0) return;

        lastFrameRef.current = performance.now();
        const step = (now: number) => {
            const delta = (now - lastFrameRef.current) * speed;
            lastFrameRef.current = now;
            setPlayheadMs((prev) => {
                const next = prev + delta;
                if (next >= totalDurationMs) {
                    setIsPlaying(false);
                    return totalDurationMs;
                }
                return next;
            });
            rafRef.current = requestAnimationFrame(step);
        };
        rafRef.current = requestAnimationFrame(step);

        return () => {
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
        };
    }, [isPlaying, speed, totalDurationMs]);

    const replayState = useMemo(() => {
        let cursorX = 500;
        let cursorY = 500;
        let route = detail?.routes?.[0] || "/";
        let scrollPct = 0;
        const clicks: { x: number; y: number; ageMs: number }[] = [];
        const trail: { x: number; y: number }[] = [];

        for (const pt of timeline) {
            if (pt.t > playheadMs) break;
            if (pt.type === "n") {
                route = pt.route || "/";
                scrollPct = 0;
            } else if (pt.type === "s") {
                scrollPct = pt.y;
            } else if (pt.type === "m") {
                cursorX = pt.x;
                cursorY = pt.y;
                trail.push({ x: pt.x, y: pt.y });
            } else if (pt.type === "c") {
                cursorX = pt.x;
                cursorY = pt.y;
                clicks.push({ x: pt.x, y: pt.y, ageMs: playheadMs - pt.t });
            }
        }

        const allClicks = timeline.filter((pt) => pt.type === "c");
        return { cursorX, cursorY, route, scrollPct, clicks, trail: trail.slice(-45), allClicks };
    }, [timeline, playheadMs, detail?.routes]);

    // sync real same-origin iframe scroll position with recorded scroll depth
    const syncIframeScroll = () => {
        const win = iframeRef.current?.contentWindow;
        const doc = iframeRef.current?.contentDocument;
        if (!win || !doc) return;
        const maxScroll = Math.max(doc.documentElement.scrollHeight - win.innerHeight, 0);
        const targetY = Math.round((replayState.scrollPct / 1000) * maxScroll);
        win.scrollTo({ top: targetY, behavior: "auto" });
    };

    useEffect(() => {
        syncIframeScroll();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [replayState.scrollPct, replayState.route]);

    const borderColor = isDark ? "border-white/10" : "border-black/10";
    const mutedText = isDark ? "text-white/50" : "text-slate-500";
    const surfaceBg = isDark ? "bg-[#090a10] text-white" : "bg-[#f4f6fa] text-slate-900";
    const panelBg = isDark ? "bg-[#0d0f18]" : "bg-white";

    if (!user) {
        return (
            <LoginWall
                returnTo="/sessions"
                title="Sign in to ColorWall"
                subtitle="Authorized account required to view session replays."
                isLoading={authLoading}
            />
        );
    }

    if (!isAuthorized) {
        return (
            <div className={cn("min-h-screen bg-transparent flex items-center justify-center px-6", isDark ? "text-white" : "text-black")}>
                <div className="max-w-md text-center space-y-4">
                    <ShieldAlert className="w-8 h-8 text-rose-400 mx-auto" />
                    <h1 className="font-outfit text-3xl font-[200]">Access denied</h1>
                    <p className={cn("text-sm", mutedText)}>
                        {user.email} is not authorized to view session recordings.
                    </p>
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#00a4ff] text-white text-xs font-medium"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Back to Home</span>
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className={cn("fixed inset-0 z-[120] flex flex-col font-sans", surfaceBg)}>
            {/* compact top dashboard bar */}
            <header className={cn("h-12 px-4 border-b flex items-center justify-between gap-4 shrink-0", borderColor, panelBg)}>
                <div className="flex items-center gap-3">
                    <Link
                        href="/"
                        className={cn(
                            "inline-flex items-center gap-1.5 text-xs font-mono transition-colors",
                            isDark ? "text-white/60 hover:text-white" : "text-slate-500 hover:text-slate-900"
                        )}
                    >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Site</span>
                    </Link>
                    <span className={cn("h-4 w-px", isDark ? "bg-white/10" : "bg-black/10")} />
                    <span className="font-outfit text-sm font-medium tracking-tight">ColorWall Sessions</span>
                    <span className={cn("font-mono text-[11px]", mutedText)}>
                        {sessions.length} recordings
                    </span>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={fetchSessions}
                        className={cn(
                            "cursor-pointer inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border font-mono text-[11px] transition-colors",
                            borderColor,
                            isDark ? "hover:bg-white/10" : "hover:bg-black/5"
                        )}
                    >
                        <RotateCw className={cn("w-3 h-3", loadingList && "animate-spin")} />
                        <span>Refresh</span>
                    </button>

                    <button
                        type="button"
                        onClick={toggleTheme}
                        aria-label="Toggle theme"
                        className={cn("cursor-pointer p-1.5 rounded-lg border transition-colors", borderColor, isDark ? "hover:bg-white/10" : "hover:bg-black/5")}
                    >
                        {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                    </button>
                </div>
            </header>

            {/* edge-to-edge split: left recordings sidebar + full-bleed right player */}
            <div className="flex-1 flex flex-col lg:flex-row min-h-0">
                {/* left sidebar */}
                <aside className={cn("w-full lg:w-72 xl:w-80 shrink-0 border-b lg:border-b-0 lg:border-r flex flex-col min-h-0 max-h-[34vh] lg:max-h-none", borderColor, panelBg)}>
                    {loadingList ? (
                        <div className="flex-1 flex items-center justify-center py-10">
                            <Loader2 className="w-5 h-5 animate-spin text-[#00a4ff]" />
                        </div>
                    ) : sessions.length === 0 ? (
                        <div className={cn("p-6 text-center text-xs font-mono", mutedText)}>
                            No sessions recorded yet. Browse a few pages and switch tabs to flush a recording.
                        </div>
                    ) : (
                        <div className={cn("flex-1 overflow-y-auto divide-y", isDark ? "divide-white/10" : "divide-black/10")}>
                            {sessions.map((s) => {
                                const active = s.sessionId === selectedId;
                                return (
                                    <button
                                        key={s.sessionId}
                                        type="button"
                                        onClick={() => setSelectedId(s.sessionId)}
                                        className={cn(
                                            "cursor-pointer w-full text-left px-4 py-3 transition-colors flex flex-col gap-1",
                                            active
                                                ? "bg-[#00a4ff]/15 border-l-2 border-l-[#00a4ff]"
                                                : isDark
                                                    ? "hover:bg-white/[0.04]"
                                                    : "hover:bg-black/[0.03]"
                                        )}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#00a4ff] truncate">
                                                <Globe className="w-3 h-3 shrink-0" />
                                                <span className="truncate">{formatCountry(s.country)}</span>
                                            </span>
                                            <span className={cn("font-mono text-[10px] shrink-0", mutedText)}>
                                                {formatTime(s.lastSeenAt)}
                                            </span>
                                        </div>

                                        <div className="flex items-center justify-between gap-2 text-xs">
                                            <span className="font-mono truncate">
                                                {formatEntryExit(s.routes)}
                                            </span>
                                            <span className={cn("inline-flex items-center gap-1 font-mono text-[10px] shrink-0", mutedText)}>
                                                <Clock className="w-3 h-3" />
                                                {formatDuration(s.durationMs)}
                                            </span>
                                        </div>

                                        <div className={cn("flex items-center gap-3 font-mono text-[10px]", mutedText)}>
                                            <span>{s.clickCount} clicks</span>
                                            <span>{s.eventCount} events</span>
                                            <span>{s.viewport?.w}x{s.viewport?.h}</span>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </aside>

                {/* right full-bleed replay workspace (no outer box) */}
                <section className="flex-1 flex flex-col min-w-0 min-h-0">
                    {/* playback controls bar */}
                    <div className={cn("px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-3 shrink-0", borderColor, panelBg)}>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                disabled={!detail || loadingDetail}
                                onClick={() => {
                                    if (playheadMs >= totalDurationMs) setPlayheadMs(0);
                                    setIsPlaying((p) => !p);
                                }}
                                className="cursor-pointer px-3.5 py-1.5 rounded-lg bg-[#00a4ff] hover:bg-[#0090e0] text-white text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-40"
                            >
                                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                                <span>{isPlaying ? "Pause" : "Play"}</span>
                            </button>

                            {([1, 2, 4] as const).map((sp) => (
                                <button
                                    key={sp}
                                    type="button"
                                    onClick={() => setSpeed(sp)}
                                    className={cn(
                                        "cursor-pointer px-2.5 py-1 rounded-lg font-mono text-[11px] border transition-colors",
                                        speed === sp
                                            ? "border-[#00a4ff] text-[#00a4ff] bg-[#00a4ff]/10"
                                            : cn(borderColor, mutedText)
                                    )}
                                >
                                    {sp}x
                                </button>
                            ))}

                            <button
                                type="button"
                                onClick={() => setShowHeatmap((h) => !h)}
                                className={cn(
                                    "cursor-pointer px-2.5 py-1 rounded-lg font-mono text-[11px] border inline-flex items-center gap-1 transition-colors",
                                    showHeatmap
                                        ? "border-amber-400/50 text-amber-400 bg-amber-400/10"
                                        : cn(borderColor, mutedText)
                                )}
                            >
                                <Flame className="w-3 h-3" />
                                <span>Heatmap</span>
                            </button>
                        </div>

                        <div className="flex items-center gap-3 font-mono text-xs">
                            <span className="px-2.5 py-0.5 rounded-md bg-[#00a4ff]/15 text-[#00a4ff]">
                                {replayState.route}
                            </span>
                            <span className={mutedText}>
                                {formatDuration(playheadMs)} / {formatDuration(totalDurationMs)}
                            </span>
                        </div>
                    </div>

                    {/* edge-to-edge live replay stage */}
                    <div className="flex-1 relative bg-black overflow-hidden min-h-0">
                        {loadingDetail ? (
                            <div className="absolute inset-0 flex items-center justify-center">
                                <Loader2 className="w-6 h-6 animate-spin text-[#00a4ff]" />
                            </div>
                        ) : !detail ? (
                            <div className="absolute inset-0 flex items-center justify-center font-mono text-xs text-white/45">
                                Select a recording on the left to inspect its replay.
                            </div>
                        ) : (
                            <>
                                <iframe
                                    ref={iframeRef}
                                    src={replayState.route}
                                    onLoad={syncIframeScroll}
                                    title="Session route preview"
                                    className="w-full h-full border-0 pointer-events-none opacity-85"
                                />

                                {/* scroll depth bar */}
                                <div className="absolute right-1.5 top-2 bottom-2 w-1.5 rounded-full bg-white/10 pointer-events-none">
                                    <div
                                        className="w-full rounded-full bg-[#00a4ff] transition-all duration-100"
                                        style={{
                                            height: "18%",
                                            transform: `translateY(${(replayState.scrollPct / 1000) * 420}%)`,
                                        }}
                                    />
                                </div>

                                {/* click and trail heatmap */}
                                {showHeatmap && (
                                    <div className="absolute inset-0 pointer-events-none">
                                        {replayState.allClicks.map((c, idx) => (
                                            <div
                                                key={idx}
                                                className="absolute w-6 h-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500/40 blur-[2px] border border-rose-400/60"
                                                style={{
                                                    left: `${c.x / 10}%`,
                                                    top: `${c.y / 10}%`,
                                                }}
                                            />
                                        ))}
                                        {replayState.trail.map((pt, idx) => (
                                            <div
                                                key={idx}
                                                className="absolute w-2 h-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#00a4ff]/70"
                                                style={{
                                                    left: `${pt.x / 10}%`,
                                                    top: `${pt.y / 10}%`,
                                                    opacity: (idx + 1) / replayState.trail.length,
                                                }}
                                            />
                                        ))}
                                    </div>
                                )}

                                {/* click ripples */}
                                {replayState.clicks
                                    .filter((c) => c.ageMs >= 0 && c.ageMs < 700)
                                    .map((c, idx) => (
                                        <div
                                            key={idx}
                                            className="absolute w-9 h-9 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#00a4ff] pointer-events-none animate-ping"
                                            style={{
                                                left: `${c.x / 10}%`,
                                                top: `${c.y / 10}%`,
                                            }}
                                        />
                                    ))}

                                {/* replay cursor */}
                                <div
                                    className="absolute -translate-x-1 -translate-y-1 pointer-events-none transition-all duration-75 ease-linear drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]"
                                    style={{
                                        left: `${replayState.cursorX / 10}%`,
                                        top: `${replayState.cursorY / 10}%`,
                                    }}
                                >
                                    <MousePointer2 className="w-5 h-5 text-[#00a4ff] fill-white" />
                                </div>
                            </>
                        )}
                    </div>

                    {/* bottom timeline scrubber */}
                    <div className={cn("px-4 py-2.5 border-t flex items-center gap-3 shrink-0", borderColor, panelBg)}>
                        <input
                            type="range"
                            min={0}
                            max={Math.max(totalDurationMs, 1)}
                            value={playheadMs}
                            onChange={(e) => {
                                setIsPlaying(false);
                                setPlayheadMs(Number(e.target.value));
                            }}
                            className="w-full accent-[#00a4ff] cursor-pointer"
                        />
                    </div>
                </section>
            </div>
        </div>
    );
}
