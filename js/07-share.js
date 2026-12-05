// 라이프가드 07-share.js — 1.3.0 (사용자 12.5 "이젠 코드 파일 나누어도 될 것 같음")에 index.html의 큰 스크립트에서 그대로 떼어 냄.
// 모든 js 파일은 한 이름 공간(전역)을 함께 쓴다. index.html에 적힌 순서대로 불러야 한다. 지도: docs/CODE_MAP.md

    // ── 함께 보는 기록 보내기 (1.2.6) ──
    // 리포트 한 장(기간·기분 그래프·복약 일수·선생님께 드릴 말씀)을 사진으로 만든다.
    // 활동 정보와 이름은 넣지 않는다 (사용자 결정). 받는 쪽 폰에서 읽기 좋게 늘 밝은 바탕.
    let reportShareBlob = null;
    function svgToImage(svg) {
      const xml = new XMLSerializer().serializeToString(svg);
      return new Promise((res, rej) => {
        const img = new Image();
        img.onload = () => res(img);
        img.onerror = rej;
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
      });
    }
    async function buildReportImage() {
      const W = 1080, PAD = 64, INNER = W - PAD * 2;
      const SHARE_S = 2; // 1.2.9 (컴퓨터에서 보면 흐림): 가로 2160px로 그린다. 좌표 계산은 1080 기준 그대로
      const ACCENT = '#597075', TEXT = '#2d3748', SUB = '#8a9aa0', BG = '#fbfcfc', CARD = '#ffffff', LINE = '#e6ecee';
      const FONT = getComputedStyle(document.body).fontFamily || 'sans-serif';
      const { now, d1, diffDays, drawDays } = getReportRange();
      const fmt = (d) => `${d.getMonth() + 1}.${d.getDate()}`;
      // 1.2.9 (사용자 폰 확인): 보내기 사진을 함께 보기 화면처럼 — 기분 · 잠 · 걸음을 칸마다 따로, 복약 일수에 알약 그림.
      // 그래프는 화면 그림을 절반 크기로 그려 두 배로 키운다 (글자·막대가 사진에서 읽기 좋은 크기).
      // 세 칸 모두 날짜 자리가 같다 (drawMoodGraph의 X0=44, X1=W-24).
      const SVG_NS = 'http://www.w3.org/2000/svg';
      const GW = INNER / 2 - 24, GH = 220;
      const newSvg = (h) => {
        const s = document.createElementNS(SVG_NS, 'svg');
        s.setAttribute('xmlns', SVG_NS);
        // 1.2.9: 사진을 2배 해상도로 그리므로 그래프도 2배 픽셀로 (viewBox는 그대로라 좌표는 같다)
        s.setAttribute('width', String(GW * 2 * SHARE_S)); s.setAttribute('height', String(h * 2 * SHARE_S));
        s.setAttribute('font-family', FONT);
        return s;
      };
      const showMed = !!isMedicationEnabled;
      let medText = '';
      if (showMed) { const el = document.getElementById('statMed'); medText = el ? el.textContent.replace(/\s+/g, '') : ''; }
      // 1.2.9 (사용자): 복약 일수는 따로 칸 없이 약 줄 바로 옆에 작게. 그 자리만큼 오른쪽을 비우고, 잠·걸음 칸도 같은 날짜 자리로
      const RP = showMed && medText ? 56 : 24;
      const gsvg = newSvg(GH);
      drawMoodGraph(gsvg, { W: GW, H: GH, color: ACCENT, clipId: 'reportGraphClip', light: true, unit: GW / SHARE_PHONE_PX, rightPad: RP, pillLabel: showMed ? medText : '', pillIcon: true }); // 보낼 사진은 늘 밝은 바탕
      const graphImg = await svgToImage(gsvg);

      const actDays = reportActivityDays();
      const sleepVals = actDays.filter(d => d.sleep_min !== null && d.sleep_min !== undefined);
      const showSleep = sleepStripHasData(actDays);
      const stepVals = actDays.filter(d => d.steps !== null && d.steps !== undefined);
      const showSteps = stepVals.length > 0;
      // 잠·걸음 그림 (기분 그래프와 같은 날짜 칸, 아래에 날짜)
      const PX0 = 44, PX1 = GW - RP, pDayW = (PX1 - PX0) / drawDays, pcx = (i) => PX0 + (i + 0.5) * pDayW;
      const panelSvg = (h) => {
        const s = newSvg(h);
        s.setAttribute('viewBox', `0 0 ${GW} ${h}`);
        const mk = (tag, attrs, parent) => { const el = document.createElementNS(SVG_NS, tag); for (const k in attrs) el.setAttribute(k, String(attrs[k])); (parent || s).appendChild(el); return el; };
        for (let i = 0; i < drawDays; i += (pDayW >= 40 ? 1 : 5)) {
          const d = new Date(d1.getFullYear(), d1.getMonth(), d1.getDate() + i);
          const t = mk('text', { x: pcx(i), y: h - 6, 'text-anchor': 'middle', 'font-size': 12, fill: ACCENT, opacity: 0.8 });
          t.textContent = `${d.getMonth() + 1}.${d.getDate()}`;
        }
        return { s, mk };
      };
      const SLEEP_GH = 150, STEPS_GH = 120;
      let sleepImg = null, stepsImg = null;
      if (showSleep) {
        const p = panelSvg(SLEEP_GH);
        drawSleepStrip({ mk: p.mk, axis: p.s, bands: p.s, days: actDays, cx: pcx, dayW: pDayW, maxBand: 14, bandW: dayBarWidth(pDayW, GW / SHARE_PHONE_PX),
          T: 8, B: SLEEP_GH - 28, labelX: 20, labelSize: 10, minStep: 360, lineX0: PX0, lineX1: PX1, color: ACCENT, light: true, selectedKey: null });
        sleepImg = await svgToImage(p.s);
      }
      if (showSteps) {
        const p = panelSvg(STEPS_GH);
        const T = 8, B = STEPS_GH - 28, h = B - T, SMAX = stepsMaxOf(actDays);
        stepsTicks(SMAX).forEach(v => {
          const yy = B - h * v / SMAX;
          p.mk('line', { x1: PX0, x2: PX1, y1: yy, y2: yy, stroke: ACCENT, 'stroke-width': v ? 0.5 : 0.8, opacity: v ? 0.18 : 0.3, 'stroke-dasharray': v ? '2,2' : '' });
          const t = p.mk('text', { x: 20, y: yy + 3.5, 'text-anchor': 'middle', 'font-size': 10, fill: ACCENT, opacity: 0.6 }); t.textContent = v ? (v / 1000) + 'k' : '0';
        });
        const bw = dayBarWidth(pDayW, GW / SHARE_PHONE_PX); // 1.2.13: 폰 화면 12px과 같은 비율
        actDays.forEach((d, i) => {
          const v = d.steps;
          if (v === null || v === undefined) { p.mk('line', { x1: pcx(i) - bw / 2, x2: pcx(i) + bw / 2, y1: B - 1.5, y2: B - 1.5, stroke: ACCENT, 'stroke-width': 0.8, opacity: 0.25 }); return; }
          const bh = Math.max(0.8, Math.min(1, v / SMAX) * h);
          const isToday = i === diffDays - 1; // 오늘은 옅은 회색 (함께 보기와 같게)
          const el = p.mk('rect', { x: pcx(i) - bw / 2, y: B - bh, width: bw, height: bh, rx: Math.min(2, bw / 2), fill: isToday ? '#9aa5a8' : (chartColorOn ? moodColorAt((v - 3000) / 1000, true) : ACCENT), opacity: isToday ? 0.45 : (chartColorOn ? 0.85 : 0.62) });
          if (!isToday) moodEdgeEl(el);
        });
        stepsImg = await svgToImage(p.s);
      }

      const c = document.createElement('canvas');
      const ctx = c.getContext('2d');
      const font = (px, bold) => `${bold ? '700' : '400'} ${px}px ${FONT}`;
      // 메모 줄바꿈 (글자 단위로 재서 넘치면 다음 줄)
      const wrap = (text, maxW, px) => {
        ctx.font = font(px);
        const lines = []; let cur = '';
        for (const ch of String(text)) {
          if (ch === '\n') { lines.push(cur); cur = ''; continue; }
          if (ctx.measureText(cur + ch).width > maxW && cur) { lines.push(cur); cur = ch.trimStart(); }
          else cur += ch;
        }
        if (cur) lines.push(cur);
        return lines.length ? lines : [''];
      };
      // 1.2.12 (사용자): 보내기에도 ★ 먼저, 적은 때(날짜·시)는 첫 줄 오른쪽에
      sortNotesByStar();
      const notes = (doctorNotes || []).map(n => String(n).trim()).filter(Boolean)
        .filter(n => !reportSharePicked || reportSharePicked.has(n)); // 1.2.13: 보내기 창에서 고른 말씀만
      const noteStars = notes.map(n => !!noteMeta(n).star), noteWhens = notes.map(n => noteWhen(n)), noteMoods = notes.map(n => noteMood(n));
      const NOTE_WHEN_W = 160;
      // 보내기 사진: 날짜 칸·시 칸을 각각 가장 긴 것 너비로 두고 오른쪽 맞춤 (줄마다 날짜·시·기분이 위아래로 맞게)
      const noteParts = notes.map(n => noteWhenParts(n));
      // 글자마다 같은 폭 칸 (함께 보기와 같게): 숫자 12, '/' 9, '시' 22 — 날짜 '11/09' 57, 시 '08시' 46
      const MONO_W = (ch) => ch === '시' ? 22 : (ch === '/' ? 9 : 12);
      const monoWidth = (str) => String(str).split('').reduce((a, ch) => a + MONO_W(ch), 0);
      const drawMono = (str, xLeft, yy) => { let x = xLeft; ctx.textAlign = 'center'; String(str).split('').forEach(ch => { ctx.fillText(ch, x + MONO_W(ch) / 2, yy); x += MONO_W(ch); }); };
      const noteDateColW = monoWidth('00/00'), noteHourColW = monoWidth('00시');
      const noteWhenColW = noteDateColW + 8 + noteHourColW;
      const noteLines = notes.map((n, i) => wrap(n, INNER - 48 - 40 - 40 - (noteWhens[i] ? NOTE_WHEN_W : 0), 32));
      const noteGapAfterStars = noteStars.some(Boolean) && noteStars.some(x => !x) ? 18 : 0;
      // 1.2.10 (사용자): 설정 '설문' 스위치가 켜져 있으면, 이번 기간에 한 설문의 마지막 점수를 사진에 (한 것만)
      const surveyRows = surveyEnabled() ? SURVEY_ORDER.map(id => {
        const last = surveyList().filter(r => r.id === id).sort((a, b) => a.time < b.time ? 1 : -1)[0];
        if (!last) return null;
        const def = SURVEYS[id];
        return { name: def.name, score: last.score, level: def.levels[surveyLevel(id, last.score)][1], date: surveyDate(last.time) };
      }).filter(Boolean) : [];

      // 높이 계산 (칸 = 제목 줄 + 그림)
      const HEAD = 96;
      const graphCardH = HEAD + GH * 2 + 20;
      const sleepCardH = HEAD + 44 + SLEEP_GH * 2 + 20;
      const stepsCardH = HEAD + STEPS_GH * 2 + 20;
      const SURVEY_ROW = 60;
      const surveyCardH = HEAD + surveyRows.length * SURVEY_ROW + 20;
      let H = PAD + 52 + 18 + 40 + 36 + graphCardH;
      if (showSleep) H += 28 + sleepCardH;
      if (showSteps) H += 28 + stepsCardH;
      if (surveyRows.length) H += 28 + surveyCardH;
      const notesCardH = 40 + 36 + 28 + noteLines.reduce((a, l) => a + l.length * 46 + 22, 0) - 22 + 44 + noteGapAfterStars;
      if (notes.length) H += 28 + notesCardH;
      H += 40 + 34 + PAD;
      // 1.2.12: 기록이 길면 아이폰 사파리가 그릴 수 있는 크기(약 1,600만 점)를 넘어 빈 사진이 되던 것 → 넘지 않게 해상도만 낮춘다
      const S = Math.min(SHARE_S, Math.sqrt(16000000 / (W * H)));
      c.width = Math.floor(W * S); c.height = Math.floor(H * S);
      ctx.scale(S, S); // 크기를 바꾸면 그리기 상태가 초기화되므로 그 뒤에
      const rr = (x, y, w, h, r, fill, stroke) => {
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h);
        ctx.fillStyle = fill; ctx.fill();
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
      };
      ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
      ctx.textBaseline = 'alphabetic';
      let y = PAD + 46;
      ctx.fillStyle = ACCENT; ctx.font = font(46, true); ctx.fillText('함께 보는 기록', PAD, y);
      y += 18 + 36;
      ctx.fillStyle = SUB; ctx.font = font(30);
      ctx.fillText(diffDays > 1 ? `${fmt(d1)} ~ ${fmt(now)} · ${diffDays}일간 기록` : `${fmt(now)} 기록`, PAD, y);
      y += 36;
      // 칸 하나: 흰 카드 + 왼쪽 위 제목 + 오른쪽 위 작은 글씨
      const cardHead = (h, title, right) => {
        rr(PAD, y, INNER, h, 28, CARD, LINE);
        ctx.fillStyle = ACCENT; ctx.font = font(34, true); ctx.textAlign = 'left'; ctx.fillText(title, PAD + 40, y + 66);
        if (right) { ctx.fillStyle = SUB; ctx.font = font(26); ctx.textAlign = 'right'; ctx.fillText(right, PAD + INNER - 40, y + 64); ctx.textAlign = 'left'; }
      };
      cardHead(graphCardH, '기분 기록', '');
      ctx.drawImage(graphImg, PAD + 24, y + HEAD, GW * 2, GH * 2);
      y += graphCardH;
      if (showSleep) {
        y += 28;
        const avg = sleepVals.length ? Math.round(sleepVals.reduce((a, d) => a + d.sleep_min, 0) / sleepVals.length) : null;
        cardHead(sleepCardH, '잠', avg !== null ? `평균 ${formatSleepMin(avg)} · ${sleepVals.length}일 기록` : '');
        // 함께 보기와 같은 알림표: 띠면 잔 때 · 낮잠 (1.2.14: 깬 때는 칠하지 않아 뺌), 선이면 잠든 때 · 일어난 때 · 잔 시간(두 선 사이)
        let lx = PAD + 40; const ly = y + HEAD + 12;
        ctx.font = font(24);
        const [lcB, lcU] = sleepLineColors({ color: ACCENT });
        (sleepChartMode === 'line' ? [['잠든 때', lcB, 1, 14, 14], ['일어난 때', lcU, 1, 14, 14], ['잔 시간', chartColorOn ? lcB : ACCENT, chartColorOn ? 0.3 : 0.22, 20, 14]] : [['잔 때', ACCENT, 0.62, 12, 22], ['낮잠', ACCENT, 0.32, 12, 22]]).forEach(([label, col, op, w, h]) => {
          ctx.globalAlpha = op;
          if (label === '일어난 때') { ctx.beginPath(); ctx.arc(lx + w / 2, ly - 8, w / 2 - 1.5, 0, Math.PI * 2); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke(); } // 속 빈 동그라미 (그래프와 같게)
          else rr(lx, ly - 4 - h / 2 - 4, w, h, sleepChartMode === 'line' && label !== '잔 시간' ? 7 : 3, col);
          ctx.globalAlpha = 1;
          lx += w + 10;
          ctx.fillStyle = SUB; ctx.fillText(label, lx, ly); lx += ctx.measureText(label).width + 28;
        });
        ctx.drawImage(sleepImg, PAD + 24, y + HEAD + 44, GW * 2, SLEEP_GH * 2);
        y += sleepCardH;
      }
      if (showSteps) {
        y += 28;
        // 1.2.13: 오늘은 하루가 끝나지 않았으니 평균에서 뺀다 (아침이면 평균이 크게 낮아 보이던 것)
        const todayKey = localDateKey(new Date());
        const fullDays = stepVals.filter(d => d.date !== todayKey);
        const avg = fullDays.length ? Math.round(fullDays.reduce((a, d) => a + d.steps, 0) / fullDays.length) : null;
        cardHead(stepsCardH, '걸음', avg !== null ? `평균 ${avg.toLocaleString('ko-KR')}걸음 · ${fullDays.length}일 기록` : '');
        ctx.drawImage(stepsImg, PAD + 24, y + HEAD, GW * 2, STEPS_GH * 2);
        y += stepsCardH;
      }
      if (surveyRows.length) {
        y += 28;
        cardHead(surveyCardH, '설문', '');
        surveyRows.forEach((r, i) => {
          const ry = y + HEAD + i * SURVEY_ROW + 38;
          if (i) { ctx.fillStyle = LINE; ctx.fillRect(PAD + 40, ry - 42, INNER - 80, 2); }
          ctx.textAlign = 'left'; ctx.fillStyle = TEXT; ctx.font = font(32, true); ctx.fillText(r.name, PAD + 40, ry);
          ctx.textAlign = 'right';
          ctx.fillStyle = ACCENT; ctx.font = font(32, true);
          const scoreTxt = `${r.score}점`;
          ctx.fillText(scoreTxt, PAD + INNER - 40, ry);
          const sw = ctx.measureText(scoreTxt).width;
          ctx.fillStyle = SUB; ctx.font = font(26);
          ctx.fillText(`${r.level} · ${r.date}`, PAD + INNER - 40 - sw - 20, ry);
          ctx.textAlign = 'left';
        });
        y += surveyCardH;
      }
      // 선생님께 드릴 말씀
      if (notes.length) {
        y += 28;
        const cardH = notesCardH;
        rr(PAD, y, INNER, cardH, 28, CARD, LINE);
        let ny = y + 40 + 36;
        ctx.fillStyle = ACCENT; ctx.font = font(34, true); ctx.fillText('선생님께 드릴 말씀', PAD + 40, ny);
        ny += 28;
        let num = 0;
        noteLines.forEach((lines, i) => {
          if (i > 0 && noteStars[i - 1] && !noteStars[i]) ny += noteGapAfterStars;
          ny += 46;
          ctx.fillStyle = ACCENT; ctx.font = font(32, true);
          ctx.fillText(noteStars[i] ? '★' : `${++num}.`, PAD + 40, ny);
          ctx.fillStyle = TEXT; ctx.font = font(32, noteStars[i]);
          lines.forEach((ln, j) => ctx.fillText(ln, PAD + 40 + 48, ny + j * 46));
          if (noteWhens[i]) {
            // 날짜 칸(가장 긴 날짜 너비)을 오른쪽 끝에 두고, 그때 기분은 그 앞 같은 자리에 (줄마다 위아래가 맞게)
            ctx.textAlign = 'right'; ctx.fillStyle = SUB; ctx.font = font(20); // 1.2.12 (사용자: 시간 글씨 확 줄이기)
            const pp = noteParts[i], R = PAD + INNER - 40;
            drawMono(pp[1], R - noteHourColW, ny);                       // 시
            drawMono(pp[0], R - noteHourColW - 8 - noteDateColW, ny);    // 날짜
            if (noteMoods[i] !== null) {
              ctx.textAlign = 'center';
              ctx.fillStyle = noteMoodColorOn() ? moodInk(moodColor(noteMoods[i], true)) : ACCENT; ctx.font = font(28);
              ctx.fillText(NOTE_MOOD_GLYPH[String(noteMoods[i])], PAD + INNER - 40 - noteWhenColW - 20, ny);
            }
            ctx.textAlign = 'left';
          }
          ny += (lines.length - 1) * 46 + 22;
        });
        y += cardH;
      }
      // 맨 아래: 만든 날
      y += 40 + 30;
      ctx.fillStyle = SUB; ctx.font = font(26); ctx.textAlign = 'right';
      ctx.fillText(`${fmt(now)} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} 작성`, W - PAD, y);
      ctx.textAlign = 'left';
      return await new Promise(res => c.toBlob(res, 'image/png'));
    }
    let reportShareToken = 0;
    let reportShareBuild = () => buildReportImage(); // 1.2.13: 스펙트럼에서 열면 스펙트럼 사진을 만든다
    // 1.2.13 (사용자 11.26): 보낼 말씀 고르기 — 처음에는 ★ 말씀만 체크, 창을 열 때마다 처음 상태로 (개인적인 말이 실수로 나가지 않게)
    let reportSharePicked = null; // 고른 말씀 글(Set). null이면 고르기 전(모두)
    function renderSharePick(dark) {
      const box = document.getElementById('reportSharePick');
      if (!box) return;
      const notes = (doctorNotes || []).map(n => String(n).trim()).filter(Boolean);
      box.innerHTML = '';
      if (!notes.length) { box.style.display = 'none'; return; }
      box.style.display = 'block';
      const head = document.createElement('div');
      head.className = 'text-xs font-bold mb-1.5';
      head.innerHTML = '보낼 말씀 <span style="font-weight:500;opacity:.7">(누르면 빼고 넣어요)</span>';
      box.appendChild(head);
      const ink = dark ? '#a9c4c6' : '#597075';
      notes.forEach(n => {
        const on = reportSharePicked.has(n), star = !!noteMeta(n).star;
        const row = document.createElement('button');
        row.type = 'button';
        row.setAttribute('aria-pressed', on ? 'true' : 'false');
        row.className = 'w-full flex items-center gap-2.5 text-left text-[13px] rounded-xl mb-1.5';
        row.style.cssText = `padding:8px 10px;background:rgba(127,167,170,${on ? .16 : .05});${on ? '' : 'opacity:.55;'}`;
        const mark = document.createElement('span');
        mark.className = 'shrink-0 flex items-center justify-center text-xs';
        mark.style.cssText = `width:20px;height:20px;border-radius:6px;${on ? `background:${ink};color:${dark ? '#1c2123' : '#fff'}` : `border:1.5px solid ${dark ? '#6f8486' : '#9aaeb0'}`}`;
        mark.textContent = on ? '✓' : '';
        const txt = document.createElement('span');
        txt.className = 'min-w-0';
        txt.style.cssText = `word-break:break-all;${star ? 'font-weight:700;' : ''}${on ? '' : 'text-decoration:line-through;'}`;
        txt.textContent = (star ? '★ ' : '') + n;
        row.append(mark, txt);
        row.onclick = (ev) => {
          ev.stopPropagation(); triggerHaptic();
          if (reportSharePicked.has(n)) reportSharePicked.delete(n); else reportSharePicked.add(n);
          renderSharePick(dark);
          makeShareImage(false);
        };
        box.appendChild(row);
      });
    }
    // 사진을 (다시) 만든다. 처음이면 '만들고 있어요', 고르기를 바꾼 뒤면 옛 사진을 옅게 두고 새 사진으로 바꾼다
    async function makeShareImage(first) {
      const token = ++reportShareToken;
      reportShareBlob = null;
      const img = document.getElementById('reportShareImg');
      const loading = document.getElementById('reportShareLoading');
      const send = document.getElementById('reportShareSend');
      if (first) { if (img) img.style.display = 'none'; if (loading) loading.style.display = 'flex'; }
      else if (img) img.style.opacity = '0.4';
      if (send) { send.disabled = true; send.style.opacity = '0.45'; } // 새 사진이 되기 전에는 보내지 않는다 (뺀 말씀이 나가지 않게)
      await new Promise(r => requestAnimationFrame(() => setTimeout(r, 30))); // 창이 먼저 그려지게
      let blob = null;
      try { blob = await reportShareBuild(); } catch (err) { console.warn('report image error:', err); }
      if (token !== reportShareToken) return; // 그 사이 닫았거나 다시 골랐으면 버린다
      if (!blob) { closeReportShare(); showToast && showToast('기록을 만들지 못했어요'); return; }
      reportShareBlob = blob;
      if (img) {
        if (img.dataset.url) URL.revokeObjectURL(img.dataset.url);
        img.dataset.url = URL.createObjectURL(blob);
        img.onload = () => { if (token !== reportShareToken) return; if (loading) loading.style.display = 'none'; img.style.display = 'block'; img.style.opacity = ''; };
        img.src = img.dataset.url;
      }
      if (send) { send.disabled = false; send.style.opacity = ''; }
    }
    async function openReportShare(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      triggerHaptic();
      const pendingMemo = document.getElementById('reportMemoInput');
      if (pendingMemo && pendingMemo.value.trim()) addReportMemo(); // 적다 만 말도 담는다
      // 1.2.9: 창부터 연다. 사진(가로 2160px)을 만드는 동안 '만들고 있어요'와 돌아가는 표시
      const dark = getEffectiveTheme(currentTheme) === 'dark';
      const card = document.getElementById('reportShareCard');
      if (card) { card.style.backgroundColor = dark ? '#1c2123' : '#ffffff'; card.style.color = dark ? '#eff3f2' : '#597075'; }
      const cancel = document.getElementById('reportShareCancel'); if (cancel) cancel.style.color = dark ? '#eff3f2' : '#597075';
      sortNotesByStar();
      reportSharePicked = new Set((doctorNotes || []).map(n => String(n).trim()).filter(n => n && noteMeta(n).star));
      renderSharePick(dark);
      const m = document.getElementById('reportShare');
      if (m) { m.classList.remove('hidden'); m.style.display = 'flex'; }
      await makeShareImage(true);
    }
    function closeReportShare(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      const m = document.getElementById('reportShare');
      if (m) {
        m.classList.add('hidden'); m.style.display = 'none';
        // 1.2.12: 다 본 사진은 놓아준다 (메모리)
        m.querySelectorAll('img').forEach(img => { if (img.dataset.url) { URL.revokeObjectURL(img.dataset.url); delete img.dataset.url; img.removeAttribute('src'); } });
      }
      reportShareBlob = null;
      reportSharePicked = null; // 1.2.13: 다음에 열면 다시 ★만
      specShareReset();
      reportShareToken++; // 만드는 중이면 그 결과는 버린다
    }
    async function sendReportShare(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      triggerHaptic();
      const blob = reportShareBlob;
      if (!blob) return;
      const now = new Date();
      const name = `lifeguard_${reportShareBuild === buildSpecImage ? 'spectrum_' : ''}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}.png`;
      // 안드로이드 앱: 앱이 사진을 잠깐 저장해 두고 폰의 공유 창을 연다
      const bridge = window.AndroidBridge;
      if (bridge && typeof bridge.shareImage === 'function') {
        const b64 = await new Promise(res => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.readAsDataURL(blob); });
        try { bridge.shareImage(b64, name); } catch (err) { console.warn(err); }
        closeReportShare();
        return;
      }
      // 웹(안드로이드 크롬·아이폰): 폰의 공유 창
      const file = new File([blob], name, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file] }); closeReportShare(); } catch (_) { /* 취소하면 그대로 둔다 */ }
        return;
      }
      // 공유 창이 없는 곳(컴퓨터 등): 사진 파일로 내려받기
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      closeReportShare();
    }

    // 14일간의 현실적인 기분 궤적/복약 샘플 데이터 자동 생성 (그래프 겹침 테스트용)
    function fillSampleData() {
      const now = new Date();
      const start = new Date(now);
      start.setDate(now.getDate() - 13);
      lastVisitDate = localDateKey(start);
      try { localStorage.setItem('lifeguard_last_visit_date', lastVisitDate); } catch(e){}

      // 현실적인 양극성장애 14일 기분 파동 궤적
      const waveScores = [0, 1, 2, 1, 1, 0, 0, -1, -2, -1, -1, 0, 1, 0];
      const symMap = { 2: '▲', 1: '△', 0: '○', '-1': '▽', '-2': '▼' };
      moodRecords = waveScores.map((score, i) => {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        return { sym: symMap[score] || '○', score, time: d.toISOString() };
      });
      try { localStorage.setItem('lifeguard_mood_records', JSON.stringify(moodRecords)); } catch(e){}

      // 14일 중 12일 복약 체크 (2일 미복약)
      pillRecords = [];
      for (let i = 0; i < 14; i++) {
        if (i === 3 || i === 8) continue;
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        pillRecords.push({ time: d.toISOString() });
      }
      try { localStorage.setItem('lifeguard_pill_records', JSON.stringify(pillRecords)); } catch(e){}

      // 2건의 한 줄 메모
      doctorNotes = [
        "진료 4일차 아침: 30분 정도 가벼운 무기력감 있었으나 호전됨",
        "진료 10일차 저녁: 약 복용 후 1시간 뒤 약간의 나른함 느낌"
      ];
      try { localStorage.setItem('lifeguard_doctor_notes', JSON.stringify(doctorNotes)); } catch(e){}

      fillActivitySample(start, 14);
      // 1.2.8: 잠 샘플 — 들뜰 때 늦게 자고 일찍 깸, 가라앉을 때 길게 자고 낮잠 (시계로 적은 것 + 숫자로 적은 하루)
      try {
        const beds = [23*60, 23*60+30, 60, 150, 180, 90, 23*60+30, 23*60, 22*60+30, 22*60, 23*60, 23*60+30, 23*60, 23*60];
        const ups  = [7*60, 7*60, 6*60+30, 6*60, 5*60+30, 6*60, 7*60, 7*60+30, 9*60, 9*60+30, 8*60+30, 7*60+30, 7*60, 7*60];
        const wk   = [[], [180], [240, 300], [270, 330, 360], [240, 300], [240], [], [180], [], [240], [], [], [], []];
        const nap  = [null, null, null, null, null, null, null, null, [14*60, 15*60+30], [13*60, 15*60], null, null, null, null];
        for (let i = 0; i < 14; i++) {
          const d = new Date(start); d.setDate(start.getDate() + i);
          if (i === 6) { sleepLog[localDateKey(d)] = { mode: 'num', sleep_min: 450, nap_min: 0, wake_count: 1 }; continue; }
          const segs = [{ kind: 'night', start: beds[i], end: ups[i] }];
          wk[i].forEach(w => segs.push({ kind: 'wake', start: w, end: w + 15 }));
          if (nap[i]) segs.push({ kind: 'nap', start: nap[i][0], end: nap[i][1] });
          const sm = sleepSummary(segs);
          sleepLog[localDateKey(d)] = { mode: 'time', segs, sleep_min: sm.night + sm.nap, nap_min: sm.nap, wake_count: sm.wakes };
        }
        saveSleepLog();
      } catch (_) {}
      renderDoctorNotes();
      renderReportData();
      showToast('14일간의 기분 기록 샘플 데이터가 채워졌습니다! 📊');
    }

    function clearAllData() {
      if (cloudWriteBlocked()) return; // 1.2.9
      cloudMarkReset(); // 일부러 비움
      performDataReset();
      cloudSave();
      showToast('모든 데이터가 비워졌습니다. 새로운 백지(0)에서 시작합니다. 🌿');
    }

    function showToast(msg) {
      const toast = document.getElementById('toastMessage');
      if (!toast) return;
      toast.textContent = msg;
      toast.classList.remove('opacity-0', 'pointer-events-none', '-translate-y-2');
      toast.classList.add('opacity-100', 'pointer-events-auto', 'translate-y-0');
      setTimeout(() => {
        toast.classList.remove('opacity-100', 'pointer-events-auto', 'translate-y-0');
        toast.classList.add('opacity-0', 'pointer-events-none', '-translate-y-2');
      }, 3000);
    }

    // 글자 크기 3단계 조절 (1: 기본, 3: 크게, 5: 아주 크게)
    let currentFontStep = (function() {
      try {
        const s = parseInt(localStorage.getItem('lifeguard_font_step'), 10);
        if (s === 1 || s === 3 || s === 5) return s;
      } catch (_) {}
      return 1;
    })();

    function setFontStep(step) {
      const normalized = (step === 3 || step === 5) ? step : 1;
      currentFontStep = normalized;
      try { localStorage.setItem('lifeguard_font_step', String(normalized)); } catch (_) {}

      const screen = document.getElementById('phoneScreen');
      if (screen) {
        screen.setAttribute('data-font-step', String(normalized));
      }

      const effectiveTheme = getEffectiveTheme(currentTheme);
      const fontTitle = document.getElementById('settingsFontTitle');
      const liveBadge = document.getElementById('fontStepLiveBadge');
      const labelMap = {
        1: '1단계 (기본)',
        3: '3단계 (크게)',
        5: '5단계 (아주 크게)'
      };

      if (fontTitle) {
        fontTitle.className = effectiveTheme === 'dark'
          ? 'text-xs font-bold text-[#9ec0c4]'
          : (effectiveTheme === 'neutral' ? 'text-xs font-bold text-[#455a5c]' : 'text-xs font-bold text-[#597075]');
      }
      if (liveBadge) {
        liveBadge.textContent = labelMap[normalized] || '1단계 (기본)';
        liveBadge.className = effectiveTheme === 'dark'
          ? 'text-[10px] text-[#9ec0c4] bg-[#9ec0c4]/15 px-2 py-0.5 rounded-full font-semibold shrink-0'
          : (effectiveTheme === 'neutral'
            ? 'text-[10px] text-[#455a5c] bg-[#455a5c]/15 px-2 py-0.5 rounded-full font-semibold shrink-0'
            : 'text-[10px] text-[#597075] bg-[#597075]/10 px-2 py-0.5 rounded-full font-semibold shrink-0');
      }

      [1, 3, 5].forEach(s => {
        const btn = document.getElementById(`fontBtn-${s}`);
        if (!btn) return;
        const isActive = (s === normalized);
        if (isActive) {
          btn.className = effectiveTheme === 'dark'
            ? 'border border-transparent bg-[#9ec0c4]/20 text-[#9ec0c4] font-bold rounded-xl py-2 shadow-sm transition flex items-center justify-center cursor-pointer active:scale-95'
            : (effectiveTheme === 'neutral'
              ? 'border border-transparent bg-[#455a5c]/15 text-[#455a5c] font-bold rounded-xl py-2 shadow-sm transition flex items-center justify-center cursor-pointer active:scale-95'
              : 'border border-transparent bg-[#597075]/15 text-[#597075] font-bold rounded-xl py-2 shadow-sm transition flex items-center justify-center cursor-pointer active:scale-95');
        } else {
          btn.className = effectiveTheme === 'dark'
            ? 'border border-[#333a3d] bg-[#222628] text-white/60 rounded-xl py-2 font-medium hover:border-[#9ec0c4] transition flex items-center justify-center cursor-pointer active:scale-95'
            : (effectiveTheme === 'neutral'
              ? 'border border-[#dce2dc] bg-white/70 text-gray-700 rounded-xl py-2 font-medium hover:border-[#455a5c] transition flex items-center justify-center cursor-pointer active:scale-95'
              : 'border border-gray-200 bg-white text-gray-700 rounded-xl py-2 font-medium hover:border-[#597075] transition flex items-center justify-center cursor-pointer active:scale-95');
        }
      });
    }

    // 4귀퉁이 화면 전체 색상 동적 적응 (시스템 연동, 순백, 한지 미색, 다크)
    function setPreviewTheme(theme) {
      currentTheme = theme;
      try { localStorage.setItem('lifeguard_theme', theme); } catch (_) {}
      try { updateSettingsTabUI(); } catch (_) {}
      const effectiveTheme = getEffectiveTheme(theme);

      const settingsFillSampleBtn = document.getElementById('settingsFillSampleBtn');
      const settingsClearDataBtn = document.getElementById('settingsClearDataBtn');

      const screen = document.getElementById('phoneScreen');
      const reportModal = document.getElementById('reportModal');
      const reportTitle = document.getElementById('reportTitle');
      const resetCycleBtn = document.getElementById('resetCycleBtn');
      const reportCloseBtn = document.getElementById('reportCloseBtn');
      const reportPeriodCard = document.getElementById('reportPeriodCard');
      const periodLabel = document.getElementById('periodLabel');
      const periodText = document.getElementById('periodText');
      const reportStatsCard = document.getElementById('reportStatsCard');
      const statEven = document.getElementById('statEven');
      const statMed = document.getElementById('statMed');
      const statBorder = document.getElementById('statBorder');
      const reportChartCard = document.getElementById('reportChartCard');
      const chartLabel = document.getElementById('chartLabel');
      const chartPath = document.getElementById('chartPath');
      const chartCircle = document.getElementById('chartCircle');
      const reportMemoCard = document.getElementById('reportMemoCard');
      const reportMemoTitle = document.getElementById('reportMemoTitle');
      const reportFooterText = document.getElementById('reportFooterText');

      const settingsModal = document.getElementById('settingsModal');
      const settingsTitle = document.getElementById('settingsTitle');
      const settingsCloseBtn = document.getElementById('settingsCloseBtn');
      const settingsCard = document.getElementById('settingsPhilosophyCard');
      const settingsPhilosophyTitle = document.getElementById('settingsPhilosophyTitle');
      const settingsPatientCard = document.getElementById('settingsPatientCard');
      const settingsPatientTitle = document.getElementById('settingsPatientTitle');
      const settingsPatientNameInput = document.getElementById('settingsPatientNameInput');
      const settingsMedCard = document.getElementById('settingsMedCard');
      const settingsMedTitle = document.getElementById('settingsMedTitle');
      const settingsMedDesc = document.getElementById('settingsMedDesc');
      const settingsTouchTitle = document.getElementById('settingsTouchTitle');
      const settingsThemeTitle = document.getElementById('settingsThemeTitle');
      const settingsHelplineCard = document.getElementById('settingsHelplineCard');
      const settingsHelplineHeader = document.getElementById('settingsHelplineHeader');
      const settingsHelplineBadge = document.getElementById('settingsHelplineBadge');
      const settingsHelplineItem = document.getElementById('settingsHelplineItem');
      const settingsHelplineLabel = document.getElementById('settingsHelplineLabel');
      const settingsHelplineNumber = document.getElementById('settingsHelplineNumber');
      const settingsHelplineDesc = document.getElementById('settingsHelplineDesc');
      const settingsVersion = document.getElementById('settingsVersion');

      const themeBtnSystem = document.getElementById('themeBtn-system');
      const checkThemeSystem = document.getElementById('check-theme-system');
      const themeSystemLiveBadge = document.getElementById('themeSystemLiveBadge');
      const themeBtnWhite = document.getElementById('themeBtn-white');
      const themeBtnNeutral = document.getElementById('themeBtn-neutral');
      const themeBtnDark = document.getElementById('themeBtn-dark');

      const memoModal = document.getElementById('memoModal');
      const memoInput = document.getElementById('memoInput');
      const memoTitle = document.getElementById('memoTitle');
      const peaceModal = document.getElementById('peaceModal');

      const finishVisitCard = document.getElementById('finishVisitCard');
      const finishVisitTitle = document.getElementById('finishVisitTitle');
      const finishVisitDesc = document.getElementById('finishVisitDesc');
      const finishVisitCancelBtn = document.getElementById('finishVisitCancelBtn');
      const finishVisitConfirmBtn = document.getElementById('finishVisitConfirmBtn');
      const finishVisitIconWrap = document.getElementById('finishVisitIconWrap');

      const isSettingsOpen = settingsModal && !settingsModal.classList.contains('opacity-0') && !settingsModal.classList.contains('hidden');
      const isReportOpen = reportModal && !reportModal.classList.contains('opacity-0') && !reportModal.classList.contains('hidden');
      const isPeaceOpen = peaceModal && !peaceModal.classList.contains('opacity-0') && !peaceModal.classList.contains('hidden');
      const isMemoOpen = memoModal && !memoModal.classList.contains('opacity-0') && !memoModal.classList.contains('hidden');

      const settingsVis = isSettingsOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none hidden";
      const reportVis = isReportOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none hidden";
      const peaceVis = isPeaceOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none hidden";
      const memoVis = isMemoOpen ? "opacity-100 pointer-events-auto translate-y-0" : "opacity-0 pointer-events-none transform translate-y-full hidden";

      if (settingsModal) settingsModal.style.display = isSettingsOpen ? 'flex' : 'none';
      if (reportModal) reportModal.style.display = isReportOpen ? 'flex' : 'none';
      if (peaceModal) peaceModal.style.display = isPeaceOpen ? 'block' : 'none';
      if (memoModal) memoModal.style.display = isMemoOpen ? 'block' : 'none';

      // 시스템 연동 및 테마 버튼 상태 동기화
      if (themeBtnSystem && checkThemeSystem) {
        if (theme === 'system') {
          themeBtnSystem.className = effectiveTheme === 'dark'
            ? "w-full border-2 border-[#9ec0c4] bg-[#9ec0c4]/15 text-[#9ec0c4] rounded-xl p-2.5 text-left flex items-center justify-between transition"
            : (effectiveTheme === 'neutral'
              ? "w-full border-2 border-[#455a5c] bg-[#455a5c]/15 text-[#455a5c] rounded-xl p-2.5 text-left flex items-center justify-between transition"
              : "w-full border-2 border-[#597075] bg-[#597075]/10 text-[#597075] rounded-xl p-2.5 text-left flex items-center justify-between transition");
          checkThemeSystem.classList.remove('hidden');
          if (themeSystemLiveBadge) {
            themeSystemLiveBadge.style.display = '';
            themeSystemLiveBadge.textContent = effectiveTheme === 'dark' ? '현재: 다크 모드' : '현재: 라이트 모드';
          }
        } else {
          themeBtnSystem.className = effectiveTheme === 'dark'
            ? "w-full border border-[#333a3d] bg-[#222628] text-white/70 rounded-xl p-2.5 text-left flex items-center justify-between hover:border-[#9ec0c4] transition"
            : (effectiveTheme === 'neutral'
              ? "w-full border border-[#dce2dc] bg-white/70 text-gray-700 rounded-xl p-2.5 text-left flex items-center justify-between hover:border-[#455a5c] transition"
              : "w-full border border-gray-200 bg-white/70 text-gray-700 rounded-xl p-2.5 text-left flex items-center justify-between hover:border-[#597075] transition");
          checkThemeSystem.classList.add('hidden');
          if (themeSystemLiveBadge) themeSystemLiveBadge.style.display = 'none';
        }
      }

      // 개별 3종 테마 버튼 스타일 (현재 선택된 테마 강조)
      if (themeBtnWhite && themeBtnNeutral && themeBtnDark) {
        // 1) 순백 버튼
        if (theme === 'white') {
          themeBtnWhite.className = "border-2 border-[#597075] bg-[#597075]/15 text-[#597075] font-bold rounded-xl py-2 shadow-sm transition flex items-center justify-center";
        } else {
          themeBtnWhite.className = effectiveTheme === 'dark'
            ? "border border-[#333a3d] bg-[#222628] text-white/60 rounded-xl py-2 font-medium hover:border-[#9ec0c4] transition flex items-center justify-center"
            : "border border-gray-200 bg-white text-gray-700 rounded-xl py-2 font-medium hover:border-[#597075] transition flex items-center justify-center";
        }

        // 2) 한지 미색 버튼
        if (theme === 'neutral') {
          themeBtnNeutral.className = "border-2 border-[#455a5c] bg-[#455a5c]/15 text-[#455a5c] font-bold rounded-xl py-2 shadow-sm transition flex items-center justify-center";
        } else {
          themeBtnNeutral.className = effectiveTheme === 'dark'
            ? "border border-[#333a3d] bg-[#222628] text-white/60 rounded-xl py-2 font-medium hover:border-[#9ec0c4] transition flex items-center justify-center"
            : "border border-gray-200 bg-[#ecefea] text-gray-700 rounded-xl py-2 font-medium hover:border-[#597075] transition flex items-center justify-center";
        }

        // 3) 다크 버튼
        if (theme === 'dark') {
          themeBtnDark.className = "border-2 border-[#9ec0c4] bg-[#2d3336] text-[#9ec0c4] font-bold rounded-xl py-2 shadow-sm transition flex items-center justify-center";
        } else {
          themeBtnDark.className = effectiveTheme === 'dark'
            ? "border border-[#333a3d] bg-[#141718] text-white/70 rounded-xl py-2 font-medium hover:border-[#9ec0c4] transition flex items-center justify-center"
            : "border border-gray-200 bg-[#141718] text-white rounded-xl py-2 font-medium hover:border-[#597075] transition flex items-center justify-center";
        }
      }

      // 1. 다크 모드 (밤)
      if (effectiveTheme === 'dark') {
        screen.className = "w-[330px] h-[610px] bg-[#141718] text-[#9ec0c4] rounded-[36px] border border-[#333a3d] shadow-2xl p-5 flex flex-col justify-between relative overflow-hidden transition-colors duration-400 cursor-pointer";

        // Report Modal Dark
        reportModal.className = `absolute inset-0 bg-[#141718] text-white z-30 p-5 flex flex-col justify-between ${reportVis} transition-all duration-300 overflow-y-auto`;
        if (reportTitle) reportTitle.className = "text-sm font-bold text-white flex items-center gap-1.5 min-w-0 flex-1";
        if (resetCycleBtn) resetCycleBtn.className = "border border-[#9ec0c4]/40 bg-[#9ec0c4]/15 hover:bg-[#9ec0c4] hover:text-[#141718] text-[#9ec0c4] text-xs font-bold px-5 py-2.5 rounded-2xl transition inline-flex items-center gap-1.5 shadow-sm";
        { const sb = document.getElementById('reportShareBtn'); if (sb && resetCycleBtn) sb.className = resetCycleBtn.className; }
        if (reportCloseBtn) reportCloseBtn.className = "close-btn text-sm text-white/80";
        
        // 지난 진료 구간 (연필 아이콘과 날짜 밀착)
        if (reportPeriodCard) {
          reportPeriodCard.className = "py-1 px-1 mb-2.5 text-xs flex items-center gap-1 transition-colors text-white cursor-pointer hover:opacity-80";
          reportPeriodCard.style.backgroundColor = 'transparent';
          reportPeriodCard.style.border = 'none';
        }
        if (periodText) periodText.className = "text-[#9ec0c4] font-semibold text-xs";

        if (reportStatsCard) reportStatsCard.className = "bg-[#222628] rounded-xl p-2.5 shadow-sm border border-[#333a3d] mb-3 text-center transition-colors text-white";
        if (statEven) statEven.className = "text-sm font-bold text-[#9ec0c4] mt-0.5";
        if (statMed) statMed.className = "text-sm font-bold text-[#9ec0c4] mt-0.5";
        if (statBorder) statBorder.className = "flex-1";

        if (reportChartCard) reportChartCard.className = "bg-[#222628] rounded-xl p-3 border border-[#333a3d] shadow-sm mb-3 transition-colors text-white";
        if (chartLabel) chartLabel.className = "text-[#9ec0c4]";
        if (chartPath) chartPath.setAttribute('stroke', '#9ec0c4');
        if (chartCircle) chartCircle.setAttribute('fill', '#9ec0c4');

        if (reportMemoCard) reportMemoCard.className = "bg-[#222628] rounded-xl p-3 border border-[#333a3d] shadow-sm text-xs transition-colors text-white";
        { const sc = document.getElementById('reportSurveyCard'); if (sc && reportMemoCard) sc.className = reportMemoCard.className + ' mb-3'; }
        if (reportMemoTitle) reportMemoTitle.className = "text-[11px] font-bold text-[#9ec0c4] flex items-center gap-1";
        if (reportFooterText) reportFooterText.className = "text-[10px] text-center text-white/40 mt-2 leading-relaxed";

        // Settings Modal Dark (완벽한 다크 조화)
        settingsModal.className = `absolute inset-0 bg-[#141718] text-white z-30 p-5 flex flex-col justify-between ${settingsVis} transition-all duration-300 overflow-y-auto`;
        if (settingsTitle) settingsTitle.className = "text-sm font-bold text-white";
        if (settingsCloseBtn) settingsCloseBtn.className = "close-btn text-sm text-white/80";
        if (settingsCard) settingsCard.className = "bg-[#222628] border border-[#333a3d] rounded-2xl p-3.5 mb-4 text-xs text-white/80 space-y-2 transition-colors";
        if (settingsPhilosophyTitle) settingsPhilosophyTitle.className = "font-bold text-[#9ec0c4] text-[13px] flex items-center gap-1.5";
        
        // 이름·닉네임 섹션 다크 조화
        if (settingsPatientCard) settingsPatientCard.className = "bg-[#222628] rounded-2xl p-3.5 mb-4 border border-[#333a3d] shadow-sm text-xs text-white/80 space-y-2 transition-colors";
        if (settingsPatientTitle) settingsPatientTitle.className = "font-bold text-[#9ec0c4] text-[13px] flex items-center gap-1.5";
        if (settingsPatientNameInput) settingsPatientNameInput.className = "w-full text-xs p-2.5 bg-[#191d1e] text-white rounded-xl outline-none border border-[#333a3d] focus:border-[#9ec0c4]/40";

        // 복약 관리 섹션 다크 조화
        if (settingsMedCard) settingsMedCard.className = "bg-[#222628] rounded-2xl p-3.5 mb-4 border border-[#333a3d] shadow-sm text-xs text-white/80 space-y-2 transition-colors";
        if (settingsMedTitle) settingsMedTitle.className = "font-bold text-[#9ec0c4] text-[13px] flex items-center gap-1.5";
        if (settingsMedDesc) settingsMedDesc.className = "leading-relaxed text-[11px] text-white/50";

        if (settingsTouchTitle) settingsTouchTitle.className = "text-[#9ec0c4]";
        if (settingsThemeTitle) settingsThemeTitle.className = "text-xs font-bold text-[#9ec0c4] mb-2 flex items-center justify-between gap-2";
        if (settingsHelplineCard) settingsHelplineCard.className = "bg-[#222628] border border-[#333a3d] rounded-2xl p-3.5 mb-4 text-xs space-y-2 transition-colors";
        if (settingsHelplineHeader) settingsHelplineHeader.className = "font-bold text-[#9ec0c4] text-[12.5px] flex items-center justify-between gap-2";
        if (settingsHelplineBadge) settingsHelplineBadge.className = "text-[10px] text-[#9ec0c4] bg-[#9ec0c4]/15 px-2 py-0.5 rounded-full font-medium shrink-0 whitespace-nowrap";
        if (settingsHelplineItem) settingsHelplineItem.className = "flex items-center justify-between rounded-xl px-1 py-1.5 transition text-white";
        if (settingsHelplineLabel) settingsHelplineLabel.className = "text-white/80 font-semibold flex items-center gap-1.5";
        if (settingsHelplineNumber) settingsHelplineNumber.className = "font-bold text-[#9ec0c4] flex items-center gap-1 shrink-0";
        if (settingsHelplineDesc) settingsHelplineDesc.className = "text-[10px] text-white/40 leading-relaxed text-center pt-0.5";
        if (settingsVersion) settingsVersion.className = "text-center text-[10px] text-white/30";

        // Memo Modal Dark
        memoModal.className = `absolute inset-x-0 bottom-0 bg-[#222628] text-white rounded-t-3xl shadow-2xl p-5 z-40 ${memoVis} border-t border-[#333a3d]`;
        memoInput.className = "w-full text-xs p-2.5 bg-[#191d1e] text-white rounded-xl outline-none border border-[#333a3d] focus:border-[#9ec0c4]/40";
        if (memoTitle) memoTitle.className = "text-xs font-bold text-[#9ec0c4]";
        const memoDragHandleDark = document.getElementById('memoDragHandle');
        if (memoDragHandleDark) memoDragHandleDark.className = "w-9 h-1 bg-white/20 rounded-full mx-auto mb-3";

        // Finish Visit Modal Dark
        if (finishVisitCard) finishVisitCard.className = "bg-[#222628] text-white rounded-3xl p-5 shadow-2xl w-full max-w-[270px] text-center transform scale-95 transition-all duration-200 border border-[#333a3d]";
        if (finishVisitIconWrap) finishVisitIconWrap.className = "w-11 h-11 mx-auto mb-3 rounded-full bg-[#9ec0c4]/15 flex items-center justify-center text-[#9ec0c4] text-lg font-bold";
        if (finishVisitTitle) finishVisitTitle.className = "text-sm font-bold text-[#9ec0c4] mb-2";
        if (finishVisitDesc) finishVisitDesc.className = "text-[11px] text-white/80 leading-relaxed mb-4";
        if (finishVisitCancelBtn) finishVisitCancelBtn.className = "flex-1 py-2.5 rounded-xl border border-[#333a3d] text-xs text-white/60 font-medium hover:bg-white/5 active:scale-95 transition cursor-pointer";
        if (finishVisitConfirmBtn) finishVisitConfirmBtn.className = "flex-1 py-2.5 rounded-xl bg-[#9ec0c4] text-xs text-[#141718] font-bold hover:bg-[#8dafb3] active:scale-95 transition shadow-sm cursor-pointer";

        peaceModal.className = `absolute inset-0 bg-[#141718] text-white z-30 p-5 overflow-hidden cursor-pointer select-none ${peaceVis} transition-opacity duration-300`;
      } 
      // 2. 중간톤 (한지 미색)
      else if (effectiveTheme === 'neutral') {
        screen.className = "w-[330px] h-[610px] bg-[#ecefea] text-[#455a5c] rounded-[36px] border border-[#d6dcde] shadow-2xl p-5 flex flex-col justify-between relative overflow-hidden transition-colors duration-400 cursor-pointer";

        reportModal.className = `absolute inset-0 bg-[#ecefea] text-[#2c3e40] z-30 p-5 flex flex-col justify-between ${reportVis} transition-all duration-300 overflow-y-auto`;
        if (reportTitle) reportTitle.className = "text-sm font-bold text-[#455a5c] flex items-center gap-1.5 min-w-0 flex-1";
        if (resetCycleBtn) resetCycleBtn.className = "border border-[#455a5c]/40 bg-[#455a5c]/10 hover:bg-[#455a5c] hover:text-white text-[#455a5c] text-xs font-bold px-5 py-2.5 rounded-2xl transition inline-flex items-center gap-1.5 shadow-sm";
        { const sb = document.getElementById('reportShareBtn'); if (sb && resetCycleBtn) sb.className = resetCycleBtn.className; }
        if (reportCloseBtn) reportCloseBtn.className = "close-btn text-sm text-gray-600";

        if (reportPeriodCard) {
          reportPeriodCard.className = "py-1 px-1 mb-2.5 text-xs flex items-center gap-1 transition-colors text-[#455a5c] cursor-pointer hover:opacity-80";
          reportPeriodCard.style.backgroundColor = 'transparent';
          reportPeriodCard.style.border = 'none';
        }
        if (periodText) periodText.className = "text-[#455a5c] font-semibold text-xs";

        if (reportStatsCard) reportStatsCard.className = "bg-white/80 rounded-xl p-2.5 shadow-sm border border-[#dce2dc] mb-3 text-center transition-colors";
        if (statEven) statEven.className = "text-sm font-bold text-[#455a5c] mt-0.5";
        if (statMed) statMed.className = "text-sm font-bold text-[#455a5c] mt-0.5";
        if (statBorder) statBorder.className = "flex-1";

        if (reportChartCard) reportChartCard.className = "bg-white/80 rounded-xl p-3 border border-[#dce2dc] shadow-sm mb-3 transition-colors";
        if (chartLabel) chartLabel.className = "text-[#455a5c]";
        if (chartPath) chartPath.setAttribute('stroke', '#455a5c');
        if (chartCircle) chartCircle.setAttribute('fill', '#455a5c');

        if (reportMemoCard) reportMemoCard.className = "bg-white/80 rounded-xl p-3 border border-[#dce2dc] shadow-sm text-xs transition-colors";
        { const sc = document.getElementById('reportSurveyCard'); if (sc && reportMemoCard) sc.className = reportMemoCard.className + ' mb-3'; }
        if (reportMemoTitle) reportMemoTitle.className = "text-[11px] font-bold text-[#455a5c] flex items-center gap-1";
        if (reportFooterText) reportFooterText.className = "text-[10px] text-center text-gray-400 mt-2 leading-relaxed";

        settingsModal.className = `absolute inset-0 bg-[#ecefea] text-[#2c3e40] z-30 p-5 flex flex-col justify-between ${settingsVis} transition-all duration-300 overflow-y-auto`;
        if (settingsTitle) settingsTitle.className = "text-sm font-bold text-[#455a5c]";
        if (settingsCloseBtn) settingsCloseBtn.className = "close-btn text-sm text-gray-600";
        if (settingsCard) settingsCard.className = "bg-white/70 border border-[#dce2dc] rounded-2xl p-3.5 mb-4 text-xs text-gray-700 space-y-2 transition-colors";
        if (settingsPhilosophyTitle) settingsPhilosophyTitle.className = "font-bold text-[#455a5c] text-[13px] flex items-center gap-1.5";

        if (settingsPatientCard) settingsPatientCard.className = "bg-white/70 rounded-2xl p-3.5 mb-4 border border-[#dce2dc] shadow-sm text-xs text-gray-700 space-y-2 transition-colors";
        if (settingsPatientTitle) settingsPatientTitle.className = "font-bold text-[#455a5c] text-[13px] flex items-center gap-1.5";
        if (settingsPatientNameInput) settingsPatientNameInput.className = "w-full text-xs p-2.5 bg-white text-gray-800 rounded-xl outline-none border border-[#dce2dc] focus:border-[#455a5c]/40";

        if (settingsMedCard) settingsMedCard.className = "bg-white/70 rounded-2xl p-3.5 mb-4 border border-[#dce2dc] shadow-sm text-xs text-gray-700 space-y-2 transition-colors";
        if (settingsMedTitle) settingsMedTitle.className = "font-bold text-[#455a5c] text-[13px] flex items-center gap-1.5";
        if (settingsMedDesc) settingsMedDesc.className = "leading-relaxed text-[11px] text-gray-500";

        if (settingsTouchTitle) settingsTouchTitle.className = "text-[#455a5c]";
        if (settingsThemeTitle) settingsThemeTitle.className = "text-xs font-bold text-[#455a5c] mb-2 flex items-center justify-between gap-2";
        if (settingsHelplineCard) settingsHelplineCard.className = "bg-white/70 border border-[#dce2dc] rounded-2xl p-3.5 mb-4 text-xs space-y-2 transition-colors";
        if (settingsHelplineHeader) settingsHelplineHeader.className = "font-bold text-[#455a5c] text-[12.5px] flex items-center justify-between gap-2";
        if (settingsHelplineBadge) settingsHelplineBadge.className = "text-[10px] text-[#455a5c] bg-[#455a5c]/15 px-2 py-0.5 rounded-full font-medium shrink-0 whitespace-nowrap";
        if (settingsHelplineItem) settingsHelplineItem.className = "flex items-center justify-between rounded-xl px-1 py-1.5 transition text-gray-700";
        if (settingsHelplineLabel) settingsHelplineLabel.className = "text-gray-700 font-semibold flex items-center gap-1.5";
        if (settingsHelplineNumber) settingsHelplineNumber.className = "font-bold text-[#455a5c] flex items-center gap-1 shrink-0";
        if (settingsHelplineDesc) settingsHelplineDesc.className = "text-[10px] text-gray-400 leading-relaxed text-center pt-0.5";
        if (settingsVersion) settingsVersion.className = "text-center text-[10px] text-gray-400";

        memoModal.className = `absolute inset-x-0 bottom-0 bg-[#f4f7f2] text-[#2c3e40] rounded-t-3xl shadow-2xl p-5 z-40 ${memoVis} border-t border-[#dce2dc]`;
        memoInput.className = "w-full text-xs p-2.5 bg-white text-gray-800 rounded-xl outline-none border border-transparent focus:border-[#4e6365]/40";
        if (memoTitle) memoTitle.className = "text-xs font-bold text-[#455a5c]";
        const memoDragHandleNeutral = document.getElementById('memoDragHandle');
        if (memoDragHandleNeutral) memoDragHandleNeutral.className = "w-9 h-1 bg-black/15 rounded-full mx-auto mb-3";

        if (finishVisitCard) finishVisitCard.className = "bg-[#f4f7f2] text-[#2c3e40] rounded-3xl p-5 shadow-2xl w-full max-w-[270px] text-center transform scale-95 transition-all duration-200 border border-[#dce2dc]";
        if (finishVisitIconWrap) finishVisitIconWrap.className = "w-11 h-11 mx-auto mb-3 rounded-full bg-[#455a5c]/10 flex items-center justify-center text-[#455a5c] text-lg font-bold";
        if (finishVisitTitle) finishVisitTitle.className = "text-sm font-bold text-[#455a5c] mb-2";
        if (finishVisitDesc) finishVisitDesc.className = "text-[11px] text-gray-600 leading-relaxed mb-4";
        if (finishVisitCancelBtn) finishVisitCancelBtn.className = "flex-1 py-2.5 rounded-xl border border-[#dce2dc] text-xs text-gray-500 font-medium hover:bg-black/5 active:scale-95 transition cursor-pointer";
        if (finishVisitConfirmBtn) finishVisitConfirmBtn.className = "flex-1 py-2.5 rounded-xl bg-[#455a5c] text-xs text-white font-bold hover:bg-[#344648] active:scale-95 transition shadow-sm cursor-pointer";

        peaceModal.className = `absolute inset-0 bg-[#1b2321] text-white z-30 p-5 overflow-hidden cursor-pointer select-none ${peaceVis} transition-opacity duration-300`;
      } 
      // 3. 순백 (기본)
      else {
        screen.className = "w-[330px] h-[610px] bg-[#fbfcfc] text-[#597075] rounded-[36px] border border-[#e5e9ea] shadow-2xl p-5 flex flex-col justify-between relative overflow-hidden transition-colors duration-400 cursor-pointer";

        reportModal.className = `absolute inset-0 bg-[#fbfcfc] text-[#2c3e40] z-30 p-5 flex flex-col justify-between ${reportVis} transition-all duration-300 overflow-y-auto`;
        if (reportTitle) reportTitle.className = "text-sm font-bold text-[#597075] flex items-center gap-1.5 min-w-0 flex-1";
        if (resetCycleBtn) resetCycleBtn.className = "border border-[#597075]/40 bg-[#597075]/10 hover:bg-[#597075] hover:text-white text-[#597075] text-xs font-bold px-5 py-2.5 rounded-2xl transition inline-flex items-center gap-1.5 shadow-sm";
        { const sb = document.getElementById('reportShareBtn'); if (sb && resetCycleBtn) sb.className = resetCycleBtn.className; }
        if (reportCloseBtn) reportCloseBtn.className = "close-btn text-sm text-gray-600";

        if (reportPeriodCard) {
          reportPeriodCard.className = "py-1 px-1 mb-2.5 text-xs flex items-center gap-1 transition-colors text-[#597075] cursor-pointer hover:opacity-80";
          reportPeriodCard.style.backgroundColor = 'transparent';
          reportPeriodCard.style.border = 'none';
        }
        if (periodText) periodText.className = "text-[#597075] font-semibold text-xs";

        if (reportStatsCard) reportStatsCard.className = "bg-white rounded-xl p-2.5 shadow-sm border border-gray-100 mb-3 text-center transition-colors";
        if (statEven) statEven.className = "text-sm font-bold text-[#597075] mt-0.5";
        if (statMed) statMed.className = "text-sm font-bold text-[#597075] mt-0.5";
        if (statBorder) statBorder.className = "flex-1";

        if (reportChartCard) reportChartCard.className = "bg-white rounded-xl p-3 border border-gray-100 shadow-sm mb-3 transition-colors";
        if (chartLabel) chartLabel.className = "text-[#597075]";
        if (chartPath) chartPath.setAttribute('stroke', '#597075');
        if (chartCircle) chartCircle.setAttribute('fill', '#597075');

        if (reportMemoCard) reportMemoCard.className = "bg-white rounded-xl p-3 border border-gray-100 shadow-sm text-xs transition-colors";
        { const sc = document.getElementById('reportSurveyCard'); if (sc && reportMemoCard) sc.className = reportMemoCard.className + ' mb-3'; }
        if (reportMemoTitle) reportMemoTitle.className = "text-[11px] font-bold text-[#597075] flex items-center gap-1";
        if (reportFooterText) reportFooterText.className = "text-[10px] text-center text-gray-400 mt-2 leading-relaxed";

        settingsModal.className = `absolute inset-0 bg-[#fbfcfc] text-[#2c3e40] z-30 p-5 flex flex-col justify-between ${settingsVis} transition-all duration-300 overflow-y-auto`;
        if (settingsTitle) settingsTitle.className = "text-sm font-bold text-[#597075]";
        if (settingsCloseBtn) settingsCloseBtn.className = "close-btn text-sm text-gray-600";
        if (settingsCard) settingsCard.className = "bg-[#597075]/10 rounded-2xl p-3.5 mb-4 text-xs text-gray-700 space-y-2 transition-colors";
        if (settingsPhilosophyTitle) settingsPhilosophyTitle.className = "font-bold text-[#597075] text-[13px] flex items-center gap-1.5";

        if (settingsPatientCard) settingsPatientCard.className = "bg-white rounded-2xl p-3.5 mb-4 border border-gray-100 shadow-sm text-xs text-gray-700 space-y-2 transition-colors";
        if (settingsPatientTitle) settingsPatientTitle.className = "font-bold text-[#597075] text-[13px] flex items-center gap-1.5";
        if (settingsPatientNameInput) settingsPatientNameInput.className = "w-full text-xs p-2.5 bg-[#f4f7f8] rounded-xl outline-none border border-transparent focus:border-[#597075]/40 text-gray-700";

        if (settingsMedCard) settingsMedCard.className = "bg-white rounded-2xl p-3.5 mb-4 border border-gray-100 shadow-sm text-xs text-gray-700 space-y-2 transition-colors";
        if (settingsMedTitle) settingsMedTitle.className = "font-bold text-[#597075] text-[13px] flex items-center gap-1.5";
        if (settingsMedDesc) settingsMedDesc.className = "leading-relaxed text-[11px] text-gray-500";

        if (settingsTouchTitle) settingsTouchTitle.className = "text-[#597075]";
        if (settingsThemeTitle) settingsThemeTitle.className = "text-xs font-bold text-[#597075] mb-2 flex items-center justify-between gap-2";
        if (settingsHelplineCard) settingsHelplineCard.className = "bg-white rounded-2xl p-3.5 mb-4 border border-gray-100 shadow-sm text-xs space-y-2 transition-colors";
        if (settingsHelplineHeader) settingsHelplineHeader.className = "font-bold text-[#597075] text-[12.5px] flex items-center justify-between gap-2";
        if (settingsHelplineBadge) settingsHelplineBadge.className = "text-[10px] text-[#597075] bg-[#597075]/15 px-2 py-0.5 rounded-full font-medium shrink-0 whitespace-nowrap";
        if (settingsHelplineItem) settingsHelplineItem.className = "flex items-center justify-between bg-white rounded-xl px-1 py-1.5 transition text-gray-700";
        if (settingsHelplineLabel) settingsHelplineLabel.className = "text-gray-700 font-semibold flex items-center gap-1.5";
        if (settingsHelplineNumber) settingsHelplineNumber.className = "font-bold text-[#597075] flex items-center gap-1 shrink-0";
        if (settingsHelplineDesc) settingsHelplineDesc.className = "text-[10px] text-gray-400 leading-relaxed text-center pt-0.5";
        if (settingsVersion) settingsVersion.className = "text-center text-[10px] text-gray-400";

        memoModal.className = `absolute inset-x-0 bottom-0 bg-white text-[#2c3e40] rounded-t-3xl shadow-2xl p-5 z-40 ${memoVis}`;
        memoInput.className = "w-full text-xs p-2.5 bg-[#f4f7f8] text-gray-700 rounded-xl outline-none border border-transparent focus:border-[#597075]/40";
        if (memoTitle) memoTitle.className = "text-xs font-bold text-[#597075]";
        const memoDragHandleWhite = document.getElementById('memoDragHandle');
        if (memoDragHandleWhite) memoDragHandleWhite.className = "w-9 h-1 bg-gray-300 rounded-full mx-auto mb-3 opacity-60";

        if (finishVisitCard) finishVisitCard.className = "bg-white rounded-3xl p-5 shadow-2xl w-full max-w-[270px] text-center transform scale-95 transition-all duration-200 border border-gray-100";
        if (finishVisitIconWrap) finishVisitIconWrap.className = "w-11 h-11 mx-auto mb-3 rounded-full bg-[#597075]/10 flex items-center justify-center text-[#597075] text-lg font-bold";
        if (finishVisitTitle) finishVisitTitle.className = "text-sm font-bold text-[#597075] mb-2";
        if (finishVisitDesc) finishVisitDesc.className = "text-[11px] text-gray-600 leading-relaxed mb-4";
        if (finishVisitCancelBtn) finishVisitCancelBtn.className = "flex-1 py-2.5 rounded-xl border border-gray-200 text-xs text-gray-500 font-medium hover:bg-gray-50 active:scale-95 transition cursor-pointer";
        if (finishVisitConfirmBtn) finishVisitConfirmBtn.className = "flex-1 py-2.5 rounded-xl bg-[#597075] text-xs text-white font-bold hover:bg-[#485c60] active:scale-95 transition shadow-sm cursor-pointer";

        peaceModal.className = `absolute inset-0 bg-[#141718] text-white z-30 p-5 overflow-hidden cursor-pointer select-none ${peaceVis} transition-opacity duration-300`;
      }

      if (settingsFillSampleBtn && settingsClearDataBtn) {
        if (effectiveTheme === 'dark') {
          settingsFillSampleBtn.className = "py-2 px-2.5 rounded-xl bg-[#9ec0c4]/15 border border-[#9ec0c4]/30 hover:bg-[#9ec0c4]/25 text-[#9ec0c4] text-[11px] font-semibold transition flex items-center justify-center gap-1 cursor-pointer active:scale-95";
          settingsClearDataBtn.className = "py-2 px-2.5 rounded-xl border border-[#333a3d] bg-[#222628] hover:bg-white/5 text-white/70 text-[11px] font-semibold transition flex items-center justify-center gap-1 cursor-pointer active:scale-95";
        } else if (effectiveTheme === 'neutral') {
          settingsFillSampleBtn.className = "py-2 px-2.5 rounded-xl bg-[#455a5c]/10 border border-[#455a5c]/20 hover:bg-[#455a5c]/20 text-[#455a5c] text-[11px] font-semibold transition flex items-center justify-center gap-1 cursor-pointer active:scale-95";
          settingsClearDataBtn.className = "py-2 px-2.5 rounded-xl border border-[#dce2dc] bg-white/70 hover:bg-white text-gray-600 text-[11px] font-semibold transition flex items-center justify-center gap-1 cursor-pointer active:scale-95";
        } else {
          settingsFillSampleBtn.className = "py-2 px-2.5 rounded-xl bg-[#597075]/10 hover:bg-[#597075]/20 text-[#597075] text-[11px] font-semibold transition flex items-center justify-center gap-1 cursor-pointer active:scale-95";
          settingsClearDataBtn.className = "py-2 px-2.5 rounded-xl border border-gray-200 bg-white/60 hover:bg-gray-100 text-gray-600 text-[11px] font-semibold transition flex items-center justify-center gap-1 cursor-pointer active:scale-95";
        }
      }

      try { updateChartColorUI(); } catch (_) {}
      // 테마 변경 시 메모 카드 및 터치 효과, 글자 크기 버튼, 시스템 상태바 실시간 동기화
      syncSystemThemeColor(isPeaceOpen);
      renderDoctorNotes();
      setTouchStyle(currentTouchStyle);
      setFontStep(currentFontStep);
      updateMedicationSettingUI();
      updateAlarmSettingUI();
      updateHapticSettingUI();
      applyActivityTheme();
      updateMoodGlyphUI();
      renderReportData();
    }
