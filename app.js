'use strict';
const CATS = ['linguistics', 'music', 'society', 'math', 'literature'];
const T = {
  en: { all: 'All', linguistics: 'Linguistics', music: 'Music', society: 'Society', math: 'Math', literature: 'Literature', deeper: 'Read on', save: 'Clip', saved: 'Clipped', orig: 'Original', back: 'Back', word: 'Word of the day', facts: 'In brief', read: 'Read the original', end: 'That’s all for today', endPast: 'End of this issue', next: 'You’ve reached the back page. The next issue arrives tomorrow morning.', nextPast: 'You are reading a back issue.', top: 'Front page', older: 'Previous issue', today: 'Today’s paper', issues: 'Back issues', issuesNote: 'Every issue is kept here by date.', clips: 'Clippings', none: 'Nothing clipped yet. Press Clip on an article and it stays here, on this device.', remove: 'Remove', more: 'Show older issues', nothing: 'No article in this section that day.', fail: 'The paper could not be loaded. Check the connection and try again.', retry: 'Try again', cats: 'Sections', open: 'Open back issues' },
  ko: { all: '전체', linguistics: '언어학', music: '음악', society: '사회', math: '수학', literature: '문학', deeper: '더 읽기', save: '스크랩', saved: '스크랩함', orig: '원문', back: '돌아가기', word: '오늘의 단어', facts: '간추린 소식', read: '원문 읽기', end: '오늘은 여기까지', endPast: '이 호는 여기까지', next: '마지막 면이에요. 다음 호는 내일 아침에 나옵니다.', nextPast: '지난 호를 읽고 있어요.', top: '1면으로', older: '이전 호', today: '오늘 신문', issues: '지난 호', issuesNote: '모든 호를 날짜별로 모아 두었어요.', clips: '스크랩', none: '아직 스크랩한 기사가 없어요. 기사에서 스크랩을 누르면 이 기기에 남습니다.', remove: '지우기', more: '더 오래된 호 보기', nothing: '이날은 이 분야 기사가 없어요.', fail: '신문을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.', retry: '다시 시도', cats: '분야', open: '지난 호 보기' }
};
const $ = (id) => document.getElementById(id);
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('newsreels.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('newsreels.' + k, JSON.stringify(v)); } catch { /* private window: keep it for this visit */ } }
};
let lang = store.get('lang', 'en') === 'ko' ? 'ko' : 'en';
let saved = store.get('saved', []), cat = 'all', reel = null, dates = [], fresh = '', view = 'reel', shown = 14;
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
function card(a, n) {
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
  c.append(el('div', { className: 'kick' }, el('b', { textContent: t(a.cat) }), el('span', { textContent: `${a.source}, ${day(a.date)}` })), el('h2', { textContent: a[lang].title }), frame,
    el('div', { className: 'lead' }, el('p', { className: /^([A-Z][a-z ’]|[가-힣])/.test(a[lang].body) ? 'cap' : '', textContent: a[lang].body }), wordCard(a), el('div', { className: 'acts' }, more, save, el('a', { href: web(a.url), target: '_blank', rel: 'noopener', textContent: t('orig') }))), deep);
  // a sideways swipe opens and closes the second page
  let x, y;
  c.addEventListener('touchstart', (e) => { [x, y] = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : []; }, { passive: true });
  c.addEventListener('touchend', (e) => { if (x == null) return; const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.6 && x > 24) move(dx < 0); }, { passive: true });
  return c;
}
function endCard() {
  const past = reel.date !== fresh, older = dates[dates.indexOf(reel.date) + 1];
  const link = (label, go) => el('button', { type: 'button', textContent: label, onclick: go });
  return el('section', { className: 'end' }, el('img', { src: 'assets/pics/press.webp', alt: '', loading: 'lazy' }),
    el('h2', { textContent: t(past ? 'endPast' : 'end') }), el('p', { textContent: t(past ? 'nextPast' : 'next') }),
    el('footer', {}, link(t('top'), () => $('reel').scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' })), past ? link(t('today'), () => show(fresh)) : null, older ? link(t('older'), () => show(older)) : link(t('issues'), () => go('issues'))));
}
function toggle(a) {
  saved = isSaved(a) ? saved.filter((s) => s.url !== a.url) : [{ ...a, kept: reel.date }, ...saved];
  store.set('saved', saved); tools();
}
const choice = (label, on, go) => { const b = el('button', { type: 'button', textContent: label, onclick: go }); b.setAttribute('aria-pressed', on); return b; };
function go(to) { view = view === to ? 'reel' : to; shown = 14; draw(true); if (view !== 'reel') $('page').scrollTop = 0; }
function tools() {
  $('left').replaceChildren(choice(saved.length ? `${t('clips')} ${saved.length}` : t('clips'), view === 'clips', () => go('clips')));
  $('right').replaceChildren(...[['en', 'EN'], ['ko', '한국어']].map(([k, n]) => choice(n, k === lang, () => { lang = k; store.set('lang', k); draw(true); })));
  if (!reel) return;
  $('no').textContent = `No. ${number(reel.date)}`;
  $('date').replaceChildren(full(reel.date), svg('0 0 10 10', '<path d="M1 3l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6"/>'));
  $('date').setAttribute('aria-expanded', view === 'issues'); $('date').title = t('open');
}
function place() { const n = $('reel').querySelectorAll('.card').length; $('pos').textContent = n ? `${Math.min(at() + 1, n)}/${n}` : ''; }
async function read(date) { if (!issues.has(date)) issues.set(date, await json(`editions/${date}.json`)); return issues.get(date); }

// back issues: one line per day, opened into its headlines
const watch = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { watch.unobserve(e.target); e.target.fill(); } }), { rootMargin: '300px' });
function issue(date, open) {
  const lead = el('span'), list = el('ol'), box = el('details', { className: 'issue', open }, el('summary', {}, el('b', { textContent: full(date) }), el('i', { textContent: `No. ${number(date)}` }), lead), list);
  box.fill = async () => {
    try {
      const d = await read(date), rows = d.items.map((a, n) => [a, n]).filter(([a]) => cat === 'all' || a.cat === cat);
      lead.textContent = rows.length ? rows[0][0][lang].title : t('nothing');
      list.replaceChildren(...rows.map(([a, n]) => el('li', {}, el('button', { type: 'button', onclick: () => show(date, n) }, el('em', { textContent: t(a.cat) }), el('u', { textContent: a[lang].title })))));
      if (!rows.length) list.append(el('li', { textContent: t('nothing') }));
    } catch { lead.textContent = t('fail'); }
  };
  watch.observe(box); return box;
}
function backIssues() {
  const box = el('div', {}, el('h2', { textContent: t('issues') }), el('p', { textContent: t('issuesNote') }));
  let month = '';
  dates.slice(0, shown).forEach((d, i) => {
    if (d.slice(0, 7) !== month) { month = d.slice(0, 7); const [y, m] = month.split('-').map(Number); box.append(el('p', { className: 'month', textContent: new Date(y, m - 1).toLocaleDateString(lang === 'ko' ? 'ko-KR' : 'en-US', { year: 'numeric', month: 'long' }) })); }
    box.append(issue(d, i < 2 || cat !== 'all'));
  });
  if (dates.length > shown) box.append(el('button', { type: 'button', className: 'more', textContent: t('more'), onclick: () => { shown += 30; page(true); } }));
  return box;
}
function clippings() {
  const box = el('div', {}, el('h2', { textContent: t('clips') })), rows = saved.filter((a) => cat === 'all' || a.cat === cat);
  if (!rows.length) box.append(el('p', { textContent: t('none') }));
  else box.append(el('div', { className: 'clips' }, ...rows.map((a) => el('article', { className: 'clip' }, el('div', {}, pic(a, false), el('a', { href: web(a.url), target: '_blank', rel: 'noopener', textContent: a[lang].title }), el('span', { textContent: `${t(a.cat)}, ${a.source}, ${day(a.date)}` }),
    el('div', { className: 'w' }, a.word, el('span', { className: 'ipa', textContent: a.ipa }), el('p', { textContent: a[lang].def })), el('button', { type: 'button', textContent: t('remove'), onclick: () => { toggle(a); draw(true); } })))) ));
  return box;
}
function page(keepPlace) {
  const p = $('page'), y = p.scrollTop; p.hidden = view === 'reel'; $('reel').inert = view !== 'reel'; watch.disconnect();
  p.replaceChildren(...(view === 'issues' ? [backIssues()] : view === 'clips' ? [clippings()] : []));
  if (keepPlace) p.scrollTop = y;
}
const at = () => Math.round($('reel').scrollTop / ($('reel').clientHeight || 1));
function draw(stay) {
  document.documentElement.lang = lang;
  $('tabs').setAttribute('aria-label', t('cats'));
  $('tabs').replaceChildren(...['all', ...CATS].map((k) => choice(t(k), k === cat, () => { cat = k; draw(); })));
  tools();
  if (!reel) return;
  const n = stay ? at() : 0;
  $('reel').replaceChildren(...reel.items.filter((a) => cat === 'all' || a.cat === cat).map(card), endCard());
  $('reel').scrollTop = n * $('reel').clientHeight;
  place(); page(stay);
}
const json = async (u) => { const r = await fetch(u, { cache: 'no-store' }); if (!r.ok) throw new Error(u); return r.json(); };
async function show(date, n = 0) {
  try {
    reel = await read(date); cat = 'all'; view = 'reel'; draw();
    history.replaceState(null, '', date === fresh ? location.pathname : '#' + date);
    $('reel').scrollTop = n * $('reel').clientHeight;
  } catch { fail(); }
}
function fail() { if (!reel) $('reel').replaceChildren(el('p', { className: 'note' }, t('fail'), ' ', el('button', { type: 'button', textContent: t('retry'), style: 'text-decoration:underline', onclick: start }))); }
async function start() {
  try {
    dates = await json('editions/index.json');
    if (dates[0] === fresh) return;
    const old = fresh; fresh = dates[0];
    const asked = location.hash.slice(1);
    if (!old) await show(dates.includes(asked) ? asked : fresh);
    else if (reel.date === old && view === 'reel') await show(fresh);
    else tools();
  } catch { fail(); }
}
$('home').onclick = () => { if (fresh) show(fresh); };
$('date').onclick = () => go('issues');
addEventListener('hashchange', () => { const d = location.hash.slice(1); if (dates.includes(d) && d !== reel?.date) show(d); });
wide.addEventListener('change', () => draw(true));
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const r = $('reel');
  if (e.key === 'Escape' && view !== 'reel') { view = 'reel'; draw(true); return; }
  if (view !== 'reel' || !reel) return;
  const c = r.children[at()], step = { ArrowDown: 1, PageDown: 1, j: 1, ArrowUp: -1, PageUp: -1, k: -1 }[e.key];
  if (step) { e.preventDefault(); r.scrollTo({ top: (at() + step) * r.clientHeight, behavior: calm() ? 'auto' : 'smooth' }); }
  if (c?.move && e.key === 'ArrowRight') c.move(true);
  if (c?.move && (e.key === 'ArrowLeft' || e.key === 'Escape') && c.classList.contains('open')) c.move(false);
});
let keep = 0; $('reel').addEventListener('scroll', () => { if (at() !== keep) { keep = at(); place(); } }, { passive: true });
addEventListener('resize', () => { $('reel').scrollTop = keep * $('reel').clientHeight; });
// a new reel appears by itself when you come back to the page
document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
setInterval(() => { if (!document.hidden) start(); }, 15 * 60 * 1000);
draw(); start();
