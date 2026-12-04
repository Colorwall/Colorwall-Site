import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getSessionDetail, listRecentSessions } from "@/lib/sessions";

const ALLOWED_SESSION_EMAILS = new Set([
    "gk5598507@gmail.com",
    "cooleissad@gmail.com",
]);

// private endpoint restricted to allowlisted admin emails via verified httponly cw_session cookie
export async function GET(req: Request) {
    try {
        const user = await getSessionUser();
        if (!user) {
            return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 });
        }

        if (!ALLOWED_SESSION_EMAILS.has(user.email.toLowerCase())) {
            return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
        }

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
