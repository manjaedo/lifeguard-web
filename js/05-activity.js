// 라이프가드 05-activity.js — 1.3.0 (사용자 12.5 "이젠 코드 파일 나누어도 될 것 같음")에 index.html의 큰 스크립트에서 그대로 떼어 냄.
// 모든 js 파일은 한 이름 공간(전역)을 함께 쓴다. index.html에 적힌 순서대로 불러야 한다. 지도: docs/CODE_MAP.md

    // ── 활동 정보 (잠·걸음) ──
    // 안드로이드 앱에서만. Health Connect에서 하루 합계를 읽어 와 함께 보는 기록에 기분 그래프와 같은 날짜 축으로 보여 준다.
    // 원칙: 가공 지표(점수·평균·목표) 없음, 안내·경고 문구 없음, 적은 날을 다른 색으로 칠하지 않음,
    //       기록이 없는 날은 0이 아니라 '기록 없음', 진료 완료 때 이 앱에 둔 값만 함께 비움.
    const ACTIVITY_SLEEP_MAX_MIN = 12 * 60;  // 막대 높이 고정 눈금 (넘으면 꼭대기에서 멈춤)
    const ACTIVITY_STEPS_MAX = 10000; // 1.2.8 사용자: 그래프 꼭대기는 1만 보. 넘는 날이 있으면 그만큼 늘린다 (stepsMaxOf)
    function stepsMaxOf(days) {
      const top = Math.max(0, ...days.map(d => (d && typeof d.steps === 'number') ? d.steps : 0));
      return Math.max(ACTIVITY_STEPS_MAX, Math.ceil(top / 5000) * 5000);
    }
    const stepsTicks = (max) => { const t = []; for (let v = 0; v <= max; v += 5000) t.push(v); return t; };
    const ACTIVITY_MAX_DAYS = 190;           // 가장 긴 진료 주기(6달) + 여유

    let isActivityEnabled = (function() {
      try { return localStorage.getItem('lifeguard_activity_enabled') === 'true'; } catch (_) { return false; }
    })();

    // [{ date: 'YYYY-MM-DD', sleep_min, nap_min, wake_count, steps }] (값이 없으면 null)
    let activityDaily = (function() {
      return safeJsonParse('lifeguard_activity_daily', []).filter(d => d && typeof d.date === 'string');
    })();

    // 허락받은 항목 { sleep: bool, steps: bool }
    let activityGranted = (function() {
      const g = safeJsonParse('lifeguard_activity_granted', null);
      return (g && typeof g === 'object') ? { sleep: !!g.sleep, steps: !!g.steps } : { sleep: false, steps: false };
    })();

    let activitySelectedDate = null;
    let activitySettingsPending = false; // Health Connect 설정을 열어 두었고, 돌아오면 허락을 다시 확인한다
    let activityLastSyncAt = 0;

    function hasActivityBridge() {
      return !!(window.AndroidBridge && typeof window.AndroidBridge.syncActivity === 'function');
    }

    function saveActivity() {
      try {
        localStorage.setItem('lifeguard_activity_daily', JSON.stringify(activityDaily));
        localStorage.setItem('lifeguard_activity_granted', JSON.stringify(activityGranted));
      } catch (_) {}
    }

    // 진료 완료 / 데이터 비우기: 이 앱에 둔 값만 지운다. 지운 시각 이전의 잠·걸음은 다시 읽어 오지 않는다.
    // 1.2.13 (사용자 11.27 "첫날 수면기록과 걸음수가 균형이 안 맞음"): 진료 완료는 '진료일 0시'부터 다시 읽는다.
    //   예전에는 누른 시각부터 읽어서, 진료일 아침에 깬 잠은 빠지고 걸음은 누른 뒤 것만 세어졌다.
    function clearActivityData(keepToday) {
      const today0 = new Date(); today0.setHours(0, 0, 0, 0);
      const todayKey = localDateKey(today0);
      activityDaily = keepToday ? activityDaily.filter(d => d && d.date >= todayKey) : [];
      activitySelectedDate = null;
      try {
        localStorage.setItem('lifeguard_activity_daily', JSON.stringify(activityDaily));
        localStorage.setItem('lifeguard_activity_cleared_at', String(keepToday ? today0.getTime() : Date.now()));
      } catch (_) {}
    }

    function parseLocalDate(key) {
      const p = String(key || '').split('-');
      if (p.length !== 3) return null;
      const d = new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
      return isNaN(d.getTime()) ? null : d;
    }

    // (1.2.12: 같은 이름의 getReportRange가 두 개 있어 앞의 것은 쓰이지 않았다 → 뒤의 것 하나만 둠)

    // 읽기 시작 시각: 지난 진료일 0시와 마지막으로 비운 시각 중 늦은 쪽. 너무 오래전이면 190일 전까지만.
    function getActivitySyncFrom() {
      const { d1 } = getReportRange();
      let from = d1.getTime();
      try {
        const cleared = parseInt(localStorage.getItem('lifeguard_activity_cleared_at') || '0', 10);
        if (cleared > from) from = cleared;
      } catch (_) {}
      const floor = Date.now() - ACTIVITY_MAX_DAYS * 86400000;
      return Math.max(from, floor);
    }

    function requestActivitySync(force) {
      if (!isActivityEnabled || !hasActivityBridge()) return;
      const now = Date.now();
      if (!force && now - activityLastSyncAt < 30000) return;
      activityLastSyncAt = now;
      try { window.AndroidBridge.syncActivity(String(getActivitySyncFrom())); } catch (_) {}
    }

    // 네이티브가 다 읽고 부른다. { ok, granted: {sleep, steps}, days: [...] }
    window.onActivitySync = function(result) {
      try {
        const r = typeof result === 'string' ? JSON.parse(result) : result;
        if (!r || !r.ok) return;
        if (r.granted) activityGranted = { sleep: !!r.granted.sleep, steps: !!r.granted.steps };
        const byDate = new Map(activityDaily.map(d => [d.date, d]));
        (r.days || []).forEach(d => {
          if (!d || typeof d.date !== 'string') return;
          const num = (v) => (typeof v === 'number' && isFinite(v) && v >= 0) ? Math.round(v) : null;
          byDate.set(d.date, {
            date: d.date,
            sleep_min: num(d.sleep_min),
            nap_min: num(d.nap_min),
            wake_count: num(d.wake_count),
            steps: num(d.steps)
          });
        });
        const startKey = localDateKey(getReportRange().d1);
        activityDaily = Array.from(byDate.values())
          .filter(d => d.date >= startKey)
          .sort((a, b) => a.date < b.date ? -1 : 1);
        saveActivity();
        updateActivitySettingUI();
        renderActivityData();
      } catch (err) {
        console.warn('onActivitySync error:', err);
      }
    };

    // 권한 창이 닫히면 네이티브가 부른다. { available, sleep, steps }
    window.onActivityPermissionResult = function(result) {
      try {
        const r = typeof result === 'string' ? JSON.parse(result) : result;
        if (!r || !r.available) {
          showToast(r && r.reason === 'update'
            ? 'Health Connect를 먼저 설치하거나 업데이트해 주세요.'
            : '이 기기에서는 Health Connect를 쓸 수 없어요.');
          setActivityEnabled(false);
          return;
        }
        activityGranted = { sleep: !!r.sleep, steps: !!r.steps };
        saveActivity();
        if (!r.sleep && !r.steps) {
          setActivityEnabled(false);
          if (r.checkOnly) return; // 설정에서 돌아와 다시 확인했는데도 허락이 없으면 조용히 둔다
          // 권한 창에서 허락하지 않았거나, 창이 아예 뜨지 않은 경우 (두 번 거절하면 안드로이드가 창을 더 띄우지 않는다)
          const go = confirm('잠·걸음을 읽도록 허락되지 않았어요.\n\nHealth Connect 설정에서 Life Guard에 직접 허락할 수 있어요. 지금 열까요?');
          if (go && window.AndroidBridge && typeof window.AndroidBridge.openActivitySettings === 'function') {
            activitySettingsPending = true;
            try { window.AndroidBridge.openActivitySettings(); } catch (_) { activitySettingsPending = false; }
          }
          return;
        }
        setActivityEnabled(true);
        requestActivitySync(true);
      } catch (err) {
        console.warn('onActivityPermissionResult error:', err);
      }
    };

    function setActivityEnabled(on) {
      isActivityEnabled = !!on;
      try { localStorage.setItem('lifeguard_activity_enabled', isActivityEnabled ? 'true' : 'false'); } catch (_) {}
      if (!isActivityEnabled) {
        // 끄면 복사해 둔 값도 지운다 (다시 켜면 지난 진료일부터 다시 읽는다)
        activityDaily = [];
        activitySelectedDate = null;
        try { localStorage.setItem('lifeguard_activity_daily', '[]'); } catch (_) {}
      }
      updateActivitySettingUI();
      renderActivityData();
    }

    function toggleActivitySetting() {
      if (!hasActivityBridge()) return;
      triggerHaptic();
      if (isActivityEnabled) {
        setActivityEnabled(false);
        return;
      }
      // 켤 때는 먼저 허락을 묻는다. 결과는 onActivityPermissionResult로 온다.
      try { window.AndroidBridge.requestActivityPermission(); } catch (_) {}
    }

    function updateActivitySettingUI() {
      const card = document.getElementById('settingsActivityCard');
      if (card) card.style.display = hasActivityBridge() ? '' : 'none';
      const stepsRow = document.getElementById('settingsStepsRow');
      if (stepsRow) stepsRow.style.display = hasActivityBridge() ? '' : 'none';
      const toggleBtn = document.getElementById('activityToggleBtn');
      const toggleCircle = document.getElementById('activityToggleCircle');
      const statusText = document.getElementById('activitySettingStatusText');
      const effective = getEffectiveTheme(currentTheme);
      const isDark = effective === 'dark';
      const activeColor = isDark ? '#9ec0c4' : (effective === 'neutral' ? '#455a5c' : '#597075');
      const offBg = isDark ? '#343a3d' : '#d1d5db';
      if (toggleBtn && toggleCircle) {
        toggleBtn.style.backgroundColor = isActivityEnabled ? activeColor : offBg;
        toggleCircle.style.transform = isActivityEnabled ? 'translateX(20px)' : 'translateX(0px)';
        toggleBtn.setAttribute('aria-checked', isActivityEnabled ? 'true' : 'false');
      }
      const sBtn = document.getElementById('stepsEnabledBtn'), sKnob = document.getElementById('stepsEnabledKnob');
      if (sBtn && sKnob) {
        sBtn.style.backgroundColor = isActivityEnabled ? activeColor : 'rgba(128,128,128,0.4)';
        sKnob.style.transform = isActivityEnabled ? 'translateX(1.25rem)' : 'translateX(0)';
        sBtn.setAttribute('aria-checked', isActivityEnabled ? 'true' : 'false');
      }
      const sTitle = document.getElementById('settingsStepsTitle');
      if (sTitle) sTitle.style.color = isDark ? '#9ec0c4' : '';
      if (statusText) {
        if (!isActivityEnabled) {
          statusText.textContent = '현재: 끔';
          statusText.style.color = isDark ? '#889295' : '#6b7280';
        } else {
          const parts = [];
          if (activityGranted.sleep) parts.push('잠');
          if (activityGranted.steps) parts.push('걸음');
          statusText.textContent = parts.length ? `현재: ${parts.join('·')} 함께 보는 중` : '현재: 켜짐';
          statusText.style.color = activeColor;
        }
      }
    }

    // 테마: 기존 카드의 모양을 그대로 따른다
    function applyActivityTheme() {
      const pairs = [
        ['reportActivityCard', 'reportChartCard'],
        ['reportSleepCard', 'reportChartCard'],
        ['activityLabel', 'chartLabel'],
        ['sleepChartLabel', 'chartLabel'],
        ['settingsActivityCard', 'settingsMedCard'],
        ['settingsActivityTitle', 'settingsMedTitle'],
        ['settingsActivityDesc', 'settingsMedDesc']
      ];
      pairs.forEach(([to, from]) => {
        const a = document.getElementById(to), b = document.getElementById(from);
        if (a && b) a.className = b.className;
      });
      ['activityDetail', 'sleepChartDetail'].forEach(id => {
        const detail = document.getElementById(id);
        if (detail) detail.className = 'text-[10.5px] mt-1 px-1 leading-relaxed ' +
          (getEffectiveTheme(currentTheme) === 'dark' ? 'text-white/60' : 'text-gray-500');
      });
      updateActivitySettingUI();
    }

    function formatSleepMin(min) {
      const h = Math.floor(min / 60), m = min % 60;
      if (h && m) return `${h}시간 ${m}분`;
      if (h) return `${h}시간`;
      return `${m}분`;
    }

    function renderActivityData() {
      const days = reportActivityDays();
      try { renderSleepChart(days); } catch (err) { console.warn('renderSleepChart error:', err); }
      const card = document.getElementById('reportActivityCard');
      if (!card) return;
      // 1.2.8: 잠은 따로 그리고(renderSleepChart), 여기는 걸음만 (안드로이드 앱 + 걸음 기록 켬)
      const showSteps = isActivityEnabled && hasActivityBridge() && activityGranted.steps;
      card.style.display = showSteps ? 'block' : 'none';
      if (!showSteps) return;
      try {
        const SVG_NS = 'http://www.w3.org/2000/svg';
        const chartPathEl = document.getElementById('chartPath');
        const color = (chartPathEl && chartPathEl.getAttribute('stroke')) || '#597075';
        const { d1, diffDays, drawDays } = getReportRange();
        const X0 = 22, X1 = 254;
        const dayW = (X1 - X0) / drawDays;
        const barW = dayBarWidth(dayW, svgUnit(document.getElementById('activitySvg'), 260)); // 1.2.13: 잠·스펙트럼과 같은 굵기
        const byDate = new Map(days.map(d => [d.date, d]));
        const dayKey = (i) => { const d = new Date(d1); d.setDate(d1.getDate() + i); return localDateKey(d); };
        ['activitySleep', 'activitySteps'].forEach(id => { const el = document.getElementById(id); if (el) el.textContent = ''; });
        const labelEl = document.getElementById('activityLabel');
        if (labelEl) labelEl.textContent = '걸음';
        // 칼라: 3천 걸음 기준 1천 걸음마다 기분 색처럼 (모자라면 빨강 쪽, 넘치면 노랑 쪽)
        const g = document.getElementById('activitySteps');
        const top = 6, base = 70, h = base - top;
        // 눈금 (1.2.8, 사용자: 단위·기준선이 있어야): 5k마다, 꼭대기는 1만(넘으면 늘어남)
        const mkS = (tag, attrs) => { const el = document.createElementNS(SVG_NS, tag); Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v))); g.appendChild(el); return el; };
        const SMAX = stepsMaxOf(days);
        stepsTicks(SMAX).forEach(v => {
          const yy = (base - h * v / SMAX).toFixed(1);
          mkS('line', { x1: X0, x2: X1, y1: yy, y2: yy, stroke: color, 'stroke-width': v ? 0.5 : 0.6, opacity: v ? 0.14 : 0.25, 'stroke-dasharray': v ? '2,2' : '' });
          const t = mkS('text', { x: 11, y: (parseFloat(yy) + 2.6).toFixed(1), 'text-anchor': 'middle', 'font-size': 7, fill: color, opacity: 0.6 });
          t.textContent = v ? (v / 1000) + 'k' : '0';
        });
        for (let i = 0; i < diffDays; i++) {
          const key = dayKey(i);
          const rec = byDate.get(key);
          const v = rec ? rec.steps : null;
          const cx = X0 + (i + 0.5) * dayW;
          if (v === null || v === undefined) {
            const dash = document.createElementNS(SVG_NS, 'line');
            dash.setAttribute('x1', (cx - barW / 2).toFixed(2)); dash.setAttribute('x2', (cx + barW / 2).toFixed(2));
            dash.setAttribute('y1', (base - 1.5).toFixed(1)); dash.setAttribute('y2', (base - 1.5).toFixed(1));
            dash.setAttribute('stroke', color); dash.setAttribute('stroke-width', '0.8'); dash.setAttribute('opacity', '0.25');
            g.appendChild(dash);
            continue;
          }
          const bh = Math.max(0.8, Math.min(1, v / SMAX) * h);
          const rect = document.createElementNS(SVG_NS, 'rect');
          rect.setAttribute('x', (cx - barW / 2).toFixed(2)); rect.setAttribute('y', (base - bh).toFixed(2));
          rect.setAttribute('width', barW.toFixed(2)); rect.setAttribute('height', bh.toFixed(2));
          rect.setAttribute('rx', Math.min(1.2, barW / 2).toFixed(2));
          // 1.2.13 (사용자 11.27): 오늘은 하루가 끝나지 않았으니 '모자람' 색을 칠하지 않고 옅은 회색으로 (다음 날 색이 입혀짐)
          const isToday = i === diffDays - 1;
          rect.setAttribute('fill', isToday ? '#9aa5a8' : (chartColorOn ? moodColorAt((v - 3000) / 1000) : color)); if (!isToday) moodEdgeEl(rect);
          rect.setAttribute('opacity', isToday ? (key === activitySelectedDate ? '0.6' : '0.4') : (key === activitySelectedDate ? '0.95' : (chartColorOn ? '0.8' : '0.6')));
          g.appendChild(rect);
        }
        const detail = document.getElementById('activityDetail');
        if (detail) {
          let key = activitySelectedDate;
          if (!key) { const w = days.filter(d => d.steps !== null); key = w.length ? w[w.length - 1].date : null; }
          const rec = key ? byDate.get(key) : null;
          if (!key) detail.textContent = '아직 읽어 온 기록이 없어요';
          else {
            const dt = parseLocalDate(key);
            const wd = ['일', '월', '화', '수', '목', '금', '토'][dt.getDay()];
            detail.textContent = `${dt.getMonth() + 1}.${dt.getDate()} (${wd}) · ` + ((!rec || rec.steps === null) ? '걸음 기록 없음' : `걸음 ${rec.steps.toLocaleString('ko-KR')}`);
          }
        }
      } catch (err) {
        console.warn('renderActivityData error:', err);
      }
    }

    // 잠 띠 그리기 (1.2.8): 함께 보기 '잠' 칸 · 크게 보기 · 보내기 사진이 같이 쓴다.
    // o = { mk(tag, attrs, parent), axis(눈금 놓을 곳), bands(띠 놓을 곳), days(reportActivityDays), cx(i) 칸 가운데, dayW,
    //       T, B(위·아래), labelX, labelSize, lineX0, lineX1, color, light, selectedKey }
    // 1.2.14 (사용자 12.1): 잠 그래프 모양 — 'band' 띠(잔 때 세로 띠) / 'line' 선(잠든 시각·일어난 시각 꺾은선, 그래프 실험실 '잠 시각 나'처럼)
    let sleepChartMode = (function() { try { return localStorage.getItem('lifeguard_sleep_chart') === 'line' ? 'line' : 'band'; } catch (_) { return 'band'; } })();
    const SLEEP_LINE_BED = '#7b8fb8', SLEEP_LINE_UP = '#d9a24f'; // 그래프 색 '칼라'일 때 (흑백이면 테마 한 색: 잠든 때 실선, 일어난 때 점선)
    function setSleepChartMode(m, e) {
      if (e && e.stopPropagation) e.stopPropagation();
      sleepChartMode = m === 'line' ? 'line' : 'band';
      try { localStorage.setItem('lifeguard_sleep_chart', sleepChartMode); } catch (_) {}
      triggerHaptic();
      updateSleepModeSwitch();
      renderActivityData();
      if (chartZoomState) drawChartZoom();
    }
    function updateSleepModeSwitch() {
      // 1.2.14: 기분 기록 스위치(#chartModeSwitch)와 같은 모양 — 고른 쪽만 그래프 색으로 채움
      const dark = getEffectiveTheme(currentTheme) === 'dark';
      const cp = document.getElementById('chartPath');
      const acc = (cp && cp.getAttribute('stroke')) || (dark ? '#9ec0c4' : '#597075');
      document.querySelectorAll('#sleepModeSwitch button[data-v], #chartZoomSleepSwitch button[data-v]').forEach(b => {
        const on = b.dataset.v === sleepChartMode;
        b.style.backgroundColor = on ? acc : 'transparent'; b.style.color = on ? (dark ? '#141718' : '#ffffff') : acc;
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      const mz = document.querySelector('#chartModeSwitch button[aria-label="그래프 크게 보기"]'); // 크게 보기 단추 색도 기분 카드와 같게
      const mzc = mz ? getComputedStyle(mz).color : acc;
      document.querySelectorAll('#sleepModeSwitch .sleep-zoom-btn').forEach(b => { b.style.color = mzc; });
    }
    function sleepLineColors(o) { return chartColorOn ? [SLEEP_LINE_BED, SLEEP_LINE_UP] : [o.color, o.color]; }
    function drawSleepStrip(o) {
      const rel = (m) => ((m - 18 * 60) % 1440 + 1440) % 1440; // 오후 6시를 0으로
      const span = (x) => { const a = rel(x.start); let b = rel(x.end); if (b <= a) b = Math.min(1440, a + sleepDur(x)); return [a, b]; };
      const line = sleepChartMode === 'line';
      let lo = 180, hi = 900; // 적어도 오후 9시~오전 9시
      o.days.forEach(d => (d.segs || []).forEach(x => { if (line && x.kind !== 'night') return; const [a, b] = span(x); lo = Math.min(lo, a); hi = Math.max(hi, b); }));
      lo = Math.max(0, Math.floor(lo / 180) * 180); hi = Math.min(1440, Math.ceil(hi / 180) * 180);
      const T = o.T, B = o.B;
      const y = (r) => T + (Math.min(hi, Math.max(lo, r)) - lo) / (hi - lo) * (B - T);
      const stepH = Math.max(o.minStep || 180, (B - T) / ((hi - lo) / 180) < o.labelSize * 1.25 ? 360 : 180);
      for (let r = lo; r <= hi; r += 180) {
        const hh = (18 + r / 60) % 24;
        o.mk('line', { x1: o.lineX0, x2: o.lineX1, y1: y(r).toFixed(1), y2: y(r).toFixed(1), stroke: o.color, 'stroke-width': hh === 0 ? 0.7 : 0.5, opacity: hh === 0 ? 0.28 : 0.14, 'stroke-dasharray': hh === 0 ? '' : '2,2' }, o.axis);
        if (hh % (stepH / 60) === 0) {
          const t = o.mk('text', { x: o.labelX, y: (y(r) + o.labelSize * 0.35).toFixed(1), 'text-anchor': 'middle', 'font-size': o.labelSize, fill: o.color, opacity: 0.6 }, o.axis);
          t.textContent = String(hh);
        }
      }
      const bandW = o.bandW || Math.min(o.maxBand || 9, Math.max(1.6, o.dayW * 0.62));
      if (line) {
        // 선: 날마다 밤잠의 잠든 시각·일어난 시각 두 점, 이웃한 날끼리 잇는다 (기록 없는 날에서 끊김). 옅은 띠 = 평소(가운데값) 앞뒤 1시간
        const pts = o.days.map(rec => { const n = rec && rec.segs ? rec.segs.find(x => x.kind === 'night') : null; if (!n) return null; const [a, b] = span(n); return { a, b }; });
        const med = (arr) => { const v = arr.filter(x => x != null).sort((p, q) => p - q); return v.length ? v[Math.floor(v.length / 2)] : null; };
        const mA = med(pts.map(p => p && p.a)), mB = med(pts.map(p => p && p.b));
        [mA, mB].forEach(m => { if (m == null) return; const y1 = y(m - 60), y2 = y(m + 60); o.mk('rect', { x: o.lineX0, y: y1.toFixed(1), width: o.lineX1 - o.lineX0, height: Math.max(0, y2 - y1).toFixed(1), fill: o.color, opacity: 0.07 }, o.bands); });
        const [cBed, cUp] = sleepLineColors(o), r = Math.max(1.3, Math.min(3.2, bandW / 2.6)), sw = Math.max(1, Math.min(2.2, bandW / 5));
        // 1.2.14 (사용자 12.1 "꺾은선 가운데를 옅은 색으로 칠해서 잠잔 시간임을 알려주면 좋겠음"): 두 선 사이 = 잔 시간, 옅게 칠함. 기록이 이어진 날끼리 한 덩어리, 하루뿐이면 좁은 칸
        { const runs = []; let cur = null;
          pts.forEach((p, i) => { if (!p) { cur = null; return; } if (!cur) runs.push(cur = []); cur.push(i); });
          runs.forEach(run => {
            const xs = run.map(i => o.cx(i)), w = run.length === 1 ? Math.max(1.5, o.dayW * 0.3) : 0;
            const top = run.map((i, j) => `${(xs[j] - (j === 0 ? w : 0)).toFixed(2)},${y(pts[i].a).toFixed(2)}`);
            if (w) top.push(`${(xs[0] + w).toFixed(2)},${y(pts[run[0]].a).toFixed(2)}`);
            const bot = run.map((i, j) => `${xs[j].toFixed(2)},${y(pts[i].b).toFixed(2)}`).reverse();
            if (w) { bot.length = 0; bot.push(`${(xs[0] + w).toFixed(2)},${y(pts[run[0]].b).toFixed(2)}`, `${(xs[0] - w).toFixed(2)},${y(pts[run[0]].b).toFixed(2)}`); }
            o.mk('polygon', { points: top.concat(bot).join(' '), fill: chartColorOn ? cBed : o.color, opacity: chartColorOn ? 0.18 : 0.13, stroke: 'none' }, o.bands);
          }); }
        // 1.2.14 (사용자 12.1 "깬 때는 동그라미… 줄이 보이니 보이지 않게 / 칼라일 때도 모양은 똑같이 색깔은 다르게"):
        // 선은 동그라미 테두리에서 멈춘다(속 빈 동그라미 안으로 줄이 지나가지 않게). 일어난 때 = 점선 + 속 빈 동그라미, 칼라·흑백 모양 같음
        [['a', cBed, ''], ['b', cUp, `${(sw * 2.5).toFixed(1)},${(sw * 1.6).toFixed(1)}`]].forEach(([k, col, dash]) => {
          let d = '';
          const gap = r + sw * 0.4;
          pts.forEach((p, i) => { const q = pts[i - 1]; if (!p || !q) return;
            const x1 = o.cx(i - 1), y1 = y(q[k]), x2 = o.cx(i), y2 = y(p[k]), L = Math.hypot(x2 - x1, y2 - y1);
            if (L <= gap * 2) return; const ux = (x2 - x1) / L, uy = (y2 - y1) / L;
            d += `M${(x1 + ux * gap).toFixed(2)},${(y1 + uy * gap).toFixed(2)}L${(x2 - ux * gap).toFixed(2)},${(y2 - uy * gap).toFixed(2)}`; });
          if (d) o.mk('path', { d, fill: 'none', stroke: col, 'stroke-width': sw.toFixed(2), 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'stroke-dasharray': dash, opacity: 0.9 }, o.bands);
          pts.forEach((p, i) => { if (!p) return; const sel = o.days[i].date === o.selectedKey;
            o.mk('circle', { cx: o.cx(i).toFixed(2), cy: y(p[k]).toFixed(2), r: (sel ? r * 1.35 : r).toFixed(2), fill: col, 'fill-opacity': k === 'b' ? 0 : 1, stroke: col, 'stroke-width': (sw * 0.8).toFixed(2) }, o.bands); });
        });
        o.days.forEach((rec, i) => { if (rec && rec.date === o.selectedKey && o.highlight) o.mk('rect', { x: (o.cx(i) - o.dayW / 2 + 0.3).toFixed(2), y: T - 3, width: (o.dayW - 0.6).toFixed(2), height: B - T + 6, rx: 2, fill: o.color, opacity: 0.07 }, o.bands); });
        return;
      }
      o.days.forEach((rec, i) => {
        if (!rec || rec.sleep_min === null || rec.sleep_min === undefined) return;
        const cx = o.cx(i);
        const selected = rec.date === o.selectedKey;
        const tone = chartColorOn ? moodColorAt(rec.sleep_min / 60 - 6, o.light) : o.color;
        if (rec.segs && rec.segs.length) {
          // 1.2.14 (사용자 12.1 "깬 시간을 주홍색으로 칠하고 있는데. 이걸 아무것도 칠하게 하지 마"): 밤중에 깬 때는 칠하지 않고 비워 둔다 (밤잠 띠에서 도려냄)
          const wakes = rec.segs.filter(x => x.kind === 'wake').map(span);
          rec.segs.forEach(x => {
            if (x.kind === 'wake') return;
            let pieces = [span(x)];
            if (x.kind === 'night') wakes.forEach(([wa, wb]) => { pieces = pieces.flatMap(([a, b]) => (wb <= a || wa >= b) ? [[a, b]] : [[a, wa], [wb, b]].filter(([p, q]) => q - p > 0)); });
            pieces.forEach(([a, b]) => {
              const y1 = y(a), y2 = Math.max(y(b), y1 + 1.2);
              const el = o.mk('rect', { x: (cx - bandW / 2).toFixed(2), y: y1.toFixed(2), width: bandW.toFixed(2), height: (y2 - y1).toFixed(2), rx: Math.min(2, bandW / 2, (y2 - y1) / 2).toFixed(2),
                fill: tone, opacity: x.kind === 'nap' ? 0.32 : (selected ? 0.95 : (chartColorOn ? 0.8 : 0.62)) }, o.bands);
              if (x.kind !== 'nap') moodEdgeEl(el);
            });
          });
        } else {
          // 시각 모름(숫자로 적음·워치): 띠를 지어내지 않고 잔 시간만 숫자로
          const t = o.mk('text', { x: cx.toFixed(2), y: ((T + B) / 2 + o.labelSize * 0.35).toFixed(1), 'text-anchor': 'middle', 'font-size': Math.min(o.labelSize, Math.max(o.labelSize * 0.6, o.dayW * 0.7)).toFixed(1), fill: tone, opacity: selected ? 1 : 0.75, 'font-weight': 700 }, o.bands);
          t.textContent = String(Math.round(rec.sleep_min / 30) / 2);
        }
        if (selected && o.highlight) o.mk('rect', { x: (cx - o.dayW / 2 + 0.3).toFixed(2), y: T - 3, width: (o.dayW - 0.6).toFixed(2), height: B - T + 6, rx: 2, fill: o.color, opacity: 0.07 }, o.bands);
      });
    }
    function sleepStripHasData(days) { return sleepEnabled && days.some(d => d.sleep_min !== null && d.sleep_min !== undefined); }

    // 잠 그래프 (1.2.8): 날마다 세로 띠. 위가 전날 저녁, 아래가 낮. 칸은 아침에 깬 날 (기분 그래프와 같은 칸).
    // 시각이 있는 날(시계로 적음·자동)은 잠든~깬 띠 + 깬 때 주황 + 낮잠 옅은 띠.
    // 시각을 모르는 날(숫자로 적음·워치)은 띠 대신 잔 시간을 숫자로 (지어내지 않는다).
    function renderSleepChart(days) {
      const card = document.getElementById('reportSleepCard');
      const svg = document.getElementById('sleepChartSvg');
      if (!card || !svg) return;
      const hcSleep = isActivityEnabled && hasActivityBridge() && activityGranted.sleep;
      const any = days.some(d => d.sleep_min !== null);
      const visible = sleepEnabled && (any || hcSleep);
      card.style.display = visible ? 'block' : 'none';
      if (!visible) return;
      const SVG_NS = 'http://www.w3.org/2000/svg';
      const mk = (tag, attrs) => { const el = document.createElementNS(SVG_NS, tag); Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v))); return el; };
      const chartPathEl = document.getElementById('chartPath');
      const color = (chartPathEl && chartPathEl.getAttribute('stroke')) || '#597075';
      const { d1, diffDays, drawDays } = getReportRange();
      const X0 = 22, X1 = 254;
      const dayW = (X1 - X0) / drawDays;
      const dayKey = (i) => { const d = new Date(d1); d.setDate(d1.getDate() + i); return localDateKey(d); };
      const byDate = new Map(days.map(d => [d.date, d]));
      svg.textContent = '';
      drawSleepStrip({ mk: (t, a, p) => { const el = mk(t, a); (p || svg).appendChild(el); return el; }, axis: svg, bands: svg, days, cx: (i) => X0 + (i + 0.5) * dayW, dayW,
        T: 8, B: 106, labelX: 12, labelSize: 7.5, lineX0: X0, lineX1: X1, color, light: false, selectedKey: activitySelectedDate, highlight: true,
        bandW: dayBarWidth(dayW, svgUnit(svg, 260)) }); // 1.2.13: 걸음·스펙트럼과 같은 굵기
      // 아래 날짜: 처음과 끝
      const fmtD = (k) => { const d = parseLocalDate(k); return `${d.getMonth() + 1}.${d.getDate()}`; };
      const sl0 = document.getElementById('sleepChartStart'); if (sl0) sl0.textContent = fmtD(dayKey(0));
      const legend = document.getElementById('sleepChartLegend');
      updateSleepModeSwitch();
      if (legend) {
        if (sleepChartMode === 'line') { const [cb, cu] = sleepLineColors({ color });
          legend.innerHTML = `<span class="flex items-center gap-1"><i style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${cb}"></i>잠든 때</span>` +
            `<span class="flex items-center gap-1"><i style="display:inline-block;width:9px;height:7px;border-radius:2px;background:${chartColorOn ? cb : color};opacity:${chartColorOn ? .3 : .22}"></i>잔 시간</span>` +
            `<span class="flex items-center gap-1"><i style="display:inline-block;width:7px;height:7px;border-radius:50%;background:transparent;border:1.5px solid ${cu};box-sizing:border-box"></i>일어난 때</span>`; }
        else legend.innerHTML = `<span class="flex items-center gap-1"><i style="display:inline-block;width:6px;height:10px;border-radius:2px;background:${color};opacity:.65"></i>잔 때</span>` +
          `<span class="flex items-center gap-1"><i style="display:inline-block;width:6px;height:10px;border-radius:2px;background:${color};opacity:.3"></i>낮잠</span>`;
      }
      // 고른 날(없으면 가장 최근 잠)의 숫자
      const detail = document.getElementById('sleepChartDetail');
      if (detail) {
        let key = activitySelectedDate && byDate.get(activitySelectedDate) && byDate.get(activitySelectedDate).sleep_min !== null ? activitySelectedDate : null;
        const emptyPick = !key && activitySelectedDate; // 1.2.12: 적은 게 없는 날을 누르면 그날에 '잠 기록 없음' (예전엔 다른 날로 돌아감)
        if (!key && !emptyPick) { const w = days.filter(d => d.sleep_min !== null); key = w.length ? w[w.length - 1].date : null; }
        const rec = key ? byDate.get(key) : null;
        if (emptyPick) {
          const dt = parseLocalDate(activitySelectedDate);
          detail.textContent = `${dt.getMonth() + 1}.${dt.getDate()} (${['일', '월', '화', '수', '목', '금', '토'][dt.getDay()]}) · 잠 기록 없음`;
        }
        else if (!rec) { detail.textContent = '아직 적은 잠이 없어요. 첫 화면 위 침대를 눌러 적어요.'; }
        else {
          const dt = parseLocalDate(key);
          const wd = ['일', '월', '화', '수', '목', '금', '토'][dt.getDay()];
          // 1.2.9 (사용자): 간략히 — 날짜 · 잠 · 깸 · 낮잠. 잠은 낮잠을 뺀 밤잠
          const parts = [`${dt.getMonth() + 1}.${dt.getDate()} (${wd})`];
          const nap = rec.nap_min || 0;
          parts.push(`잠 ${formatSleepMin(Math.max(0, rec.sleep_min - nap))}`);
          if (rec.wake_count !== null && rec.wake_count !== undefined) parts.push(`깸 ${rec.wake_count}번`);
          if (nap) parts.push(`낮잠 ${formatSleepMin(nap)}`);
          detail.textContent = parts.join(' · ');
        }
      }
    }

    // 막대를 누르면 그날의 숫자를 보여 준다
    function selectActivityDay(e, svgId) {
      if (e && e.stopPropagation) e.stopPropagation();
      const svg = document.getElementById(svgId || 'activitySvg');
      if (!svg || !e) return;
      const rect = svg.getBoundingClientRect();
      if (!rect.width) return;
      // 1.2.12: 넓은 화면에서는 그림 양옆에 빈 칸이 생겨 날짜가 1~3일 밀렸다 → 그림 좌표로 바꿔서 본다
      let x = (e.clientX - rect.left) / rect.width * 260;
      try {
        const m = svg.getScreenCTM();
        if (m) { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; x = pt.matrixTransform(m.inverse()).x; }
      } catch (_) {}
      const { d1, diffDays, drawDays } = getReportRange();
      const X0 = 22, X1 = 254;
      if (x < X0 || x > X1) return;
      const i = Math.max(0, Math.floor((x - X0) / ((X1 - X0) / drawDays)));
      if (i >= diffDays) return; // 아직 오지 않은 날
      const d = new Date(d1); d.setDate(d1.getDate() + i);
      activitySelectedDate = localDateKey(d);
      triggerHaptic();
      renderActivityData();
    }

    // 설정의 샘플 채우기용 (그래프 확인)
    function fillActivitySample(start, days) {
      const sleeps = [430, 415, 360, 300, 270, 330, 420, 455, 510, 540, 495, 440, 425, null];
      const wakes = [2, 1, 3, 4, 5, 3, 2, 1, 2, 3, 2, 2, null, null];
      const naps = [0, 0, 0, 0, 0, 0, 40, 0, 60, 90, 0, 0, 0, 0];
      const steps = [6200, 7400, 9800, 12400, 14100, 11000, 7600, 4200, 2100, 1800, null, 3900, 5600, 6100];
      activityDaily = [];
      for (let i = 0; i < days; i++) {
        const d = new Date(start); d.setDate(start.getDate() + i);
        const sl = sleeps[i % sleeps.length];
        activityDaily.push({
          date: localDateKey(d),
          sleep_min: sl === null ? null : sl + (naps[i % naps.length] || 0),
          nap_min: sl === null ? null : (naps[i % naps.length] || 0),
          wake_count: sl === null ? null : wakes[i % wakes.length],
          steps: steps[i % steps.length]
        });
      }
      saveActivity();
    }
