const token = process.env.GITHUB_TOKEN;
const apiKey = process.env.RESEND_API_KEY;
const recipient = process.env.DIGEST_TO;
const sender = process.env.DIGEST_FROM;

for (const [key, value] of Object.entries({ RESEND_API_KEY: apiKey, DIGEST_TO: recipient, DIGEST_FROM: sender })) {
  if (!value) throw new Error(`Missing required environment variable: ${key}`);
}

const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
const response = await fetch(`https://api.github.com/search/repositories?q=${encodeURIComponent(`created:>${since}`)}&sort=stars&order=desc&per_page=100`, {
  headers: { Accept: 'application/vnd.github+json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }
});
if (!response.ok) throw new Error(`GitHub API returned ${response.status}: ${await response.text()}`);
const { items = [] } = await response.json();
const recentItems = items.filter(repo => Date.parse(repo.created_at) >= Date.now() - 24 * 60 * 60 * 1000).slice(0, 12);
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const fmt = value => new Intl.NumberFormat('en', { notation: value > 9999 ? 'compact' : 'standard', maximumFractionDigits: 1 }).format(value || 0);
const dateLabel = new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', year: 'numeric', month: 'long', day: 'numeric' }).format(new Date());
const rows = recentItems.map((repo, index) => `<tr><td style="padding:18px 14px;border-bottom:1px solid #e8e8e2;color:#999;font:12px Arial">${String(index + 1).padStart(2, '0')}</td><td style="padding:18px 8px;border-bottom:1px solid #e8e8e2"><a href="${escapeHtml(repo.html_url)}" style="color:#25261f;text-decoration:none;font-weight:700">${escapeHtml(repo.full_name)}</a><div style="margin-top:6px;color:#777;font-size:13px;line-height:1.5">${escapeHtml(repo.description || '暂无项目简介')}</div></td><td style="padding:18px 10px;border-bottom:1px solid #e8e8e2;color:#668a3e;white-space:nowrap;font:12px Arial">★ ${fmt(repo.stargazers_count)}</td><td style="padding:18px 10px;border-bottom:1px solid #e8e8e2;color:#777;white-space:nowrap;font:12px Arial">${escapeHtml(repo.language || 'Other')}</td></tr>`).join('');
const html = `<!doctype html><html><body style="margin:0;background:#f7f7f4;font-family:Arial,'Noto Sans SC',sans-serif;color:#25261f"><div style="max-width:680px;margin:32px auto;padding:0 18px"><div style="padding:24px 28px;background:#baf36d;border-radius:6px 6px 0 0"><div style="font-size:13px;font-weight:bold;letter-spacing:1px">✳ GITHUB DAILY</div><h1 style="font-size:28px;margin:24px 0 5px">今天值得关注的项目</h1><div style="font-size:13px;color:#57614b">${dateLabel} · 近 24 小时创建 · 按 Star 总数排序</div></div><div style="background:#fff;padding:10px 18px 20px;border:1px solid #e7e7e0;border-top:0"><table style="width:100%;border-collapse:collapse"><tbody>${rows || '<tr><td style="padding:30px;color:#777">过去 24 小时没有找到新项目，明天再来看看。</td></tr>'}</tbody></table><div style="padding:20px 8px 0;color:#888;font-size:12px;line-height:1.7">项目来自 GitHub Search API，按累计 Star 数排序。<br><a href="https://github.com/trending" style="color:#608737">打开 GitHub Trending ↗</a></div></div><div style="padding:17px 5px;color:#999;font-size:11px">GitHub Daily · Made for curious minds</div></div></body></html>`;
const text = recentItems.length ? recentItems.map((repo, i) => `${i + 1}. ${repo.full_name} — ★ ${repo.stargazers_count}\n${repo.description || '暂无项目简介'}\n${repo.html_url}`).join('\n\n') : '过去 24 小时没有找到新项目。';
const sent = await fetch('https://api.resend.com/emails', {
  method: 'POST',
  headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ from: sender, to: [recipient], subject: `GitHub Daily · ${dateLabel} 项目精选`, html, text })
});
if (!sent.ok) throw new Error(`Resend returned ${sent.status}: ${await sent.text()}`);
const result = await sent.json();
console.log(`Digest sent to ${recipient}; ${recentItems.length} repositories; email id ${result.id}`);
