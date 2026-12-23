'use strict';
const CATS = ['linguistics', 'music', 'society', 'math', 'literature'];
const T = {
  en: { all: 'All', linguistics: 'Linguistics', music: 'Music', society: 'Society', math: 'Math', literature: 'Literature', deeper: 'Read on', save: 'Clip', saved: 'Clipped', orig: 'Original', back: 'Back', word: 'Word of the day', facts: 'In brief', read: 'Read the original', end: 'That’s all for today', endPast: 'End of this issue', next: 'You’ve reached the back page. The next issue arrives tomorrow morning.', nextPast: 'You are reading a back issue.', top: 'Start again', older: 'Previous issue', home: 'Home', feed: 'Feed', every: 'All sections', issueOf: (d) => `Issue of ${d}`, count: (n) => `${n} stories`, today: 'Today’s paper', issues: 'Back issues', issuesNote: 'Every issue is kept here by date.', clips: 'Clippings', none: 'Nothing clipped yet. Press Clip on an article and it stays here, on this device.', remove: 'Remove', more: 'Show older issues', nothing: 'No article in this section that day.', fail: 'The paper could not be loaded. Check the connection and try again.', retry: 'Try again', cats: 'Sections', nav: 'Pages' },
  ko: { all: '전체', linguistics: '언어학', music: '음악', society: '사회', math: '수학', literature: '문학', deeper: '더 읽기', save: '스크랩', saved: '스크랩함', orig: '원문', back: '돌아가기', word: '오늘의 단어', facts: '간추린 소식', read: '원문 읽기', end: '오늘은 여기까지', endPast: '이 호는 여기까지', next: '마지막 면이에요. 다음 호는 내일 아침에 나옵니다.', nextPast: '지난 호를 읽고 있어요.', top: '처음부터', older: '이전 호', home: '홈', feed: '피드', every: '전체 보기', issueOf: (d) => `${d} 호`, count: (n) => `기사 ${n}편`, today: '오늘 신문', issues: '지난 호', issuesNote: '모든 호를 날짜별로 모아 두었어요.', clips: '스크랩', none: '아직 스크랩한 기사가 없어요. 기사에서 스크랩을 누르면 이 기기에 남습니다.', remove: '지우기', more: '더 오래된 호 보기', nothing: '이날은 이 분야 기사가 없어요.', fail: '신문을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.', retry: '다시 시도', cats: '분야', nav: '화면' }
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
const pic = (a, eager) => el('img', { src: `assets/pics/${String(a.pic).replace(/[^a-z]/g, '')}.webp?v=6`, alt: '', loading: eager ? 'eager' : 'lazy', decoding: 'async' });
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
  const key = String(name).replace(/[^a-z]/g, ''), s = SCENES[key] || { y: 50, parts: [[null]] }, src = `assets/pics/${key}.webp?v=6`;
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
  const text = h.dataset.text, mark = h.dataset.em, W = h.clientWidth, H = h.parentNode.parentNode.clientHeight * (innerWidth < 900 ? .4 : .5);
  if (!W) return;
  const ko = document.documentElement.lang === 'ko', lh = ko ? 1.2 : 1.07, top = innerWidth < 900 ? 112 : 150, m0 = mark ? text.indexOf(mark) : -1, m1 = m0 + mark.length;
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
  const mark = (draw) => { const on = isSaved(a); save.textContent = t(on ? 'saved' : 'save'); save.className = on ? 'saved' : ''; save.setAttribute('aria-pressed', on); if (on && draw) cutOut(c); else { stopCut(); outline(c); } };
  mark(false);
  const deep = el('div', { className: 'deep', inert: true });
  const move = (on) => { stopCut(); c.classList.toggle('open', on); deep.inert = !on; (on ? deep.querySelector('.back') : more).focus({ preventScroll: true }); };
  const more = el('button', { type: 'button', className: 'more-btn', onclick: () => move(true) }, t('deeper'), arrow());
  deep.append(el('div', { className: 'top' }, el('button', { type: 'button', className: 'back', onclick: () => move(false) }, arrow(true), t('back')), el('h3', {}, ...title(a))),
    el('div', { className: 'facts' }, ...a[lang].facts.map((f) => el('p', { textContent: f }))), wordCard(a), el('a', { className: 'go', href: web(a.url), target: '_blank', rel: 'noopener', textContent: t('read') }));
  c.move = move;
  c.append(el('div', { className: 'kick' }, el('b', { textContent: t(a.cat) }), now.date !== fresh ? el('span', { textContent: T[lang].issueOf(day(now.date)) }) : null, now.cat !== 'all' ? el('a', { href: link('feed'), textContent: t('every') }) : null, el('i', { textContent: `${n + 1}/${all.length}` })),
    el('div', { className: 'headline' }, el('h2', { 'data-text': a[lang].title, 'data-em': a[lang].em || '', textContent: a[lang].title })), el('div', { className: 'text' }, el('p', { className: 'say' }, ...rich(a[lang].body, a[lang].line)), el('p', { className: 'by', textContent: `${a.source}, ${day(a.date)}` }), wordCard(a)), frame,
    el('div', { className: 'acts' }, more, save, el('a', { href: web(a.url), target: '_blank', rel: 'noopener', textContent: t('orig') })), el('div', { className: 'shade-of-turn' }), deep);
  // a sideways swipe opens and closes the second page; two quick taps clip the story
  let x, y, last = 0;
  c.addEventListener('touchstart', (e) => { [x, y] = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : []; }, { passive: true });
  c.addEventListener('touchend', (e) => { if (x == null) return; const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.6 && x > 24) move(dx < 0); }, { passive: true });
  c.addEventListener('click', (e) => { if (e.target.closest('a,button,.deep')) return; if (e.timeStamp - last < 420) { last = 0; if (isSaved(a)) cutOut(c); else { toggle(a); mark(true); } } else last = e.timeStamp; });
  return c;
}
// Clipping: scissors cut around the article by hand, and the piece goes to the clippings.
// The line around an article: a rectangle cut by eye, a little crooked, always the same for the same article.
function edge(c) {
  let s = [...c.story.url].reduce((h, x) => (h * 31 + x.charCodeAt(0)) >>> 0, 7);
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1, big = innerWidth >= 900, m = big ? 18 : 7, skew = big ? 9 : 5;
  const x0 = m, x1 = c.clientWidth - m, y0 = big ? 44 : c.querySelector('.headline').offsetTop + 2, y1 = c.querySelector('.acts').offsetTop - 1;
  const k = [[x0, y1], [x1, y1], [x1, y0], [x0, y0]].map(([x, y]) => [x + rnd() * skew * .6, y + (y === y1 ? -Math.abs(rnd()) * skew : rnd() * skew)]), pts = [], round = 7;
  k.forEach((p, n) => { // along the foot, up, back along the head, down
    const q = k[(n + 1) % 4], z = k[(n + 2) % 4], L = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], M = Math.hypot(z[0] - q[0], z[1] - q[1]), v = [(z[0] - q[0]) / M, (z[1] - q[1]) / M];
    const w1 = 1.5 + Math.abs(rnd()) * 1.6, w2 = .7 + Math.abs(rnd()) * .8, f1 = 2 + Math.abs(rnd()) * 2, f2 = 7 + Math.abs(rnd()) * 5, ph = rnd() * 3;
    for (let d = round; d < L - round; d += 7) { const e = Math.min(1, (d - round) / 40, (L - round - d) / 40), o = (Math.sin(d / L * f1 * Math.PI + ph) * w1 + Math.sin(d / L * f2 * Math.PI + ph * 2) * w2) * e; pts.push([p[0] + u[0] * d - u[1] * o, p[1] + u[1] * d + u[0] * o]); }
    for (let t = 0; t <= 1; t += .2) { const a1 = [q[0] - u[0] * round, q[1] - u[1] * round], b1 = [q[0] + v[0] * round, q[1] + v[1] * round]; pts.push([0, 1].map((i) => (1 - t) ** 2 * a1[i] + 2 * t * (1 - t) * q[i] + t * t * b1[i])); }
  });
  pts.push(pts[0]);
  const at = [0]; for (let n = 1; n < pts.length; n++) at.push(at[n - 1] + Math.hypot(pts[n][0] - pts[n - 1][0], pts[n][1] - pts[n - 1][1]));
  return { pts, at, length: at[at.length - 1] };
}
const draw = (pts) => 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
const cutLine = (c, d) => { const s = svg(`0 0 ${c.clientWidth} ${c.clientHeight}`, '<path class="dark"/><path class="light"/>', 'cut'); s.lay = (x) => [...s.children].forEach((p) => p.setAttribute('d', x)); s.lay(d); return s; };
// a clipped article keeps the line where it was cut
function outline(c) { c.querySelector(':scope>.cut')?.remove(); if (c.isConnected && c.story && isSaved(c.story)) c.append(cutLine(c, draw(edge(c).pts))); }
let cutting = null;
function stopCut() { if (!cutting) return; cancelAnimationFrame(cutting.id); clearTimeout(cutting.id); cutting.box.remove(); const c = cutting.c; cutting = null; outline(c); }
function cutOut(c) {
  stopCut(); if (calm()) return outline(c);
  c.querySelector(':scope>.cut')?.remove();
  const { pts, at, length } = edge(c), frame = $('reel').getBoundingClientRect(), shape = `polygon(${pts.map((p) => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(',')})`;
  const line = cutLine(c, 'M0 0'), tool = svg('-60 -40 120 80', '<g class="low"><path class="steel" d="M-9-3 58-1.500Q60 0 57 .8L-6 5Z"/><path class="arm" d="M-4 1C-15 2-20 9-27 12"/><ellipse class="arm" cx="-40" cy="17" rx="14" ry="9.500" transform="rotate(-18 -40 17)"/></g><g class="high"><path class="steel" d="M-9 3 58 1.500Q60 0 57-.8L-6-5Z"/><path class="arm" d="M-4-1C-15-2-20-9-27-12"/><ellipse class="arm" cx="-40" cy="-17" rx="14" ry="9.500" transform="rotate(18 -40 -17)"/></g><circle r="2.600" class="pin"/>', 'scissors');
  const box = el('div', { className: 'cutting', style: `left:${frame.left}px;top:${frame.top}px;width:${c.clientWidth}px;height:${c.clientHeight}px;--tone:${c.tone}`, 'aria-hidden': 'true' }, line, tool);
  document.body.append(box); cutting = { box, c, id: 0 };
  const place = (s) => { s = Math.max(0, Math.min(length, s)); let n = 1; while (n < at.length - 1 && at[n] < s) n++; const f = (s - at[n - 1]) / (at[n] - at[n - 1] || 1), p = pts[n - 1], q = pts[n]; return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, n]; };
  const snips = Math.max(12, Math.round(length / (innerWidth < 900 ? 84 : 140))), step = length / snips, beat = innerWidth < 900 ? 165 : 160, soft = (x) => x * x * (3 - 2 * x), [low, high] = tool.children, size = step / 50;
  let began = 0, turn = null;
  const tick = (now) => {
    began ||= now; const u = (now - began) / beat - 1.2, k = Math.floor(u), f = u - k;
    if (u >= snips) return away();
    // each snip: the blades open while the hand moves on, then close, and only then is the paper cut
    const hand = u < 0 ? 0 : (k + soft(Math.min(1, f / .45))) * step - step * .92 * (k > 0 || f > .45 ? 1 : f / .45), shut = soft(Math.max(0, (f - .4) / .6)), done = u < 0 ? 0 : (k + shut) * step;
    const [x, y] = place(hand), [ax, ay] = place(hand + step * .7), way = Math.atan2(ay - y, ax - x) * 180 / Math.PI;
    turn = turn === null ? way : turn + (((way - turn + 540) % 360) - 180) * .3;
    const open = 3 + 17 * (1 - shut) * (u < 0 ? 1 : Math.min(1, .25 + f / .4)), come = u < 0 ? -u * 70 : 0;
    tool.setAttribute('style', `transform:translate(${(x - come).toFixed(1)}px,${(y + come * .5).toFixed(1)}px) rotate(${(turn + Math.sin(u * 1.7) * 1.5).toFixed(1)}deg) scale(${size.toFixed(2)});opacity:${u < 0 ? 1 + u / 1.2 : 1}`);
    low.setAttribute('transform', `rotate(${open.toFixed(1)})`); high.setAttribute('transform', `rotate(${-open.toFixed(1)})`);
    const end = place(done); line.lay(draw([...pts.slice(0, end[2]), end]));
    cutting.id = requestAnimationFrame(tick);
  };
  // the piece comes loose, tilts and drops into the clippings
  const away = () => {
    const copy = c.cloneNode(true); copy.querySelectorAll('.deep,.cut').forEach((x) => x.remove()); copy.className = 'card on'; copy.inert = true; copy.style.clipPath = shape;
    const piece = el('div', { className: 'piece' }, copy), hole = el('div', { className: 'hole', style: `clip-path:${shape}` });
    line.lay(draw(pts)); box.prepend(hole); box.append(piece);
    tool.animate([{ opacity: 1 }, { opacity: 0, translate: '-40px 50px' }], { duration: 420, easing: 'ease-in', fill: 'forwards' });
    const goal = [...$('nav').querySelectorAll('a')].find((x) => x.getAttribute('href') === '#clips'), g = goal.getBoundingClientRect(), dx = g.left + g.width / 2 - frame.left - c.clientWidth / 2, dy = g.top + g.height / 2 - frame.top - c.clientHeight / 2;
    piece.animate([
      { transform: 'none', easing: 'cubic-bezier(.3,0,.3,1)' },
      { transform: 'translate(-5px,-12px) rotate(-2.4deg) scale(.985)', offset: .3, easing: 'ease-in-out' },
      { transform: 'translate(3px,-16px) rotate(1.3deg) scale(.96)', offset: .52, easing: 'cubic-bezier(.6,0,.75,.5)' },
      { transform: `translate(${dx}px,${dy}px) rotate(13deg) scale(.04)`, opacity: 1, offset: .99 }, { transform: `translate(${dx}px,${dy}px) scale(.03)`, opacity: 0 }], { duration: 1750, fill: 'forwards' })
      .onfinish = () => {
        if (cutting?.box !== box) return;
        goal.firstElementChild.animate([{ transform: 'none' }, { transform: 'translateY(4px) scale(1.25,.8)' }, { transform: 'translateY(-5px)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
        piece.remove(); outline(c);
        box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 650, fill: 'forwards' }).onfinish = () => { if (cutting?.box === box) { box.remove(); cutting = null; } };
      };
  };
  cutting.id = requestAnimationFrame(tick);
}
function endCard() {
  const past = now.date !== fresh, older = dates[dates.indexOf(now.date) + 1];
  return el('section', { className: 'end' }, moving('press', false),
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
  setTimeout(() => { if (hinted || now.view !== 'feed' || $('reel').scrollTop > 5) return; $('reel').animate([{ transform: 'none' }, { transform: 'translateY(-34px)' }, { transform: 'none' }, { transform: 'translateY(-16px)' }, { transform: 'none' }], { duration: 1300, easing: 'ease-in-out' }); }, 3200);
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
  stopCut(); now = next; document.documentElement.lang = lang; nav(); watch.disconnect();
  $('reel').hidden = !inFeed; p.hidden = inFeed;
  if (inFeed) { feed(d, again); $('reel').focus({ preventScroll: true }); return; }
  if (again) reelKey = ''; // the language or the clippings changed: the feed is drawn afresh next time
  p.replaceChildren(now.view === 'home' ? front(d) : now.view === 'issues' ? backIssues() : clippings());
  paint(PAPER); $('nav').style.setProperty('--done', 0); lift(p);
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
$('reel').addEventListener('scroll', () => { if (now.view === 'feed' && !$('reel').hidden) places[reelKey] = at(); if (cutting && Math.abs($('reel').scrollTop - cutting.c.offsetTop + $('reel').offsetTop) > 12 && Math.abs($('reel').scrollTop / $('reel').clientHeight - [...$('reel').children].indexOf(cutting.c)) > .02) stopCut(); if (!hinted && $('reel').scrollTop > 60) store.set('swiped', hinted = true); frameId ||= requestAnimationFrame(sweep); }, { passive: true });
$('page').addEventListener('scroll', () => { if (!$('page').hidden) heights[location.hash] = $('page').scrollTop; }, { passive: true });
document.fonts?.addEventListener?.('loadingdone', posters);
addEventListener('resize', () => { stopCut(); if (now.view === 'feed') posters(); if (now.view === 'feed') $('reel').scrollTop = (places[reelKey] || 0) * $('reel').clientHeight; });
// a new issue appears by itself when you come back to the page
document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
setInterval(() => { if (!document.hidden) start(); }, 15 * 60 * 1000);
nav(); start();
