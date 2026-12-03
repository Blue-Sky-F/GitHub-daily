const grid = document.querySelector('#project-grid');
const statusText = document.querySelector('#status-text');
const languageFilters = document.querySelector('#language-filters');
const searchInput = document.querySelector('#search');
const emptyState = document.querySelector('#empty-state');
const errorState = document.querySelector('#load-error');
let repositories = [];
let selectedLanguage = 'all';
let days = 1;

const dateNow = new Date();
document.querySelector('#date-label').textContent = new Intl.DateTimeFormat('zh-CN', { month: '2-digit', day: '2-digit', weekday: 'short' }).format(dateNow);
document.querySelector('#today-label').textContent = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric' }).format(dateNow) + ' 更新';

function sinceDate(count) {
  const date = new Date();
  date.setDate(date.getDate() - count);
  return date.toISOString().slice(0, 10);
}
function compact(value = 0) {
  return new Intl.NumberFormat('en', { notation: value > 9999 ? 'compact' : 'standard', maximumFractionDigits: 1 }).format(value);
}
function esc(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}
function languageColor(language) {
  const colors = { TypeScript: '#3178c6', JavaScript: '#e8c745', Python: '#3672a5', Rust: '#b7410e', Go: '#00add8', 'C++': '#f34b7d', Java: '#b07219', Swift: '#f05138', Dart: '#00b4ab', HTML: '#e34c26', Shell: '#89e051', Kotlin: '#a97bff' };
  return colors[language] || '#8bc34a';
}
function renderLanguages() {
  const counts = new Map();
  repositories.forEach(repo => repo.language && counts.set(repo.language, (counts.get(repo.language) || 0) + 1));
  const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name]) => name);
  languageFilters.innerHTML = `<button class="lang-chip ${selectedLanguage === 'all' ? 'selected' : ''}" data-language="all">全部</button>` + top.map(name => `<button class="lang-chip ${selectedLanguage === name ? 'selected' : ''}" data-language="${esc(name)}">${esc(name)}</button>`).join('');
}
function visibleRepos() {
  const term = searchInput.value.trim().toLowerCase();
  return repositories.filter(repo => (selectedLanguage === 'all' || repo.language === selectedLanguage) && (!term || `${repo.full_name} ${repo.description || ''} ${repo.language || ''}`.toLowerCase().includes(term)));
}
function render() {
  const list = visibleRepos();
  grid.innerHTML = list.map((repo, index) => `<article class="project-card"><div class="card-top"><span class="owner">${esc(repo.full_name)}</span><span class="star-pill"><em>★</em> ${compact(repo.stargazers_count)}</span></div><h3><a href="${esc(repo.html_url)}" target="_blank" rel="noreferrer">${esc(repo.name)} ↗</a></h3><p class="description">${esc(repo.description || '这个项目还没有添加简介，去 GitHub 看看它做了什么。')}</p><div class="card-bottom"><span class="language">${repo.language ? `<i class="language-dot" style="background:${languageColor(repo.language)}"></i>${esc(repo.language)}` : '<i class="language-dot"></i>未分类'}</span><span class="card-stats"><span>★ ${compact(repo.stargazers_count)}</span><span>⑂ ${compact(repo.forks_count)}</span></span></div></article>`).join('');
  emptyState.hidden = list.length > 0 || repositories.length === 0;
  statusText.textContent = repositories.length ? `找到 ${list.length} 个项目 · 近 ${days === 1 ? '24 小时' : `${days} 天`}创建 · GitHub 搜索结果` : '正在从 GitHub 获取热门项目…';
}
async function load() {
  errorState.hidden = true;
  emptyState.hidden = true;
  grid.innerHTML = '';
  statusText.textContent = '正在从 GitHub 获取热门项目…';
  const query = encodeURIComponent(`created:>${sinceDate(days)}`);
  try {
    const response = await fetch(`https://api.github.com/search/repositories?q=${query}&sort=stars&order=desc&per_page=100`, { headers: { Accept: 'application/vnd.github+json' } });
    if (!response.ok) throw new Error(`GitHub API ${response.status}`);
    const data = await response.json();
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    repositories = (data.items || []).filter(repo => Date.parse(repo.created_at) >= cutoff).slice(0, 30);
    renderLanguages();
    render();
    if (!repositories.length) statusText.textContent = '这个时间范围内暂时没有新项目';
  } catch (error) {
    console.error(error);
    repositories = [];
    statusText.textContent = 'GitHub 数据暂时不可用';
    errorState.hidden = false;
  }
}

document.querySelectorAll('.range').forEach(button => button.addEventListener('click', () => {
  document.querySelectorAll('.range').forEach(item => item.classList.toggle('active', item === button));
  days = Number(button.dataset.days);
  selectedLanguage = 'all';
  load();
}));
languageFilters.addEventListener('click', event => {
  const button = event.target.closest('[data-language]');
  if (!button) return;
  selectedLanguage = button.dataset.language;
  renderLanguages();
  render();
});
searchInput.addEventListener('input', render);
document.querySelector('#refresh').addEventListener('click', load);
document.querySelector('#retry').addEventListener('click', load);
document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault(); searchInput.focus();
  }
});
load();
