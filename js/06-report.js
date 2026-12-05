// 라이프가드 06-report.js — 1.3.0 (사용자 12.5 "이젠 코드 파일 나누어도 될 것 같음")에 index.html의 큰 스크립트에서 그대로 떼어 냄.
// 모든 js 파일은 한 이름 공간(전역)을 함께 쓴다. index.html에 적힌 순서대로 불러야 한다. 지도: docs/CODE_MAP.md

    // 1.2.8 설정 두 칸 (사용자 결정): [기본] 이름·복약·매일 알림·기록 지키기 / [상세] 나머지 설정.
    // 설정을 열면 늘 기본 칸부터. 앱 기능(잠 기록·곡선·테마 등)은 상세 칸 안의 스위치로 하나씩.
    let settingsTab = 'basic';
    function updateSettingsTabUI() {
      const m = document.getElementById('settingsModal');
      if (m) m.dataset.tab = settingsTab;
      const sw = document.getElementById('uiModeSwitch');
      const dark = getEffectiveTheme(currentTheme) === 'dark';
      [sw].forEach(box => {
        if (!box) return;
        box.querySelectorAll('button').forEach(b => {
          const on = b.dataset.v === settingsTab;
          b.style.background = on ? (dark ? '#9ec0c4' : '#597075') : 'transparent';
          b.style.color = on ? (dark ? '#141718' : '#fff') : (dark ? 'rgba(255,255,255,0.6)' : '#597075');
        });
      });
      const vb = document.getElementById('surveyEnabledBtn');
      const vk = document.getElementById('surveyEnabledKnob');
      if (vb && vk) {
        const on = surveyEnabled();
        vb.style.backgroundColor = on ? getThemeColor() : 'rgba(128,128,128,0.4)';
        vk.style.transform = on ? 'translateX(1.25rem)' : 'translateX(0)';
        vb.setAttribute('aria-checked', on ? 'true' : 'false');
      }
      const sb = document.getElementById('sleepEnabledBtn');
      const sk = document.getElementById('sleepEnabledKnob');
      if (sb && sk) {
        sb.style.backgroundColor = sleepEnabled ? getThemeColor() : 'rgba(128,128,128,0.4)';
        sk.style.transform = sleepEnabled ? 'translateX(1.25rem)' : 'translateX(0)';
        sb.setAttribute('aria-checked', sleepEnabled ? 'true' : 'false');
      }
      // 상세 칸 묶음 카드 색 (테마 따라)
      const eff = getEffectiveTheme(currentTheme);
      document.querySelectorAll('#settingsModal .dcard').forEach(c => {
        c.style.background = dark ? '#222628' : (eff === 'neutral' ? 'rgba(255,255,255,0.7)' : '#ffffff');
        c.style.borderColor = dark ? '#333a3d' : (eff === 'neutral' ? '#dce2dc' : '#f3f4f6');
        c.style.setProperty('--dline', dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)');
      });
      document.querySelectorAll('#settingsModal .dhead').forEach(h => { h.style.color = dark ? 'rgba(255,255,255,0.45)' : '#9ca3af'; });
      document.querySelectorAll('#settingsModal .sdesc').forEach(d => { d.style.color = dark ? 'rgba(255,255,255,0.5)' : '#6b7280'; });
      ['settingsSleepTitle', 'settingsStepsTitle', 'settingsSurveyTitle', 'settingsHapticTitle', 'settingsChartColorTitle', 'settingsThemeRowTitle', 'settingsTouchRowTitle', 'settingsMoodSizeTitle'].forEach(id => {
        const t = document.getElementById(id);
        if (t) t.style.color = dark ? '#9ec0c4' : '';
      });
      const accent = dark ? '#9ec0c4' : (getEffectiveTheme(currentTheme) === 'neutral' ? '#455a5c' : '#597075');
      // 테마 동그라미: 고른 것에 고리
      document.querySelectorAll('#themeDots button').forEach(b => {
        const on = b.dataset.v === currentTheme;
        const dot = b.querySelector('.dot'), lbl = b.querySelector('.lbl');
        // 1.2.11 (사용자): 동그라미는 모두 24 그대로(고리 없음), 고른 것은 아래 글자에 배경색을 칠한다
        if (dot) dot.style.boxShadow = `inset 0 0 0 1px ${dark ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.15)'}`;
        if (lbl) {
          lbl.style.padding = '1px 7px'; lbl.style.borderRadius = '999px'; lbl.style.lineHeight = '1.5';
          lbl.style.background = on ? accent : 'transparent';
          lbl.style.color = on ? (dark ? '#141718' : '#fff') : (dark ? 'rgba(255,255,255,0.55)' : '#6b7280');
          lbl.style.fontWeight = on ? '700' : '500';
        }
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      // 터치: 파문 · 숨결 · 별빛 / 기분 크기: 기본 · 크게 · 더 크게
      document.querySelectorAll('#touchSeg button, #moodSizeSeg button').forEach(b => {
        const on = b.dataset.v === (b.parentElement.id === 'moodSizeSeg' ? moodSize : currentTouchStyle);
        b.style.background = on ? (dark ? '#9ec0c4' : '#597075') : 'transparent';
        b.style.color = on ? (dark ? '#141718' : '#fff') : (dark ? 'rgba(255,255,255,0.6)' : '#597075');
      });
      // 글자 크기 칸은 이름 칸과 같은 모양
      const fc = document.getElementById('settingsFontCard'), pcard = document.getElementById('settingsPatientCard');
      if (fc && pcard) fc.className = 'stab-basic ' + pcard.className.replace('space-y-2', '');
    }
    function setSettingsTab(tab, e) {
      if (e && e.stopPropagation) e.stopPropagation();
      tab = tab === 'detail' ? 'detail' : 'basic';
      if (tab === settingsTab) return;
      settingsTab = tab;
      triggerHaptic();
      updateSettingsTabUI();
      const m = document.getElementById('settingsModal');
      if (m) m.scrollTop = 0;
    }

    // 설정 설명 (1.2.8 사용자 결정: 설정 화면에는 설명을 빼고, 설명은 따로 모아 본다)
    function openSettingsHelp(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      triggerHaptic();
      const app = !!window.AndroidBridge;
      // 1.2.12 (사용자: "길고 어려움, 다 들어야 함?"): 항목마다 한 줄로
      const items = [
        ['💊 복약', '약을 먹지 않으면 꺼 두세요.'],
        app ? ['🔔 알림', '정한 시각에 기분을 물어요.'] : null,
        ['🛟 기록 지키기', '폰을 바꿔도 기록이 그대로예요.'],
        ['글자 크기', '글자를 크게 볼 수 있어요.'],
        ['테마', '화면 바탕색을 골라요.'],
        ['그래프 색', '그래프를 한 색이나 여러 색으로 봐요.'],
        ['터치', '누를 때 퍼지는 모양이에요.'],
        ['기분 모양', '기분 단추 모양을 바꿔요.'],
        ['잠 기록', '켜면 잠을 적을 수 있어요.'],
        app ? ['걸음 기록', '하루 걸음 수를 보여 줘요.'] : null,
        ['설문', '켜면 설문을 할 수 있어요.']
      ].filter(Boolean);
      const dark = getEffectiveTheme(currentTheme) === 'dark';
      const sub = dark ? 'text-white/60' : 'text-gray-500';
      const head = dark ? 'text-[#9ec0c4]' : 'text-[#597075]';
      cloudSheet(
        '<div class="font-bold text-[15px] ' + head + '">설정 설명</div>' +
        items.map(([t, d]) => '<div><div class="font-bold text-[12.5px] ' + head + '">' + t + '</div><p class="text-[12px] leading-relaxed ' + sub + '">' + d + '</p></div>').join('') +
        cloudBtn('닫기', 'closeCloudSheet(event)', false)
      , 'help');
    }

    // 잠 기록 (1.2.8): 새로 설치하면 꺼짐, 이미 쓰던 사람은 켜진 그대로. 끄면 첫 화면 침대와 함께 보기·보내기의 잠이 숨는다 (기록은 남음)
    let sleepEnabled = (function() {
      try {
        let v = localStorage.getItem('lifeguard_sleep_enabled');
        if (v !== 'true' && v !== 'false') {
          const used = ['lifeguard_mood_records', 'lifeguard_pill_records', 'lifeguard_theme', 'lifeguard_doctor_notes', 'lifeguard_med_enabled', 'lifeguard_sleep_log']
            .some(k => localStorage.getItem(k) !== null);
          v = used ? 'true' : 'false';
          localStorage.setItem('lifeguard_sleep_enabled', v);
        }
        return v === 'true';
      } catch (_) { return true; }
    })();
    document.body.dataset.sleep = sleepEnabled ? 'on' : 'off';
    function toggleSleepEnabled(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      sleepEnabled = !sleepEnabled;
      try { localStorage.setItem('lifeguard_sleep_enabled', sleepEnabled ? 'true' : 'false'); } catch (_) {}
      document.body.dataset.sleep = sleepEnabled ? 'on' : 'off';
      triggerHaptic();
      updateSettingsTabUI();
      try { renderReportData(); } catch (_) {}
      try { renderActivityData(); } catch (_) {}
    }

    // 설문 (1.2.9, 사용자): 상세 설정 스위치로 함께 보기의 설문 칸을 보이거나 숨긴다.
    // 정한 적 없으면: 설문을 한 번이라도 했으면 켬, 아니면 끔. (DB에서 기록을 불러오면 값도 같이 온다)
    function surveyEnabled() {
      try {
        const v = localStorage.getItem('lifeguard_survey_enabled');
        if (v === 'true' || v === 'false') return v === 'true';
        return safeJsonParse('lifeguard_surveys', []).length > 0;
      } catch (_) { return false; }
    }
    function toggleSurveyEnabled(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      try { localStorage.setItem('lifeguard_survey_enabled', surveyEnabled() ? 'false' : 'true'); } catch (_) {}
      triggerHaptic();
      updateSettingsTabUI();
      try { renderSurveyCard(); } catch (_) {}
    }

    // 보고서 그래프 보기 방식: 'bar'(기본, 기록 그대로) / 'curve'(흐름). 이 기기에만 기억한다.
    let chartMode = (function() {
      try { return localStorage.getItem('lifeguard_chart_mode') === 'curve' ? 'curve' : 'bar'; }
      catch (_) { return 'bar'; }
    })();

    function setChartMode(mode, e) {
      if (e && e.stopPropagation) e.stopPropagation();
      chartMode = mode === 'curve' ? 'curve' : 'bar';
      try { localStorage.setItem('lifeguard_chart_mode', chartMode); } catch (_) {}
      triggerHaptic();
      try { updateSettingsTabUI(); } catch (_) {}
      renderReportData();
      if (chartZoomState) drawChartZoom(); // 크게 보기에서 바꿨으면 큰 그래프도 다시
    }

    function formatPeriodDuration(days) {
      if (days <= 0) return '0일 중';
      if (days === 1) return '1일 중';
      if (days < 30) return `${days}일 중`;
      if (days < 365) {
        const months = Math.max(1, Math.round(days / 30.4));
        return `${months}개월 중`;
      }
      const years = Math.max(1, Math.round(days / 365));
      return `${years}년 중`;
    }

    // 실제 입력된 기분/복약/진료구간 데이터 계산 및 리포트 화면 동적 렌더링
    // 하루 칸 안에서 기록 사이를 '시간차'대로 벌린다 (1.2.6, 사용자 요청: 칸을 똑같이 나누지 않고).
    // 칸 너비 = 24시간. 그날 기록 묶음은 칸 가운데에 놓는다 → 하루 한 번 찍은 날은 늘 칸 가운데 (사용자 결정).
    // 너무 가까운 기록(몇 분 차이)은 막대가 겹치지 않을 만큼만 살짝 벌린다.
    // recs는 시간 순서로 정렬된 [{t}], 돌려주는 값은 같은 순서의 x 좌표들
    function placeRecordsByTime(recs, x0, dayW, barW) {
      const gap = Math.min(barW * 1.25, dayW / Math.max(1, recs.length));
      const lo = x0 + gap / 2, hi = x0 + dayW - gap / 2;
      const midT = recs.length ? (recs[0].t + recs[recs.length - 1].t) / 2 : 0;
      const xs = recs.map(r => Math.min(hi, Math.max(lo, x0 + dayW / 2 + (r.t - midT) / 86400000 * dayW)));
      for (let i = 1; i < xs.length; i++) if (xs[i] < xs[i - 1] + gap) xs[i] = xs[i - 1] + gap;      // 앞에서부터 밀기
      if (xs.length > 1) {                                                                          // 벌리느라 한쪽으로 밀렸으면 다시 가운데로
        const shift = (x0 + dayW / 2) - (xs[0] + xs[xs.length - 1]) / 2;
        const room = shift > 0 ? hi - xs[xs.length - 1] : xs[0] - lo;
        const s = Math.sign(shift) * Math.min(Math.abs(shift), Math.max(0, room));
        for (let i = 0; i < xs.length; i++) xs[i] += s;
      }
      if (xs.length && xs[xs.length - 1] > hi) {                                                     // 칸 밖으로 나가면 뒤에서부터 당기기
        xs[xs.length - 1] = hi;
        for (let i = xs.length - 2; i >= 0; i--) if (xs[i] > xs[i + 1] - gap) xs[i] = xs[i + 1] - gap;
      }
      return xs;
    }

    // 그래프 왼쪽 ▲△○▽▼를 글자 대신 그림으로 (1.2.6). 폰 글꼴마다 ○ 등이 아주 작게 나오는 문제.
    // size = 도형 한 변(지름) 길이. 꽉 찬 것은 ▲▼, 테두리만은 △○▽
    function drawMoodSymbol(parent, cx, cy, size, score, color, opacity) {
      const SVG_NS = 'http://www.w3.org/2000/svg';
      const h = size * 0.87, w = size / 2, sw = Math.max(0.8, size * 0.11);
      let el;
      if (score === 0) {
        el = document.createElementNS(SVG_NS, 'circle');
        el.setAttribute('cx', cx); el.setAttribute('cy', cy); el.setAttribute('r', (size / 2 - sw / 2).toFixed(2));
      } else {
        const up = score > 0;
        const tip = up ? cy - h / 2 : cy + h / 2, base = up ? cy + h / 2 : cy - h / 2;
        el = document.createElementNS(SVG_NS, 'polygon');
        el.setAttribute('points', `${cx},${tip.toFixed(2)} ${(cx + w).toFixed(2)},${base.toFixed(2)} ${(cx - w).toFixed(2)},${base.toFixed(2)}`);
        el.setAttribute('stroke-linejoin', 'round');
      }
      const filled = Math.abs(score) === 2, edge = moodEdge(color), ink = moodInk(color);
      el.setAttribute('fill', filled ? color : 'none');
      // 빈 도형(△ ○)의 선은 환한 색이면 진한 쪽으로(moodInk). 칠한 ▲는 테두리 없음 (1.2.12)
      el.setAttribute('stroke', filled ? (edge || color) : ink);
      el.setAttribute('stroke-width', filled ? (edge ? Math.max(0.6, sw * 0.6).toFixed(2) : '0') : sw.toFixed(2));
      el.setAttribute('opacity', opacity);
      parent.appendChild(el);
      return el;
    }

    // 약 먹은 날: 지난 진료일(d1)부터 며칠째인지(0부터)를 모은다
    function pillDayIndexes(d1, diffDays) {
      const set = new Set();
      (pillRecords || []).forEach(p => {
        const t = new Date((typeof p === 'string' ? p : p?.time) || '');
        if (isNaN(t.getTime())) return;
        const day = Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()) - d1) / 86400000);
        if (day >= 0 && day < diffDays) set.add(day);
      });
      return set;
    }
    // 약 표시 캡슐 하나. 먹은 날은 채우고, 안 먹은 날은 옅은 테두리만 (색은 한 가지, 강조하지 않음)
    // 1.2.9 (사용자): 색 약 아이콘 — 비스듬한 두 색 캡슐 (함께 보기 복약 일수 · 보내기 사진 약 줄 왼쪽)
    const PILL_ICON_A = '#E8836F', PILL_ICON_B = '#FFF6F1', PILL_ICON_LINE = '#C9654F';
    function PILL_ICON_SVG(size) {
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" style="flex:none">` +
        `<g transform="rotate(-40 12 12)"><rect x="2" y="7.5" width="20" height="9" rx="4.5" fill="${PILL_ICON_B}" stroke="${PILL_ICON_LINE}" stroke-width="1.3"/>` +
        `<path d="M6.5 7.5H12v9H6.5a4.5 4.5 0 0 1 0-9z" fill="${PILL_ICON_A}"/>` +
        `<rect x="2" y="7.5" width="20" height="9" rx="4.5" fill="none" stroke="${PILL_ICON_LINE}" stroke-width="1.3"/></g></svg>`;
    }
    function drawPillIcon(parent, cx, cy, size) {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.innerHTML = PILL_ICON_SVG(24).replace(/^<svg[^>]*>|<\/svg>$/g, '');
      const sc = size / 24;
      g.setAttribute('transform', `translate(${(cx - size / 2).toFixed(2)} ${(cy - size / 2).toFixed(2)}) scale(${sc.toFixed(3)})`);
      parent.appendChild(g);
      return g;
    }
    function drawPillMark(parent, cx, cy, w, h, taken, color, opacity) {
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      const sw = Math.max(0.6, h * 0.18);
      el.setAttribute('x', (cx - w / 2).toFixed(2)); el.setAttribute('y', (cy - h / 2).toFixed(2));
      el.setAttribute('width', w.toFixed(2)); el.setAttribute('height', h.toFixed(2));
      el.setAttribute('rx', (h / 2).toFixed(2));
      if (taken) { el.setAttribute('fill', color); el.setAttribute('opacity', opacity != null ? opacity : 0.75); }
      else { el.setAttribute('fill', 'none'); el.setAttribute('stroke', color); el.setAttribute('stroke-width', sw.toFixed(2)); el.setAttribute('opacity', opacity != null ? opacity : 0.4); }
      parent.appendChild(el);
      return el;
    }

    // 기분 그래프 세로 높이: ○~△(▽)가 한 칸이면 △~▲(▽~▼)는 1.5칸 (1.2.6, 사용자 결정). ○에서 위로 + / 아래로 -
    // 기분 색 (1.2.7, 사용자 요청: 흐리고 작아 한눈에 알아보기 어렵다)
    // ▲ 매우 좋음 노랑(1.2.12 사용자: 연두 → 노랑) · △ 좋음 연두(1.2.12 사용자: 초록 → 연두) · ○ 보통 파랑 · ▽ 나쁨 주황 · ▼ 매우 나쁨 빨강. 어두운 화면은 조금 밝게
    // 설정 > 그래프 색: 'mono'(흑백, 기본) / 'color'(칼라). 흑백이면 예전처럼 테마 한 색 (1.2.7, 사용자 결정)
    let chartColorOn = (function() { try { return localStorage.getItem('lifeguard_chart_color') === 'color'; } catch (_) { return false; } })();
    function setChartColor(on, e) {
      if (e && e.stopPropagation) e.stopPropagation();
      chartColorOn = !!on;
      try { localStorage.setItem('lifeguard_chart_color', chartColorOn ? 'color' : 'mono'); } catch (_) {}
      triggerHaptic();
      updateChartColorUI();
      renderReportData();
      if (chartZoomState) drawChartZoom();
    }
    function updateChartColorUI() {
      // 1.2.8 (사용자 결정): 칼라를 고르면 '그래프 색' 글자가 한 자씩 우리 기분 색으로 (노랑 · 연두 · 주황 · 빨강)
      const ct = document.getElementById('settingsChartColorTitle');
      if (ct) {
        if (chartColorOn) {
          const cols = [2, 1, -1, -2].map(v => moodInk(moodColor(v))); // 환한 색 글자는 흐려서 진한 쪽으로 (1.2.12)
          ct.innerHTML = ['그', '래', '프', '색'].map((ch, i) => (i === 3 ? ' ' : '') + '<span style="color:' + cols[i] + '">' + ch + '</span>').join('');
        } else ct.textContent = '그래프 색';
      }
      document.querySelectorAll('#chartColorSwitch button').forEach(b => {
        const on = (b.dataset.v === 'color') === chartColorOn;
        const dark = getEffectiveTheme(currentTheme) === 'dark';
        b.style.background = on ? (dark ? '#9ec0c4' : '#597075') : 'transparent';
        b.style.color = on ? (dark ? '#141718' : '#ffffff') : (dark ? '#9ec0c4' : '#597075');
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    // 칼라일 때 기분 색, 흑백이면 fallback(테마 색)
    function moodFill(score, fallback, forceLight) { return chartColorOn ? moodColor(score, forceLight) : fallback; }
    // -2 ~ +2 사이 값을 가장 가까운 기분 색으로 (평균 기분, 잠·걸음 막대).
    // 두 색을 섞으면 주황+파랑이 탁한 갈색이 되어, 한 단계씩 끊어서 쓴다 (잠 1시간·걸음 1천 걸음 = 한 단계)
    function moodColorAt(v, forceLight) {
      return moodColor(Math.max(-2, Math.min(2, Math.round(v))), forceLight);
    }
    // 기간 동안 기분의 평균 (기록이 없으면 null)
    function moodAverageInRange(d1, diffDays) {
      const end = d1.getTime() + diffDays * 86400000;
      const xs = (moodRecords || []).filter(m => { const t = new Date(m?.time || '').getTime(); return t >= d1.getTime() && t < end; })
        .map(m => [2, 1, 0, -1, -2].includes(m?.score) ? m.score : 0);
      return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
    }
    // 1.2.12 (사용자 11.24): 노랑·연두·파랑을 아주 환하게. 테두리 시안(c04·e01~e03)을 본 뒤 "테두리 모두 두르지 마" → 도형에는 테두리 없음.
    // 다만 환한 색을 '글자'로 쓰면(말씀 옆 기분, 설정 '그래프 색', 빈 △○ 선) 흐려서, 글자·선에만 같은 색의 진한 쪽(moodInk)을 쓴다.
    const MOOD_INK = { '#ffe46c': '#d9ab14', '#b2e35f': '#86bd38', '#72bdf7': '#4597dc' };
    function moodInk(fill) { return MOOD_INK[String(fill || '').toLowerCase()] || fill; }
    const MOOD_EDGE = {}; // 도형 테두리 없음 (다시 두르려면 MOOD_INK와 같은 값을 넣으면 됨)
    function moodEdge(fill) { return MOOD_EDGE[String(fill || '').toLowerCase()] || null; }
    // 칠한 도형(막대·점·동그라미)에 테두리. 이미 테두리가 있으면 두지 않음. 테두리 굵기는 화면에서 늘 1px
    function moodEdgeEl(el) {
      if (!el || !el.getAttribute) return el;
      const st = el.getAttribute('stroke');
      if (st && st !== 'none') return el;
      const e = moodEdge(el.getAttribute('fill'));
      if (!e) return el;
      el.setAttribute('stroke', e); el.setAttribute('stroke-width', '1'); el.setAttribute('vector-effect', 'non-scaling-stroke');
      return el;
    }
    function moodColor(score, forceLight) {
      const dark = !forceLight && getEffectiveTheme(currentTheme) === 'dark';
      const L = { '2': '#ffe46c', '1': '#b2e35f', '0': '#72bdf7', '-1': '#ec8729', '-2': '#dc4136' };
      const D = { '2': '#ffe676', '1': '#b8e66a', '0': '#80c4f8', '-1': '#f4a254', '-2': '#f06a5f' };
      return (dark ? D : L)[String(score)] || (dark ? D['0'] : L['0']);
    }
    // 곡선용 세로 그라데이션: 높이마다 그 기분의 색. userSpaceOnUse라 그래프 높이에 그대로 맞는다
    function moodGradient(svg, id, mid, level, forceLight) {
      const NS = 'http://www.w3.org/2000/svg';
      let defs = svg.querySelector('defs');
      if (!defs) { defs = document.createElementNS(NS, 'defs'); svg.insertBefore(defs, svg.firstChild); }
      const old = defs.querySelector('#' + id); if (old) old.remove();
      const top = mid - moodLift(2, level), bot = mid - moodLift(-2, level);
      const g = document.createElementNS(NS, 'linearGradient');
      g.setAttribute('id', id); g.setAttribute('gradientUnits', 'userSpaceOnUse');
      g.setAttribute('x1', '0'); g.setAttribute('x2', '0'); g.setAttribute('y1', String(top)); g.setAttribute('y2', String(bot));
      [2, 1, 0, -1, -2].forEach(sc => {
        const st = document.createElementNS(NS, 'stop');
        st.setAttribute('offset', ((mid - moodLift(sc, level) - top) / (bot - top)).toFixed(3));
        st.setAttribute('stop-color', moodColor(sc, forceLight));
        g.appendChild(st);
      });
      defs.appendChild(g);
      return `url(#${id})`;
    }
    function moodLift(score, level) {
      const a = Math.abs(score);
      return Math.sign(score) * (a >= 2 ? 2.5 * level : a * level);
    }

    // 함께 보는 기록의 기간: 지난 진료일 0시(d1) ~ 오늘, 며칠간(diffDays). 작은 그래프와 크게 보기가 함께 쓴다
    const REPORT_MIN_DAYS = 7;
    // 1.2.13 (사용자 11.27 "C 가로·세로 굵기가 서로 달라, 이 굵기에 맞춰 잠·걸음도" → 시안 ㄱ "크게 보기랑 보내기도 맞춰"):
    // 하루를 그리는 굵기는 어디서나 화면 12px (C 가로 줄과 같음). 하루 칸이 그보다 좁으면 칸 폭에서 2px 뺀 만큼.
    // 쓰는 곳: 함께 보기 잠·걸음, 크게 보기 잠·걸음, 보내기 사진 잠·걸음, 스펙트럼 C 세로(C 가로 줄은 원래 12)
    const DAY_BAR_PX = 12, DAY_GAP_PX = 2;
    // dayW = 하루 칸 폭(그래프 좌표), u = 화면 1px이 몇 좌표인지 → 막대 너비(그래프 좌표)
    function dayBarWidth(dayW, u) { return Math.max(1.6, Math.min(dayW - DAY_GAP_PX * u, DAY_BAR_PX * u)); }
    function svgUnit(svg, vbW) { const w = svg && svg.getBoundingClientRect().width; return w ? vbW / w : 260 / 312; }
    const SHARE_PHONE_PX = 312; // 보내기 사진: 그래프가 폰 화면 폭(약 312px)에서와 같은 비율의 굵기로
    function getReportRange() {
      const now = new Date();
      let last;
      if (lastVisitDate) {
        const parts = String(lastVisitDate).split('-');
        if (parts.length === 3) {
          last = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
        } else {
          last = new Date(lastVisitDate);
        }
      } else {
        last = now;
      }
      if (isNaN(last.getTime())) last = now;
      const d1 = new Date(last.getFullYear(), last.getMonth(), last.getDate());
      const d2 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const diffDays = Math.max(1, Math.round((d2 - d1) / (1000 * 60 * 60 * 24)) + 1);
      // 1.2.13 (사용자 11.27 "기본 7일로 시작"): 진료 뒤 7일이 안 됐어도 그래프는 7일 칸으로 그린다 (이틀이 화면 전체로 늘어나지 않게).
      // diffDays = 실제로 지난 날 수(기록·복약 일수·제목은 이것), drawDays = 그래프 칸 수. 아직 오지 않은 날은 그리지 않고 비워 둔다.
      const drawDays = Math.max(REPORT_MIN_DAYS, diffDays);
      return { now, last, d1, d2, diffDays, drawDays };
    }

    function renderReportData() {
      try { renderSurveyCard(); } catch (err) { console.warn('renderSurveyCard error:', err); }
      try {
        const { now, last, d1, d2, diffDays, drawDays } = getReportRange();
        const fmt = (d) => `${d.getMonth() + 1}.${d.getDate()}`;

        // 1. 진료 구간 텍스트 (지난 진료 ~ 오늘)
        const periodEl = document.getElementById('periodText');
        if (periodEl) {
          if (d1.getTime() === d2.getTime() || (!moodRecords.length && !pillRecords.length && diffDays <= 1)) {
            periodEl.textContent = `새 진료 주기 시작 · 오늘(${fmt(now)}) 1일차`;
          } else {
            periodEl.textContent = `지난 진료(${fmt(last)}) ~ 오늘(${fmt(now)}) · ${diffDays}일간`;
          }
        }

        // 2. 평시(○) 유지율
        const statEvenEl = document.getElementById('statEven');
        if (statEvenEl) {
          const durationStr = formatPeriodDuration(diffDays);
          if (!moodRecords || moodRecords.length === 0) {
            statEvenEl.textContent = `${durationStr} -`;
          } else {
            const evenCount = moodRecords.filter(m => m && m.score === 0).length;
            const pct = Math.round((evenCount / moodRecords.length) * 100);
            statEvenEl.textContent = `${durationStr} ${pct}%`;
          }
        }

        // 3. 복약 일수 카드 표시 여부 (복약 기록 설정 연동)
        const reportStatsCard = document.getElementById('reportStatsCard');
        if (reportStatsCard) reportStatsCard.style.display = 'none'; // 1.2.9: 날짜 줄 가운데로 옮김 (글자는 보내기 사진이 읽어 감)

        const statMedEl = document.getElementById('statMed');
        if (statMedEl) {
          const uniqueDates = new Set(
            (pillRecords || []).map(p => {
              const t = new Date((typeof p === 'string' ? p : p?.time) || '');
              if (isNaN(t.getTime()) || t < d1) return '';
              return localDateKey(t);
            }).filter(Boolean)
          ).size;
          statMedEl.textContent = `${Math.min(uniqueDates, diffDays)} / ${diffDays}일`;
          const ml = document.getElementById('chartMedLabel');
          if (ml) {
            ml.style.display = isMedicationEnabled ? 'inline-flex' : 'none';
            ml.innerHTML = PILL_ICON_SVG(14) + `<span>복약 ${Math.min(uniqueDates, diffDays)}/${diffDays}일</span>`;
          }
        }

        // 4. 기분 기록 막대그래프 (기록 하나 = 막대 하나)
        const chartLabelEl = document.getElementById('chartLabel');
        const chartPathEl = document.getElementById('chartPath');
        const chartCircleEl = document.getElementById('chartCircle');

        if (chartLabelEl) {
          chartLabelEl.textContent = (!moodRecords || moodRecords.length === 0)
            ? '기분 기록 (아직 없음)'
            : `${diffDays}일간 기분 기록`;
        }

        const startLabelEl = document.getElementById('chartStartLabel');
        if (startLabelEl) startLabelEl.textContent = drawDays > 1 ? fmt(d1) : '';
        // 7일 칸이 오늘보다 길면 끝 글자는 '오늘' 대신 마지막 칸 날짜
        const endLabelEl = document.getElementById('chartEndLabel');
        if (endLabelEl) endLabelEl.textContent = drawDays > diffDays ? fmt(new Date(d1.getFullYear(), d1.getMonth(), d1.getDate() + drawDays - 1)) : '오늘';

        if (chartPathEl && chartCircleEl) {
          const SVG_NS = 'http://www.w3.org/2000/svg';
          const color = chartPathEl.getAttribute('stroke') || '#597075';
          const X0 = 22, X1 = 254;
          // 1.2.9 (사용자: 기분 그래프가 제일 작다): 한 칸 12→18로 키움. ○ 기준선 B=60, △ y=42, ▲ y=15, ▼ y=105
          const LEVEL = 18, B = 60, MH = 120; // ○~△ 한 칸의 높이. △~▲는 1.5배 (moodLift)
          // 가로축: 지난 진료일 0시 ~ 오늘 자정. 하루가 같은 폭을 가진다.
          const dayW = (X1 - X0) / drawDays;
          const dayStartX = (i) => X0 + i * dayW;

          // 세로 눈금: 다섯 도형의 높이를 옅은 선과 기호로 표시
          const gridEl = document.getElementById('chartGrid');
          if (gridEl) {
            gridEl.textContent = '';
            // △ ~ ▽ 사이(○ 위아래 한 칸)를 옅게 칠한다: 평시 기분으로 봐도 되는 구간 (1.2.5, 사용자 결정)
            const band = document.createElementNS(SVG_NS, 'rect');
            band.setAttribute('x', String(X0)); band.setAttribute('width', String(X1 - X0));
            band.setAttribute('y', String(B - LEVEL)); band.setAttribute('height', String(LEVEL * 2));
            // 칼라: 이 기간 기분 평균의 색으로 옅게 (기간 중 대체로 어땠는지, 1.2.7 사용자 요청)
            const avg = chartColorOn ? moodAverageInRange(d1, diffDays) : null;
            band.setAttribute('fill', avg === null ? color : moodColorAt(avg)); band.setAttribute('opacity', avg === null ? '0.08' : '0.2');
            gridEl.appendChild(band);
            [[2, '▲'], [1, '△'], [0, '○'], [-1, '▽'], [-2, '▼']].forEach(([score, sym]) => {
              const y = B - moodLift(score, LEVEL);
              if (score !== 0) {
                const ln = document.createElementNS(SVG_NS, 'line');
                ln.setAttribute('x1', String(X0)); ln.setAttribute('x2', String(X1));
                ln.setAttribute('y1', String(y)); ln.setAttribute('y2', String(y));
                ln.setAttribute('stroke', color); ln.setAttribute('stroke-width', '0.6');
                ln.setAttribute('opacity', '0.12');
                gridEl.appendChild(ln);
              }
              drawMoodSymbol(gridEl, 9, y, 6, score, moodFill(score, color), chartColorOn ? 0.9 : 0.55);
            });
          }

          // 날짜 눈금 (기록 없는 날도 빈 칸으로 보이게)
          const ticksEl = document.getElementById('chartTicks');
          // 복약 기록을 켰으면 그래프 바로 아래에 날마다 약 표시 한 줄 (1.2.6). 그만큼 그래프 칸을 아래로 늘린다
          const showPills = !!isMedicationEnabled;
          const tickShift = showPills ? 9 : 0;
          const chartSvgEl = document.getElementById('reportChartSvg');
          if (chartSvgEl) {
            chartSvgEl.setAttribute('viewBox', '0 0 260 ' + (MH + tickShift));
            chartSvgEl.style.height = (96 * (MH + tickShift) / 90).toFixed(1) + 'px';
          }
          if (ticksEl) {
            ticksEl.textContent = '';
            if (showPills) {
              const taken = pillDayIndexes(d1, diffDays);
              drawPillMark(ticksEl, 9, MH - 8, 7, 3.4, true, color, 0.55); // 왼쪽: 이 줄이 약이라는 표시
              for (let i = 0; i < diffDays; i++) {
                drawPillMark(ticksEl, dayStartX(i) + dayW / 2, MH - 8, Math.min(7, dayW * 0.6), 3.4, taken.has(i), color);
              }
            }
            const step = Math.max(1, Math.ceil(drawDays / 31));
            for (let i = 0; i <= drawDays; i++) {
              // 지난 진료일부터 5일마다 진하고 조금 긴 눈금 (1.2.5, 날짜를 세기 쉽게)
              const major = i % 5 === 0;
              if (!major && i % step !== 0) continue;
              const x = dayStartX(i);
              const ln = document.createElementNS(SVG_NS, 'line');
              ln.setAttribute('x1', x.toFixed(1)); ln.setAttribute('x2', x.toFixed(1));
              ln.setAttribute('y1', String((major ? MH - 7.5 : MH - 6) + tickShift)); ln.setAttribute('y2', String(MH - 2 + tickShift));
              ln.setAttribute('stroke', color); ln.setAttribute('stroke-width', major ? '1.5' : '1');
              ln.setAttribute('opacity', major ? '0.8' : '0.35');
              ticksEl.appendChild(ln);
            }
          }

          // 기록 하나 = 막대 하나. 누른 순간의 높이를 가공 없이 그대로 세운다.
          // 같은 날의 기록은 그날 칸 안에서 누른 시각 자리에 놓고, 너무 가까우면 살짝 벌려 가려지는 기록이 없게 한다.
          const byDay = new Map();
          (moodRecords || []).forEach(m => {
            const t = new Date(m?.time || '');
            if (isNaN(t.getTime())) return;
            const day = Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()) - d1) / 86400000);
            if (day < 0 || day >= diffDays) return;
            const score = [2, 1, 0, -1, -2].includes(m?.score) ? m.score : 0;
            if (!byDay.has(day)) byDay.set(day, []);
            byDay.get(day).push({ t: t.getTime(), score });
          });

          // 막대와 곡선은 같은 기록·같은 위치를 쓴다. 바꿔 봐도 기록의 자리는 움직이지 않는다.
          const pts = [];
          byDay.forEach((recs, day) => {
            recs.sort((p, q) => p.t - q.t);
            const sub = dayW / recs.length;
            const xs = placeRecordsByTime(recs, dayStartX(day), dayW, Math.min(5, Math.max(1, sub * 0.55)));
            recs.forEach((r, i) => {
              pts.push({ t: r.t, score: r.score, x: xs[i], y: B - moodLift(r.score, LEVEL), sub });
            });
          });
          pts.sort((p, q) => p.t - q.t);

          const dotsEl = document.getElementById('chartDots');
          if (dotsEl) dotsEl.textContent = '';
          chartPathEl.setAttribute('d', '');
          chartCircleEl.setAttribute('opacity', '0');

          if (dotsEl && chartMode === 'curve') {
            // 곡선: 흐름을 보기 좋게 잇는다. 기록 사이의 선은 실제 기록이 아니다.
            const grad = chartColorOn ? moodGradient(document.getElementById('reportChartSvg'), 'moodGradSmall', B, LEVEL) : null;
            let area = null;
            if (grad && pts.length > 1) { area = document.createElementNS(SVG_NS, 'path'); area.setAttribute('fill', grad); area.setAttribute('opacity', '0.35'); dotsEl.appendChild(area); }
            pts.forEach(p => {
              const c = document.createElementNS(SVG_NS, 'circle');
              c.setAttribute('cx', p.x.toFixed(2)); c.setAttribute('cy', p.y.toFixed(2));
              c.setAttribute('r', Math.max(1.2, Math.min(2.6, p.sub * 0.35)).toFixed(2));
              c.setAttribute('fill', moodFill(p.score, color)); moodEdgeEl(c);
              dotsEl.appendChild(c);
            });
            if (pts.length > 1) {
              const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
              let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
              for (let i = 0; i < pts.length - 1; i++) {
                const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
                // 간격이 고르지 않아도 곡선이 뒤로 말리거나 ▲·▼ 밖으로 넘치지 않게 제한
                const cp1x = clamp(p1.x + (p2.x - p0.x) / 6, p1.x, p2.x);
                const cp1y = clamp(p1.y + (p2.y - p0.y) / 6, 15, B + 45);
                const cp2x = clamp(p2.x - (p3.x - p1.x) / 6, p1.x, p2.x);
                const cp2y = clamp(p2.y - (p3.y - p1.y) / 6, 15, B + 45);
                d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
              }
              if (!grad) { chartPathEl.setAttribute('d', d); } else {
              // 칼라 곡선은 따로 그린다 (chartPath의 stroke는 다른 곳에서 테마 색으로 읽으므로 건드리지 않는다)
              const line = document.createElementNS(SVG_NS, 'path');
              line.setAttribute('d', d); line.setAttribute('fill', 'none'); line.setAttribute('stroke', grad);
              line.setAttribute('stroke-width', '2'); line.setAttribute('stroke-linecap', 'round'); line.setAttribute('stroke-linejoin', 'round');
              dotsEl.insertBefore(line, dotsEl.firstChild ? dotsEl.firstChild.nextSibling : null);
              // 곡선과 ○ 기준선 사이를 같은 색 그라데이션으로 옅게 채운다
              if (area) area.setAttribute('d', d + ` L ${pts[pts.length - 1].x.toFixed(1)} ${B} L ${pts[0].x.toFixed(1)} ${B} Z`);
              }
            }
          } else if (dotsEl) {
            // 막대(기본): 기록 하나 = 막대 하나. 누른 순간의 높이를 가공 없이 그대로 세운다.
            pts.forEach(p => {
              const barW = Math.min(5, Math.max(1, p.sub * 0.55));
              if (p.score === 0) {
                // ○ 평시: 높이가 0이므로 기준선 위에 점으로 표시
                const c = document.createElementNS(SVG_NS, 'circle');
                c.setAttribute('cx', p.x.toFixed(2)); c.setAttribute('cy', String(B));
                c.setAttribute('r', Math.max(1.2, Math.min(2.4, barW * 0.6)).toFixed(2));
                c.setAttribute('fill', moodFill(0, color)); moodEdgeEl(c);
                dotsEl.appendChild(c);
              } else {
                const h = Math.abs(moodLift(p.score, LEVEL));
                const rect = document.createElementNS(SVG_NS, 'rect');
                rect.setAttribute('x', (p.x - barW / 2).toFixed(2));
                rect.setAttribute('y', (p.score > 0 ? B - h : B).toFixed(2));
                rect.setAttribute('width', barW.toFixed(2));
                rect.setAttribute('height', h.toFixed(2));
                rect.setAttribute('rx', Math.min(1.2, barW / 2).toFixed(2));
                rect.setAttribute('fill', moodFill(p.score, color)); moodEdgeEl(rect);
                dotsEl.appendChild(rect);
              }
            });
          }

          // 스위치 모양: 고른 쪽만 채운다 (테마 색을 따라감)
          document.querySelectorAll('#chartModeSwitch .chart-mode-btn, #chartZoomModeSwitch .chart-mode-btn').forEach(btn => {
            const on = btn.dataset.mode === chartMode;
            btn.style.backgroundColor = on ? color : 'transparent';
            btn.style.color = on ? (getEffectiveTheme(currentTheme) === 'dark' ? '#141718' : '#ffffff') : color;
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
        }
      } catch (err) {
        console.warn('renderReportData error:', err);
      }
      renderActivityData();
    }

    // ── 기분 그래프 크게 보기 (1.2.6) ──
    // 그래프를 누르면 화면 가득 크게. 세로로 든 폰에서는 옆으로 눕혀 그려서 폰을 돌려 보면 넓게 보인다.
    // 빨간 기준선을 손가락으로 좌우로 움직이면 그 자리의 날짜와, 그날 가장 가까운 기록의 시각·도형이 위에 뜬다.
    // 두 손가락으로 벌리면 날짜 쪽으로 확대, 두 손가락째 옆으로 밀면 이동 (1.2.6, 사용자 요청).
    // 아래에는 지난 진료일부터 5일마다 날짜를 적는다. 그리는 방식(막대/곡선)은 작은 그래프에서 고른 것을 따른다.
    let chartZoomState = null;
    // target 'sleep' (1.2.14, 사용자 12.3 "확대해 보면 잠 그래프 확대된 걸로 이동되게"): 잠 카드에서 열면 크게 보기의 잠 칸으로 내려 둔다
    function openChartZoom(e, target) {
      if (e && e.stopPropagation) e.stopPropagation();
      triggerHaptic();
      const z = document.getElementById('chartZoom');
      if (!z) return;
      z.classList.remove('hidden');
      z.style.display = 'block';
      chartZoomState = { lineFrac: null, k: 1, offset: 0, pointers: new Map(), pinch: null, pinchedTouch: false };
      layoutChartZoom();
      window.addEventListener('resize', layoutChartZoom);
      const sc = document.getElementById('chartZoomScroll');
      if (sc) sc.scrollTop = 0;
      if (target === 'sleep') requestAnimationFrame(() => requestAnimationFrame(() => {
        const w = document.getElementById('chartZoomSleepWrap');
        if (sc && w && w.style.display !== 'none') sc.scrollTop = w.offsetTop - sc.offsetTop;
      }));
    }
    function closeChartZoom(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      const z = document.getElementById('chartZoom');
      if (!z) return;
      z.classList.add('hidden');
      z.style.display = 'none';
      chartZoomState = null;
      window.removeEventListener('resize', layoutChartZoom);
    }
    // 폰 화면 가장자리에서 시스템 줄이 차지하는 폭 (px). 웹·아이폰·안드로이드 앱 공통으로 CSS env()를 읽는다
    function readSafeInsets() {
      let p = document.getElementById('safeInsetProbe');
      if (!p) {
        p = document.createElement('div');
        p.id = 'safeInsetProbe';
        p.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;' +
          'padding-top:env(safe-area-inset-top);padding-right:env(safe-area-inset-right);' +
          'padding-bottom:env(safe-area-inset-bottom);padding-left:env(safe-area-inset-left);';
        document.body.appendChild(p);
      }
      const cs = getComputedStyle(p), n = (v) => parseFloat(v) || 0;
      return { top: n(cs.paddingTop), right: n(cs.paddingRight), bottom: n(cs.paddingBottom), left: n(cs.paddingLeft) };
    }
    function layoutChartZoom() {
      const z = document.getElementById('chartZoom');
      const stage = document.getElementById('chartZoomStage');
      if (!z || !stage || !chartZoomState) return;
      // 폰 윗줄(시계·배터리)과 아랫줄(뒤로·홈 버튼)을 피해 그 안쪽에만 그린다 (1.2.7, 양쪽 잘림)
      const ins = readSafeInsets();
      const vw = window.innerWidth - ins.left - ins.right, vh = window.innerHeight - ins.top - ins.bottom;
      const rotated = vh > vw; // 세로로 들고 있으면 눕힌다
      const W = rotated ? vh : vw, H = rotated ? vw : vh;
      stage.style.width = W + 'px'; stage.style.height = H + 'px';
      stage.style.left = (ins.left + vw / 2) + 'px'; stage.style.top = (ins.top + vh / 2) + 'px';
      stage.style.transform = 'translate(-50%, -50%)' + (rotated ? ' rotate(90deg)' : '');
      chartZoomState.rotated = rotated;
      // 함께 보는 기록 창과 같은 바탕·글자 색
      const rm = document.getElementById('reportModal');
      const bg = rm ? getComputedStyle(rm).backgroundColor : '#fbfcfc';
      z.style.backgroundColor = bg;
      const color = (document.getElementById('chartPath') || {}).getAttribute?.('stroke') || '#597075';
      chartZoomState.color = color;
      const ro = document.getElementById('chartZoomReadout'); if (ro) ro.style.color = color;
      const zo = stage.querySelector('.zoom-out-btn'); if (zo) zo.style.color = color;
      requestAnimationFrame(drawChartZoom);
    }
    // 크게 보기 그리기. 두 손가락으로 벌리면 가로(날짜)로 확대(k배), 두 손가락을 옆으로 밀면 이동(offset).
    // 한 손가락은 빨간 기준선. 기준선 자리는 '전체 기간 중 몇 %'(lineFrac)로 기억해 확대해도 같은 기록에 남는다.
    // 기분 그래프 한 장 그리기 (크게 보기와 문자로 보낼 리포트가 함께 쓴다).
    // opts: { W, H, color, k(가로 확대 배율), offset(가로 이동), clipId }. 그린 자리 정보를 돌려준다
    function drawMoodGraph(svg, opts) {
      const W = opts.W, H = opts.H, color = opts.color, clipId = opts.clipId || 'moodGraphClip';
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.textContent = '';
      const SVG_NS = 'http://www.w3.org/2000/svg';
      const mk = (tag, attrs, parent) => { const el = document.createElementNS(SVG_NS, tag); for (const k in attrs) el.setAttribute(k, String(attrs[k])); (parent || svg).appendChild(el); return el; };
      const { d1, diffDays, drawDays } = getReportRange();
      const X0 = 44, X1 = W - (opts.rightPad || 24), PW = X1 - X0;
      const showPills = opts.showPills != null ? opts.showPills : !!isMedicationEnabled;
      const PILL_ROW = showPills ? 24 : 0;
      // 1.2.8: opts.sleep이면 약 줄 아래에 잠 띠 (크게 보기·보내기 사진)
      const sleepDays = opts.sleep ? reportActivityDays() : null;
      const SLEEP_H = sleepDays && sleepStripHasData(sleepDays) ? Math.round((H - 62 - PILL_ROW) * (opts.sleepFrac || 0.36)) : 0;
      const top = 18, bottom = H - 44 - PILL_ROW - SLEEP_H;
      const MID = (top + bottom) / 2, LEVEL = (bottom - top) / 5; // ○~△ 한 칸. △~▲는 1.5배
      // 확대: 하루가 화면 너비를 넘지 않을 만큼까지
      const kMax = Math.max(1, diffDays);
      const k = Math.min(kMax, Math.max(1, opts.k || 1));
      const offset = Math.min(PW * (k - 1), Math.max(0, opts.offset || 0));
      const dayW = PW * k / drawDays;
      const dayStartX = (i) => X0 + i * dayW - offset;
      // 그래프 칸 밖으로 나간 것은 가린다
      const defs = mk('defs', {});
      const cp = mk('clipPath', { id: clipId }, defs);
      mk('rect', { x: X0 - 1, y: 0, width: PW + 2, height: H }, cp);
      // 평시 구간·눈금선·도형 기호 (기호는 확대해도 왼쪽에 그대로)
      const avg = chartColorOn ? moodAverageInRange(d1, diffDays) : null; // 칼라: 평시 띠를 기간 평균 기분 색으로
      mk('rect', { x: X0, width: PW, y: MID - LEVEL, height: LEVEL * 2, fill: avg === null ? color : moodColorAt(avg, opts.light), opacity: avg === null ? 0.08 : 0.2 });
      [[2, '▲'], [1, '△'], [0, '○'], [-1, '▽'], [-2, '▼']].forEach(([score, sym]) => {
        const y = MID - moodLift(score, LEVEL);
        if (score === 0) mk('line', { x1: X0, x2: X1, y1: y, y2: y, stroke: '#7fa7aa', 'stroke-width': 1.5, 'stroke-dasharray': '4,4', opacity: 0.5 });
        else mk('line', { x1: X0, x2: X1, y1: y, y2: y, stroke: color, 'stroke-width': 0.8, opacity: 0.12 });
        drawMoodSymbol(svg, 20, y, 12, score, moodFill(score, color, opts.light), chartColorOn ? 0.95 : 0.6);
      });
      const g = mk('g', { 'clip-path': `url(#${clipId})` });
      // 날짜 눈금: 매일 짧게, 5일마다 길고 진하게 + 날짜. 크게 벌려 하루 칸이 넓어지면 날마다 날짜
      const tickTop = bottom + 8 + PILL_ROW + SLEEP_H;
      // 복약 기록을 켰으면 그래프 바로 아래에 날마다 약 표시 (먹은 날 = 채운 캡슐, 안 먹은 날 = 빈 캡슐)
      if (showPills) {
        const taken = pillDayIndexes(d1, diffDays);
        if (opts.pillIcon) drawPillIcon(svg, 20, bottom + 16, 18); // 1.2.9: 보내기 사진은 색 약 아이콘
        else drawPillMark(svg, 20, bottom + 16, 14, 6, true, color, 0.6);
        for (let i = 0; i < diffDays; i++) {
          const x = dayStartX(i) + dayW / 2;
          if (x < X0 - 20 || x > X1 + 20) continue;
          drawPillMark(g, x, bottom + 16, Math.min(14, dayW * 0.6), 6, taken.has(i), color);
        }
        // 1.2.9 (사용자): 복약 일수를 약 줄 바로 오른쪽에 작게 (보내기 사진)
        if (opts.pillLabel) {
          const pt = mk('text', { x: X1 + 8, y: bottom + 16 + 3.6, 'font-size': 10, 'font-weight': 700, fill: color, opacity: 0.8 });
          pt.textContent = opts.pillLabel;
        }
      }
      if (SLEEP_H) {
        const sT = bottom + PILL_ROW + 40, sB = bottom + PILL_ROW + SLEEP_H - 2;
        // 기분과 잠 사이 옅은 가름줄 + '잠' 글자
        mk('line', { x1: 6, x2: X1, y1: sT - 22, y2: sT - 22, stroke: color, 'stroke-width': 0.8, opacity: 0.15 });
        const lt = mk('text', { x: 20, y: sT - 6, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: color, opacity: 0.7 });
        lt.textContent = '잠';
        drawSleepStrip({ mk, axis: svg, bands: g, days: sleepDays, cx: (i) => dayStartX(i) + dayW / 2, dayW, maxBand: 14, bandW: dayBarWidth(dayW, opts.unit || 1),
          T: sT, B: sB, labelX: 20, labelSize: 10, minStep: 360, lineX0: X0, lineX1: X1, color, light: opts.light, selectedKey: null });
      }
      const step = Math.max(1, Math.ceil(drawDays / (62 * k)));
      const labelEvery = dayW >= 40 ? 1 : 5;
      for (let i = 0; i <= drawDays; i++) {
        const major = i % 5 === 0;
        if (!major && i % step !== 0) continue;
        const x = dayStartX(i);
        if (x < X0 - 40 || x > X1 + 40) continue;
        mk('line', { x1: x, x2: x, y1: major ? tickTop - 2 : tickTop + 2, y2: tickTop + 8, stroke: color, 'stroke-width': major ? 1.5 : 1, opacity: major ? 0.8 : 0.35 }, g);
        if (i % labelEvery === 0 && i < drawDays) {
          const d = new Date(d1.getFullYear(), d1.getMonth(), d1.getDate() + i);
          // 날짜는 그날 칸 가운데 아래에 (첫날 날짜가 왼쪽 끝에서 잘리지 않게)
          const t = mk('text', { x: x + dayW / 2, y: tickTop + 26, 'text-anchor': 'middle', 'font-size': 12, fill: color, opacity: major ? 0.8 : 0.55 }, g);
          t.textContent = `${d.getMonth() + 1}.${d.getDate()}`;
        }
      }
      // 기록 (작은 그래프와 같은 규칙: 기록 하나 = 막대 하나, 하루 칸 안에서 시간차대로, 묶음은 칸 가운데)
      const byDay = new Map();
      (moodRecords || []).forEach(m => {
        const t = new Date(m?.time || '');
        if (isNaN(t.getTime())) return;
        const day = Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()) - d1) / 86400000);
        if (day < 0 || day >= diffDays) return;
        const score = [2, 1, 0, -1, -2].includes(m?.score) ? m.score : 0;
        if (!byDay.has(day)) byDay.set(day, []);
        byDay.get(day).push({ t: t.getTime(), score });
      });
      const pts = [];
      byDay.forEach((recs, day) => {
        recs.sort((p, q) => p.t - q.t);
        const sub = dayW / recs.length;
        const xs = placeRecordsByTime(recs, dayStartX(day), dayW, Math.min(14, Math.max(1.5, sub * 0.55)));
        recs.forEach((r, i) => pts.push({ t: r.t, day, score: r.score, x: xs[i], y: MID - moodLift(r.score, LEVEL), sub }));
      });
      pts.sort((p, q) => p.t - q.t);
      if (chartMode === 'curve') {
        if (pts.length > 1) {
          const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
          let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
          for (let i = 0; i < pts.length - 1; i++) {
            const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
            const cp1x = clamp(p1.x + (p2.x - p0.x) / 6, p1.x, p2.x), cp1y = clamp(p1.y + (p2.y - p0.y) / 6, MID - 2.5 * LEVEL, MID + 2.5 * LEVEL);
            const cp2x = clamp(p2.x - (p3.x - p1.x) / 6, p1.x, p2.x), cp2y = clamp(p2.y - (p3.y - p1.y) / 6, MID - 2.5 * LEVEL, MID + 2.5 * LEVEL);
            d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
          }
          if (chartColorOn) {
            // 1.2.7 칼라: 곡선과 ○ 기준선 사이를 기분 색 그라데이션으로 채우고, 선도 같은 색으로
            const grad = moodGradient(svg, clipId + 'Grad', MID, LEVEL, opts.light);
            mk('path', { d: d + ` L ${pts[pts.length - 1].x.toFixed(1)} ${MID} L ${pts[0].x.toFixed(1)} ${MID} Z`, fill: grad, opacity: 0.35 }, g);
            mk('path', { d, fill: 'none', stroke: grad, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
          } else {
            mk('path', { d, fill: 'none', stroke: color, 'stroke-width': 2.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.55 }, g);
          }
        }
        pts.forEach(p => moodEdgeEl(mk('circle', { cx: p.x, cy: p.y, r: Math.max(1.8, Math.min(4.5, p.sub * 0.32)), fill: moodFill(p.score, color, opts.light) }, g)));
      } else {
        pts.forEach(p => {
          const barW = Math.min(14, Math.max(1.5, p.sub * 0.55));
          if (p.score === 0) moodEdgeEl(mk('circle', { cx: p.x, cy: MID, r: Math.max(1.8, Math.min(4.5, barW * 0.55)), fill: moodFill(0, color, opts.light) }, g));
          else {
            const h = Math.abs(moodLift(p.score, LEVEL));
            moodEdgeEl(mk('rect', { x: p.x - barW / 2, y: p.score > 0 ? MID - h : MID, width: barW, height: h, rx: Math.min(2, barW / 2), fill: moodFill(p.score, color, opts.light) }, g));
          }
        });
      }
      return { mk, g, X0, X1, PW, dayW, d1, diffDays, drawDays, pts, top, bottom, k, offset, W, H, lineBottom: bottom + PILL_ROW + SLEEP_H, sleepDays: SLEEP_H ? sleepDays : null };
    }

    function drawChartZoom() {
      const svg = document.getElementById('chartZoomSvg');
      const scroller = document.getElementById('chartZoomScroll');
      const st = chartZoomState;
      if (!svg || !st || !scroller) return;
      const W = scroller.clientWidth, VH = scroller.clientHeight;
      if (!W || !VH) return;
      const days = reportActivityDays();
      const hasSleep = sleepStripHasData(days);
      const hasSteps = days.some(d => d.steps !== null && d.steps !== undefined);
      const mh = document.getElementById('chartZoomMoodHead');
      const mhH = mh ? mh.offsetHeight : 0; // 1.2.14: 기분 제목·막대/곡선 줄만큼 그래프를 줄인다
      if (mh) { const t = mh.querySelector('.zoom-panel-title'); if (t) t.style.color = st.color; }
      const H = Math.max(160, ((hasSleep || hasSteps) ? VH - 34 : VH) - mhH);
      svg.style.height = H + 'px';
      const gr = drawMoodGraph(svg, { W, H, color: st.color, k: st.k, offset: st.offset, clipId: 'chartZoomClip' });
      st.k = gr.k; st.offset = gr.offset;
      const { mk, g, X0, X1, PW, dayW, d1, diffDays, pts, top, bottom } = gr;
      const sleepDays = hasSleep ? days : null;
      const panelLines = drawChartZoomPanels(days, hasSleep, hasSteps, { W, VH, X0, X1, PW, dayW: gr.dayW, offset: gr.offset, color: st.color, diffDays });
      // 빨간 기준선 + 고른 기록 표시
      // 1.2.7: 빨강은 '매우 나쁨' 색이 되어 기준선은 진한 회색 (사용자 결정). 어두운 화면에서는 밝은 회색
      const RED = getEffectiveTheme(currentTheme) === 'dark' ? '#d5dcdd' : '#3f4a4c';
      const ring = mk('circle', { r: 7, fill: 'none', stroke: RED, 'stroke-width': 2, opacity: 0 }, g);
      const line = mk('line', { y1: top - 8, y2: bottom + 4, stroke: RED, 'stroke-width': 2, opacity: 0.85 }, g);
      const handle = mk('circle', { cy: bottom + 4, r: 6, fill: RED }, g);
      st.geo = { X0, X1, PW, dayW, d1, diffDays, pts, line, ring, handle, W, sleepDays, days, panelLines };
      if (st.lineFrac == null) st.lineFrac = pts.length ? (pts[pts.length - 1].x - X0 + st.offset) / (PW * st.k) : (diffDays - 0.5) / gr.drawDays;
      placeChartZoomLine();
      bindChartZoomGestures(svg);
      bindChartZoomTouchDrag(scroller);
    }

    // 1.2.9 (사용자 폰 확인: 세로로 든 폰에서 크게 보기가 아래로 안 내려감)
    // 눕혀 그린 화면은 브라우저가 손가락으로 내려 주지 못해서 직접 내린다. 한 손가락으로
    //  · 그래프 가로(날짜) 쪽으로 밀면 기준선을 옮기고 · 세로 쪽으로 밀면 기분 → 잠 → 걸음으로 내려 본다 · 톡 누르면 기준선이 그 자리로.
    // 두 손가락 벌리기(확대)는 그대로 bindChartZoomGestures가 맡는다.
    function bindChartZoomTouchDrag(scroller) {
      if (scroller.dataset.dragBound) return;
      scroller.dataset.dragBound = '1';
      const axes = (st, dx, dy) => st.rotated ? { along: dy, across: -dx } : { along: dx, across: dy };
      const stopFling = (st) => { if (st && st.fling) { cancelAnimationFrame(st.fling); st.fling = 0; } };
      scroller.addEventListener('pointerdown', (ev) => {
        const st = chartZoomState;
        if (!st || !st.geo || ev.pointerType === 'mouse') return;
        stopFling(st);
        if (st.drag || st.pinchedTouch) { st.drag = null; return; } // 두 번째 손가락
        const svg = ev.target && ev.target.closest ? ev.target.closest('svg') : null;
        st.drag = { id: ev.pointerId, sx: ev.clientX, sy: ev.clientY, mode: null, top0: scroller.scrollTop, svg,
          lastT: performance.now(), lastA: 0, v: 0 };
      });
      scroller.addEventListener('pointermove', (ev) => {
        const st = chartZoomState;
        const d = st && st.drag;
        if (!d || d.id !== ev.pointerId || st.pinchedTouch) return;
        const { along, across } = axes(st, ev.clientX - d.sx, ev.clientY - d.sy);
        if (!d.mode) {
          if (Math.abs(along) < 8 && Math.abs(across) < 8) return;
          d.mode = (Math.abs(along) > Math.abs(across) && d.svg) ? 'line' : 'scroll';
        }
        if (d.mode === 'line') { moveChartZoomLine(chartZoomPos(d.svg, ev)); return; }
        scroller.scrollTop = d.top0 - across;
        const t = performance.now(), dt = t - d.lastT;
        if (dt > 0) { d.v = 0.8 * ((across - d.lastA) / dt) + 0.2 * d.v; d.lastT = t; d.lastA = across; }
      });
      const end = (ev) => {
        const st = chartZoomState;
        const d = st && st.drag;
        if (!d || d.id !== ev.pointerId) return;
        st.drag = null;
        if (!d.mode) { if (d.svg && ev.type === 'pointerup' && !st.pinchedTouch) moveChartZoomLine(chartZoomPos(d.svg, ev)); return; }
        st.dragEnd = Date.now();
        if (d.mode !== 'scroll' || performance.now() - d.lastT > 80) return;
        // 손을 떼도 조금 더 미끄러지게
        let v = d.v, last = performance.now();
        const step = (now) => {
          const s2 = chartZoomState; if (!s2) return;
          const dt = now - last; last = now;
          scroller.scrollTop -= v * dt;
          v *= Math.pow(0.995, dt);
          s2.fling = Math.abs(v) > 0.02 ? requestAnimationFrame(step) : 0;
        };
        st.fling = requestAnimationFrame(step);
      };
      scroller.addEventListener('pointerup', end);
      scroller.addEventListener('pointercancel', end);
    }

    // 크게 보기 아래 칸: 잠(시각 띠)·걸음(막대). 기분 그래프와 같은 날짜 자리(확대·이동도 같이), 기준선도 같은 자리에.
    function drawChartZoomPanels(days, hasSleep, hasSteps, o) {
      try { updateSleepModeSwitch(); } catch (_) {}
      const SVG_NS = 'http://www.w3.org/2000/svg';
      const lines = [];
      const cx = (i) => o.X0 + i * o.dayW - o.offset + o.dayW / 2;
      const setup = (wrapId, svgId, title, show, Hp) => {
        const wrap = document.getElementById(wrapId), svg = document.getElementById(svgId);
        if (!wrap || !svg) return null;
        wrap.style.display = show ? 'block' : 'none';
        if (!show) return null;
        const t = wrap.querySelector('.zoom-panel-title'); if (t) { t.textContent = title; t.style.color = o.color; }
        svg.style.height = Hp + 'px';
        svg.setAttribute('viewBox', `0 0 ${o.W} ${Hp}`);
        svg.textContent = '';
        const mk = (tag, attrs, parent) => { const el = document.createElementNS(SVG_NS, tag); for (const k in attrs) el.setAttribute(k, String(attrs[k])); (parent || svg).appendChild(el); return el; };
        const defs = mk('defs', {}); const cp = mk('clipPath', { id: svgId + 'Clip' }, defs);
        mk('rect', { x: o.X0 - 1, y: 0, width: o.PW + 2, height: Hp }, cp);
        const g = mk('g', { 'clip-path': `url(#${svgId}Clip)` });
        // 날짜 (기분 그래프와 같은 규칙)
        const labelEvery = o.dayW >= 40 ? 1 : 5;
        const { d1 } = getReportRange();
        for (let i = 0; i < o.diffDays; i++) {
          if (i % labelEvery) continue;
          const x = cx(i); if (x < o.X0 - 40 || x > o.X1 + 40) continue;
          const d = new Date(d1.getFullYear(), d1.getMonth(), d1.getDate() + i);
          const tx = mk('text', { x, y: Hp - 8, 'text-anchor': 'middle', 'font-size': 12, fill: o.color, opacity: 0.6 }, g);
          tx.textContent = `${d.getMonth() + 1}.${d.getDate()}`;
        }
        const RED = getEffectiveTheme(currentTheme) === 'dark' ? '#d5dcdd' : '#3f4a4c';
        lines.push(mk('line', { y1: 4, y2: Hp - 24, stroke: RED, 'stroke-width': 2, opacity: 0.5 }, svg));
        // 칸을 누르면 기준선이 그날로
        if (!svg.dataset.bound) {
          svg.dataset.bound = '1';
          svg.addEventListener('click', (ev) => { const st = chartZoomState; if (st && st.geo && !(st.dragEnd && Date.now() - st.dragEnd < 400)) moveChartZoomLine(chartZoomPos(svg, ev)); });
        }
        return { mk, svg, g, Hp };
      };
      const sp = setup('chartZoomSleepWrap', 'chartZoomSleepSvg', '잠', hasSleep, Math.max(260, Math.round(o.VH * 0.95)));
      if (sp) {
        drawSleepStrip({ mk: sp.mk, axis: sp.svg, bands: sp.g, days, cx, dayW: o.dayW, maxBand: 22, bandW: dayBarWidth(o.dayW, 1),
          T: 14, B: sp.Hp - 34, labelX: 22, labelSize: 12, lineX0: o.X0, lineX1: o.X1, color: o.color, light: false, selectedKey: null });
      }
      const pp = setup('chartZoomStepsWrap', 'chartZoomStepsSvg', '걸음', hasSteps, Math.max(200, Math.round(o.VH * 0.7)));
      if (pp) {
        const T = 14, B = pp.Hp - 34, h = B - T;
        const SMAX = stepsMaxOf(days);
        stepsTicks(SMAX).forEach(v => {
          const yy = B - h * v / SMAX;
          pp.mk('line', { x1: o.X0, x2: o.X1, y1: yy, y2: yy, stroke: o.color, 'stroke-width': v ? 0.5 : 0.8, opacity: v ? 0.14 : 0.25, 'stroke-dasharray': v ? '2,2' : '' });
          const t = pp.mk('text', { x: 22, y: yy + 4, 'text-anchor': 'middle', 'font-size': 11, fill: o.color, opacity: 0.6 }); t.textContent = v ? (v / 1000) + 'k' : '0';
        });
        const bw = dayBarWidth(o.dayW, 1); // 1.2.13: 하루 12px
        days.forEach((d, i) => {
          const v = d.steps; if (v === null || v === undefined) return;
          const bh = Math.max(1, Math.min(1, v / SMAX) * h);
          const isToday = i === o.diffDays - 1; // 오늘은 하루가 끝나지 않았으니 옅은 회색
          const el = pp.mk('rect', { x: cx(i) - bw / 2, y: B - bh, width: bw, height: bh, rx: Math.min(3, bw / 2), fill: isToday ? '#9aa5a8' : (chartColorOn ? moodColorAt((v - 3000) / 1000) : o.color), opacity: isToday ? 0.45 : (chartColorOn ? 0.85 : 0.62) }, pp.g);
          if (!isToday) moodEdgeEl(el);
        });
      }
      return lines;
    }
    // 손가락 자리 → 그래프 가로 좌표 (눕혀 그렸으면 그래프의 가로는 화면의 세로)
    function chartZoomPos(svg, ev) {
      const r = svg.getBoundingClientRect();
      const st = chartZoomState;
      const frac = st.rotated ? (ev.clientY - r.top) / r.height : (ev.clientX - r.left) / r.width;
      return frac * (st.geo ? st.geo.W : r.width);
    }
    function bindChartZoomGestures(svg) {
      if (svg.dataset.bound) return;
      svg.dataset.bound = '1';
      const pinchInfo = () => {
        const st = chartZoomState;
        const [a, b] = [...st.pointers.values()];
        const dist = Math.hypot(a.cx - b.cx, a.cy - b.cy);
        return { dist, mid: (a.x + b.x) / 2 };
      };
      svg.addEventListener('pointerdown', (ev) => {
        const st = chartZoomState;
        if (!st || !st.geo) return;
        try { svg.setPointerCapture(ev.pointerId); } catch (_) {}
        st.pointers.set(ev.pointerId, { x: chartZoomPos(svg, ev), cx: ev.clientX, cy: ev.clientY });
        if (st.pointers.size === 2) {
          // 두 손가락: 벌린 사이 가운데의 날짜를 붙잡고 확대한다
          const { dist, mid } = pinchInfo();
          st.pinch = { dist0: Math.max(10, dist), k0: st.k, anchor: (mid - st.geo.X0 + st.offset) / (st.geo.PW * st.k) };
          st.pinchedTouch = true;
          if (st.drag) { st.drag = null; } // 두 손가락이 되면 내려 보기는 멈춤
        } else if (st.pointers.size === 1 && !st.pinchedTouch && ev.pointerType === 'mouse') {
          moveChartZoomLine(chartZoomPos(svg, ev)); // 손가락은 아래 chartZoomTouchDrag가 맡음
        }
      });
      svg.addEventListener('pointermove', (ev) => {
        const st = chartZoomState;
        if (!st || !st.geo || !st.pointers.has(ev.pointerId)) return;
        st.pointers.set(ev.pointerId, { x: chartZoomPos(svg, ev), cx: ev.clientX, cy: ev.clientY });
        if (st.pointers.size >= 2 && st.pinch) {
          const { dist, mid } = pinchInfo();
          const g = st.geo;
          st.k = Math.min(Math.max(1, g.diffDays), Math.max(1, st.pinch.k0 * dist / st.pinch.dist0));
          st.offset = st.pinch.anchor * g.PW * st.k - (mid - g.X0);
          drawChartZoom();
        } else if (st.pointers.size === 1 && !st.pinchedTouch && ev.pointerType === 'mouse') {
          moveChartZoomLine(chartZoomPos(svg, ev));
        }
      });
      const up = (ev) => {
        const st = chartZoomState;
        if (!st) return;
        st.pointers.delete(ev.pointerId);
        if (st.pointers.size < 2) st.pinch = null;
        if (st.pointers.size === 0) st.pinchedTouch = false; // 두 손가락을 다 뗀 뒤부터 다시 기준선
      };
      svg.addEventListener('pointerup', up);
      svg.addEventListener('pointercancel', up);
      // 컴퓨터: 마우스 휠로도 확대
      svg.addEventListener('wheel', (ev) => {
        const st = chartZoomState;
        if (!st || !st.geo) return;
        ev.preventDefault();
        const g = st.geo, mid = chartZoomPos(svg, ev);
        const anchor = (mid - g.X0 + st.offset) / (g.PW * st.k);
        st.k = Math.min(Math.max(1, g.diffDays), Math.max(1, st.k * Math.exp(-ev.deltaY * 0.002)));
        st.offset = anchor * g.PW * st.k - (mid - g.X0);
        drawChartZoom();
      }, { passive: false });
    }
    function moveChartZoomLine(x) {
      const st = chartZoomState;
      if (!st || !st.geo) return;
      const g = st.geo;
      x = Math.min(g.X1 - 0.5, Math.max(g.X0 + 0.5, x));
      st.lineFrac = (x - g.X0 + st.offset) / (g.PW * st.k);
      placeChartZoomLine();
    }
    function placeChartZoomLine() {
      const st = chartZoomState;
      if (!st || !st.geo) return;
      const g = st.geo;
      const x = g.X0 + st.lineFrac * g.PW * st.k - st.offset;
      const day = Math.min(g.diffDays - 1, Math.max(0, Math.floor(st.lineFrac * g.diffDays)));
      // 그날의 기록 중 기준선에 가장 가까운 것
      let pick = null;
      g.pts.forEach(p => { if (p.day === day && (!pick || Math.abs(p.x - x) < Math.abs(pick.x - x))) pick = p; });
      const lx = (pick ? pick.x : x).toFixed(1); // 기록이 있는 날은 그 기록에 붙는다
      g.line.setAttribute('x1', lx); g.line.setAttribute('x2', lx);
      (g.panelLines || []).forEach(l => { l.setAttribute('x1', lx); l.setAttribute('x2', lx); });
      g.handle.setAttribute('cx', lx);
      if (pick) { g.ring.setAttribute('cx', pick.x.toFixed(1)); g.ring.setAttribute('cy', pick.y.toFixed(1)); g.ring.setAttribute('opacity', '1'); }
      else g.ring.setAttribute('opacity', '0');
      const d = new Date(g.d1.getFullYear(), g.d1.getMonth(), g.d1.getDate() + day);
      const wd = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
      let text = `${d.getMonth() + 1}.${d.getDate()} (${wd})`;
      if (pick) {
        const t = new Date(pick.t);
        const h = t.getHours(), ap = h < 12 ? '오전' : '오후', h12 = h % 12 === 0 ? 12 : h % 12;
        text += `  ${ap} ${h12}:${String(t.getMinutes()).padStart(2, '0')}  `;
      } else {
        text += '  기록 없음';
      }
      // 1.2.8: 잠 띠가 있으면 그날 잠도 같이
      const sd = g.sleepDays && g.sleepDays[day];
      const stp = g.days && g.days[day];
      const sleepText = (sd && sd.sleep_min !== null ? `  · 잠 ${formatSleepMin(sd.sleep_min)}` : '') +
        (stp && stp.steps !== null && stp.steps !== undefined ? `  · 걸음 ${stp.steps.toLocaleString('ko-KR')}` : '');
      const ro = document.getElementById('chartZoomReadout');
      if (ro) {
        ro.textContent = text;
        // 도형도 글자 대신 그림으로 (폰 글꼴에서 △○ 등이 작게 나오는 문제)
        if (pick) {
          const ic = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          ic.setAttribute('viewBox', '0 0 16 16'); ic.setAttribute('width', '15'); ic.setAttribute('height', '15');
          ic.style.display = 'inline-block'; ic.style.verticalAlign = '-2px';
          drawMoodSymbol(ic, 8, 8, 13, pick.score, st.color, 1);
          ro.appendChild(ic);
        }
        if (sleepText) ro.appendChild(document.createTextNode(sleepText));
      }
    }
