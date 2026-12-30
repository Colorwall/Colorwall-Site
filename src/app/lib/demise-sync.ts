import crypto from "node:crypto";

export const POW_DIFFICULTY = 4;
const CHALLENGE_TTL_MS = 30_000;
const PLAYER_TTL_MS = 90_000;
const RATE_WINDOW_MS = 60_000;
const MAX_REQ_PER_WINDOW = 24;
const BAN_DURATION_MS = 15 * 60_000;
const MAX_STRIKES = 5;

export interface SyncedPlayerRecord {
  uuid: string;
  username: string;
  headBadge: boolean;
  cape: string;
  cosmetics3d: string[];
  updatedAt: number;
}

const activePlayers = new Map<string, SyncedPlayerRecord>();
const rateBuckets = new Map<string, { windowStart: number; count: number }>();
const strikeCounts = new Map<string, number>();
const bannedKeys = new Map<string, number>();

export function getClientIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

export function isValidHex64(val: unknown): val is string {
  return typeof val === "string" && /^[a-f0-9]{64}$/i.test(val);
}

export function pruneExpired(now: number): void {
  for (const [k, exp] of bannedKeys) {
    if (now >= exp) bannedKeys.delete(k);
  }
  for (const [k, entry] of activePlayers) {
    if (now - entry.updatedAt > PLAYER_TTL_MS) activePlayers.delete(k);
  }
  for (const [k, bucket] of rateBuckets) {
    if (now - bucket.windowStart > RATE_WINDOW_MS) rateBuckets.delete(k);
  }
}

export function checkRateAndBan(
  ip: string,
  hwid: string,
  now: number
): { allowed: true } | { allowed: false; status: number; error: string } {
  const ipBanUntil = bannedKeys.get(`ip:${ip}`) || 0;
  const hwidBanUntil = hwid ? bannedKeys.get(`hwid:${hwid}`) || 0 : 0;
  if (now < ipBanUntil || now < hwidBanUntil) {
    return { allowed: false, status: 403, error: "Temporarily banned due to abuse" };
  }

  for (const key of [`ip:${ip}`, ...(hwid ? [`hwid:${hwid}`] : [])]) {
    let bucket = rateBuckets.get(key);
    if (!bucket || now - bucket.windowStart >= RATE_WINDOW_MS) {
      bucket = { windowStart: now, count: 0 };
      rateBuckets.set(key, bucket);
    }
    bucket.count += 1;
    if (bucket.count > MAX_REQ_PER_WINDOW) {
      return { allowed: false, status: 429, error: "Rate limit exceeded" };
    }
  }
  return { allowed: true };
}

export function addStrike(ip: string, hwid: string, now: number): void {
  for (const key of [`ip:${ip}`, ...(hwid ? [`hwid:${hwid}`] : [])]) {
    const next = (strikeCounts.get(key) || 0) + 1;
    strikeCounts.set(key, next);
    if (next >= MAX_STRIKES) {
      bannedKeys.set(key, now + BAN_DURATION_MS);
      strikeCounts.delete(key);
    }
  }
}

export function getSyncSecret(): string {
  return process.env.DEMISE_SYNC_SECRET || "demise-colorwall-sync-key";
}

export function hmacSign(secret: string, payload: string): string {
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

export function sha256Hex(input: string): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

export function issueChallenge(hwid: string, now: number) {
  const nonce = crypto.randomUUID().replace(/-/g, "");
  const expiresAt = now + CHALLENGE_TTL_MS;
  const sig = hmacSign(getSyncSecret(), `${nonce}|${hwid}|${POW_DIFFICULTY}|${expiresAt}`);
  return { nonce, difficulty: POW_DIFFICULTY, expiresAt, sig };
}

export function upsertAndListPlayers(record: Omit<SyncedPlayerRecord, "updatedAt">, now: number) {
  activePlayers.set(record.uuid, { ...record, updatedAt: now });
  const players: Omit<SyncedPlayerRecord, "updatedAt">[] = [];
  for (const entry of activePlayers.values()) {
    if (players.length >= 250) break;
    players.push({
      uuid: entry.uuid,
      username: entry.username,
      headBadge: entry.headBadge,
      cape: entry.cape,
      cosmetics3d: entry.cosmetics3d
    });
  }
  return players;
}
