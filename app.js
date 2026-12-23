'use strict';
const CATS = ['linguistics', 'music', 'society', 'math', 'literature'];
const T = {
  en: { all: 'All', linguistics: 'Linguistics', music: 'Music', society: 'Society', math: 'Math', literature: 'Literature', deeper: 'Read on', save: 'Clip', saved: 'Clipped', orig: 'Original', back: 'Back', word: 'Word of the day', facts: 'In brief', read: 'Read the original', end: 'That’s all for today', endPast: 'End of this issue', next: 'You’ve reached the back page. The next issue arrives tomorrow morning.', nextPast: 'You are reading a back issue.', top: 'Start again', older: 'Previous issue', home: 'Home', feed: 'Feed', every: 'All sections', issueOf: (d) => `Issue of ${d}`, count: (n) => `${n} stories`, today: 'Today’s paper', issues: 'Back issues', issuesNote: 'Every issue is kept here by date.', clips: 'Clippings', none: 'Nothing clipped yet. Press Clip on an article and it stays here, on this device.', remove: 'Remove', more: 'Show older issues', nothing: 'No article in this section that day.', fail: 'The paper could not be loaded. Check the connection and try again.', retry: 'Try again', cats: 'Sections', nav: 'Pages' },
  ko: { all: '전체', linguistics: '언어학', music: '음악', society: '사회', math: '수학', literature: '문학', deeper: '더 읽기', save: '스크랩', saved: '스크랩함', orig: '원문', back: '돌아가기', word: '오늘의 단어', facts: '간추린 소식', read: '원문 읽기', end: '오늘은 여기까지', endPast: '이 호는 여기까지', next: '마지막 면이에요. 다음 호는 내일 아침에 나옵니다.', nextPast: '지난 호를 읽고 있어요.', top: '처음부터', older: '이전 호', home: '홈', feed: '피드', every: '전체 보기', issueOf: (d) => `${d} 호`, count: (n) => `기사 ${n}편`, today: '오늘 신문', issues: '지난 호', issuesNote: '모든 호를 날짜별로 모아 두었어요.', clips: '스크랩', none: '아직 스크랩한 기사가 없어요. 기사에서 스크랩을 누르면 이 기기에 남습니다.', remove: '지우기', more: '더 오래된 호 보기', nothing: '이날은 이 분야 기사가 없어요.', fail: '신문을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.', retry: '다시 시도', cats: '분야', nav: '화면' }
};
const $ = (id) => document.getElementById(id);
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('newsreels.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('newsreels.' + k, JSON.stringify(v)); } catch { /* private window: keep it for this visit */ } }
};
let lang = store.get('lang', 'en') === 'ko' ? 'ko' : 'en';
let saved = store.get('saved', []), dates = [], fresh = '', shown = 21;
let now = { view: 'home', date: '', cat: 'all', n: 0 }; // what the address asks for
let reelKey = '', turn = 0;
const places = {}, heights = {}; // where you were in each feed and on each page
const issues = new Map(); // editions already read
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const t = (k) => T[lang][k];

// Everything from an edition is set as text, never as markup.
function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k.startsWith('on') ? e.addEventListener(k.slice(2), v) : k in e && k !== 'lang' ? e[k] = v : e.setAttribute(k, v);
  e.append(...kids.filter((x) => x != null));
  return e;
}
const svg = (box, inner, cls) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', box); s.setAttribute('aria-hidden', 'true'); if (cls) s.setAttribute('class', cls); s.innerHTML = inner; return s; };
const arrow = (left) => { const a = svg('0 0 16 16', '<path d="M2 8.300c4-.6 7-.4 11-.2M9.200 4.200c1.400 1.500 2.600 2.700 4 3.900-1.500 1-2.900 2.300-4.100 3.800" fill="none" stroke="currentColor" stroke-width="1.700"/>'); a.setAttribute('width', 16); a.setAttribute('height', 16); if (left) a.style.transform = 'scaleX(-1)'; return a; };
const loop = (draw) => { const s = svg('0 0 100 100', '<path vector-effect="non-scaling-stroke" d="M9 55C4 22 32 5 58 5c30 0 41 21 38 47-3 30-30 44-57 42C14 92 1 72 8 43c4-17 15-28 31-35"/>', 'loop' + (draw ? ' draw' : '')); s.setAttribute('preserveAspectRatio', 'none'); return s; };
const web = (u) => /^https?:\/\//.test(u) ? u : '#';
const pic = (a, eager) => el('img', { src: `assets/pics/${String(a.pic).replace(/[^a-z]/g, '')}.webp`, alt: '', loading: eager ? 'eager' : 'lazy', decoding: 'async' });
const day = (iso) => { const [y, m, d] = iso.split('-').map(Number); return lang === 'ko' ? `${m}월 ${d}일` : new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
const full = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(lang === 'ko' ? 'ko-KR' : 'en-US', { weekday: innerWidth < 380 ? undefined : innerWidth < 900 && lang === 'en' ? 'short' : 'long', year: 'numeric', month: 'long', day: 'numeric' }); };
const number = (iso) => dates.length - dates.indexOf(iso);
const wide = matchMedia('(min-width: 1140px)');
const isSaved = (a) => saved.some((s) => s.url === a.url);

function wordCard(a) {
  return el('div', { className: 'word' }, el('small', { textContent: t('word') }), el('div', {}, el('b', { textContent: a.word, lang: 'en' }), el('span', { className: 'ipa', textContent: a.ipa })), el('p', { textContent: a[lang].def }));
}
function card(a, n, all) {
  const c = el('article', { className: 'card' }), frame = el('div', { className: 'pic' }, pic(a, n < 2));
  const save = el('button', { type: 'button', onclick: () => { toggle(a); mark(true); } });
  const mark = (draw) => { const on = isSaved(a); save.textContent = t(on ? 'saved' : 'save'); save.className = on ? 'saved' : ''; save.setAttribute('aria-pressed', on); frame.querySelector('.loop')?.remove(); if (on) frame.append(loop(draw)); };
  mark(false);
  const deep = el('div', { className: 'deep', inert: !wide.matches });
  const move = (on) => { if (wide.matches) return; c.classList.toggle('open', on); deep.inert = !on; (on ? deep.firstChild : more).focus({ preventScroll: true }); };
  const more = el('button', { type: 'button', className: 'more-btn', onclick: () => move(true) }, t('deeper'), arrow());
  deep.append(el('button', { type: 'button', className: 'back', onclick: () => move(false) }, arrow(true), t('back')), el('h3', { textContent: a[lang].title }),
    el('div', { className: 'facts' }, el('h4', { textContent: t('facts') }), ...a[lang].facts.map((f) => el('p', { textContent: f }))), wordCard(a), el('a', { className: 'go', href: web(a.url), target: '_blank', rel: 'noopener', textContent: t('read') }));
  c.move = move;
  c.append(el('div', { className: 'kick' }, el('b', { textContent: t(a.cat) }), now.date !== fresh ? el('span', { textContent: T[lang].issueOf(day(now.date)) }) : null, now.cat !== 'all' ? el('a', { href: link('feed'), textContent: t('every') }) : null, el('i', { textContent: `${n + 1}/${all.length}` })),
    el('div', { className: 'headline' }, el('h2', { textContent: a[lang].title }), el('p', { textContent: `${a.source}, ${day(a.date)}` })), frame,
    el('div', { className: 'lead' }, el('p', { className: /^([A-Z][a-z ’]|[가-힣])/.test(a[lang].body) ? 'cap' : '', textContent: a[lang].body }), wordCard(a), el('div', { className: 'acts' }, more, save, el('a', { href: web(a.url), target: '_blank', rel: 'noopener', textContent: t('orig') }))), deep);
  // a sideways swipe opens and closes the second page
  let x, y;
  c.addEventListener('touchstart', (e) => { [x, y] = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : []; }, { passive: true });
  c.addEventListener('touchend', (e) => { if (x == null) return; const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.6 && x > 24) move(dx < 0); }, { passive: true });
  return c;
}
function endCard() {
  const past = now.date !== fresh, older = dates[dates.indexOf(now.date) + 1];
  return el('section', { className: 'end' }, el('img', { src: 'assets/pics/press.webp', alt: '', loading: 'lazy' }),
    el('h2', { textContent: t(past ? 'endPast' : 'end') }), el('p', { textContent: t(past ? 'nextPast' : 'next') }),
    el('footer', {}, el('button', { type: 'button', textContent: t('top'), onclick: () => $('reel').scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }) }),
      past ? el('a', { href: '#feed', textContent: t('today') }) : older ? el('a', { href: `#${older}/feed`, textContent: t('older') }) : el('a', { href: '#', textContent: t('home') })));
}
function toggle(a) {
  saved = isSaved(a) ? saved.filter((s) => s.url !== a.url) : [{ ...a, kept: now.date }, ...saved];
  store.set('saved', saved);
}
const choice = (label, on, go) => { const b = el('button', { type: 'button', textContent: label, onclick: go }); b.setAttribute('aria-pressed', on); return b; };
// addresses: #feed, #feed/3, #feed/math, #issues, #issues/math, #clips; a date in front opens that day's issue
const link = (...parts) => '#' + [now.date === fresh ? '' : now.date, ...parts].filter(Boolean).join('/');
function parse() {
  const h = location.hash.slice(1).split('/').filter(Boolean), date = dates.includes(h[0]) ? h.shift() : fresh;
  const view = ['feed', 'issues', 'clips'].includes(h[0]) ? h[0] : 'home';
  return { view, date, cat: CATS.includes(h[1]) ? h[1] : 'all', n: /^\d+$/.test(h[1] || '') ? +h[1] : 0 };
}
const langs = () => el('div', { className: 'langs' }, ...[['en', 'EN'], ['ko', '한국어']].map(([k, n]) => choice(n, k === lang, () => { lang = k; store.set('lang', k); route(true); })));
const ICONS = {
  home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M4 10.8 12 4l8 6.8V20H4z"/><path class="k" d="M10 20v-5.5h4V20"/></svg>',
  feed: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect class="f" x="4" y="7" width="16" height="10"/><path d="M7 3.5h10M7 20.5h10"/></svg>',
  issues: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5.5" width="16" height="14.5"/><path class="f" d="M4 5.5h16V10H4z"/><path d="M8.5 3v4M15.5 3v4M8 13.5h2M14 13.5h2M8 16.7h2M14 16.7h2"/></svg>',
  clips: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="6" cy="6.5" r="2.7"/><circle class="f" cx="6" cy="17.5" r="2.7"/><path d="M8.3 8 20 17.5M8.3 16 20 6.5"/></svg>',
};
function nav() {
  const on = now.date !== fresh ? 'issues' : now.view, item = (k, href, label) => { const a = el('a', { href, title: label, innerHTML: ICONS[k] + '<span>' + label + '</span>' }); if (k === on) a.setAttribute('aria-current', 'page'); return a; };
  $('nav').setAttribute('aria-label', t('nav'));
  $('nav').replaceChildren(el('a', { href: '#', className: 'logo', textContent: 'Newsreels' }), item('home', '#', t('home')), item('feed', '#feed', t('feed')), item('issues', '#issues', t('issues')), item('clips', '#clips', t('clips')), langs());
}
async function read(date) { if (!issues.has(date)) issues.set(date, await json(`editions/${date}.json`)); return issues.get(date); }

// home: the front page of an issue
function front(d) {
  const [lead, ...rest] = d.items, open = (a) => link('feed', String(d.items.indexOf(a) + 1)), source = (a) => el('small', { textContent: `${a.source}, ${day(a.date)}` });
  return el('div', { className: 'front' },
    el('header', {}, el('h1', { textContent: 'Newsreels' }), el('div', { className: 'dateline' }, el('span', { textContent: `No. ${number(d.date)}` }), el('b', { textContent: full(d.date) }), el('span', { className: 'count', textContent: T[lang].count(d.items.length) }), langs())),
    d.date !== fresh ? el('a', { className: 'today', href: '#', textContent: t('today') }) : null,
    el('a', { className: 'lead-story', href: open(lead) }, el('h2', { textContent: lead[lang].title }), pic(lead, true), el('div', {}, el('p', { textContent: lead[lang].body }), source(lead))),
    el('div', { className: 'sections' }, ...['society', 'math', 'linguistics', 'music', 'literature'].map((k) => {
      const rows = rest.filter((a) => a.cat === k); if (!rows.length) return null;
      return el('section', {}, el('h3', {}, el('a', { href: link('feed', k) }, t(k), arrow())), ...rows.map((a, i) => el('a', { className: 'story' + (i ? '' : ' first'), href: open(a) }, el('b', { textContent: a[lang].title }), i ? null : pic(a), source(a))));
    }).filter(Boolean)));
}
// back issues: one line per day; a section picks its headlines out of every issue
const watch = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { watch.unobserve(e.target); e.target.fill(); } }), { rootMargin: '300px' });
function issue(date) {
  const lead = el('span'), box = el('div', { className: 'issue' }, el('a', { href: date === fresh ? '#' : '#' + date }, el('b', { textContent: full(date) }), el('i', { textContent: `No. ${number(date)}` }), lead));
  box.fill = async () => {
    try {
      const d = await read(date), pre = date === fresh ? '#feed/' : `#${date}/feed/`;
      if (now.cat === 'all') { lead.textContent = d.items[0][lang].title; return; }
      const rows = d.items.map((a, n) => [a, n + 1]).filter(([a]) => a.cat === now.cat); lead.remove();
      box.append(...(rows.length ? rows.map(([a, n]) => el('a', { className: 'line', href: pre + n, textContent: a[lang].title })) : [el('p', { textContent: t('nothing') })]));
    } catch { lead.textContent = t('fail'); }
  };
  watch.observe(box); return box;
}
function backIssues() {
  const pick = el('div', { className: 'pick' }, ...['all', ...CATS].map((k) => { const a = el('a', { href: k === 'all' ? '#issues' : '#issues/' + k, textContent: t(k) }); if (k === now.cat) a.setAttribute('aria-current', 'true'); return a; }));
  const box = el('div', {}, el('h2', { textContent: t('issues') }), pick);
  let month = '';
  dates.slice(0, shown).forEach((d) => {
    if (d.slice(0, 7) !== month) { month = d.slice(0, 7); const [y, m] = month.split('-').map(Number); box.append(el('p', { className: 'month', textContent: new Date(y, m - 1).toLocaleDateString(lang === 'ko' ? 'ko-KR' : 'en-US', { year: 'numeric', month: 'long' }) })); }
    box.append(issue(d));
  });
  if (dates.length > shown) box.append(el('button', { type: 'button', className: 'more', textContent: t('more'), onclick: () => { shown += 30; route(true); } }));
  return box;
}
function clippings() {
  const box = el('div', {}, el('h2', { textContent: t('clips') })), rows = saved;
  if (!rows.length) box.append(el('p', { textContent: t('none') }));
  else box.append(el('div', { className: 'clips' }, ...rows.map((a) => el('article', { className: 'clip' }, el('div', {}, pic(a, false), el('a', { href: web(a.url), target: '_blank', rel: 'noopener', textContent: a[lang].title }), el('span', { textContent: `${t(a.cat)}, ${a.source}, ${day(a.date)}` }),
    el('div', { className: 'w' }, a.word, el('span', { className: 'ipa', textContent: a.ipa }), el('p', { textContent: a[lang].def })), el('button', { type: 'button', textContent: t('remove'), onclick: () => { toggle(a); route(true); } })))) ));
  return box;
}
const at = () => Math.round($('reel').scrollTop / ($('reel').clientHeight || 1));
function feed(d, again) {
  const r = $('reel'), key = `${d.date}/${now.cat}`;
  if (again || key !== reelKey) {
    const rows = d.items.filter((a) => now.cat === 'all' || a.cat === now.cat);
    r.replaceChildren(...rows.map(card), endCard()); reelKey = key;
  }
  if (now.n && !again) places[key] = now.n - 1;
  r.scrollTop = (places[key] || 0) * r.clientHeight;
}
// draws the screen that the address names
async function route(again) {
  if (!fresh) return;
  const mine = ++turn, next = parse();
  let d;
  try { d = await read(next.date); } catch { return fail(); }
  if (mine !== turn) return; // a newer tap came first
  const p = $('page'), inFeed = next.view === 'feed';
  now = next; document.documentElement.lang = lang; nav(); watch.disconnect();
  $('reel').hidden = !inFeed; p.hidden = inFeed;
  if (inFeed) { feed(d, again); $('reel').focus({ preventScroll: true }); return; }
  if (again) reelKey = ''; // the language or the clippings changed: the feed is drawn afresh next time
  p.replaceChildren(now.view === 'home' ? front(d) : now.view === 'issues' ? backIssues() : clippings());
  p.scrollTop = heights[location.hash] || 0;
}
const json = async (u) => { const r = await fetch(u, { cache: 'no-store' }); if (!r.ok) throw new Error(u); return r.json(); };
function fail() { $('reel').hidden = true; $('page').hidden = false; $('page').replaceChildren(el('p', { className: 'note' }, t('fail'), ' ', el('button', { type: 'button', textContent: t('retry'), style: 'text-decoration:underline', onclick: () => fresh ? route() : start() }))); }
async function start() {
  try {
    const list = await json('editions/index.json');
    if (list[0] === fresh) return;
    const reading = fresh && now.view === 'feed'; // never pull the page away from someone reading
    dates = list; fresh = list[0];
    if (!reading) await route();
  } catch { if (!fresh) fail(); }
}
addEventListener('hashchange', () => route());
wide.addEventListener('change', () => route(true));
// tapping the tab you are on goes back to its top
$('nav').addEventListener('click', (e) => { const a = e.target.closest('a'); if (!a || a.hash !== location.hash) return; e.preventDefault(); (now.view === 'feed' ? $('reel') : $('page')).scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); });
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const r = $('reel');
  if (now.view !== 'feed' || !r.children.length) return;
  const c = r.children[at()], step = { ArrowDown: 1, PageDown: 1, j: 1, ArrowUp: -1, PageUp: -1, k: -1 }[e.key];
  if (step) { e.preventDefault(); r.scrollTo({ top: (at() + step) * r.clientHeight, behavior: calm() ? 'auto' : 'smooth' }); }
  if (c?.move && e.key === 'ArrowRight') c.move(true);
  if (c?.move && (e.key === 'ArrowLeft' || e.key === 'Escape') && c.classList.contains('open')) c.move(false);
});
$('reel').addEventListener('scroll', () => { if (now.view === 'feed' && !$('reel').hidden) places[reelKey] = at(); }, { passive: true });
$('page').addEventListener('scroll', () => { if (!$('page').hidden) heights[location.hash] = $('page').scrollTop; }, { passive: true });
addEventListener('resize', () => { if (now.view === 'feed') $('reel').scrollTop = (places[reelKey] || 0) * $('reel').clientHeight; });
// a new issue appears by itself when you come back to the page
document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
setInterval(() => { if (!document.hidden) start(); }, 15 * 60 * 1000);
nav(); start();
