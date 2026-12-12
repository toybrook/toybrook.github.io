// inbox 41 B 우편함·선물 코드. The list is mail.json beside the game (same origin, docs/mail.md, tools/mail.mjs), read when the
// game opens and every hour while online; any failure is silent (an empty mailbox). The rules (who may have a mail, the
// gifts, overflow eggs as hearts) are in rules.js; this file shows the mailbox (the top bar's ✉, a red dot while one waits),
// the 선물 코드 넣기 card (설정) and what came.
// Beta: the list and the received ids live on the phone, so a player who edits them can take a gift again (release: a server).
import { $t, LANG, esc } from '../i18n/i18n.js';
import * as G from '../game/game.js';
import { mailOpen, legendRoom, PROP, HAB, kindName, kst } from '../game/rules.js';
import { GIFT, BALANCE, asHearts } from '../game/data.js';
import { gardenName, PICS, LINES } from '../game/visit.js';
import { dayOf } from '../game/clock.js';
import { sfx } from './sound.js';
import * as H from './hud.js'; // 389 ②: topWindow, and 382's crowded·chip where this build has them

const $ = id => document.getElementById(id), box = $('mail'), btn = $('mailBtn');
let nav = null, cur = () => null; export function initMail(n, c) { nav = n; cur = c; } // 405 (397 손질): main.js nav and the habitat on screen, for 보러 가기
let list = null; // { mail: [...], codes: [...] } once read
const load = () => navigator.onLine ? fetch('mail.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null)
  .then(d => { if (d && typeof d === 'object') { list = tr(d); dot(); } }, () => {}).catch(() => {}) : Promise.resolve();
// 119: a mail or code may carry title_en / body_ja ... (docs/mail.md); one missing keeps the Korean
const tr = d => { if (LANG !== 'ko') for (const m of [...(Array.isArray(d.mail) ? d.mail : []), ...(Array.isArray(d.codes) ? d.codes : [])]) for (const k of ['title', 'body']) if (typeof m?.[k + '_' + LANG] === 'string') m[k] = m[k + '_' + LANG]; return d; };
const all = () => [...(Array.isArray(list?.mail) ? list.mail : []), ...G.evMail()]; // 15-1: an event's mail while it runs
const waiting = () => all().filter(m => mailOpen(G.S, m, G.now()));
const cards = () => G.S.visit.cards.filter(c => !c.got); // 16-1: postcards from where a friend went
const dot = () => { const on = waiting().length > 0 || cards().length > 0 || (G.S.giftEggs > 0 && legendRoom(G.S)); btn.classList.toggle('new', on); if (box.hidden) btn.hidden = !on; }; // 74: shown only with mail
// <ui2611>
export const mailCount = () => waiting().length + cards().length + (G.S.giftEggs > 0 && legendRoom(G.S) ? 1 : 0); // 316 ⑨ ?ui2611 우편 숫자 배지: what lights the dot, counted (src/ui/ui2611.js)
// </ui2611>
// 255 D ①: the last minute of a KST end ('YYYY-MM-DD': through that day; with HH:MM: till then) as the player's own date
const day = s => { const t = kst(s); if (Number.isNaN(t)) return ''; const d = new Date(t + (/:/.test(String(s)) ? 0 : 864e5) - 1); return $t('{0}월 {1}일까지', d.getMonth() + 1, d.getDate()); };
const gifts = r0 => { const r = asHearts(r0); return [r?.hearts > 0 && `♥${Math.floor(r.hearts)}`,
  r?.eggs > 0 && $t('둥지 알 {0}개', Math.floor(r.eggs)), PROP[r?.prop] && $t('소품 「{0}」', PROP[r.prop].name), r?.legendEggs > 0 && $t('전설 알 {0}개', Math.floor(r.legendEggs))].filter(Boolean).join(' · '); }; // 203 D4·227 A: candy as hearts

function draw() {
  const L = waiting(), k = G.S.giftEggs, room = legendRoom(G.S), C = cards(), V = G.S.visit, n = V.cardDay === dayOf(G.now()) ? V.cardN : 0; // 44: legend eggs that found the nest full wait here
  const pc = C.map((c, i) => $t('<li><i aria-hidden="true">💌</i><span>{0}에서 온 엽서<small>{1} {2} · {3}</small><small class="gift">{4}</small></span><button data-pc="{5}">받기</button></li>', esc(gardenName(c.g)), PICS[c.pic], esc(LINES[c.line]), esc(kindName(c)), n + i < BALANCE.visit.cardDaily ? `♥${BALANCE.visit.card}` : $t('오늘 엽서 하트는 다 받았어요'), c.lid)).join('');
  const wait = k > 0 ? $t('<li><i aria-hidden="true">🥚</i><span>전설 알 {0}개<small>둥지에 자리가 생기면 받기</small><small class="gift">{1}</small></span><button data-legend{2}>받기</button></li>', k, room ? $t('지금 둥지에 자리가 있어요') : $t('둥지가 가득 찼어요. 알을 하나 부화하면 받을 수 있어요'), room ? '' : ' disabled') : '';
  box.innerHTML = $t('<div><h2>우편함</h2>{0}\n<div class="nbtns">{1}<button class="go" data-close>닫기</button></div></div>', L.length || wait || pc ? `<ul>${wait}${pc}${L.map(m => $t('<li><i aria-hidden="true">✉️</i><span>{0}<small>{1}</small><small class="gift">{2}{3}</small></span><button data-get="{4}">받기</button></li>', esc(m.title), esc(m.body), esc(gifts(m.rewards)), m.end ? ` · ${day(m.end)}` : '', esc(m.id))).join('')}</ul>`
    : $t('<p class="note">새 우편이 없어요</p>'), L.length + C.length > 1 ? $t('<button class="sb" data-all>모두 받기</button>') : '');
}
// what came (a mail, all of them, or a code); eggs that found every nest full are told as hearts
function show(got) {
  const row = got.reduce((n, g) => n + (g.row || 0), 0), extra = got.reduce((n, g) => n + g.extra, 0), wait = got.reduce((n, g) => n + (g.wait || 0), 0);
  box.innerHTML = $t('<div><h2>받았어요</h2><ul>{0}</ul>{1}{2}{3}\n<div class="nbtns"><button class="go" data-close>좋아요</button></div></div>', got.map(g => `<li><i aria-hidden="true">🎁</i><span>${esc(g.title)}<small class="gift">${esc([gifts({ ...g, legendEggs: (g.legend || 0) + (g.wait || 0) }), g.row && $t('선물 알 {0}개', g.row)].filter(Boolean).join(' · ') || (g.extra ? $t('알 대신 ♥{0}', g.extra * GIFT.eggHearts) : ''))}</small></span></li>`).join(''), wait ? $t('<p class="note">둥지가 가득 차서 전설 알 {0}개는 우편함에 맡겨 뒀어요. 둥지에 자리가 생기면 우편함(✉)에서 받으세요</p>', wait) : '', row ? $t('<p class="note">둥지가 가득 차서 알 {0}개는 둥지 위 「선물 알」 줄에서 기다려요</p>', row) : '', extra ? $t('<p class="note">둥지가 가득 차서 알 {0}개는 ♥{1}{으로/로} 바꿨어요 (알 1개 = ♥{2})</p>', extra, extra * GIFT.eggHearts, GIFT.eggHearts) : '');
  box.hidden = false; sfx('grown'); dot();
}
// 389 ② the server's keepsake came (game.js takeKeep): one card once the screen is clear; after two big cards in a row (382 hud.js
// crowded) a button in the line under the top bar instead. The name is ours (PROP), set with textContent all the same
export function keepCard(id) {
  const pic = Promise.all([import('./thumbs.js'), import('../habitat/meadow/props.js')]).then(([t, p]) => t.propThumb(id, p.decorModel)) // 395: the prop's own thumb (as series.js, cached)
    .then(u => { const img = new Image(); img.className = 'kimg'; img.alt = ''; img.src = u; return img.decode().then(() => img); }); pic.catch(() => {}); // 397: drawn first, then the card (no empty box)
  const open = () => { let t; Promise.race([pic, new Promise(r => { t = setTimeout(r, 3000); })]).catch(() => {}).then(img => { clearTimeout(t); if (!box.hidden || H.topWindow()) return void setTimeout(open, 1000); // 397: not here in 3 s, the card without it; a window came up meanwhile: after it
    box.innerHTML = $t('<div><h2>베타 참여 기념품이 도착했어요</h2><p class="note"></p>\n<div class="nbtns"><button class="sb" data-close>닫기</button><button class="go" data-see>보러 가기</button></div></div>');
    box.querySelector('.note').textContent = $t('{0} · 꾸미기 › 선물에 넣어 뒀어요', PROP[id]?.name ?? id);
    const d = box.firstElementChild; d.className = 'kcard'; d.dataset.prop = id; if (img) d.prepend(img); // 395: the trophy's picture on the hatch card's paper (style.css #mail>.kcard)
    box.hidden = false; sfx('grown'); }); };
  const go = () => H.topWindow() ? setTimeout(go, 1000) : H.crowded?.() && H.chip ? H.chip('keep389', $t('베타 기념품이 왔어요 ›'), open) : open(); go(); // waits as long as a window is up
}
const ERR = { none: $t('맞는 선물 코드가 없어요'), used: $t('이 기기에서 이미 쓴 코드예요'), end: $t('기간이 끝난 코드예요') };
export function openCode() {
  box.innerHTML = $t('<div><h2>선물 코드 넣기</h2><input id="codeIn" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="선물 코드" placeholder="코드를 적어 주세요">\n<p class="note" id="codeErr" role="status"></p><div class="nbtns"><button class="sb" data-close>닫기</button><button class="go" data-code>넣기</button></div></div>');
  box.hidden = false; $('codeIn').focus(); load();
}
async function useCode() {
  const err = $('codeErr'), v = $('codeIn').value; if (!v.trim()) return;
  if (!list) await load();
  if (!list) { err.textContent = $t('코드 목록을 불러오지 못했어요. 인터넷에 연결한 뒤 다시 해 주세요'); return; }
  const out = G.useCode(list.codes, v);
  if (out.got) show(out.got); else err.textContent = ERR[out.err];
}
btn.onclick = () => { draw(); box.hidden = false; };
let evm = 0; G.on(() => { const n = G.evMail().length; if (n !== evm) { evm = n; dot(); } }); // 15-1: the dot when an event starts or ends
box.onclick = e => {
  const d = e.target.closest('button')?.dataset; if (!d) return;
  if (d.close != null) { box.hidden = true; dot(); return; }
  if (d.see != null) { const id = box.querySelector('.kcard')?.dataset.prop, h = G.S.props.find(p => p.prop === id)?.hab; box.hidden = true; dot(); // 405 (397 손질): in another habitat (or the map): taken there first (main.js nav.go), then its 꾸미기 › 선물
    return void (h && HAB[h] && nav && cur() !== h ? Promise.resolve(nav.go(h)).catch(() => false) : Promise.resolve()).then(r => r === false ? null : import('./decor.js')).then(m => { if (!m) return; // the trip failed: main.js said why (no second toast)
    if (h && HAB[h] && nav && cur() !== h) return void H.toast([PROP[id]?.name ?? id, $t('{0} 꾸미기 › 선물에', HAB[h].name)].join(' · '), 3200); // 405 review: left for elsewhere while loading: not its 꾸미기 here
    const w = m.tabOf({ id }); m.decorTab(w); const D = $('decor'), b = D.hidden ? null : D.querySelector('.dtabs .on'), L = D.querySelector('.dlist');
    if (b?.dataset.tab !== w) { m.closeDecor(); return void H.toast([PROP[id]?.name ?? id, HAB[h] && $t('{0} 꾸미기 › 선물에', HAB[h].name)].filter(Boolean).join(' · '), 3200); } // still not there (the trip failed, 꾸미기 shut): where it is, as attend.js
    D.classList.add('tall'); b.scrollIntoView({ block: 'nearest', inline: 'center' }); const c = D.querySelector(`.dprop[data-p="${CSS.escape(id)}"]`); // 397 keepCard 보러 가기: the tab in the row; 405: the sheet up (.tall, as dragged up: decor.js 86-3다) and its own cell whole in the list (the low ui2611 sheet cut it)
    if (L && c) { const lr = L.getBoundingClientRect(), cr = c.getBoundingClientRect(), top = b.parentNode.offsetHeight; L.scrollTop += cr.bottom > lr.bottom ? cr.bottom - lr.bottom + 8 : cr.top < lr.top + top ? cr.top - lr.top - top - 8 : 0; } }).catch(() => {}); } // 416 review LOW: decor.js not fetched (offline) or a throw: no unhandled rejection
  if (d.code != null) return void useCode();
  if (d.legend != null) { const out = G.claimLegend(); if (out) show(out.got); else draw(); return; }
  if (d.pc) { const out = G.claimCard(d.pc); if (out) show([out]); else draw(); return; }
  const pcs = d.all != null ? cards().map(c => G.claimCard(c.lid)).filter(Boolean) : [];
  const out = (d.all == null || waiting().length) && G.claimMail(all(), d.all != null ? undefined : [d.get]), got = [...pcs, ...out?.got || []];
  if (got.length) show(got); else draw();
};
box.onkeydown = e => { if (e.key === 'Enter' && e.target.id === 'codeIn') useCode(); };
load(); setInterval(load, 3600000); addEventListener('online', () => load());
G.on(dot);
