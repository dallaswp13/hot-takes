import "server-only";

const PRIVATE = /^(localhost|.*\.local|.*\.internal|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.|\[?::1\]?|\[?f[cd][0-9a-f]{2}:)/i;

/** Only public http(s) pages: no local or private-network addresses. */
export function publicUrl(raw: string): URL | null {
  try {
    const u = new URL(raw.trim());
    if (!/^https?:$/.test(u.protocol) || PRIVATE.test(u.hostname) || u.username || u.password) return null;
    return u;
  } catch {
    return null;
  }
}

const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

/** Fetch with a timeout, a byte cap, and redirects re-checked against publicUrl. */
export async function fetchLimited(url: URL, maxBytes: number, accept: string): Promise<{ res: Response; body: Uint8Array } | null> {
  let current = url;
  for (let hop = 0; hop < 5; hop++) {
    const res = await fetch(current, { redirect: "manual", headers: { "User-Agent": UA, Accept: accept, "Accept-Language": "en-US,en;q=0.9" }, signal: AbortSignal.timeout(10000) });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      const next = publicUrl(new URL(res.headers.get("location")!, current).toString());
      if (!next) return null;
      current = next;
      continue;
    }
    if (!res.ok || !res.body) return null;
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) { await reader.cancel(); break; }
      chunks.push(value);
    }
    const body = new Uint8Array(Math.min(size, maxBytes));
    let o = 0;
    for (const c of chunks) { body.set(c.subarray(0, body.length - o), o); o += c.byteLength; if (o >= body.length) break; }
    return { res, body };
  }
  return null;
}
