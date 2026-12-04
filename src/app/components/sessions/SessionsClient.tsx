"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { useTheme } from "@/app/contexts/ThemeContext";
import {
    Play,
    Pause,
    RotateCw,
    MousePointer2,
    Globe,
    Clock,
    Flame,
    Loader2,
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

interface TimelinePoint {
    t: number;
    x: number;
    y: number;
    type: QuantizedEvent[3];
    route: string;
}

// ms-clarity style first-party session list and quantized cursor/click/scroll replay player
export function SessionsClient() {
    const { theme } = useTheme();
    const isDark = theme === "dark";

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

    const fetchSessions = async () => {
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
        fetchSessions();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (!selectedId) return;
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

    // playback animation loop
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

    // compute active cursor position, route, scroll depth, and recent click ripples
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

    const borderColor = isDark ? "border-white/10" : "border-black/10";
    const mutedText = isDark ? "text-white/55" : "text-black/55";
    const cardBg = isDark ? "bg-white/[0.03]" : "bg-white/75";

    return (
        <div className={cn("min-h-screen bg-transparent font-sans", isDark ? "text-white" : "text-black")}>
            <main className="pt-28 pb-20 px-4 sm:px-8 max-w-[1600px] mx-auto space-y-8">
                {/* header */}
                <div className={cn("pb-6 border-b flex flex-wrap items-end justify-between gap-4", borderColor)}>
                    <div>
                        <h1 className="text-3xl sm:text-5xl font-outfit font-[200] tracking-tight">
                            Session Replays
                        </h1>
                        <p className={cn("text-sm mt-1", mutedText)}>
                            First-party quantized mouse, click, scroll, and route recordings.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={fetchSessions}
                        className={cn(
                            "cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-full border font-mono text-xs transition-colors",
                            borderColor,
                            isDark ? "hover:bg-white/10" : "hover:bg-black/5"
                        )}
                    >
                        <RotateCw className={cn("w-3.5 h-3.5", loadingList && "animate-spin")} />
                        <span>Refresh</span>
                    </button>
                </div>

                {/* split view: recordings list + clarity-style player */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* recordings sidebar */}
                    <div className={cn("lg:col-span-4 rounded-2xl border backdrop-blur-md overflow-hidden", borderColor, cardBg)}>
                        <div className={cn("px-4 py-3 border-b flex items-center justify-between font-mono text-xs", borderColor, mutedText)}>
                            <span>Recordings</span>
                            <span>{sessions.length} total</span>
                        </div>

                        {loadingList ? (
                            <div className="py-16 flex items-center justify-center">
                                <Loader2 className="w-5 h-5 animate-spin text-[#00a4ff]" />
                            </div>
                        ) : sessions.length === 0 ? (
                            <div className={cn("py-16 px-6 text-center text-xs font-mono", mutedText)}>
                                No sessions recorded yet. Browse a few pages and switch tabs to flush a recording.
                            </div>
                        ) : (
                            <div className="divide-y divide-white/10 max-h-[68vh] overflow-y-auto">
                                {sessions.map((s) => {
                                    const active = s.sessionId === selectedId;
                                    return (
                                        <button
                                            key={s.sessionId}
                                            type="button"
                                            onClick={() => setSelectedId(s.sessionId)}
                                            className={cn(
                                                "cursor-pointer w-full text-left px-4 py-3.5 transition-colors flex flex-col gap-1.5",
                                                active
                                                    ? "bg-[#00a4ff]/15"
                                                    : isDark
                                                        ? "hover:bg-white/[0.04]"
                                                        : "hover:bg-black/[0.04]"
                                            )}
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[#00a4ff]">
                                                    <Globe className="w-3 h-3" />
                                                    {s.country || "LOCAL"}
                                                </span>
                                                <span className={cn("font-mono text-[11px]", mutedText)}>
                                                    {formatTime(s.lastSeenAt)}
                                                </span>
                                            </div>

                                            <div className="flex items-center justify-between gap-2 text-xs">
                                                <span className="font-mono truncate">
                                                    {s.routes?.join(" -> ") || "/"}
                                                </span>
                                                <span className={cn("inline-flex items-center gap-1 font-mono text-[11px] shrink-0", mutedText)}>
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
                    </div>

                    {/* replay stage */}
                    <div className={cn("lg:col-span-8 rounded-2xl border backdrop-blur-md overflow-hidden", borderColor, cardBg)}>
                        {/* player toolbar */}
                        <div className={cn("px-4 py-3 border-b flex flex-wrap items-center justify-between gap-3", borderColor)}>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    disabled={!detail || loadingDetail}
                                    onClick={() => {
                                        if (playheadMs >= totalDurationMs) setPlayheadMs(0);
                                        setIsPlaying((p) => !p);
                                    }}
                                    className="cursor-pointer px-3.5 py-1.5 rounded-full bg-[#00a4ff] hover:bg-[#0090e0] text-white text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-40"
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
                                            "cursor-pointer px-2.5 py-1 rounded-full font-mono text-[11px] border transition-colors",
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
                                        "cursor-pointer px-2.5 py-1 rounded-full font-mono text-[11px] border inline-flex items-center gap-1 transition-colors",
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
                                <span className="px-2.5 py-0.5 rounded-full bg-[#00a4ff]/15 text-[#00a4ff]">
                                    {replayState.route}
                                </span>
                                <span className={mutedText}>
                                    {formatDuration(playheadMs)} / {formatDuration(totalDurationMs)}
                                </span>
                            </div>
                        </div>

                        {/* visual viewport with live route iframe + cursor/click overlay */}
                        <div className="relative w-full aspect-[16/10] bg-[#07080f] overflow-hidden">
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
                                    {/* underlying live route preview */}
                                    <iframe
                                        src={replayState.route}
                                        title="Session route preview"
                                        className="w-full h-full border-0 pointer-events-none opacity-80"
                                    />

                                    {/* scroll depth indicator bar */}
                                    <div className="absolute right-1.5 top-2 bottom-2 w-1 rounded-full bg-white/10 pointer-events-none">
                                        <div
                                            className="w-full rounded-full bg-[#00a4ff] transition-all duration-100"
                                            style={{
                                                height: "18%",
                                                transform: `translateY(${(replayState.scrollPct / 1000) * 420}%)`,
                                            }}
                                        />
                                    </div>

                                    {/* optional click & trail heatmap layer */}
                                    {showHeatmap && (
                                        <div className="absolute inset-0 pointer-events-none">
                                            {replayState.allClicks.map((c, idx) => (
                                                <div
                                                    key={idx}
                                                    className="absolute w-5 h-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500/35 blur-[2px] border border-rose-400/50"
                                                    style={{
                                                        left: `${c.x / 10}%`,
                                                        top: `${c.y / 10}%`,
                                                    }}
                                                />
                                            ))}
                                            {replayState.trail.map((pt, idx) => (
                                                <div
                                                    key={idx}
                                                    className="absolute w-1.5 h-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#00a4ff]/60"
                                                    style={{
                                                        left: `${pt.x / 10}%`,
                                                        top: `${pt.y / 10}%`,
                                                        opacity: (idx + 1) / replayState.trail.length,
                                                    }}
                                                />
                                            ))}
                                        </div>
                                    )}

                                    {/* active click ripples */}
                                    {replayState.clicks
                                        .filter((c) => c.ageMs >= 0 && c.ageMs < 700)
                                        .map((c, idx) => (
                                            <div
                                                key={idx}
                                                className="absolute w-8 h-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#00a4ff] pointer-events-none animate-ping"
                                                style={{
                                                    left: `${c.x / 10}%`,
                                                    top: `${c.y / 10}%`,
                                                }}
                                            />
                                        ))}

                                    {/* animated replay cursor */}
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

                        {/* timeline scrubber */}
                        <div className={cn("px-4 py-3 border-t flex items-center gap-3", borderColor)}>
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
                    </div>
                </div>
            </main>
        </div>
    );
}
