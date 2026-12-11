// 라이프가드 08-glyph.js — 1.3.0 (사용자 12.5 "이젠 코드 파일 나누어도 될 것 같음")에 index.html의 큰 스크립트에서 그대로 떼어 냄.
// 모든 js 파일은 한 이름 공간(전역)을 함께 쓴다. index.html에 적힌 순서대로 불러야 한다. 지도: docs/CODE_MAP.md

    // ── 인트로: 다섯 도형이 잠깐 보였다가 가운데 ○로 모여 사라진다 ──
    // 글자·앱 이름 없이, 워터마크처럼 옅게. 화면을 누르면 바로 넘어간다.
    let introEl = null;
    function hideIntro() {
      const el = introEl;
      if (!el) return;
      introEl = null;
      el.style.transition = 'opacity 260ms ease';
      el.style.opacity = '0';
      el.style.pointerEvents = 'none';
      setTimeout(() => el.remove(), 280);
    }

    // ── 첫 화면 기분 모양 (1.2.5 시험, 첫 화면에만) ──
    // 다섯 칸 각각: '' = 원래 도형(SVG), 그 밖 = 그 글자·이모지 하나. 기록은 늘 원래 도형 기호(▲ 등)와 점수로 저장한다.
    const MOOD_CANON = ['▲', '△', '○', '▽', '▼'];
    const GLYPH_PRESETS = [
      { id: 'shape', label: '도형', glyphs: ['', '', '', '', ''] },
      { id: 'face', label: '표정', glyphs: ['@face0', '@face1', '@face2', '@face3', '@face4'] },
      { id: 'weather', label: '날씨', glyphs: ['☀️', '🌤️', '☁️', '🌧️', '⛈️'] },
      { id: 'number', label: '숫자', glyphs: ['+2', '+1', '0', '−1', '−2'] }
    ];
    let moodGlyphs = (function() {
      try {
        const v = JSON.parse(localStorage.getItem('lifeguard_mood_glyphs') || 'null');
        if (Array.isArray(v) && v.length === 5) return v.map(x => typeof x === 'string' ? x : '');
      } catch (_) {}
      return ['', '', '', '', ''];
    })();
    // 표정 묶음: 한 가지 색. 아주 좋음·아주 나쁨은 입을 채우고, 약한 쪽은 선으로만 (도형 ▲ △와 같은 생각)
    const FACE_MOUTHS = [
      '<path d="M5.4 12.8 Q12 23.6 18.6 12.8 Q12 14.6 5.4 12.8Z" fill="currentColor"/>',
      '<path d="M7.2 14.6 Q12 19 16.8 14.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
      '<path d="M7.6 16 L16.4 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
      '<path d="M7.2 18 Q12 13.6 16.8 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
      '<path d="M5.4 20.6 Q12 10 18.6 20.6 Q12 18.8 5.4 20.6Z" fill="currentColor"/>'
    ];
    function faceSvg(i, sizeCss) {
      return `<svg viewBox="0 0 24 24" style="${sizeCss}" aria-hidden="true"><circle cx="8.6" cy="8.6" r="1.7" fill="currentColor"/><circle cx="15.4" cy="8.6" r="1.7" fill="currentColor"/>${FACE_MOUTHS[i] || ''}</svg>`;
    }
    function isImageGlyph(g) { return /^img:data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(g || ''); }
    function isSpecialGlyph(g) { return /^@face[0-4]$/.test(g || '') || isImageGlyph(g); }
    function glyphHtml(g, sizeCss) {
      if (isImageGlyph(g)) return `<img src="${g.slice(4)}" alt="" style="${sizeCss}object-fit:contain;" draggable="false">`;
      if (isSpecialGlyph(g)) return faceSvg(parseInt(g.slice(5), 10), sizeCss);
      return escapeHtml(g);
    }
    // 칸에 넣은 것에서 앞의 한 글자(이모지 하나)만. +2, −1처럼 부호로 시작하면 두 글자까지.
    function firstGlyph(text) {
      const t = String(text || '').trim();
      if (!t) return '';
      try {
        if (window.Intl && Intl.Segmenter) {
          const segs = [...new Intl.Segmenter('ko', { granularity: 'grapheme' }).segment(t)].map(x => x.segment);
          return segs.slice(0, /^[+\-−]/.test(t) ? 2 : 1).join('');
        }
      } catch (_) {}
      return Array.from(t).slice(0, /^[+\-−]/.test(t) ? 2 : 1).join('');
    }
    // 내 묶음들: 칸을 직접 바꾼(글자·이모지·그림) 다섯 칸 묶음. 여러 개 만들 수 있고, 다른 묶음을 골라도 지워지지 않는다.
    // { id: 'c1', name: '내 묶음 1', glyphs: [...] }. 지금 고른 것은 moodGlyphActive (기본 묶음 id 또는 내 묶음 id)
    let moodGlyphSets = (function() {
      try {
        const v = JSON.parse(localStorage.getItem('lifeguard_mood_glyph_sets') || 'null');
        if (Array.isArray(v)) return v.filter(x => x && typeof x.id === 'string' && Array.isArray(x.glyphs) && x.glyphs.length === 5)
          .map(x => ({ id: x.id, name: String(x.name || '내 묶음'), glyphs: x.glyphs.map(g => typeof g === 'string' ? g : '') }));
      } catch (_) {}
      // 예전(내 묶음 하나) 것이나, 직접 바꿔 둔 지금 모양을 첫 내 묶음으로 옮긴다
      let old = null;
      try { old = JSON.parse(localStorage.getItem('lifeguard_mood_glyphs_custom') || 'null'); } catch (_) {}
      if (!Array.isArray(old) || old.length !== 5) {
        old = GLYPH_PRESETS.some(p => p.glyphs.every((g, i) => g === moodGlyphs[i])) ? null : moodGlyphs.slice();
      }
      return old ? [{ id: 'c1', name: '내 묶음 1', glyphs: old }] : [];
    })();
    let moodGlyphActive = (function() {
      try {
        const v = localStorage.getItem('lifeguard_mood_glyph_active');
        if (v) return v;
      } catch (_) {}
      const pre = GLYPH_PRESETS.find(p => p.glyphs.every((g, i) => g === moodGlyphs[i]));
      if (pre) return pre.id;
      const mine = moodGlyphSets.find(x => x.glyphs.every((g, i) => g === moodGlyphs[i]));
      return mine ? mine.id : 'shape';
    })();
    function saveMoodGlyphs() {
      try {
        localStorage.setItem('lifeguard_mood_glyphs', JSON.stringify(moodGlyphs));
        localStorage.setItem('lifeguard_mood_glyph_sets', JSON.stringify(moodGlyphSets));
        localStorage.setItem('lifeguard_mood_glyph_active', moodGlyphActive);
      } catch (_) {
        showToast('저장할 자리가 모자라요. 쓰지 않는 묶음을 지워 주세요');
      }
    }
    function nextGlyphSetName() {
      let n = 1;
      while (moodGlyphSets.some(x => x.name === '내 묶음 ' + n)) n++;
      return { id: 'c' + Date.now().toString(36), name: '내 묶음 ' + n };
    }
    // 칸을 바꿨다: 내 묶음을 보고 있으면 그 묶음을 고치고, 기본 묶음을 보고 있으면 새 내 묶음을 만든다
    function rememberCustomGlyphs() {
      let set = moodGlyphSets.find(x => x.id === moodGlyphActive);
      if (!set) {
        set = Object.assign(nextGlyphSetName(), { glyphs: [] });
        moodGlyphSets.push(set);
        moodGlyphActive = set.id;
      }
      set.glyphs = moodGlyphs.slice();
      saveMoodGlyphs();
    }
    function addGlyphSet(e) {
      if (e) e.stopPropagation();
      triggerHaptic();
      const set = Object.assign(nextGlyphSetName(), { glyphs: ['', '', '', '', ''] });
      moodGlyphSets.push(set);
      moodGlyphActive = set.id;
      moodGlyphs = set.glyphs.slice();
      saveMoodGlyphs();
      applyMoodGlyphs();
      showToast(`${set.name}을 만들었어요. 아래 칸을 바꿔 채워 주세요`);
    }
    function deleteGlyphSet(id, e) {
      if (e) e.stopPropagation();
      const set = moodGlyphSets.find(x => x.id === id);
      if (!set) return;
      if (!confirm(`${set.name}을 지울까요?`)) return;
      moodGlyphSets = moodGlyphSets.filter(x => x.id !== id);
      if (moodGlyphActive === id) {
        moodGlyphActive = 'shape';
        moodGlyphs = ['', '', '', '', ''];
      }
      saveMoodGlyphs();
      applyMoodGlyphs();
    }
    function allGlyphPresets() {
      return GLYPH_PRESETS.concat(moodGlyphSets.map(x => ({ id: x.id, label: x.name, glyphs: x.glyphs, custom: true })));
    }
    // 1.3.0 첫 화면 기분 크기 (사용자 12.5): 'base' 기본(지금 것, ▲△ · ○ · ▽▼ 묶음 간격) / 'l' 크게 / 'xl' 더 크게.
    // "크게 더 크게는 간격을 똑같이" — 크게·더 크게는 다섯 개를 같은 간격으로 두고, 누르는 칸(단추)도 그림만큼 넓힌다.
    // 폭은 화면 폭(vw)에 맞춰 줄어들어 360px 폰에서도 가장자리에 닿지 않는다. 저장 lifeguard_mood_size (이 기기에만)
    let moodSize = (() => {
      try { const v = localStorage.getItem('lifeguard_mood_size'); return (v === 'l' || v === 'xl') ? v : 'base'; } catch (_) { return 'base'; }
    })();
    const MOOD_SIZES = {
      //    단추(누르는 칸)          도형·글자 그림            글자 크기  그림(사진) 단추·그림                       양옆 여백
      l:  { btn: 'min(58px, 15vw)', icon: 'min(40px, 10.4vw)', font: 34, imgBtn: 'min(58px, 15vw)', img: 'min(52px, 13.6vw)', gap: 'min(6px, 1.6vw)' },
      xl: { btn: 'min(68px, 17.6vw)', icon: 'min(52px, 13.4vw)', font: 44, imgBtn: 'min(68px, 17.6vw)', img: 'min(62px, 16vw)', gap: 'min(3px, 0.8vw)' }
    };
    function setMoodSize(v, e) {
      if (e && e.stopPropagation) e.stopPropagation();
      moodSize = (v === 'l' || v === 'xl') ? v : 'base';
      try { localStorage.setItem('lifeguard_mood_size', moodSize); } catch (_) {}
      triggerHaptic();
      applyMoodGlyphs();
      try { updateSettingsTabUI(); } catch (_) {}
    }
    function applyMoodGlyphs() {
      // 그림이 하나라도 있으면 다섯 개를 똑같은 간격으로 (도형은 ▲△ · ○ · ▽▼로 묶어 둔 원래 배치 그대로)
      // 1.3.0: 크게·더 크게도 똑같은 간격
      const sz = MOOD_SIZES[moodSize] || null;
      const evenSpacing = !!sz || moodGlyphs.some(isImageGlyph);
      const row = document.getElementById('moodRow');
      if (row) row.querySelectorAll(':scope > div').forEach(sp => { sp.style.display = evenSpacing ? 'none' : ''; });
      for (let i = 0; i < 5; i++) {
        const btn = document.getElementById('m' + i);
        if (!btn) continue;
        const svg = btn.querySelector('svg');
        let span = btn.querySelector('.mood-glyph');
        const g = moodGlyphs[i];
        // 그림은 자세해서 조금 크게, 옆 그림과 붙지 않게 칸도 넓힌다
        const isImg = isImageGlyph(g);
        // 화면 폭에 맞춰 줄어든다 (폰마다 화면 폭이 달라 가장자리에 닿지 않게)
        const bw = sz ? (isImg ? sz.imgBtn : sz.btn) : (isImg ? 'min(52px, 14vw)' : '');
        btn.style.width = bw;
        btn.style.height = bw;
        btn.style.margin = sz ? `0 ${sz.gap}` : (evenSpacing ? '0 min(6px, 1.4vw)' : '');
        if (svg) { svg.style.width = sz ? sz.icon : ''; svg.style.height = sz ? sz.icon : ''; }
        if (!g) {
          if (svg) svg.classList.remove('hidden');
          if (span) span.remove();
          continue;
        }
        if (svg) svg.classList.add('hidden'); // 인트로는 이 SVG를 복사해 쓰므로 지우지 않고 숨긴다
        if (!span) {
          span = document.createElement('span');
          span.className = 'mood-glyph';
          span.style.cssText = 'font-size:24px;line-height:1;font-weight:700;white-space:nowrap;pointer-events:none;display:flex;align-items:center;justify-content:center;';
          btn.appendChild(span);
        }
        span.style.fontSize = (sz ? sz.font : 24) + 'px';
        const gs = sz ? (isImg ? sz.img : sz.icon) : (isImg ? 'min(46px, 12.4vw)' : '28px');
        span.innerHTML = glyphHtml(g, `width:${gs};height:${gs};`);
      }
      updateMoodGlyphUI();
    }
    let glyphCardOpen = false;
    function toggleGlyphCard(e) {
      if (e) e.stopPropagation();
      triggerHaptic();
      glyphCardOpen = !glyphCardOpen;
      const body = document.getElementById('glyphCardBody');
      const chev = document.getElementById('glyphCardChevron');
      const head = document.getElementById('glyphCardHeader');
      if (head) head.setAttribute('aria-expanded', glyphCardOpen ? 'true' : 'false');
      if (chev) chev.style.transform = glyphCardOpen ? 'rotate(180deg)' : '';
      if (body) {
        body.style.maxHeight = glyphCardOpen ? '2000px' : '0';
        body.style.opacity = glyphCardOpen ? '1' : '0';
      }
    }
    function setMoodGlyphPreset(id) {
      const p = allGlyphPresets().find(x => x.id === id);
      if (!p) return;
      triggerHaptic();
      moodGlyphActive = p.id;
      moodGlyphs = p.glyphs.slice();
      saveMoodGlyphs();
      applyMoodGlyphs();
    }
    // 그림으로 바꾸기: 고른 그림을 96×96 안에 맞춰 줄여 이 기기에만 둔다 (텔레그램 스티커를 사진으로 저장해 넣는 것 등)
    let glyphImageSlot = -1;
    function pickGlyphImage(i, e) {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      triggerHaptic();
      glyphImageSlot = i;
      const inp = document.getElementById('glyphImageInput');
      if (inp) { inp.value = ''; inp.click(); }
    }
    function onGlyphImagePicked(inp) {
      const file = inp && inp.files && inp.files[0];
      const slot = glyphImageSlot;
      glyphImageSlot = -1;
      if (!file || slot < 0 || slot > 4) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          try {
            const N = 96;
            const c = document.createElement('canvas');
            c.width = N; c.height = N;
            const ctx = c.getContext('2d');
            const k = Math.min(N / img.width, N / img.height);
            const w = img.width * k, h = img.height * k;
            ctx.drawImage(img, (N - w) / 2, (N - h) / 2, w, h);
            let url = c.toDataURL('image/webp', 0.85);
            if (!/^data:image\/webp/.test(url)) url = c.toDataURL('image/png');
            moodGlyphs[slot] = 'img:' + url;
            rememberCustomGlyphs();
            applyMoodGlyphs();
          } catch (err) {
            showToast('그림을 넣지 못했어요');
          }
        };
        img.onerror = () => showToast('그림을 열지 못했어요');
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    }

    function setMoodGlyphSlot(i, text) {
      moodGlyphs[i] = firstGlyph(text);
      rememberCustomGlyphs();
      applyMoodGlyphs();
    }
    function updateMoodGlyphUI() {
      const presetBox = document.getElementById('glyphPresetContainer');
      const slotBox = document.getElementById('glyphSlots');
      if (!presetBox || !slotBox) return;
      const eff = getEffectiveTheme(currentTheme);
      const isDark = eff === 'dark', isNeutral = eff === 'neutral';
      const accent = isDark ? '#9ec0c4' : (isNeutral ? '#455a5c' : '#597075');
      const cardBg = isDark ? '#222628' : (isNeutral ? 'rgba(255,255,255,0.7)' : '#ffffff');
      const border = isDark ? '#333a3d' : (isNeutral ? '#dce2dc' : '#e5e7eb');
      const text = isDark ? 'rgba(255,255,255,0.85)' : '#374151';
      const title = document.getElementById('settingsGlyphTitle');
      if (title) title.style.color = accent;
      const desc = document.getElementById('settingsGlyphDesc');
      if (desc) desc.style.color = isDark ? 'rgba(255,255,255,0.5)' : '#6b7280';

      const presets = allGlyphPresets();
      const current = presets.find(p => p.id === moodGlyphActive);
      const summary = document.getElementById('glyphCardSummary');
      if (summary) {
        summary.textContent = current ? current.label : '';
        summary.style.color = text;
      }
      const chevEl = document.getElementById('glyphCardChevron');
      if (chevEl) chevEl.style.color = text;
      presetBox.textContent = '';
      presets.forEach(p => {
        const on = current && current.id === p.id;
        const b = document.createElement('button');
        b.type = 'button';
        // 내 묶음은 한 줄을 다 쓰고 그림을 크게 보여 준다
        b.className = 'relative w-full rounded-xl px-1 py-2 text-center text-xs font-semibold transition active:scale-95' + (p.custom ? ' col-span-4' : '');
        b.style.cssText = `background:${on ? accent + '1a' : cardBg};border:${on ? 2 : 1}px solid ${on ? accent : border};color:${on ? accent : text};`;
        const sample = p.id === 'shape' ? escapeHtml(MOOD_CANON.join(''))
          : p.custom
            ? p.glyphs.map((g, i) => g ? glyphHtml(g, 'width:22px;height:22px;display:inline-block;vertical-align:middle;') : escapeHtml(MOOD_CANON[i])).join(' ')
            : p.glyphs.map(g => glyphHtml(g, 'width:11px;height:11px;display:inline-block;vertical-align:-1px;')).join(isSpecialGlyph(p.glyphs[0]) ? '' : ' ');
        b.innerHTML = `<div>${escapeHtml(p.label)}</div><div style="font-size:10px;opacity:0.75;margin-top:2px;white-space:nowrap;overflow:hidden;">${sample}</div>`;
        b.addEventListener('click', e => { e.stopPropagation(); setMoodGlyphPreset(p.id); });
        if (p.custom) {
          // 지우기 ×
          const del = document.createElement('span');
          del.setAttribute('role', 'button');
          del.setAttribute('aria-label', p.label + ' 지우기');
          del.textContent = '×';
          del.className = 'absolute top-1 right-2 text-base leading-none px-1';
          del.style.opacity = '0.45';
          del.addEventListener('click', e => deleteGlyphSet(p.id, e));
          b.appendChild(del);
        }
        presetBox.appendChild(b);
      });
      // + 새 묶음
      const add = document.createElement('button');
      add.type = 'button';
      add.className = 'col-span-4 w-full rounded-xl py-2 text-center text-xs font-semibold transition active:scale-95';
      add.style.cssText = `background:transparent;border:1px dashed ${border};color:${text};opacity:0.8;`;
      add.textContent = '+ 새 묶음';
      add.addEventListener('click', addGlyphSet);
      presetBox.appendChild(add);

      // 칸이 이미 있으면 입력 중인 칸을 다시 만들지 않는다 (글자 입력이 끊기지 않게)
      if (slotBox.children.length !== 5) {
        slotBox.textContent = '';
        for (let i = 0; i < 5; i++) {
          const wrap = document.createElement('label');
          wrap.className = 'flex flex-col items-center gap-0.5 relative';
          const inp = document.createElement('input');
          inp.type = 'text';
          inp.id = 'glyphSlot' + i;
          inp.setAttribute('aria-label', MOOD_CANON[i] + ' 자리 모양');
          inp.autocomplete = 'off';
          inp.className = 'w-full h-10 rounded-xl text-center outline-none';
          inp.addEventListener('click', e => e.stopPropagation());
          inp.addEventListener('focus', () => { try { inp.select(); } catch (_) {} });
          inp.addEventListener('change', () => setMoodGlyphSlot(i, inp.value));
          inp.addEventListener('focus', () => { const ov = document.getElementById('glyphSlotPic' + i); if (ov) ov.style.display = 'none'; });
          inp.addEventListener('blur', () => setTimeout(updateMoodGlyphUI, 0));
          const pic = document.createElement('span');
          pic.id = 'glyphSlotPic' + i;
          pic.className = 'absolute inset-x-0 top-0 h-10 flex items-center justify-center pointer-events-none';
          const cap = document.createElement('div');
          cap.className = 'flex items-center gap-1 text-[10px]';
          const capSym = document.createElement('span');
          capSym.style.opacity = '0.55';
          capSym.textContent = MOOD_CANON[i];
          const picBtn = document.createElement('button');
          picBtn.type = 'button';
          picBtn.className = 'px-1 rounded active:scale-90';
          picBtn.setAttribute('aria-label', MOOD_CANON[i] + ' 자리를 그림으로');
          picBtn.textContent = '🖼';
          picBtn.addEventListener('click', e => pickGlyphImage(i, e));
          cap.appendChild(capSym);
          cap.appendChild(picBtn);
          wrap.appendChild(inp);
          wrap.appendChild(pic);
          wrap.appendChild(cap);
          slotBox.appendChild(wrap);
        }
      }
      for (let i = 0; i < 5; i++) {
        const inp = document.getElementById('glyphSlot' + i);
        if (!inp) continue;
        // 표정처럼 그림인 칸은 글자로 보여 줄 수 없어 칸은 비워 두고 이름만 흐리게
        if (document.activeElement !== inp) inp.value = isSpecialGlyph(moodGlyphs[i]) ? '' : (moodGlyphs[i] || MOOD_CANON[i]);
        const pic = document.getElementById('glyphSlotPic' + i);
        if (pic) {
          const show = isSpecialGlyph(moodGlyphs[i]) && document.activeElement !== inp;
          pic.style.display = show ? 'flex' : 'none';
          pic.style.color = text;
          pic.innerHTML = show ? glyphHtml(moodGlyphs[i], 'width:22px;height:22px;') : '';
        }
        inp.style.cssText = `font-size:18px;font-weight:700;background:${cardBg};border:1px solid ${moodGlyphs[i] ? accent : border};color:${text};`;
        const cap = pic ? pic.nextElementSibling : null;
        if (cap) cap.style.color = text;
      }
    }

    function showIntro() {
      const screen = document.getElementById('phoneScreen');
      const row = document.getElementById('moodRow');
      if (!screen || !row) return;
      const svgs = [...row.querySelectorAll('.shape-btn svg')].slice(0, 5);
      if (svgs.length !== 5) return;

      // 테마 배경색을 직접 쓴다 (테마 전환 애니메이션 중간색을 읽으면 다크에서 흰색이 번쩍인다)
      const eff = getEffectiveTheme(currentTheme);
      const introBg = eff === 'dark' ? '#141718' : (eff === 'neutral' ? '#ecefea' : '#fbfcfc');
      const overlay = document.createElement('div');
      overlay.id = 'introOverlay';
      overlay.setAttribute('aria-hidden', 'true');
      overlay.style.cssText = `position:absolute;inset:0;z-index:45;display:flex;align-items:center;justify-content:center;background:${introBg};color:${getThemeColor()};`;
      const line = document.createElement('div');
      line.style.cssText = 'display:flex;align-items:center;gap:22px;opacity:0.4;';
      const items = svgs.map(svg => {
        const box = document.createElement('div');
        box.style.cssText = 'width:22px;height:22px;opacity:0;';
        const c = svg.cloneNode(true);
        c.removeAttribute('class');
        c.style.cssText = 'width:100%;height:100%;';
        box.appendChild(c);
        line.appendChild(box);
        return box;
      });
      overlay.appendChild(line);
      overlay.addEventListener('click', (e) => { e.stopPropagation(); hideIntro(); });
      screen.appendChild(overlay);
      introEl = overlay;

      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce || !items[0].animate) {
        items.forEach(b => b.style.opacity = '1');
        setTimeout(hideIntro, 700);
        return;
      }
      const step = 44; // 도형 폭 22 + 간격 22
      items.forEach((b, i) => {
        const dx = (2 - i) * step; // 가운데(○)로 모이는 거리
        const anim = i === 2
          ? [ { opacity: 0, transform: 'scale(0.9)' }, { opacity: 1, transform: 'scale(1)', offset: 0.25 },
              { opacity: 1, offset: 0.7 }, { opacity: 0, transform: 'scale(1)' } ]
          : [ { opacity: 0, transform: 'translateX(0)' }, { opacity: 1, transform: 'translateX(0)', offset: 0.25 },
              { opacity: 1, transform: 'translateX(0)', offset: 0.4 }, { opacity: 0, transform: `translateX(${dx}px)`, offset: 0.7 },
              { opacity: 0, transform: `translateX(${dx}px)` } ];
        b.animate(anim, { duration: 1500, delay: Math.abs(i - 2) * 40, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' });
      });
      setTimeout(hideIntro, 1450);
    }

    // ── 새로워진 점 안내 (버전별). 저절로는 한 번만 뜬다. 다시 보려면 설정 맨 아래 '새로워진 점 보기' ──
    const WHATS_NEW_VERSION = '1.3.3';
    // 1.3.0 (사용자 12.5 "판 1.3.0으로 올리자"): 1.2.13·1.2.14 APK가 폰에 아직 못 갔으므로 그때 것도 함께 둔다.
    // 세 번째 값 'android'는 안드로이드 앱에서만, 'web'은 웹·아이폰에서만
    // (1.2.12 것: ☆ 꼭 말할 것 · 기분 스펙트럼 보기 · 기분 색 노랑·연두 · 진료 완료 뒤 지난 기록이 다시 나타나던 문제)
    // 1.3.1 (사용자 12.8 빌드 세션에서 "1.3.1로 올리자"): 새 것 💬 한 줄을 맨 위에. 🔔·🔺은 1.3.0 안내를 이미 본 폰에 저절로 뜨지 않았으므로 남김.
    //   1.3.0 안내의 나머지 줄(🌙 🛏 🔍 ↗ 📅 🌈 🧪)은 1.3.0 APK가 폰에 들어가 이미 보았으므로 주석으로만 남김.
    // 1.3.3 (사용자 12.11 "1.3.3으로 메인에 합치고 빌드해"; 1.3.2는 검사지 세션 몫): 1.3.1 안내(💬 말씀)는 이미 보았으므로 새 것으로 바꿈.
    //   1.3.1 것: ['💬', '기분 스펙트럼의 두 번째 달력(하루의 오르내림)에서 날짜를 누르면 그날 적은 말씀이 나와요. 말씀을 적은 날은 날짜에 밑줄이 있어요.'],
    const WHATS_NEW_ITEMS = [
      ['🍺', '잠 기록 창 아래에서 어젯밤 마신 술을 조금·보통·많이로 적을 수 있어요. 기분 스펙트럼 두 번째 달력에 그날이 옅은 색으로 보여요.'],
      ['📅', '기분 스펙트럼 두 번째 달력에서 날짜를 누르면 그날의 오르내림이 크게 뜨고, 아래에 그날 적은 말씀이 큰 글씨로 나와요.'],
      ['⤢', '두 번째 달력의 ‘크게’를 누르면 달력을 눕혀 크게 보고, 손가락으로 위아래로 밀어 지난 달을 볼 수 있어요.'],
      ['🛏', '진료를 마친 뒤에는 잠 기록 날짜가 지난 진료일보다 앞으로 가지 않아요. 지난 주기 기록이 바뀌지 않게 지켜요.'],
      // 1.3.0 (사용자 12.6 "새로워진 점에 기분 크기랑 알림 넣어줘")
      ['🔔', '매일 알림에서 도형을 누르면 앱을 열지 않고 바로 기록돼요. 복약 기록을 쓰면 이어서 캡슐이 나와요. 적기 싫은 날은 ✕를 누르면 돼요.', 'android'],
      ['🔺', '첫 화면 기분 도형을 크게·더 크게 볼 수 있어요. 설정 상세 칸 ‘첫 화면’에서 골라요.'],
      // 1.3.0: ['🌙', '함께 보기의 잠 그래프를 띠나 선으로 바꿔 볼 수 있어요. 선은 잠든 때와 일어난 때를 이어 그려요.'],
      // 1.3.0: ['🛏', '잠 기록에서 밤중에 여러 번 깬 때를 적기 쉬워졌고, 시계 띠가 적은 시각에 꼭 맞게 보여요.'],
      // 1.3.0: ['🔍', '함께 보기 화면을 두 손가락으로 벌려 크게 볼 수 있어요.'],
      // 1.3.0: ['↗', '보내기에서 보낼 말씀을 고를 수 있어요. 처음에는 ★ 말씀만 골라져 있어요.'],
      // 1.3.0: ['📅', '진료하고 며칠 안 됐어도 그래프는 7일 칸으로 그려요. 오늘 걸음은 하루가 끝날 때까지 회색이에요.'],
      // 1.3.0: ['🌈', '기분 스펙트럼에서 3개월·1년·전부를 볼 수 있고, 사진으로 보낼 수도 있어요.'],
      // 1.3.0: ['🧪', '기분 스펙트럼 맨 아래에 새 그래프(시험)가 생겼어요. 약이 바뀐 날과 큰 일을 적어 기분 흐름과 함께 보고, 잠드는·깨는 때가 고른지 볼 수 있어요.'],
      ['🌿', '이 안내는 한 번만 떠요. 설정 상세 칸 맨 아래 ‘새로워진 점 보기’에서 다시 볼 수 있어요.']
    ];
    let whatsNewEl = null;

    function whatsNewSeen() {
      try { return localStorage.getItem('lifeguard_whats_new_hidden') === WHATS_NEW_VERSION; } catch (_) { return false; }
    }

    function closeWhatsNew() {
      const el = whatsNewEl;
      if (!el) return;
      whatsNewEl = null;
      try { syncBackState(); } catch (_) {} // 1.2.12
      try { localStorage.setItem('lifeguard_whats_new_hidden', WHATS_NEW_VERSION); } catch (_) {}
      modalClosingUntil = Date.now() + 400;
      el.style.opacity = '0';
      el.style.pointerEvents = 'none';
      setTimeout(() => el.remove(), 260);
      syncBackState();
    }

    // manual = true: 설정에서 직접 눌러 여는 경우 (언제든 다시 볼 수 있다)
    function showWhatsNew(manual) {
      manual = manual === true;
      if (whatsNewEl) return;
      if (!manual) {
        // 1.2.11 (사용자): 웹판에서는 저절로 띄우지 않는다. 설정 '새로워진 점'으로만 (앱(APK)은 그대로 한 번 뜸)
        if (!window.AndroidBridge) return;
        if (whatsNewSeen()) return;
        // 다른 창(알림으로 연 기분 선택창, 메모 등)이 열려 있으면 이번에는 띄우지 않고 다음에 띄운다
        if (isAnyWindowOpen()) return;
        // 저절로 뜨는 것은 한 번뿐 — 다만 '봤다'는 닫을 때 적는다 (1.2.10).
        // 예전엔 뜨자마자 적어서, 앱을 열 때 DB 기록을 받아 화면을 새로 여는(1~3초 뒤) 바람에 못 보고 지나갔다.
      }
      const screen = document.getElementById('phoneScreen');
      if (!screen) return;
      const eff = getEffectiveTheme(currentTheme);
      const isDark = eff === 'dark';
      const accent = getThemeColor();
      const cardBg = isDark ? '#222628' : '#ffffff';
      const text = isDark ? 'rgba(255,255,255,0.82)' : '#374151';
      const sub = isDark ? 'rgba(255,255,255,0.45)' : '#9ca3af';
      const line = isDark ? '#333a3d' : '#e5e7eb';

      const wrap = document.createElement('div');
      wrap.id = 'whatsNewModal';
      wrap.style.cssText = 'position:absolute;inset:0;z-index:55;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,0.45);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);opacity:0;transition:opacity 240ms ease;';
      wrap.addEventListener('click', e => e.stopPropagation());
      const where = window.AndroidBridge ? 'android' : 'web';
      const items = WHATS_NEW_ITEMS.filter(([, , only]) => !only || only === where).map(([icon, t]) =>
        `<li style="display:flex;gap:8px;align-items:flex-start;"><span style="flex-shrink:0;width:18px;text-align:center;">${icon}</span><span>${t}</span></li>`).join('');
      wrap.innerHTML = `
        <div style="background:${cardBg};border-radius:24px;padding:20px 18px 14px;width:100%;max-width:300px;max-height:82%;display:flex;flex-direction:column;box-shadow:0 20px 50px rgba(0,0,0,0.25);">
          <div style="font-size:13.5px;font-weight:700;color:${accent};">새로워진 점 <span style="font-size:10px;font-weight:500;color:${sub};margin-left:4px;">v${WHATS_NEW_VERSION}</span></div>
          <ul style="list-style:none;margin:12px 0 0;padding:0;display:flex;flex-direction:column;gap:9px;font-size:11.5px;line-height:1.55;color:${text};overflow-y:auto;word-break:keep-all;">${items}</ul>
          <div style="display:flex;gap:6px;margin-top:16px;padding-top:12px;border-top:1px solid ${line};">
            <button type="button" data-act="close" style="flex:1;padding:9px 0;border-radius:12px;font-size:11.5px;font-weight:700;color:${isDark ? '#141718' : '#ffffff'};background:${accent};">닫기</button>
          </div>
        </div>`;
      wrap.querySelector('[data-act="close"]').addEventListener('click', e => { e.stopPropagation(); triggerHaptic(); closeWhatsNew(); });
      screen.appendChild(wrap);
      whatsNewEl = wrap;
      requestAnimationFrame(() => { wrap.style.opacity = '1'; });
      syncBackState();
    }
