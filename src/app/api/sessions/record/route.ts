import crypto from "crypto";
import { NextResponse } from "next/server";
import { appendSessionEvents, type QuantizedEvent, type SessionEventType } from "@/lib/sessions";
import { checkRateLimit } from "@/lib/redis";

const VALID_TYPES = new Set<SessionEventType>(["m", "c", "s", "n"]);

// ingests sendBeacon / keepalive quantized event batches without storing raw user ips
export async function POST(req: Request) {
    try {
        const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
        const ipHash = crypto.createHash("sha256").update(ip).digest("hex").slice(0, 16);

        const allowed = await checkRateLimit(`rl:sessions:rec:${ipHash}`, 90, 60, true);
        if (!allowed) {
            return NextResponse.json({ success: false, error: "Rate limited" }, { status: 429 });
        }

        const rawText = await req.text();
        if (!rawText || rawText.length > 100_000) {
            return NextResponse.json({ success: false, error: "Invalid payload size" }, { status: 400 });
        }

        const body = JSON.parse(rawText);
        const sessionId = typeof body?.sessionId === "string" ? body.sessionId.trim().slice(0, 64) : "";
        if (!sessionId || !/^[a-zA-Z0-9_-]{8,64}$/.test(sessionId)) {
            return NextResponse.json({ success: false, error: "Invalid sessionId" }, { status: 400 });
        }

        const rawEvents = Array.isArray(body?.events) ? body.events.slice(0, 250) : [];
        if (rawEvents.length === 0) {
            return NextResponse.json({ success: true, ingested: 0 });
        }

        const events: QuantizedEvent[] = [];
        for (const item of rawEvents) {
            if (!Array.isArray(item) || item.length < 5) continue;
            const dt = Math.max(0, Math.min(60000, Math.round(Number(item[0]) || 0)));
            const x = Math.max(0, Math.min(1000, Math.round(Number(item[1]) || 0)));
            const y = Math.max(0, Math.min(1000, Math.round(Number(item[2]) || 0)));
            const type = item[3] as SessionEventType;
            const route = typeof item[4] === "string" ? item[4].slice(0, 80) : "/";
            if (!VALID_TYPES.has(type)) continue;
            events.push([dt, x, y, type, route]);
        }

        if (events.length === 0) {
            return NextResponse.json({ success: true, ingested: 0 });
        }

        const country =
            req.headers.get("cf-ipcountry") ||
            req.headers.get("x-vercel-ip-country") ||
            "LOCAL";

        const viewport = {
            w: Math.max(320, Math.min(7680, Math.round(Number(body?.viewport?.w) || 1440))),
            h: Math.max(320, Math.min(4320, Math.round(Number(body?.viewport?.h) || 900))),
        };

        await appendSessionEvents({
            sessionId,
            country: country.toUpperCase().slice(0, 8),
            viewport,
            events,
        });

        return NextResponse.json({ success: true, ingested: events.length });
    } catch (error) {
        console.error("api/sessions/record POST error:", error);
        return NextResponse.json({ success: false, error: "Failed to record session" }, { status: 500 });
    }
}
