import { headers } from "next/headers";

// Cloudflare's published edge ranges (https://www.cloudflare.com/ips/), checked 2026-12-16.
const CLOUDFLARE_RANGES = [
  "173.245.48.0/20",
  "103.21.244.0/22",
  "103.22.200.0/22",
  "103.31.4.0/22",
  "141.101.64.0/18",
  "108.162.192.0/18",
  "190.93.240.0/20",
  "188.114.96.0/20",
  "197.234.240.0/22",
  "198.41.128.0/17",
  "162.158.0.0/15",
  "104.16.0.0/13",
  "104.24.0.0/14",
  "172.64.0.0/13",
  "131.0.72.0/22",
  "2400:cb00::/32",
  "2606:4700::/32",
  "2803:f800::/32",
  "2405:b500::/32",
  "2405:8100::/32",
  "2a06:98c0::/29",
  "2c0f:f248::/32",
];

/** An IP as a number plus its bit width, or null if it doesn't parse. */
function parseIp(ip: string): { value: bigint; bits: 32 | 128 } | null {
  const v4 = ip.startsWith("::ffff:") ? ip.slice(7) : ip; // IPv4-mapped IPv6
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(v4)) {
    const parts = v4.split(".").map(Number);
    if (parts.some((p) => p > 255)) return null;
    return { value: parts.reduce((acc, p) => (acc << BigInt(8)) | BigInt(p), BigInt(0)), bits: 32 };
  }
  if (!ip.includes(":")) return null;
  const [head, tail = ""] = ip.split("::");
  const h = head ? head.split(":") : [];
  const t = ip.includes("::") ? (tail ? tail.split(":") : []) : [];
  if (h.length + t.length > 8) return null;
  const groups = ip.includes("::") ? [...h, ...Array(8 - h.length - t.length).fill("0"), ...t] : h;
  if (groups.length !== 8 || groups.some((g) => !/^[0-9a-f]{1,4}$/i.test(g))) return null;
  return { value: groups.reduce((acc, g) => (acc << BigInt(16)) | BigInt(parseInt(g, 16)), BigInt(0)), bits: 128 };
}

function inRange(ip: string, cidr: string): boolean {
  const [base, len] = cidr.split("/");
  const a = parseIp(ip);
  const b = parseIp(base);
  if (!a || !b || a.bits !== b.bits) return false;
  const shift = BigInt(a.bits - Number(len));
  return a.value >> shift === b.value >> shift;
}

const isCloudflare = (ip: string) => CLOUDFLARE_RANGES.some((r) => inRange(ip, r));

/**
 * The visitor's IP.
 *
 * Dokploy's Traefik sets X-Real-IP to whoever connected to it, and does not
 * trust a client's own X-Forwarded-* headers. When that connection comes from
 * Cloudflare (domain proxied, orange cloud), the visitor is in CF-Connecting-IP.
 * That header is believed only then: with the proxy off anyone could send it.
 */
export async function clientIp(): Promise<string> {
  const h = await headers();
  const peer = h.get("x-real-ip")?.trim() || h.get("x-forwarded-for")?.split(",")[0]?.trim() || "";
  const cf = h.get("cf-connecting-ip")?.trim();
  if (cf && peer && isCloudflare(peer)) return cf;
  return peer || "unknown";
}
