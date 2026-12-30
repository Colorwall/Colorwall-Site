import { NextResponse } from "next/server";
import {
  POW_DIFFICULTY,
  addStrike,
  checkRateAndBan,
  getClientIp,
  getSyncSecret,
  hmacSign,
  isValidHex64,
  pruneExpired,
  sha256Hex,
  upsertAndListPlayers
} from "../../../lib/demise-sync";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const now = Date.now();
  pruneExpired(now);
  const ip = getClientIp(request);

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    addStrike(ip, "", now);
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const hwid = String(body?.hwid || "");
  const gate = checkRateAndBan(ip, isValidHex64(hwid) ? hwid : "", now);
  if (!gate.allowed) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const nonce = String(body?.nonce || "");
  const expiresAt = Number(body?.expiresAt || 0);
  const sig = String(body?.sig || "");
  const solution = String(body?.solution || "");
  const uuid = String(body?.uuid || "").toLowerCase();
  const username = String(body?.username || "").slice(0, 16);

  if (!isValidHex64(hwid) || !nonce || !sig || !solution || !uuid || !username || now > expiresAt) {
    addStrike(ip, hwid, now);
    return NextResponse.json({ error: "Invalid or expired challenge" }, { status: 403 });
  }

  const expectedSig = hmacSign(getSyncSecret(), `${nonce}|${hwid}|${POW_DIFFICULTY}|${expiresAt}`);
  if (sig !== expectedSig) {
    addStrike(ip, hwid, now);
    return NextResponse.json({ error: "Invalid challenge signature" }, { status: 403 });
  }

  const powHash = sha256Hex(`${nonce}:${hwid}:${solution}`);
  if (!powHash.startsWith("0".repeat(POW_DIFFICULTY))) {
    addStrike(ip, hwid, now);
    return NextResponse.json({ error: "Invalid PoW solution" }, { status: 403 });
  }

  const cosmetics3d = Array.isArray(body?.cosmetics3d)
    ? body.cosmetics3d.slice(0, 16).map((x) => String(x).slice(0, 48))
    : [];

  const players = upsertAndListPlayers(
    {
      uuid,
      username,
      headBadge: Boolean(body?.headBadge),
      cape: body?.cape ? String(body.cape).slice(0, 64) : "",
      cosmetics3d
    },
    now
  );

  return NextResponse.json({ ok: true, players }, { headers: { "Cache-Control": "no-store" } });
}
