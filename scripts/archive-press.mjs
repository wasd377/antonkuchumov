#!/usr/bin/env node
/**
 * Save local archival copies of live press items from data/press.json.
 * These files stay off the public site until an original page disappears.
 * Re-run this script to refresh snapshots while the original URLs still open.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PRESS_PATH = path.join(ROOT, "data", "press.json");
const ARCHIVE_DIR = path.join(ROOT, "archive", "press");
const CHROME = process.env.CHROME_PATH || "google-chrome";
const DEBUG_PORT = Number(process.env.ARCHIVE_CHROME_PORT || 9333);
const USER_AGENT =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36";

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function writeFile(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content);
}

function isYoutube(url) {
  return /(?:youtube\.com|youtu\.be)\//i.test(url);
}

async function waitForChrome(port, timeoutMs = 20000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (res.ok) return await res.json();
    } catch {
      // Chrome is still starting.
    }
    await sleep(200);
  }
  throw new Error(`Chrome DevTools did not start on port ${port}`);
}

class Cdp {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.nextId = 1;
    this.pending = new Map();
  }

  async connect() {
    this.ws = new WebSocket(this.wsUrl);
    this.ws.addEventListener("message", (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
    await new Promise((resolve, reject) => {
      this.ws.addEventListener("open", resolve, { once: true });
      this.ws.addEventListener("error", reject, { once: true });
    });
  }

  send(method, params = {}, timeoutMs = 60000) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP timeout: ${method}`));
      }, timeoutMs);
      this.pending.set(id, {
        resolve: (value) => {
          clearTimeout(timer);
          resolve(value);
        },
        reject: (err) => {
          clearTimeout(timer);
          reject(err);
        },
      });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    try {
      this.ws?.close();
    } catch {
      // Ignore close errors.
    }
  }
}

async function fetchRaw(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "user-agent": USER_AGENT,
        accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "accept-language": "ru,en;q=0.8",
      },
    });
    const buf = Buffer.from(await res.arrayBuffer());
    return {
      ok: res.ok,
      status: res.status,
      finalUrl: res.url,
      contentType: res.headers.get("content-type") || "",
      body: buf,
    };
  } finally {
    clearTimeout(timer);
  }
}

function extractReadableHtml(html, pageUrl) {
  const withoutScripts = html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, "");
  const articleMatch =
    withoutScripts.match(/<article[\s\S]*?<\/article>/i) ||
    withoutScripts.match(/<main[\s\S]*?<\/main>/i);
  const chunk = articleMatch ? articleMatch[0] : withoutScripts;
  const text = chunk
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h1|h2|h3|h4|li|tr|blockquote)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
  return { html: chunk, text, pageUrl };
}

async function archiveOne(cdp, item) {
  const dir = path.join(ARCHIVE_DIR, item.id);
  fs.mkdirSync(dir, { recursive: true });
  const fetchedAt = new Date().toISOString();
  const meta = {
    id: item.id,
    year: item.year,
    outlet: item.outlet,
    title: item.title,
    url: item.url,
    fetchedAt,
    kind: isYoutube(item.url) ? "video" : "article",
    files: {},
    status: "pending",
  };

  try {
    const raw = await fetchRaw(item.url);
    meta.httpStatus = raw.status;
    meta.finalUrl = raw.finalUrl;
    meta.contentType = raw.contentType;
    if (raw.body?.length) {
      writeFile(path.join(dir, "source.html"), raw.body);
      meta.files.sourceHtml = "source.html";
      meta.sourceBytes = raw.body.length;
    }
  } catch (err) {
    meta.sourceError = String(err.message || err);
  }

  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Network.enable");
  await cdp.send("Emulation.setUserAgentOverride", { userAgent: USER_AGENT });
  await cdp.send("Page.navigate", { url: item.url }, 90000);
  await sleep(isYoutube(item.url) ? 8000 : 5000);

  const evalResult = await cdp.send("Runtime.evaluate", {
    expression: `({
      title: document.title,
      href: location.href,
      text: document.body ? document.body.innerText : "",
      html: document.documentElement ? document.documentElement.outerHTML : ""
    })`,
    returnByValue: true,
  });
  const page = evalResult.result?.value || {};
  meta.pageTitle = page.title || "";
  meta.renderedUrl = page.href || "";

  if (page.html) {
    writeFile(path.join(dir, "rendered.html"), page.html);
    meta.files.renderedHtml = "rendered.html";
    const extracted = extractReadableHtml(page.html, page.href || item.url);
    writeFile(path.join(dir, "article.txt"), `${extracted.text}\n`);
    meta.files.articleText = "article.txt";
    meta.articleChars = extracted.text.length;
  } else if (page.text) {
    writeFile(path.join(dir, "article.txt"), `${page.text}\n`);
    meta.files.articleText = "article.txt";
    meta.articleChars = page.text.length;
  }

  try {
    const snapshot = await cdp.send("Page.captureSnapshot", { format: "mhtml" }, 90000);
    if (snapshot.data) {
      writeFile(path.join(dir, "page.mhtml"), snapshot.data);
      meta.files.mhtml = "page.mhtml";
    }
  } catch (err) {
    meta.mhtmlError = String(err.message || err);
  }

  try {
    const pdf = await cdp.send(
      "Page.printToPDF",
      {
        printBackground: true,
        preferCSSPageSize: true,
        paperWidth: 8.27,
        paperHeight: 11.69,
      },
      90000
    );
    if (pdf.data) {
      writeFile(path.join(dir, "page.pdf"), Buffer.from(pdf.data, "base64"));
      meta.files.pdf = "page.pdf";
    }
  } catch (err) {
    meta.pdfError = String(err.message || err);
  }

  try {
    const shot = await cdp.send(
      "Page.captureScreenshot",
      { format: "png", captureBeyondViewport: true, fromSurface: true },
      90000
    );
    if (shot.data) {
      writeFile(path.join(dir, "page.png"), Buffer.from(shot.data, "base64"));
      meta.files.screenshot = "page.png";
    }
  } catch (err) {
    meta.screenshotError = String(err.message || err);
  }

  const text = fs.existsSync(path.join(dir, "article.txt"))
    ? fs.readFileSync(path.join(dir, "article.txt"), "utf8")
    : "";
  const haystack = `${meta.pageTitle}\n${text}`.toLowerCase();
  const errorPage = /can't be reached|err_connection_closed|502 bad gateway/.test(haystack);
  meta.mentionsSubject = /кучумов|kuchumov|workout|воркаут|sotka|сотка|street workout/.test(haystack);
  meta.status =
    !errorPage &&
    meta.mentionsSubject &&
    (meta.articleChars || 0) > 400 &&
    (meta.files.pdf || meta.files.mhtml || meta.files.renderedHtml || meta.files.sourceHtml)
      ? "saved"
      : "partial";

  writeFile(path.join(dir, "meta.json"), `${JSON.stringify(meta, null, 2)}\n`);
  return meta;
}

async function main() {
  const press = readJson(PRESS_PATH);
  const items = press.items.slice().sort((a, b) => b.year - a.year || a.id.localeCompare(b.id));
  fs.mkdirSync(ARCHIVE_DIR, { recursive: true });

  const profileDir = fs.mkdtempSync(path.join("/tmp", "press-archive-chrome-"));
  const chrome = spawn(
    CHROME,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--disable-dev-shm-usage",
      `--remote-debugging-port=${DEBUG_PORT}`,
      `--user-data-dir=${profileDir}`,
      "--window-size=1280,1800",
      "about:blank",
    ],
    { stdio: "ignore" }
  );

  const results = [];
  try {
    const version = await waitForChrome(DEBUG_PORT);
    const targets = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`).then((r) => r.json());
    const pageTarget = targets.find((t) => t.type === "page") || targets[0];
    const cdp = new Cdp(pageTarget.webSocketDebuggerUrl || version.webSocketDebuggerUrl);
    await cdp.connect();

    for (const item of items) {
      process.stdout.write(`Archiving ${item.id} ... `);
      try {
        const meta = await archiveOne(cdp, item);
        results.push(meta);
        console.log(`${meta.status} chars=${meta.articleChars || 0} subject=${meta.mentionsSubject}`);
      } catch (err) {
        const fail = {
          id: item.id,
          url: item.url,
          status: "failed",
          error: String(err.message || err),
          fetchedAt: new Date().toISOString(),
        };
        writeFile(path.join(ARCHIVE_DIR, item.id, "meta.json"), `${JSON.stringify(fail, null, 2)}\n`);
        results.push(fail);
        console.log(`failed: ${fail.error}`);
      }
      await sleep(1200);
    }
    cdp.close();
  } finally {
    chrome.kill("SIGTERM");
  }

  const index = {
    savedAt: new Date().toISOString(),
    count: results.length,
    saved: results.filter((r) => r.status === "saved").length,
    partial: results.filter((r) => r.status === "partial").length,
    failed: results.filter((r) => r.status === "failed").length,
    items: results.map((r) => ({
      id: r.id,
      url: r.url,
      status: r.status,
      articleChars: r.articleChars || 0,
      mentionsSubject: Boolean(r.mentionsSubject),
      files: r.files || {},
    })),
  };
  writeFile(path.join(ARCHIVE_DIR, "index.json"), `${JSON.stringify(index, null, 2)}\n`);
  console.log(JSON.stringify({ saved: index.saved, partial: index.partial, failed: index.failed }));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
