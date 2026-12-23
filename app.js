'use strict';
const CATS = ['linguistics', 'music', 'society', 'math', 'literature'];
const T = {
  en: { all: 'All', linguistics: 'Linguistics', music: 'Music', society: 'Society', math: 'Math', literature: 'Literature', deeper: 'Go deeper', save: 'Save', saved: 'Saved', kept: 'Saved', orig: 'Original', back: 'Back', word: 'Word of the day', read: 'Read the original', end: 'That’s all for today', endPast: 'End of this reel', next: 'You’ve reached the end of the reel. The next one arrives tomorrow morning.', nextPast: 'This is an earlier reel.', top: 'Back to the top', older: 'Earlier reel', today: 'Today’s reel', sheet: 'Contact sheet', none: 'Nothing saved yet. Circle a frame with Save and it stays here, on this device.', words: 'Collected words', remove: 'Remove', fail: 'The reel could not be loaded. Check the connection and try again.', retry: 'Try again', cats: 'Categories' },
  ko: { all: '전체', linguistics: '언어학', music: '음악', society: '사회', math: '수학', literature: '문학', deeper: '더 깊이', save: '저장', saved: '저장됨', kept: '저장', orig: '원문', back: '돌아가기', word: '오늘의 단어', read: '원문 읽기', end: '오늘은 여기까지', endPast: '이 호는 여기까지', next: '오늘의 필름이 끝났어요. 다음 편은 내일 아침에 올라옵니다.', nextPast: '지난 필름이에요.', top: '처음으로', older: '지난 필름', today: '오늘의 필름', sheet: '밀착 인화지', none: '아직 저장한 기사가 없어요. 저장을 누르면 이 기기에 남습니다.', words: '모은 단어', remove: '지우기', fail: '기사를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.', retry: '다시 시도', cats: '분야' }
};
const $ = (id) => document.getElementById(id);
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('newsreels.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('newsreels.' + k, JSON.stringify(v)); } catch { /* private window: keep it for this visit */ } }
};
let lang = store.get('lang', 'en') === 'ko' ? 'ko' : 'en';
let saved = store.get('saved', []), cat = 'all', reel = null, dates = [], fresh = '', sheet = false;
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
const isSaved = (a) => saved.some((s) => s.url === a.url);

function wordCard(a) {
  return el('div', { className: 'word' }, el('small', { textContent: t('word') }), el('div', {}, el('b', { textContent: a.word, lang: 'en' }), el('span', { className: 'ipa', textContent: a.ipa })), el('p', { textContent: a[lang].def }));
}
function card(a, n) {
  const c = el('article', { className: 'card' }), frame = el('div', { className: 'pic' }, pic(a, n < 2));
  const save = el('button', { type: 'button', onclick: () => { toggle(a); mark(true); } });
  const mark = (draw) => { const on = isSaved(a); save.textContent = t(on ? 'saved' : 'save'); save.className = on ? 'saved' : ''; save.setAttribute('aria-pressed', on); frame.querySelector('.loop')?.remove(); if (on) frame.append(loop(draw)); };
  mark(false);
  const deep = el('div', { className: 'deep', inert: true });
  const move = (on) => { c.classList.toggle('open', on); deep.inert = !on; (on ? deep.firstChild : more).focus({ preventScroll: true }); };
  const more = el('button', { type: 'button', onclick: () => move(true) }, t('deeper'), arrow());
  deep.append(el('button', { type: 'button', className: 'back', onclick: () => move(false) }, arrow(true), t('back')), el('h3', { textContent: a[lang].title }),
    el('div', { className: 'facts' }, ...a[lang].facts.map((f) => el('p', { textContent: f }))), wordCard(a), el('a', { className: 'go', href: web(a.url), target: '_blank', rel: 'noopener', textContent: t('read') }));
  c.move = move;
  c.append(el('div', { className: 'film' }, el('div', { className: 'edge' }, el('span', {}, el('i', { textContent: n + 1 }), t(a.cat)), el('span', { textContent: `${a.source}, ${day(a.date)}` })), frame), el('div', { className: 'holes' }),
    el('div', { className: 'text' }, el('h2', { textContent: a[lang].title }), el('p', { textContent: a[lang].body }), wordCard(a), el('div', { className: 'acts' }, more, save, el('a', { href: web(a.url), target: '_blank', rel: 'noopener', textContent: t('orig') }))), deep);
  // a sideways swipe opens and closes the second page
  let x, y;
  c.addEventListener('touchstart', (e) => { [x, y] = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : []; }, { passive: true });
  c.addEventListener('touchend', (e) => { if (x == null) return; const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.6 && x > 24) move(dx < 0); }, { passive: true });
  return c;
}
function endCard() {
  const past = reel.date !== fresh, older = dates[dates.indexOf(reel.date) + 1];
  return el('section', { className: 'end' }, svg('0 0 300 300', '<circle cx="150" cy="150" r="138"/><circle cx="150" cy="150" r="118"/><path d="M0 150h300M150 0v300"/><path d="M150 150V12A138 138 0 0 1 270 219Z" fill="#8d8576" fill-opacity=".22" stroke="none"/>'),
    el('h2', { textContent: t(past ? 'endPast' : 'end') }), el('p', { textContent: t(past ? 'nextPast' : 'next') }),
    el('footer', {}, past ? el('button', { type: 'button', textContent: t('today'), onclick: () => show(fresh) }) : null, older ? el('button', { type: 'button', textContent: `${t('older')}, ${day(older)}`, onclick: () => show(older) }) : null, el('button', { type: 'button', textContent: t('top'), onclick: () => $('reel').scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }) })));
}
function toggle(a) {
  saved = isSaved(a) ? saved.filter((s) => s.url !== a.url) : [{ ...a, kept: reel.date }, ...saved];
  store.set('saved', saved); tools();
}
const choice = (label, on, go) => { const b = el('button', { type: 'button', textContent: label, onclick: go }); b.setAttribute('aria-pressed', on); return b; };
function tools() {
  $('tools').replaceChildren(choice(saved.length ? `${t('kept')} ${saved.length}` : t('kept'), sheet, () => { sheet = !sheet; draw(true); }),
    ...[['en', 'EN'], ['ko', '한국어']].map(([k, n]) => choice(n, k === lang, () => { lang = k; store.set('lang', k); draw(true); })));
}
function contact() {
  const s = $('sheet'); s.hidden = !sheet; $('reel').inert = sheet;
  if (!sheet) return s.replaceChildren();
  const box = el('div', {}, el('div', { className: 't' }, el('h2', { textContent: t('sheet') }), el('span', { className: 'd', textContent: reel.date.slice(5).replace('-', '.') })));
  for (let i = 0; i < reel.items.length; i += 5) box.append(el('div', { className: 'row' }, el('div', { className: 'frames' }, ...reel.items.slice(i, i + 5).map((a, k) => {
    const b = el('button', { type: 'button', onclick: () => { sheet = false; cat = 'all'; draw(); $('reel').children[i + k].scrollIntoView(); } }, el('div', { className: 'pic' }, pic(a, true), isSaved(a) ? loop() : null), String(i + k + 1));
    b.setAttribute('aria-label', a[lang].title); return b;
  }))));
  if (!saved.length) box.append(el('p', { textContent: t('none') }));
  for (const a of saved) box.append(el('div', { className: 'item' }, el('a', { href: web(a.url), target: '_blank', rel: 'noopener', textContent: a[lang].title }), el('span', { textContent: `${t(a.cat)}, ${a.source}, ${day(a.date)}` }), el('button', { type: 'button', textContent: t('remove'), onclick: () => { toggle(a); draw(true); } })));
  if (saved.length) box.append(el('h3', { textContent: t('words') }), el('div', { className: 'words' }, ...saved.map((a) => el('div', {}, a.word, el('div', { className: 'ipa', style: 'all:unset;display:block;font:400 15px/1.4 "Times New Roman",serif;color:#625d54', textContent: a.ipa }), el('p', { textContent: a[lang].def })))));
  s.replaceChildren(box);
}
const at = () => Math.round($('reel').scrollTop / ($('reel').clientHeight || 1));
function draw(stay) {
  document.documentElement.lang = lang;
  $('tabs').setAttribute('aria-label', t('cats'));
  $('tabs').replaceChildren(...['all', ...CATS].map((k) => choice(t(k), k === cat, () => { cat = k; sheet = false; draw(); })));
  tools();
  if (!reel) return;
  const n = stay ? at() : 0;
  $('reel').replaceChildren(...reel.items.filter((a) => cat === 'all' || a.cat === cat).map(card), endCard());
  $('reel').scrollTop = n * $('reel').clientHeight;
  contact();
}
const json = async (u) => { const r = await fetch(u, { cache: 'no-store' }); if (!r.ok) throw new Error(u); return r.json(); };
async function show(date) {
  try { reel = await json(`editions/${date}.json`); cat = 'all'; sheet = false; draw(); } catch { fail(); }
}
function fail() { if (!reel) $('reel').replaceChildren(el('p', { className: 'note' }, t('fail'), ' ', el('button', { type: 'button', textContent: t('retry'), style: 'text-decoration:underline', onclick: start }))); }
async function start() {
  try {
    dates = await json('editions/index.json');
    if (dates[0] === fresh) return;
    const old = fresh; fresh = dates[0];
    if (!old || reel.date === old) await show(fresh);
  } catch { fail(); }
}
$('home').onclick = () => { sheet = false; cat = 'all'; reel && reel.date !== fresh ? show(fresh) : draw(); };
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const r = $('reel');
  if (e.key === 'Escape' && sheet) { sheet = false; draw(true); return; }
  if (sheet || !reel) return;
  const c = r.children[at()], step = { ArrowDown: 1, PageDown: 1, j: 1, ArrowUp: -1, PageUp: -1, k: -1 }[e.key];
  if (step) { e.preventDefault(); r.scrollTo({ top: (at() + step) * r.clientHeight, behavior: calm() ? 'auto' : 'smooth' }); }
  if (c?.move && e.key === 'ArrowRight') c.move(true);
  if (c?.move && (e.key === 'ArrowLeft' || e.key === 'Escape') && c.classList.contains('open')) c.move(false);
});
let keep = 0; $('reel').addEventListener('scroll', () => { keep = at(); }, { passive: true });
addEventListener('resize', () => { $('reel').scrollTop = keep * $('reel').clientHeight; });
// a new reel appears by itself when you come back to the page
document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
setInterval(() => { if (!document.hidden) start(); }, 15 * 60 * 1000);
draw(); start();
