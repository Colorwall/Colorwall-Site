"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import type { QuantizedEvent, SessionEventType } from "@/lib/sessions";

const SESSION_KEY = "cw_rec_sid";
const SESSION_RESUME_MS = 2 * 60 * 60 * 1000; // reuse same recording if reopened within 2 hours
const SAMPLE_INTERVAL_MS = 60; // ~16hz quantized mouse sampling
const SCROLL_INTERVAL_MS = 140;

function getOrCreateSessionId(): string {
    try {
        const raw = localStorage.getItem(SESSION_KEY);
        if (raw) {
            const parsed = JSON.parse(raw) as { id?: string; ts?: number };
            if (parsed.id && parsed.ts && Date.now() - parsed.ts < SESSION_RESUME_MS) {
                localStorage.setItem(SESSION_KEY, JSON.stringify({ id: parsed.id, ts: Date.now() }));
                return parsed.id;
            }
        }
        const fresh = `cw_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
        localStorage.setItem(SESSION_KEY, JSON.stringify({ id: fresh, ts: Date.now() }));
        return fresh;
    } catch {
        return `cw_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    }
}

// lightweight first-party quantized session tracker bundled over http (no websockets, skips iframes)
export function SessionRecorder() {
    const pathname = usePathname() || "/";
    const pathnameRef = useRef(pathname);
    const bufferRef = useRef<QuantizedEvent[]>([]);
    const lastTsRef = useRef<number>(0);
    const lastMoveRef = useRef<number>(0);
    const lastScrollRef = useRef<number>(0);
    const sessionIdRef = useRef<string>("");
    const startedRef = useRef(false);
    const flushFnRef = useRef<((useBeacon: boolean) => void) | null>(null);
    const cleanupRef = useRef<(() => void) | null>(null);

    useEffect(() => {
        if (typeof window === "undefined") return;
        // never record inside /sessions replay preview iframes
        if (window.self !== window.top) return;

        pathnameRef.current = pathname;

        // flush buffered events when entering /sessions replay viewer
        if (pathname.startsWith("/sessions")) {
            flushFnRef.current?.(true);
            return;
        }

        // if recorder already booted, log route navigation event
        if (startedRef.current) {
            const now = performance.now();
            const dt = lastTsRef.current ? Math.round(now - lastTsRef.current) : 0;
            lastTsRef.current = now;
            bufferRef.current.push([dt, 500, 0, "n", pathname]);
            return;
        }

        // boot recorder after window load + idle (even if user initially landed on /sessions and navigated out)
        const startRecording = () => {
            if (startedRef.current || window.self !== window.top) return;
            if (pathnameRef.current.startsWith("/sessions")) return;

            startedRef.current = true;
            sessionIdRef.current = getOrCreateSessionId();
            lastTsRef.current = performance.now();

            const pushEvent = (xPermille: number, yPermille: number, type: SessionEventType) => {
                if (pathnameRef.current.startsWith("/sessions")) return;
                const now = performance.now();
                const dt = Math.round(now - lastTsRef.current);
                lastTsRef.current = now;
                bufferRef.current.push([dt, xPermille, yPermille, type, pathnameRef.current]);
            };

            const flushBeacon = (useBeacon: boolean) => {
                if (bufferRef.current.length === 0 || !sessionIdRef.current) return;
                const events = bufferRef.current.splice(0, 250);
                const payload = JSON.stringify({
                    sessionId: sessionIdRef.current,
                    viewport: { w: window.innerWidth, h: window.innerHeight },
                    events,
                });

                if (useBeacon && navigator.sendBeacon) {
                    const blob = new Blob([payload], { type: "text/plain" });
                    navigator.sendBeacon("/api/sessions/record", blob);
                } else {
                    fetch("/api/sessions/record", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: payload,
                        keepalive: true,
                    }).catch(() => {});
                }
            };

            flushFnRef.current = flushBeacon;
            pushEvent(500, 0, "n");

            const onMouseMove = (e: MouseEvent) => {
                const now = performance.now();
                if (now - lastMoveRef.current < SAMPLE_INTERVAL_MS) return;
                lastMoveRef.current = now;
                const x = Math.round((e.clientX / Math.max(window.innerWidth, 1)) * 1000);
                const y = Math.round((e.clientY / Math.max(window.innerHeight, 1)) * 1000);
                pushEvent(x, y, "m");
            };

            const onClick = (e: MouseEvent) => {
                const x = Math.round((e.clientX / Math.max(window.innerWidth, 1)) * 1000);
                const y = Math.round((e.clientY / Math.max(window.innerHeight, 1)) * 1000);
                pushEvent(x, y, "c");
            };

            const onScroll = () => {
                const now = performance.now();
                if (now - lastScrollRef.current < SCROLL_INTERVAL_MS) return;
                lastScrollRef.current = now;
                const maxScroll = Math.max(
                    document.documentElement.scrollHeight - window.innerHeight,
                    1
                );
                const scrollPct = Math.round((window.scrollY / maxScroll) * 1000);
                pushEvent(0, scrollPct, "s");
            };

            const onVisibilityChange = () => {
                if (document.visibilityState === "hidden") {
                    flushBeacon(true);
                }
            };

            const onPageHide = () => {
                flushBeacon(true);
            };

            window.addEventListener("mousemove", onMouseMove, { passive: true });
            window.addEventListener("click", onClick, { passive: true });
            window.addEventListener("scroll", onScroll, { passive: true });
            document.addEventListener("visibilitychange", onVisibilityChange);
            window.addEventListener("pagehide", onPageHide);

            const periodicTimer = setInterval(() => {
                if (bufferRef.current.length > 0) {
                    flushBeacon(false);
                }
            }, 8000);

            cleanupRef.current = () => {
                clearInterval(periodicTimer);
                window.removeEventListener("mousemove", onMouseMove);
                window.removeEventListener("click", onClick);
                window.removeEventListener("scroll", onScroll);
                document.removeEventListener("visibilitychange", onVisibilityChange);
                window.removeEventListener("pagehide", onPageHide);
                flushBeacon(true);
                flushFnRef.current = null;
                startedRef.current = false;
            };
        };

        let idleHandle: number | undefined;
        let timeoutHandle: ReturnType<typeof setTimeout> | undefined;

        const scheduleWhenIdle = () => {
            if ("requestIdleCallback" in window) {
                idleHandle = window.requestIdleCallback(startRecording, { timeout: 2500 });
            } else {
                timeoutHandle = setTimeout(startRecording, 600);
            }
        };

        if (document.readyState === "complete") {
            scheduleWhenIdle();
        } else {
            window.addEventListener("load", scheduleWhenIdle, { once: true });
        }

        return () => {
            window.removeEventListener("load", scheduleWhenIdle);
            if (idleHandle !== undefined && "cancelIdleCallback" in window) {
                window.cancelIdleCallback(idleHandle);
            }
            if (timeoutHandle !== undefined) {
                clearTimeout(timeoutHandle);
            }
        };
    }, [pathname]);

    useEffect(() => {
        return () => {
            cleanupRef.current?.();
        };
    }, []);

    return null;
}
