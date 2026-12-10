// 라이프가드 13-spectrum.js — 1.3.0 (사용자 12.5 "이젠 코드 파일 나누어도 될 것 같음")에 index.html의 큰 스크립트에서 그대로 떼어 냄.
// 모든 js 파일은 한 이름 공간(전역)을 함께 쓴다. index.html에 적힌 순서대로 불러야 한다. 지도: docs/CODE_MAP.md
    // 🧪 기분 스펙트럼 (사용자 11.23: "막대 색으로, 가로는 시간 · 색은 기분. A와 C를 설정 상세 아래 단추로, 확대도, 함께 보기처럼 잠·걸음도")
    // 칠하는 방식 (사용자 11.23: "아침에 파랑 하나 적으면 그날은 쭉 파랑으로 봐야 하나?" → 넷을 견줘 봄)
    // fade 다음 기록까지 · 4시간 뒤 옅게 / gap 4시간만 칠하고 비움 / sleep 잠들 때까지만 · 4시간 뒤 옅게 / short 적은 때 앞뒤 1시간 반만
    let specMode = 'gap';
    const SPEC_MODES = [['gap', '① 4시간만'], ['sleep', '② 잠들 때까지'], ['short', '③ 적은 때만'], ['fade', '이어 칠하기']];
    const SPEC_NOTES = {
      gap: '기분을 적은 뒤 <b>4시간만</b> 그 색으로 칠해요. 그 뒤는 적지 않아 모르니까 비워 둬요.',
      sleep: '기분을 적은 때부터 <b>그날 잠들 때까지</b> 칠해요. 4시간이 지나면 옅게.',
      short: '기분을 <b>적은 때 앞뒤 1시간 반</b>만 칠해요. 기록이 촘촘한 날이 꽉 차 보여요.',
      fade: '기분을 적은 때부터 <b>다음에 적을 때까지</b> 칠해요. 4시간이 지나면 옅게.'
    };
    const SPEC_FADE_H = 4, SPEC_SHORT_H = 1.5;
    const SPEC_WAKE = '#D99A6C';
    let specForceLight = false; // 보내기 사진을 그리는 동안만 true (받는 쪽 폰에서 읽기 좋게 늘 밝은 바탕)
    function specTheme() {
      const dark = !specForceLight && getEffectiveTheme(currentTheme) === 'dark';
      const neutral = !specForceLight && getEffectiveTheme(currentTheme) === 'neutral';
      return dark ? { dark, bg: '#141718', card: '#1e2223', ink: '#e8eeee', muted: 'rgba(255,255,255,.55)', accent: '#9ec0c4', soft: 'rgba(158,192,196,.14)', grid: 'rgba(255,255,255,.12)', empty: 'rgba(255,255,255,.06)', sleep: '#6f7779', sleepC: '#6f7779' }
        : { dark, bg: neutral ? '#ecefea' : '#fbfcfc', card: '#ffffff', ink: '#3b4547', muted: '#7b8789', accent: neutral ? '#455a5c' : '#597075', soft: 'rgba(89,112,117,.10)', grid: '#dfe5e6', empty: '#eef1f1', sleep: '#c5cbcd', sleepC: '#c5cbcd' } // 잠 색 (사용자 11.24·11.25 "옅은 회색"): A·C·C 세로·범례 모두 이 한 색;
    }
    function specApplyTheme() {
      const t = specTheme();
      ['specModal', 'specZoomModal', 'specScrollModal'].forEach(id => { const m = document.getElementById(id); if (!m) return;
        m.style.setProperty('--spec-bg', t.bg); m.style.setProperty('--spec-card', t.card); m.style.setProperty('--spec-ink', t.ink);
        m.style.setProperty('--spec-muted', t.muted); m.style.setProperty('--spec-accent', t.accent); m.style.setProperty('--spec-soft', t.soft); });
      const box = document.getElementById('specModes');
      // 사용자 11.23 "1번으로 하자": ① 4시간만으로 정함 → 고르는 단추는 숨김 (다른 방식 코드는 남겨 둠)
      if (box) box.style.display = 'none';
      if (false) box.innerHTML = SPEC_MODES.map(([k, lab]) => `<button type="button" onclick="specSetMode('${k}', event)" style="font-size:11.5px;font-weight:700;padding:5px 10px;border-radius:999px;${k === specMode ? `background:${t.accent};color:${t.dark ? '#141718' : '#fff'}` : `background:${t.soft};color:${t.accent}`}">${lab}</button>`).join('');
      const note = document.getElementById('specNote'); if (note) note.innerHTML = SPEC_NOTES[specMode];
    }
    function openSpectrum(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      triggerHaptic();
      const m = document.getElementById('specModal'); if (!m) return;
      specApplyTheme(); m.style.display = 'block';
      specPinchReset(m, document.getElementById('specInner'));
      specRange = 'cur'; specRenderRange(); // 1.2.13: 열 때는 늘 이번 진료부터 (길게 본 것을 기억하지 않는다 — 되새김 막기)
      specRenderAll(); syncBackState();
    }
    // ── 기간: 이번 진료 · 3개월 · 1년 · 전부 (1.2.13, 사용자 11.27 "지나간 기록과 합쳐서 보고 싶으면?" → 가: 스펙트럼 안에서) ──
    // 지난 진료들의 기록(DB)을 지금 기록에 잠깐 이어 붙여 그린 뒤 되돌린다. 기분·잠만 (말씀은 꺼내지 않음), 평균·점수 없음.
    let specRange = 'cur';
    const SPEC_RANGES = [['cur', '이번 진료'], ['3m', '3개월'], ['1y', '1년'], ['all', '전부']];
    let specVisits = new Set(); // 진료일들 (그림에 진료 구분선)
    function specArchives() { return (typeof cloud !== 'undefined' && cloud.archData) || []; }
    function specRenderRange() {
      const box = document.getElementById('specRange'); if (!box) return;
      if (!specArchives().length) { box.style.display = 'none'; return; } // 지난 기록이 없으면 단추도 없다
      const t = specTheme();
      box.style.display = 'flex';
      box.innerHTML = SPEC_RANGES.map(([k, lab]) => `<button type="button" onclick="specSetRange('${k}', event)" style="flex:1;font-size:12px;font-weight:700;padding:7px 0;border-radius:999px;${k === specRange ? `background:${t.accent};color:${t.dark ? '#141718' : '#fff'}` : `background:${t.soft};color:${t.accent}`}">${lab}</button>`).join('');
      const mt = document.getElementById('specMTitle'); if (mt) mt.textContent = specRange === 'cur' ? '📅 달력 · 지난 진료부터 오늘까지' : '📅 달력';
    }
    function specSetRange(k, e) {
      if (e && e.stopPropagation) e.stopPropagation();
      triggerHaptic(); specRange = k; specRenderRange(); specRenderAll();
      const m = document.getElementById('specModal'); if (m) m.scrollTop = 0;
    }
    // fn을 고른 기간의 기록으로 그린다. 그리는 동안만 바꿔 끼우고 꼭 되돌린다 (저장하지 않음)
    function specWithRange(fn) {
      const keyOf = (d) => localDateKey(d);
      if (specRange === 'cur' || !specArchives().length) { specVisits = new Set([lastVisitDate]); return fn(); }
      const save = { moodRecords, sleepLog, sleepAuto, drinkLog, activityDaily, lastVisitDate };
      try {
        const arch = specArchives().slice().sort((a, b) => a.id < b.id ? -1 : 1); // 오래된 것부터 (뒤의 것이 덮음)
        const parse = (v, def) => { try { const o = JSON.parse(v || 'null'); return o == null ? def : o; } catch (_) { return def; } };
        const seen = new Set(), moods = [];
        arch.map(a => parse(a.data.lifeguard_mood_records, [])).concat([moodRecords || []]).forEach(list => (list || []).forEach(m => {
          if (!m || !m.time || seen.has(m.time)) return; seen.add(m.time); moods.push(m);
        }));
        const slog = {}; arch.forEach(a => Object.assign(slog, parse(a.data.lifeguard_sleep_log, {}))); Object.assign(slog, sleepLog || {});
        const sauto = {}; arch.forEach(a => Object.assign(sauto, parse(a.data.lifeguard_sleep_auto_days, {}))); Object.assign(sauto, sleepAuto || {}); // 1.3.0: 자동으로 잰 잠도 보관함에서
        const drk = {}; arch.forEach(a => Object.assign(drk, parse(a.data.lifeguard_drink_log, {}))); Object.assign(drk, drinkLog || {}); // 1.3.1: 술 마신 날도 보관함에서
        const act = new Map(); arch.forEach(a => parse(a.data.lifeguard_activity_daily, []).forEach(d => { if (d && d.date) act.set(d.date, d); })); (activityDaily || []).forEach(d => act.set(d.date, d));
        const visits = new Set([lastVisitDate]);
        arch.forEach(a => { const v = String(a.to || ''); if (/^\d{8}$/.test(v)) visits.add(`${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}`); });
        // 시작 날: 3개월·1년은 그만큼 앞, 전부는 가장 오래된 기록 (기록이 그보다 늦게 시작하면 기록부터)
        const today = new Date(); today.setHours(0, 0, 0, 0);
        const times = moods.map(m => new Date(m.time).getTime()).filter(x => !isNaN(x));
        Object.keys(slog).concat(Object.keys(sauto), Array.from(act.keys())).forEach(k => { const d = parseLocalDate(k); if (d) times.push(d.getTime()); });
        const earliest = times.length ? Math.min(...times) : today.getTime();
        const back = { '3m': 91, '1y': 365 }[specRange];
        let start = new Date(Math.max(earliest, back ? today.getTime() - (back - 1) * 86400000 : earliest)); start.setHours(0, 0, 0, 0);
        moodRecords = moods; sleepLog = slog; sleepAuto = sauto; drinkLog = drk; activityDaily = Array.from(act.values()); lastVisitDate = keyOf(start);
        specVisits = visits;
        return fn();
      } finally {
        moodRecords = save.moodRecords; sleepLog = save.sleepLog; sleepAuto = save.sleepAuto; drinkLog = save.drinkLog; activityDaily = save.activityDaily; lastVisitDate = save.lastVisitDate;
      }
    }
    function specLong() { return specRange !== 'cur'; }
    function specClose(e) { if (e && e.stopPropagation) e.stopPropagation(); const m = document.getElementById('specModal'); if (m) m.style.display = 'none'; syncBackState(); }
    function specSetMode(k, e) { if (e && e.stopPropagation) e.stopPropagation(); triggerHaptic(); specMode = k; specApplyTheme(); specRenderAll(); }
    // 자료: 기간 · 기분 조각(적은 때 → 다음 적은 때) · 잠 조각(실제 시각) · 걸음
    // 기분 조각들에서 잠(밤잠·낮잠) 시간을 도려낸다. 기록 시각(t)이 잠 안이면 그 잠은 t부터 30분만 비워 둔다
    const SPEC_AWAKE_IN_SLEEP_MS = 30 * 60000;
    function specCutSleep(moods, sleeps) {
      const sl = sleeps.filter(x => x.k !== 'wake');
      const out = [];
      moods.forEach(m => {
        let pieces = [[m.a, m.b]];
        sl.flatMap(z => (m.t != null && z.a <= m.t && m.t < z.b) ? [{ a: z.a, b: m.t }, { a: m.t + SPEC_AWAKE_IN_SLEEP_MS, b: z.b }].filter(x => x.b > x.a) : [z]).forEach(z => {
          pieces = pieces.flatMap(([a, b]) => (z.b <= a || z.a >= b) ? [[a, b]] : [[a, Math.min(b, z.a)], [Math.max(a, z.b), b]].filter(([x, y]) => y > x));
        });
        pieces.forEach(([a, b]) => out.push(Object.assign({}, m, { a, b })));
      });
      return out;
    }
    function specData() {
      const { d1, diffDays } = getReportRange();
      const T0 = d1.getTime(), T1 = T0 + diffDays * 86400000, now = Date.now();
      const recs = (moodRecords || []).map(m => ({ t: new Date(m && m.time || '').getTime(), s: [2, 1, 0, -1, -2].includes(m && m.score) ? m.score : 0 }))
        .filter(r => !isNaN(r.t) && r.t >= T0 && r.t < T1).sort((a, b) => a.t - b.t);
      const days = reportActivityDays();
      const sleeps = [];
      const rel = (m) => ((m - 18 * 60) % 1440 + 1440) % 1440;
      days.forEach(d => {
        if (!d.segs || !d.segs.length) return;
        const base = parseLocalDate(d.date); base.setDate(base.getDate() - 1); base.setHours(18, 0, 0, 0);
        d.segs.forEach(x => { const a = rel(x.start); let b = rel(x.end); if (b <= a) b = Math.min(1440, a + sleepDur(x));
          sleeps.push({ a: base.getTime() + a * 60000, b: base.getTime() + b * 60000, k: x.kind }); });
      });
      const H = 3600000, moods = [];
      const sleepStarts = sleeps.filter(x => x.k !== 'wake').map(x => x.a).sort((a, b) => a - b);
      recs.forEach((r, i) => {
        const next = Math.min(i + 1 < recs.length ? recs[i + 1].t : Math.min(now, T1), T1);
        if (next <= r.t) return;
        if (specMode === 'short') {
          const prev = i > 0 ? recs[i - 1].t : -Infinity;
          const a = Math.max(r.t - SPEC_SHORT_H * H, (prev + r.t) / 2, T0);
          const b = Math.min(r.t + SPEC_SHORT_H * H, i + 1 < recs.length ? (r.t + recs[i + 1].t) / 2 : Math.min(now, T1));
          if (b > a) moods.push({ a, b, s: r.s, o: 1 });
          return;
        }
        let end = next;
        if (specMode === 'gap') end = Math.min(end, r.t + SPEC_FADE_H * H);
        if (specMode === 'sleep') { const sl = sleepStarts.find(x => x > r.t); if (sl) end = Math.min(end, sl); }
        const fadeAt = Math.min(end, r.t + SPEC_FADE_H * H);
        moods.push({ a: r.t, b: fadeAt, s: r.s, o: 1, t: r.t });
        if (fadeAt < end) moods.push({ a: fadeAt, b: end, s: r.s, o: 0.28, t: r.t });
      });
      // 1.2.12 (사용자 11.24 "잠잔 시간은 기분 기록이 나오면 안 되지 않나?"): 잔 시간(밤잠·낮잠)은 기분 띠에서 뺀다.
      // 다만 잔 시간 안에 기분을 적었다면 그때는 잠깐 깨어 있었던 것이니, 적은 때부터 30분만 남긴다.
      const awake = specCutSleep(moods, sleeps);
      const drawDays = getReportRange().drawDays, TE = T0 + drawDays * 86400000; // 1.2.13: 그림 폭(7일 칸)
      return { d1, diffDays, drawDays, T0, T1, TE, moods: awake, sleeps, days, recs };
    }
    function specMk(svg) { const NS = 'http://www.w3.org/2000/svg'; return (tag, at, p) => { const el = document.createElementNS(NS, tag); for (const k in at) el.setAttribute(k, String(at[k])); (p || svg).appendChild(el); return el; }; }
    const specMD = (d1, i) => { const d = new Date(d1); d.setDate(d1.getDate() + i); return `${d.getMonth() + 1}.${d.getDate()}`; };
    // A: 가로 = 시간(진료일 → 오늘). 기분 띠 · 잠 줄(잔 때·깬 때·낮잠) · 걸음 막대가 같은 시간 축
    function specDrawA(svg, W, big) {
      const D = specData(), t = specTheme(), mk = specMk(svg);
      svg.textContent = '';
      const L = big ? 34 : 30, R = W - 6, w = R - L;
      // 1.2.12 (사용자 11.24 "세 그래프에서 깬 때·걸음은 삭제"): 기분 띠와 잠만
      const moodH = big ? 120 : 58, sleepH = big ? 34 : 18, gap = big ? 14 : 8, fs = big ? 10 : 8.5;
      const yM = 4, yS = yM + moodH + gap, yAx = yS + sleepH + 4, H = yAx + 16;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', big ? W : '100%'); if (big) svg.setAttribute('height', H);
      const X = (ms) => L + (ms - D.T0) / (D.TE - D.T0) * w;
      const lab = (y, txt) => { const e = mk('text', { x: L - 5, y, 'text-anchor': 'end', 'font-size': fs, fill: t.muted, 'font-weight': 700 }); e.textContent = txt; };
      // 기분
      const cp = mk('clipPath', { id: 'spA' + (big ? 'z' : '') }); mk('rect', { x: L, y: yM, width: w, height: moodH, rx: big ? 12 : 9 }, cp);
      const g = mk('g', { 'clip-path': `url(#spA${big ? 'z' : ''})` });
      const wPast = Math.min(w, X(D.T1) - L); // 1.2.13: 아직 오지 않은 날은 바탕도 칠하지 않는다
      mk('rect', { x: L, y: yM, width: wPast, height: moodH, fill: t.empty }, g);
      D.moods.forEach(m => mk('rect', { x: X(m.a).toFixed(2), y: yM, width: Math.max(0.6, X(m.b) - X(m.a) + 0.3).toFixed(2), height: moodH, fill: moodColor(m.s, specForceLight), opacity: m.o }, g));
      if (big) D.recs.forEach(r => mk('line', { x1: X(r.t), x2: X(r.t), y1: yM + moodH - 7, y2: yM + moodH, stroke: t.dark ? '#141718' : '#fff', 'stroke-width': 1.2, opacity: .8 }, g));
      lab(yM + moodH / 2 + 3, '기분');
      // 잠
      mk('rect', { x: L, y: yS, width: wPast, height: sleepH, rx: 4, fill: t.empty });
      D.sleeps.filter(s => s.k !== 'wake').forEach(s => {
        const x1 = Math.max(L, X(s.a)), x2 = Math.min(R, X(s.b)); if (x2 <= x1) return;
        mk('rect', { x: x1, y: yS + (s.k === 'nap' ? sleepH * .25 : 0), width: x2 - x1, height: s.k === 'nap' ? sleepH * .5 : sleepH, rx: 2, fill: t.sleep, opacity: s.k === 'nap' ? .6 : 1 });
      });
      lab(yS + sleepH / 2 + 3, '잠');
      const dw = w / D.drawDays;
      if (D.drawDays > 31) { specLongTicksA(D, mk, t, L, dw, yM, yAx, fs); return D; } // 1.2.13: 3개월·1년·전부
      // 날짜 눈금
      const every = big ? 1 : Math.max(1, Math.ceil(D.drawDays / 7));
      for (let i = 0; i <= D.drawDays; i++) {
        const x = L + i * dw;
        mk('line', { x1: x, x2: x, y1: yM, y2: yAx, stroke: t.grid, 'stroke-width': .6, opacity: .7, 'stroke-dasharray': '2,3' });
        if (i < D.drawDays && i % every === 0) { const e = mk('text', { x: x + dw / 2, y: yAx + 11, 'text-anchor': 'middle', 'font-size': fs, fill: t.muted }); e.textContent = specMD(D.d1, i); }
      }
      return D;
    }
    // 긴 기간(1.2.13): 날마다 눈금 대신 달 첫날에 옅은 선과 'N월', 진료일에는 진한 선 (진료와 진료 사이가 보이게)
    function specDayIndex(D, key) { const d = parseLocalDate(key); return d ? Math.round((d - D.d1) / 86400000) : -1; }
    function specLongTicksA(D, mk, t, L, dw, yM, yAx, fs) {
      for (let i = 0; i < D.drawDays; i++) {
        const d = new Date(D.d1); d.setDate(D.d1.getDate() + i);
        if (d.getDate() !== 1 && !(i === 0 && d.getDate() <= 20)) continue; // 첫날 글자는 다음 달 1일과 겹치지 않을 때만
        const x = L + i * dw;
        mk('line', { x1: x, x2: x, y1: yM, y2: yAx, stroke: t.grid, 'stroke-width': .6, opacity: .7, 'stroke-dasharray': '2,3' });
        const e = mk('text', { x: x + 2, y: yAx + 11, 'text-anchor': 'start', 'font-size': fs, fill: t.muted }); e.textContent = (d.getMonth() + 1) + '월';
      }
      specVisits.forEach(k => { const i = specDayIndex(D, k); if (i <= 0 || i >= D.drawDays) return; const x = L + i * dw;
        mk('line', { x1: x, x2: x, y1: yM - 2, y2: yAx, stroke: t.accent, 'stroke-width': 1.2, opacity: .75 }); });
    }
    // C: 하루 한 줄. vertical이면 90도로 세움 (아래가 날짜, 왼쪽이 시각, 위가 0시)
    function specDrawC(svg, W, big, vertical) {
      const D = specData(), t = specTheme(), mk = specMk(svg);
      svg.textContent = '';
      const n = vertical ? D.drawDays : D.diffDays, fs = big ? 10 : 8.5, id = 'spC' + (vertical ? 'v' : 'h') + (big ? 'z' : '');
      let H, cell, afterCells = null; // cell(i, a, b) → 그날 i의 a~b시 칸 · afterCells: 칸을 다 그린 뒤 (진료 구분선)
      if (!vertical) {
        const long = n > 31; // 1.2.13: 3개월·1년·전부 — 하루 3px 줄로 촘촘히 (1년이면 약 1,100px)
        const L = long ? 40 : 34, R = W - 6, rowH = long ? (big ? 5 : 3) : (big ? 22 : 12), gap = long ? 0 : (big ? 5 : 3), y0 = 4;
        H = y0 + n * (rowH + gap) + 16;
        cell = (i, a, b) => ({ x: L + (R - L) * a / 24, y: y0 + i * (rowH + gap), w: (R - L) * (b - a) / 24, h: rowH });
        if (!long) for (let i = 0; i < n; i++) { const c = cell(i, 0, 24); const e = mk('text', { x: L - 5, y: c.y + rowH / 2 + fs * 0.35, 'text-anchor': 'end', 'font-size': fs, fill: t.muted }); e.textContent = specMD(D.d1, i); }
        else {
          for (let i = 0; i < n; i++) { const d = new Date(D.d1); d.setDate(D.d1.getDate() + i); if (d.getDate() !== 1 && !(i === 0 && d.getDate() <= 20)) continue; // 첫날 글자는 다음 달 1일과 겹치지 않을 때만
            const c = cell(i, 0, 24); const e = mk('text', { x: L - 5, y: c.y + fs * 0.8, 'text-anchor': 'end', 'font-size': fs, fill: t.muted }); e.textContent = (d.getMonth() + 1) + '월'; }
          afterCells = () => specVisits.forEach(k => { const i = specDayIndex(D, k); if (i <= 0 || i >= n) return; const c = cell(i, 0, 24);
            mk('line', { x1: L - 3, x2: R, y1: c.y, y2: c.y, stroke: t.accent, 'stroke-width': 1.2, opacity: .85 }); }); // 진료일 위에 가는 선 (칸을 다 그린 뒤)
        }
        [0, 6, 12, 18, 24].forEach(h => { const e = mk('text', { x: L + (R - L) * h / 24, y: H - 4, 'text-anchor': h === 0 ? 'start' : h === 24 ? 'end' : 'middle', 'font-size': fs, fill: t.muted }); e.textContent = h + '시'; });
      } else {
        const long = n > 31;
        const L = 26, T = 4, B = big ? 520 : 250, colGap = long ? 0 : (big ? 5 : 2);
        const full = long ? Math.max(big ? 4 : 0.3, (W - L - 4) / n) : Math.max(big ? 22 : 4, ((W - L - 4) - (n - 1) * colGap) / n);
        const colW = big ? full : Math.min(full, 12); // 1.2.13: 가로 C 줄과 같은 12 (확대 창은 그대로 넓게)
        const slot = full + colGap, off = (full - colW) / 2; // 가늘면 하루 칸 가운데에
        if (big) W = L + n * slot + 30;
        H = B + (big ? 24 : 20);
        cell = (i, a, b) => ({ x: L + i * slot + off, y: T + (B - T) * (24 - b) / 24, w: colW, h: (B - T) * (b - a) / 24 }); // 사용자: 0시가 아래, 24시가 꼭대기
        [0, 6, 12, 18, 24].forEach(h => { const e = mk('text', { x: L - 4, y: T + (B - T) * (24 - h) / 24 + 3, 'text-anchor': 'end', 'font-size': fs, fill: t.muted }); e.textContent = h + '시';
          if (big) { const r = mk('text', { x: W - 2, y: T + (B - T) * (24 - h) / 24 + 3, 'text-anchor': 'end', 'font-size': fs, fill: t.muted }); r.textContent = h + '시'; } }); // 확대하면 옆으로 밀려도 오른쪽에서 시각을 읽게
        if (!long) {
          const every = big ? 1 : Math.max(1, Math.ceil(n / 7));
          for (let i = 0; i < n; i += every) { const c = cell(i, 0, 0); const e = mk('text', { x: c.x + colW / 2, y: B + 13, 'text-anchor': 'middle', 'font-size': fs, fill: t.muted }); e.textContent = specMD(D.d1, i); }
        } else {
          for (let i = 0; i < n; i++) { const d = new Date(D.d1); d.setDate(D.d1.getDate() + i); if (d.getDate() !== 1 && !(i === 0 && d.getDate() <= 20)) continue; // 첫날 글자는 다음 달 1일과 겹치지 않을 때만
            const c = cell(i, 0, 0); const e = mk('text', { x: c.x, y: B + 13, 'text-anchor': 'start', 'font-size': fs, fill: t.muted }); e.textContent = (d.getMonth() + 1) + '월'; }
          afterCells = () => specVisits.forEach(k => { const i = specDayIndex(D, k); if (i <= 0 || i >= n) return; const c = cell(i, 0, 0);
            mk('line', { x1: c.x, x2: c.x, y1: T, y2: B + 3, stroke: t.accent, 'stroke-width': 1.2, opacity: .85 }); });
        }
      }
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', big ? W : '100%'); if (big) svg.setAttribute('height', H);
      const dayMs = 86400000;
      for (let i = 0; i < Math.min(n, D.diffDays); i++) { // 아직 오지 않은 날(세로 7일 칸)은 그리지 않는다
        const s0 = D.T0 + i * dayMs, s1 = s0 + dayMs, full = cell(i, 0, 24);
        const cp = mk('clipPath', { id: id + i }); mk('rect', { x: full.x, y: full.y, width: full.w, height: full.h, rx: big ? 5 : 3 }, cp);
        const g = mk('g', { 'clip-path': `url(#${id + i})` });
        mk('rect', { x: full.x, y: full.y, width: full.w, height: full.h, fill: t.empty }, g);
        const part = (a, b) => { a = Math.max(a, s0); b = Math.min(b, s1); return b > a ? cell(i, (a - s0) / 3600000, (b - s0) / 3600000) : null; };
        // 1.2.12: 잔 시간에는 기분이 없다 — 기분 조각은 이미 잔 시간을 뺐으므로(specCutSleep) 잠을 먼저 깔고 그 위에 기분 (깬 때·걸음은 1.2.12 사용자 결정으로 뺌).
        // 잠 안에서 적은 기분(잠깐 깼을 때)은 적은 때부터 30분만 잠 위에 보인다.
        D.sleeps.filter(sl => sl.k !== 'wake').forEach(sl => { const c = part(sl.a, sl.b); if (c) mk('rect', { x: c.x, y: c.y, width: c.w, height: c.h, fill: t.sleepC, opacity: sl.k === 'nap' ? .6 : 1 }, g); });
        D.moods.forEach(m => { const c = part(m.a, m.b); if (c) mk('rect', { x: c.x, y: c.y, width: c.w + (vertical ? 0 : .3), height: c.h + (vertical ? .3 : 0), fill: moodColor(m.s, specForceLight), opacity: m.o }, g); });
      }
      if (afterCells) afterCells();
    }
    // 걸음: 가로면 줄 오른쪽 끝에 짧은 막대, 세로면 칸 아래에 막대
    function specStepsSide(D, mk, t, at, size, edge, far, fs, vertical) {
      const vals = D.days.map(d => d.steps), mx = Math.max(10000, ...vals.filter(v => v != null));
      vals.forEach((v, i) => { if (v == null) return; const c = at(i), k = v / mx;
        if (!vertical) mk('rect', { x: edge + 4, y: c.y + size * .2, width: Math.max(1, (far - edge - 8) * k), height: size * .6, rx: 1.5, fill: t.accent, opacity: .55 });
        else mk('rect', { x: c.x + size * .15, y: edge + 4, width: size * .7, height: Math.max(1, (far - edge - 8) * k), rx: 1.5, fill: t.accent, opacity: .55 }); });
    }
    function specLegend(id, withSteps) {
      const t = specTheme(), el = document.getElementById(id); if (!el) return;
      const mood = [2, 1, 0, -1, -2].map(s => `<span><i style="background:${moodColor(s)};${moodEdge(moodColor(s)) ? 'box-shadow:inset 0 0 0 1px ' + moodEdge(moodColor(s)) : ''}"></i>${({ 2: '▲', 1: '△', 0: '○', '-1': '▽', '-2': '▼' })[s]}</span>`).join('');
      el.innerHTML = mood + `<span><i style="background:${t.sleep}"></i>잠</span>` + (withSteps ? `<span><i style="background:${t.accent};opacity:.6"></i>걸음</span>` : '');
    }
    // ── 시험판에서만: 달력 칸을 누르면 그날 적은 말씀 (사용자 12.7 "그래프랑 한줄메모를 이어서 보고 싶어.. 날짜를 터치하면 그날 작성한 메모를 볼 수 있게..
    //    없으면 그날 전후 메모를 볼 수 있게" → 시안 가 e01, "일단 이걸 실제 앱에 구현하지 말고.. 테스트 그래프들 중 2번째에 구현해줘")
    // 처음엔 제목에 🧪가 있는 시험판에서만 켰다가, 사용자 12.8 "이걸 본판 앱에도 넣어줘"로 본판·앱 모두 켬.
    // 말씀이 있는 날은 날짜 밑에 날짜 색 가는 밑줄(12.8, 처음엔 칸 오른쪽 위 주황 점), 누른 날은 테두리. 그래프 아래 칸에 그날 말씀만(12.8부터, 처음엔 없으면 앞뒤 날도 보였음).
    // 말씀은 지금 것 + 보관함(지난 진료)의 것. 적은 때(meta.at)가 없는 예전 말씀은 날짜를 몰라 빠진다.
    const SPEC_DRINK = '#d9a441'; // 1.3.1 술 마신 날 칸 바탕
    let specMemoSel = null; // 고른 날 'YYYY-MM-DD'
    const SPEC_MEMO_DOT = '#c98f58'; // 누른 날 테두리
    function specMemoAll() {
      const out = [], seen = new Set();
      const add = (notes, meta) => (Array.isArray(notes) ? notes : []).forEach(n => {
        const tx = String(n || '').trim(), m = meta && meta[tx], at = m && m.at ? new Date(m.at) : null;
        if (!tx || !at || isNaN(at.getTime())) return;
        const id = tx + '|' + at.toISOString(); if (seen.has(id)) return; seen.add(id);
        out.push({ tx, at, k: localDateKey(at), star: !!(m && m.star) });
      });
      const parse = (v, def) => { try { const o = typeof v === 'string' ? JSON.parse(v) : v; return o == null ? def : o; } catch (_) { return def; } };
      try { specArchives().forEach(a => add(parse(a.data && a.data.lifeguard_doctor_notes, []), parse(a.data && a.data.lifeguard_doctor_notes_meta, {}))); } catch (_) {}
      add(doctorNotes, doctorNoteMeta);
      return out.sort((a, b) => a.at - b.at);
    }
    function specMemoMarks(svg, mk, t, cells, cw, ch, fs, W) {
      const notes = specMemoAll(), has = new Set(notes.map(n => n.k));
      cells.forEach(c => {
        // 사용자 12.8 "주홍점 보단.. 날짜에 밑줄로 표기하면 좋겠음": 말씀 있는 날은 날짜 숫자 밑에 주황 밑줄
        // 12.8 이어서 "밑줄은 날짜와 같은 색이면 되고.. 그렇게 길고 두꺼울 필요가 없음": 날짜 글자 색·글자 폭만큼·가늘게
        if (has.has(c.k)) { const dt = parseLocalDate(c.k), uw = (dt.getDate() === 1 ? 2.1 : String(dt.getDate()).length * 0.6) * fs; mk('line', { x1: c.x + cw / 2 - uw / 2, x2: c.x + cw / 2 + uw / 2, y1: c.y + fs + 5, y2: c.y + fs + 5, stroke: dt.getDate() === 1 ? t.accent : t.ink, 'stroke-width': 1, 'stroke-linecap': 'round' }); }
        if (c.k === specMemoSel) mk('rect', { x: c.x + 1, y: c.y + 1, width: cw - 2, height: ch - 2, rx: 5, fill: 'none', stroke: SPEC_MEMO_DOT, 'stroke-width': 2 });
      });
      svg.style.cursor = 'pointer';
      svg.onclick = (e) => {
        const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, sx = vb.width / r.width;
        const px = (e.clientX - r.left) * sx, py = (e.clientY - r.top) * sx;
        const c = cells.find(c => px >= c.x && px < c.x + cw && py >= c.y && py < c.y + ch); if (!c) return;
        triggerHaptic();
        // 1.3.1 (사용자 12.10 "두번째 그래프 날짜를 누르면 창을 띄워서 크게 보이게하고.. 아래에 그날 메모 붙은걸 글자 키워서 보여줘"): 누르면 그날 창
        specMemoSel = c.k;
        specWithRange(() => specDrawMonth(svg, W, true));
        openSpecDay(c.k);
      };
      // 그래프 아래 칸 (알림표 앞)
      let box = document.getElementById('specMemoBox');
      if (!box) { box = document.createElement('div'); box.id = 'specMemoBox'; const leg = document.getElementById('specLegM2'); leg.parentNode.insertBefore(box, leg); }
      const md = (k) => { const d = parseLocalDate(k); return `${d.getMonth() + 1}/${d.getDate()} (${'일월화수목금토'[d.getDay()]})`; };
      const head = (txt) => `<div style="font-size:${fs}px;font-weight:800;color:${t.accent}">${txt}</div>`;
      const row = (n) => { const mood = specMemoMood(n.at); return `<div style="display:flex;gap:6px;align-items:flex-start;padding:7px 9px;border-radius:10px;background:${t.empty};margin-top:5px;font-size:${fs + 0.5}px;line-height:1.45;color:${t.ink}">`
        + `<span style="flex:1;word-break:break-all;${n.star ? 'font-weight:800' : ''}">${n.star ? '★ ' : ''}${escapeHtml(n.tx)}</span>`
        + `<span style="color:${t.muted};font-size:${fs - 2}px;white-space:nowrap;padding-top:2px">${mood === null ? '' : `<b style="color:${moodInk(moodColor(mood))}">${NOTE_MOOD_GLYPH[String(mood)]}</b> `}${n.at.getHours()}시</span></div>`; };
      box.style.cssText = `margin:8px 2px 4px;padding-top:9px;border-top:1px dashed ${t.grid}`;
      if (!specMemoSel) { box.innerHTML = `<div style="font-size:${fs - 1}px;color:${t.muted};text-align:center">날짜를 누르면 그날 적은 말씀이 나와요 · <u style="color:${t.ink}">밑줄</u> 친 날짜는 말씀 있는 날</div>`; return; }
      const day = notes.filter(n => n.k === specMemoSel);
      if (day.length) { box.innerHTML = head(`💬 ${md(specMemoSel)} 적은 말씀 ${day.length}개`) + day.map(row).join(''); return; }
      // 사용자 12.8 "3일이 아니라 당일 날짜 메모만 보여줘": 없는 날에 앞뒤 날 말씀을 보여 주던 것을 뺌
      box.innerHTML = head(`${md(specMemoSel)} · 이날 적은 말씀은 없어요`);
    }
    // ── 1.3.1 그날 크게: 두 번째 달력 칸을 누르면 뜨는 창. 위에 그날의 오르내림을 크게(가로 0시→24시, 높이 ▲~▼, 시각 눈금),
    //    아래에 그날 적은 말씀을 큰 글씨로(★·적을 때 기분·시각). ‹ ›로 앞뒤 날. 기간을 늘렸으면 보관함 기록도(specWithRange).
    let specDayKey = null;
    function openSpecDay(k, e) {
      if (e && e.stopPropagation) e.stopPropagation();
      specDayKey = k;
      const m = document.getElementById('specDaySheet'), box = document.getElementById('specDayBox'); if (!m || !box) return;
      try { specWithRange(() => specRenderDay(box, k)); } catch (err) { console.warn('specRenderDay', err); box.textContent = '그리지 못했어요: ' + (err && err.message || err); }
      m.style.display = 'flex';
      syncBackState();
    }
    function closeSpecDay(e) { if (e && e.stopPropagation) e.stopPropagation(); const m = document.getElementById('specDaySheet'); if (m) m.style.display = 'none'; syncBackState(); }
    function specDayMove(step, e) {
      if (e && e.stopPropagation) e.stopPropagation();
      if (!specDayKey) return;
      const d = parseLocalDate(specDayKey); d.setDate(d.getDate() + step);
      if (localDateKey(d) > localDateKey(new Date())) return;
      triggerHaptic();
      specMemoSel = localDateKey(d);
      try { specWithRange(() => specDrawMonth(document.getElementById('specM2'), Math.max(260, Math.round(document.getElementById('specM2').getBoundingClientRect().width || 340)), true)); } catch (_) {}
      openSpecDay(specMemoSel);
    }
    function specRenderDay(box, k) {
      const t = specTheme(), NS = 'http://www.w3.org/2000/svg';
      box.style.background = t.card; box.style.color = t.ink;
      box.style.boxShadow = '0 12px 40px rgba(0,0,0,.45)'; box.style.border = t.dark ? '1px solid rgba(255,255,255,.14)' : 'none'; // 흐린 바탕 위에서 창이 또렷하게
      const d = parseLocalDate(k), day0 = d.getTime(), isToday = k === localDateKey(new Date());
      const title = `${d.getMonth() + 1}월 ${d.getDate()}일 (${'일월화수목금토'[d.getDay()]})`;
      const recs = (moodRecords || []).map(m => ({ t: new Date(m && m.time || '').getTime(), s: [2, 1, 0, -1, -2].includes(m && m.score) ? m.score : 0 }))
        .filter(r => !isNaN(r.t) && r.t >= day0 && r.t < day0 + 86400000).sort((a, b) => a.t - b.t);
      const notes = specMemoAll().filter(n => n.k === k);
      const drink = drinkLog && drinkLog[k];
      // 사용자 12.10 폰 사진 "화면 깨짐": 좁은 폰에서 '날짜 · 오늘 + 닫기 ✕'가 한 줄을 넘쳐 닫기가 잘림 →
      //   닫기는 오른쪽 위 작은 ✕ 동그라미, 날짜 칸은 남은 폭 안에서 줄이고('오늘'은 날짜 아래 작은 글씨), 넘치면 글자를 줄인다
      const nav = (step, dis) => `<button type="button" onclick="specDayMove(${step}, event)" aria-label="${step < 0 ? '전날' : '다음 날'}" style="width:36px;height:40px;flex-shrink:0;border-radius:18px;font-size:24px;color:${t.muted};${dis ? 'opacity:.25;' : ''}">${step < 0 ? '‹' : '›'}</button>`;
      let html = `<div style="display:flex;align-items:center;gap:4px;margin-bottom:6px">`
        + `<div style="flex:1;min-width:0;display:flex;align-items:center;justify-content:center">${nav(-1)}<div style="min-width:0;text-align:center;line-height:1.2"><div id="specDayTitle" style="font-size:18px;font-weight:800;color:${t.accent};white-space:nowrap">${title}</div>${isToday ? `<div style="font-size:12px;font-weight:700;color:${t.muted}">오늘</div>` : ''}</div>${nav(1, isToday)}</div>`
        + `<button type="button" onclick="closeSpecDay(event)" aria-label="닫기" style="width:36px;height:36px;flex-shrink:0;border-radius:18px;font-size:16px;font-weight:800;background:${t.soft};color:${t.accent}">✕</button></div>`;
      if (drink) html += `<div style="font-size:14px;color:${t.muted};margin:0 4px 6px">🍺 이날 마신 술 · ${({ 1: '조금', 2: '보통', 3: '많이' })[drink]}</div>`;
      html += `<svg id="specDaySvg" style="display:block;width:100%"></svg>`;
      // 말씀 (큰 글씨)
      html += `<div style="margin-top:12px;padding-top:12px;border-top:1px dashed ${t.grid}">`;
      if (!notes.length) html += `<div style="font-size:16px;color:${t.muted};text-align:center;padding:6px 0">이날 적은 말씀은 없어요</div>`;
      else {
        html += `<div style="font-size:15px;font-weight:800;color:${t.accent};margin:0 2px 4px">💬 적은 말씀 ${notes.length}개</div>`;
        html += notes.map(n => { const mood = specMemoMood(n.at);
          return `<div style="padding:12px 14px;border-radius:14px;background:${t.empty};margin-top:8px">`
            + `<div style="font-size:20px;line-height:1.5;word-break:keep-all;overflow-wrap:anywhere;${n.star ? 'font-weight:800' : ''}">${n.star ? '★ ' : ''}${escapeHtml(n.tx)}</div>`
            + `<div style="font-size:14px;color:${t.muted};margin-top:4px;text-align:right">${mood === null ? '' : `<b style="color:${moodInk(moodColor(mood))}">${NOTE_MOOD_GLYPH[String(mood)]}</b> `}${n.at.getHours()}시 ${String(n.at.getMinutes()).padStart(2, '0')}분</div></div>`; }).join('');
      }
      html += `</div>`;
      box.innerHTML = html;
      { const ti = document.getElementById('specDayTitle'); let f = 18; while (ti && ti.scrollWidth > ti.clientWidth + 1 && f > 13) { f -= 1; ti.style.fontSize = f + 'px'; } } // 아주 좁으면 날짜 글자를 줄임
      // 그날 크게: 가로 0시→24시, 세로 ▲(위)~▼(아래)
      const svg = document.getElementById('specDaySvg'), mk = specMk(svg);
      const W = 400, H = 230, L = 26, R = W - 10, T = 12, B = H - 24;
      const px = (tm) => L + Math.min(1, Math.max(0, (tm - day0) / 86400000)) * (R - L), py = (sc) => (T + B) / 2 - sc * (B - T) / 4;
      mk('rect', { x: L, y: T - 6, width: R - L, height: B - T + 12, rx: 8, fill: t.empty });
      [2, 1, 0, -1, -2].forEach(sc => {
        mk('line', { x1: L, x2: R, y1: py(sc), y2: py(sc), stroke: sc === 0 ? moodColor(0) : t.grid, 'stroke-width': sc === 0 ? 1.2 : .6, opacity: sc === 0 ? .5 : .8 });
        const g = mk('text', { x: L - 8, y: py(sc) + 5, 'text-anchor': 'middle', 'font-size': 14, fill: moodInk(moodColor(sc)) }); g.textContent = NOTE_MOOD_GLYPH[String(sc)];
      });
      [0, 6, 12, 18, 24].forEach(h => { const x = L + h / 24 * (R - L);
        mk('line', { x1: x, x2: x, y1: T - 6, y2: B + 6, stroke: t.grid, 'stroke-width': h === 12 ? 1 : .6 });
        const e = mk('text', { x, y: H - 6, 'text-anchor': h === 0 ? 'start' : h === 24 ? 'end' : 'middle', 'font-size': 12, fill: t.muted }); e.textContent = h + '시'; });
      if (recs.length > 1) mk('polyline', { points: recs.map(r => px(r.t).toFixed(1) + ',' + py(r.s).toFixed(1)).join(' '), fill: 'none', stroke: t.accent, 'stroke-width': 2.2, 'stroke-linejoin': 'round', opacity: .6 });
      recs.forEach(r => mk('circle', { cx: px(r.t).toFixed(1), cy: py(r.s).toFixed(1), r: 7, fill: moodColor(r.s), stroke: moodEdge(moodColor(r.s)) || t.card, 'stroke-width': 1.5 }));
      // 말씀 적은 때: 아래쪽에 작은 말풍선 표시
      notes.forEach(n => { const x = px(n.at.getTime()); const e = mk('text', { x, y: B + 2, 'text-anchor': 'middle', 'font-size': 12 }); e.textContent = '💬'; });
      if (!recs.length) { const e = mk('text', { x: (L + R) / 2, y: (T + B) / 2 - 8, 'text-anchor': 'middle', 'font-size': 14, fill: t.muted }); e.textContent = '이날 적은 기분은 없어요'; }
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    }
    // 그 말씀을 적을 때 기분 (noteMood와 같은 규칙: 앞뒤 1시간 안 가장 가까운 기록). 기간을 늘렸을 때도 보관함 기분에서 찾는다
    function specMemoMood(at) {
      let best = null, bt = Infinity; const a = at.getTime();
      (moodRecords || []).forEach(m => { const mt = new Date(m && m.time || '').getTime(); if (isNaN(mt)) return; const gap = Math.abs(mt - a); if (gap <= NOTE_MOOD_WINDOW_MS && gap < bt) { bt = gap; best = [2, 1, 0, -1, -2].includes(m.score) ? m.score : 0; } });
      return best;
    }
    // 📅 달력 (사용자 11.24): 지난 진료부터 오늘까지를 달 달력에. 하루 한 번이면 그 색 동그라미 하나,
    // 여러 번이면 동그라미를 적은 차례대로 왼쪽부터 겹쳐 놓는다 (기분을 가공하지 않고 적은 그대로). 진하기는 그 기분이 이어진 시간에 따라 (1.2.12)
    function specDrawMonth(svg, W, line, opt) { // opt (1.3.1 크게 보기): { square: 칸 정사각형, big: 글자 크게·말씀 칸 없음 }
      opt = opt || {};
      const t = specTheme(), mk = specMk(svg);
      svg.textContent = '';
      const { d1 } = getReportRange();
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const key = (d) => localDateKey(d);
      const byDay = new Map();
      (moodRecords || []).forEach(m => {
        const tm = new Date(m && m.time || ''); if (isNaN(tm.getTime())) return;
        const s = [2, 1, 0, -1, -2].includes(m.score) ? m.score : 0;
        const k = key(tm); if (!byDay.has(k)) byDay.set(k, []); byDay.get(k).push({ t: tm.getTime(), s });
      });
      byDay.forEach(a => a.sort((x, y) => x.t - y.t));
      const monthSleeps = (() => { try { return specData().sleeps; } catch (_) { return []; } })();
      const inRange = (d) => d >= d1 && d <= today;
      const cw = W / 7, ch = opt.square ? Math.round(cw) : Math.round(cw * (line ? 1.25 : 0.92)), fs = Math.max(9, Math.min(opt.big ? 17 : 12, cw * (opt.big ? 0.15 : 0.22)));
      const WD = ['일', '월', '화', '수', '목', '금', '토'];
      // 1.2.14 (사용자 12.5 "월이 넘어가는 시간도 붙어 있어야 하는데.. 구분한다고 훌쩍 띄어 넘음"):
      // 달마다 따로 끊지 않고 한 달력으로 이어 그린다. 지난 진료일이 든 주부터 오늘이 든 주까지, 요일 줄은 맨 위 한 번.
      // 달이 바뀌는 날은 숫자 대신 '12.1'처럼, 맨 위 제목은 '11월 ~ 12월'
      let y = 0;
      const g0 = new Date(d1.getFullYear(), d1.getMonth(), d1.getDate() - d1.getDay());
      const g1 = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 6 - today.getDay());
      const ym = (d) => (d.getFullYear() !== today.getFullYear() ? d.getFullYear() + '년 ' : '') + (d.getMonth() + 1) + '월';
      const tt = mk('text', { x: 4, y: y + 16, 'font-size': fs + 2, 'font-weight': 800, fill: t.accent });
      tt.textContent = (d1.getFullYear() === today.getFullYear() && d1.getMonth() === today.getMonth()) ? ym(today) : `${ym(d1)} ~ ${ym(today)}`;
      y += 26;
      WD.forEach((w, i) => { const e = mk('text', { x: i * cw + cw / 2, y: y + 10, 'text-anchor': 'middle', 'font-size': fs - 1, fill: i === 0 ? '#dc4136' : t.muted, opacity: i === 0 ? .7 : 1 }); e.textContent = w; });
      y += 16;
      const nDays = Math.round((g1 - g0) / 86400000) + 1, rows = Math.ceil(nDays / 7);
      const cells = []; // 시험판: 날짜 칸 위치 (누르면 그날 말씀)
      for (let i = 0; i < nDays; i++) {
          const d = new Date(g0.getFullYear(), g0.getMonth(), g0.getDate() + i);
          const cx = (i % 7) * cw, cy = y + Math.floor(i / 7) * ch, dd = d.getDate();
          const on = inRange(d), isToday = d.getTime() === today.getTime(), isVisit = specLong() ? specVisits.has(key(d)) : d.getTime() === d1.getTime(); // 1.2.13: 긴 기간이면 진료일들 (시작 날이 아니라)
          // 날짜 숫자 (기간 밖은 옅게). 지난 진료일·오늘은 테두리
          // 1.3.1 (사용자 12.8 "스펙트럼 2번째 그래프 날짜에 배경색으로 옅게 표시해줘"): 술 마신 날은 칸 바탕을 옅은 호박색, 많이 마실수록 조금 진하게
          if (line && on && drinkLog && drinkLog[key(d)]) mk('rect', { x: cx + 1, y: cy + 1, width: cw - 2, height: ch - 2, rx: 5, fill: SPEC_DRINK, opacity: ({ 1: .14, 2: .22, 3: .32 })[drinkLog[key(d)]] || .14 });
          const rw = dd === 1 ? fs * 2.6 : fs * 1.9;
          if (isToday || isVisit) mk('rect', { x: cx + cw / 2 - rw / 2, y: cy + 2, width: rw, height: fs + 5, rx: (fs + 5) / 2, fill: 'none', stroke: t.accent, 'stroke-width': 1.2 });
          const nt = mk('text', { x: cx + cw / 2, y: cy + fs + 3, 'text-anchor': 'middle', 'font-size': fs, 'font-weight': (isToday || isVisit) ? 800 : 500, fill: on ? t.ink : t.muted, opacity: on ? 1 : 0.35 });
          if (dd === 1) { // 달이 바뀌는 날: '12.1' — 달 숫자만 크고 굵게 (사용자 12.5 "12월 12만 글자를 키우고 굵게 해봐")
            nt.setAttribute('font-weight', 500);
            const NS = 'http://www.w3.org/2000/svg';
            const a = document.createElementNS(NS, 'tspan'); a.setAttribute('font-size', (fs * 1.3).toFixed(1)); a.setAttribute('font-weight', 900); a.textContent = d.getMonth() + 1;
            const b2 = document.createElementNS(NS, 'tspan'); b2.textContent = '.1';
            nt.appendChild(a); nt.appendChild(b2);
            if (on) nt.setAttribute('fill', t.accent);
          } else nt.textContent = dd;
          if (!on) continue;
          cells.push({ x: cx, y: cy, k: key(d) });
          const recs = byDay.get(key(d)) || [];
          if (line) {
            // 1.2.12 시험 (사용자 11.24): 칸 안에 그날의 오르내림 — 가로 0시→24시, 높이 = 기분 (▲ 위 · ▼ 아래)
            const gx0 = cx + 2, gx1 = cx + cw - 2, gy0 = cy + fs + 9, gy1 = cy + ch - 6, gm = (gy0 + gy1) / 2;
            const day0 = d.getTime();
            // 점·선이 칸 밖으로 나가지 않게 점 반지름만큼 안쪽에서 그린다 (사용자 11.24 "칸을 넘어가면 안 됨")
            const dotR = Math.min(6, Math.max(2.6, cw * 0.07)), pad = dotR + 1.2;
            const ix0 = gx0 + pad, ix1 = gx1 - pad, iy0 = gy0 - 2 + pad, iy1 = gy1 + 2 - pad, im = (iy0 + iy1) / 2;
            const px = (tm) => ix0 + Math.min(1, Math.max(0, (tm - day0) / 86400000)) * (ix1 - ix0);
            const py = (sc) => im - sc * (iy1 - iy0) / 4;
            mk('rect', { x: gx0, y: gy0 - 2, width: gx1 - gx0, height: gy1 - gy0 + 4, rx: 3, fill: t.empty });
            // ○(파랑) 기준: 흐린 실선, 칸 안에서만 (사용자 11.24)
            mk('line', { x1: gx0 + 1.5, x2: gx1 - 1.5, y1: im, y2: im, stroke: moodColor(0), 'stroke-width': 1, opacity: .35 });
            mk('line', { x1: (gx0 + gx1) / 2, x2: (gx0 + gx1) / 2, y1: gy0 - 2, y2: gy1 + 2, stroke: t.grid, 'stroke-width': .5, opacity: .7 }); // 12시
            if (!recs.length) continue;
            if (recs.length > 1) mk('polyline', { points: recs.map(r => px(r.t).toFixed(1) + ',' + py(r.s).toFixed(1)).join(' '), fill: 'none', stroke: t.accent, 'stroke-width': 1.6, 'stroke-linejoin': 'round', opacity: .6 });
            recs.forEach(r => mk('circle', { cx: px(r.t).toFixed(1), cy: py(r.s).toFixed(1), r: dotR, fill: moodColor(r.s), stroke: moodEdge(moodColor(r.s)) || t.card, 'stroke-width': 1 }));
            continue;
          }
          const ccx = cx + cw / 2, ccy = cy + fs + 5 + (ch - fs - 5) / 2;
          const r = Math.min(cw * 0.25, (ch - fs - 8) * 0.42);
          if (!recs.length) { mk('circle', { cx: ccx, cy: ccy, r: r * 0.55, fill: 'none', stroke: t.grid, 'stroke-width': 1 }); continue; }
          const n = recs.length, room = cw * 0.86 - 2 * r;
          const step = n > 1 ? Math.min(r * 0.9, room / (n - 1)) : 0;
          const x0 = ccx - step * (n - 1) / 2;
          // 1.2.12 (사용자 11.24 "하루에 여러 번이면 동그라미 투명도를 기분 시간 비중에 따라"):
          // 기분 하나가 이어진 시간 = 적은 때부터 그날 다음 기록까지 (마지막은 자정까지, 오늘이면 지금까지), 잔 시간은 뺌.
          // 그날 가장 오래 이어진 기분이 가장 진하고(1), 짧을수록 옅게(가장 옅어도 0.2). 한 번뿐이면 그대로 진하게.
          const dayEnd = Math.min(d.getTime() + 86400000, Math.max(Date.now(), recs[n - 1].t + 1));
          // 잔 시간은 빼고 센다 (1.2.12 사용자 "잠잔 시간은 기분이 나오면 안 됨")
          const dur = recs.map((rc, i) => specCutSleep([{ a: rc.t, b: Math.max(rc.t, i + 1 < n ? recs[i + 1].t : dayEnd), t: rc.t }], monthSleeps).reduce((sum, x) => sum + (x.b - x.a), 0));
          const maxDur = Math.max(...dur);
          const alpha = (i) => n === 1 || maxDur <= 0 ? 1 : 0.2 + 0.8 * dur[i] / maxDur;
          recs.forEach((rc, i) => mk('circle', { cx: (x0 + i * step).toFixed(2), cy: ccy, r: r.toFixed(2), fill: moodColor(rc.s), 'fill-opacity': alpha(i).toFixed(2), stroke: moodEdge(moodColor(rc.s)) || t.card, 'stroke-opacity': moodEdge(moodColor(rc.s)) ? Math.max(0.45, alpha(i)).toFixed(2) : 1, 'stroke-width': moodEdge(moodColor(rc.s)) ? 1 : 1.3 }));
          if (n >= 4) { const e = mk('text', { x: cx + cw - 3, y: cy + fs + 3, 'text-anchor': 'end', 'font-size': fs - 2.5, fill: t.muted }); e.textContent = n; }
      }
      y += rows * ch + 10;
      svg.setAttribute('viewBox', `0 0 ${W} ${y}`); svg.setAttribute('width', '100%');
      if (line && !opt.big) specMemoMarks(svg, mk, t, cells, cw, ch, fs, W);
      const leg = document.getElementById(opt.big ? 'specScrollLeg' : line ? 'specLegM2' : 'specLegM');
      if (leg) leg.innerHTML = [[2, '▲'], [1, '△'], [0, '○'], [-1, '▽'], [-2, '▼']].map(([s, g]) => `<span><i style="background:${moodColor(s)};border-radius:50%;${moodEdge(moodColor(s)) ? 'box-shadow:inset 0 0 0 1px ' + moodEdge(moodColor(s)) : ''}"></i>${g}</span>`).join('') +
        `<span><i style="border:1.2px solid ${t.accent};background:none;border-radius:6px;width:16px"></i>지난 진료 · 오늘</span>` +
        (line ? `<span><i style="background:${SPEC_DRINK};opacity:.3"></i>술 마신 날</span><span style="width:100%;text-align:center">칸 안: 왼쪽 0시 · 가운데 줄 12시 · 오른쪽 24시, 파란 줄은 ○</span>` : `<span style="width:100%;text-align:center">하루에 여러 번이면 오래 이어진 기분일수록 진하게</span>`);
    }

    // ── 1.2.14 새 그래프 (스펙트럼 아래). 지금 그래프는 그대로 두고 덧붙임. 근거·취지: docs/RESEARCH_graphs.md ──
    // 일 (사용자 11.27 "3번이 맞지 않을까?"): 약이 바뀐 날(med)·큰 일(life)을 날짜와 함께. 한 줄은 안 적어도 됨.
    // lifeguard_life_events: [{ id, date:'YYYY-MM-DD', k:'med'|'life', txt }] — 진료 완료에도 비우지 않음 (긴 기간 라이프 차트)
    let lifeEvents = (function () { const v = safeJsonParse('lifeguard_life_events', []); return Array.isArray(v) ? v.filter(e => e && e.date && (e.k === 'med' || e.k === 'life')) : []; })();
    function saveLifeEvents() { try { localStorage.setItem('lifeguard_life_events', JSON.stringify(lifeEvents)); } catch (_) {} }
    const LIFE_COL = '#b98a5e'; // 큰 일 (밤색)
    let lifeEvDraft = null;
    function openLifeEv(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      triggerHaptic();
      lifeEvDraft = { k: 'med', day: 0, date: localDateKey(new Date()), txt: '' };
      renderLifeEv();
      const m = document.getElementById('lifeEvSheet'); m.style.display = 'flex';
      syncBackState();
    }
    function closeLifeEv(e) { if (e && e.stopPropagation) e.stopPropagation(); const m = document.getElementById('lifeEvSheet'); if (m) m.style.display = 'none'; lifeEvDraft = null; syncBackState(); }
    function lifeEvSet(field, v, e) {
      if (e && e.stopPropagation) e.stopPropagation();
      const tx = document.getElementById('lifeEvTxt'); if (tx && lifeEvDraft) lifeEvDraft.txt = tx.value;
      if (field === 'day') { const d = new Date(); d.setDate(d.getDate() - v); lifeEvDraft.day = v; lifeEvDraft.date = localDateKey(d); }
      else if (field === 'date') { if (!v) return; lifeEvDraft.day = -1; lifeEvDraft.date = v; }
      else lifeEvDraft[field] = v;
      triggerHaptic(); renderLifeEv();
    }
    function lifeEvLabel(ev) { return (ev.txt || '').trim() || (ev.k === 'med' ? '약 바뀜' : '큰 일'); }
    function renderLifeEv() {
      const box = document.getElementById('lifeEvBox'); if (!box || !lifeEvDraft) return;
      const t = specTheme(), on = t.dark ? '#141718' : '#fff';
      box.style.background = t.card; box.style.color = t.ink;
      const chip = (txt, sel, js) => `<button type="button" onclick="${js}" style="flex:1;padding:12px 0;border-radius:14px;font-size:13.5px;font-weight:800;${sel ? `background:${t.accent};color:${on}` : `background:${t.soft};color:${t.accent}`}">${txt}</button>`;
      const D = lifeEvDraft, today = localDateKey(new Date());
      const picked = D.day < 0 ? (() => { const d = parseLocalDate(D.date); return d ? `${d.getMonth() + 1}월 ${d.getDate()}일` : '날짜 고르기'; })() : '날짜 고르기';
      const list = lifeEvents.slice().sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 12);
      box.innerHTML = `<div style="font-weight:800;font-size:15px;color:${t.accent};margin-bottom:4px">그래프에 일 적기</div>
        <div style="font-size:11.5px;color:${t.muted};margin-bottom:14px">기분 흐름 옆에 표시돼요. 진료 때 함께 볼 수 있어요.</div>
        <div style="display:flex;gap:8px;margin-bottom:14px">${chip('◆ 약이 바뀌었어요', D.k === 'med', "lifeEvSet('k','med',event)")}${chip('● 큰 일이 있었어요', D.k === 'life', "lifeEvSet('k','life',event)")}</div>
        <div style="font-size:12px;font-weight:700;color:${t.muted};margin:0 2px 6px">언제</div>
        <div style="display:flex;gap:8px;margin-bottom:14px">${chip('오늘', D.day === 0, "lifeEvSet('day',0,event)")}${chip('어제', D.day === 1, "lifeEvSet('day',1,event)")}
          <label style="flex:1;position:relative;padding:12px 0;border-radius:14px;font-size:13.5px;font-weight:800;text-align:center;${D.day < 0 ? `background:${t.accent};color:${on}` : `background:${t.soft};color:${t.accent}`}">${picked}<input type="date" max="${today}" value="${D.date}" onchange="lifeEvSet('date', this.value, event)" onclick="event.stopPropagation()" style="position:absolute;inset:0;opacity:0;width:100%;height:100%"></label></div>
        <div style="font-size:12px;font-weight:700;color:${t.muted};margin:0 2px 6px">한 줄 (안 적어도 돼요)</div>
        <input id="lifeEvTxt" type="text" maxlength="24" value="${escapeHtml(D.txt || '')}" placeholder="${D.k === 'med' ? '예: 아침 약 하나 늘림' : '예: 이사, 가족과 다툼'}" style="width:100%;box-sizing:border-box;border:1px solid ${t.grid};background:transparent;color:${t.ink};border-radius:14px;padding:12px;font-size:16px;margin-bottom:16px;outline:none">
        <div style="display:flex;gap:8px"><button type="button" onclick="closeLifeEv(event)" style="flex:1;padding:13px 0;border-radius:14px;font-weight:800;background:${t.soft};color:${t.accent}">닫기</button><button type="button" onclick="saveLifeEv(event)" style="flex:2;padding:13px 0;border-radius:14px;font-weight:800;background:${t.accent};color:${on}">적기</button></div>
        ${list.length ? `<div style="font-size:12px;font-weight:700;color:${t.muted};margin:20px 2px 6px">적은 일 (누르면 지워요)</div>` + list.map(ev => { const d = parseLocalDate(ev.date); return `<button type="button" onclick="delLifeEv('${escapeHtml(String(ev.id))}', event)" style="display:flex;width:100%;align-items:center;gap:8px;padding:9px 4px;border-bottom:1px solid ${t.grid};font-size:13px;text-align:left;color:${t.ink}"><span style="color:${ev.k === 'med' ? t.accent : LIFE_COL};font-size:12px">${ev.k === 'med' ? '◆' : '●'}</span><span style="color:${t.muted};min-width:44px">${d ? `${d.getMonth() + 1}.${d.getDate()}` : ''}</span><span style="flex:1">${escapeHtml(lifeEvLabel(ev))}</span><span style="color:${t.muted}">✕</span></button>`; }).join('') : ''}`;
    }
    function saveLifeEv(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      if (!lifeEvDraft) return;
      const tx = document.getElementById('lifeEvTxt'); const txt = (tx ? tx.value : lifeEvDraft.txt || '').trim().slice(0, 24);
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      lifeEvents.push({ id, date: lifeEvDraft.date, k: lifeEvDraft.k, txt });
      saveLifeEvents(); cloudUnmarkRemoved('lifeguard_life_events', id);
      triggerHaptic(); closeLifeEv(); specRenderAll();
      showToast('그래프에 적었어요.');
    }
    function delLifeEv(id, e) {
      if (e && e.stopPropagation) e.stopPropagation();
      const ev = lifeEvents.find(x => String(x.id) === id); if (!ev) return;
      if (!confirm(`'${lifeEvLabel(ev)}'을(를) 지울까요?`)) return;
      lifeEvents = lifeEvents.filter(x => String(x.id) !== id);
      saveLifeEvents(); cloudMarkRemoved('lifeguard_life_events', id);
      triggerHaptic(); renderLifeEv(); specRenderAll();
    }
    // 라이프 차트 (NIMH Life Chart를 본뜸): 하루 한 칸. 그날 가장 들뜬 기록은 위로, 가장 가라앉은 기록은 아래로 (평균 아님), 평시만이면 선 위 점.
    // 아래 '일' 줄: ◆ 약이 바뀐 날 · ● 큰 일 (알약 그림은 쓰지 않음 — 철학 ②). 진료일은 진한 선.
    function specDrawL(svg, W) {
      if (!svg) return;
      const D = specData(), t = specTheme(), mk = specMk(svg); svg.textContent = '';
      const n = D.drawDays, L = 44, R = W - 10, w = R - L, dw = w / n, long = n > 60;
      const half = 44, yTop = 8, yMid = yTop + half, yEv = yMid + half + 14, yLab = yEv + 19, H = yLab + (long ? 6 : 22);
      const fs = 8.5, lab = (x, y, str, a, c) => { const el = mk('text', { x, y, 'text-anchor': a || 'middle', 'font-size': fs, fill: c || t.muted, 'font-weight': 700 }); el.textContent = str; return el; };
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const past = Math.min(w, (D.T1 - D.T0) / (D.TE - D.T0) * w);
      mk('rect', { x: L, y: yTop, width: past, height: half * 2, rx: 9, fill: t.empty });
      [2, 1, -1, -2].forEach(v => mk('line', { x1: L, x2: L + past, y1: yMid - v * half / 2, y2: yMid - v * half / 2, stroke: t.grid, 'stroke-width': .6, 'stroke-dasharray': '2 3' }));
      mk('line', { x1: L, x2: L + past, y1: yMid, y2: yMid, stroke: t.muted, 'stroke-width': 1 });
      lab(L - 5, yTop + 10, '들뜸', 'end'); lab(L - 5, yMid + 3, '평시', 'end'); lab(L - 5, yMid + half - 4, '가라앉음', 'end');
      const days = Array.from({ length: n }, () => []);
      const dayIdx = (ms) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return Math.round((d.getTime() - D.T0) / 86400000); };
      D.recs.forEach(r => { const i = dayIdx(r.t); if (i >= 0 && i < n) days[i].push(r.s); });
      const bw = Math.max(1, Math.min(dayBarWidth(dw, 1), dw - (long ? 0.4 : 2)));
      days.forEach((ss, i) => {
        if (!ss.length) return;
        const cx = L + (i + .5) * dw, hi = Math.max(...ss), lo = Math.min(...ss);
        if (hi > 0) mk('rect', { x: cx - bw / 2, y: yMid - hi * half / 2, width: bw, height: hi * half / 2, rx: Math.min(2, bw / 2), fill: moodColor(hi) });
        if (lo < 0) mk('rect', { x: cx - bw / 2, y: yMid, width: bw, height: -lo * half / 2, rx: Math.min(2, bw / 2), fill: moodColor(lo) });
        if (hi <= 0 && lo >= 0) mk('circle', { cx, cy: yMid, r: long ? 1.2 : 2.4, fill: moodColor(0), stroke: long ? 'none' : t.muted, 'stroke-width': .6 });
      });
      // 진료일
      (specVisits || new Set()).forEach(v => { const d = parseLocalDate(v); if (!d) return; const i = Math.round((d.getTime() - D.T0) / 86400000); if (i < 0 || i >= n) return;
        const x = L + i * dw + 0.5; mk('line', { x1: x, x2: x, y1: yTop - 2, y2: yEv + 7, stroke: t.accent, 'stroke-width': 1.6 }); });
      // 일 줄
      mk('rect', { x: L, y: yEv - 7, width: w, height: 14, rx: 7, fill: t.soft });
      lab(L - 5, yEv + 3, '일', 'end');
      const evs = lifeEvents.map(ev => { const d = parseLocalDate(ev.date); return d ? Object.assign({ i: Math.round((d.getTime() - D.T0) / 86400000) }, ev) : null; })
        .filter(ev => ev && ev.i >= 0 && ev.i < n).sort((a, b) => a.i - b.i);
      let lastLabX = -Infinity;
      evs.forEach(ev => {
        const cx = L + (ev.i + .5) * dw, col = ev.k === 'med' ? t.accent : LIFE_COL;
        mk('line', { x1: cx, x2: cx, y1: yTop, y2: yEv - 7, stroke: col, 'stroke-width': 1, 'stroke-dasharray': '3 2', opacity: .8 });
        if (ev.k === 'med') mk('rect', { x: cx - 4.5, y: yEv - 4.5, width: 9, height: 9, transform: `rotate(45 ${cx} ${yEv})`, fill: col });
        else mk('circle', { cx, cy: yEv, r: 4.5, fill: col });
        if (!long) { // 이름표는 겹치지 않을 때만 (겹치면 아래 줄로 한 번 내림)
          const str = lifeEvLabel(ev), half_w = str.length * 4.6 + 2;
          const x = Math.max(L + half_w, Math.min(R - half_w, cx));
          const y = x - half_w < lastLabX ? yLab + 10 : yLab;
          lab(x, y, str, 'middle', t.ink); if (y === yLab) lastLabX = x + half_w;
        }
      });
      // 날짜
      const ticks = long ? [] : (n <= 10 ? Array.from({ length: n }, (_, i) => i) : [0, 7, 14, 21, 28, 35, 42, 49, 56].filter(i => i < n - 3).concat([n - 1]));
      ticks.forEach(i => lab(L + (i + .5) * dw, H - 1, specMD(D.d1, i)));
      if (long) { // 달마다
        for (let i = 0; i < n; i++) { const d = new Date(D.d1); d.setDate(D.d1.getDate() + i); if (d.getDate() === 1) lab(L + i * dw, yLab, `${d.getMonth() + 1}월`, 'start'); }
      }
      const leg = document.getElementById('specLegL');
      if (leg) leg.innerHTML = `<span><i style="background:${t.accent};transform:rotate(45deg);width:8px;height:8px;border-radius:1px"></i>약이 바뀐 날</span><span><i style="background:${LIFE_COL};border-radius:50%"></i>큰 일</span><span><i style="background:${t.accent};width:3px"></i>진료일</span>`;
    }
    // 잠 시각 (수면 일지·액토그램을 본뜸): 잠은 양만큼 '언제 자고 언제 깨는지가 고른지'가 중요 (docs/RESEARCH_graphs.md 2번)
    // 가: 날마다 한 줄 (저녁 6시 → 다음 날 오후 4시) + 평소 띠(가운데값 앞뒤 1시간) · 나: 잠든 때·깬 때 두 선
    // 평소 = 그 기간 밤잠의 가운데값(평균 아님). 점수·숫자 판정은 하지 않음.
    function specDrawS(svg, W, variant) {
      if (!svg) return;
      const D = specData(), t = specTheme(), mk = specMk(svg); svg.textContent = '';
      const n = D.diffDays, F = 18 * 60, SPAN = 22 * 60, L = 34, R = W - 8, w = R - L;
      const fs = 8.5, lab = (x, y, str, a, c) => { const el = mk('text', { x, y, 'text-anchor': a || 'middle', 'font-size': fs, fill: c || t.muted, 'font-weight': 700 }); el.textContent = str; };
      const rel = (ms, i) => (ms - (D.T0 + (i - 1) * 86400000 + F * 60000)) / 60000; // i날 아침에 깬 잠 = i-1날 저녁 6시부터
      const rows = [];
      for (let i = 0; i < n; i++) rows.push(D.sleeps.filter(z => z.k !== 'wake').map(z => ({ a: rel(z.a, i), b: rel(z.b, i), k: z.k })).filter(z => z.b > 0 && z.a < SPAN));
      const night = rows.map(r => r.filter(z => z.k === 'night').sort((x, y) => (y.b - y.a) - (x.b - x.a))[0] || null);
      const med = (arr) => { const v = arr.filter(x => x != null).sort((a, b) => a - b); return v.length ? v[Math.floor(v.length / 2)] : null; };
      const mBed = med(night.map(z => z && z.a)), mUp = med(night.map(z => z && z.b));
      const hh = (m) => { const x = ((Math.round(m / 10) * 10 + F) % 1440 + 1440) % 1440; return `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`; };
      const nightCol = t.dark ? '#8d9799' : '#9aa6a8', OFF = '#d9824f';
      const leg = document.getElementById(variant === 'a' ? 'specLegS1' : 'specLegS2');
      if (!night.some(Boolean)) { svg.setAttribute('viewBox', `0 0 ${W} 40`); lab(W / 2, 24, '시각으로 적은 잠이 아직 없어요'); if (leg) leg.innerHTML = ''; return; }
      if (variant === 'a') {
        const rh = n <= 60 ? 7 : Math.max(1.5, 420 / n), top = 18, H = top + n * rh + 18;
        const X = (m) => L + Math.max(0, Math.min(SPAN, m)) / SPAN * w;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        [mBed, mUp].forEach(m => { mk('rect', { x: X(m - 60), y: top - 4, width: X(m + 60) - X(m - 60), height: n * rh + 8, rx: 6, fill: t.accent, opacity: .10 });
          mk('line', { x1: X(m), x2: X(m), y1: top - 4, y2: top + n * rh + 4, stroke: t.accent, 'stroke-width': .8, 'stroke-dasharray': '2 2', opacity: .6 }); });
        lab(X(mBed), top - 7, `평소 잠드는 때 ${hh(mBed)}쯤`, 'middle', t.accent); lab(X(mUp), top - 7, `평소 깨는 때 ${hh(mUp)}쯤`, 'middle', t.accent);
        const vis = specVisits || new Set();
        rows.forEach((segs, i) => {
          const y = top + i * rh;
          mk('rect', { x: L, y: y + .25, width: w, height: Math.max(.5, rh - .5), fill: t.empty, opacity: .5 });
          segs.forEach(z => {
            mk('rect', { x: X(z.a), y: y + .5, width: Math.max(1, X(z.b) - X(z.a)), height: Math.max(.8, rh - 1), rx: Math.min(1.5, rh / 3), fill: z.k === 'nap' ? t.sleep : nightCol });
            if (z === night[i] && rh >= 4) [[z.a, mBed], [z.b, mUp]].forEach(([v, m]) => { if (Math.abs(v - m) > 60) mk('circle', { cx: X(v), cy: y + rh / 2, r: Math.min(2.2, rh / 2.6), fill: OFF }); });
          });
          const d = new Date(D.d1); d.setDate(D.d1.getDate() + i);
          if (vis.has(localDateKey(d)) && i > 0) mk('line', { x1: L, x2: R, y1: y, y2: y, stroke: t.accent, 'stroke-width': 1.2 });
          if (n <= 60 ? i % 7 === 0 : d.getDate() === 1) lab(L - 4, y + Math.max(rh, 7) - .5, n <= 60 ? specMD(D.d1, i) : `${d.getMonth() + 1}월`, 'end');
        });
        [0, 180, 360, 540, 720, 900, 1080].forEach(m => lab(X(m), H - 4, hh(m)));
        if (leg) leg.innerHTML = `<span><i style="background:${nightCol}"></i>밤잠</span><span><i style="background:${t.sleep}"></i>낮잠</span><span><i style="background:${t.accent};opacity:.25"></i>평소 앞뒤 1시간</span>` + (rh >= 4 ? `<span><i style="background:${OFF};border-radius:50%"></i>평소와 1시간 넘게 다름</span>` : '');
      } else {
        const Hc = 150, yT = 8, H = Hc + 34; svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        const lo = 20 * 60 - F, hi = 12 * 60 + 1440 - F; // 저녁 8시 ~ 낮 12시
        const Y = (m) => yT + (Math.max(lo, Math.min(hi, m)) - lo) / (hi - lo) * Hc, dx = w / n, CX = (i) => L + (i + .5) * dx;
        mk('rect', { x: L, y: yT, width: w, height: Hc, rx: 9, fill: t.empty });
        [22, 0, 2, 4, 6, 8, 10, 12].forEach(h => { const y = Y(((h * 60 - F) % 1440 + 1440) % 1440); mk('line', { x1: L, x2: R, y1: y, y2: y, stroke: t.grid, 'stroke-width': .6 }); lab(L - 4, y + 3, `${h}시`, 'end'); });
        [mBed, mUp].forEach(m => mk('rect', { x: L, y: Y(m - 60), width: w, height: Y(m + 60) - Y(m - 60), fill: t.accent, opacity: .09 }));
        (specVisits || new Set()).forEach(v => { const d = parseLocalDate(v); if (!d) return; const i = Math.round((d.getTime() - D.T0) / 86400000); if (i <= 0 || i >= n) return; mk('line', { x1: L + i * dx, x2: L + i * dx, y1: yT, y2: yT + Hc, stroke: t.accent, 'stroke-width': 1.2 }); });
        const r = n <= 60 ? 2 : 1.1, sw = n <= 60 ? 1.6 : 1;
        [['a', '#7b8fb8'], ['b', '#d9a24f']].forEach(([key, col]) => {
          let p = '', pen = false;
          night.forEach((z, i) => { if (!z) { pen = false; return; } p += (pen ? 'L' : 'M') + CX(i).toFixed(1) + ',' + Y(z[key]).toFixed(1); pen = true; });
          mk('path', { d: p, fill: 'none', stroke: col, 'stroke-width': sw, 'stroke-linejoin': 'round' });
          night.forEach((z, i) => { if (z) mk('circle', { cx: CX(i), cy: Y(z[key]), r, fill: col }); });
        });
        if (n <= 60) { const tk = n <= 10 ? Array.from({ length: n }, (_, i) => i) : [0, 7, 14, 21, 28, 35, 42, 49, 56].filter(i => i < n); tk.forEach(i => lab(CX(i), H - 12, specMD(D.d1, i))); }
        else for (let i = 0; i < n; i++) { const d = new Date(D.d1); d.setDate(D.d1.getDate() + i); if (d.getDate() === 1) lab(CX(i), H - 12, `${d.getMonth() + 1}월`, 'start'); }
        if (leg) leg.innerHTML = `<span><i style="background:#7b8fb8"></i>잠든 때</span><span><i style="background:#d9a24f"></i>깬 때</span><span><i style="background:${t.accent};opacity:.25"></i>평소 앞뒤 1시간</span>`;
      }
    }
    function specRenderAll() { return specWithRange(specRenderAllInner); }
    // ── 스펙트럼 보내기 (1.2.13, 사용자 11.27 "응 보내기로 볼 수 있게 해") ──
    // 지금 고른 기간(이번 진료·3개월·1년·전부)의 A(기분 띠와 잠)와 C(하루 한 줄)를 사진 한 장으로.
    // 기분·잠만, 말씀·평균·점수 없음. 늘 밝은 바탕. 함께 보기 보내기 창(#reportShare)을 같이 쓰고, 그 창을 스펙트럼 위로 올린다.
    function openSpecShare(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      triggerHaptic();
      const dark = getEffectiveTheme(currentTheme) === 'dark';
      const card = document.getElementById('reportShareCard');
      if (card) { card.style.backgroundColor = dark ? '#1c2123' : '#ffffff'; card.style.color = dark ? '#eff3f2' : '#597075'; }
      const cancel = document.getElementById('reportShareCancel'); if (cancel) cancel.style.color = dark ? '#eff3f2' : '#597075';
      const title = document.getElementById('reportShareTitle'); if (title) title.textContent = '기분 스펙트럼을 보내요';
      const pick = document.getElementById('reportSharePick'); if (pick) { pick.innerHTML = ''; pick.style.display = 'none'; } // 말씀은 담지 않는다
      reportShareBuild = buildSpecImage;
      const m = document.getElementById('reportShare');
      if (m) { m.style.zIndex = '65'; m.classList.remove('hidden'); m.style.display = 'flex'; } // 스펙트럼(60)·확대(61) 위
      syncBackState();
      return makeShareImage(true);
    }
    function specShareReset() {
      if (reportShareBuild !== buildSpecImage) return;
      reportShareBuild = () => buildReportImage();
      const m = document.getElementById('reportShare'); if (m) m.style.zIndex = '';
      const title = document.getElementById('reportShareTitle'); if (title) title.textContent = '함께 보는 기록을 보내요';
    }
    async function buildSpecImage() {
      const W = 1080, PAD = 64, INNER = W - PAD * 2, GW = 340, K = (INNER - 48) / GW; // 그림은 폰 화면 폭(340)으로 그려 키운다 → 글자·선 비율이 화면과 같다
      const ACCENT = '#597075', TEXT = '#2d3748', SUB = '#8a9aa0', BG = '#fbfcfc', CARD = '#ffffff', LINE = '#e6ecee';
      const FONT = getComputedStyle(document.body).fontFamily || 'sans-serif';
      const font = (px, bold) => `${bold ? 700 : 400} ${px}px ${FONT}`;
      const NS = 'http://www.w3.org/2000/svg';
      const fmt = (d) => `${d.getMonth() + 1}.${d.getDate()}`;
      let a, cS, info;
      specForceLight = true;
      try {
        specWithRange(() => {
          const mkSvg = () => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('xmlns', NS); s.setAttribute('font-family', FONT); return s; };
          a = mkSvg(); specDrawA(a, GW, false);
          cS = mkSvg(); specDrawC(cS, GW, false, false);
          const { d1, diffDays } = getReportRange();
          info = { d1, diffDays, visits: specLong() ? specVisits.size : 0 };
        });
      } finally { specForceLight = false; }
      const vbH = (s) => parseFloat((s.getAttribute('viewBox') || '0 0 0 0').split(' ')[3]) || 0;
      const toImg = (s) => { const h = vbH(s); s.setAttribute('width', String(Math.round(GW * K * 2))); s.setAttribute('height', String(Math.round(h * K * 2))); return svgToImage(s).then(img => ({ img, h: h * K })); };
      const [A, C] = await Promise.all([toImg(a), toImg(cS)]);
      const now = new Date(), end = new Date(info.d1); end.setDate(info.d1.getDate() + info.diffDays - 1);
      const rangeName = (SPEC_RANGES.find(r => r[0] === specRange) || [0, ''])[1];
      const HEAD = 96, LEG = 70;
      const aCardH = HEAD + A.h + LEG, cCardH = HEAD + C.h + 20;
      let H = PAD + 52 + 18 + 40 + 36 + aCardH + 28 + cCardH + 40 + 34 + PAD;
      const c = document.createElement('canvas'), ctx = c.getContext('2d');
      const S = Math.min(2, Math.sqrt(16000000 / (W * H))); // 아이폰이 그릴 수 있는 크기 안으로 (함께 보기 사진과 같은 까닭)
      c.width = Math.floor(W * S); c.height = Math.floor(H * S); ctx.scale(S, S);
      const rr = (x, y, w, h, r, fill, stroke) => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); } };
      ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
      let y = PAD + 46;
      ctx.fillStyle = ACCENT; ctx.font = font(46, true); ctx.fillText('기분 스펙트럼', PAD, y);
      y += 18 + 36;
      ctx.fillStyle = SUB; ctx.font = font(30);
      const fy = (d) => info.d1.getFullYear() !== end.getFullYear() ? `${d.getFullYear()}.${fmt(d)}` : fmt(d); // 해가 바뀌면 연도도
      ctx.fillText(`${rangeName} · ${fy(info.d1)} ~ ${fy(end)} · ${info.diffDays}일`, PAD, y);
      y += 36;
      const cardHead = (h, title, right) => {
        rr(PAD, y, INNER, h, 28, CARD, LINE);
        ctx.fillStyle = ACCENT; ctx.font = font(34, true); ctx.textAlign = 'left'; ctx.fillText(title, PAD + 40, y + 66);
        if (right) { ctx.fillStyle = SUB; ctx.font = font(26); ctx.textAlign = 'right'; ctx.fillText(right, PAD + INNER - 40, y + 64); ctx.textAlign = 'left'; }
      };
      cardHead(aCardH, '기분 띠와 잠', info.visits ? '진한 선 = 진료일' : '');
      ctx.drawImage(A.img, PAD + 24, y + HEAD, GW * K, A.h);
      // 알림표: 기분 다섯 색 + 잠
      let lx = PAD + 40; const ly = y + HEAD + A.h + 44;
      ctx.font = font(26);
      [[2, '▲'], [1, '△'], [0, '○'], [-1, '▽'], [-2, '▼']].forEach(([sc, g]) => { rr(lx, ly - 22, 26, 26, 6, moodColor(sc, true)); lx += 34; ctx.fillStyle = SUB; ctx.fillText(g, lx, ly); lx += ctx.measureText(g).width + 26; });
      rr(lx, ly - 22, 26, 26, 6, '#c5cbcd'); lx += 34; ctx.fillStyle = SUB; ctx.fillText('잠', lx, ly);
      y += aCardH + 28;
      cardHead(cCardH, '하루 한 줄', '0시 → 24시');
      ctx.drawImage(C.img, PAD + 24, y + HEAD, GW * K, C.h);
      y += cCardH;
      y += 40 + 30;
      ctx.fillStyle = SUB; ctx.font = font(26); ctx.textAlign = 'right';
      ctx.fillText(`${fmt(now)} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} 작성`, W - PAD, y);
      return await new Promise(res => c.toBlob(res, 'image/png'));
    }
    function specRenderAllInner() {
      const w = (id) => { const s = document.getElementById(id); return Math.max(260, Math.round((s && s.getBoundingClientRect().width) || 340)); };
      specDrawMonth(document.getElementById('specM'), w('specM'));
      specDrawMonth(document.getElementById('specM2'), w('specM2'), true);
      specDrawA(document.getElementById('specA'), w('specA'), false);
      specDrawC(document.getElementById('specC'), w('specC'), false, false);
      specDrawC(document.getElementById('specV'), w('specV'), false, true);
      specLegend('specLegA', false); specLegend('specLegC', false); specLegend('specLegV', false);
      specDrawL(document.getElementById('specL'), w('specL'));
      specDrawS(document.getElementById('specS1'), w('specS1'), 'a');
      specDrawS(document.getElementById('specS2'), w('specS2'), 'b');
    }
    function specZoom(kind, e) {
      if (e && e.stopPropagation) e.stopPropagation();
      triggerHaptic();
      return specWithRange(() => specZoomInner(kind));
    }
    function specZoomInner(kind) {
      const m = document.getElementById('specZoomModal'), svg = document.getElementById('specZoomSvg'); if (!m || !svg) return;
      specApplyTheme(); m.style.display = 'flex';
      const zi = document.getElementById('specZoomInner'); zi.style.zoom = 1; zi.style.width = ''; // 두 손가락 확대를 처음 크기로
      const n = getReportRange().drawDays, vw = window.innerWidth - 20;
      document.getElementById('specZoomTitle').textContent = { A: 'A · 기분 띠와 잠', C: 'C · 하루 한 줄', V: 'C 세로' }[kind];
      if (kind === 'A') specDrawA(svg, Math.max(vw, n * (n > 31 ? 10 : 72)), true); // 1.2.13: 긴 기간은 하루 10px
      else if (kind === 'C') specDrawC(svg, Math.max(vw, 560), true, false);
      else specDrawC(svg, vw, true, true);
      const sc = document.getElementById('specZoomScroll'); sc.scrollLeft = kind === 'C' ? 0 : sc.scrollWidth; sc.scrollTop = 0; // A·세로는 가장 최근 쪽부터, 가로 C는 날짜가 보이게 왼쪽부터
      syncBackState();
    }
    // ── 1.3.1 가로로 크게 보기 ──
    // 사용자 12.10 "잠 꺾은 그래프랑 스펙트럼 두번째 그래프를 가로로 스크롤해서…" → 날짜를 옆으로 잇는 꼴로 만들었다가
    // "아 이거 아니야.. 스펙트럼 2번째 달력 모양을 그대로 확대해서 가로로 보여달라는거야.. 하루 정사각형 모양 유지하면서 위아래로 스크롤 할 수 있도록"으로 고침.
    // 두 번째 달력(specDrawMonth line)을 그대로, 칸만 정사각형으로 크게. 세로로 든 폰이면 화면째 눕힌다(layoutChartZoom과 같은 방법).
    // 눕힌 화면은 브라우저가 위아래로 못 밀어 주므로(1.2.9 크게 보기와 같음) 손가락 밀기를 직접 받아 scrollTop을 바꾼다. 열면 오늘이 든 아래쪽부터.
    let specScrollRot = false;
    function openSpecScroll(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      triggerHaptic();
      const m = document.getElementById('specScrollModal'); if (!m) return;
      specApplyTheme(); m.style.display = 'block';
      try { specScrollLayout(); } catch (err) { console.warn('specScrollLayout', err); showToast('크게 보기를 그리지 못했어요: ' + (err && err.message || err)); }
      const box = document.getElementById('specScrollBox'); if (box) box.scrollTop = box.scrollHeight;
      window.addEventListener('resize', specScrollLayout);
      syncBackState();
    }
    function specScrollClose(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      const m = document.getElementById('specScrollModal'); if (m) m.style.display = 'none';
      window.removeEventListener('resize', specScrollLayout);
      syncBackState();
    }
    function specScrollLayout() {
      const m = document.getElementById('specScrollModal'), stage = document.getElementById('specScrollStage'), svg = document.getElementById('specScrollSvg');
      if (!m || !stage || !svg || m.style.display === 'none') return;
      const ins = readSafeInsets();
      const vw = window.innerWidth - ins.left - ins.right, vh = window.innerHeight - ins.top - ins.bottom;
      specScrollRot = vh > vw;
      const W = specScrollRot ? vh : vw, H = specScrollRot ? vw : vh;
      stage.style.width = W + 'px'; stage.style.height = H + 'px';
      stage.style.left = (ins.left + vw / 2) + 'px'; stage.style.top = (ins.top + vh / 2) + 'px';
      stage.style.transform = 'translate(-50%, -50%)' + (specScrollRot ? ' rotate(90deg)' : '');
      const sw = Math.max(260, W - 24);
      specWithRange(() => specDrawMonth(svg, sw, true, { square: true, big: true }));
    }
    (function specScrollDrag() { // 손가락으로 위아래 밀기 (눕혔으면 화면의 좌우 밀기가 달력의 위아래)
      const box = document.getElementById('specScrollBox'); if (!box) return;
      let st = null;
      box.addEventListener('touchstart', (e) => { if (e.touches.length !== 1) { st = null; return; } const t = e.touches[0]; st = { x: t.clientX, y: t.clientY, top: box.scrollTop }; }, { passive: true });
      box.addEventListener('touchmove', (e) => {
        if (!st || e.touches.length !== 1) return;
        e.preventDefault();
        const t = e.touches[0], d = specScrollRot ? -(t.clientX - st.x) : (t.clientY - st.y);
        box.scrollTop = st.top - d;
      }, { passive: false });
      const end = () => { st = null; };
      box.addEventListener('touchend', end); box.addEventListener('touchcancel', end);
      box.addEventListener('wheel', (e) => { box.scrollTop += e.deltaY; e.preventDefault(); }, { passive: false });
    })();
    function specZoomClose(e) { if (e && e.stopPropagation) e.stopPropagation(); const m = document.getElementById('specZoomModal'); if (m) m.style.display = 'none'; syncBackState(); }
    // 두 손가락 확대·축소 (사용자 11.25 "기분 스펙트럼 화면은 손가락 두 개로 확대 축소 가능하게")
    // 앱 전체는 확대를 막아 두었으니(viewport user-scalable=no, 안드로이드 setSupportZoom(false)) 스펙트럼 창과 확대 창 안에서만
    // 속 내용(content)을 CSS zoom으로 키운다. 손가락 가운데 있던 곳이 그 자리에 머물게 스크롤을 맞춘다. 한 손가락은 예전처럼 밀기.
    function specPinchReset(scroller, content) { content.style.zoom = 1; content.style.width = ''; scroller.scrollTop = 0; scroller.scrollLeft = 0; }
    function specPinch(scroller, content, zMin, zMax) {
      let st = null;
      const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
      const mid = (t) => ({ x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2 });
      scroller.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 2) return;
        const r = scroller.getBoundingClientRect(), m = mid(e.touches), z = parseFloat(content.style.zoom) || 1;
        // 너비를 지금 크기로 묶어야 그림(너비 100%)이 화면 폭에 맞춰 다시 줄지 않고 함께 커진다
        if (!content.style.width) content.style.width = content.offsetWidth + 'px';
        st = { d: Math.max(1, dist(e.touches)), z, px: (scroller.scrollLeft + m.x - r.left) / z, py: (scroller.scrollTop + m.y - r.top) / z };
      }, { passive: true });
      scroller.addEventListener('touchmove', (e) => {
        if (!st || e.touches.length !== 2) return;
        e.preventDefault(); // 브라우저가 화면 전체를 키우거나 밀지 않게
        const r = scroller.getBoundingClientRect(), m = mid(e.touches);
        const z = Math.min(zMax, Math.max(zMin, st.z * dist(e.touches) / st.d));
        content.style.zoom = z.toFixed(3);
        scroller.scrollLeft = st.px * z - (m.x - r.left);
        scroller.scrollTop = st.py * z - (m.y - r.top);
      }, { passive: false });
      const end = (e) => { if (e.touches.length < 2) st = null; };
      scroller.addEventListener('touchend', end); scroller.addEventListener('touchcancel', end);
      scroller.addEventListener('gesturestart', (e) => e.preventDefault()); // 아이폰 사파리: 화면 전체 확대 막기
    }
    specPinch(document.getElementById('specModal'), document.getElementById('specInner'), 1, 4);
    specPinch(document.getElementById('specZoomScroll'), document.getElementById('specZoomInner'), 0.4, 4);
    // 1.2.13 (사용자 11.26 "함께 보기 화면 손가락으로 화면 확대 가능하게"): 같은 방법으로 함께 보기 속 내용만 1~4배.
    // 맨 아래 말씀 적는 칸(reportMemoBar)은 키우지 않고 그대로 아래에 붙어 있게 둔다.
    specPinch(document.getElementById('reportModal'), document.getElementById('reportInner'), 1, 4);
    (function () { // 키운 채 옆으로 밀어도 말씀 적는 칸은 화면 아래에 그대로 (sticky는 아래로만 붙어서 옆으로는 따라 밀려 나감)
      const m = document.getElementById('reportModal'), bar = document.getElementById('reportMemoBar');
      if (m && bar) m.addEventListener('scroll', () => { bar.style.transform = m.scrollLeft ? 'translateX(' + m.scrollLeft + 'px)' : ''; }, { passive: true });
    })();
