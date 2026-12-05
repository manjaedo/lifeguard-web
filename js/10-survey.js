// 라이프가드 10-survey.js — 1.3.0 (사용자 12.5 "이젠 코드 파일 나누어도 될 것 같음")에 index.html의 큰 스크립트에서 그대로 떼어 냄.
// 모든 js 파일은 한 이름 공간(전역)을 함께 쓴다. index.html에 적힌 순서대로 불러야 한다. 지도: docs/CODE_MAP.md

    // ── 설문 (1.2.9, 사용자: "설문하는 폼을 만들어 보자") ──
    // 우울 PHQ-9 · 불안 GAD-7 · 몸 증상 PHQ-15. 문항·답·점수 기준은 docs/questionnaires의 표준 설문지 그대로 (글을 바꾸지 않는다).
    // 저장: lifeguard_surveys = [{ id, time, answers[], score, extra }] — DB에 담기고, 진료 완료하면 그 주기 보관함으로 넘어가며 폰에서는 비운다.
    // 1.2.9 (사용자): 답 문구는 국립정신건강센터 자가진단과 똑같이 (PHQ-9·GAD-7은 셋째 칸만 다르다)
    const SURVEY_FREQ = ['전혀 방해받지 않았다', '며칠 동안 방해받았다', '7일 이상 방해받았다', '거의 매일 방해받았다'];
    const SURVEY_FREQ_GAD = ['전혀 방해받지 않았다', '며칠 동안 방해받았다', '2주 중 절반 이상 방해받았다', '거의 매일 방해받았다'];
    const SURVEY_EXTRA = { q: '위에서 고른 문제들이 있다면, 이로 인해 직장 일, 집안일, 또는 다른 사람들과 어울리는 것이 얼마나 어려웠습니까?',
      options: ['전혀 어렵지 않았다', '약간 어려웠다', '많이 어려웠다', '매우 많이 어려웠다'] };
    const SURVEYS = {
      phq9: { name: '우울', period: '지난 2주', max: 27, extra: true,
        ask: '지난 2주일 동안 당신은 다음의 문제들로 인해서 얼마나 자주 방해를 받았습니까?',
        options: SURVEY_FREQ,
        items: ['일 또는 여가 활동을 하는 데 흥미나 즐거움을 느끼지 못함', '기분이 가라앉거나, 우울하거나, 희망이 없음',
          '잠이 들거나 계속 잠을 자는 것이 어려움, 또는 잠을 너무 많이 잠', '피곤하다고 느끼거나 기운이 거의 없음', '입맛이 없거나 과식을 함',
          '자신을 부정적으로 봄 — 혹은 자신이 실패자라고 느끼거나 자신 또는 가족을 실망시킴', '신문을 읽거나 텔레비전을 보는 것과 같은 일에 집중하는 것이 어려움',
          '다른 사람들이 주목할 정도로 너무 느리게 움직이거나 말을 함, 또는 반대로 평상시보다 많이 움직여서 너무 안절부절못하거나 들떠 있음',
          '자신이 죽는 것이 더 낫다고 생각하거나 어떤 식으로든 자신을 해칠 것이라고 생각함'],
        levels: [[4, '거의 없음'], [9, '가벼운 정도'], [14, '중간 정도'], [19, '약간 심한 정도'], [27, '심한 정도']],
        safetyItem: 8 },
      gad7: { name: '불안', period: '지난 2주', max: 21, extra: true,
        ask: '지난 2주일 동안 당신은 다음의 문제들로 인해서 얼마나 자주 방해를 받았습니까?',
        options: SURVEY_FREQ_GAD,
        items: ['초조하거나 불안하거나 조마조마하게 느낀다', '걱정하는 것을 멈추거나 조절할 수가 없다', '여러 가지 것들에 대해 걱정을 너무 많이 한다',
          '편하게 있기가 어렵다', '너무 안절부절못해서 가만히 있기가 힘들다', '쉽게 짜증이 나거나 쉽게 성을 내게 된다', '마치 끔찍한 일이 생길 것처럼 두렵게 느껴진다'],
        levels: [[4, '거의 없음'], [9, '가벼운 정도'], [14, '중간 정도'], [21, '심한 정도']] },
      phq15: { name: '몸 증상', period: '지난 4주', max: 30, extra: false,
        ask: '지난 4주 동안, 다음 나열되는 증상들에 얼마나 자주 시달렸습니까?',
        options: ['전혀 시달리지 않음', '약간 시달림', '대단히 시달림'],
        items: ['복통 (위통)', '등·허리 통증', '팔, 다리 또는 관절(무릎, 고관절 등) 통증', '월경통 또는 월경 관련 문제 (여성 해당 시)',
          '성관계 중 통증이나 그 밖의 문제', '두통', '가슴 통증 (흉통)', '어지럼증', '정신을 잃고 쓰러짐 (실신)', '심장이 세게 두근거리거나 빨리 뜀',
          '숨이 참 (호흡곤란)', '변비, 묽은 변 또는 설사', '메스꺼움, 배에 가스가 참 또는 소화불량', '잠들기 어렵거나 자주 깨거나 너무 많이 잠', '피곤하거나 기운이 없음'],
        naItem: 3, // 4번(월경)은 '해당 없음'을 고를 수 있다 → 28점 만점
        levels: [[4, '최소'], [9, '가벼운 정도'], [14, '중간 정도'], [30, '심한 정도']] },
    };
    const SURVEY_ORDER = ['phq9', 'gad7', 'phq15'];
    // 1.2.12: 점수는 숫자로, 답은 배열로만 받는다 (망가지거나 이상한 값이 화면에 그대로 들어가지 않게)
    function surveyClean(r) {
      if (!r || !SURVEYS[r.id] || typeof r.time !== 'string') return null;
      const n = Number(r.score);
      return Object.assign({}, r, { score: Number.isFinite(n) ? Math.round(n) : 0, answers: Array.isArray(r.answers) ? r.answers.map(a => Number(a) || 0) : [] });
    }
    function surveyList() {
      const v = safeJsonParse('lifeguard_surveys', []);
      return (Array.isArray(v) ? v : []).map(surveyClean).filter(Boolean);
    }
    // 지난 점수: 이 주기 것(폰) + 보관함에 넘어간 지난 주기 것(DB, cloudCountArchive가 읽어 둠)
    function surveyHistory(id) {
      const seen = new Set();
      let past = [];
      try { past = cloud.archSurveys || []; } catch (_) {} // 앱이 막 켜지는 중에는 cloud가 아직 없을 수 있음
      return surveyList().concat((Array.isArray(past) ? past : []).map(surveyClean))
        .filter(r => r && r.id === id && typeof r.time === 'string' && !seen.has(r.time) && seen.add(r.time))
        .sort((a, b) => a.time < b.time ? 1 : -1);
    }
    function surveyLevel(id, score) { const lv = SURVEYS[id].levels; const i = lv.findIndex(([hi]) => score <= hi); return i < 0 ? lv.length - 1 : i; }
    function surveyMax(def, rec) { return def.naItem != null && rec && rec.answers && rec.answers[def.naItem] === null ? def.max - 2 : def.max; }
    const surveyDate = (iso) => { const d = new Date(iso); return `${d.getMonth() + 1}.${d.getDate()}`; };

    // 함께 보기의 '설문' 칸 (1.2.9: 접어 둠. 제목 줄을 누르면 펼침)
    var surveyRowsOpen = false; // 함께 보기를 열 때마다 접힌 채로 시작
    function toggleSurveyRows(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      surveyRowsOpen = !surveyRowsOpen;
      renderSurveyCard();
    }
    function renderSurveyCard() {
      const box = document.getElementById('surveyRows');
      if (!box) return;
      const card = document.getElementById('reportSurveyCard');
      if (card) card.style.display = surveyEnabled() ? '' : 'none';
      const dark = getEffectiveTheme(currentTheme) === 'dark';
      const main = (document.getElementById('chartPath') || {}).getAttribute?.('stroke') || (dark ? '#9ec0c4' : '#597075');
      const muted = dark ? 'rgba(230,238,238,0.5)' : '#9aa7aa';
      const line = dark ? 'rgba(255,255,255,0.1)' : '#eef2f2';
      box.innerHTML = SURVEY_ORDER.map((id, n) => {
        const def = SURVEYS[id], last = surveyHistory(id)[0];
        const right = last
          ? `<div style="text-align:right;color:${main};font-weight:700;font-size:12px">${last.score}점 ›<div style="font-weight:400;font-size:10px;color:${muted};margin-top:1px">${surveyDate(last.time)}</div></div>`
          : `<div style="color:${main};opacity:.6;font-weight:600;font-size:12px">하기 ›</div>`;
        return `<button type="button" onclick="openSurvey('${id}', event)" style="display:flex;width:100%;align-items:center;justify-content:space-between;text-align:left;padding:9px 2px;${n ? `border-top:1px solid ${line};` : ''}">` +
          `<div><div style="color:${main};font-weight:700;font-size:13px">${def.name}</div><div style="font-size:10.5px;color:${muted};margin-top:1px">${def.items.length}문항 · ${def.period}</div></div>${right}</button>`;
      }).join('');
      const t = document.getElementById('reportSurveyTitle'); if (t) { t.style.color = main; t.setAttribute('aria-expanded', surveyRowsOpen ? 'true' : 'false'); }
      box.style.display = surveyRowsOpen ? '' : 'none';
      const hint = document.getElementById('surveyFoldHint'); if (hint) hint.textContent = surveyRowsOpen ? '접기 ▴' : '우울 · 불안 · 몸 증상 ▾';
    }

    let surveyRun = null; // { id, i, answers[], extra, stage: 'q' | 'extra' | 'result', rec, fresh }
    function applySurveyTheme() {
      const m = document.getElementById('surveyModal');
      if (!m) return;
      const dark = getEffectiveTheme(currentTheme) === 'dark';
      const main = (document.getElementById('chartPath') || {}).getAttribute?.('stroke') || (dark ? '#9ec0c4' : '#597075');
      const vars = dark
        ? { bg: '#101415', card: '#1a2022', ink: '#e6eeee', muted: 'rgba(230,238,238,0.55)', line: 'rgba(255,255,255,0.12)', soft: 'rgba(158,192,196,0.14)' }
        : { bg: '#f1f4f4', card: '#fbfcfc', ink: '#2c3e40', muted: '#7f9294', line: '#dbe3e3', soft: 'rgba(89,112,117,0.09)' };
      vars.main = main;
      Object.keys(vars).forEach(k => m.style.setProperty('--sv-' + k, vars[k]));
      m.style.setProperty('--sv-fs', String(currentFontStep === 5 ? 1.2 : currentFontStep === 3 ? 1.1 : 1));
    }
    // 줄을 누르면: 한 적이 있으면 지난 결과(다시 하기 단추), 처음이면 바로 1번 문항
    function openSurvey(id, e) {
      if (e && e.stopPropagation) e.stopPropagation();
      if (!SURVEYS[id]) return;
      triggerHaptic();
      const last = surveyHistory(id)[0];
      if (!last && cloudWriteBlocked()) return;
      surveyRun = last ? { id, stage: 'result', rec: last, fresh: false } : surveyStartRun(id);
      applySurveyTheme();
      const m = document.getElementById('surveyModal');
      m.classList.remove('hidden'); m.style.display = 'block';
      renderSurvey();
    }
    function surveyStartRun(id) { return { id, i: 0, answers: new Array(SURVEYS[id].items.length).fill(undefined), extra: null, stage: 'q' }; }
    function closeSurvey(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      const m = document.getElementById('surveyModal');
      if (m) { m.classList.add('hidden'); m.style.display = 'none'; }
      surveyRun = null; // 다 하지 않고 닫으면 남기지 않는다
      renderSurveyCard();
    }
    function surveyRestart(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      if (!surveyRun || cloudWriteBlocked()) return;
      surveyRun = surveyStartRun(surveyRun.id);
      renderSurvey();
    }
    function surveyBack(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      const r = surveyRun; if (!r) return;
      if (r.stage === 'extra') { r.stage = 'q'; r.i = SURVEYS[r.id].items.length - 1; }
      else if (r.i > 0) r.i--;
      renderSurvey();
    }
    function surveyPick(v, e) {
      if (e && e.stopPropagation) e.stopPropagation();
      const r = surveyRun; if (!r || r.busy) return;
      const def = SURVEYS[r.id];
      triggerHaptic();
      if (r.stage === 'extra') r.extra = v; else r.answers[r.i] = v;
      r.busy = true;
      renderSurvey(); // 고른 단추가 잠깐 보이고 넘어간다
      setTimeout(() => {
        if (surveyRun !== r) return;
        r.busy = false;
        if (r.stage === 'q' && r.i < def.items.length - 1) r.i++;
        else if (r.stage === 'q' && def.extra && r.answers.some(a => a > 0)) r.stage = 'extra';
        else surveyFinish(r);
        renderSurvey();
      }, 220);
    }
    function surveyFinish(r) {
      if (cloudWriteBlocked()) return; // 1.2.12: 끊겼으면 마지막 물음에 그대로 머문다 (이어지면 다시 고르면 남음)
      const def = SURVEYS[r.id];
      const answers = r.answers.map(a => a === undefined ? 0 : a);
      const score = answers.reduce((s, a) => s + (a || 0), 0);
      const rec = { id: r.id, time: new Date().toISOString(), answers, score, extra: def.extra && answers.some(a => a > 0) ? r.extra : null };
      const all = surveyList(); all.push(rec);
      try { localStorage.setItem('lifeguard_surveys', JSON.stringify(all)); } catch (_) {}
      r.stage = 'result'; r.rec = rec; r.fresh = true;
      showToast(`${def.name} 설문을 남겼어요`);
    }
    function renderSurvey() {
      const body = document.getElementById('surveyBody');
      const r = surveyRun;
      if (!body || !r) return;
      const def = SURVEYS[r.id];
      const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      const close = `<button type="button" class="sv-close" onclick="closeSurvey(event)">닫기 ✕</button>`;
      if (r.stage === 'q' || r.stage === 'extra') {
        const n = def.items.length, extra = r.stage === 'extra';
        const opts = extra ? SURVEY_EXTRA.options : def.options;
        const cur = extra ? r.extra : r.answers[r.i];
        let btns = opts.map((o, v) => `<button type="button" class="sv-opt${cur === v ? ' on' : ''}" onclick="surveyPick(${v}, event)">${esc(o)}</button>`).join('');
        if (!extra && def.naItem === r.i) btns += `<button type="button" class="sv-opt${cur === null ? ' on' : ''}" onclick="surveyPick(null, event)" style="opacity:.75">해당 없음</button>`;
        const pos = extra ? n : r.i;
        body.innerHTML =
          `<div class="sv-top"><span>${def.name} 설문 · ${extra ? '마지막' : `${r.i + 1} / ${n}`}</span>${close}</div>` +
          `<div class="sv-bar"><i style="width:${Math.round((pos + 1) / (n + (def.extra ? 1 : 0)) * 100)}%"></i></div>` +
          `<div class="sv-ask">${esc(extra ? '' : def.ask)}</div>` +
          `<div class="sv-q">${esc(extra ? SURVEY_EXTRA.q : def.items[r.i])}</div>` + btns +
          ((extra || r.i > 0) ? `<button type="button" class="sv-back" onclick="surveyBack(event)">‹ 앞 문항</button>` : '');
        return;
      }
      // 결과
      const rec = r.rec, max = surveyMax(def, rec), lv = surveyLevel(r.id, rec.score);
      const past = surveyHistory(r.id).filter(x => x.time !== rec.time).slice(0, 3);
      const scale = def.levels.map((_, i) => `<i class="${i <= lv ? 'on' : ''}"></i>`).join('');
      const safety = def.safetyItem != null && (rec.answers[def.safetyItem] || 0) >= 1;
      body.innerHTML =
        `<div class="sv-top"><span>${def.name} 설문 · ${surveyDate(rec.time)}</span>${close}</div>` +
        `<div class="sv-score"><b>${rec.score}</b><span> / ${max}점</span></div>` +
        `<div class="sv-lvl">${def.levels[lv][1]}</div>` +
        `<div class="sv-scale">${scale}</div><div class="sv-ends"><span>0</span><span>${max}</span></div>` +
        (safety ? `<a class="sv-call" href="tel:1577-0199" onclick="event.stopPropagation()"><b>📞 24시간 마음건강 상담전화 1577-0199</b>힘든 생각이 들 때는 혼자 견디지 않아도 돼요. 지금 바로 이야기할 수 있어요. 다음 진료 때 선생님께도 꼭 말씀해 주세요.</a>` : '') +
        past.map(x => `<div class="sv-hist"><span>${surveyDate(x.time)}</span><b>${x.score}점</b></div>`).join('') +
        `<div class="sv-note">진단이 아니라 기록이에요.<br>함께 보기에 남아 선생님과 같이 봐요.</div>` +
        `<div class="sv-btns">${r.fresh ? '' : `<button type="button" class="sub" onclick="surveyRestart(event)">다시 하기</button>`}<button type="button" class="main" onclick="closeSurvey(event)">확인</button></div>`;
    }
