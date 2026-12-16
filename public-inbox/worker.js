// SkyPost 公开收件箱 v2 (2026-11-18)
// 只读展示 Cloud Mail D1 中某个受支持域名地址收到的邮件（含无人收件）。
// 绑定: D1 变量名 db -> cloud-mail 数据库。无密码，知地址者可看，勿用于重要账号。
const DOMAIN = "skypost.ccwu.cc";
const DOMAINS = ["skypost.ccwu.cc", "liu492.ccwu.cc", "cloudpost.ccwu.cc", "skypost.de5.net", "skypost.us.ci", "skypost.cc.cd", "mailpost.ccwu.cc", "skypost.eu.cc", "liu492.eu.cc", "skypost.kdns.fr", "cloudpost.kdns.fr", "skypost.indevs.in", "skypost.sryze.cc", "liu492.loc.cc", "ll123.loc.cc", "skypost.gv.uy"];

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

function fmtTime(utcText) {
  if (!utcText) return "";
  const d = new Date(String(utcText).replace(" ", "T") + "Z");
  if (isNaN(d)) return esc(utcText);
  return d.toLocaleString("zh-CN", { timeZone: "Asia/Shanghai", hour12: false });
}

function htmlToText(html) {
  if (!html) return "";
  return String(html)
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|tr|li|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function page(title, body) {
  return `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${esc(title)}</title>
<meta name="color-scheme" content="light dark">
<style>
:root{
  --accent:#0071E3;--accent-hover:#0077ED;--accent-tint:rgba(0,113,227,.10);--accent-border:rgba(0,113,227,.20);
  --bg:#F5F5F7;--surface:#FFFFFF;--surface-hover:#FBFBFD;--text:#1D1D1F;--text-2:#86868B;
  --hairline:rgba(0,0,0,.06);--hairline-strong:rgba(0,0,0,.12);
  --glass:rgba(255,255,255,.72);--warn-bg:rgba(255,159,10,.12);--warn-text:#7A5200;--warn-border:rgba(255,159,10,.28);
  --shadow:0 1px 2px rgba(0,0,0,.03);--ease:cubic-bezier(.28,.11,.32,1);
}
@media (prefers-color-scheme:dark){
  :root{
    --accent:#0A84FF;--accent-hover:#3395FF;--accent-tint:rgba(10,132,255,.16);--accent-border:rgba(10,132,255,.32);
    --bg:#000000;--surface:#1C1C1E;--surface-hover:#242426;--text:#F5F5F7;--text-2:#98989F;
    --hairline:rgba(255,255,255,.10);--hairline-strong:rgba(255,255,255,.18);
    --glass:rgba(28,28,30,.72);--warn-bg:rgba(255,159,10,.14);--warn-text:#F5C04E;--warn-border:rgba(255,159,10,.30);
    --shadow:0 1px 2px rgba(0,0,0,.30);
  }
}
*{box-sizing:border-box}
body{font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,"Helvetica Neue","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;margin:0;background:var(--bg);color:var(--text);-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
.topbar{position:sticky;top:0;z-index:20;background:var(--glass);-webkit-backdrop-filter:blur(20px) saturate(180%);backdrop-filter:blur(20px) saturate(180%);box-shadow:inset 0 -1px 0 0 var(--hairline),inset 0 1px 0 0 rgba(255,255,255,.35)}
.topbar-in{max-width:760px;margin:0 auto;padding:13px 20px;display:flex;align-items:baseline;gap:8px}
.brand{font-size:15px;font-weight:700;letter-spacing:-.01em}
.brand-sub{font-size:13px;color:var(--text-2)}
.wrap{max-width:760px;margin:0 auto;padding:28px 20px 56px}
h1{font-size:24px;font-weight:700;letter-spacing:-.02em;margin:4px 0 6px;word-break:break-all}
.sub{color:var(--text-2);font-size:13px;line-height:1.6;margin-bottom:20px}
.card{background:var(--surface);border:1px solid var(--hairline);border-radius:16px;padding:16px 18px;margin-bottom:12px;box-shadow:var(--shadow)}
a.card{display:block;text-decoration:none;color:inherit;transition:background-color 150ms var(--ease)}
a.card:hover{background:var(--surface-hover)}
.subj{font-size:16px;font-weight:600;letter-spacing:-.01em;margin-bottom:4px;word-break:break-all}
.meta{color:var(--text-2);font-size:13px;line-height:1.6;word-break:break-all}
.code{display:inline-block;background:var(--accent-tint);border:1px solid var(--accent-border);color:var(--accent);
font-size:28px;font-weight:700;font-variant-numeric:tabular-nums;letter-spacing:.14em;line-height:1.25;border-radius:999px;padding:7px 18px 7px 20px;margin-top:10px}
pre{white-space:pre-wrap;word-break:break-word;font-size:14.5px;line-height:1.7;margin:0;color:var(--text)}
input[type=text]{width:100%;padding:13px 16px;border:1px solid var(--hairline-strong);border-radius:12px;font-size:16px;background:var(--surface);color:var(--text);outline:none;transition:border-color 200ms var(--ease),box-shadow 200ms var(--ease)}
input[type=text]:focus{border-color:var(--accent);box-shadow:0 0 0 4px var(--accent-tint)}
button{margin-top:12px;width:100%;padding:13px;border:0;border-radius:999px;background:var(--accent);color:#fff;font-size:16px;font-weight:600;letter-spacing:-.01em;cursor:pointer;transition:background-color 200ms var(--ease)}
button:hover{background:var(--accent-hover)}
.btn{display:inline-block;margin-top:16px;padding:8px 14px;border-radius:999px;color:var(--accent);text-decoration:none;font-size:14px;font-weight:600;transition:background-color 150ms var(--ease)}
.btn:hover{background:var(--accent-tint)}
.empty{color:var(--text-2);text-align:center;padding:48px 0;line-height:1.7}
.warn{background:var(--warn-bg);color:var(--warn-text);border:1px solid var(--warn-border);border-radius:12px;padding:12px 14px;font-size:13px;line-height:1.6;margin-bottom:20px}
@media (prefers-reduced-transparency:reduce){.topbar{background:var(--surface);-webkit-backdrop-filter:none;backdrop-filter:none}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
</style></head><body><header class="topbar"><div class="topbar-in"><span class="brand">SkyPost</span><span class="brand-sub">公开收件箱</span></div></header><div class="wrap">${body}</div></body></html>`;
}

function validAddr(a) {
  const m = /^[a-z0-9._%+-]+@([a-z0-9.-]+)$/.exec(a);
  return !!m && DOMAINS.includes(m[1]);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/favicon.ico") return new Response(null, { status: 204 });
    const inbox = (url.searchParams.get("inbox") || "").trim().toLowerCase();
    const headers = { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" };

    if (!inbox) {
      const body = `<h1>SkyPost 公开收件箱</h1>
<div class="sub">输入完整的邮箱地址，查看它收到的邮件（支持 @${DOMAINS.join("、@")}）</div>
<div class="warn">公开页面无密码，知道地址的人都能看。只适合接验证码、注册小号，别收重要邮件。邮件保留 7 天后自动删除。</div>
<form method="get"><input type="text" name="inbox" placeholder="例如 abc@${DOMAIN}" autocomplete="off">
<button type="submit">查看收件箱</button></form>`;
      return new Response(page("SkyPost 公开收件箱", body), { headers });
    }

    if (!validAddr(inbox)) {
      return new Response(page("地址不对", `<h1>地址不对</h1><div class="sub">只支持 @${DOMAINS.join("、@")} 的完整地址</div><a class="btn" href="/">← 返回</a>`), { headers, status: 400 });
    }

    const id = url.searchParams.get("id");
    if (id) {
      const row = await env.db.prepare(
        "SELECT email_id, send_email, name, subject, code, text, content, create_time FROM email WHERE email_id = ? AND LOWER(to_email) = ? AND type = 0 AND is_del = 0 AND status IN (0, 7)"
      ).bind(Number(id), inbox).first();
      if (!row) {
        return new Response(page("没找到", `<h1>没找到这封邮件</h1><div class="sub">可能已超过 7 天被自动清理</div><a class="btn" href="/?inbox=${encodeURIComponent(inbox)}">← 回到收件箱</a>`), { headers, status: 404 });
      }
      const text = (row.text && row.text.trim()) ? row.text : htmlToText(row.content);
      const body = `<h1 class="subj">${esc(row.subject) || "(无主题)"}</h1>
<div class="meta">发件人：${esc(row.name ? row.name + " <" + row.send_email + ">" : row.send_email)}<br>收件人：${esc(inbox)}<br>时间：${fmtTime(row.create_time)}（北京时间）</div>
${row.code ? `<div class="code">${esc(row.code)}</div>` : ""}
<div class="card" style="margin-top:14px"><pre>${esc(text) || "(无正文)"}</pre></div>
<a class="btn" href="/?inbox=${encodeURIComponent(inbox)}">← 回到收件箱</a>`;
      return new Response(page(row.subject || "邮件详情", body), { headers });
    }

    const { results } = await env.db.prepare(
      "SELECT email_id, send_email, name, subject, code, create_time FROM email WHERE LOWER(to_email) = ? AND type = 0 AND is_del = 0 AND status IN (0, 7) ORDER BY email_id DESC LIMIT 50"
    ).bind(inbox).all();

    const list = results.length
      ? results.map((r) => `<a class="card" href="/?inbox=${encodeURIComponent(inbox)}&id=${r.email_id}">
<div class="subj">${esc(r.subject) || "(无主题)"}</div>
<div class="meta">${esc(r.send_email)} · ${fmtTime(r.create_time)}</div>
${r.code ? `<span class="code">${esc(r.code)}</span>` : ""}</a>`).join("")
      : `<div class="empty">这个地址还没有收到邮件<br>（只显示最近 7 天内的）</div>`;

    const body = `<h1>${esc(inbox)}</h1>
<div class="sub">共 ${results.length} 封 · 页面每 60 秒自动刷新 · 邮件保留 7 天</div>
${list}
<a class="btn" href="/">← 查其他地址</a>
<script>setTimeout(function(){location.reload()},60000)</script>`;
    return new Response(page(inbox + " 的收件箱", body), { headers });
  },
};
