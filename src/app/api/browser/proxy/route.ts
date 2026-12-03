import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

const BLOCK_TAGS = [
  "script",
  "noscript",
  "iframe",
  "embed",
  "object",
  "canvas",
  "video",
  "audio",
  "template",
  "portal",
  "math",
  "frame",
  "frameset",
];

function sanitizeHtml(
  html: string,
  baseUrl: string,
  raw = false
): { html: string; title: string } {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = (titleMatch?.[1] ?? "").replace(/\s+/g, " ").trim().slice(0, 120);

  let out = html;

  // strip dangerous / non-renderable blocks (raw mode keeps them: the
  // page's own scripts must run so real web apps work inside the OS)
  const tags = raw
    ? ["noscript", "template", "portal", "frameset"]
    : BLOCK_TAGS;
  for (const tag of tags) {
    const pair = new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, "gi");
    const solo = new RegExp(`<${tag}\\b[^>]*(?:\\/)?>`, "gi");
    const close = new RegExp(`<\\/${tag}>`, "gi");
    out = out.replace(pair, " ").replace(solo, " ").replace(close, " ");
  }

  // meta CSP would block the app's own scripts inside the sandbox
  out = out.replace(/<meta\s+http-equiv=["']?content-security-policy[^>]*>/gi, "");

  // raw mode keeps forms (logins must work); safe mode removes form tags
  if (!raw) {
    out = out.replace(/<form\b[^>]*>/gi, "").replace(/<\/form>/gi, "");
  }

  // keep only stylesheet <link> tags, drop the rest (preload/prefetch/etc.)
  out = out.replace(/<link\b(?![^>]*rel\s*=\s*["']?stylesheet)[^>]*>/gi, "");

  // drop our own injected base/meta if the page had one
  out = out.replace(/<base\b[^>]*>/gi, "");
  out = out.replace(/<meta\s+name=["']?referrer[^>]*>/gi, "");

  if (!raw) {
    // remove inline event handlers
    out = out.replace(/\son[a-z]+\s*=\s*(".*?"|'.*?'|[^\s>]+)/gi, "");
  }

  // neutralize javascript: urls
  out = out.replace(/(href|src)\s*=\s*["']\s*javascript:[^"']*["']/gi, '$1="#"');

  // remove srcset to keep only resolved base-relative src
  if (!raw) {
    out = out.replace(/\ssrcset\s*=\s*(".*?"|'.*?'|[^\s>]+)/gi, "");
  }

  // add referrer policy to images
  out = out.replace(/<img\b(?![^>]*referrerpolicy)/gi, '<img referrerpolicy="no-referrer" loading="lazy"');

  // strip comments
  out = out.replace(/<!--[\s\S]*?-->/g, " ");

  // intercept link clicks (and simple form submits) and hand them to the host
  const nav = `<script>(function(){var BASE='${baseUrl}';document.addEventListener('click',function(e){var t=e.target;while(t&&t.tagName!=='A'){t=t.parentElement;}if(!t){return;}var h=t.getAttribute('href')||'';if(!h||h.charAt(0)==='#'){return;}e.preventDefault();parent.postMessage({__coolkidNav:h},'*');},true);document.addEventListener('submit',function(e){var f=e.target;if(!f||!f.tagName||f.tagName!=='FORM'){return;}var m=(f.getAttribute('method')||'get').toLowerCase();e.preventDefault();try{var u=new URL(f.action||BASE,BASE);if(m==='get'){new FormData(f).forEach(function(v,k){if(typeof v==='string'){u.searchParams.set(k,v);}});}parent.postMessage({__coolkidNav:u.toString()},'*');}catch(err){}},true);})();</script>`;

  const head = `<base href="${baseUrl}"><meta name="referrer" content="no-referrer">${nav}`;

  if (/<head[^>]*>/i.test(out)) {
    out = out.replace(/<head([^>]*)>/i, `<head$1>${head}`);
  } else {
    out = head + out;
  }

  return { html: out, title };
}

async function directFetch(url: string) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      redirect: "follow",
      headers: {
        "User-Agent": UA,
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const type = res.headers.get("content-type") ?? "";
    if (!/html|text\/plain|xml/i.test(type)) throw new Error("not html");
    const text = (await res.text()).slice(0, 3_000_000);
    return { html: text, url: res.url || url };
  } finally {
    clearTimeout(timer);
  }
}

async function sdkPageReader(url: string) {
  const mod = (await import("z-ai-web-dev-sdk")).default;
  const zai = await mod.create();
  const r = await zai.functions.invoke("page_reader", { url });
  if (r?.data?.html) {
    return { html: r.data.html, url: r.data.url || url, title: r.data.title };
  }
  throw new Error("page_reader empty");
}

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("raw") === "1";
  const target = req.nextUrl.searchParams.get("url");
  if (!target) {
    return NextResponse.json({ ok: false, error: "missing url" }, { status: 400 });
  }

  let url: URL;
  try {
    url = new URL(target);
  } catch {
    return NextResponse.json({ ok: false, error: "invalid url" }, { status: 400 });
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return NextResponse.json({ ok: false, error: "bad protocol" }, { status: 400 });
  }

  try {
    let html: string;
    let finalUrl = url.toString();
    let sdkTitle: string | undefined;
    try {
      const r = await directFetch(finalUrl);
      html = r.html;
      finalUrl = r.url;
    } catch {
      const r = await sdkPageReader(finalUrl);
      html = r.html;
      finalUrl = r.url;
      sdkTitle = r.title;
    }

    const clean = sanitizeHtml(html, finalUrl, raw);
    return NextResponse.json({
      ok: true,
      url: finalUrl,
      title: clean.title || sdkTitle || new URL(finalUrl).hostname,
      html: clean.html,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "failed to load page";
    return NextResponse.json(
      { ok: false, error: message.slice(0, 200), url: url.toString() },
      { status: 502 }
    );
  }
}
