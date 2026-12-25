'use strict';
const CATS = ['linguistics', 'music', 'society', 'math', 'literature'];
const T = {
  en: { all: 'All', linguistics: 'Linguistics', music: 'Music', society: 'Society', math: 'Math', literature: 'Literature', deeper: 'Read on', save: 'Clip', saved: 'Clipped', orig: 'Original', back: 'Back', word: 'Word of the day', facts: 'In brief', read: 'Read the original', end: 'That’s all for today', endPast: 'End of this issue', next: 'You’ve reached the back page. The next issue arrives tomorrow morning.', nextPast: 'You are reading a back issue.', top: 'Start again', older: 'Previous issue', home: 'Home', feed: 'Feed', every: 'All sections', issueOf: (d) => `Issue of ${d}`, count: (n) => `${n} stories`, today: 'Today’s paper', issues: 'Back issues', issuesNote: 'Every issue is kept here by date.', clips: 'Clippings', none: 'Nothing clipped yet. Press Clip on an article and it stays here, on this device.', remove: 'Remove', more: 'Show older issues', nothing: 'No article in this section that day.', fail: 'The paper could not be loaded. Check the connection and try again.', retry: 'Try again', cats: 'Sections', nav: 'Pages', plus: '10 more stories', got: (n) => `${n} new stories`, none2: 'You have read everything prepared for this day. New stories arrive tomorrow morning.', nonePast: 'There are no more stories for this issue.', offline: 'The new stories could not be loaded. Check the connection and try again.',
    code: 'Passcode', codeNote: 'New stories are written by Claude, so only the owner can order them. You enter this once on this device.', codeBad: 'That passcode is not right.', go: 'Find 10 stories', cancel: 'Cancel',
    ordered: 'Claude is looking for 10 new stories. They will appear here by themselves in a few minutes.', still: (m) => `Claude is still working. Started ${m} min ago.`, came: (n) => `${n} new stories are here`, late: 'The new stories did not arrive. Press + to try again.', noStart: 'Claude could not be started. Try again in a little while.', limit: 'Too many orders for now. Try again later.', full: 'This day’s paper is full. New stories arrive tomorrow morning.', newDay: 'Today’s paper is here' },
  ko: { all: '전체', linguistics: '언어학', music: '음악', society: '사회', math: '수학', literature: '문학', deeper: '더 읽기', save: '스크랩', saved: '스크랩함', orig: '원문', back: '돌아가기', word: '오늘의 단어', facts: '간추린 소식', read: '원문 읽기', end: '오늘은 여기까지', endPast: '이 호는 여기까지', next: '마지막 면이에요. 다음 호는 내일 아침에 나옵니다.', nextPast: '지난 호를 읽고 있어요.', top: '처음부터', older: '이전 호', home: '홈', feed: '피드', every: '전체 보기', issueOf: (d) => `${d} 호`, count: (n) => `기사 ${n}편`, today: '오늘 신문', issues: '지난 호', issuesNote: '모든 호를 날짜별로 모아 두었어요.', clips: '스크랩', none: '아직 스크랩한 기사가 없어요. 기사에서 스크랩을 누르면 이 기기에 남습니다.', remove: '지우기', more: '더 오래된 호 보기', nothing: '이날은 이 분야 기사가 없어요.', fail: '신문을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.', retry: '다시 시도', cats: '분야', nav: '화면', plus: '새 기사 10편 더', got: (n) => `새 기사 ${n}편`, none2: '오늘 준비한 기사를 모두 펼쳤어요. 새 기사는 내일 아침에 나옵니다.', nonePast: '이 호에는 더 준비된 기사가 없어요.', offline: '새 기사를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.',
    code: '암호', codeNote: '새 기사는 Claude가 쓰기 때문에 주인만 부를 수 있어요. 이 기기에서 한 번만 넣으면 됩니다.', codeBad: '암호가 맞지 않아요.', go: '새 기사 10편 찾기', cancel: '취소',
    ordered: 'Claude가 새 기사 10편을 찾고 있어요. 몇 분 뒤 여기에 저절로 나타납니다.', still: (m) => `아직 찾고 있어요. ${m}분 전에 시작했어요.`, came: (n) => `새 기사 ${n}편이 도착했어요`, late: '새 기사가 오지 않았어요. +를 다시 눌러 주세요.', noStart: 'Claude를 시작하지 못했어요. 잠시 뒤 다시 눌러 주세요.', limit: '지금은 너무 많이 불렀어요. 나중에 다시 눌러 주세요.', full: '오늘 신문이 꽉 찼어요. 새 기사는 내일 아침에 나옵니다.', newDay: '오늘 신문이 나왔어요' }
};
const PAPER = '#f4e3da'; // newsprint pink for the pages; each section has its own paper in the feed
const TONE = { society: '#ead7a4', math: '#c3d3df', linguistics: '#d5cbe0', music: '#e8c0b9', literature: '#c9d5bd' };
const DEEP = { society: '#dbb966', math: '#9fbdd2', linguistics: '#b9a4d0', music: '#dc9b90', literature: '#a6bd93' }; // under the headlines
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
const web = (u) => /^https?:\/\//.test(u) ? u : '#';
const pic = (a, eager) => el('img', { src: `assets/pics/${String(a.pic).replace(/[^a-z]/g, '')}.webp?v=7`, alt: '', loading: eager ? 'eager' : 'lazy', decoding: 'async' });
const day = (iso) => { const [y, m, d] = iso.split('-').map(Number); return lang === 'ko' ? `${m}월 ${d}일` : new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
const full = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(lang === 'ko' ? 'ko-KR' : 'en-US', { weekday: innerWidth < 380 ? undefined : innerWidth < 900 && lang === 'en' ? 'short' : 'long', year: 'numeric', month: 'long', day: 'numeric' }); };
const number = (iso) => dates.length - dates.indexOf(iso);
const isSaved = (a) => saved.some((s) => s.url === a.url);

// Moving pictures. A picture is cut into pieces of itself, and each piece has its own movement.
const ring = (x, y, r) => Array.from({ length: 37 }, (_, i) => `${(x + r * Math.cos(i * Math.PI / 18)).toFixed(2)}% ${(y + r * Math.sin(i * Math.PI / 18)).toFixed(2)}%`).join(',');
const around = (...rings) => `polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,${rings.map(([x, y, r]) => `${ring(x, y, r)},0 0`).join(',')})`;
const disc = (x, y, r) => `polygon(${ring(x, y, r)})`;
const BEAM = 'polygon(0 18%,100% 18%,100% 68%,53% 68%,53% 33%,47% 33%,47% 68%,0 68%)';
const SCENES = { // size: share of the frame's height; no size: fills the frame. parts: [shape, movement, centre, seconds, delay]
  boat: { y: 62, parts: [['inset(0 0 24.500% 0)', 'rock', '50% 76%', 5], ['inset(75% 0 0 0)', 'sway', '50% 100%', 4]] },
  hourglass: { size: 1.06, y: 50, parts: [['inset(89% 0 0 0)'], ['inset(11% 20% 11.500% 20%)', 'flip', '50% 50%', 9]] },
  cassette: { y: 50, parts: [[around([35.5, 46.5, 7.8], [64.5, 46.5, 7.8])], [disc(35.5, 46.5, 7.8), 'spin', '35.500% 46.500%', 5], [disc(64.5, 46.5, 7.8), 'spin', '64.500% 46.500%', 5]] },
  vinyl: { size: 1.08, y: 50, parts: [[around([47, 52, 33])], [disc(47, 52, 33), 'spin', '47% 52%', 3.6]] },
  wave: { y: 50, strips: Array.from({ length: 27 }, (_, i) => [6.2 + i * 3.36, 3.36, 1.1 + (i * 7 % 5) * .16, -(i * 5 % 9) * .21]) },
  torus: { size: 1.1, y: 50, parts: [['inset(76% 0 0 0)', 'shade', '50% 86%', 4], ['inset(0 0 24% 0)', 'float', '50% 50%', 4]] },
  dice: { size: 1.12, y: 58, parts: [['inset(83.500% 0 0 0)'], ['polygon(0 0,53.500% 0,53.500% 60%,52% 84%,0 84%)', 'hop', '33% 80%', 2.6], ['polygon(53.500% 0,100% 0,100% 84%,52% 84%,53.500% 60%)', 'hop', '70% 80%', 2.6, .35]] },
  globe: { size: 1.06, y: 50, parts: [['inset(88% 0 0 0)'], ['inset(0 0 12% 0)', 'rock', '50% 88%', 5]] },
  scale: { size: 1.2, y: 56, parts: [['polygon(47% 33%,53% 33%,53% 68%,100% 68%,100% 100%,0 100%,0 68%,47% 68%)'], [BEAM, 'tip', '50% 28.500%', 5]] },
  orange: { size: 1.06, y: 50, parts: [['inset(47% 0 0 0)'], ['inset(0 0 53% 0)', 'steam', '50% 47%', 3.4]] },
  stack: { size: 1.12, y: 68, parts: [['inset(76% 0 0 0)'], ...[[65, 24], [59.5, 35], [51.5, 40.5], [46, 48.5], [38, 54]].map(([a, b], i) => [`inset(${a}% 0 ${b}% 0)`, 'shuffle', '50% 50%', 4.5, i * .3])] },
  umbrella: { y: 50, parts: [[around([34.3, 62, 25], [70, 30, 24])], [disc(34.3, 62, 25), 'turn', '34.300% 62%', 6], [disc(70, 30, 24), 'turn', '70% 30%', 5, -2]] },
  spark: { y: 50, parts: [[around([51, 52, 9])], [disc(51, 52, 9), 'flash', '51% 52%', 1.7]] },
  mic: { y: 40, zoom: 1.12, parts: [[null, 'nod', '50% 100%', 4]] },
  candle: { y: 30, zoom: 1.06, parts: [[null, 'flicker', '50% 80%', 2.4]] },
  keys: { y: 40, zoom: 1.24, parts: [[null, 'pan', '50% 50%', 9]] },
  type: { y: 50, zoom: 1.24, parts: [[null, 'pan', '50% 50%', 9]] },
  columns: { y: 52, zoom: 1.02, parts: [[null, 'near', '50% 40%', 9]] },
  book: { size: 1.08, y: 52, parts: [[null, 'rock', '50% 90%', 6]] },
  press: { size: 1.35, y: 74, parts: [[null, 'float', '50% 50%', 4]] }
};
function moving(name, eager) {
  const key = String(name).replace(/[^a-z]/g, ''), s = SCENES[key] || { y: 50, parts: [[null]] }, src = `assets/pics/${key}.webp?v=7`;
  const stage = el('div', { className: 'stage' + (s.size ? ' free' : ''), style: `--size:${s.size || 1};--y:${s.y / 100};--zoom:${s.zoom || 1}` }, ...(s.strips || []).map(([x, w, secs, wait]) => el('div', { className: 'strip pulse', style: `left:${x.toFixed(2)}%;width:${w}%;animation-duration:${secs}s;animation-delay:${wait}s` }, el('img', { src, alt: '', style: `width:${10000 / w}%;left:${-100 * x / w}%` }))),
    ...(s.parts || []).map(([shape, go, at, secs, wait]) =>
    el('img', { src, alt: '', loading: eager ? 'eager' : 'lazy', decoding: 'async', className: go || '', style: `${shape ? `clip-path:${shape};` : ''}${at ? `transform-origin:${at};` : ''}${secs ? `animation-duration:${secs}s;animation-delay:${wait || 0}s` : ''}` })));
  return el('div', { className: 'pic' + (s.size ? ' whole' : '') }, el('div', { className: 'enter' }, stage));
}

function wordCard(a) {
  return el('div', { className: 'word' }, el('small', { textContent: t('word') }), el('div', {}, el('b', { textContent: a.word, lang: 'en' }), el('span', { className: 'ipa', textContent: a.ipa })), el('p', { textContent: a[lang].def }));
}
// a phrase that the edition marks is set in italics and underlined; Korean is only underlined
function rich(text, mark, from = 0, whole = text) {
  const s = mark ? whole.indexOf(mark) - from : -1, e = s + (mark || '').length;
  if (!mark || whole.indexOf(mark) < 0 || e <= 0 || s >= text.length) return [text];
  return [text.slice(0, Math.max(0, s)), el('em', { className: /[가-힣]/.test(mark) ? 'ko' : '' }, el('span', { textContent: text.slice(Math.max(0, s), e) })), text.slice(e)].filter((x) => x !== '');
}
const title = (a) => rich(a[lang].title, a[lang].em);

// poster headline: tries every way to break the lines and sets each one as wide as the column
const pen = document.createElement('canvas').getContext('2d');
function poster(h) {
  const text = h.dataset.text, mark = h.dataset.em, W = h.clientWidth, H = h.closest('.card').clientHeight * (innerWidth < 900 ? .3 : .42);
  if (!W) return;
  const ko = document.documentElement.lang === 'ko', lh = ko ? 1.2 : 1.07, top = innerWidth < 900 ? 92 : 120, m0 = mark ? text.indexOf(mark) : -1, m1 = m0 + mark.length;
  const wide = (s, e) => { // width of text[s, e) at 100px
    let w = 0;
    for (const [x, y, em] of [[s, m0 < 0 ? e : Math.min(e, m0)], [Math.max(s, m0), Math.min(e, m1), true], [m0 < 0 ? e : Math.max(s, m1), e]]) if (y > x && (m0 >= 0 || !em)) { const it = em && !/[가-힣]/.test(mark); pen.font = it ? 'italic 400 108px "IM Fell English"' : '800 100px "Nanum Myeongjo"'; w += pen.measureText(text.slice(x, y)).width - (it ? 0 : 2 * (y - x)); }
    return w;
  };
  const gaps = [...text.matchAll(/ /g)].map((g) => g.index).slice(0, 12);
  let best = null;
  for (let k = 0; k < 1 << gaps.length; k++) {
    const cut = [-1, ...gaps.filter((_, i) => k >> i & 1), text.length]; if (cut.length > 6) continue;
    const size = cut.slice(1).map((c, i) => Math.min(top, W / wide(cut[i] + 1, c) * 100)), tall = size.reduce((x, y) => x + y) * lh, low = Math.min(...size), high = Math.max(...size);
    const score = low + tall * .12 - Math.max(0, high / low - 1.9) * 40 - Math.max(0, tall - H) * 3 - size.filter((x) => x === top).length * 30 - (m0 >= 0 && cut.some((c) => c > m0 && c < m1) ? 9 : 0); // full lines, and the marked phrase in one piece
    if (!best || score > best.score) best = { score, cut, size, k: Math.min(1, H * 1.06 / tall) };
  }
  h.replaceChildren(...best.size.flatMap((s, i) => {
    const from = best.cut[i] + 1, to = best.cut[i + 1], line = el('span', { className: 'ln', style: `font-size:${(s * best.k).toFixed(1)}px;--i:${i}` }, el('span', {}, ...rich(text.slice(from, to), mark, from, text)));
    return i ? [' ', line] : [line];
  }));
  // the drawn width has the last word
  h.querySelectorAll('.ln').forEach((l) => { const w = l.firstChild.offsetWidth; if (w > W) l.style.fontSize = (parseFloat(l.style.fontSize) * W / w * .998).toFixed(2) + 'px'; });
}
const posters = () => { document.querySelectorAll('#reel h2[data-text]').forEach(poster); document.querySelectorAll('#reel .text').forEach((x) => { x.classList.remove('tight'); x.classList.toggle('tight', innerWidth >= 900 && x.lastChild.offsetTop + x.lastChild.offsetHeight > x.clientHeight - 10); }); document.querySelectorAll('#reel .card').forEach(outline); };

function card(a, n, all) {
  const c = el('article', { className: 'card', style: `--tone:${TONE[a.cat]};--deep:${DEEP[a.cat]}` }), frame = moving(a.pic, n < 2);
  c.tone = TONE[a.cat]; c.story = a;
  const save = el('button', { type: 'button', onclick: () => { toggle(a); mark(true); } });
  const mark = (draw) => { const on = isSaved(a); save.textContent = t(on ? 'saved' : 'save'); save.className = on ? 'saved' : ''; save.setAttribute('aria-pressed', on); if (on && draw) tearOut(c); else { stopTear(); outline(c); } };
  mark(false);
  const deep = el('div', { className: 'deep', inert: true });
  const move = (on, pulled) => { stopTear(); if (!pulled) { c.classList.remove('pulled'); c.style.removeProperty('--settle'); } c.style.setProperty('--pull', on ? 1 : 0); c.classList.toggle('open', on); deep.inert = !on; if (!pulled) (on ? deep.querySelector('.back') : more).focus({ preventScroll: true }); };
  const more = el('button', { type: 'button', className: 'more-btn', onclick: () => move(true) }, t('deeper'), arrow());
  deep.append(el('div', { className: 'top' }, el('button', { type: 'button', className: 'back', onclick: () => move(false) }, arrow(true), t('back')), el('h3', {}, ...title(a))),
    el('div', { className: 'facts' }, ...a[lang].facts.map((f) => el('p', { textContent: f }))), wordCard(a), el('a', { className: 'go', href: web(a.url), target: '_blank', rel: 'noopener', textContent: t('read') }));
  c.move = move;
  c.append(el('div', { className: 'kick' }, el('b', { textContent: t(a.cat) }), now.date !== fresh ? el('span', { textContent: T[lang].issueOf(day(now.date)) }) : null, now.cat !== 'all' ? el('a', { href: link('feed'), textContent: t('every') }) : null, el('i', { textContent: `${n + 1}/${all.length}` })),
    el('div', { className: 'sheet' }, el('div', { className: 'headline' }, el('h2', { 'data-text': a[lang].title, 'data-em': a[lang].em || '', textContent: a[lang].title })), el('div', { className: 'text' }, el('p', { className: 'say' }, ...rich(a[lang].body, a[lang].line)), el('p', { className: 'by', textContent: `${a.source}, ${day(a.date)}` }), wordCard(a)), frame),
    el('div', { className: 'acts' }, more, save, el('a', { href: web(a.url), target: '_blank', rel: 'noopener', textContent: t('orig') })), deep);
  // a sideways swipe opens and closes the second page; two quick taps clip the story
  let last = 0, drag = null;
  const pull = (v) => c.style.setProperty('--pull', v.toFixed(4));
  // the second page stays under the finger: it follows every move and settles from where you let go
  c.addEventListener('touchstart', (e) => {
    drag = null; if (e.touches.length !== 1) return;
    const { clientX: x, clientY: y } = e.touches[0];
    if (x > 20) drag = { x, y, from: c.classList.contains('open') ? 1 : 0, on: false, v: 0, at: x, time: e.timeStamp };
  }, { passive: true });
  c.addEventListener('touchmove', (e) => {
    if (!drag) return;
    if (e.touches.length !== 1) return settle(drag.from === 1);
    const { clientX: x, clientY: y } = e.touches[0], dx = x - drag.x, dy = y - drag.y;
    if (!drag.on) {
      if (Math.abs(dx) < 7 && Math.abs(dy) < 7) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.15 || (drag.from ? dx < 0 : dx > 0)) { drag = null; return; }
      drag.on = true; drag.x = x; drag.wide = deep.offsetWidth || innerWidth; stopTear(); pull(drag.from); c.classList.add('drag', 'pulled');
    }
    if (e.cancelable) e.preventDefault();
    const gap = e.timeStamp - drag.time; if (gap > 0) { drag.v = drag.v * .4 + (x - drag.at) / gap * .6; drag.at = x; drag.time = e.timeStamp; }
    drag.now = Math.max(0, Math.min(1, drag.from - (x - drag.x) / drag.wide)); pull(drag.now);
  }, { passive: false });
  const settle = (on) => {
    const d = drag; drag = null; if (!d?.on) return;
    const left = Math.abs((on ? 1 : 0) - d.now) * d.wide; // a quick flick lands quickly
    c.style.setProperty('--settle', Math.round(Math.max(130, Math.min(340, left / Math.max(.9, Math.abs(d.v)) * 1.5))) + 'ms');
    c.offsetWidth; c.classList.remove('drag'); pull(on ? 1 : 0); move(on, true);
  };
  c.addEventListener('touchend', (e) => { if (!drag?.on) { drag = null; return; } if (e.timeStamp - drag.time > 90) drag.v = 0; settle(Math.abs(drag.v) > .3 ? drag.v < 0 : drag.now > .42); }, { passive: true });
  c.addEventListener('touchcancel', () => settle(drag?.from === 1), { passive: true });
  c.addEventListener('click', (e) => { if (e.target.closest('a,button,.deep')) return; if (e.timeStamp - last < 420) { last = 0; if (isSaved(a)) tearOut(c); else { toggle(a); mark(true); } } else last = e.timeStamp; });
  return c;
}
// Clipping: the article is torn out of the page by hand and drops into the clippings.
// The torn line around an article: ragged, a little crooked, always the same for the same article.
function edge(c, out = 0) {
  let s = [...c.story.url].reduce((h, x) => (h * 31 + x.charCodeAt(0)) >>> 0, 7 + out);
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1, big = innerWidth >= 900, m = big ? -22 : -11, sheet = c.querySelector('.sheet');
  const box = [sheet.offsetLeft + m, sheet.offsetTop + 1, sheet.offsetLeft + sheet.offsetWidth - m, sheet.offsetTop + sheet.offsetHeight - 3], [x0, y0, x1, y1] = box;
  const pts = [];
  [[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]].forEach(([ax, ay, bx, by]) => {
    const L = Math.hypot(bx - ax, by - ay), u = [(bx - ax) / L, (by - ay) / L], waves = [[2.4, 170], [1.5, 61], [1, 23]].map(([h, w]) => [h * (.7 + .3 * rnd()), w * (1 + .2 * rnd()), rnd() * 3]);
    let nick = 0;
    for (let d = 0; d < L; d += 4.5) {
      nick = nick * .55 + rnd() * 1.1; // small fibres on top of the slow drift of the hand
      const o = waves.reduce((v, [h, w, p]) => v + h * Math.sin(d / w * 6.283 + p), 0) * Math.min(1, d / 30 + .3, (L - d) / 30 + .3) + nick - out * (.55 + .45 * rnd());
      pts.push([ax + u[0] * d - u[1] * o, ay + u[1] * d + u[0] * o]);
    }
  });
  return { pts: [...pts, pts[0]], box };
}
const draw = (pts) => 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
const poly = (pts) => `polygon(${pts.map((p) => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(',')})`;
const tornLine = (c, pts) => svg(`0 0 ${c.clientWidth} ${c.clientHeight}`, `<path class="dark" d="${draw(pts)}"/><path class="light" d="${draw(pts)}"/>`, 'torn');
// a clipped article keeps the line where it was torn
function outline(c) { c.querySelector(':scope>.torn')?.remove(); if (c.isConnected && c.story && isSaved(c.story)) c.append(tornLine(c, edge(c).pts)); }
let tearing = null;
function stopTear() { if (!tearing) return; const { box, c } = tearing; tearing = null; box.remove(); outline(c); }
function tearOut(c) {
  stopTear(); if (calm()) return outline(c);
  c.querySelector(':scope>.torn')?.remove();
  const { pts, box: [x0, y0, x1, y1] } = edge(c), frame = $('reel').getBoundingClientRect(), w = c.clientWidth, h = c.clientHeight;
  // a still copy of the article, stopped exactly where its picture is now
  const copy = c.cloneNode(true); copy.querySelectorAll('.deep,.torn').forEach((x) => x.remove()); copy.className = 'card on'; copy.inert = true; copy.style.clipPath = poly(pts);
  const rim = el('div', { className: 'rim', style: `clip-path:${poly(edge(c, 5).pts)}` }), piece = el('div', { className: 'piece', style: `transform-origin:${w / 2}px ${y1}px` }, el('div', {}, rim), copy);
  const hole = el('div', {}, el('div', { className: 'rim', style: `clip-path:${poly(pts)}` })), line = tornLine(c, pts);
  const box = el('div', { className: 'tearing', style: `left:${frame.left}px;top:${frame.top}px;width:${w}px;height:${h}px;--tone:${c.tone}`, 'aria-hidden': 'true' }, hole, line, piece);
  document.body.append(box); tearing = { box, c };
  const live = c.querySelectorAll('.stage *'); copy.querySelectorAll('.stage *').forEach((x, i) => { const from = live[i]?.getAnimations()[0], to = x.getAnimations()[0]; if (from && to) { to.currentTime = from.currentTime; to.pause(); } });
  const goal = [...$('nav').querySelectorAll('a')].find((x) => x.getAttribute('href') === '#clips'), g = goal.getBoundingClientRect(), dx = g.left + g.width / 2 - frame.left - w / 2, dy = g.top + g.height / 2 - frame.top - y1, up = dy < 0;
  const time = 1250, pull = (deg, x = 0, y = 0, size = 1) => `translate(${x}px,${y}px) perspective(5200px) rotateX(${-deg}deg) scale(${size})`;
  // the rip runs down both sides in three pulls while the top comes towards you
  const at = (y) => `inset(-20px -20px ${(h - y0 - (y1 - y0 + 24) * y).toFixed(0)}px -20px)`, rip = [[0, 0], [.07, .1], [.17, .4], [.22, .44], [.33, .78], [.37, .81], [.45, 1], [1, 1]].map(([offset, y]) => ({ offset, clipPath: at(y), easing: 'ease-out' }));
  for (const x of [hole, line, piece.firstChild]) x.animate(rip, { duration: time, fill: 'both' });
  const fly = piece.animate([
    { transform: pull(0), easing: 'ease-in' },
    { transform: pull(7, 0, 1), offset: .07, easing: 'cubic-bezier(.3,0,.4,1)' },
    { transform: pull(23, 0, 3), offset: .17, easing: 'linear' },
    { transform: pull(24, 0, 3), offset: .22, easing: 'cubic-bezier(.3,0,.4,1)' },
    { transform: pull(36, 0, 6), offset: .33, easing: 'linear' },
    { transform: pull(37, 0, 6), offset: .37, easing: 'cubic-bezier(.4,0,.7,1)' },
    { transform: pull(43, 0, 12), offset: .45, easing: 'cubic-bezier(.1,.6,.4,1)' }, // the foot gives way
    { transform: pull(8, 0, up ? 4 : -22, .93), offset: .62, easing: 'cubic-bezier(.55,0,.75,.55)' },
    { transform: pull(0, dx, dy, .05), offset: .985, opacity: 1 },
    { transform: pull(0, dx, dy, .04), opacity: 0 }], { duration: time, fill: 'both' });
  // a few crumbs of paper jump off the tear
  for (let i = 0; i < 12; i++) {
    const right = i % 2, k = i / 12, y = y0 + (y1 - y0) * (.06 + k * .9), side = right ? 1 : -1, r = Math.random, s = 2 + r() * 4, b = el('i', { className: 'crumb', style: `left:${(right ? x1 : x0) - s / 2}px;top:${y.toFixed(0)}px;width:${s.toFixed(1)}px;height:${(s * (.5 + r() * .6)).toFixed(1)}px` });
    box.append(b);
    b.animate([{ opacity: 0, transform: 'none' }, { opacity: 1, transform: `translate(${-side * (5 + r() * 14)}px,${-8 - r() * 16}px) rotate(${r() * 160}deg)`, offset: .3, easing: 'ease-in' }, { opacity: 0, transform: `translate(${-side * (8 + r() * 26)}px,${50 + r() * 60}px) rotate(${r() * 500}deg)` }], { duration: 560 + r() * 200, delay: 60 + k * 470, fill: 'both' });
  }
  fly.onfinish = () => {
    if (tearing?.box !== box) return;
    goal.firstElementChild.animate([{ transform: 'none' }, { transform: 'translateY(4px) scale(1.25,.8)' }, { transform: 'translateY(-5px)' }, { transform: 'none' }], { duration: 340, easing: 'ease-out' });
    piece.remove(); outline(c);
    box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards', easing: 'ease-out' }).onfinish = () => { if (tearing?.box === box) { box.remove(); tearing = null; } };
  };
}
function endCard() {
  const past = now.date !== fresh, older = dates[dates.indexOf(now.date) + 1];
  return el('section', { className: 'end' }, moving('press', false),
    el('h2', { textContent: t(past ? 'endPast' : 'end') }), el('p', { textContent: t(past ? 'nextPast' : 'next') }), plus(true),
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
  $('nav').replaceChildren(el('a', { href: '#', className: 'logo', textContent: 'Newsreels' }), item('home', '#', t('home')), item('feed', '#feed', t('feed')), plus(), item('issues', '#issues', t('issues')), item('clips', '#clips', t('clips')), langs());
}
// "+": each day may have more batches of ten, kept as DATE.2.json, DATE.3.json. Once opened they stay part of that day's paper.
let opened = store.get('opened', {});
const batch = async (d, n) => { const more = await json(`editions/${d.date}.${n}.json?t=${Date.now()}`), have = new Set(d.items.map((a) => a.url)); d.items = [...d.items, ...more.items.filter((a) => !have.has(a.url))]; d.batches = n; };
async function read(date) {
  if (!issues.has(date)) {
    const d = await json(`editions/${date}.json`); d.batches = 1;
    try { while (d.batches < (opened[date] || 1)) await batch(d, d.batches + 1); } catch { /* the day's own ten are enough */ }
    issues.set(date, d);
  }
  return issues.get(date);
}
let asking = false;
const keepOpened = (date, n) => { opened = Object.fromEntries(Object.entries({ ...opened, [date]: n }).sort().slice(-40)); store.set('opened', opened); };
async function moreStories() {
  if (asking || !fresh) return;
  if (order) return say(T[lang].still(Math.max(1, Math.round((Date.now() - order.at) / 6e4))), true);
  asking = true; document.querySelectorAll('.plus').forEach((b) => b.classList.add('busy'));
  const date = now.view === 'feed' ? now.date : fresh, wait = new Promise((ok) => setTimeout(ok, calm() ? 0 : 520));
  try {
    const d = await read(date), had = d.items.length;
    await Promise.all([batch(d, d.batches + 1), wait]);
    keepOpened(date, d.batches);
    reelKey = ''; delete places[`${date}/all`];
    const to = '#' + (date === fresh ? '' : date + '/') + `feed/${had + 1}`;
    if (location.hash === to) await route(); else location.hash = to;
    say(T[lang].got(d.items.length - had));
  } catch (e) {
    if (e.status !== 404) say(t('offline'), true);
    else if (date !== fresh) say(t('nonePast'), true);
    else await orderMore(date, issues.get(date).batches + 1);
  }
  asking = false; waiting();
}
// Nothing prepared is left: Claude is asked to write the next ten. The page looks for them and adds them by itself.
const RELAY = ''; // address of the messenger in relay/
let order = store.get('order', null);
const waiting = () => document.querySelectorAll('.plus').forEach((b) => { b.classList.toggle('busy', asking); b.classList.toggle('wait', !!order && !asking); });
const setOrder = (o) => { store.set('order', order = o); waiting(); };
async function orderMore(date, n) {
  if (!RELAY) return say(t('none2'), true);
  if (n > 9) return say(t('full'), true);
  let code = store.get('code', ''), wrong = false;
  for (;;) {
    if (!code) code = await askCode(wrong);
    if (!code) return;
    let res; try { res = await fetch(RELAY, { method: 'POST', body: JSON.stringify({ code, date, n }) }); } catch { return say(t('noStart'), true); }
    if (res.status === 401) { store.set('code', code = ''); wrong = true; continue; }
    store.set('code', code);
    if (!res.ok) return say(t(res.status === 429 ? 'limit' : 'noStart'), true);
    setOrder({ date, n, at: Date.now() }); say(t('ordered'), true); return;
  }
}
function askCode(wrong) {
  return new Promise((done) => {
    const box = el('input', { type: 'password', id: 'code', autocomplete: 'current-password', required: true });
    const d = el('dialog', { className: 'ask' }, el('form', { method: 'dialog', onsubmit: () => d.close(box.value.trim()) }, el('label', { htmlFor: 'code', textContent: t('code') }), el('p', { textContent: t(wrong ? 'codeBad' : 'codeNote') }), box, el('div', {}, el('button', { type: 'submit', textContent: t('go') }), el('button', { type: 'button', textContent: t('cancel'), onclick: () => d.close('') }))));
    d.addEventListener('close', () => { const v = d.returnValue; d.remove(); done(v); });
    document.body.append(d); d.showModal();
  });
}
let looking = false;
async function look() {
  if (!order || looking || document.hidden) return;
  looking = true; const { date, n, at: since } = order;
  try {
    const d = await read(date), had = d.items.length;
    if (d.batches < n) await batch(d, n);
    keepOpened(date, d.batches); setOrder(null); arrived(d, had);
  } catch { if (Date.now() - since > 30 * 6e4) { setOrder(null); say(t('late'), true); } }
  looking = false;
}
setInterval(look, 15000);
// the new cards go behind the ones you have, so the page you are reading stays where it is
function arrived(d, had) {
  const pre = d.date === fresh ? '#' : `#${d.date}/`, to = `${pre}feed/${had + 1}`;
  if (now.view === 'feed' && now.date === d.date) {
    const r = $('reel'), rows = d.items.filter((a) => now.cat === 'all' || a.cat === now.cat), old = r.querySelectorAll('.card').length;
    const cards = rows.slice(old).map((a, i) => card(a, old + i, rows)); r.querySelector('.end').before(...cards);
    r.querySelectorAll('.card .kick i').forEach((x, i) => { x.textContent = `${i + 1}/${rows.length}`; });
    posters(); cards.forEach((c) => seen.observe(c)); sweep();
  } else { reelKey = ''; if (now.view === 'home' && now.date === d.date) route(true); }
  say(T[lang].came(d.items.length - had), true, to);
}
// a slip of paper with a short message; with an address it can be tapped
let slipTimer = 0;
function say(text, long, to) {
  document.querySelector('.slip')?.remove(); clearTimeout(slipTimer);
  const s = el('p', { className: 'slip', role: 'status' }, to ? el('a', { href: to, onclick: () => { s.remove(); if (location.hash === to) route(); } }, text, arrow()) : text); document.body.append(s);
  slipTimer = setTimeout(() => s.remove(), to ? 9000 : long ? 4600 : 2000);
}
const plus = (label) => { const b = el('button', { type: 'button', className: 'plus' + (asking ? ' busy' : order ? ' wait' : ''), title: t('plus'), onclick: moreStories }, svg('0 0 24 24', '<path d="M12 5v14M5 12h14"/>'), el('span', { textContent: t('plus') })); if (label) b.classList.add('wide'); return b; };

// home: the front page of an issue
function front(d) {
  const [lead, ...rest] = d.items, open = (a) => link('feed', String(d.items.indexOf(a) + 1)), source = (a) => el('small', { textContent: `${a.source}, ${day(a.date)}` });
  return el('div', { className: 'front' },
    el('header', {}, el('h1', { 'aria-label': 'Newsreels' }, ...[...'Newsreels'].map((x, i) => el('span', { 'aria-hidden': 'true', style: `--i:${i}`, textContent: x }))), el('div', { className: 'dateline' }, el('span', { textContent: `No. ${number(d.date)}` }), el('b', { textContent: full(d.date) }), el('span', { className: 'count', textContent: T[lang].count(d.items.length) }), langs())),
    d.date !== fresh ? el('a', { className: 'today', href: '#', textContent: t('today') }) : null,
    el('a', { className: 'lead-story', href: open(lead) }, el('h2', {}, ...title(lead)), moving(lead.pic, true), el('div', {}, el('p', {}, ...rich(lead[lang].body, lead[lang].line)), source(lead))),
    el('div', { className: 'sections' }, ...['society', 'math', 'linguistics', 'music', 'literature'].map((k) => {
      const rows = rest.filter((a) => a.cat === k); if (!rows.length) return null;
      return el('section', { style: `--tone:${TONE[k]};--deep:${DEEP[k]}` }, el('h3', {}, el('a', { href: link('feed', k) }, t(k), arrow())), ...rows.map((a, i) => el('a', { className: 'story' + (i ? '' : ' first'), href: open(a) }, el('b', {}, ...title(a)), i ? null : pic(a), source(a))));
    }).filter(Boolean)));
}
// back issues: one line per day; a section picks its headlines out of every issue
const watch = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { watch.unobserve(e.target); e.target.fill(); } }), { rootMargin: '300px' });
const months = new Map(); // a month of headlines is one small file, so a day is only loaded when you open it
async function heads(date) {
  const m = date.slice(0, 7), key = m + fresh;
  if (!months.has(key)) months.set(key, json(`editions/heads/${m}.json?t=${fresh}.${opened[fresh] || 1}`).catch(() => { months.delete(key); return {}; }));
  const h = await months.get(key), sets = [date, ...Array.from({ length: (opened[date] || 1) - 1 }, (_, i) => `${date}.${i + 2}`)];
  if (sets.every((k) => h[k])) return sets.flatMap((k) => h[k]).map(([cat, en, ko]) => ({ cat, en, ko }));
  return (await read(date)).items.map((a) => ({ cat: a.cat, en: a.en.title, ko: a.ko.title }));
}
function issue(date) {
  const lead = el('span'), box = el('div', { className: 'issue' }, el('a', { href: date === fresh ? '#' : '#' + date }, el('b', { textContent: full(date) }), el('i', { textContent: `No. ${number(date)}` }), lead));
  box.fill = async () => {
    try {
      const all = await heads(date), pre = date === fresh ? '#feed/' : `#${date}/feed/`;
      if (now.cat === 'all') { lead.textContent = all[0][lang]; return; }
      const rows = all.map((a, n) => [a, n + 1]).filter(([a]) => a.cat === now.cat); lead.remove();
      box.append(...(rows.length ? rows.map(([a, n]) => el('a', { className: 'line', href: pre + n, textContent: a[lang] })) : [el('p', { textContent: t('nothing') })]));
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
  else box.append(el('div', { className: 'clips' }, ...rows.map((a) => el('article', { className: 'clip' }, el('div', {}, a.pic ? pic(a, false) : null, el('a', { href: web(a.url), target: '_blank', rel: 'noopener', textContent: a[lang].title }), el('span', { textContent: [a.cat && t(a.cat), a.source, day(a.date)].filter(Boolean).join(', ') }),
    a.word ? el('div', { className: 'w' }, a.word, el('span', { className: 'ipa', textContent: a.ipa }), el('p', { textContent: a[lang].def })) : null, el('button', { type: 'button', textContent: t('remove'), onclick: () => { toggle(a); route(true); } })))) ));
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
  posters();
  r.scrollTop = (places[key] || 0) * r.clientHeight;
  [...r.children].forEach((c) => { c.classList.remove('on'); seen.observe(c); });
  sweep(); hint();
}
// a card comes to life when it slides in, and again each time you return to it
const seen = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('on', e.intersectionRatio > (e.target.classList.contains('on') ? .02 : .3))), { root: $('reel'), threshold: [0, .02, .3, .5] });
// while you swipe, the paper changes colour and the headline and picture move at their own speed
const mix = (a, b, f) => 'rgb(' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - f) + parseInt(b.slice(i, i + 2), 16) * f)).join(',') + ')';
let frameId = 0;
function sweep() {
  frameId = 0;
  const r = $('reel'); if (r.hidden || !r.children.length) return;
  const at = Math.max(0, r.scrollTop / (r.clientHeight || 1)), i = Math.min(Math.floor(at), r.children.length - 1), f = at - i, A = r.children[i], B = r.children[i + 1];
  paint(mix(A.tone || PAPER, B?.tone || A.tone || PAPER, Math.min(1, f)));
  $('nav').style.setProperty('--done', Math.min(1, at / (r.children.length - 1)));
  if (calm()) return;
  for (const [c, p] of [[A, -f], [B, 1 - f]]) if (c) c.style.setProperty('--p', p.toFixed(3));
}
const chrome = document.querySelector('meta[name=theme-color]');
// Safari tints its own bars from these, so the page, its foot and the browser are one sheet
function paint(tone) { for (const e of [document.documentElement, document.body, $('nav')]) e.style.backgroundColor = tone; chrome.content = tone; }
// the very first time, the page lifts a little to show that it can be swiped
let hinted = store.get('swiped', false);
function hint() {
  if (hinted || calm() || innerWidth >= 900) return;
  setTimeout(() => { if (hinted || now.view !== 'feed' || $('reel').scrollTop > 5 || document.querySelector('.drag,.open')) return; $('reel').animate([{ transform: 'none' }, { transform: 'translateY(-34px)' }, { transform: 'none' }, { transform: 'translateY(-16px)' }, { transform: 'none' }], { duration: 1300, easing: 'ease-in-out' }); }, 3200);
}
// pages: each row rises as it comes into view
const rise = new IntersectionObserver((es) => es.filter((e) => e.isIntersecting).forEach((e, i) => { rise.unobserve(e.target); e.target.style.setProperty('--i', i); e.target.classList.add('in'); }), { rootMargin: '0px 0px -5% 0px' });
const lift = (root) => root.querySelectorAll('.lead-story,.sections section,.issue,.clip').forEach((x) => { x.classList.add('up'); rise.observe(x); });

// draws the screen that the address names
async function route(again) {
  if (!fresh) return;
  const mine = ++turn, next = parse();
  let d;
  try { d = await read(next.date); } catch { return fail(); }
  if (mine !== turn) return; // a newer tap came first
  const p = $('page'), inFeed = next.view === 'feed';
  stopTear(); now = next; document.documentElement.lang = lang; nav(); watch.disconnect();
  $('reel').hidden = !inFeed; p.hidden = inFeed;
  if (inFeed) { feed(d, again); $('reel').focus({ preventScroll: true }); return; }
  if (again) reelKey = ''; // the language or the clippings changed: the feed is drawn afresh next time
  p.replaceChildren(now.view === 'home' ? front(d) : now.view === 'issues' ? backIssues() : clippings());
  paint(PAPER); $('nav').style.setProperty('--done', 0); lift(p);
  p.scrollTop = heights[location.hash] || 0;
}
const json = async (u) => { const r = await fetch(u, { cache: 'no-store' }); if (!r.ok) throw Object.assign(new Error(u), { status: r.status }); return r.json(); };
function fail() { $('reel').hidden = true; $('page').hidden = false; $('page').replaceChildren(el('p', { className: 'note' }, t('fail'), ' ', el('button', { type: 'button', textContent: t('retry'), style: 'text-decoration:underline', onclick: () => fresh ? route() : start() }))); }
async function start() {
  try {
    const list = await json(`editions/index.json?t=${Date.now()}`);
    if (list[0] === fresh) return;
    const reading = fresh && now.view === 'feed'; // never pull the page away from someone reading
    dates = list; fresh = list[0];
    if (!reading) await route(); else say(t('newDay'), true, '#');
  } catch { if (!fresh) fail(); }
}
addEventListener('hashchange', () => route());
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
$('reel').addEventListener('scroll', () => { if (now.view === 'feed' && !$('reel').hidden) places[reelKey] = at(); if (tearing && Math.abs($('reel').scrollTop - tearing.c.offsetTop + $('reel').offsetTop) > 12 && Math.abs($('reel').scrollTop / $('reel').clientHeight - [...$('reel').children].indexOf(tearing.c)) > .02) stopTear(); if (!hinted && $('reel').scrollTop > 60) store.set('swiped', hinted = true); frameId ||= requestAnimationFrame(sweep); }, { passive: true });
$('page').addEventListener('scroll', () => { if (!$('page').hidden) heights[location.hash] = $('page').scrollTop; }, { passive: true });
document.fonts?.addEventListener?.('loadingdone', posters);
addEventListener('resize', () => { stopTear(); if (now.view === 'feed') posters(); if (now.view === 'feed') $('reel').scrollTop = (places[reelKey] || 0) * $('reel').clientHeight; });
// The page keeps itself up to date: a new issue, ordered stories, and new versions of the site itself.
const VERSION = document.querySelector('script[src*="app.js"]').src.split('v=')[1];
if (new URLSearchParams(location.search).has('new')) history.replaceState(null, '', location.pathname + location.hash);
async function renew() {
  try {
    const page = await fetch(`index.html?t=${Date.now()}`, { cache: 'no-store' }), v = page.ok && (await page.text()).match(/app\.js\?v=(\d+)/)?.[1];
    if (!v || +v <= +VERSION || sessionStorage.getItem('newsreels.renewed') === v || document.querySelector('dialog,.drag,.open,.tearing')) return;
    sessionStorage.setItem('newsreels.renewed', v); // once for each version, so it can never go round in circles
    const hash = now.view === 'feed' && now.cat === 'all' ? `#${now.date === fresh ? '' : now.date + '/'}feed/${at() + 1}` : location.hash;
    location.replace(`${location.pathname}?new=${v}${hash}`);
  } catch { /* offline: later */ }
}
const refresh = async (back) => { if (document.hidden) return; await start(); look(); if (back || now.view !== 'feed') renew(); };
document.addEventListener('visibilitychange', () => refresh(true));
addEventListener('pageshow', (e) => { if (e.persisted) refresh(true); });
setInterval(refresh, 3 * 60 * 1000);
nav(); start().then(look);
