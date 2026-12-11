// 라이프가드 09-sleep.js — 1.3.0 (사용자 12.5 "이젠 코드 파일 나누어도 될 것 같음")에 index.html의 큰 스크립트에서 그대로 떼어 냄.
// 모든 js 파일은 한 이름 공간(전역)을 함께 쓴다. index.html에 적힌 순서대로 불러야 한다. 지도: docs/CODE_MAP.md

    // ── 잠 기록 (1.2.7) ──
    // 첫 화면 맨 위 가운데를 누르면 침대가 피어나고, 침대를 누르면 잠 기록 창이 열린다 (웹·아이폰·안드로이드 같음).
    // 날짜는 '그 잠에서 깬 아침'의 날짜. 함께 보는 기록에서는 직접 적은 것 → 워치(Health Connect) → 자동으로 잰 것 순으로 쓴다.
    // lifeguard_sleep_log: { 'YYYY-MM-DD': { mode: 'time'|'num', segs?: [{kind:'night'|'wake'|'nap', start, end}], sleep_min, nap_min, wake_count } }
    //   시각(start·end)은 하루 중 몇 분째(0~1439). sleep_min은 낮잠까지 더한 값 (Health Connect 쪽과 같은 셈)
    let sleepLog = (function() {
      const o = safeJsonParse('lifeguard_sleep_log', {});
      return (o && typeof o === 'object' && !Array.isArray(o)) ? o : {};
    })();
    // 안드로이드 자동으로 재기 결과: { 'YYYY-MM-DD': { sleep_min, wake_count, start, end, wakes: [[s, e], ...] } } (시각은 ms)
    // 1.3.0 (사용자 12.6 "응 DB에 담게 바꿔줘"): 예전엔 이 폰에만 두어 앱을 다시 깔면 사라졌다 → DB에 담는다(CLOUD_SKIP에서 뺌).
    //   그래서 스위치가 꺼진 폰·웹판에서도 있으면 보여 주고, 스위치를 꺼도 이미 잰 것은 남긴다(진료 완료·비우기 때만 비움). 스위치(lifeguard_sleep_auto)는 폰마다 따로.
    let sleepAuto = (function() {
      const o = safeJsonParse('lifeguard_sleep_auto_days', {});
      return (o && typeof o === 'object' && !Array.isArray(o)) ? o : {};
    })();
    // 1.3.1 술 마신 날 (사용자 12.8 "음주 한날을 기록하고 싶은데.. 음주량이랑.." → 자리 "1번(잠 기록 창), 가(조금·보통·많이)")
    // lifeguard_drink_log: { 'YYYY-MM-DD': 1|2|3 } — 1 조금 · 2 보통 · 3 많이. 날짜는 '마신 날'.
    // 사용자 12.8 "어제밤 마신술": 잠 기록 창(날짜 = 깬 날)에서는 '어젯밤 마신 술'로 묻고, 창 날짜의 전날에 적는다 (drinkKeyFor)
    let drinkLog = (function() {
      const o = safeJsonParse('lifeguard_drink_log', {});
      return (o && typeof o === 'object' && !Array.isArray(o)) ? o : {};
    })();
    const DRINK_LEVELS = [[1, '조금'], [2, '보통'], [3, '많이']];
    function drinkKeyFor(sleepKey) { const d = parseLocalDate(sleepKey); d.setDate(d.getDate() - 1); return localDateKey(d); }
    function saveDrinkLog() { try { localStorage.setItem('lifeguard_drink_log', JSON.stringify(drinkLog)); } catch (_) {} }
    let sleepAutoOn = (function() { try { return localStorage.getItem('lifeguard_sleep_auto') === 'true'; } catch (_) { return false; } })();
    let sleepAutoPending = false, sleepAutoLastAt = 0;
    let sleepEdit = null; // 창에서 고치는 중인 것
    let sleepEntryTimer = null;
    const SLEEP_BACK_DAYS = 60;

    function saveSleepLog() {
      try {
        localStorage.setItem('lifeguard_sleep_log', JSON.stringify(sleepLog));
        localStorage.setItem('lifeguard_sleep_auto_days', JSON.stringify(sleepAuto));
        localStorage.setItem('lifeguard_sleep_auto', sleepAutoOn ? 'true' : 'false');
      } catch (_) {}
    }
    // 진료 완료 / 데이터 비우기: 적은 잠과 자동으로 잰 잠을 함께 비운다 (자동으로 재기 켬·끔은 그대로)
    function clearSleepLog(keepToday) {
      if (keepToday) { // 1.2.13: 진료일(오늘) 아침에 깬 잠은 새 주기 첫날 것
        const todayKey = localDateKey(new Date());
        const keep = (o) => Object.fromEntries(Object.entries(o || {}).filter(([k]) => k >= todayKey));
        sleepLog = keep(sleepLog); sleepAuto = keep(sleepAuto);
        // 1.3.1: 진료일 잠 창의 '어젯밤 마신 술'은 그 전날 칸에 담기므로 그 칸까지 남긴다
        const dk = drinkKeyFor(todayKey); drinkLog = Object.fromEntries(Object.entries(drinkLog || {}).filter(([k]) => k >= dk));
      } else { sleepLog = {}; sleepAuto = {}; drinkLog = {}; }
      saveSleepLog(); saveDrinkLog(); // 1.3.1: 술 마신 날도 잠과 함께 비운다 (보관함에는 남음)
    }

    // 1.3.1 잠 기록 창 아래 '🍺 어젯밤 마신 술' 한 줄(이 잠 전날 밤). 누르면 바로 저장, 고른 것을 한 번 더 누르면 지움
    function renderDrinkRow() {
      const el = document.getElementById('sleepDrinkCard');
      if (!el || !sleepEdit) return;
      const v = drinkLog[drinkKeyFor(sleepEdit.date)] || 0;
      // 사용자 12.8 폰 사진(큰 글씨): 이름과 세 칸이 한 줄이면 화면 밖으로 넘쳐 창이 옆으로 밀림 → 이름 아래에 세 칸을 폭에 맞춰 나눔
      el.innerHTML = `<div class="font-bold" style="font-size: calc(14.5px * var(--sl-fs));">🍺 어젯밤 마신 술</div>`
        + `<div class="sl-seg flex items-center rounded-full p-0.5 mt-2" style="background: var(--sl-soft);" role="group" aria-label="어젯밤 마신 술">`
        + DRINK_LEVELS.map(([n, t]) => `<button type="button" onclick="setDrink(${n}, event)" class="${v === n ? 'on' : ''}" aria-pressed="${v === n}" style="flex: 1 1 0; min-width: 0;">${t}</button>`).join('')
        + `</div>`
        + `<p class="sl-small mt-1.5">${v ? '한 번 더 누르면 지워져요.' : '마신 날만 골라 주세요.'}</p>`;
    }
    function setDrink(n, e) {
      if (e && e.stopPropagation) e.stopPropagation();
      if (!sleepEdit || cloudWriteBlocked()) return;
      triggerHaptic();
      const k = drinkKeyFor(sleepEdit.date);
      if (drinkLog[k] === n) { delete drinkLog[k]; cloudMarkRemoved('lifeguard_drink_log', k); }
      else { drinkLog[k] = n; cloudUnmarkRemoved('lifeguard_drink_log', k); }
      saveDrinkLog();
      renderDrinkRow();
    }

    // 첫 화면 위 가운데: 한 번 누르면 침대가 보이고(3.5초 뒤 사라짐), 침대가 보일 때 누르면 창을 연다
    function tapSleepEntry(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      if (sleepHoldFired) { sleepHoldFired = false; return; } // 꾹 누르기를 마친 손을 뗀 것

      const icon = document.getElementById('sleepEntryIcon');
      if (!icon) return;
      triggerHaptic();
      if (icon.dataset.shown !== '1') {
        icon.dataset.shown = '1';
        icon.style.opacity = '0.6';
        clearTimeout(sleepEntryTimer);
        sleepEntryTimer = setTimeout(hideSleepEntry, 3500);
      } else {
        hideSleepEntry();
        openSleepModal();
      }
    }
    function hideSleepEntry() {
      clearTimeout(sleepEntryTimer);
      const icon = document.getElementById('sleepEntryIcon');
      if (icon) { icon.dataset.shown = ''; icon.style.opacity = icon.dataset.live ? '0.28' : '0'; }
    }

    const sleepDur = (s) => ((s.end - s.start) % 1440 + 1440) % 1440;
    const sleepMinOfDay = (ms) => { const d = new Date(ms); return (Math.round((d.getHours() * 60 + d.getMinutes()) / 5) * 5) % 1440; };
    // 깬 때가 밤잠과 겹치는 분 (1.2.11, 사용자 폰: 밤잠 밖의 깬 때까지 빼서 잠잔 시간이 줄던 것)
    function sleepOverlap(w, n) {
      const L = sleepDur(n), lw = sleepDur(w), a = ((w.start - n.start) % 1440 + 1440) % 1440;
      const part = (o) => Math.max(0, Math.min(o + lw, L) - Math.max(o, 0));
      return Math.min(lw, part(a) + part(a - 1440));
    }
    // 1.2.12: 하루 1440분을 칸으로 세어 겹친 곳을 두 번 세지 않는다
    //   (깬 때끼리 겹치면 두 번 빼고, 낮잠이 밤잠과 겹치면 두 번 더하던 것)
    function sleepSummary(segs) {
      const mark = (kind) => {
        const a = new Uint8Array(1440);
        segs.forEach(x => { if (!x || x.kind !== kind) return; const L = sleepDur(x); for (let i = 0; i < L; i++) a[(x.start + i) % 1440] = 1; });
        return a;
      };
      const N = mark('night'), W = mark('wake'), P = mark('nap');
      let night = 0, awake = 0, nap = 0;
      for (let i = 0; i < 1440; i++) {
        if (N[i]) { if (W[i]) awake++; else night++; }
        else if (P[i]) nap++;
      }
      const nights = segs.filter(x => x && x.kind === 'night');
      const wakes = segs.filter(x => x && x.kind === 'wake' && nights.some(n => sleepOverlap(x, n) > 0)).length; // 밤잠 밖의 깬 때는 세지 않음
      return { night, nap, wakes, awake };
    }
    function sleepWakeOutside(segs, w) {
      return !segs.some(n => n.kind === 'night' && sleepOverlap(w, n) > 0);
    }
    function sleepDateLabel(key) {
      const today = localDateKey(new Date());
      const y = new Date(); y.setDate(y.getDate() - 1);
      // 1.2.11 (사용자): 낮에 깨는 날도 있어 '아침에 깬 잠' 대신 날짜만. 오늘·어제는 앞에 붙임
      const d = parseLocalDate(key);
      const md = `${d.getMonth() + 1}.${d.getDate()} (${['일', '월', '화', '수', '목', '금', '토'][d.getDay()]})`;
      if (key === today) return `오늘 ${md}`;
      if (key === localDateKey(y)) return `어제 ${md}`;
      return md;
    }

    // 그날 고칠 것을 채운다: 적은 것 → 자동으로 잰 것 → 기본(오후 11시~오전 7시)
    function loadSleepEdit(key) {
      const saved = sleepLog[key];
      const auto = sleepAuto[key] || null; // 1.3.0: 스위치와 상관없이 (DB에서 온 것도)
      let segs = null, fromAuto = false;
      if (saved && Array.isArray(saved.segs) && saved.segs.length) {
        segs = saved.segs.map(x => ({ kind: x.kind, start: x.start, end: x.end }));
      } else if (auto && auto.start && auto.end) {
        segs = [{ kind: 'night', start: sleepMinOfDay(auto.start), end: sleepMinOfDay(auto.end) }];
        (auto.wakes || []).forEach(w => { if (Array.isArray(w) && w.length === 2) segs.push({ kind: 'wake', start: sleepMinOfDay(w[0]), end: sleepMinOfDay(w[1]) }); });
        segs = segs.filter(x => x.kind === 'night' || sleepDur(x) > 0);
        fromAuto = true;
      }
      if (!segs) segs = [{ kind: 'night', start: 23 * 60, end: 7 * 60 }];
      // 1.2.11: '숫자로 적기'는 없앰. 예전에 숫자로 적은 날은 기록을 그대로 두고, 시각을 맞추면 그때 시계 기록으로 바뀐다
      const legacyNum = !!(saved && saved.mode === 'num' && !(Array.isArray(saved.segs) && saved.segs.length));
      sleepEdit = { date: key, mode: 'time', segs, sel: 0, fromAuto, legacyNum, saved: !!saved && !legacyNum, dirty: false };
    }

    function applySleepTheme() {
      const m = document.getElementById('sleepModal');
      if (!m) return;
      const dark = getEffectiveTheme(currentTheme) === 'dark';
      const main = (document.getElementById('chartPath') || {}).getAttribute?.('stroke') || (dark ? '#9ec0c4' : '#597075');
      const vars = dark
        ? { bg: '#101415', card: '#1a2022', ink: '#e6eeee', muted: 'rgba(230,238,238,0.55)', line: 'rgba(255,255,255,0.12)', soft: 'rgba(158,192,196,0.14)', track: 'rgba(255,255,255,0.08)', nap: '#5f8e93', wake: '#c98f58', tick: 'rgba(255,255,255,0.25)' }
        : { bg: '#f1f4f4', card: '#fbfcfc', ink: '#2c3e40', muted: '#7f9294', line: '#dbe3e3', soft: 'rgba(89,112,117,0.09)', track: '#e6ecec', nap: '#9ec0c4', wake: '#e8b98a', tick: '#b9c6c7' };
      vars.main = main;
      Object.keys(vars).forEach(k => m.style.setProperty('--sl-' + k, vars[k]));
      m.style.setProperty('--sl-fs', String(currentFontStep === 5 ? 1.25 : currentFontStep === 3 ? 1.12 : 1));
    }

    function openSleepModal(key) {
      if (cloudWriteBlocked()) return; // 1.2.9: 인터넷이 없으면 보기만
      const m = document.getElementById('sleepModal');
      if (!m) return;
      loadSleepEdit(key || localDateKey(new Date()));
      applySleepTheme();
      m.classList.remove('hidden');
      m.style.display = 'block';
      renderSleepModal();
      requestSleepEstimate();
    }
    function closeSleepModal(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      const wrote = flushSleepSave();
      if (wrote) showToast('잠 기록을 저장했어요');
      const m = document.getElementById('sleepModal');
      if (m) { m.classList.add('hidden'); m.style.display = 'none'; }
      sleepEdit = null;
    }
    // 1.3.1 (사용자 12.11 "진료가 완료되면, 수면 기록이 더이상 이전날짜로 이동 못하게 해. 자칫 과거 기록이 훼손될 수 있음"):
    // 가장 앞 날짜 = 60일 전과 지난 진료일 가운데 늦은 쪽. 진료일 아침에 깬 잠은 새 주기 첫날이라 고칠 수 있다.
    // 진료 완료를 한 번도 안 한 폰(저장된 진료일 없음)은 예전처럼 60일 전까지.
    function sleepOldestKey() {
      const o = new Date(); o.setDate(o.getDate() - SLEEP_BACK_DAYS);
      let k = localDateKey(o), v = '';
      try { v = localStorage.getItem('lifeguard_last_visit_date') || ''; } catch (_) {}
      if (/^\d{4}-\d{2}-\d{2}$/.test(v) && v > k) k = v;
      return k;
    }
    function moveSleepDate(step, e) {
      if (e && e.stopPropagation) e.stopPropagation();
      if (!sleepEdit) return;
      const d = parseLocalDate(sleepEdit.date); d.setDate(d.getDate() + step);
      const today = new Date(); today.setHours(0, 0, 0, 0);
      if (d > today || localDateKey(d) < sleepOldestKey()) return;
      triggerHaptic();
      flushSleepSave();
      loadSleepEdit(localDateKey(d));
      renderSleepModal();
    }
    // 날짜 단추: 폰의 달력으로 지난 날 고르기 (오늘 ~ 60일 전)
    function pickSleepDate(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      const inp = document.getElementById('sleepDateInput');
      if (!inp || !sleepEdit) return;
      inp.max = localDateKey(new Date()); inp.min = sleepOldestKey(); inp.value = sleepEdit.date;
      triggerHaptic();
      try { if (typeof inp.showPicker === 'function') { inp.showPicker(); return; } } catch (_) {}
      inp.style.pointerEvents = 'auto'; inp.focus(); inp.click(); inp.style.pointerEvents = 'none';
    }
    function onSleepDatePicked(e) {
      const v = e && e.target ? e.target.value : '';
      if (!sleepEdit || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return;
      const today = localDateKey(new Date());
      if (v > today || v < sleepOldestKey()) return;
      flushSleepSave();
      loadSleepEdit(v);
      renderSleepModal();
    }
    function renderSleepModal() {
      const st = sleepEdit;
      if (!st) return;
      const set = (id, f) => { const el = document.getElementById(id); if (el) f(el); };
      set('sleepDateLabel', el => { el.textContent = sleepDateLabel(st.date); });
      // 1.2.8: 글자를 크게 쓰면 날짜가 두 줄로 꺾임(사용자 폰) → 한 줄에 들어갈 때까지 글자만 조금 줄인다
      set('sleepDatePill', el => {
        const base = 16 * (parseFloat(getComputedStyle(document.getElementById('sleepModal')).getPropertyValue('--sl-fs')) || 1);
        let fs = base; el.style.fontSize = fs + 'px';
        while (el.scrollWidth > el.clientWidth + 1 && fs > base * 0.65) { fs -= 0.5; el.style.fontSize = fs + 'px'; }
      });
      set('sleepPrevBtn', el => { const first = st.date <= sleepOldestKey(); el.disabled = first; el.style.opacity = first ? '0.25' : '1'; }); // 1.3.1: 진료일보다 앞으로는 못 감
      set('sleepNextBtn', el => { const last = st.date >= localDateKey(new Date()); el.disabled = last; el.style.opacity = last ? '0.25' : '1'; }); // 1.2.8: 숨기면 날짜가 한쪽으로 쏠려 보임(사용자) → 옅게만
      set('sleepDeleteBtn', el => { el.style.display = st.saved ? 'inline' : 'none'; });
      set('sleepAutoNote', el => {
        // 자동으로 잰 날 / 아직 적지 않은 날(처음 그려 둔 오후 11시~오전 7시는 옅게) 안내 (1.2.7, 사용자 결정)
        const auto = st.fromAuto && !st.dirty, blank = !st.saved && !st.fromAuto && !st.dirty;
        const old = st.legacyNum && !st.dirty ? sleepLog[st.date] : null;
        el.style.display = auto || blank ? 'block' : 'none';
        el.textContent = old ? `예전에 숫자로 적은 날이에요 (잠 ${formatSleepMin(old.sleep_min || 0)}). 시각을 맞추면 그것으로 바뀌어요.`
          : auto ? '자동으로 잰 잠이에요. 다르면 시각을 고치면 저절로 저장돼요.'
          : '아직 적지 않은 날이에요. 시각을 맞추면 저절로 저장돼요.';
      });
      // 자동으로 재기 (안드로이드 앱만)
      set('sleepAutoCard', el => { el.style.display = hasSleepAutoBridge() ? 'block' : 'none'; });
      set('sleepAutoBtn', el => { el.style.background = sleepAutoOn ? 'var(--sl-main)' : '#d1d5db'; el.setAttribute('aria-checked', sleepAutoOn ? 'true' : 'false'); });
      set('sleepAutoRestricted', el => { el.style.display = sleepAutoOn ? 'none' : 'block'; });
      set('sleepAutoKnob', el => { el.style.transform = sleepAutoOn ? 'translateX(20px)' : 'translateX(0)'; });
      drawSleepDial(); renderSleepFine(); renderSleepPills();
      renderSleepNow(); renderDrinkRow();
    }

    // 24시간 시계: 위 0시, 오른쪽 6시, 아래 12시, 왼쪽 18시. 손잡이를 끌면 5분 단위로 움직인다
    const SLEEP_C = 160, SLEEP_R = 126, SLEEP_W = 34;
    const sleepPt = (min, r) => { const t = min / 1440 * 2 * Math.PI; return [SLEEP_C + r * Math.sin(t), SLEEP_C - r * Math.cos(t)]; };
    function sleepFmt(m) {
      m = ((m % 1440) + 1440) % 1440;
      const h = Math.floor(m / 60), mm = m % 60;
      return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${String(mm).padStart(2, '0')}`;
    }
    // 1.2.14: 띠의 둥근 끝 길이(분). 둥근 끝이 시각에 정확히 닿도록 띠를 이만큼 안으로 들여 그리고, 손잡이도 둥근 끝 가운데에 둔다
    function sleepCapMin(x) { const sw = x.kind === 'wake' ? SLEEP_W - 12 : SLEEP_W; return (sw / 2) / SLEEP_R * 1440 / (2 * Math.PI); }
    function sleepHandleOff(x, k) { const cap = sleepCapMin(x); if (sleepDur(x) <= cap * 2 + 2) return 0; return k === 'start' ? cap : -cap; }
    function drawSleepDial() {
      const svg = document.getElementById('sleepDial');
      const st = sleepEdit;
      if (!svg || !st) return;
      const NS = 'http://www.w3.org/2000/svg';
      svg.textContent = '';
      const mk = (tag, a, p) => { const el = document.createElementNS(NS, tag); for (const k in a) el.setAttribute(k, String(a[k])); (p || svg).appendChild(el); return el; };
      const C = SLEEP_C, R = SLEEP_R, W = SLEEP_W;
      const arc = (a, b, r) => {
        const d = ((b - a) % 1440 + 1440) % 1440 || 1440;
        const [x1, y1] = sleepPt(a, r), [x2, y2] = sleepPt(b, r);
        return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${d > 720 ? 1 : 0} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      };
      mk('circle', { cx: C, cy: C, r: R, fill: 'none', stroke: 'var(--sl-track)', 'stroke-width': W });
      for (let i = 0; i < 96; i++) {
        const big = i % 4 === 0;
        const [x1, y1] = sleepPt(i * 15, R - W / 2 - 6), [x2, y2] = sleepPt(i * 15, R - W / 2 - (big ? 13 : 9));
        mk('line', { x1, y1, x2, y2, stroke: 'var(--sl-tick)', 'stroke-width': big ? 1.4 : 0.8 });
      }
      [[0, '0'], [360, '6'], [720, '12'], [1080, '18']].forEach(([m, t]) => {
        const [x, y] = sleepPt(m, R - W / 2 - 25);
        const el = mk('text', { x, y: y + 5, 'text-anchor': 'middle', 'font-size': 14, fill: 'var(--sl-muted)' }); el.textContent = t;
      });
      const colOf = (k) => k === 'night' ? 'var(--sl-main)' : k === 'wake' ? 'var(--sl-wake)' : 'var(--sl-nap)';
      const rank = (x) => x.kind === 'wake' ? 1 : 0;
      // 깬 때는 늘 밤잠 위에 (밤잠 시각을 고치면 밤잠이 맨 위로 와서 주황 띠를 덮던 것, 1.2.8 사용자 제보)
      const order = st.segs.map((x, i) => i).sort((a, b) => (rank(st.segs[a]) - rank(st.segs[b])) || ((a === st.sel) - (b === st.sel)));
      order.forEach(i => {
        const x = st.segs[i];
        if (!x) return;
        const pale = !st.saved && !st.fromAuto && !st.dirty; // 아직 적지 않은 날: 처음 그려 둔 구간은 옅게
        const out = x.kind === 'wake' && sleepWakeOutside(st.segs, x); // 밤잠 밖의 깬 때는 옅게
        const op = (i === st.sel ? 1 : (x.kind === 'wake' ? 0.9 : 0.55)) * (pale ? 0.4 : 1) * (out ? 0.4 : 1);
        const g = mk('g', { opacity: op });
        // 1.2.14 (사용자 12.5 "잠 깬 시각과 낮잠 시각 간격이 1시간인데 붙어 있고, 잠잔 시각이 12시 40분인데 12시 조금 넘은 것으로 보인다"):
        // 둥근 끝(굵기의 절반 ≈ 30분)이 시각 바깥으로 삐져나와 실제보다 길어 보였다 → 둥근 끝만큼 안으로 들여 그려, 둥근 끝이 정확히 그 시각에 닿게.
        // 너무 짧아 들일 수 없으면 둥글리지 않고 그 시각까지만
        const sw = x.kind === 'wake' ? W - 12 : W, cap = sleepCapMin(x), dur = sleepDur(x);
        const fit = dur > cap * 2 + 2;
        mk('path', { d: fit ? arc(x.start + cap, x.end - cap, R) : arc(x.start, x.end, R), fill: 'none', stroke: colOf(x.kind), 'stroke-width': sw, 'stroke-linecap': fit ? 'round' : 'butt' }, g);
      });
      // 손잡이는 띠를 다 그린 뒤 맨 위에 (1.2.11, 사용자 폰: 깬 때 주황 띠가 해 손잡이를 덮던 것)
      order.forEach(i => {
        const x = st.segs[i];
        if (!x || x.kind === 'wake') return;
        const pale = !st.saved && !st.fromAuto && !st.dirty;
        const g = mk('g', { opacity: (i === st.sel ? 1 : 0.55) * (pale ? 0.4 : 1) });
        if (x.kind === 'night') g.setAttribute('opacity', String(pale ? 0.4 : 1)); // 밤잠 손잡이는 늘 또렷하게
        ['start', 'end'].forEach(k => {
          const [hx, hy] = sleepPt(x[k] + sleepHandleOff(x, k), R); // 둥근 끝 가운데 (바깥 가장자리가 그 시각)
          if (x.kind === 'wake') return; // 깬 때는 띠째 끌어 옮기고, 길이는 아래 −/+로
          if (x.kind !== 'night') { mk('circle', { cx: hx, cy: hy, r: 8, fill: 'var(--sl-card)', stroke: colOf(x.kind), 'stroke-width': 2.4 }, g); return; }
          mk('circle', { cx: hx, cy: hy, r: W / 2 - 3, fill: 'var(--sl-card)' }, g);
          const ic = mk('g', { transform: `translate(${(hx - 9).toFixed(1)} ${(hy - 9).toFixed(1)})`, fill: 'none', stroke: 'var(--sl-main)', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
          if (k === 'start') { mk('path', { d: 'M2 4v11M2 12h14v3M16 12v-2a2 2 0 0 0-2-2H8v4' }, ic); mk('circle', { cx: 5, cy: 9.6, r: 1.4 }, ic); }
          else { mk('circle', { cx: 9, cy: 9, r: 3.6 }, ic); for (let j = 0; j < 8; j++) { const t = j * Math.PI / 4; mk('line', { x1: 9 + 6 * Math.cos(t), y1: 9 + 6 * Math.sin(t), x2: 9 + 8 * Math.cos(t), y2: 9 + 8 * Math.sin(t) }, ic); } }
        });
      });
      // 가운데 (1.2.11): 잠잔 시간 + 잠든 시각(침대)·깬 시각(해). 시각은 눌러서 고른다 (renderSleepCenter)
      const sm = sleepSummary(st.segs);
      renderSleepCenter();
      const parts = [`밤잠 ${formatSleepMin(sm.night)}`];
      if (sm.wakes) parts.push(`깸 ${sm.wakes}번 · ${formatSleepMin(sm.awake)}`);
      if (sm.nap) parts.push(`낮잠 ${formatSleepMin(sm.nap)}`);
      bindSleepDial(svg);
    }
    // 1.2.8: 깬 때·낮잠은 아래 접는 줄(renderSleepFine 안)로 옮김. 예전 단추 줄은 비워 둔다
    function renderSleepPills() {
      const box = document.getElementById('sleepPills');
      if (box) box.textContent = '';
    }
    function bindSleepDial(svg) {
      if (svg.dataset.bound) return;
      svg.dataset.bound = '1';
      let drag = null; // { i, k: 'start'|'end'|'move', off(옮기기: 잡은 곳과 시작의 차), raw }
      const pos = (ev) => { const r = svg.getBoundingClientRect(); return [14 + (ev.clientX - r.left) / r.width * 292, 14 + (ev.clientY - r.top) / r.height * 292]; }; // viewBox 14~306
      const rawMin = (px, py) => { let t = Math.atan2(px - SLEEP_C, -(py - SLEEP_C)); if (t < 0) t += 2 * Math.PI; return t / (2 * Math.PI) * 1440; };
      const inSeg = (x, m) => ((m - x.start + 1440) % 1440) <= sleepDur(x);
      // 손가락이 닿은 곳이 손잡이·띠인지 (아니면 null → 화면 스크롤)
      const hit = (ev) => {
        const st = sleepEdit; if (!st) return null;
        const [px, py] = pos(ev);
        // 1) 밤잠·낮잠의 손잡이
        let best = null, bd = 1e9;
        st.segs.forEach((x, i) => { if (x.kind === 'wake') return; ['start', 'end'].forEach(k => {
          const [hx, hy] = sleepPt(x[k] + sleepHandleOff(x, k), SLEEP_R);
          const d = Math.hypot(hx - px, hy - py) - (i === st.sel ? 6 : 0);
          if (d < bd) { bd = d; best = { i, k }; }
        }); });
        if (!best || bd >= 30) {
          // 2) 띠를 잡으면 통째로 옮기기 (깬 때 먼저, 다음 낮잠)
          best = null;
          const m = rawMin(px, py), onRing = Math.abs(Math.hypot(px - SLEEP_C, py - SLEEP_C) - SLEEP_R) < SLEEP_W / 2 + 10;
          if (onRing) {
            const order = st.segs.map((x, i) => i).sort((p, q) => (st.segs[p].kind === 'wake' ? 0 : 1) - (st.segs[q].kind === 'wake' ? 0 : 1));
            for (const i of order) { const x = st.segs[i]; if (x.kind !== 'night' && inSeg(x, m)) { best = { i, k: 'move', off: (m - x.start + 1440) % 1440 }; break; } }
          }
        }
        return best;
      };
      // 1.2.11 (사용자: 시계 테두리 밖을 위아래로 쓸어도 스크롤이 안 됨): 손잡이·띠를 잡았을 때만 스크롤을 막는다
      svg.addEventListener('touchstart', (ev) => { if (ev.touches.length === 1 && hit(ev.touches[0])) ev.preventDefault(); }, { passive: false });
      svg.addEventListener('pointerdown', (ev) => {
        const st = sleepEdit; if (!st) return;
        const best = hit(ev);
        if (!best) return;
        ev.preventDefault();
        drag = best; st.sel = best.i;
        try { svg.setPointerCapture(ev.pointerId); } catch (_) {}
        triggerHaptic();
        // 1.2.11: 바로 다시 그리면 뒤따르는 touchstart가 시계에 닿지 못해 스크롤을 못 막는다 → 한 박자 뒤에
        setTimeout(renderSleepModal, 0);
      });
      svg.addEventListener('pointermove', (ev) => {
        const st = sleepEdit; if (!drag || !st) return;
        const x = st.segs[drag.i]; if (!x) return;
        const [px, py] = pos(ev);
        // 1.2.14: 손잡이는 둥근 끝 가운데에 그려 있으므로, 손가락 자리에서 그만큼 빼야 시각이 된다
        const m = drag.k === 'move' ? rawMin(px, py) : rawMin(px, py) - sleepHandleOff(x, drag.k);
        // 뻑뻑하게 (1.2.7 사용자 의견): 10분 단위로, 지금 값에서 8분 넘게 벗어날 때만 옮긴다. 한 칸 옮길 때마다 약한 진동
        const cur = drag.k === 'move' ? (x.start + drag.off) % 1440 : x[drag.k];
        let diff = ((m - cur + 720) % 1440 + 1440) % 1440 - 720;
        if (Math.abs(diff) < 8) return;
        const snap = (v) => ((Math.round(v / 10) * 10) % 1440 + 1440) % 1440;
        if (drag.k === 'move') {
          const len = sleepDur(x);
          x.start = snap(m - drag.off); x.end = (x.start + len) % 1440;
        } else {
          const old = x[drag.k];
          if (x.kind === 'night') { if (!sleepMoveNight(x, drag.k, snap(m)) || x[drag.k] === old) return; }
          else x[drag.k] = snap(m);
          // 손잡이가 반대쪽을 넘어가 0분이나 하루 가까이 되는 일이 없게 (1.2.11 깬 때·낮잠, 1.2.12 밤잠도)
          if (sleepDur(x) === 0 || sleepDur(x) > (SLEEP_MAX[x.kind] || 1440)) { x[drag.k] = old; return; }
        }
        triggerHaptic();
        st.dirty = true; sleepAutoSave();
        drawSleepDial(); renderSleepFine(); renderSleepPills();
        const n = document.getElementById('sleepAutoNote'); if (n) n.style.display = 'none';
      });
      const end = () => { drag = null; };
      svg.addEventListener('pointerup', end);
      svg.addEventListener('pointercancel', end);
    }

    // 누르고 있으면 계속 되풀이하는 −/+ 단추
    function sleepHoldButton(text, aria, step) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = text; b.setAttribute('aria-label', aria);
      let t1 = null, t2 = null;
      const stop = () => { clearTimeout(t1); clearInterval(t2); t1 = t2 = null; };
      b.addEventListener('pointerdown', (ev) => {
        ev.preventDefault(); ev.stopPropagation();
        triggerHaptic(); step();
        stop();
        t1 = setTimeout(() => { t2 = setInterval(step, 110); }, 420);
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => b.addEventListener(n, stop));
      b.addEventListener('click', (ev) => ev.stopPropagation());
      return b;
    }
    // 1.2.11 (사용자): 몇 시부터 몇 시까지 잤는지 보여야 맞추기 쉬움, 깬 때·낮잠도 시각으로.
    // 시각 칸: 글자는 우리가 쓰고 그 위에 투명한 time 칸을 덮는다(알림 시각 칸과 같음). 누르면 폰의 시각 고르는 창
    const SLEEP_ICON_BED = '<svg viewBox="0 0 18 18" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 4v11M2 12h14v3M16 12v-2a2 2 0 0 0-2-2H8v4"/><circle cx="5" cy="9.6" r="1.4"/></svg>';
    const SLEEP_ICON_SUN = '<svg viewBox="0 0 18 18" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="9" r="3.6"/>' +
      [0, 1, 2, 3, 4, 5, 6, 7].map(j => { const t = j * Math.PI / 4; return `<line x1="${(9 + 6 * Math.cos(t)).toFixed(1)}" y1="${(9 + 6 * Math.sin(t)).toFixed(1)}" x2="${(9 + 8 * Math.cos(t)).toFixed(1)}" y2="${(9 + 8 * Math.sin(t)).toFixed(1)}"/>`; }).join('') + '</svg>';
    // 1.2.11 (사용자 폰: 낮잠 오후 7:10 ~ 오후 5:20 → 22시간 낮잠, 잠잔 시간 28시간):
    // 깬 때·낮잠은 시작을 바꾸면 길이 그대로 통째로 옮기고, 끝을 바꿨는데 끝이 시작보다 앞서면(너무 길어지면) 길이 그대로 시작을 당긴다
    const SLEEP_MAX = { wake: 6 * 60, nap: 6 * 60, night: 20 * 60 }; // 1.2.12: 밤잠도 0분·하루 가까이로 튀지 않게. 1.2.14: 깬 때 6시간까지 (밤에 오래 깨어 있는 날)
    // 1.2.11 (사용자): 밤잠 손잡이를 옮겨도 밤잠 안의 깬 때를 넘어가지 못하게.
    // 잠든 시각은 맨 처음 깬 때의 시작까지, 깬 시각은 맨 나중 깬 때의 끝까지만 ('잠 밖' 깬 때는 따지지 않음)
    function sleepMoveNight(x, k, m) {
      const old = x[k];
      const inside = sleepEdit ? sleepEdit.segs.filter(w => w.kind === 'wake' && sleepDur(w) > 0 && sleepOverlap(w, x) === sleepDur(w)) : [];
      if (!inside.length) { x[k] = m; return x[k] !== old; }
      // 손잡이가 시계에서 짧은 쪽으로 얼마나 움직였는지(−720~720분)로 '앞으로/뒤로'를 정한다 (그냥 시각만 보면 23시간 밤잠으로 읽힘)
      const diff = ((m - old + 720) % 1440 + 1440) % 1440 - 720;
      const rel = (v) => ((v - x.start) % 1440 + 1440) % 1440; // 지금 잠든 시각에서 몇 분 뒤
      if (k === 'start') {
        const first = inside.reduce((b2, w) => rel(w.start) < rel(b2.start) ? w : b2, inside[0]);
        x.start = diff > rel(first.start) ? first.start : m;
      } else {
        const last = inside.reduce((b2, w) => rel(w.end) > rel(b2.end) ? w : b2, inside[0]);
        x.end = sleepDur(x) + diff < rel(last.end) ? last.end : m;
      }
      return x[k] !== old;
    }
    // 1.2.14 (사용자 12.1 "깬 시간 복수 입력 이상하고 시간이 이상하게 바뀜"): 시각 칸에 적은 시각은 적은 그대로 쓴다.
    //   · 시작을 고치면 끝은 그대로(예전엔 길이를 지키느라 끝까지 따라 움직였음). 그렇게 하면 0분이거나 너무 길어질 때만 길이를 지켜 통째로 옮김
    //   · 끝도 마찬가지. 밤잠도 적은 시각 그대로 (끌 때만 깬 때를 넘지 못하게 막음 — 예전엔 4:00을 적어도 깬 때에 걸려 1:30이 됐음)
    function sleepSetTime(x, k, m) {
      const old = { start: x.start, end: x.end };
      const max = SLEEP_MAX[x.kind] || 1440;
      x[k] = m;
      const d = sleepDur(x);
      if (d > 0 && d <= max) return;
      if (x.kind === 'night') { x.start = old.start; x.end = old.end; return; } // 밤잠이 0분·20시간 넘게는 되지 않게
      const d0 = ((old.end - old.start) % 1440 + 1440) % 1440;
      const len = d0 && d0 <= max ? d0 : (x.kind === 'wake' ? 5 : 60); // 이미 잘못 들어간 것(22시간 낮잠 등)은 기본 길이로
      if (k === 'start') x.end = (m + len) % 1440; else x.start = ((m - len) % 1440 + 1440) % 1440;
    }
    // 1.2.14: 깬 때를 하나 더 넣을 자리 — 밤잠 안에서 깬 때가 없는 가장 긴 틈의 가운데 (예전엔 늘 밤잠 한가운데라 두 번째가 첫 번째와 겹쳤음)
    function sleepFreeWakeSpot(segs, n) {
      const L = sleepDur(n), busy = new Uint8Array(L);
      segs.forEach(w => { if (w.kind !== 'wake') return; const o = ((w.start - n.start) % 1440 + 1440) % 1440, wl = sleepDur(w);
        for (let i = 0; i < wl; i++) { const j = o + i; if (j < L) busy[j] = 1; } });
      let best = -1, bestLen = 0, run = 0;
      for (let i = 0; i <= L; i++) { if (i < L && !busy[i]) run++; else { if (run > bestLen) { bestLen = run; best = i - run; } run = 0; } }
      if (bestLen < 10) return null;
      return (n.start + Math.round((best + bestLen / 2) / 5) * 5) % 1440;
    }
    function sleepTimeChip(i, k, aria, icon) {
      const st = sleepEdit, x = st.segs[i];
      const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
      const c = document.createElement('span'); c.className = 'sl-tm';
      if (icon) c.insertAdjacentHTML('beforeend', icon);
      c.appendChild(document.createTextNode(sleepFmt(x[k])));
      const inp = document.createElement('input');
      inp.type = 'time'; inp.value = hhmm(x[k]); inp.setAttribute('aria-label', aria);
      inp.addEventListener('click', (ev) => { ev.stopPropagation(); });
      inp.addEventListener('change', (ev) => {
        const mt = /^(\d{1,2}):(\d{2})/.exec(ev.target.value || '');
        if (!mt || !st.segs[i]) return;
        sleepSetTime(st.segs[i], k, (Number(mt[1]) * 60 + Number(mt[2])) % 1440);
        st.sel = i; triggerHaptic();
        st.dirty = true; sleepAutoSave(); renderSleepModal();
      });
      c.appendChild(inp);
      return c;
    }
    // 시계 가운데: 잠잔 시간, 그 아래 침대(잠든 시각)·해(깬 시각). 시계 손잡이와 같은 그림
    function renderSleepCenter() {
      const box = document.getElementById('sleepCenter');
      const st = sleepEdit;
      if (!box || !st) return;
      const ni = st.segs.findIndex(x => x.kind === 'night'); // 1.2.12: 낮잠만 있는 날은 -1 (낮잠을 밤잠으로 보이지 않게)
      const sm = sleepSummary(st.segs);
      box.textContent = '';
      const tot = document.getElementById('sleepTotal');
      if (tot) tot.innerHTML = `<span class="cap">잠잔 시간</span> <b>${formatSleepMin(sm.night + sm.nap)}</b>`;
      if (ni < 0 || !st.segs[ni]) { fitSleepCenter(); return; }
      box.appendChild(sleepTimeChip(ni, 'start', '잠든 시각', SLEEP_ICON_BED));
      box.appendChild(sleepTimeChip(ni, 'end', '깬 시각', SLEEP_ICON_SUN));
      box.style.opacity = (!st.saved && !st.fromAuto && !st.dirty) ? '0.75' : '1';
      fitSleepCenter();
    }
    // 1.2.11 (사용자 폰): 폰의 글자 크기 설정을 따라 글자가 커지면 가운데가 시계 숫자(0·12)를 덮음 →
    // 시계 안쪽(0과 12 숫자 사이)에 들어갈 때까지 가운데 묶음만 줄인다
    function fitSleepCenter() {
      const box = document.getElementById('sleepCenter'), wrap = document.getElementById('sleepDialWrap');
      if (!box || !wrap) return;
      box.style.transform = 'translate(-50%, -50%)';
      const w = wrap.clientWidth;
      if (!w || !box.offsetHeight) return;
      const k = Math.min(1, (w * 0.47) / box.offsetHeight, (w * 0.55) / box.offsetWidth);
      box.style.transform = `translate(-50%, -50%) scale(${k.toFixed(3)})`;
    }
    // 시계 아래: '밤중에 깬 때'·'낮잠' 두 칸. 제목 줄 = 색 표시(시계 띠와 같은 색) · 이름 · [+ 추가].
    // 그 아래 하나마다 '[시작] ~ [끝]  ×' 줄 — 시각 칸이 줄마다 같은 자리에 가지런히 선다
    function renderSleepFine() {
      const box = document.getElementById('sleepFine');
      const st = sleepEdit;
      if (!box || !st) return;
      const nightIdx = () => st.segs.findIndex(x => x.kind === 'night'); // 1.2.12: 없으면 -1
      box.textContent = '';
      box.className = 'mt-2';
      [['wake', '밤중에 깬 때', 'var(--sl-wake)', '이 깬 때 지우기'], ['nap', '낮잠', 'var(--sl-nap)', '이 낮잠 지우기']].forEach(([kind, title, color, delAria]) => {
        const sec = document.createElement('div'); sec.className = 'sl-sec';
        const head = document.createElement('div'); head.className = 'sl-head';
        const dot = document.createElement('span'); dot.className = 'dot'; dot.style.background = color; head.appendChild(dot);
        const nm = document.createElement('div'); nm.className = 'nm'; nm.textContent = title; head.appendChild(nm);
        const add = document.createElement('button'); add.type = 'button'; add.className = 'sl-add';
        add.textContent = '+ 추가'; add.setAttribute('aria-label', title + ' 추가');
        add.onclick = (ev) => {
          ev.stopPropagation(); triggerHaptic();
          if (kind === 'wake') {
            const n = nightIdx() >= 0 ? st.segs[nightIdx()] : null;
            const spot = n ? sleepFreeWakeSpot(st.segs, n) : null;
            const mid = spot != null ? spot : n ? (n.start + Math.round(sleepDur(n) / 2 / 5) * 5) % 1440 : 180;
            st.segs.push({ kind: 'wake', start: mid, end: (mid + 5) % 1440 }); // 1.2.11 (사용자): 기본 5분
          } else st.segs.push({ kind: 'nap', start: 14 * 60, end: 15 * 60 });
          st.sel = st.segs.length - 1; st.dirty = true; sleepAutoSave(); renderSleepModal();
        };
        head.appendChild(add);
        sec.appendChild(head);
        // 1.2.14: 줄은 적은 순서가 아니라 시각 순서로 (깬 때는 저녁 6시부터 다음 날로, 낮잠은 새벽 4시부터)
        const base = kind === 'wake' ? 18 * 60 : 4 * 60, relT = (v) => ((v - base) % 1440 + 1440) % 1440;
        st.segs.map((x, i) => i).filter(i => st.segs[i].kind === kind).sort((p, q) => relT(st.segs[p].start) - relT(st.segs[q].start)).forEach(i => {
          const x = st.segs[i];
          const r = document.createElement('div');
          r.className = 'sl-row' + (i === st.sel ? ' on' : '');
          r.onclick = (ev) => { ev.stopPropagation(); if (st.sel !== i) { st.sel = i; triggerHaptic(); renderSleepModal(); } };
          r.appendChild(sleepTimeChip(i, 'start', title + ' 시작 시각'));
          const til = document.createElement('span'); til.className = 'sl-til'; til.textContent = '~'; r.appendChild(til);
          r.appendChild(sleepTimeChip(i, 'end', title + ' 끝 시각'));
          const gap = document.createElement('span'); gap.className = 'gap'; r.appendChild(gap);
          if (kind === 'wake' && sleepWakeOutside(st.segs, x)) { // 1.2.11: 밤잠 시각 밖이면 알려 주고 잠잔 시간에서 빼지 않음
            gap.textContent = '잠 밖'; gap.className = 'gap sl-small'; gap.style.cssText = 'text-align:right;white-space:nowrap;padding-right:2px;';
          }
          const del = document.createElement('button'); del.type = 'button'; del.className = 'sl-x';
          del.textContent = '×'; del.setAttribute('aria-label', delAria);
          del.onclick = (ev) => { ev.stopPropagation(); triggerHaptic(); st.segs.splice(i, 1); st.sel = Math.max(0, nightIdx()); st.dirty = true; sleepAutoSave(); renderSleepModal(); };
          r.appendChild(del);
          sec.appendChild(r);
        });
        box.appendChild(sec);
      });
    }

    // 1.2.8 저절로 저장: 고친 뒤 0.5초 모아 한 번. 닫거나 날짜를 옮길 때는 바로
    let sleepSaveTimer = null, sleepSavedSinceOpen = false;
    function sleepAutoSave() {
      clearTimeout(sleepSaveTimer);
      sleepSaveTimer = setTimeout(commitSleepEdit, 500);
    }
    function flushSleepSave() {
      if (sleepSaveTimer) { clearTimeout(sleepSaveTimer); sleepSaveTimer = null; commitSleepEdit(); }
      const wrote = sleepSavedSinceOpen;
      sleepSavedSinceOpen = false;
      return wrote;
    }
    function commitSleepEdit() {
      sleepSaveTimer = null;
      const st = sleepEdit;
      if (!st || !st.dirty) return;
      const sm = sleepSummary(st.segs);
      const rec = { mode: 'time', segs: st.segs.map(x => ({ kind: x.kind, start: x.start, end: x.end })), sleep_min: sm.night + sm.nap, nap_min: sm.nap, wake_count: sm.wakes };
      cloudUnmarkRemoved('lifeguard_sleep_log', st.date);
      sleepLog[st.date] = rec;
      saveSleepLog();
      st.saved = true;
      sleepSavedSinceOpen = true;
      const del = document.getElementById('sleepDeleteBtn'); if (del) del.style.display = 'inline';
      try { renderActivityData(); } catch (_) {}
    }
    function deleteSleepEdit(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      const st = sleepEdit;
      if (!st) return;
      if (cloudWriteBlocked()) return; // 1.2.9
      clearTimeout(sleepSaveTimer); sleepSaveTimer = null; sleepSavedSinceOpen = false;
      if (!sleepLog[st.date]) return;
      triggerHaptic();
      cloudMarkRemoved('lifeguard_sleep_log', st.date); // 직접 지운 것 (1.2.12)
      delete sleepLog[st.date];
      saveSleepLog();
      loadSleepEdit(st.date);
      renderSleepModal();
      renderActivityData();
      showToast('이 날 잠 기록을 지웠어요');
    }

    // ── 1.2.11: '지금 잘게요' (누르면 자기, 한 번 더 누르면 깨기. 첫 화면 위 가운데 꾹 누르기로도) ──
    // 하루 잠 기록은 하나. 누른 것도 결국 시계 위에 그려지고, 시계에서 고친다.
    // 적히는 순서: ① 직접(눌렀거나 시계로 고친 것) ② 자동으로 잰 것(안드로이드) ③ 빈칸
    // lifeguard_sleep_live: { start: ms } — 자는 중일 때만 있음
    let sleepLive = (function() { const o = safeJsonParse('lifeguard_sleep_live', null); return o && o.start ? o : null; })();
    const sleepNow = () => new Date();
    function saveSleepLive() {
      try { if (sleepLive) localStorage.setItem('lifeguard_sleep_live', JSON.stringify(sleepLive)); else localStorage.removeItem('lifeguard_sleep_live'); } catch (_) {}
      updateSleepEntryLive();
    }
    const sleepMinOf = (ms) => { const d = new Date(ms); return d.getHours() * 60 + d.getMinutes(); };
    // 밤 시각은 '밤 11:42', '밤 2:10'처럼 (오전 6시~오후 6시는 그대로)
    const sleepClock = (ms) => { const m = sleepMinOf(ms), h = Math.floor(m / 60); return (h >= 19 || h < 5) ? `밤 ${h % 12 || 12}:${String(m % 60).padStart(2, '0')}` : sleepFmt(m); };
    function sleepIsEvening() { const h = sleepNow().getHours(); return h >= 18 || h < 4; }

    function sleepGoToBed(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      if (cloudWriteBlocked()) return;
      triggerHaptic();
      sleepLive = { start: sleepNow().getTime() };
      saveSleepLive();
      showToast('잘 자요 🌙');
      renderSleepNow();
    }
    // 1.2.11 (사용자: 낮이고 밤이고 누르면 자기, 한 번 더 누르면 깨기 — 그럼 모두 커버):
    // 잠 한 덩어리(잔 때~깬 때)가 생길 때마다 깬 날 칸에 이렇게 넣는다
    //   · 그날 밤잠이 끝난 뒤 3시간 안에 다시 잤으면 → 밤잠을 이어 늘리고, 그 사이는 '밤중에 깬 때'
    //   · 그날 밤잠이 이미 있으면 → 낮잠
    //   · 그날 첫 잠: 3시간 넘게 잤거나 저녁·새벽(오후 8시~오전 9시)에 잠들었으면 → 밤잠, 아니면 낮잠
    function sleepWakeUp(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      if (!sleepLive || cloudWriteBlocked()) return;
      triggerHaptic();
      const a = sleepLive.start, b = sleepNow().getTime();
      sleepLive = null; saveSleepLive();
      if (b - a < 10 * 60000) { showToast('10분이 안 돼서 적지 않았어요'); renderSleepNow(); return; }
      if (b - a > 16 * 3600000) { // 깨기를 잊은 것
        showToast('잠든 때부터 16시간이 넘었어요. 시계로 맞춰 주세요');
        if (!sleepEdit) openSleepModal(localDateKey(new Date(b))); else { loadSleepEdit(localDateKey(new Date(b))); renderSleepModal(); }
        return;
      }
      const res = sleepAddChunk(a, b);
      try { renderActivityData(); } catch (_) {}
      showToast(res.kind === 'nap' ? `깼어요 ☀ · 낮잠 ${formatSleepMin(res.min)}` : `깼어요 ☀ · 잠 ${formatSleepMin(res.total)}`);
      if (sleepEdit) { loadSleepEdit(res.key); renderSleepModal(); }
    }
    // 1.2.14 (사용자 12.1 "그러다 자동으로 낮잠 입력되고"): 고친 것
    //   · 밤에 자다가 자정 전에 깨면 그 잠이 '어제 칸의 낮잠'이 되고, 자정 넘어 다시 잔 것은 따로 밤잠이 되던 것 →
    //     저녁(오후 8시 뒤)에 잠든 잠은 '다음 날 아침에 깰 잠'의 칸에 넣는다 (밤잠은 깬 날 칸에 적는다는 원래 약속)
    //   · 깬 뒤 3시간 넘게 깨어 있다 새벽에 다시 자면 낮잠이 되던 것 → 낮 12시 전에 다시 잠들면 6시간까지는 '밤중에 깬 때'로 이어 붙임
    //   · 시계로 적어 둔 밤잠 안에서 '잘게요'를 누르면 낮잠이 되던 것 → 밤잠과 겹치면 밤잠을 넓힌다
    const SLEEP_REJOIN_MS = 6 * 3600000;
    function sleepAddChunk(a, b) {
      const hA = new Date(a).getHours(), hB = new Date(b).getHours();
      const nightish = (b - a >= 3 * 3600000 || hA >= 20 || hA < 9);
      const kd = new Date(b); if (hB >= 18 && nightish) kd.setDate(kd.getDate() + 1); // 저녁에 끝난 밤잠은 내일 아침 칸
      const key = localDateKey(kd), k0 = parseLocalDate(key).getTime();
      const absOf = (m) => k0 + (m >= 18 * 60 ? m - 1440 : m) * 60000; // 그 칸의 시각: 오후 6시 뒤는 전날 저녁
      const rec = sleepLog[key];
      let segs = rec && Array.isArray(rec.segs) ? rec.segs.map(x => ({ kind: x.kind, start: x.start, end: x.end })) : [];
      // 1.2.14 (사용자 12.3 "자동으로 잠을 재었어.. 10시반부터 4시까지.. 30분 있다 잠들 때 잠자기를 눌러버리니 리셋되어 버리더군.. 그냥 이어서 자는 걸로 해야"):
      // 그날 직접 적은 잠이 없고 자동으로 잰 밤잠이 있으면, 그것을 바탕으로 이어 붙인다 (예전엔 새 잠만 남아 자동으로 잰 밤잠이 사라짐)
      if (!rec) { const au = sleepAutoSegs(key); if (au) segs = au; }
      const sMin = sleepMinOf(a), eMin = sleepMinOf(b);
      const night = segs.find(x => x.kind === 'night');
      let kind;
      if (night) {
        const nS = absOf(night.start), nE = absOf(night.end) < nS ? absOf(night.end) + 86400000 : absOf(night.end);
        const gap = a - nE;
        if (a < nE && b > nS) { // 적어 둔 밤잠과 겹침 → 밤잠을 넓힌다
          if (a < nS) night.start = sMin;
          if (b > nE) night.end = eMin;
          kind = 'night';
        } else if (gap >= 0 && gap <= SLEEP_REJOIN_MS && !(hA >= 12 && hA < 18)) {
          if (gap >= 60000) segs.push({ kind: 'wake', start: night.end, end: sMin });
          night.end = eMin; kind = 'night';
        } else { segs.push({ kind: 'nap', start: sMin, end: eMin }); kind = 'nap'; }
      } else {
        kind = nightish ? 'night' : 'nap';
        segs.push({ kind, start: sMin, end: eMin });
      }
      const sm = sleepSummary(segs);
      cloudUnmarkRemoved('lifeguard_sleep_log', key);
      sleepLog[key] = { mode: 'time', src: 'live', segs, sleep_min: sm.night + sm.nap, nap_min: sm.nap, wake_count: sm.wakes };
      saveSleepLog();
      return { key, kind, min: Math.round((b - a) / 60000), total: sm.night + sm.nap };
    }
    function sleepToggleLive() { if (sleepLive) sleepWakeUp(); else sleepGoToBed(); }
    function sleepCancelLive(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      if (!sleepLive) return;
      if (cloudWriteBlocked()) return; // 1.2.12
      triggerHaptic();
      sleepLive = null; saveSleepLive();
      showToast("'잘게요'를 지웠어요");
      renderSleepNow();
    }
    // 시계 위 단추 칸: 시간과 상태에 따라 바뀐다
    function renderSleepNow() {
      const box = document.getElementById('sleepNowCard');
      if (!box) return;
      const now = sleepNow();
      const nowText = sleepClock(now.getTime());
      const btn = (cls, text, fn) => `<button type="button" class="sl-now-btn ${cls}" onclick="${fn}(event)">${text}</button>`;
      let html = '';
      if (sleepLive) {
        html = `<div class="sl-now dark"><div class="t">${sleepClock(sleepLive.start)}부터 자는 중 · 지금 ${nowText}</div><div class="q">깼나요?</div>
          <div class="row">${btn('sun', '☀ 깼어요', 'sleepWakeUp')}</div>
          <div class="t" style="margin-top:12px;">깼다가 다시 잘 때도 '잘게요'</div>
          <button type="button" class="sl-now-undo" onclick="sleepCancelLive(event)">잘못 눌렀어요</button></div>`;
      } else {
        const ev = sleepIsEvening();
        const rec = sleepLog[localDateKey(now)];
        const morning = !ev && rec && rec.src === 'live' && sleepEdit && sleepEdit.date === localDateKey(now) && !sleepEdit.dirty;
        html = `<div class="sl-now ${ev ? 'dark' : ''}"><div class="t">${morning ? '눌러서 적은 잠이에요. 다르면 시계에서 고쳐요.' : '지금 ' + nowText}</div><div class="q">${ev ? '이제 자러 가나요?' : (morning ? '☀ 좋은 하루예요' : '잠들 때 눌러요')}</div>
          <div class="row">${btn('moon', '🌙 지금 잘게요', 'sleepGoToBed')}</div>
          <div class="t" style="margin-top:10px;">첫 화면 위 가운데를 꾹 눌러도 돼요</div></div>`;
      }
      box.innerHTML = html;
      // 자는 중에는 시계를 숨긴다 (밤에 눈부시지 않게, 아직 그릴 것도 없음)
      const main = document.getElementById('sleepMainCard'); if (main) main.style.display = sleepLive ? 'none' : '';
      const m = document.getElementById('sleepModal');
      if (m) { if (sleepLive) { m.style.setProperty('--sl-bg', '#101415'); m.style.setProperty('--sl-ink', '#e6eeee'); m.style.setProperty('--sl-soft', 'rgba(158,192,196,0.14)'); } else applySleepTheme(); }
      const autoC = document.getElementById('sleepAutoCard'); if (autoC && sleepLive) autoC.style.display = 'none';
      const tag = document.getElementById('sleepSrcTag');
      if (tag && sleepEdit) {
        const r = sleepLog[sleepEdit.date];
        const t = r && r.src === 'live' && !sleepEdit.dirty ? '🌙 눌러서 적음' : (sleepEdit.saved || sleepEdit.dirty) ? '✋ 직접 적음' : (sleepEdit.fromAuto ? '📱 자동' : '');
        tag.textContent = t; tag.style.display = t ? 'inline-block' : 'none';
      }
    }
    // 첫 화면 위 가운데 꾹 누르기 (1.2.11, 사용자 결정 ①): 1초 동안 원이 차오르고, 다 차면 진동과 함께
    //   안 자면 '잘게요', 자는 중이면 '깼어요' (낮이고 밤이고 같음, 사용자 결정)
    //   중간에 떼거나 손가락이 움직이면 없던 일 (그냥 누른 것으로)
    let sleepHoldFired = false;
    (function bindSleepHold() {
      const btn = document.getElementById('sleepEntryBtn'), ring = document.getElementById('sleepHoldRing'), arc = document.getElementById('sleepHoldArc');
      if (!btn || !ring || !arc) return;
      const FULL = 119.4, HOLD_MS = 1000;
      let timer = null, x0 = 0, y0 = 0;
      const reset = () => {
        clearTimeout(timer); timer = null;
        arc.style.transition = 'none'; arc.style.strokeDashoffset = String(FULL);
        ring.style.opacity = '0';
      };
      btn.addEventListener('pointerdown', (ev) => {
        if (ev.button > 0) return;
        x0 = ev.clientX; y0 = ev.clientY;
        reset();
        timer = setTimeout(() => { // 0.2초 뒤부터 원을 보인다 (그냥 톡 누를 때는 안 보이게)
          ring.style.opacity = '1';
          const icon = document.getElementById('sleepEntryIcon'); if (icon) icon.style.opacity = '0.6';
          void arc.getBoundingClientRect();
          arc.style.transition = `stroke-dashoffset ${HOLD_MS - 200}ms linear`; arc.style.strokeDashoffset = '0';
          timer = setTimeout(() => { timer = null; sleepHoldFired = true; finishSleepHold(); setTimeout(reset, 250); }, HOLD_MS - 200);
        }, 200);
      });
      btn.addEventListener('pointermove', (ev) => { if (timer && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 12) reset(); });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => btn.addEventListener(n, () => { if (timer) reset(); }));
    })();
    function finishSleepHold() {
      // 1.2.12: 진동을 끈 사람에게는 울리지 않고, 두 번 울림이 바로 뒤 진동에 끊기지 않게 하나만
      if (isHapticEnabled) {
        let done = false;
        try { if (!window.AndroidBridge && navigator.vibrate) done = navigator.vibrate([18, 60, 18]); } catch (_) {}
        if (!done) triggerHaptic();
      }
      hideSleepEntry();
      sleepToggleLive(); // 낮이고 밤이고: 안 자면 잘게요, 자는 중이면 깼어요 (사용자 결정)
    }

    // 첫 화면 위 가운데: 자는 중이면 달 그림이 옅게 남아 '재는 중'임을 알린다
    function updateSleepEntryLive() {
      const icon = document.getElementById('sleepEntryIcon');
      if (!icon) return;
      icon.dataset.live = sleepLive ? '1' : '';
      if (icon.dataset.shown !== '1') icon.style.opacity = sleepLive ? '0.28' : '0';
    }
    setInterval(() => { if (document.getElementById('sleepModal')?.style.display === 'block') renderSleepNow(); }, 30000);
    try { updateSleepEntryLive(); } catch (_) {}

    // ── 자동으로 재기 (안드로이드 앱만): 오후 6시~낮 12시 화면이 꺼져 있던 때를 잠으로 짐작 ──
    function hasSleepAutoBridge() {
      return !!(window.AndroidBridge && typeof window.AndroidBridge.estimateSleep === 'function');
    }
    function sleepAutoAllowed() {
      try { return window.AndroidBridge.sleepAutoAllowed() === true; } catch (_) { return false; }
    }
    function toggleSleepAuto(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      if (!hasSleepAutoBridge()) return;
      triggerHaptic();
      if (sleepAutoOn) {
        // 끄면 더 재지 않는다. 1.3.0: 이미 잰 값은 DB에 담긴 기록이라 남긴다 (예전엔 함께 지웠음)
        sleepAutoOn = false;
        saveSleepLog();
        renderSleepModal(); renderActivityData();
        return;
      }
      if (sleepAutoAllowed()) {
        sleepAutoOn = true; saveSleepLog();
        requestSleepEstimate(true);
        renderSleepModal();
      } else {
        sleepAutoPending = true;
        showToast("목록에서 Life Guard를 찾아 켜 주세요");
        try { window.AndroidBridge.openUsageAccess(); } catch (_) {}
      }
    }
    // '사용 기록 접근' 설정에서 돌아왔을 때
    function checkSleepAutoReturn() {
      if (!sleepAutoPending) return false;
      sleepAutoPending = false;
      if (sleepAutoAllowed()) {
        sleepAutoOn = true; saveSleepLog();
        requestSleepEstimate(true);
        showToast('자동으로 재기를 켰어요');
      }
      if (sleepEdit) renderSleepModal();
      return true;
    }
    function requestSleepEstimate(force) {
      if (!sleepAutoOn || !hasSleepAutoBridge()) return;
      const now = Date.now();
      if (!force && now - sleepAutoLastAt < 60000) return;
      sleepAutoLastAt = now;
      const from = Math.max(getActivitySyncFrom(), now - 10 * 86400000);
      try { window.AndroidBridge.estimateSleep(String(from)); } catch (_) {}
    }
    // 네이티브가 다 재고 부른다. { ok, allowed, days: [{ date, start, end, sleep_min, wake_count, wakes }] }
    window.onSleepEstimate = function(result) {
      try {
        const r = typeof result === 'string' ? JSON.parse(result) : result;
        if (!r || !r.ok) return;
        if (r.allowed === false) {
          // 설정에서 허락을 거두었다 → 더 재지 않는다 (1.3.0: 이미 잰 값은 남김)
          sleepAutoOn = false;
          saveSleepLog();
          if (sleepEdit) renderSleepModal();
          renderActivityData();
          return;
        }
        const num = (v) => (typeof v === 'number' && isFinite(v) && v >= 0) ? Math.round(v) : null;
        (r.days || []).forEach(d => {
          if (!d || typeof d.date !== 'string' || num(d.sleep_min) === null) return;
          sleepAuto[d.date] = { sleep_min: num(d.sleep_min), wake_count: num(d.wake_count), start: num(d.start), end: num(d.end),
            wakes: Array.isArray(d.wakes) ? d.wakes.filter(w => Array.isArray(w) && w.length === 2) : [] };
        });
        // 1.3.0: 60일 지난 것을 버리던 것은 없앰 — DB에 담긴 기록이라 다른 기록처럼 진료 완료(clearSleepLog) 때 비운다
        saveSleepLog();
        // 창이 열려 있고 아직 손대지 않았으면 새로 잰 것으로 채운다
        if (sleepEdit && !sleepEdit.dirty && !sleepEdit.saved) { loadSleepEdit(sleepEdit.date); renderSleepModal(); }
        renderActivityData();
      } catch (err) {
        console.warn('onSleepEstimate error:', err);
      }
    };

    // 함께 보는 기록에 쓸 그날 잠: 직접 적은 것 → 워치(Health Connect) → 자동으로 잰 것
    function sleepForDate(key, hc) {
      const m = sleepLog[key];
      if (m && typeof m.sleep_min === 'number') return { sleep_min: m.sleep_min, nap_min: m.nap_min || 0, wake_count: (typeof m.wake_count === 'number') ? m.wake_count : null, src: 'manual',
        segs: Array.isArray(m.segs) && m.segs.length ? m.segs : null };
      if (hc && hc.sleep_min !== null && hc.sleep_min !== undefined) return { sleep_min: hc.sleep_min, nap_min: hc.nap_min, wake_count: hc.wake_count, src: 'watch' };
      const a = sleepAuto[key] || null; // 1.3.0: 스위치와 상관없이 (DB에서 온 것도)
      if (a && typeof a.sleep_min === 'number') return { sleep_min: a.sleep_min, nap_min: 0, wake_count: a.wake_count, src: 'auto', start: a.start, end: a.end, segs: sleepAutoSegs(key) };
      return null;
    }
    // 자동으로 잰 그날 밤잠을 조각으로 (밤잠 + 밤중에 깬 때). 시각이 없으면 null
    function sleepAutoSegs(key) {
      const a = sleepAuto[key] || null; // 1.3.0: 스위치와 상관없이 (DB에서 온 것도)
      if (!a || !a.start || !a.end) return null;
      const segs = [{ kind: 'night', start: sleepMinOfDay(a.start), end: sleepMinOfDay(a.end) }];
      (a.wakes || []).forEach(w => { if (Array.isArray(w) && w.length === 2) segs.push({ kind: 'wake', start: sleepMinOfDay(w[0]), end: sleepMinOfDay(w[1]) }); });
      return segs;
    }
    // 기간 안 날마다 { date, sleep_min, nap_min, wake_count, steps, src }
    function reportActivityDays() {
      const { d1, diffDays } = getReportRange();
      const hcBy = new Map(activityDaily.map(d => [d.date, d]));
      const useHc = isActivityEnabled && hasActivityBridge();
      const out = [];
      for (let i = 0; i < diffDays; i++) {
        const d = new Date(d1); d.setDate(d1.getDate() + i);
        const key = localDateKey(d);
        const hc = useHc ? hcBy.get(key) : null;
        const sl = sleepEnabled ? sleepForDate(key, hc && activityGranted.sleep ? hc : null) : null; // 잠 기록을 끄면 잠은 빼고 걸음만
        out.push({ date: key, sleep_min: sl ? sl.sleep_min : null, nap_min: sl ? sl.nap_min : null, wake_count: sl ? sl.wake_count : null,
          src: sl ? sl.src : null, start: sl ? sl.start : null, end: sl ? sl.end : null, segs: sl ? (sl.segs || null) : null, steps: hc && activityGranted.steps ? hc.steps : null });
      }
      return out;
    }
