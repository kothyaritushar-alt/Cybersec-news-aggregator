var state = {
  articles: [],
  sources: [],
  query: '',
  category: 'All',
  severity: 'All',
  source: 'All',
  activeArticleId: null,
  bookmarks: new Set(JSON.parse(localStorage.getItem('sentinelwire-bookmarks') || '[]')),
  read: new Set(JSON.parse(localStorage.getItem('sentinelwire-read') || '[]')),
  liveMode: true
};

var categoryOrder = ['All', 'CERT Advisories', 'Vulnerabilities', 'Threat Intelligence', 'Ransomware', 'Cloud Security', 'Data Breaches', 'Network Security', 'Identity Security', 'Malware', 'Research'];
var severityWeight = { Critical: 4, High: 3, Medium: 2, Low: 1 };
var severityTone = { Critical: 'danger', High: 'warning', Medium: 'notice', Low: 'quiet' };
var app = document.querySelector('#app');

async function boot() {
  var responses = await Promise.all([fetch('./data/news.json'), fetch('./data/sources.json')]);
  state.articles = await responses[0].json();
  state.sources = await responses[1].json();
  state.articles.sort(function (a, b) { return new Date(b.publishedAt) - new Date(a.publishedAt); });
  state.activeArticleId = state.articles[0] ? state.articles[0].id : null;
  render();
  window.setInterval(function () { if (state.liveMode) rotateLiveSignal(); }, 6500);
}

function filteredArticles() {
  var q = state.query.trim().toLowerCase();
  return state.articles.filter(function (article) {
    var searchable = [article.title, article.source, article.category, article.severity, article.summary, article.aiSummary, article.tags.join(' '), article.impact, article.action].join(' ').toLowerCase();
    return (!q || searchable.indexOf(q) >= 0) &&
      (state.category === 'All' || article.category === state.category) &&
      (state.severity === 'All' || article.severity === state.severity) &&
      (state.source === 'All' || article.sourceId === state.source);
  });
}

function formatTime(dateString) {
  return new Intl.DateTimeFormat('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(dateString));
}

function relativeAge(dateString) {
  var hours = Math.max(1, Math.round((Date.now() - new Date(dateString).getTime()) / 3600000));
  return hours < 24 ? hours + 'h ago' : Math.round(hours / 24) + 'd ago';
}

function html(value) {
  return String(value).replace(/[&<>"']/g, function (char) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char];
  });
}

function render() {
  var articles = filteredArticles();
  var activeArticle = articles.find(function (article) { return article.id === state.activeArticleId; }) || articles[0] || null;
  if (activeArticle) state.activeArticleId = activeArticle.id;

  app.innerHTML = '<div class="shell">' + sidebar() + '<main class="dashboard">' + topbar() + controls() + metrics() + '<section class="content-grid"><div class="feed-panel"><div class="panel-heading"><div><h2>News Feed</h2><p>' + articles.length + ' matching items across trusted sources</p></div><button class="small-button" data-action="mark-visible-read">Mark visible read</button></div><div class="article-list" aria-live="polite">' + (articles.length ? articles.map(articleCard).join('') : emptyState()) + '</div></div><aside class="insight-panel">' + (activeArticle ? detailPanel(activeArticle) : noSelectionPanel()) + dailyDigest(articles) + categoryChart(groupedCounts(state.articles)) + '</aside></section></main></div>';
  bindEvents();
}

function sidebar() {
  return '<aside class="sidebar" aria-label="Dashboard navigation"><a class="brand" href="./index.html" aria-label="SentinelWire home"><span class="brand-mark">S</span><span><strong>SentinelWire</strong><small>Cyber news intelligence</small></span></a><nav class="nav-list" aria-label="Cybersecurity sections">' + categoryOrder.map(navButton).join('') + '</nav><section class="source-health" aria-labelledby="source-health-title"><div class="section-title" id="source-health-title">Trusted Sources</div>' + state.sources.slice(0, 6).map(function (source) { return '<a class="source-row" href="' + source.url + '" target="_blank" rel="noreferrer"><span>' + html(source.name) + '</span><em>' + html(source.trustTier) + '</em></a>'; }).join('') + '</section></aside>';
}

function navButton(category) {
  var count = category === 'All' ? state.articles.length : state.articles.filter(function (article) { return article.category === category; }).length;
  return '<button class="nav-item ' + (state.category === category ? 'is-active' : '') + '" data-category="' + html(category) + '"><span>' + html(category) + '</span><strong>' + count + '</strong></button>';
}

function topbar() {
  return '<header class="topbar"><div><p class="eyebrow">Live cyber security news dashboard</p><h1>Trusted cyber signals, summarized for action.</h1></div><div class="live-control"><span class="live-dot" aria-hidden="true"></span><span>' + (state.liveMode ? 'Live refresh on' : 'Live refresh paused') + '</span><button class="icon-button" data-action="toggle-live" title="Toggle live refresh" aria-label="Toggle live refresh">' + (state.liveMode ? 'Pause' : 'Play') + '</button></div></header>';
}

function controls() {
  return '<section class="controls" aria-label="News filters"><label class="search-box"><span>Search</span><input id="search" type="search" value="' + html(state.query) + '" placeholder="Search CVE, ransomware, cloud, source..." autocomplete="off" /></label><label><span>Severity</span><select id="severity-filter">' + ['All', 'Critical', 'High', 'Medium', 'Low'].map(function (severity) { return option(severity, state.severity); }).join('') + '</select></label><label><span>Source</span><select id="source-filter"><option value="All">All sources</option>' + state.sources.map(function (source) { return '<option value="' + source.id + '" ' + (source.id === state.source ? 'selected' : '') + '>' + html(source.name) + '</option>'; }).join('') + '</select></label><button class="clear-button" data-action="clear-filters">Clear</button></section>';
}

function option(value, selectedValue) {
  return '<option value="' + html(value) + '" ' + (value === selectedValue ? 'selected' : '') + '>' + html(value) + '</option>';
}

function metrics() {
  var criticalHigh = state.articles.filter(function (article) { return article.severity === 'Critical' || article.severity === 'High'; }).length;
  var official = state.articles.filter(function (article) { return article.sourceId === 'cisa' || article.sourceId === 'nvd'; }).length;
  return '<section class="metrics" aria-label="Dashboard metrics">' + metricCard('Articles tracked', state.articles.length, '+10 today') + metricCard('Critical or high', criticalHigh, 'needs review') + metricCard('Official advisories', official, 'verified feeds') + metricCard('Bookmarked', state.bookmarks.size, 'saved reads') + '</section>';
}

function metricCard(label, value, caption) {
  return '<article class="metric-card"><span>' + label + '</span><strong>' + value + '</strong><em>' + caption + '</em></article>';
}

function articleCard(article) {
  var bookmarked = state.bookmarks.has(article.id);
  return '<article class="article-card ' + (state.read.has(article.id) ? 'is-read ' : '') + (article.id === state.activeArticleId ? 'is-selected' : '') + '" data-article-id="' + article.id + '"><button class="article-main" data-action="select-article" data-id="' + article.id + '"><span class="article-meta"><strong class="severity ' + severityTone[article.severity] + '">' + article.severity + '</strong><span>' + html(article.category) + '</span><span>' + relativeAge(article.publishedAt) + '</span></span><h3>' + html(article.title) + '</h3><p>' + html(article.summary) + '</p><span class="tag-list">' + article.tags.slice(0, 4).map(function (tag) { return '<em>' + html(tag) + '</em>'; }).join('') + '</span></button><div class="article-actions"><span>' + html(article.source) + '</span><button class="icon-button" data-action="bookmark" data-id="' + article.id + '" title="Bookmark article" aria-label="Bookmark article">' + (bookmarked ? 'Saved' : 'Save') + '</button></div></article>';
}

function detailPanel(article) {
  return '<section class="detail-card"><div class="panel-heading compact"><div><p class="eyebrow">AI-generated summary</p><h2>' + html(article.title) + '</h2></div><strong class="confidence">' + article.confidence + '%</strong></div><p class="summary-callout">' + html(article.aiSummary) + '</p><dl class="detail-list"><div><dt>Source</dt><dd>' + html(article.source) + '</dd></div><div><dt>Published</dt><dd>' + formatTime(article.publishedAt) + '</dd></div><div><dt>Impact</dt><dd>' + html(article.impact) + '</dd></div><div><dt>Recommended action</dt><dd>' + html(article.action) + '</dd></div></dl><a class="read-source" href="' + article.url + '" target="_blank" rel="noreferrer">Open source</a></section>';
}

function dailyDigest(articles) {
  var urgent = articles.filter(function (article) { return severityWeight[article.severity] >= 3; }).slice(0, 3);
  var list = urgent.length ? urgent.map(function (article) { return '<li><strong>' + article.severity + '</strong><span>' + html(article.title) + '</span></li>'; }).join('') : '<li><span>No high priority items match these filters.</span></li>';
  return '<section class="digest-card"><div class="panel-heading compact"><div><p class="eyebrow">Daily digest</p><h2>Priority queue</h2></div></div><ol class="digest-list">' + list + '</ol></section>';
}

function groupedCounts(articles) {
  return categoryOrder.slice(1).map(function (category) {
    return { category: category, count: articles.filter(function (article) { return article.category === category; }).length };
  }).filter(function (item) { return item.count > 0; });
}

function categoryChart(items) {
  var max = Math.max.apply(null, items.map(function (item) { return item.count; }).concat([1]));
  return '<section class="chart-card"><div class="panel-heading compact"><div><p class="eyebrow">Classification</p><h2>Coverage by section</h2></div></div><div class="bars">' + items.map(function (item) { return '<div class="bar-row"><span>' + html(item.category) + '</span><div class="bar-track"><i style="width:' + ((item.count / max) * 100) + '%"></i></div><strong>' + item.count + '</strong></div>'; }).join('') + '</div></section>';
}

function emptyState() {
  return '<div class="empty-state"><h3>No matching intelligence found</h3><p>Try a broader keyword, source, or severity filter.</p></div>';
}

function noSelectionPanel() {
  return '<section class="detail-card"><h2>Select a story</h2><p>Pick an item from the feed to view the AI summary and recommended response.</p></section>';
}

function bindEvents() {
  document.querySelectorAll('[data-category]').forEach(function (button) {
    button.addEventListener('click', function () { state.category = button.dataset.category; render(); });
  });
  var search = document.querySelector('#search');
  if (search) search.addEventListener('input', function (event) { state.query = event.target.value; render(); var refocus = document.querySelector('#search'); if (refocus) refocus.focus(); });
  var severity = document.querySelector('#severity-filter');
  if (severity) severity.addEventListener('change', function (event) { state.severity = event.target.value; render(); });
  var source = document.querySelector('#source-filter');
  if (source) source.addEventListener('change', function (event) { state.source = event.target.value; render(); });
  document.querySelectorAll('[data-action]').forEach(function (control) {
    control.addEventListener('click', function (event) {
      var action = control.dataset.action;
      if (action === 'select-article') { state.activeArticleId = control.dataset.id; state.read.add(control.dataset.id); persistSets(); render(); }
      if (action === 'bookmark') { event.stopPropagation(); toggleSet(state.bookmarks, control.dataset.id); persistSets(); render(); }
      if (action === 'toggle-live') { state.liveMode = !state.liveMode; render(); }
      if (action === 'clear-filters') { state.query = ''; state.category = 'All'; state.severity = 'All'; state.source = 'All'; render(); }
      if (action === 'mark-visible-read') { filteredArticles().forEach(function (article) { state.read.add(article.id); }); persistSets(); render(); }
    });
  });
}

function rotateLiveSignal() {
  var unread = state.articles.filter(function (article) { return !state.read.has(article.id); });
  if (!unread.length) return;
  var next = unread[Math.floor(Math.random() * unread.length)];
  state.activeArticleId = next.id;
  render();
}

function toggleSet(set, value) {
  if (set.has(value)) set.delete(value);
  else set.add(value);
}

function persistSets() {
  localStorage.setItem('sentinelwire-bookmarks', JSON.stringify(Array.from(state.bookmarks)));
  localStorage.setItem('sentinelwire-read', JSON.stringify(Array.from(state.read)));
}

boot().catch(function (error) {
  app.innerHTML = '<main class="load-error"><h1>SentinelWire could not load</h1><p>' + html(error.message) + '</p></main>';
});
