import { NextResponse } from "next/server";
import { getSessionDetail, listRecentSessions } from "@/lib/sessions";

// public endpoint serving recorded session list or individual replay timeline for /sessions
export async function GET(req: Request) {
    try {
        const { searchParams } = new URL(req.url);
        const id = searchParams.get("id");

        if (id) {
            const session = await getSessionDetail(id);
            if (!session) {
                return NextResponse.json({ success: false, error: "Session not found" }, { status: 404 });
            }
            return NextResponse.json({ success: true, session });
        }

        const sessions = await listRecentSessions(50);
        return NextResponse.json({ success: true, sessions });
    } catch (error) {
        console.error("api/sessions GET error:", error);
        return NextResponse.json({ success: false, error: "Unable to load sessions" }, { status: 500 });
    }
}
