// 사이트의 바깥 주소와 메일은 여기 한 곳에만 적습니다. 'TODO'인 동안 그 링크는 눌러도 이동하지 않습니다.
const SITE = {
  FORM_URL: 'https://docs.google.com/forms/d/e/1FAIpQLSdhOcH-Ljao3GnRUU3X5YHTaDOkuRqfB5WoITMuPCDWGVL5Bg/viewform', // 업데이트 소식 받기 양식
  FEEDBACK_URL: 'https://docs.google.com/forms/d/e/1FAIpQLSeHXV6tlH6IS3tlu7Xb71qeh1fvIbkzNHUoUHnSY3j_u7dcpA/viewform', // 의견 보내기 양식(개인정보 없음). 게임 정보 미리 채우기: ?usp=pp_url&entry.2112099919=<값>
  PLAY_URL: 'https://toybrook.github.io/play/', // 게임 주소(inbox 33 오픈 베타). 'TODO'로 두면 「지금 플레이하기」는 「곧 열려요」로 바뀌고 눌리지 않습니다
  RATING_MARK: 'TODO',   // 등급분류 뒤 등급 그림 파일(예: img/rating.png). 그림과 글이 모두 'TODO'면 등급 자리를 숨깁니다
  RATING_TEXT: 'TODO',   // 등급분류 뒤 등급과 번호(예: 전체이용가 · 등급분류번호 …)
  THREADS_URL: 'https://www.threads.com/@toybrook.game',   // 스레드 계정 주소
  CONTACT_EMAIL: 'toybrook1107@gmail.com', // 문의·삭제 요청을 받을 메일 주소
  SALE_OPEN: true, // 530 (0.88.10): 확률 정보 페이지가 공개판에 올라가 판매 전부터 링크를 보임(약관 제5조 2항 「미리 알림」). 479 ⑤ 토스 판매 열림: 반짝 알 판매를 여는 때와 같이(약관 제5조 2항 「홈페이지 확률 정보 페이지에 미리 알림」이라 늦지 않게, 판매 전이라도 됨) true. 켜기 전에 라이브 /play/odds.html이 있는지(결제 켠 빌드가 공개됐는지) 확인. (grac.md 4절의 확률 표 어긋남은 484에서 해결됨: 484 이후 빌드·서버 재배포 뒤에 켬) → 첫 화면 아래 「확률 정보」(play/odds.html) 링크가 보임
  UMAMI_ID: 'f186eb37-4c11-4b9d-887c-1e3eb36b4ded', // 이용 통계(Umami Cloud, EU, 쿠키 없음) 사이트 id. 게임의 src/config.js와 같은 값. ''로 비우면 꺼지고 바깥 요청이 없습니다
};

const on = v => v && v !== 'TODO';
// <a data-link="FORM_URL">: href를 채웁니다. data-show가 있으면 글자도 메일 주소로 바꿉니다.
// 값이 'TODO'면 href를 지워 눌리지 않게 하고, data-soon이 있으면 글자를 그것으로 바꿉니다.
for (const a of document.querySelectorAll('[data-link]')) {
  const k = a.dataset.link, v = SITE[k], mail = k === 'CONTACT_EMAIL';
  if (!on(v)) { a.removeAttribute('href'); a.dataset.todo = k; if (a.dataset.soon) a.textContent = a.dataset.soon; continue; }
  a.href = mail ? 'mailto:' + v : v;
  if (k === 'PLAY_URL' && document.documentElement.lang !== 'ko') a.href += '?lang=' + document.documentElement.lang; // 119: the English / Japanese page opens the game in that language (until 설정 › 언어 is picked)
  if (mail && 'show' in a.dataset) a.textContent = v;
}
// 479 ⑤: 「확률 정보」 링크(data-sale)는 SALE_OPEN이 true일 때만 보임
if (SITE.SALE_OPEN === true) for (const a of document.querySelectorAll('[data-sale]')) a.hidden = false;
// 등급 자리(index.html의 #rating): 등급분류를 받아 RATING_MARK나 RATING_TEXT를 채우면 보입니다.
const rating = document.getElementById('rating');
if (rating && (on(SITE.RATING_MARK) || on(SITE.RATING_TEXT))) {
  const img = rating.querySelector('img');
  if (on(SITE.RATING_MARK)) { img.src = SITE.RATING_MARK; img.alt = on(SITE.RATING_TEXT) ? '' : '게임물 등급'; } else img.remove();
  rating.querySelector('span').textContent = on(SITE.RATING_TEXT) ? SITE.RATING_TEXT : '';
  rating.hidden = false;
}
// 들어온 길(inbox 54): threads·instagram·other·direct 네 갈래만 이 탭에 적어 두고, 게임의 start 이벤트가 읽습니다. 주소 원문은 적지 않습니다.
// 프로필 링크는 ?s=th · ?s=ig를 붙입니다(이 두 표시만 읽고, s 값은 무엇이든 주소창에서 지움). 이 사이트 안에서 옮겨 다니면 처음 값을 둡니다.
(() => {
  const q = new URLSearchParams(location.search), s = { th: 'threads', ig: 'instagram' }[q.get('s')];
  let h = ''; try { h = new URL(document.referrer).hostname; } catch { /* 없음 */ }
  const ref = !h || h === location.hostname ? '' : /(^|\.)threads\.(net|com)$/.test(h) ? 'threads' : /(^|\.)instagram\.com$/.test(h) ? 'instagram' : 'other';
  try { sessionStorage.setItem('toyhabitat.src', s || ref || sessionStorage.getItem('toyhabitat.src') || 'direct'); } catch { /* 적지 못함: 게임이 referrer로 정함 */ }
  if (q.has('s')) { q.delete('s'); const r = q.toString(); history.replaceState(history.state, '', location.pathname + (r ? '?' + r : '') + location.hash); }
})();
// 이용 통계(inbox 41 A): 공개 주소에서만 페이지 보기를 셉니다. 게임 설정의 「이용 통계 보내기」를 끈 브라우저(같은 주소라 그 설정을 읽음)와
// Do Not Track을 켠 브라우저에서는 스크립트를 넣지 않습니다.
(() => {
  let off = false; try { off = JSON.parse(localStorage.getItem('toyhabitat.prefs') || '{}').stats === false; } catch { /* 읽지 못함: 켬 */ }
  if (!on(SITE.UMAMI_ID) || off || location.hostname !== 'toybrook.github.io' || navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl === true) return;
  const s = Object.assign(document.createElement('script'), { src: 'https://cloud.umami.is/script.js', defer: true });
  Object.assign(s.dataset, { websiteId: SITE.UMAMI_ID, doNotTrack: 'true', domains: 'toybrook.github.io', excludeSearch: 'true', excludeHash: 'true' });
  document.head.append(s);
  // 첫 화면 → 게임 단추(inbox 54): data-btn 단추를 누르면 어느 단추인지만, 단추마다 하루 1번(이 기기). 스크립트가 아직 안 왔으면 보내지 않음
  addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-btn]'); if (!b || !b.href || !window.umami) return;
    const k = 'toyhabitat.site', today = new Date().toDateString(); let c = null;
    try { c = JSON.parse(localStorage.getItem(k)); } catch { /* 읽지 못함 */ }
    if (!c || c.day !== today || !Array.isArray(c.sent)) c = { day: today, sent: [] };
    if (c.sent.includes(b.dataset.btn)) return;
    c.sent.push(b.dataset.btn); try { localStorage.setItem(k, JSON.stringify(c)); } catch { /* 가득 참 */ }
    try { window.umami.track('play_click', { btn: b.dataset.btn }); } catch { /* 스크립트 문제는 사이트 문제가 아님 */ }
  });
})();
