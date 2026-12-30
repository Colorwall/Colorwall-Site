import { NextResponse } from "next/server";
import {
  addStrike,
  checkRateAndBan,
  getClientIp,
  isValidHex64,
  issueChallenge,
  pruneExpired
} from "../../../lib/demise-sync";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const now = Date.now();
  pruneExpired(now);

  const ip = getClientIp(request);
  const url = new URL(request.url);
  const hwid = url.searchParams.get("hwid") || "";

  if (!isValidHex64(hwid)) {
    addStrike(ip, "", now);
    return NextResponse.json({ error: "Invalid hwid" }, { status: 400 });
  }

  const gate = checkRateAndBan(ip, hwid, now);
  if (!gate.allowed) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const challenge = issueChallenge(hwid, now);
  return NextResponse.json(challenge, { headers: { "Cache-Control": "no-store" } });
}
