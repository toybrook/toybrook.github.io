// 238 E2 겨울 별빛 축제 (?fest only; tools/build-web.mjs leaves this file out and turns FEST off). The rules are rules.js (data.js
// LANTERN: evTick, evEarn, evSky, useTicket, held); this file shows them as the C4 mockup (habitat/yard/fest230.js): its own pill
// beside the event one, its window in #event (하는 일 · 상점 · 보상 길 · 앨범; text by textContent only, 135 rule 1), the week before
// and after, its start and end cards (waiting for a quiet screen as event.js), the unlit lanterns (the piles), the 석등 built in 3 taps,
// the 풍등 in the night sky, the 야광 교환권 picker, and the clock check against the server (Date of events.json, setSkew).
import * as THREE from 'three';
import { $t, LANG } from '../i18n/i18n.js';
import * as G from '../game/game.js';
import { shifted } from '../game/clock.js';
import { PROP, HAB, SP } from '../game/rules.js';
import { LANTERN as E } from '../game/data.js';
import { bake, part, halo, haloT, decorModel } from '../habitat/meadow/props.js';
import { B230 } from '../habitat/yard/props230.js';
import { lathe, toyMat, nightGlow } from '../habitat/toyKit.js';
import { topWindow, overlayOpen, resting, toast, icons } from './hud.js'; // 254 B icons: the emoji drawn
import { sfx } from './sound.js';

const $ = id => document.getElementById(id), box = $('event'), DAY = 864e5, SOON = 7 * DAY;
const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
const btn = el('button', { className: 'back evpill', type: 'button', hidden: true }); $('evBtn').after(btn);
let at = () => null, hab = () => null, tab = 'do', quiet = 0, stepWas = null, pillWas = '';

// the 3D bits handed to the habitat (habitat.js kit): free() their own geometries (the materials are props.js's shared ones)
const free = o => o.traverse(m => { if (m.isMesh && !m.userData.keep) m.geometry.dispose(); m.userData.mats?.forEach(x => x.dispose()); }); // keep: 415 the 풍등's shared parts; mats: 418 burst's own
const TK = () => PROP[E.build.prop]?.k || 1; // 501 ②: the 석등's own growth (data.js PROPS k 1.8)
const KIT = { free, puff: '#ffd08a', act: 'rest', get r() { return PROP[E.build.prop].r * TK(); }, // r: the site's spot as the built prop stands (habitat.js snowman)
  pile() { const g = new THREE.Group(); // a 꺼진 등: a low post with a paper lantern hanging dark (no glow till it is lit: a tap)
    part(g, new THREE.CylinderGeometry(0.05, 0.06, 0.9, 8), '#6b4a33', 0, 0.45, 0); part(g, new THREE.BoxGeometry(0.42, 0.05, 0.05), '#6b4a33', 0.16, 0.88, 0);
    part(g, lathe([[0, -0.32], [0.1, -0.32], [0.17, -0.26], [0.2, -0.16], [0.17, -0.06], [0.1, 0], [0, 0]], 14), '#b9a58c', 0.3, 0.84, 0);
    g.scale.setScalar(1.6); return bake(g); },
  stage: n => { const o = bake(B230.p039(n)); o.scale.multiplyScalar(TK()); return o; }, // 501 ②: each stage x the prop's k (no jump at the 3rd tap); 1 the foot to the 상대석, 2 + the 화사석 and its light, 3 + the roof and 보주 (then the prop, saved)
  lamp() { // 415 ①③: a paper 풍등, one smooth round body wide at the top and open below (243 A's square box with bamboo rods read
    // as a crate), its paper lit warm from the mouth up — a little by day (paper colour), bright by night — and a soft halo at the mouth,
    // faint by day too. Height 1, its middle at 0 (habitat.js skyLamps scales it). The parts are shared by every 풍등 (lampParts)
    const P = lampParts(), g = new THREE.Group(), m = new THREE.Mesh(P.geo, P.body), h = new THREE.Sprite(P.halo), b = new THREE.Mesh(P.burn, P.flame);
    m.position.y = -0.5; m.userData.keep = b.userData.keep = 1; b.position.y = -0.4; // b: the warm light inside the mouth (seen from below, as one looks up at it)
    h.position.y = -0.36; h.scale.setScalar(1.7); h.renderOrder = 3; g.add(m, b, h); return g; },
  burst() { // 418 ①: the first 2 s of one let go — a warm glow round it and a few sparks going up from the mouth (its own two materials:
    // free() disposes them; the sprites' map is props.js's shared haloT). tick(τ s since the tap) → false once over (habitat.js takes it off)
    const g = new THREE.Group(), sp = color => new THREE.SpriteMaterial({ map: haloT(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
      hm = sp('#ffb05a'), km = sp('#ffe2a0'), h = new THREE.Sprite(hm), ks = [];
    h.position.y = -0.2; h.renderOrder = 3; g.add(h); g.userData.mats = [hm, km];
    for (let i = 0; i < 6; i++) { const k = new THREE.Sprite(km), a = i * 2.4; k.renderOrder = 4; k.userData.v = [Math.cos(a) * 0.6, 0.6 + (i * 0.618) % 1 * 0.6, Math.sin(a) * 0.6]; ks.push(k); g.add(k); }
    g.userData.tick = t => { const on = Math.min(1, t / 0.15) * Math.max(0, Math.min(1, 2 - t)); // full from 0.15 s, fading out from 1 s to 2 s
      hm.opacity = 0.95 * on; h.scale.setScalar(2.8 + 0.25 * Math.sin(t * 9)); km.opacity = Math.max(0, 1 - t / 1.8);
      ks.forEach((k, i) => { const [x, y, z] = k.userData.v; k.position.set(x * t, -0.4 + y * t, z * t); k.scale.setScalar(0.24 * (1 - t / 2.2) * (0.8 + 0.3 * Math.sin(t * 17 + i * 2))); });
      return t < 2.2; };
    return g; },
  glow() { const P = lampParts(), m = new THREE.Mesh(P.disc, P.pool); m.userData.keep = 1; m.renderOrder = 2; return m; }, // 415 ②: the one faint round light on the ground under them
  lights(at) { // 249 C ①: the festival's lanterns, lit, along the path (at: [x, y, z, ry] each): a post, an arm, a paper lantern glowing by
    // night only (props.js lit, emissive x the night) and a faint halo sprite, as the 석등 (239 A) — no real lights. One bake: 2 meshes + the halos
    const g = new THREE.Group(), post = new THREE.CylinderGeometry(0.05, 0.06, 0.9, 8), arm = new THREE.BoxGeometry(0.42, 0.05, 0.05),
      shade = lathe([[0, -0.32], [0.1, -0.32], [0.17, -0.26], [0.2, -0.16], [0.17, -0.06], [0.1, 0], [0, 0]], 14);
    for (const [x, y, z, ry] of at) { const o = new THREE.Group(); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(1.6); g.add(o);
      part(o, post, '#6b4a33', 0, 0.45, 0); part(o, arm, '#6b4a33', 0.16, 0.88, 0); part(o, shade, '#ffa24c', 0.3, 0.84, 0, { lit: 0.9 }).castShadow = false;
      halo(o, '#ff9a40', 1.1, 0.3, 0.68, 0); }
    bake(g); post.dispose(); arm.dispose(); shade.dispose(); return g; } }; // bake made its own merged copies

// 415: the 풍등's parts, one set for every 풍등 (a slow phone with 16 in the sky: 3 draws each, one program): the body (a lathe; its v runs
// from inside the mouth up to the top — map: the paper, a bamboo hoop at the mouth; emissiveMap: bright in the mouth, fading up the paper,
// x 0.35 by day and 1.75 by night), the halo and the ground's pool (additive, faint by day)
let LAMP = null; // ponytail: shared and kept for the page's life (two 4×64 textures), as props.js's shared materials; not disposed
const lampParts = () => LAMP ??= (() => {
  const strip = stops => { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 64, 0, 0); // stops: [v, colour], v 0 the mouth's inside (the canvas's foot)
    for (const [v, col] of stops) gr.addColorStop(v, col); x.fillStyle = gr; x.fillRect(0, 0, 4, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const night = (at, k) => ({ onBeforeCompile: sh => { sh.uniforms.uNight = nightGlow; sh.fragmentShader = 'uniform float uNight;\n' + sh.fragmentShader.replace(at, at === EMI ? `${at}\ntotalEmissiveRadiance *= ${k};` : `diffuseColor.a *= ${k};\n${at}`); },
    customProgramCacheKey: () => 'lamp415' + k }), EMI = '#include <emissivemap_fragment>', OPQ = '#include <opaque_fragment>';
  const body = Object.assign(toyMat('#ffffff', { roughness: 0.85, side: THREE.DoubleSide, emissive: '#ffa04a', // DoubleSide: the inside, not the grass, through the mouth
    map: strip([[0, '#ffd9a0'], [0.1, '#ffd9a0'], [0.1, '#b98a52'], [0.3, '#b98a52'], [0.3, '#f4e4c6'], [1, '#f4e4c6']]),
    emissiveMap: strip([[0, '#ffffff'], [0.1, '#ffffff'], [0.1, '#555555'], [0.3, '#555555'], [0.3, '#e0e0e0'], [1, '#202020']]) }), night(EMI, '0.35 + 1.4 * uNight'));
  const add = (M, col, k) => Object.assign(new M({ map: haloT(), color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), night(OPQ, k));
  return { geo: lathe([[0.2, 0.08], [0.22, 0], [0.255, 0], [0.27, 0.03], [0.31, 0.22], [0.35, 0.48], [0.365, 0.68], [0.345, 0.84], [0.28, 0.95], [0.15, 1], [0, 1.01]], 20),
    body, halo: add(THREE.SpriteMaterial, '#ffb36a', '0.1 + 0.75 * uNight'), pool: add(THREE.MeshBasicMaterial, '#ffb060', '0.05 + 0.37 * uNight'),
    disc: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), burn: new THREE.CircleGeometry(0.2, 16).rotateX(Math.PI / 2), flame: new THREE.MeshBasicMaterial({ color: '#ffd68a', side: THREE.DoubleSide }) }; })();
// 243 A Q4: dates and the lanterns' hours (KST in the rules) shown in the player's own time zone
const md = t => { const d = new Date(t); return $t('{0}월 {1}일', d.getMonth() + 1, d.getDate()); };
const hours = () => { const off = -new Date(G.now()).getTimezoneOffset() - 540; // minutes from KST to here
  return E.piles.map(h => ((h * 60 + off) % 1440 + 1440) % 1440).sort((a, b) => a - b)
    .map(m => m % 60 || LANG === 'en' ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}` : String(m / 60)).join(LANG === 'en' ? ', ' : LANG === 'ja' ? '・' : '·'); };
const left = R => { const ms = R.end - G.now(); return ms >= DAY ? $t('{0}일 남음', Math.floor(ms / DAY)) : $t('{0}시간 남음', Math.max(1, Math.ceil(ms / 3600e3))); };
const rew = s => s.ticket ? $t('야광 교환권 1장') : s.hearts ? `♥${s.hearts}` : $t('소품 「{0}」', PROP[s.prop].name) + (s.back ? $t(' (있으면 ♥{0})', s.back) : '');
const hint = n => n.prop ? $t('「{0}」 놓고 찍기', PROP[n.prop].name) : n.fly ? $t('풍등을 띄운 뒤 밤에 찍기') : n.date ? $t('1월 1일 낮에 찍기') : n.hab ? $t('{0}에서 밤에 찍기', HAB[n.hab].name) : n.sky === 'snow' ? $t('눈 오는 날 찍기') : $t('찍기');
const until = t => { const a = new Date(G.now()), b = new Date(t); a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0); const n = Math.round((b - a) / DAY); return n > 0 ? $t('{0}일 뒤 시작', n) : $t('오늘 시작'); }; // 470 ②: days by the calendar here
const AGAIN = $t('놓쳐도 괜찮아요. 내년 이맘때 다시 와요.'); // 8-5 복각; the design's 「주말 장터」 half waits (no market yet): 238e2.md Q
function phase() { // { w (evWhen), R (the save's run), p: before | live | after } or null
  const w = G.S && (G.evWhen(E.id) ?? (([key, R]) => key && { key, start: R.start, end: R.end })(Object.entries(G.S.events).find(([, R]) => R.id === E.id && R.over && !R.told) ?? [])), now = G.now(); if (!w) return null; // a run ended unseen (away a week+): its end card still
  const R = G.S.events[w.key], p = now < w.start ? 'before' : now < w.end && !R?.over ? 'live' : 'after';
  return p === 'before' && w.start - now > SOON ? null : { w, R, p };
}
const thumb = (img, id) => { const H = hab(); if (H?.decor) import('./thumbs.js').then(({ propThumb }) => propThumb(id, H.decor.model)).then(u => { img.src = u; }, () => {}); };
const row = (icon, title, sub, b, id) => { const li = el('li'), img = id ? el('img', { alt: '' }) : el('i', { className: 'evi' }, ...icons(icon));
  img.setAttribute('aria-hidden', 'true'); if (id) thumb(img, id);
  li.append(img, el('span', { textContent: title }, ...sub ? [el('small', { textContent: sub })] : [])); if (b) li.append(b); return li; };
const button = (text, data, off = false) => { const b = el('button', { type: 'button', textContent: text, disabled: off }); for (const [k, v] of Object.entries(data)) b.dataset[k] = v; return b; };

function sheet(P, body, extra = []) {
  const close = button($t('닫기'), { close: '' }); close.className = 'go';
  const head = [el('h2', {}, ...icons(`${E.icon} ${E.name}`)), el('p', { className: 'note', textContent: `${md(P.w.start)} ~ ${md(P.w.end - 1)}` + (P.p === 'live' && P.R ? ' · ' + left(P.R) : P.p === 'before' ? ' · ' + until(P.w.start) : '') })];
  if (G.evHeld()) head.push(el('p', { className: 'note got', textContent: $t('기기의 날짜와 시간을 확인해 주세요 · 맞는 시간이 되면 이어서 모여요') }));
  box.replaceChildren(el('div', { className: P.p === 'before' ? 'evpre' : '' }, ...head, ...body, ...extra, ...P.p === 'before' ? [] : [el('p', { className: 'note', textContent: AGAIN })], el('div', { className: 'nbtns' }, close))); // 470 ①④: the week before, a card as tall as its lines (common.css .evpre), no 「놓쳐도」 yet
  box.dataset.step = 'win'; box.dataset.fest = '1'; box.hidden = false;
}
function draw() {
  const P = phase(); if (!P) { box.hidden = true; return; }
  // 470 ②③: the dates once (the head's line, 「n일 뒤 시작」 on it) and the first three things of the 보상 길 that are not ♥ (its own data, so the next festival's own)
  if (P.p === 'before') { const pv = (E.track ?? []).filter(s => s.ticket || PROP[s.prop]).slice(0, 3); return sheet(P, [el('p', { className: 'note', textContent: E.news }), ...pv.length ? [el('h3', { textContent: $t('보상 길에서 받는 것') }),
    el('ul', { className: 'evsoon' }, ...pv.map(s => row(s.ticket ? '✨' : '', rew(s), $t('{0} {1}개 모으면', E.coin.name, s.at), null, s.prop)))] : []]); } // a festival with no such thing: no empty head
  const R = P.R;
  if (P.p === 'after' || !R) return sheet(P, R ? [el('p', { className: 'note', textContent: $t('축제가 끝났어요 · 모은 {0} {1}개 · 보상 길 {2}/{3}칸', E.coin.name, R.got, R.step, E.track.length) }),
    ...R.tkPaid ? [el('p', { className: 'note got', textContent: $t('쓰지 않은 교환권 → ♥{0}', R.tkPaid) })] : []] : [el('p', { className: 'note', textContent: P.p === 'live' ? $t('곧 이어서 열려요') : $t('축제가 끝났어요') })]);
  const tabs = el('div', { className: 'evtabs' }); tabs.setAttribute('role', 'tablist');
  for (const [k, n] of [['do', $t('하는 일')], ['shop', $t('상점')], ['track', $t('보상 길')], ['album', $t('앨범')]]) { const b = button(n, { ftab: k }); Object.assign(b.style, { whiteSpace: 'normal', lineHeight: '1.1', padding: '0 3px' }); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', tab === k); if (tab === k) b.className = 'on'; tabs.append(b); }
  const got = el('p', { className: 'note evc' }, ...icons(`${E.coin.icon} ` + $t('모은 {0}', E.coin.name) + ' '), el('b', { textContent: String(R.got) }), LANG === 'en' ? '' : $t('개'));
  const off = G.evHeld(), H = hab(), h = at();
  let body;
  if (tab === 'do') body = el('ul', {},
    row(E.coin.icon, $t('불씨 모으기'), $t('매일 처음 오면 불씨 {0}개 · 동물을 쓰다듬어 ♥ {1}개 모을 때마다 불씨 1개', E.earn.day, E.earn.pet)),
    row('🏮', $t('꺼진 등 켜기'), $t('{0}시에 등 하나가 꺼져요 · 눌러 켜면 불씨 {1}개', hours(), E.earn.pile)),
    row('', $t('석등 쌓기'), $t('서식지에서 세 번 눌러 받침 · 화사석 · 지붕돌을 올려요 · 그대로 남아요'), button(`♥ ${E.build.price}`, { fbuild: '' }, off || !h || !H?.snowman || G.S.hearts < E.build.price), 'p039'),
    row('🎐', $t('풍등 띄우기'), $t('「{0}」을 받으면 하루 한 번 · {1}/{2}개', PROP[E.sky.prop].name, R.sky || 0, E.sky.max), button($t('띄우기'), { fsky: '' }, !h || !G.skyReady())),
    ...R.tk ? [row('✨', $t('야광 교환권 {0}장', R.tk), $t('비어 있는 야광 칸 하나를 골라요 (뽑기 없음)'), button($t('고르기'), { fticket: '' }, off || !h))] : []);
  else if (tab === 'shop') body = el('div', { className: 'evscroll' }, el('ul', {}, ...E.shop.map(i => row('', PROP[i.prop].name + (R.buy[i.prop] ? ' ' + $t('· {0}개 샀어요', R.buy[i.prop]) : ''),
    i.prop.startsWith('ev_') ? $t('이번 축제 한정') : '', button(`♥ ${i.price}`, { fbuy: i.prop }, G.S.hearts < i.price), i.prop))));
  else if (tab === 'track') { body = el('ol'); E.track.forEach((s, i) => { const li = el('li', { className: i < R.step ? 'done' : i === R.step ? 'next' : '' });
    li.append(el('b', {}, ...icons(`${E.coin.icon} ${s.at}`)), el('span', { textContent: rew(s) })); if (i < R.step) li.append(el('em', { textContent: '✓' })); body.append(li); }); }
  else { body = el('ol'); for (const s of E.album.slots) { const ok = !!R.shots[s.id], li = el('li', { className: ok ? 'done' : '' });
    li.append(el('i', {}, ...icons(ok ? '📷' : '❔')), el('span', { textContent: s.name }, el('small', { textContent: hint(s.need) }))); if (ok) li.append(el('em', { textContent: '✓' })); body.append(li); } }
  const foot = tab === 'shop' ? $t('산 소품은 꾸미기 › 선물에 들어가요') : tab === 'album' ? $t('사진 모드로 찍으면 한 칸씩 채워져요 · 다 채우면 「{0}」', PROP[E.album.prop].name) + (R.cover ? $t(' 받았어요') : '') : '';
  sheet(P, [got, tabs, body], foot ? [el('p', { className: 'note', textContent: foot })] : []);
}
function picker() { // 야광 교환권: one empty 야광 cell, picked (no draw); none empty: ♥ instead
  const P = phase(); if (!P?.R) return; const pool = G.ticketPool(), back = button($t('돌아가기'), { ftab: 'do' }); back.className = 'sb';
  const list = pool.length ? el('div', { className: 'evscroll' }, el('ul', {}, ...pool.map(sp => { const li = row('', SP[sp].name, $t('야광 칸 비어 있음'), button($t('고르기'), { fpick: sp })), pic = el('img', { alt: '' });
    // 243 A ②: the night cell, the 야광 shining (by day it was a pale lime shape on cream); 249 C ②: 3/4, glow down, 1.3x (52px)
    li.replaceChild(pic, li.firstChild); Object.assign(pic.style, { borderRadius: '10px', width: '52px', height: '52px' }); import('./thumbs.js').then(({ glowThumb }) => glowThumb(sp, 'lime')).then(u => { pic.src = u; }, () => {}); return li; })))
    : el('div', {}, el('p', { className: 'note', textContent: $t('야광 칸을 모두 채웠어요. 교환권은 ♥{0}으로 바꿔 드려요.', E.ticketHearts) }), button(`♥ ${E.ticketHearts}`, { fpick: '' }));
  sheet(P, [el('h3', { textContent: $t('야광 교환권 · 비어 있는 야광 칸 하나를 골라요 (뽑기 없음, 고른 그대로)') }), list], [el('div', { className: 'nbtns' }, back)]);
}
function card(P, end) { // the start card / the end card
  const R = P.R, b = button(end ? $t('좋아요') : $t('보러 가기'), end ? { close: '' } : { ftab: 'do' }); b.className = 'go';
  const later = button($t('나중에'), { close: '' }); later.className = 'sb';
  const lines = end ? [$t('모은 {0} {1}개 · 보상 길 {2}/{3}칸', E.coin.name, R.got, R.step, E.track.length), ...R.tkPaid ? [$t('쓰지 않은 교환권 → ♥{0}', R.tkPaid)] : [], AGAIN]
    : [`${md(R.start)} ~ ${md(R.end - 1)}`, E.news, $t('매일 처음 오면 {0} 불씨 {1}개 · 동물을 쓰다듬어 ♥ {2}개 모을 때마다 불씨 1개 · 꺼진 등을 켜면 불씨 {3}개 · 불씨를 모을수록 보상 길이 열려요', E.coin.icon, E.earn.day, E.earn.pet, E.earn.pile)];
  box.replaceChildren(el('div', { className: 'evcard' }, el('h2', {}, ...icons(`${E.icon} ` + (end ? $t('{0}가 끝났어요', E.name) : $t('{0}가 시작됐어요', E.name)))),
    ...lines.map(t => el('p', { className: 'note' }, ...icons(t))), el('div', { className: 'nbtns' }, ...end ? [b] : [later, b])));
  box.dataset.step = end ? 'end' : 'start'; box.dataset.fest = '1'; box.hidden = false; G.evSeen(P.w.key, end ? 'told' : 'seen'); sfx(end ? 'grown' : 'bell');
}

btn.onclick = () => { tab = 'do'; draw(); };
box.addEventListener('click', e => { // event.js's own onclick ignores these data-f* (data-close is shared: it hides the box)
  const d = e.target.closest('button')?.dataset; if (!d) return;
  if (d.close != null) { delete box.dataset.fest; return; }
  if (d.ftab) { tab = d.ftab; return draw(); }
  if (d.fbuy) { const p = G.buyEv(d.fbuy, at() ?? G.S.flags.lastHab); if (p) { sfx('place'); toast($t('「{0}」 · {1} 꾸미기 › 선물에 넣어 뒀어요', PROP[p.prop].name, HAB[p.hab]?.name ?? '')); } return draw(); }
  if (d.fbuild != null) { const H = hab(), h = at(); if (!H?.snowman || !h) return; box.hidden = true;
    H.snowman((x, z) => { const p = G.evBuild(h, x, z); if (p) { sfx('grown'); toast($t('석등을 쌓았어요! 동물들이 모여요'), 2400); } return !!p; }, KIT);
    return toast($t('돌을 세 번 눌러 석등을 쌓아요'), 2600); }
  if (d.fsky != null) { const n = G.sky(); if (!n) return draw(); sfx('bell'); box.hidden = true; delete box.dataset.fest; hab()?.lamps?.(n, KIT, true); // 415 ②: the window shuts, to watch it go up
    return toast($t('풍등을 띄웠어요 · {0} {1}개', E.coin.icon, Math.round(E.earn.day / 3)), 2600); }
  if (d.fticket != null) return picker();
  if (d.fpick != null) { const r = G.useTicket(d.fpick);
    if (r?.hearts) { sfx('grown'); toast(`♥${r.hearts}`); return draw(); }
    if (r?.animal) { box.hidden = true; delete box.dataset.fest; $('nestBtn')?.click(); return; } // the nest shows its reveal card (a pending one)
    toast($t('둥지에서 기다리는 동물을 먼저 맞아 주세요'), 2600); }
});
function tick() { // after every game tick: the pill, the unlit lantern, the 풍등 in the sky, a 보상 길 step's toast
  const P = phase(), L = P?.p === 'live' && P.R ? P : null, H = hab();
  H?.pile?.(!!(L && at() && G.pile()), KIT); H?.lamps?.(L ? L.R.sky || 0 : 0, KIT); H?.lights?.(!!L, KIT);
  const k = P ? `${P.p}|${L && P.w.end - G.now() < 2 * DAY}` : '';
  if (k !== pillWas) { pillWas = k; btn.hidden = !P;
    if (P) { btn.replaceChildren(el('span', {}, ...icons(E.icon)), ...P.p !== 'live' || k.endsWith('true') ? [el('small', { textContent: P.p === 'before' ? $t('곧 시작') : P.p === 'after' ? $t('끝났어요') : $t('곧 끝나요') })] : []);
      btn.firstChild.setAttribute('aria-hidden', 'true'); btn.setAttribute('aria-label', E.name); } }
  if (L) { const was = stepWas; stepWas = L.R.step; if (was != null && L.R.step > was) toast($t('{0} 보상 길 {1}칸째 · {2}', E.name, L.R.step, rew(E.track[L.R.step - 1])), 3200); } else stepWas = null;
}
const busy = () => topWindow() || overlayOpen() || !$('loading').hidden && !$('loading').closest('.scene.hidden') || $('tabOff') || document.body.classList.contains('photo') || document.hidden || !at() || resting();
setInterval(() => {
  const P = G.S && phase(), R = P?.R, end = R?.over && !R.told, start = P?.p === 'live' && R && !R.seen;
  if (!box.hidden || !(end || start) || busy()) { quiet = 0; return; }
  if ((quiet += 800) < 1600) return;
  quiet = 0; card(P, end);
}, 800);
// the clock check (238 E2 ⑥): events.json's Date (the server's clock) against the device's, kept for this session only. Until the first
// answer rules.js holds the festival (SKEW null: a clock moved ahead can't earn or end it at boot); offline, no Date, a failed fetch or
// a shifted dev clock (?festnow): 0 (held then reads only the clock turned back). Again hourly, on coming back online or to the tab
const skew = () => { const zero = () => { G.setSkew(0); tick(); }; if (shifted || !navigator.onLine) return zero();
  fetch('events.json', { method: 'HEAD', cache: 'no-store' }).then(r => { const t = Date.parse(r.headers.get('Date')); if (!Number.isFinite(t)) return zero(); G.setSkew(Date.now() - t); tick(); }, zero); };
export function initFest(cur, api) { at = cur; hab = api; G.on(tick); tick(); skew(); setInterval(skew, 3600000); addEventListener('online', skew); addEventListener('visibilitychange', () => document.hidden || skew()); }
