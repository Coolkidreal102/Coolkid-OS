import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Coolkid Engine — a Google-engine-style runtime pipe.
 *
 * Instead of pointing an <iframe> straight at a site (which their
 * X-Frame-Options / CSP headers block), the engine fetches the page
 * server-side, strips the embed-blocking headers, and serves it from
 * OUR origin. A shim injected into the HTML hooks fetch()/XHR so the
 * site's own API calls flow back through the engine too — no CORS,
 * no blocked frame. The result behaves like a real browser engine
 * rendering the app inside the OS.
 */

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

/** response headers that must never reach the kiosk frame */
const STRIP_RESPONSE_HEADERS = new Set([
  "x-frame-options",
  "content-security-policy",
  "content-security-policy-report-only",
  "cross-origin-opener-policy",
  "cross-origin-embedder-policy",
  "cross-origin-resource-policy",
  "content-encoding",
  "content-length",
  "transfer-encoding",
  "strict-transport-security",
  "permissions-policy",
  "clear-site-data",
]);

/* ------------------------------------------------------------------ */
/* The engine shim — injected into every HTML document                 */
/* ------------------------------------------------------------------ */

function engineShim(baseUrl: string): string {
  // NOTE: plain ES5-ish, single quotes — spliced straight into arbitrary HTML.
  const shim = `
(function(){
  var BASE='${baseUrl}';
  function abs(u){try{return new URL(u,BASE).toString();}catch(e){return null;}}
  function here(u){try{return new URL(u,location.href).host===location.host;}catch(e){return false;}}
  function pipe(u){return location.origin+'/api/engine?url='+encodeURIComponent(u);}
  try{
    var of=window.fetch;
    if(of){
      window.fetch=function(input,init){
        try{
          if(typeof input==='string'){
            var a=abs(input);
            if(a&&!here(a)&&a.indexOf('/api/engine')!==0)input=pipe(a);
          }else if(input&&input.url){
            var b=abs(input.url);
            if(b&&!here(b))input=new Request(pipe(b),input);
          }
        }catch(e){}
        return of.call(window,input,init);
      };
    }
  }catch(e){}
  try{
    var xo=XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open=function(m,u){
      try{
        if(typeof u==='string'){
          var a=abs(u);
          if(a&&!here(a)&&a.indexOf('/api/engine')!==0)arguments[1]=pipe(a);
        }
      }catch(e){}
      return xo.apply(this,arguments);
    };
  }catch(e){}
  try{
    if(navigator.serviceWorker){
      navigator.serviceWorker.register=function(){return Promise.reject(new Error('engine: sw disabled'));};
    }
  }catch(e){}
  document.addEventListener('click',function(e){
    var t=e.target;while(t&&t.tagName!=='A'){t=t.parentElement;}
    if(!t)return;
    var h=t.getAttribute('href')||'';
    if(!h||h.charAt(0)==='#')return;
    if((t.getAttribute('target')||'').toLowerCase()==='_blank')return;
    var a=abs(h);if(!a)return;
    e.preventDefault();
    try{parent.postMessage({__coolkidEngine:'nav',url:a},'*');}catch(err){}
  },true);
  var ping=function(){try{parent.postMessage({__coolkidEngine:'alive',url:BASE},'*');}catch(e){}};
  if(document.readyState!=='loading')ping();
  else document.addEventListener('DOMContentLoaded',ping);
  window.addEventListener('load',ping);
})();`;
  return `<script data-coolkid-engine="1">${shim}</script>`;
}

/* ------------------------------------------------------------------ */
/* HTML rewriting                                                      */
/* ------------------------------------------------------------------ */

function rewriteHtml(html: string, baseUrl: string): string {
  let out = html;
  // their CSP would block the engine shim + their own scripts
  out = out.replace(
    /<meta\s+http-equiv=["']?content-security-policy[^>]*>/gi,
    ""
  );
  // drop any existing base — ours wins
  out = out.replace(/<base\b[^>]*>/gi, "");
  // drop noscript interstitials
  out = out.replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, "");

  const inject =
    `<base href="${baseUrl}">` +
    `<meta name="referrer" content="no-referrer">` +
    engineShim(baseUrl);

  if (/<head[^>]*>/i.test(out)) {
    out = out.replace(/<head([^>]*)>/i, `<head$1>${inject}`);
  } else {
    out = inject + out;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* The pipe                                                            */
/* ------------------------------------------------------------------ */

/** Akamai-style interstitials that mean "your egress IP is not welcome" */
const BLOCK_MARKERS =
  /VPN, proxy|unblocker|are you a robot|g-recaptcha|captcha-form|Access to this page has been denied/i;

/** short-lived cache so reloads don't hammer the same edge */
const htmlCache = new Map<string, { at: number; body: string }>();
const HTML_CACHE_MS = 90000;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function looksBlocked(html: string): boolean {
  return BLOCK_MARKERS.test(html.slice(0, 8000));
}

async function fetchUpstream(
  url: URL,
  fwd: Record<string, string>,
  method: "GET" | "POST",
  body?: ArrayBuffer,
  signal?: AbortSignal
) {
  return fetch(url.toString(), {
    method,
    headers: fwd,
    body: method === "POST" && body && body.byteLength > 0 ? body : undefined,
    redirect: "follow",
    signal,
  });
}

async function pipe(req: NextRequest, method: "GET" | "POST") {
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

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 25000);

  // forward a useful subset of the caller's headers
  const fwd: Record<string, string> = {
    "User-Agent": UA,
    Accept:
      req.headers.get("accept") ??
      "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
    "Accept-Language": req.headers.get("accept-language") ?? "en-US,en;q=0.9",
    // make upstream believe the call is same-origin (their APIs check this)
    Origin: url.origin,
    Referer: url.origin + "/",
  };
  const ct = req.headers.get("content-type");
  if (ct) fwd["Content-Type"] = ct;
  const xr = req.headers.get("x-requested-with");
  if (xr) fwd["X-Requested-With"] = xr;

  try {
    /* HTML GET: serve from the short-lived cache when fresh */
    const cacheable = method === "GET";
    if (cacheable) {
      const hit = htmlCache.get(url.toString());
      if (hit && Date.now() - hit.at < HTML_CACHE_MS) {
        return new NextResponse(hit.body, {
          status: 200,
          headers: {
            "content-type": "text/html; charset=utf-8",
            "cache-control": "no-store",
          },
        });
      }
    }

    const body = method === "POST" ? await req.arrayBuffer() : undefined;

    let res = await fetchUpstream(url, fwd, method, body, ctrl.signal);
    let resUrl = res.url || url.toString();
    let ctype = res.headers.get("content-type") ?? "application/octet-stream";

    /* HTML: detect the egress-reputation interstitial and retry quietly */
    if (/text\/html|application\/xhtml/i.test(ctype)) {
      let text = await res.text();
      if (looksBlocked(text)) {
        for (const delay of [700, 1600]) {
          await sleep(delay);
          const retryCtrl = new AbortController();
          const retryTimer = setTimeout(() => retryCtrl.abort(), 20000);
          try {
            res = await fetchUpstream(url, fwd, "GET", undefined, retryCtrl.signal);
            resUrl = res.url || url.toString();
            ctype = res.headers.get("content-type") ?? ctype;
            if (/text\/html|application\/xhtml/i.test(ctype)) {
              text = await res.text();
              if (!looksBlocked(text)) break;
            } else {
              break;
            }
          } catch {
            /* retry failed — keep the blocked text */
          } finally {
            clearTimeout(retryTimer);
          }
        }
      }

      if (looksBlocked(text)) {
        /* the engine refuses to show provider scare screens — hand the
           decision back to the kiosk, which offers the real app */
        const blockedPage =
          `<!doctype html><html><body style="background:#0b0710;margin:0">` +
          `<script>parent.postMessage({__coolkidEngine:'blocked'},'*');</script>` +
          `</body></html>`;
        return new NextResponse(blockedPage, {
          status: 200,
          headers: {
            "content-type": "text/html; charset=utf-8",
            "cache-control": "no-store",
          },
        });
      }

      const html = rewriteHtml(text, resUrl);
      if (cacheable) {
        htmlCache.set(url.toString(), { at: Date.now(), body: html });
        if (htmlCache.size > 12) {
          const oldest = [...htmlCache.entries()].sort((a, b) => a[1].at - b[1].at)[0];
          if (oldest) htmlCache.delete(oldest[0]);
        }
      }
      return new NextResponse(html, {
        status: 200,
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store",
        },
      });
    }

    /* everything else (JSON APIs, css, fonts, media) → clean pass-through */
    const headers = new Headers();
    for (const [k, v] of res.headers.entries()) {
      if (!STRIP_RESPONSE_HEADERS.has(k.toLowerCase())) headers.set(k, v);
    }
    headers.set("cache-control", "no-store");
    if (!headers.get("content-type")) headers.set("content-type", ctype);
    return new NextResponse(res.body, {
      status: res.status,
      headers,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "engine pipe failed";
    return NextResponse.json(
      { ok: false, error: msg.slice(0, 200), url: url.toString() },
      { status: 502 }
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(req: NextRequest) {
  return pipe(req, "GET");
}

export async function POST(req: NextRequest) {
  return pipe(req, "POST");
}
