// 라이프가드 03-home.js — 1.3.0 (사용자 12.5 "이젠 코드 파일 나누어도 될 것 같음")에 index.html의 큰 스크립트에서 그대로 떼어 냄.
// 모든 js 파일은 한 이름 공간(전역)을 함께 쓴다. index.html에 적힌 순서대로 불러야 한다. 지도: docs/CODE_MAP.md

    function getEffectiveTheme(theme = currentTheme) {
      if (theme === 'system') {
        const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        return prefersDark ? 'dark' : 'white';
      }
      return theme;
    }

    function setTouchStyle(style) {
      currentTouchStyle = style;
      setTimeout(() => { try { updateSettingsTabUI(); } catch (_) {} }, 0);
      const styles = ['ripple', 'breath', 'star'];
      const effective = getEffectiveTheme(currentTheme);
      const isDark = effective === 'dark';
      const isNeutral = effective === 'neutral';

      styles.forEach(s => {
        const btn = document.getElementById(`styleBtn-${s}`);
        const check = document.getElementById(`check-${s}`);
        const badge = document.getElementById(`styleBadge-${s}`);
        if (!btn || !check) return;

        if (s === style) {
          if (isDark) {
            btn.className = "w-full border-2 border-[#9ec0c4] bg-[#2d3336] rounded-xl px-1 py-2.5 text-center flex flex-wrap items-center justify-center gap-1 transition text-[#9ec0c4] shadow-sm";
            check.className = "text-xs text-[#9ec0c4] font-bold";
            if (badge) badge.className = "bg-[#9ec0c4] text-[#141718] text-[9px] px-1.5 py-0.2 rounded font-bold";
          } else if (isNeutral) {
            btn.className = "w-full border-2 border-[#455a5c] bg-[#455a5c]/10 rounded-xl px-1 py-2.5 text-center flex flex-wrap items-center justify-center gap-1 transition text-[#455a5c] shadow-sm";
            check.className = "text-xs text-[#455a5c] font-bold";
            if (badge) badge.className = "bg-[#455a5c] text-white text-[9px] px-1.5 py-0.2 rounded font-bold";
          } else {
            btn.className = "w-full border-2 border-[#597075] bg-[#597075]/10 rounded-xl px-1 py-2.5 text-center flex flex-wrap items-center justify-center gap-1 transition text-[#597075] shadow-sm";
            check.className = "text-xs text-[#597075] font-bold";
            if (badge) badge.className = "bg-[#597075] text-white text-[9px] px-1.5 py-0.2 rounded font-bold";
          }
          check.classList.remove('hidden');
        } else {
          if (isDark) {
            btn.className = "w-full border border-[#333a3d] bg-[#222628] rounded-xl px-1 py-2.5 text-center flex flex-wrap items-center justify-center gap-1 hover:border-[#9ec0c4] transition text-white/70";
            check.className = "text-xs text-[#9ec0c4] font-bold hidden";
            if (badge) badge.className = "bg-white/20 text-white/70 text-[9px] px-1.5 py-0.2 rounded font-bold";
          } else if (isNeutral) {
            btn.className = "w-full border border-[#dce2dc] bg-white/70 rounded-xl px-1 py-2.5 text-center flex flex-wrap items-center justify-center gap-1 hover:border-[#455a5c] transition text-gray-700";
            check.className = "text-xs text-[#455a5c] font-bold hidden";
            if (badge) badge.className = "bg-[#455a5c]/20 text-[#455a5c] text-[9px] px-1.5 py-0.2 rounded font-bold";
          } else {
            btn.className = "w-full border border-gray-200 bg-white rounded-xl px-1 py-2.5 text-center flex flex-wrap items-center justify-center gap-1 hover:border-[#597075] transition text-gray-700";
            check.className = "text-xs text-[#597075] font-bold hidden";
            if (badge) badge.className = "bg-[#597075]/15 text-[#597075] text-[9px] px-1.5 py-0.2 rounded font-bold";
          }
        }
      });

      const labelMap = {
        ripple: '1. 파문 적용 중',
        breath: '2. 숨결 적용 중 (기본)',
        star: '3. 별빛 적용 중'
      };
      const badge = document.getElementById('activeStyleBadge');
      if (badge) {
        badge.textContent = labelMap[style] || style;
        if (isDark) {
          badge.className = "text-[10px] text-[#9ec0c4] font-semibold bg-[#9ec0c4]/15 border border-[#9ec0c4]/30 px-2 py-0.5 rounded-full transition-colors";
        } else if (isNeutral) {
          badge.className = "text-[10px] text-[#455a5c] font-semibold bg-[#455a5c]/10 border border-[#455a5c]/20 px-2 py-0.5 rounded-full transition-colors";
        } else {
          badge.className = "text-[10px] text-[#597075] font-semibold bg-[#597075]/10 border border-transparent px-2 py-0.5 rounded-full transition-colors";
        }
      }
    }

    // 마우스 커서 또는 손끝이 닿은 지점의 시각적 초점(Focus)에 100% 정밀 일치시키는 터치 연출
    function triggerTouchEffect(clientX, clientY, isExactCenter = false) {
      if (currentTouchStyle === 'breath') {
        triggerBreath(clientX, clientY, isExactCenter);
      } else if (currentTouchStyle === 'star') {
        triggerStar(clientX, clientY, isExactCenter);
      } else {
        triggerRipple(clientX, clientY, isExactCenter);
      }
    }

    function getThemeColor() {
      const eff = getEffectiveTheme(currentTheme);
      if (eff === 'dark') return '#9ec0c4';
      if (eff === 'neutral') return '#455a5c';
      return '#597075';
    }

    // 1. 수면의 파문: 터치/클릭 초점과 완벽히 일치하여 고요히 번지는 잔잔한 물결
    function triggerRipple(clientX, clientY, isExactCenter = false) {
      const screen = document.getElementById('phoneScreen');
      const rect = screen.getBoundingClientRect();
      const x = clientX - rect.left;
      // 터치/커서 클릭 시 약간 아래로 처지던 시각적 오차(약 12px)를 상향 보정하여 손끝 초점과 완벽 일치
      const focusOffsetY = isExactCenter ? 0 : 12;
      const y = clientY - rect.top - focusOffsetY;

      const ring = document.createElement('div');
      ring.className = 'absolute rounded-full border pointer-events-none';
      ring.style.borderColor = getThemeColor();
      const size = 10; // 시작 지름 10px
      ring.style.width = `${size}px`;
      ring.style.height = `${size}px`;
      // 마우스 커서/터치 초점이 정확히 원의 중심에 오도록 배치
      ring.style.left = `${x - size / 2}px`;
      ring.style.top = `${y - size / 2}px`;
      ring.style.opacity = '0.38';
      ring.style.transform = 'scale(0.2)';
      ring.style.transition = 'none';

      screen.appendChild(ring);

      requestAnimationFrame(() => {
        // 천천히(1.35초), 지름 약 75px(scale 7.5 * 10px = 75px) 수준으로 아담하고 잔잔하게 퍼짐
        ring.style.transition = 'transform 1.35s cubic-bezier(0.1, 0.7, 0.2, 1), opacity 1.35s cubic-bezier(0.1, 0.7, 0.2, 1)';
        ring.style.transform = 'scale(7.5)';
        ring.style.opacity = '0';
      });

      setTimeout(() => ring.remove(), 1450);
    }

    // 2. 숨결 (호흡·안개): 클릭 지점에서 몽실몽실 피어났다 공기 중으로 사르르 녹아내림
    function triggerBreath(clientX, clientY, isExactCenter = false) {
      const screen = document.getElementById('phoneScreen');
      const rect = screen.getBoundingClientRect();
      const x = clientX - rect.left;
      const focusOffsetY = isExactCenter ? 0 : 12;
      const y = clientY - rect.top - focusOffsetY;

      const b = document.createElement('div');
      b.className = 'absolute rounded-full blur-md pointer-events-none';
      b.style.backgroundColor = getThemeColor();
      const size = 28;
      b.style.width = `${size}px`;
      b.style.height = `${size}px`;
      b.style.left = `${x - size / 2}px`;
      b.style.top = `${y - size / 2}px`;
      b.style.transform = 'scale(0.25)';
      b.style.opacity = '0.65';
      b.style.transition = 'none';

      screen.appendChild(b);

      requestAnimationFrame(() => {
        b.style.transition = 'transform 0.65s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.65s cubic-bezier(0.2, 0.8, 0.2, 1)';
        b.style.transform = 'scale(2.6)';
        b.style.opacity = '0';
      });

      setTimeout(() => b.remove(), 750);
    }

    // 3. 찰나의 별빛 (잔상): 클릭 지점에서 맑게 점등되었다 한 점으로 흡수
    function triggerStar(clientX, clientY, isExactCenter = false) {
      const screen = document.getElementById('phoneScreen');
      const rect = screen.getBoundingClientRect();
      const x = clientX - rect.left;
      const focusOffsetY = isExactCenter ? 0 : 12;
      const y = clientY - rect.top - focusOffsetY;

      const s = document.createElement('div');
      s.className = 'absolute rounded-full pointer-events-none flex items-center justify-center';
      s.style.backgroundColor = getThemeColor();
      const size = 16;
      s.style.width = `${size}px`;
      s.style.height = `${size}px`;
      s.style.left = `${x - size / 2}px`;
      s.style.top = `${y - size / 2}px`;
      s.innerHTML = '<div class="w-1.5 h-1.5 rounded-full bg-white"></div>';
      s.style.transform = 'scale(1.8)';
      s.style.opacity = '0.9';
      s.style.transition = 'none';

      screen.appendChild(s);

      requestAnimationFrame(() => {
        s.style.transition = 'transform 0.45s cubic-bezier(0.1, 0.9, 0.2, 1), opacity 0.45s cubic-bezier(0.1, 0.9, 0.2, 1)';
        s.style.transform = 'scale(0.1)';
        s.style.opacity = '0';
      });

      setTimeout(() => s.remove(), 550);
    }

    let moodTimer = null;
    let pillTimer = null;

    function resetCanvasTimers() {
      if (moodTimer) { clearTimeout(moodTimer); moodTimer = null; }
      if (pillTimer) { clearTimeout(pillTimer); pillTimer = null; }
    }

    function showMood() {
      resetCanvasTimers();
      hidePill();
      if (moodVisible) {
        moodTimer = setTimeout(() => hideMood(), 10000);
        return;
      }
      moodVisible = true;
      const el = document.getElementById('moodSection');
      if (el) {
        el.style.display = 'flex';
        void el.offsetWidth;
        el.classList.remove('opacity-0', 'pointer-events-none');
        el.classList.add('opacity-100', 'pointer-events-auto');
      }

      const btns = document.querySelectorAll('#moodRow .shape-btn');
      btns.forEach((b, i) => {
        b.style.opacity = '1';
        if (currentTouchStyle === 'ripple') {
          b.style.animation = `rippleIn 0.7s cubic-bezier(0.2, 0.8, 0.2, 1) ${i * 0.04}s forwards`;
        } else if (currentTouchStyle === 'breath') {
          b.style.animation = `breathIn 0.6s cubic-bezier(0.25, 1, 0.5, 1) ${i * 0.04}s forwards`;
        } else {
          b.style.animation = `starIn 0.45s cubic-bezier(0.18, 0.89, 0.32, 1.28) ${i * 0.05}s forwards`;
        }
      });

      moodTimer = setTimeout(() => hideMood(), 10000);
    }

    function hideMood() {
      if (moodTimer) { clearTimeout(moodTimer); moodTimer = null; }
      if (!moodVisible) return;
      moodVisible = false;
      const el = document.getElementById('moodSection');
      if (el) {
        el.classList.remove('opacity-100', 'pointer-events-auto');
        el.classList.add('opacity-0', 'pointer-events-none');
        setTimeout(() => {
          if (!moodVisible && el) el.style.display = 'none';
        }, 300);
      }
      const btns = document.querySelectorAll('#moodRow .shape-btn');
      btns.forEach(b => {
        b.style.opacity = '0';
        b.style.animation = 'none';
      });
    }

    function showPill() {
      if (!isMedicationEnabled) return;
      resetCanvasTimers();
      hideMood();
      if (pillVisible) {
        pillTimer = setTimeout(() => hidePill(), 10000);
        return;
      }
      pillVisible = true;
      const el = document.getElementById('pillSection');
      if (el) {
        el.style.display = 'flex';
        void el.offsetWidth;
        el.classList.remove('opacity-0', 'pointer-events-none');
        el.classList.add('opacity-100', 'pointer-events-auto');
      }

      const pillBtn = document.getElementById('pillBtn');
      if (pillBtn) {
        pillBtn.style.opacity = '1';
        if (currentTouchStyle === 'ripple') {
          pillBtn.style.animation = `rippleIn 0.7s cubic-bezier(0.2, 0.8, 0.2, 1) 0.05s forwards`;
        } else if (currentTouchStyle === 'breath') {
          pillBtn.style.animation = `breathIn 0.6s cubic-bezier(0.25, 1, 0.5, 1) 0.05s forwards`;
        } else {
          pillBtn.style.animation = `starIn 0.45s cubic-bezier(0.18, 0.89, 0.32, 1.28) 0.05s forwards`;
        }
      }

      pillTimer = setTimeout(() => hidePill(), 10000);
    }

    function hidePill() {
      if (pillTimer) { clearTimeout(pillTimer); pillTimer = null; }
      if (!pillVisible) return;
      pillVisible = false;
      const el = document.getElementById('pillSection');
      if (el) {
        el.classList.remove('opacity-100', 'pointer-events-auto');
        el.classList.add('opacity-0', 'pointer-events-none');
        setTimeout(() => {
          if (!pillVisible && el) el.style.display = 'none';
        }, 300);
      }
      const pillBtn = document.getElementById('pillBtn');
      if (pillBtn) {
        pillBtn.style.opacity = '0';
        pillBtn.style.animation = 'none';
      }
    }

    let modalClosingUntil = 0;

    function hideControls() {
      hideMood();
      hidePill();
    }

    function handleScreenTap(e) {
      if (Date.now() < modalClosingUntil) return;
      if (e.target.closest('#finishVisitModal, #reportModal, #memoModal, #peaceModal, #settingsModal, #toastMessage, #topCorners, #bottomCorners, #moodSection, #pillSection')) {
        return;
      }
      const isAnyModalOpen = [
        'finishVisitModal', 'reportModal', 'memoModal', 'peaceModal', 'settingsModal'
      ].some(id => {
        const el = document.getElementById(id);
        return el && !el.classList.contains('pointer-events-none');
      });
      if (isAnyModalOpen) return;

      const screen = document.getElementById('phoneScreen');
      const rect = screen.getBoundingClientRect();
      const clickY = e.clientY - rect.top;
      const totalH = rect.height;

      triggerTouchEffect(e.clientX, e.clientY, false);

      // 복약 기록이 꺼져있을 때는 전체 화면 어디를 터치해도 기분(5단계)만 반응
      if (!isMedicationEnabled || clickY < totalH * 0.54) {
        if (!moodVisible) {
          showMood();
          if (pillVisible) hidePill();
        } else {
          hideMood();
        }
      }
      // 하단 복약 영역 (54% ~ 100%: 복약 기록이 켜져 있을 때만 반응)
      else {
        if (!pillVisible) {
          showPill();
          if (moodVisible) hideMood();
        } else {
          hidePill();
        }
      }
    }

    // 터치한 그 자리에서 연하게 나타났다 사라지는 피드백 ("기분 기록")
    // 1.2.12: 도형·알약이 사라지는 0.65초 동안 한 번 더 눌려도 두 번 적지 않는다
    let moodRecordingUntil = 0, pillRecordingUntil = 0;
    function recordMood(e, sym, btn, clickedIdx) {
      e.stopPropagation();
      if (Date.now() < moodRecordingUntil) return;
      if (cloudWriteBlocked()) return; // 1.2.9: 인터넷이 없으면 보기만
      moodRecordingUntil = Date.now() + 700;
      triggerHaptic();
      resetCanvasTimers();
      let cx = e.clientX;
      let cy = e.clientY;
      if (btn) {
        const bRect = btn.getBoundingClientRect();
        cx = bRect.left + bRect.width / 2;
        cy = bRect.top + bRect.height / 2;
      }
      triggerTouchEffect(cx, cy, true);

      try {
        const scoreMap = [2, 1, 0, -1, -2];
        moodRecords.push({ sym, score: scoreMap[clickedIdx] ?? 0, time: new Date().toISOString() });
        localStorage.setItem('lifeguard_mood_records', JSON.stringify(moodRecords));
        renderReportData();
      } catch (err) {
        console.warn('recordMood storage error:', err);
      }

      const fb = document.getElementById('moodFeedback');
      if (fb) {
        fb.classList.remove('opacity-0', 'anim-feedback');
        void fb.offsetWidth;
        fb.classList.add('anim-feedback');
      }

      // 기분 도형 부드럽게 퇴장
      const btns = document.querySelectorAll('#moodRow .shape-btn');
      btns.forEach((b, i) => {
        const delay = Math.abs(i - (clickedIdx ?? 2)) * 0.04;
        if (currentTouchStyle === 'ripple') {
          b.style.animation = `rippleOut 0.65s cubic-bezier(0.2, 0.8, 0.2, 1) ${delay}s forwards`;
        } else if (currentTouchStyle === 'breath') {
          b.style.animation = `breathOut 0.5s ease-out ${delay}s forwards`;
        } else {
          b.style.animation = `starOut 0.35s cubic-bezier(0.6, 0, 0.2, 1) ${delay}s forwards`;
        }
      });

      setTimeout(() => {
        hideMood();
        btns.forEach(b => b.style.animation = '');
      }, 650);
    }

    // 터치한 그 자리에서 연하게 나타났다 사라지는 피드백 ("약 먹었음")
    function recordPill(e, btn) {
      e.stopPropagation();
      if (Date.now() < pillRecordingUntil) return;
      if (cloudWriteBlocked()) return; // 1.2.9: 인터넷이 없으면 보기만
      pillRecordingUntil = Date.now() + 700;
      triggerHaptic();
      resetCanvasTimers();
      let cx = e.clientX;
      let cy = e.clientY;
      if (btn) {
        const bRect = btn.getBoundingClientRect();
        cx = bRect.left + bRect.width / 2;
        cy = bRect.top + bRect.height / 2;
      }
      triggerTouchEffect(cx, cy, true);

      try {
        pillRecords.push({ time: new Date().toISOString() });
        localStorage.setItem('lifeguard_pill_records', JSON.stringify(pillRecords));
        renderReportData();
      } catch (err) {
        console.warn('recordPill storage error:', err);
      }

      const fb = document.getElementById('pillFeedback');
      if (fb) {
        fb.classList.remove('opacity-0', 'anim-feedback');
        void fb.offsetWidth;
        fb.classList.add('anim-feedback');
      }

      // 알약 부드럽게 퇴장
      if (btn) {
        if (currentTouchStyle === 'ripple') {
          btn.style.animation = `rippleOut 0.65s cubic-bezier(0.2, 0.8, 0.2, 1) forwards`;
        } else if (currentTouchStyle === 'breath') {
          btn.style.animation = `breathOut 0.5s ease-out forwards`;
        } else {
          btn.style.animation = `starOut 0.35s cubic-bezier(0.6, 0, 0.2, 1) forwards`;
        }
      }

      setTimeout(() => {
        hidePill();
        if (btn) btn.style.animation = '';
      }, 650);
    }

    // 아이폰 PWA 홈 화면 추가 가이드 표시 및 닫기
    function checkIosGuide() {
      if (window.AndroidBridge) return;
      const isIosDevice = /iPhone|iPad|iPod/i.test(navigator.userAgent || '');
      let dismissed = null;
      try { dismissed = localStorage.getItem('lifeguard_ios_guide_dismissed'); } catch (_) { dismissed = 'true'; }
      const isStandalone = window.navigator.standalone || window.matchMedia('(display-mode: standalone)').matches;
      if (isIosDevice && !dismissed && !isStandalone) {
        setTimeout(() => {
          showIosGuide();
        }, 800);
      }
    }

    function showIosGuide() {
      const modal = document.getElementById('iosGuideModal');
      if (!modal) return;
      modal.classList.remove('opacity-0', 'pointer-events-none', 'translate-y-full');
      modal.classList.add('opacity-100', 'pointer-events-auto', 'translate-y-0');
      try { syncBackState(); } catch (_) {} // 1.2.12: 뒤로가기로 닫히게
    }

    function dismissIosGuide() {
      const modal = document.getElementById('iosGuideModal');
      if (!modal) return;
      modal.classList.remove('opacity-100', 'pointer-events-auto', 'translate-y-0');
      modal.classList.add('opacity-0', 'pointer-events-none', 'translate-y-full');
      try { localStorage.setItem('lifeguard_ios_guide_dismissed', 'true'); } catch (_) {} // 1.2.12: 사파리 개인 정보 보호 모드 등
      try { syncBackState(); } catch (_) {}
    }

    // Modal Handlers
    function openReportModal() {
      hideControls();
      surveyRowsOpen = false;
      const m = document.getElementById('reportModal');
      if (m) {
        m.classList.remove('hidden');
        m.style.display = 'flex';
        try { specPinchReset(m, document.getElementById('reportInner')); } catch (_) {} // 1.2.13: 열 때는 늘 1배로
        void m.offsetWidth;
        m.classList.remove('opacity-0', 'pointer-events-none');
        m.classList.add('opacity-100', 'pointer-events-auto');
      }
      try {
        renderDoctorNotes();
        renderReportData();
      } catch (err) {
        console.warn('openReportModal render error:', err);
      }
      requestActivitySync();
      requestSleepEstimate();
    }
    function closeReportModal(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      // 맨 아래 칸에 적다 만 말이 있으면 버리지 않고 메모로 남긴다
      const pendingMemo = document.getElementById('reportMemoInput');
      if (pendingMemo) {
        if (pendingMemo.value.trim()) addReportMemo();
        pendingMemo.blur();
      }
      modalClosingUntil = Date.now() + 500;
      const m = document.getElementById('reportModal');
      if (!m) return;
      m.classList.remove('opacity-100', 'pointer-events-auto');
      m.classList.add('opacity-0', 'pointer-events-none');
      setTimeout(() => {
        if (m.classList.contains('opacity-0')) {
          m.classList.add('hidden');
          m.style.display = 'none';
        }
      }, 250);
      hideControls();
    }

    function openSettingsModal() {
      hideControls();
      settingsTab = 'basic'; // 설정은 늘 기본 칸부터
      try { updateSettingsTabUI(); } catch (_) {}
      const m = document.getElementById('settingsModal');
      if (m) {
        m.classList.remove('hidden');
        m.style.display = 'flex';
        void m.offsetWidth;
        m.classList.remove('opacity-0', 'pointer-events-none');
        m.classList.add('opacity-100', 'pointer-events-auto');
      }
    }
    function closeSettingsModal(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      modalClosingUntil = Date.now() + 500;
      const m = document.getElementById('settingsModal');
      if (!m) return;
      m.classList.remove('opacity-100', 'pointer-events-auto');
      m.classList.add('opacity-0', 'pointer-events-none');
      setTimeout(() => {
        if (m.classList.contains('opacity-0')) {
          m.classList.add('hidden');
          m.style.display = 'none';
        }
      }, 250);
      hideControls();
    }

    // 빨주노초파남보 일곱 장면 + 번외 네 장면(노을·단풍길·비 오는 날·양수리 시냇물). 처음 열면 파랑(파도)부터.
    let currentPeaceIdx = 4;
    const peaceScenes = [
      {
        kind: 'fire', dot: '#dd7a5a', rgb: [235, 160, 90], light: [255, 228, 190], scopeAmp: 0.8,
        title: '모닥불',
        soundName: '타닥타닥 모닥불',
        message: '작은 모닥불이\n타닥타닥 타고 있어요.',
        quote: '불빛을 가만히 바라봐요',
        visualHtml: '<div class="flex flex-col items-center justify-center -mt-2"><svg viewBox="0 0 120 120" class="w-32 h-32" style="overflow:visible"><circle cx="60" cy="66" r="52" fill="#eba25a" fill-opacity="0.13" class="anim-breath" style="transform-box:fill-box;transform-origin:center;"/><g style="transform-origin:60px 92px" class="anim-flame-a"><path d="M60 30 C76 52 82 66 76 80 C72 90 48 90 44 80 C38 66 46 50 60 30 Z" fill="#e0884a" fill-opacity="0.55"/></g><g style="transform-origin:60px 92px" class="anim-flame-b"><path d="M60 44 C71 58 74 70 70 80 C67 87 53 87 50 80 C46 70 50 58 60 44 Z" fill="#f2b45e" fill-opacity="0.75"/></g><g style="transform-origin:60px 92px" class="anim-flame-c"><path d="M60 58 C66 66 67 74 65 80 C63 84 57 84 55 80 C53 74 55 66 60 58 Z" fill="#fbe1a0" fill-opacity="0.85"/></g><rect x="34" y="86" width="52" height="7" rx="3.5" fill="#7a4a2a" transform="rotate(-12 60 89)"/><rect x="34" y="86" width="52" height="7" rx="3.5" fill="#8c5a36" transform="rotate(12 60 89)"/></svg><div class="h-6 flex items-center justify-center mt-10"><canvas id="peaceScopeCanvas" width="128" height="24" class="w-32 h-6 pointer-events-none"></canvas></div></div>'
      },
      {
        kind: 'chime', dot: '#e9a35f', rgb: [244, 162, 97], light: [255, 235, 205], scopeAmp: 1,
        title: '숲과 윈드차임',
        soundName: '새벽 숲의 산들바람과 윈드차임',
        message: '살랑이는 산들바람과\n영롱한 윈드차임 맑은 풍경소리.',
        quote: '맑은 바람결에 생각을 흘려보내요',
        visualHtml: '<div class="flex flex-col items-center justify-center -mt-2"><svg viewBox="0 0 160 190" class="w-32 h-40 drop-shadow-[0_0_20px_rgba(244,162,97,0.35)]" style="overflow: visible;"><defs><linearGradient id="bronzeTubeGrad" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#7A4218" /><stop offset="25%" stop-color="#E09F3E" /><stop offset="50%" stop-color="#F4A261" /><stop offset="75%" stop-color="#DDA15E" /><stop offset="100%" stop-color="#5C3317" /></linearGradient><linearGradient id="walnutGrad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#A06040" /><stop offset="50%" stop-color="#8C5332" /><stop offset="100%" stop-color="#5C3317" /></linearGradient><linearGradient id="sailGrad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#F4A261" /><stop offset="50%" stop-color="#BC6C25" /><stop offset="100%" stop-color="#6F3D2E" /></linearGradient></defs><circle cx="80" cy="10" r="4.5" fill="none" stroke="#DDA15E" stroke-width="2" /><line x1="80" y1="14" x2="56" y2="28" stroke="#D4A373" stroke-width="1.2" stroke-opacity="0.8" /><line x1="80" y1="14" x2="80" y2="28" stroke="#D4A373" stroke-width="1.2" stroke-opacity="0.8" /><line x1="80" y1="14" x2="104" y2="28" stroke="#D4A373" stroke-width="1.2" stroke-opacity="0.8" /><ellipse cx="80" cy="30" rx="34" ry="7" fill="url(#walnutGrad)" stroke="#4A2810" stroke-width="1.2" /><ellipse cx="80" cy="28.5" rx="32" ry="5.5" fill="none" stroke="#DDA15E" stroke-width="0.8" stroke-opacity="0.4" /><g class="anim-chime-real-1"><line x1="54" y1="30" x2="54" y2="38" stroke="#D4A373" stroke-width="1" stroke-opacity="0.7" /><rect x="51" y="38" width="6" height="52" rx="3" fill="url(#bronzeTubeGrad)" stroke="#5C3317" stroke-width="0.5" /><ellipse cx="54" cy="90" rx="3" ry="1" fill="#4A2810" /></g><g class="anim-chime-real-2"><line x1="67" y1="30" x2="67" y2="38" stroke="#D4A373" stroke-width="1" stroke-opacity="0.7" /><rect x="64" y="38" width="6" height="68" rx="3" fill="url(#bronzeTubeGrad)" stroke="#5C3317" stroke-width="0.5" /><ellipse cx="67" cy="106" rx="3" ry="1" fill="#4A2810" /></g><g class="anim-chime-real-3"><line x1="80" y1="30" x2="80" y2="38" stroke="#D4A373" stroke-width="1" stroke-opacity="0.7" /><rect x="77" y="38" width="6" height="82" rx="3" fill="url(#bronzeTubeGrad)" stroke="#5C3317" stroke-width="0.5" /><ellipse cx="80" cy="120" rx="3" ry="1" fill="#4A2810" /></g><g class="anim-chime-real-4"><line x1="93" y1="30" x2="93" y2="38" stroke="#D4A373" stroke-width="1" stroke-opacity="0.7" /><rect x="90" y="38" width="6" height="62" rx="3" fill="url(#bronzeTubeGrad)" stroke="#5C3317" stroke-width="0.5" /><ellipse cx="93" cy="100" rx="3" ry="1" fill="#4A2810" /></g><g class="anim-chime-real-5"><line x1="106" y1="30" x2="106" y2="38" stroke="#D4A373" stroke-width="1" stroke-opacity="0.7" /><rect x="103" y="38" width="6" height="48" rx="3" fill="url(#bronzeTubeGrad)" stroke="#5C3317" stroke-width="0.5" /><ellipse cx="106" cy="86" rx="3" ry="1" fill="#4A2810" /></g><g class="anim-chime-pendulum"><line x1="80" y1="30" x2="80" y2="76" stroke="#D4A373" stroke-width="1.2" stroke-dasharray="2,1" stroke-opacity="0.9" /><ellipse cx="80" cy="76" rx="10" ry="4.5" fill="url(#walnutGrad)" stroke="#4A2810" stroke-width="1" /><circle cx="80" cy="76" r="2.5" fill="#DDA15E" /><line x1="80" y1="76" x2="80" y2="136" stroke="#D4A373" stroke-width="1.2" stroke-opacity="0.8" /><g class="anim-wind-sail-leaf"><path d="M80 136 C68 148, 66 162, 80 174 C94 162, 92 148, 80 136 Z" fill="url(#sailGrad)" stroke="#5C3317" stroke-width="1.2" /><path d="M80 140 L80 168" stroke="#DDA15E" stroke-width="0.8" stroke-opacity="0.6" /></g></g></svg><div class="h-6 flex items-center justify-center mt-2"><canvas id="peaceScopeCanvas" width="128" height="24" class="w-32 h-6 pointer-events-none drop-shadow-[0_0_8px_rgba(244,162,97,0.6)]"></canvas></div></div>'
      },
      {
        kind: 'spring', dot: '#f2d16b', rgb: [242, 209, 107], light: [255, 244, 205], scopeAmp: 0.8,
        title: '봄 아침 개나리',
        soundName: '봄 아침 새소리',
        message: '노란 개나리 사이로\n작은 새들이 조용히 지저귀어요.',
        quote: '따뜻한 햇살을 가만히 느껴 보세요',
        visualHtml: '<div class="flex flex-col items-center justify-center -mt-2"><svg viewBox="0 0 120 120" class="w-32 h-32" style="overflow:visible"><circle cx="60" cy="60" r="54" fill="#f2d16b" fill-opacity="0.13" class="anim-breath" style="transform-box:fill-box;transform-origin:center;"/><g class="anim-breath" style="transform-box:fill-box;transform-origin:center;"><g class="anim-petal-turn" style="transform-origin:60px 60px"><ellipse cx="60" cy="37" rx="11" ry="21" fill="#f4d675" fill-opacity="0.8" transform="rotate(0 60 60)"/><ellipse cx="60" cy="37" rx="11" ry="21" fill="#f4d675" fill-opacity="0.8" transform="rotate(90 60 60)"/><ellipse cx="60" cy="37" rx="11" ry="21" fill="#f4d675" fill-opacity="0.8" transform="rotate(180 60 60)"/><ellipse cx="60" cy="37" rx="11" ry="21" fill="#f4d675" fill-opacity="0.8" transform="rotate(270 60 60)"/><circle cx="60" cy="60" r="6.5" fill="#e9b949"/></g></g></svg><div class="h-6 flex items-center justify-center mt-10"><canvas id="peaceScopeCanvas" width="128" height="24" class="w-32 h-6 pointer-events-none"></canvas></div></div>'
      },
      {
        kind: 'forest', dot: '#a8d672', rgb: [168, 214, 114], light: [228, 245, 205], scopeAmp: 0.8,
        title: '오월의 숲',
        soundName: '나뭇잎 바람과 작은 시냇물',
        message: '연둣빛 잎사귀 사이로\n시냇물이 졸졸 흘러요.',
        quote: '숲의 숨결을 따라 쉬어 가요',
        visualHtml: '<div class="flex flex-col items-center justify-center -mt-2"><svg viewBox="0 0 120 130" class="w-32" style="height:136px;overflow:visible"><circle cx="60" cy="64" r="52" fill="#a8d672" fill-opacity="0.12" class="anim-breath" style="transform-box:fill-box;transform-origin:center;"/><g class="anim-leaf-sway" style="transform-origin:60px 114px"><path d="M60 114 C60 92 60 70 60 22" stroke="#8cbf5a" stroke-width="1.6" fill="none" stroke-opacity="0.8"/><path d="M60 22 C88 40 92 78 60 104 C28 78 32 40 60 22 Z" fill="#b5dd7d" fill-opacity="0.55" stroke="#9ccc65" stroke-width="1.2"/><path d="M60 50 L74 40 M60 66 L78 54 M60 82 L74 74 M60 50 L46 40 M60 66 L42 54 M60 82 L46 74" stroke="#e6f5cf" stroke-opacity="0.45" stroke-width="1"/></g></svg><div class="h-6 flex items-center justify-center mt-10"><canvas id="peaceScopeCanvas" width="128" height="24" class="w-32 h-6 pointer-events-none"></canvas></div></div>'
      },
      {
        kind: 'wave', dot: '#5aa9e6', rgb: [110, 182, 236], light: [214, 236, 252], scopeAmp: 1,
        title: '해변의 파도',
        soundName: '해변의 파도와 싱잉볼',
        message: '파도의 호흡에 맞춰 천천히\n숨을 들이쉬고... 내쉬어 보세요.',
        quote: '천천히 들이쉬고',
        visualHtml: '<div class="flex flex-col items-center justify-center -mt-2"><div class="w-28 h-28 rounded-full bg-[#4f9fe0]/40 border-2 border-[#8cc8f2]/80 anim-breath flex items-center justify-center shadow-[0_0_40px_rgba(120,190,240,0.3)]"><div class="w-16 h-16 rounded-full bg-[#8cc8f2]/20 border border-[#8cc8f2]/50"></div></div><div class="h-6 flex items-center justify-center mt-10"><canvas id="peaceScopeCanvas" width="128" height="24" class="w-32 h-6 pointer-events-none drop-shadow-[0_0_8px_rgba(120,190,240,0.5)]"></canvas></div></div>'
      },
      {
        kind: 'stars', dot: '#3a4aa8', rgb: [150, 165, 240], light: [220, 226, 255], scopeAmp: 0.8,
        title: '별 하늘 밤',
        soundName: '반짝이는 크리스탈 음',
        message: '깊은 남색 하늘에\n별이 하나둘 반짝여요.',
        quote: '반짝이는 별을 가만히 바라봐요',
        visualHtml: '<div class="flex flex-col items-center justify-center -mt-2"><svg viewBox="0 0 120 120" class="w-40 h-40" style="overflow:visible"><defs><linearGradient id="stSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1238"/><stop offset="0.6" stop-color="#18245e"/><stop offset="1" stop-color="#2c3a7e"/></linearGradient><radialGradient id="stGlow"><stop offset="0" stop-color="#ffffff" stop-opacity="0.8"/><stop offset="1" stop-color="#cfd8ff" stop-opacity="0"/></radialGradient><linearGradient id="stBand" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9fb0ff" stop-opacity="0"/><stop offset="0.5" stop-color="#9fb0ff" stop-opacity="0.09"/><stop offset="1" stop-color="#9fb0ff" stop-opacity="0"/></linearGradient><radialGradient id="stHalo" cx="0.5" cy="0.85" r="0.6"><stop offset="0" stop-color="#5a6fd0" stop-opacity="0.35"/><stop offset="1" stop-color="#5a6fd0" stop-opacity="0"/></radialGradient><clipPath id="stClip"><circle cx="60" cy="60" r="52"/></clipPath></defs><g clip-path="url(#stClip)"><rect width="120" height="120" fill="url(#stSky)"/><rect width="120" height="120" fill="url(#stHalo)" class="st-breath"/><path d="M-10 92 C20 70 50 52 130 10 L130 34 C60 70 30 86 -10 112Z" fill="url(#stBand)"/><circle cx="25.2" cy="65.9" r="0.9" fill="#f4f1ff" fill-opacity="0.74" class="st-tw" style="animation-duration:6.4s;animation-delay:-6.9s"/><circle cx="62.9" cy="74.2" r="0.45" fill="#f4f1ff" fill-opacity="0.87" class="st-tw" style="animation-duration:5.3s;animation-delay:-0.5s"/><circle cx="32.2" cy="27.5" r="0.45" fill="#f4f1ff" fill-opacity="0.71" class="st-tw" style="animation-duration:7.0s;animation-delay:-5.4s"/><circle cx="54.0" cy="88.4" r="0.8" fill="#f4f1ff" fill-opacity="0.70" class="st-tw" style="animation-duration:3.5s;animation-delay:-6.7s"/><circle cx="24.1" cy="76.7" r="0.45" fill="#f4f1ff" fill-opacity="0.56"/><circle cx="24.8" cy="69.2" r="0.7" fill="#f4f1ff" fill-opacity="0.90" class="st-tw" style="animation-duration:3.7s;animation-delay:-0.3s"/><circle cx="32.4" cy="73.5" r="0.55" fill="#f4f1ff" fill-opacity="0.87"/><circle cx="76.4" cy="87.7" r="0.8" fill="#f4f1ff" fill-opacity="0.58"/><circle cx="66.3" cy="55.0" r="0.7" fill="#f4f1ff" fill-opacity="0.71" class="st-tw" style="animation-duration:6.7s;animation-delay:-6.2s"/><circle cx="46.0" cy="45.9" r="0.7" fill="#f4f1ff" fill-opacity="0.88" class="st-tw" style="animation-duration:4.9s;animation-delay:-1.9s"/><circle cx="24.5" cy="68.1" r="0.7" fill="#f4f1ff" fill-opacity="0.76" class="st-tw" style="animation-duration:3.3s;animation-delay:-4.2s"/><circle cx="67.4" cy="34.8" r="0.8" fill="#f4f1ff" fill-opacity="0.88" class="st-tw" style="animation-duration:5.7s;animation-delay:-4.4s"/><circle cx="42.6" cy="72.0" r="0.6" fill="#f4f1ff" fill-opacity="0.62" class="st-tw" style="animation-duration:3.7s;animation-delay:-6.5s"/><circle cx="52.6" cy="21.4" r="0.45" fill="#f4f1ff" fill-opacity="0.91"/><circle cx="69.4" cy="82.2" r="0.7" fill="#f4f1ff" fill-opacity="0.65" class="st-tw" style="animation-duration:5.7s;animation-delay:-6.6s"/><circle cx="66.4" cy="44.9" r="0.7" fill="#f4f1ff" fill-opacity="0.74"/><circle cx="34.8" cy="32.3" r="0.7" fill="#f4f1ff" fill-opacity="0.81" class="st-tw" style="animation-duration:4.6s;animation-delay:-6.1s"/><circle cx="22.5" cy="62.6" r="0.9" fill="#f4f1ff" fill-opacity="0.70" class="st-tw" style="animation-duration:6.8s;animation-delay:-6.3s"/><circle cx="24.0" cy="39.0" r="1.1" fill="#f4f1ff" fill-opacity="0.67" class="st-tw" style="animation-duration:5.3s;animation-delay:-5.9s"/><circle cx="63.6" cy="31.2" r="1.1" fill="#f4f1ff" fill-opacity="0.70"/><circle cx="21.1" cy="68.1" r="0.6" fill="#f4f1ff" fill-opacity="0.81"/><circle cx="96.6" cy="57.1" r="0.6" fill="#f4f1ff" fill-opacity="0.85"/><circle cx="22.8" cy="41.3" r="0.55" fill="#f4f1ff" fill-opacity="0.90" class="st-tw" style="animation-duration:4.8s;animation-delay:-1.0s"/><circle cx="76.2" cy="18.6" r="0.8" fill="#f4f1ff" fill-opacity="0.71"/><circle cx="100.3" cy="60.2" r="0.55" fill="#f4f1ff" fill-opacity="0.77" class="st-tw" style="animation-duration:4.5s;animation-delay:-5.0s"/><circle cx="12.8" cy="67.7" r="1.1" fill="#f4f1ff" fill-opacity="0.57"/><circle cx="104.6" cy="40.6" r="1.1" fill="#f4f1ff" fill-opacity="0.83" class="st-tw" style="animation-duration:6.1s;animation-delay:-1.2s"/><circle cx="34.3" cy="66.5" r="0.6" fill="#f4f1ff" fill-opacity="0.65"/><circle cx="24.2" cy="69.0" r="0.6" fill="#f4f1ff" fill-opacity="0.87"/><circle cx="59.0" cy="56.1" r="0.8" fill="#f4f1ff" fill-opacity="0.75"/><circle cx="84.4" cy="89.2" r="0.6" fill="#f4f1ff" fill-opacity="0.63" class="st-tw" style="animation-duration:5.5s;animation-delay:-5.3s"/><circle cx="72.1" cy="35.4" r="0.55" fill="#f4f1ff" fill-opacity="0.59" class="st-tw" style="animation-duration:4.3s;animation-delay:-7.0s"/><circle cx="92.7" cy="71.8" r="0.7" fill="#f4f1ff" fill-opacity="0.83" class="st-tw" style="animation-duration:6.8s;animation-delay:-4.8s"/><circle cx="57.0" cy="51.1" r="0.7" fill="#f4f1ff" fill-opacity="0.57" class="st-tw" style="animation-duration:3.1s;animation-delay:-4.6s"/><circle cx="36.7" cy="57.5" r="0.7" fill="#f4f1ff" fill-opacity="0.73"/><circle cx="32.6" cy="40.4" r="0.7" fill="#f4f1ff" fill-opacity="0.56" class="st-tw" style="animation-duration:6.7s;animation-delay:-4.6s"/><circle cx="26.0" cy="39.3" r="0.8" fill="#f4f1ff" fill-opacity="0.86"/><circle cx="73.2" cy="71.7" r="0.9" fill="#f4f1ff" fill-opacity="0.79"/><g class="st-glint" style="transform-origin:38px 34px;animation-delay:0s"><circle cx="38" cy="34" r="4" fill="url(#stGlow)"/><path d="M38 29 L38.6 33.4 L43 34 L38.6 34.6 L38 39 L37.4 34.6 L33 34 L37.4 33.4Z" fill="#ffffff" fill-opacity="0.9"/></g><g class="st-glint" style="transform-origin:78px 24px;animation-delay:-2.5s"><circle cx="78" cy="24" r="4" fill="url(#stGlow)"/><path d="M78 19 L78.6 23.4 L83 24 L78.6 24.6 L78 29 L77.4 24.6 L73 24 L77.4 23.4Z" fill="#ffffff" fill-opacity="0.9"/></g><g class="st-glint" style="transform-origin:88px 58px;animation-delay:-5s"><circle cx="88" cy="58" r="4" fill="url(#stGlow)"/><path d="M88 53 L88.6 57.4 L93 58 L88.6 58.6 L88 63 L87.4 58.6 L83 58 L87.4 57.4Z" fill="#ffffff" fill-opacity="0.9"/></g><g class="st-glint" style="transform-origin:30px 66px;animation-delay:-3.7s"><circle cx="30" cy="66" r="4" fill="url(#stGlow)"/><path d="M30 61 L30.6 65.4 L35 66 L30.6 66.6 L30 71 L29.4 66.6 L25 66 L29.4 65.4Z" fill="#ffffff" fill-opacity="0.9"/></g><path d="M0 98 C18 92 34 94 50 97 C66 100 84 92 120 96 L120 120 L0 120Z" fill="#070b22"/></g></svg><div class="h-6 flex items-center justify-center mt-8"><canvas id="peaceScopeCanvas" width="128" height="24" class="w-32 h-6 pointer-events-none"></canvas></div></div>'
      },
      {
        kind: 'velvet', dot: '#ad94ea', rgb: [169, 154, 240], light: [225, 215, 255], scopeAmp: 0.5,
        title: '벨벳 앰비언트',
        soundName: '포근한 벨벳 화음',
        message: '따뜻한 하모닉스 화음이\n지친 마음을 부드럽게 감싸 안습니다.',
        quote: '몸의 긴장을 가만히 내려놓으세요',
        visualHtml: '<div class="flex flex-col items-center justify-center"><div class="relative w-32 h-32 flex items-center justify-center"><div class="absolute inset-0 rounded-full bg-[#a99af0]/15 blur-md anim-breath" style="animation-duration: 8s;"></div><div class="absolute w-28 h-28 rounded-full border border-[#a99af0]/40 anim-breath" style="animation-duration: 8s; animation-delay: 0.4s;"></div><div class="absolute w-20 h-20 rounded-full bg-gradient-to-tr from-[#a99af0]/30 to-[#c58af9]/30 border border-[#a99af0]/60 anim-breath" style="animation-duration: 8s;"></div><div class="w-10 h-10 rounded-full bg-white/40 blur-[1px] anim-breath shadow-[0_0_20px_#a99af0]" style="animation-duration: 8s;"></div></div><div class="h-6 flex items-center justify-center mt-10"><canvas id="peaceScopeCanvas" width="128" height="24" class="w-28 h-6 pointer-events-none"></canvas></div></div>'
      },
      // ── 번외 ──
      {
        kind: 'sunset', dot: '#d98a72', rgb: [217, 138, 114], light: [246, 214, 200], scopeAmp: 0.8, extra: true,
        title: '해 질 녘 노을',
        soundName: '차분한 저녁 음악',
        message: '해가 산 너머로\n천천히 내려앉아요.',
        quote: '천천히 내려앉는 해를 바라봐요',
        visualHtml: '<div class="flex flex-col items-center justify-center -mt-2"><svg viewBox="0 0 120 120" class="w-40 h-40" style="overflow:visible"><defs><linearGradient id="ssdSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4c5a7c"/><stop offset="0.36" stop-color="#9a8ca6"/><stop offset="0.58" stop-color="#e6a386"/><stop offset="0.72" stop-color="#f6984f"/><stop offset="0.8" stop-color="#ffc677"/></linearGradient><radialGradient id="ssdGlow"><stop offset="0" stop-color="#ffe6a8" stop-opacity="0.95"/><stop offset="0.35" stop-color="#ffab5e" stop-opacity="0.5"/><stop offset="1" stop-color="#ff9a50" stop-opacity="0"/></radialGradient><filter id="ssdGray" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.03 0.075" numOctaves="4" seed="11"/><feColorMatrix type="matrix" values="0 0 0 0 0.46  0 0 0 0 0.43  0 0 0 0 0.52  0 0 0 2.4 -1.05"/></filter><filter id="ssdLit" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.035 0.085" numOctaves="4" seed="4"/><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 0.56  0 0 0 0 0.3  0 0 0 3.2 -1.25"/></filter><linearGradient id="ssdCloudMaskG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="0.5" stop-color="#fff"/><stop offset="0.7" stop-color="#000"/></linearGradient><linearGradient id="ssdLitMaskG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#333"/><stop offset="0.45" stop-color="#fff"/><stop offset="0.68" stop-color="#000"/></linearGradient><mask id="ssdCloudMask"><rect width="160" height="120" fill="url(#ssdCloudMaskG)"/></mask><mask id="ssdLitMask"><rect width="160" height="120" fill="url(#ssdLitMaskG)"/></mask><clipPath id="ssdClip"><circle cx="60" cy="60" r="52"/></clipPath><clipPath id="ssdHor"><rect x="0" y="0" width="120" height="91"/></clipPath></defs><g clip-path="url(#ssdClip)"><rect width="120" height="120" fill="url(#ssdSky)"/><circle cx="60" cy="92" r="50" fill="url(#ssdGlow)" class="ssd-glow"/><g class="ssd-pan"><rect width="160" height="120" filter="url(#ssdGray)" mask="url(#ssdCloudMask)"/><rect width="160" height="120" filter="url(#ssdLit)" mask="url(#ssdLitMask)"/></g><g clip-path="url(#ssdHor)"><circle cx="60" cy="78" r="11" fill="#fff1cc" class="ssd-sun"/></g><path d="M0 91 C12 85 24 86 36 89 C48 92 56 85 70 86 C84 87 96 83 120 88 L120 120 L0 120Z" fill="#2a2230"/><path d="M0 99 C20 95 40 100 60 97 C80 94 100 98 120 95 L120 120 L0 120Z" fill="#17141b"/></g></svg><div class="h-6 flex items-center justify-center mt-8"><canvas id="peaceScopeCanvas" width="128" height="24" class="w-32 h-6 pointer-events-none"></canvas></div></div>'
      },
      {
        kind: 'maple', dot: '#c9624a', rgb: [201, 98, 74], light: [246, 205, 190], scopeAmp: 0.8, extra: true,
        title: '단풍길',
        soundName: '가을 오후의 차분한 음악',
        message: '단풍과 은행잎이 물든 숲길을\n천천히 걸어요.',
        quote: '한 걸음씩, 천천히',
        visualHtml: '<div class="flex flex-col items-center justify-center -mt-2"><svg viewBox="0 0 120 120" class="w-40 h-40" style="overflow:visible"><defs><linearGradient id="mpSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6dca6"/><stop offset="0.6" stop-color="#f2c07e"/><stop offset="1" stop-color="#e59a5c"/></linearGradient><radialGradient id="mpSun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff6d8" stop-opacity="0.9"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient><clipPath id="mpClip"><circle cx="60" cy="60" r="52"/></clipPath></defs><g clip-path="url(#mpClip)"><rect width="120" height="120" fill="url(#mpSky)"/><circle cx="60" cy="40" r="34" fill="url(#mpSun)" class="mp-glow"/><g fill="#e9b97a" fill-opacity="0.45"><circle cx="10" cy="58" r="9"/><circle cx="26" cy="55" r="10"/><circle cx="40" cy="58" r="8"/><circle cx="62" cy="54" r="10"/><circle cx="86" cy="57" r="9"/><circle cx="100" cy="55" r="10"/><circle cx="116" cy="58" r="9"/></g><g fill="#3a2a25"><rect x="6" y="70" width="4" height="40"/><rect x="110" y="70" width="4.5" height="40"/><rect x="17" y="58" width="2.2" height="28"/><rect x="47" y="52" width="2.4" height="32"/><rect x="77" y="54" width="2.4" height="30"/><rect x="103" y="58" width="2.2" height="28"/></g><g fill="#c9703a" fill-opacity="0.85"><circle cx="25.2" cy="51.5" r="9.9"/><circle cx="20.2" cy="56.8" r="11.4"/><circle cx="13.5" cy="55.9" r="9.1"/><circle cx="11.6" cy="49.6" r="11.0"/><circle cx="18.4" cy="47.0" r="11.1"/><circle cx="18" cy="52" r="11.2"/></g><g fill="#e3a73a" fill-opacity="0.85"><circle cx="54.7" cy="43.5" r="10.0"/><circle cx="49.4" cy="48.6" r="9.6"/><circle cx="42.1" cy="46.3" r="10.9"/><circle cx="42.2" cy="41.6" r="11.1"/><circle cx="49.5" cy="39.4" r="10.1"/><circle cx="48" cy="44" r="10.5"/></g><g fill="#b9452f" fill-opacity="0.85"><circle cx="85.2" cy="46.0" r="9.5"/><circle cx="81.1" cy="50.6" r="11.2"/><circle cx="72.4" cy="49.2" r="11.7"/><circle cx="72.2" cy="43.0" r="9.3"/><circle cx="79.8" cy="41.1" r="9.7"/><circle cx="78" cy="46" r="11.2"/></g><g fill="#e8b83c" fill-opacity="0.85"><circle cx="110.6" cy="51.0" r="9.5"/><circle cx="105.9" cy="56.5" r="10.4"/><circle cx="97.6" cy="53.6" r="10.3"/><circle cx="98.3" cy="49.5" r="8.9"/><circle cx="104.4" cy="47.3" r="8.7"/><circle cx="104" cy="52" r="10.5"/></g><g class="mp-sway-trees"><g fill="#cf3f2c" fill-opacity="0.9"><circle cx="15.6" cy="66.5" r="9.4"/><circle cx="8.9" cy="71.3" r="10.0"/><circle cx="2.5" cy="69.7" r="9.8"/><circle cx="1.9" cy="62.8" r="11.4"/><circle cx="9.6" cy="60.8" r="9.8"/><circle cx="8" cy="66" r="11.9"/></g><g fill="#f0bf35" fill-opacity="0.9"><circle cx="119.9" cy="65.2" r="13.3"/><circle cx="113.8" cy="69.5" r="12.6"/><circle cx="105.6" cy="67.5" r="13.0"/><circle cx="107.0" cy="59.6" r="12.4"/><circle cx="114.8" cy="58.7" r="11.3"/><circle cx="112" cy="64" r="12.6"/></g></g><path d="M0 86 C30 82 90 82 120 86 L120 120 L0 120Z" fill="#7a3f24"/><path d="M52 84 C56 83 64 83 68 84 L92 120 L28 120Z" fill="#d9a865" fill-opacity="0.55"/><ellipse cx="47.7" cy="102.4" rx="1.7" ry="0.7" fill="#f5cf47" fill-opacity="0.75"/><ellipse cx="14.8" cy="106.0" rx="1.3" ry="0.9" fill="#c8382c" fill-opacity="0.64"/><ellipse cx="44.2" cy="88.8" rx="2.2" ry="0.9" fill="#f5cf47" fill-opacity="0.82"/><ellipse cx="112.8" cy="106.1" rx="1.8" ry="0.7" fill="#d2462e" fill-opacity="0.95"/><ellipse cx="56.1" cy="102.5" rx="1.3" ry="0.7" fill="#e8b524" fill-opacity="0.86"/><ellipse cx="57.5" cy="108.8" rx="1.8" ry="0.7" fill="#c8382c" fill-opacity="0.73"/><ellipse cx="82.0" cy="115.4" rx="2.1" ry="0.7" fill="#e0662f" fill-opacity="0.90"/><ellipse cx="82.8" cy="95.8" rx="1.6" ry="0.7" fill="#b8342a" fill-opacity="0.68"/><ellipse cx="64.8" cy="103.1" rx="2.0" ry="0.9" fill="#b8342a" fill-opacity="0.94"/><ellipse cx="100.9" cy="112.2" rx="2.2" ry="1.0" fill="#f5cf47" fill-opacity="0.67"/><ellipse cx="59.2" cy="109.9" rx="2.4" ry="1.0" fill="#d2462e" fill-opacity="0.69"/><ellipse cx="82.3" cy="116.7" rx="1.7" ry="1.1" fill="#e8b524" fill-opacity="0.93"/><ellipse cx="44.3" cy="94.6" rx="1.5" ry="0.7" fill="#f5cf47" fill-opacity="0.77"/><ellipse cx="116.3" cy="106.3" rx="1.2" ry="1.1" fill="#e8b524" fill-opacity="0.88"/><ellipse cx="11.8" cy="107.8" rx="2.3" ry="1.0" fill="#b8342a" fill-opacity="0.67"/><ellipse cx="105.1" cy="101.0" rx="2.0" ry="0.6" fill="#e0662f" fill-opacity="0.74"/><ellipse cx="48.6" cy="116.4" rx="2.1" ry="0.7" fill="#f5cf47" fill-opacity="0.61"/><ellipse cx="70.5" cy="102.0" rx="2.0" ry="0.9" fill="#c8382c" fill-opacity="0.94"/><ellipse cx="78.2" cy="98.5" rx="1.9" ry="0.7" fill="#f2c230" fill-opacity="0.88"/><ellipse cx="86.3" cy="91.1" rx="2.1" ry="0.7" fill="#b8342a" fill-opacity="0.67"/><ellipse cx="103.4" cy="88.8" rx="1.5" ry="0.9" fill="#b8342a" fill-opacity="0.81"/><ellipse cx="32.1" cy="100.6" rx="1.4" ry="1.1" fill="#e8b524" fill-opacity="0.91"/><ellipse cx="78.8" cy="112.5" rx="1.8" ry="1.0" fill="#c8382c" fill-opacity="0.65"/><ellipse cx="19.6" cy="103.3" rx="2.2" ry="1.0" fill="#c8382c" fill-opacity="0.60"/><ellipse cx="94.7" cy="93.2" rx="1.8" ry="1.0" fill="#c8382c" fill-opacity="0.62"/><ellipse cx="81.2" cy="103.9" rx="1.8" ry="1.0" fill="#c8382c" fill-opacity="0.62"/><ellipse cx="24.2" cy="89.3" rx="1.3" ry="0.8" fill="#f2c230" fill-opacity="0.87"/><ellipse cx="107.8" cy="101.3" rx="1.9" ry="0.9" fill="#c8382c" fill-opacity="0.67"/><ellipse cx="34.2" cy="103.2" rx="2.2" ry="0.9" fill="#f5cf47" fill-opacity="0.84"/><ellipse cx="103.7" cy="116.3" rx="1.5" ry="0.9" fill="#f5cf47" fill-opacity="0.89"/><ellipse cx="17.9" cy="91.6" rx="1.7" ry="0.6" fill="#f5cf47" fill-opacity="0.75"/><ellipse cx="26.7" cy="97.1" rx="1.3" ry="1.0" fill="#e0662f" fill-opacity="0.83"/><ellipse cx="44.5" cy="95.6" rx="1.4" ry="0.8" fill="#e0662f" fill-opacity="0.93"/><ellipse cx="48.2" cy="102.6" rx="2.4" ry="1.0" fill="#f5cf47" fill-opacity="0.85"/><ellipse cx="117.3" cy="100.1" rx="1.7" ry="0.8" fill="#f2c230" fill-opacity="0.85"/><ellipse cx="4.3" cy="104.6" rx="1.7" ry="0.6" fill="#e8b524" fill-opacity="0.78"/><ellipse cx="36.3" cy="116.8" rx="1.3" ry="1.1" fill="#f5cf47" fill-opacity="0.94"/><ellipse cx="14.2" cy="96.0" rx="1.2" ry="1.0" fill="#e8b524" fill-opacity="0.86"/><ellipse cx="97.1" cy="113.5" rx="2.0" ry="1.1" fill="#d2462e" fill-opacity="0.65"/><ellipse cx="108.6" cy="105.1" rx="2.0" ry="0.6" fill="#f2c230" fill-opacity="0.88"/><ellipse cx="23.3" cy="114.9" rx="1.5" ry="0.6" fill="#f2c230" fill-opacity="0.88"/><ellipse cx="11.7" cy="113.7" rx="1.3" ry="1.0" fill="#d2462e" fill-opacity="0.60"/><ellipse cx="117.3" cy="100.5" rx="2.3" ry="0.9" fill="#f2c230" fill-opacity="0.78"/><ellipse cx="29.7" cy="91.3" rx="1.4" ry="0.6" fill="#f5cf47" fill-opacity="0.93"/><ellipse cx="74.9" cy="103.9" rx="1.4" ry="0.8" fill="#e0662f" fill-opacity="0.66"/><ellipse cx="42.3" cy="88.5" rx="1.5" ry="0.6" fill="#e0662f" fill-opacity="0.78"/><g style="transform:translate(12.6px,0)"><g class="lf-fall" style="animation-duration:10.8s;animation-delay:-7.0s"><g class="lf-sway" style="animation-duration:10.3s;animation-delay:-5.5s"><path d="M0 5 C-1 3 -5.5 0 -5 -3 C-3 -5 -1 -4.4 0 -3.2 C1 -4.4 3 -5 5 -3 C5.5 0 1 3 0 5Z" fill="#f2c230" fill-opacity="0.92" transform="scale(0.93)"/></g></g></g><g style="transform:translate(28.3px,0)"><g class="lf-fall" style="animation-duration:11.1s;animation-delay:-1.0s"><g class="lf-sway" style="animation-duration:11.7s;animation-delay:-2.8s"><path d="M0 -6 L1.4 -2.2 L4.6 -3.6 L3.4 -0.6 L6 0.6 L2.6 1.6 L3 4.4 L0.6 2.8 L0 6 L-0.6 2.8 L-3 4.4 L-2.6 1.6 L-6 0.6 L-3.4 -0.6 L-4.6 -3.6 L-1.4 -2.2Z" fill="#d2462e" fill-opacity="0.92" transform="scale(0.99)"/></g></g></g><g style="transform:translate(38.6px,0)"><g class="lf-fall" style="animation-duration:10.6s;animation-delay:-2.4s"><g class="lf-sway" style="animation-duration:12.5s;animation-delay:-11.9s"><path d="M0 5 C-1 3 -5.5 0 -5 -3 C-3 -5 -1 -4.4 0 -3.2 C1 -4.4 3 -5 5 -3 C5.5 0 1 3 0 5Z" fill="#f5cf47" fill-opacity="0.92" transform="scale(1.00)"/></g></g></g><g style="transform:translate(43.4px,0)"><g class="lf-fall" style="animation-duration:11.1s;animation-delay:-6.2s"><g class="lf-sway" style="animation-duration:10.5s;animation-delay:-4.4s"><path d="M0 -6 L1.4 -2.2 L4.6 -3.6 L3.4 -0.6 L6 0.6 L2.6 1.6 L3 4.4 L0.6 2.8 L0 6 L-0.6 2.8 L-3 4.4 L-2.6 1.6 L-6 0.6 L-3.4 -0.6 L-4.6 -3.6 L-1.4 -2.2Z" fill="#e0662f" fill-opacity="0.92" transform="scale(0.99)"/></g></g></g><g style="transform:translate(58.5px,0)"><g class="lf-fall" style="animation-duration:13.4s;animation-delay:-1.4s"><g class="lf-sway" style="animation-duration:12.3s;animation-delay:-2.3s"><path d="M0 5 C-1 3 -5.5 0 -5 -3 C-3 -5 -1 -4.4 0 -3.2 C1 -4.4 3 -5 5 -3 C5.5 0 1 3 0 5Z" fill="#e8b524" fill-opacity="0.92" transform="scale(0.83)"/></g></g></g><g style="transform:translate(65.5px,0)"><g class="lf-fall" style="animation-duration:10.3s;animation-delay:-2.1s"><g class="lf-sway" style="animation-duration:12.7s;animation-delay:-5.4s"><path d="M0 -6 L1.4 -2.2 L4.6 -3.6 L3.4 -0.6 L6 0.6 L2.6 1.6 L3 4.4 L0.6 2.8 L0 6 L-0.6 2.8 L-3 4.4 L-2.6 1.6 L-6 0.6 L-3.4 -0.6 L-4.6 -3.6 L-1.4 -2.2Z" fill="#b8342a" fill-opacity="0.92" transform="scale(0.91)"/></g></g></g><g style="transform:translate(78.9px,0)"><g class="lf-fall" style="animation-duration:11.2s;animation-delay:-2.0s"><g class="lf-sway" style="animation-duration:13.1s;animation-delay:-1.1s"><path d="M0 5 C-1 3 -5.5 0 -5 -3 C-3 -5 -1 -4.4 0 -3.2 C1 -4.4 3 -5 5 -3 C5.5 0 1 3 0 5Z" fill="#f5cf47" fill-opacity="0.92" transform="scale(0.91)"/></g></g></g><g style="transform:translate(94.0px,0)"><g class="lf-fall" style="animation-duration:13.6s;animation-delay:-3.9s"><g class="lf-sway" style="animation-duration:13.9s;animation-delay:-1.6s"><path d="M0 -6 L1.4 -2.2 L4.6 -3.6 L3.4 -0.6 L6 0.6 L2.6 1.6 L3 4.4 L0.6 2.8 L0 6 L-0.6 2.8 L-3 4.4 L-2.6 1.6 L-6 0.6 L-3.4 -0.6 L-4.6 -3.6 L-1.4 -2.2Z" fill="#e0662f" fill-opacity="0.92" transform="scale(0.95)"/></g></g></g><g style="transform:translate(99.2px,0)"><g class="lf-fall" style="animation-duration:12.4s;animation-delay:-0.5s"><g class="lf-sway" style="animation-duration:12.7s;animation-delay:-9.7s"><path d="M0 5 C-1 3 -5.5 0 -5 -3 C-3 -5 -1 -4.4 0 -3.2 C1 -4.4 3 -5 5 -3 C5.5 0 1 3 0 5Z" fill="#f5cf47" fill-opacity="0.92" transform="scale(1.00)"/></g></g></g></g></svg><div class="h-6 flex items-center justify-center mt-8"><canvas id="peaceScopeCanvas" width="128" height="24" class="w-32 h-6 pointer-events-none"></canvas></div></div>'
      },
      {
        kind: 'rain', dot: '#8fa6bf', rgb: [143, 166, 191], light: [214, 226, 240], scopeAmp: 0.8, extra: true,
        title: '비 오는 날',
        soundName: '고르게 내리는 빗소리',
        message: '창밖에 비가\n고르게 내리고 있어요.',
        quote: '빗소리에 생각을 맡겨요',
        visualHtml: '<div class="flex flex-col items-center justify-center -mt-2"><svg viewBox="0 0 120 120" class="w-32 h-32" style="overflow:visible"><circle cx="60" cy="60" r="52" fill="#8fa6bf" fill-opacity="0.12" class="anim-breath" style="transform-box:fill-box;transform-origin:center;"/><path d="M34 52 C24 52 24 38 35 39 C37 28 52 26 56 35 C61 28 76 30 76 41 C86 40 89 52 79 52 Z" fill="#b8c8da" fill-opacity="0.6"/><g stroke="#a9bdd3" stroke-width="1.6" stroke-linecap="round" stroke-opacity="0.75"><line class="anim-rain-a" x1="40" y1="60" x2="38" y2="68"/><line class="anim-rain-b" x1="52" y1="60" x2="50" y2="68"/><line class="anim-rain-c" x1="64" y1="60" x2="62" y2="68"/><line class="anim-rain-a" x1="76" y1="60" x2="74" y2="68" style="animation-delay:-0.5s"/><line class="anim-rain-b" x1="46" y1="72" x2="44" y2="80" style="animation-delay:-0.8s"/><line class="anim-rain-c" x1="70" y1="72" x2="68" y2="80" style="animation-delay:-0.3s"/></g></svg><div class="h-6 flex items-center justify-center mt-10"><canvas id="peaceScopeCanvas" width="128" height="24" class="w-32 h-6 pointer-events-none"></canvas></div></div>'
      },
      {
        kind: 'stream', dot: '#6cc3b4', rgb: [108, 195, 180], light: [214, 244, 238], scopeAmp: 0.8, extra: true,
        title: '양수리 시냇물',
        soundName: '양수리 시냇물 소리',
        message: '맑은 시냇물이\n돌 사이로 졸졸 흘러요.',
        quote: '흐르는 물에 생각을 띄워 보내요',
        visualHtml: '<div class="flex flex-col items-center justify-center -mt-2"><svg viewBox="0 0 120 120" class="w-40 h-40" style="overflow:visible"><defs><clipPath id="smClip"><circle cx="60" cy="60" r="50"/></clipPath><linearGradient id="smBank" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9d9b0"/><stop offset="1" stop-color="#5c9a7c"/></linearGradient><linearGradient id="smWater" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b4ece2"/><stop offset="0.55" stop-color="#7fd0c4"/><stop offset="1" stop-color="#55b2ad"/></linearGradient><radialGradient id="smFade" cx="0.5" cy="0.5" r="0.5"><stop offset="0.75" stop-color="#141718" stop-opacity="0"/><stop offset="1" stop-color="#141718" stop-opacity="0.3"/></radialGradient></defs><circle cx="60" cy="60" r="56" fill="#6cc3b4" fill-opacity="0.12" class="anim-breath" style="transform-box:fill-box;transform-origin:center;"/><g clip-path="url(#smClip)"><rect x="0" y="0" width="120" height="120" fill="url(#smBank)" fill-opacity="0.6"/><path d="M100 0 C80 28 96 48 68 64 C42 78 52 98 22 122" stroke="url(#smWater)" stroke-width="34" fill="none" stroke-linecap="round"/><path d="M100 0 C80 28 96 48 68 64 C42 78 52 98 22 122" stroke="#d8f6f0" stroke-opacity="0.25" stroke-width="20" fill="none" stroke-linecap="round"/><g fill="none" stroke="#ffffff" stroke-linecap="round"><path class="anim-stream-a" d="M93 0 C73 28 89 48 61 64 C35 78 45 98 15 122" stroke-width="1.5" stroke-opacity="0.55"/><path class="anim-stream-b" d="M101 0 C81 28 97 48 69 64 C43 78 53 98 23 122" stroke-width="1.8" stroke-opacity="0.65"/><path class="anim-stream-c" d="M108 0 C88 28 104 48 76 64 C50 78 60 98 30 122" stroke-width="1.3" stroke-opacity="0.5"/><path class="anim-stream-b" d="M97 0 C77 28 93 48 65 64 C39 78 49 98 19 122" stroke-width="1" stroke-opacity="0.4" style="animation-duration:4.1s"/></g><ellipse cx="75" cy="58" rx="6" ry="3.6" fill="#7b938d"/><ellipse class="anim-stream-foam" cx="75" cy="58" rx="8.5" ry="5.2" fill="none" stroke="#ffffff" stroke-width="1" stroke-opacity="0.6"/><ellipse cx="44" cy="90" rx="5" ry="3" fill="#7b938d"/><ellipse class="anim-stream-foam" cx="44" cy="90" rx="7.5" ry="4.6" fill="none" stroke="#ffffff" stroke-width="1" stroke-opacity="0.6" style="animation-delay:-2.2s"/><g fill="#ffffff"><circle class="anim-stream-glint" cx="88" cy="26" r="1.2"/><circle class="anim-stream-glint" cx="62" cy="72" r="1" style="animation-delay:-1.4s"/><circle class="anim-stream-glint" cx="35" cy="106" r="1.1" style="animation-delay:-2.6s"/></g><g stroke="#4f8a68" stroke-width="1.4" stroke-linecap="round" fill="none" class="anim-stream-grass" style="transform-origin:30px 50px"><path d="M24 54 C24 46 22 42 19 38"/><path d="M29 54 C29 45 31 41 34 37"/><path d="M34 55 C33 48 35 44 37 41"/></g><g stroke="#4f8a68" stroke-width="1.4" stroke-linecap="round" fill="none" class="anim-stream-grass" style="transform-origin:96px 90px;animation-delay:-3s"><path d="M92 94 C92 86 90 82 87 78"/><path d="M97 94 C97 85 99 81 102 77"/></g><rect x="0" y="0" width="120" height="120" fill="url(#smFade)"/></g></svg><div class="h-6 flex items-center justify-center mt-8"><canvas id="peaceScopeCanvas" width="128" height="24" class="w-32 h-6 pointer-events-none"></canvas></div></div>'
      }
    ];

    function renderPeaceScene(idx) {
      const scene = peaceScenes[idx % peaceScenes.length];
      const title = document.getElementById('peaceSceneTitle');
      if (title) title.textContent = scene.title;
      if (isSoundOn) setTimeout(syncNativePeaceSound, 0); // 알림의 장면 이름도 바꾼다
      const desc = document.getElementById('peaceSceneDesc');
      if (desc) desc.innerHTML = scene.message.replace(/\n/g, '<br>');
      const quote = document.getElementById('peaceSceneQuote');
      if (quote) quote.textContent = scene.quote;
      const sound = document.getElementById('soundTrackName');
      if (sound) {
        sound.textContent = scene.soundName;
      }
      updateSoundTrackUI();

      const visual = document.getElementById('peaceVisualContent');
      if (visual) visual.innerHTML = scene.visualHtml;
      peaceBreathStart = performance.now();
      peaceGuidePhase = null;
      updatePeaceBreathGuide();

      // 고른 색 동그라미만 또렷하게
      peaceScenes.forEach((_, i) => {
        const tab = document.getElementById(`sceneTab-${i}`);
        if (tab) tab.classList.toggle('on', i === (idx % peaceScenes.length));
      });
    }

    // 색 동그라미 줄 보이기/숨기기
    let peaceTabsHideTimer = null;
    function setPeaceTabsVisible(on) {
      const tabs = document.getElementById('peaceSceneTabs');
      if (peaceTabsHideTimer) { clearTimeout(peaceTabsHideTimer); peaceTabsHideTimer = null; }
      if (tabs) tabs.classList.toggle('tabs-hidden', !on);
    }
    function arePeaceTabsHidden() {
      const tabs = document.getElementById('peaceSceneTabs');
      return !!tabs && tabs.classList.contains('tabs-hidden');
    }
    // 숨어 있는 색 동그라미 줄 자리를 눌렀는가
    function isTapOnPeaceTabsArea(e) {
      const tabs = document.getElementById('peaceSceneTabs');
      if (!tabs || !e || typeof e.clientY !== 'number') return false;
      const r = tabs.getBoundingClientRect();
      return e.clientY >= r.top - 14 && e.clientY <= r.bottom + 14;
    }

    function selectPeaceScene(idx, e) {
      if (e) e.stopPropagation();
      triggerHaptic();
      // 고른 동그라미가 커지는 것을 잠깐 보여 준 뒤 줄째 사르르 물러난다
      if (peaceTabsHideTimer) clearTimeout(peaceTabsHideTimer);
      peaceTabsHideTimer = setTimeout(() => { peaceTabsHideTimer = null; setPeaceTabsVisible(false); }, 700);
      currentPeaceIdx = idx % peaceScenes.length;
      renderPeaceScene(currentPeaceIdx);
      if (isSoundOn) {
        playMeditationSound(currentPeaceIdx);
      }
      startPeaceChromeTimer();
    }

    function cyclePeaceScene(e) {
      if (e) e.stopPropagation();
      triggerHaptic();
      currentPeaceIdx = (currentPeaceIdx + 1) % peaceScenes.length;
      renderPeaceScene(currentPeaceIdx);
      if (isSoundOn) {
        playMeditationSound(currentPeaceIdx);
      }
      startPeaceChromeTimer();
    }

    let peaceChromeTimer = null;
    let isPeaceChromeVisible = true;

    function setPeaceChromeVisibility(visible) {
      isPeaceChromeVisible = visible;
      const topBar = document.getElementById('peaceTopBar');
      const topHeader = document.getElementById('peaceTopHeader');
      const quote = document.getElementById('peaceBottomQuoteContainer');

      const opacityVal = visible ? '1' : '0';
      const pointerVal = visible ? 'auto' : 'none';

      if (topBar) {
        topBar.style.opacity = opacityVal;
        topBar.style.pointerEvents = pointerVal;
      }
      if (topHeader) {
        topHeader.style.opacity = opacityVal;
        topHeader.style.pointerEvents = pointerVal;
      }
      if (quote) {
        quote.style.opacity = opacityVal;
      }
    }

    function startPeaceChromeTimer() {
      if (peaceChromeTimer) {
        clearTimeout(peaceChromeTimer);
        peaceChromeTimer = null;
      }
      // 사용자가 탭과 소리를 편안하게 탐색할 수 있도록 45초 유지 후 서서히 페이드
      peaceChromeTimer = setTimeout(() => {
        setPeaceChromeVisibility(false);
      }, 45000);
    }

    function handlePeaceModalTap(e) {
      if (e) e.stopPropagation();
      // 만약 소리 토글이나 닫기/장면전환 버튼을 직접 눌렀다면 이벤트 버블링에 의한 화면 토글은 제외
      if (e && e.target && e.target.closest('#soundToggleBtn, #peaceTimerBtn, #peaceCloseBtn, #peaceSceneTabs')) {
        startPeaceChromeTimer();
        return;
      }
      
      // 색 동그라미 줄이 숨어 있고 그 자리를 눌렀으면 줄만 다시 피어나게
      if (isPeaceChromeVisible && arePeaceTabsHidden() && isTapOnPeaceTabsArea(e)) {
        setPeaceTabsVisible(true);
        startPeaceChromeTimer();
        return;
      }
      // 사라진 상태면 다시 나타나게 하고 10초 타이머 재시작
      if (!isPeaceChromeVisible) {
        if (isTapOnPeaceTabsArea(e)) setPeaceTabsVisible(true);
        setPeaceChromeVisibility(true);
        startPeaceChromeTimer();
      } else {
        // 이미 나타나 있는 상태에서 터치하면 바로 사라지게 함 (수동 감상 모드 전환)
        setPeaceChromeVisibility(false);
        if (peaceChromeTimer) {
          clearTimeout(peaceChromeTimer);
          peaceChromeTimer = null;
        }
      }
    }

    // ── 앱 밖에서도 소리 이어 듣기 (안드로이드 앱) ──
    // 소리가 켜져 있는 동안 네이티브에 알려, 알림(장면 이름 + 멈춤)과 함께 홈으로 나가거나 화면을 꺼도 소리가 이어지게 한다.
    function syncNativePeaceSound() {
      if (!window.AndroidBridge || typeof window.AndroidBridge.peaceSoundState !== 'function') return;
      try {
        const playing = !!isSoundOn && isWindowOpen('peaceModal');
        const name = peaceScenes[currentPeaceIdx % peaceScenes.length].title;
        window.AndroidBridge.peaceSoundState(playing, name, String(playing ? peaceSleepEndsAt : 0));
      } catch (_) {}
    }
    // 알림의 '멈춤'이나 네이티브 타이머가 부른다
    window.stopPeaceSoundFromNative = function() {
      if (!isSoundOn) return;
      isSoundOn = false;
      updateSoundTrackUI();
      stopMeditationSound(2);
    };

    function handlePeaceSoundClick(e) {
      if (e) e.stopPropagation();
      toggleMeditationAudio();
      startPeaceChromeTimer();
    }

    function openPeaceModal() {
      hideControls();
      syncSystemThemeColor(true);
      const m = document.getElementById('peaceModal');
      if (m) {
        m.classList.remove('hidden');
        m.style.display = 'block';
        void m.offsetWidth;
        m.classList.remove('opacity-0', 'pointer-events-none');
        m.classList.add('opacity-100', 'pointer-events-auto');
      }
      renderPeaceScene(currentPeaceIdx);

      setPeaceTabsVisible(true); // 처음 열 때는 색 동그라미가 보인다
      // 구명튜브 진입 시 기본으로 소리 끔 시작
      isSoundOn = false;
      updateSoundTrackUI();
      stopMeditationSound();
      startPeaceBreathGuide();

      // 진입 시 전체 UI 표시 후 10초 뒤 가운데 이미지만 남고 페이드아웃
      setPeaceChromeVisibility(true);
      startPeaceChromeTimer();
      startPeaceScopeVisualizer();
    }

    function closePeaceModal(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      modalClosingUntil = Date.now() + 500;
      if (peaceChromeTimer) {
        clearTimeout(peaceChromeTimer);
        peaceChromeTimer = null;
      }
      isSoundOn = false;
      updateSoundTrackUI();
      stopMeditationSound(1.0); // 창은 사르르 닫히고 소리도 1초에 걸쳐 잦아든다
      stopPeaceBreathGuide();
      stopPeaceScopeVisualizer();
      syncSystemThemeColor(false);

      const m = document.getElementById('peaceModal');
      if (!m) return;
      m.classList.remove('opacity-100', 'pointer-events-auto');
      m.classList.add('opacity-0', 'pointer-events-none');
      setTimeout(() => {
        if (m.classList.contains('opacity-0')) {
          m.classList.add('hidden');
          m.style.display = 'none';
        }
      }, 250);
      hideControls();
    }

    function openMemoModal() {
      if (cloudWriteBlocked()) return; // 1.2.9: 인터넷이 없으면 보기만
      const backdrop = document.getElementById('memoBackdrop');
      const modal = document.getElementById('memoModal');
      if (backdrop) {
        backdrop.classList.remove('hidden');
        backdrop.style.display = 'block';
        void backdrop.offsetWidth;
        backdrop.classList.remove('opacity-0', 'pointer-events-none');
        backdrop.classList.add('opacity-100', 'pointer-events-auto');
      }
      if (modal) {
        modal.classList.remove('hidden');
        modal.style.display = 'block';
        void modal.offsetWidth;
        modal.classList.remove('opacity-0', 'pointer-events-none', 'translate-y-full');
        modal.classList.add('opacity-100', 'pointer-events-auto', 'translate-y-0');
      }
      setTimeout(() => document.getElementById('memoInput').focus(), 480);
    }
    function safeJsonParse(key, defaultVal) {
      try {
        const item = localStorage.getItem(key);
        if (!item) return defaultVal;
        const parsed = JSON.parse(item);
        return Array.isArray(defaultVal) ? (Array.isArray(parsed) ? parsed : defaultVal) : parsed;
      } catch (e) {
        return defaultVal;
      }
    }

    let patientName = (function() {
      try { return (localStorage.getItem('lifeguard_patient_name') || '').trim(); }
      catch(e) { return ''; }
    })();

    let doctorNotes = (function() {
      const arr = safeJsonParse('lifeguard_doctor_notes', []);
      return arr.map(n => String(n));
    })();
    // 1.2.12 (사용자): 말씀마다 ★(진료 때 꼭 말할 것)와 적은 때(날짜·시). 말씀 목록은 예전처럼 글만 두고
    // (아직 고치지 않은 앱도 그대로 읽게), 덧붙은 것은 글을 열쇠로 따로 둔다: { 글: { at: ISO, star: true } }
    let doctorNoteMeta = (function() {
      const o = safeJsonParse('lifeguard_doctor_notes_meta', {});
      return (o && typeof o === 'object' && !Array.isArray(o)) ? o : {};
    })();
    function noteMeta(t) { const m = doctorNoteMeta[String(t).trim()]; return (m && typeof m === 'object') ? m : {}; }
    function saveDoctorNotes() {
      try {
        localStorage.setItem('lifeguard_doctor_notes_meta', JSON.stringify(doctorNoteMeta));
        localStorage.setItem('lifeguard_doctor_notes', JSON.stringify(doctorNotes));
      } catch (_) {}
    }
    function noteAdded(val) { doctorNoteMeta[String(val).trim()] = { at: new Date().toISOString() }; }
    function noteRemoved(val) {
      const t = String(val).trim();
      if (!doctorNotes.some(n => String(n).trim() === t)) delete doctorNoteMeta[t];
    }
    // ★ 말씀이 늘 위에 (같은 것끼리는 순서 그대로)
    function sortNotesByStar() {
      const st = doctorNotes.filter(n => noteMeta(n).star), rest = doctorNotes.filter(n => !noteMeta(n).star);
      doctorNotes = st.concat(rest);
    }
    // '11.21 20시' (분은 빼고)
    function noteWhen(t) {
      const at = noteMeta(t).at; if (!at) return '';
      const d = new Date(at); if (isNaN(d.getTime())) return '';
      // 1.2.12 (사용자: "11/09 이렇게"): 월·일을 늘 두 자리로 → 날짜가 모두 다섯 글자라 줄이 맞는다
      const p2 = (n) => String(n).padStart(2, '0');
      return `${p2(d.getMonth() + 1)}/${p2(d.getDate())} ${p2(d.getHours())}시`;
    }
    // 글자마다 같은 폭 칸에 넣는다 (이 글꼴은 '1'이 좁아서, 같은 글자 수여도 줄이 어긋났다)
    function noteMonoHtml(str) {
      return String(str).split('').map(ch => `<span style="display: inline-block; width: ${ch === '시' ? '1.1em' : (ch === '/' ? '0.45em' : '0.6em')}; text-align: center;">${escapeHtml(ch)}</span>`).join('');
    }
    // 날짜와 시를 따로 (줄마다 날짜 칸·시 칸을 각각 위아래로 맞추려고): ['11.21', '08시']
    function noteWhenParts(t) { const w = noteWhen(t); if (!w) return null; const i = w.lastIndexOf(' '); return [w.slice(0, i), w.slice(i + 1)]; }
    // 1.2.12 (사용자): 말씀을 적었을 때의 기분 — 말씀 적은 때 **앞뒤 1시간 안에** 적은 기분 중 가장 가까운 것.
    // 그 사이에 적은 기분이 없으면 표시하지 않는다 (사용자: "앞뒤 1시간 사이에 감정 변화 없으면 남기지 마").
    // 따로 저장하지 않고 기분 기록에서 그때그때 찾는다 (예전 말씀도 적은 때가 있으면 보임)
    const NOTE_MOOD_WINDOW_MS = 1 * 3600000;
    const NOTE_MOOD_GLYPH = { '2': '▲', '1': '△', '0': '○', '-1': '▽', '-2': '▼' };
    function noteMood(t) {
      const at = new Date(noteMeta(t).at || '').getTime();
      if (isNaN(at)) return null;
      let best = null, bt = Infinity;
      (moodRecords || []).forEach(m => {
        const mt = new Date(m && m.time || '').getTime();
        if (isNaN(mt) || Math.abs(mt - at) > NOTE_MOOD_WINDOW_MS) return;
        const gap = Math.abs(mt - at);
        if (best === null || gap < bt) { bt = gap; best = [2, 1, 0, -1, -2].includes(m.score) ? m.score : 0; }
      });
      return best;
    }
    function noteMoodColorOn() { try { return !!chartColorOn; } catch (_) { return false; } } // 그래프 색 '칼라'일 때만 색, 흑백이면 한 색
    function toggleMemoStar(idx, e) {
      if (e && e.stopPropagation) e.stopPropagation();
      if (cloudWriteBlocked()) return;
      const t = doctorNotes[idx]; if (t === undefined) return;
      const key = String(t).trim();
      const m = Object.assign({}, noteMeta(t));
      if (m.star) delete m.star; else m.star = true;
      doctorNoteMeta[key] = m;
      // 켠 것은 ★ 묶음 맨 아래로, 끈 것은 ★ 묶음 바로 아래로
      doctorNotes.splice(idx, 1);
      const nStar = doctorNotes.filter(n => noteMeta(n).star).length;
      doctorNotes.splice(nStar, 0, t);
      sortNotesByStar();
      triggerHaptic();
      saveDoctorNotes();
      renderDoctorNotes();
    }

    let moodRecords = (function() {
      const raw = safeJsonParse('lifeguard_mood_records', []);
      return raw.map(m => {
        if (typeof m === 'object' && m !== null) {
          const score = typeof m.score === 'number' && !isNaN(m.score) ? m.score : 0;
          const time = typeof m.time === 'string' ? m.time : new Date().toISOString();
          const sym = typeof m.sym === 'string' ? m.sym : '○';
          return { sym, score, time };
        }
        return { sym: '○', score: 0, time: new Date().toISOString() };
      });
    })();

    let pillRecords = (function() {
      const raw = safeJsonParse('lifeguard_pill_records', []);
      return raw.map(p => {
        if (typeof p === 'string') return { time: p };
        if (typeof p === 'object' && p !== null && typeof p.time === 'string') return { time: p.time };
        return { time: new Date().toISOString() };
      });
    })();

    // 기기 현지 시간 기준 날짜(YYYY-MM-DD). toISOString()은 UTC라 한국에서는 오전 9시 전 기록이 전날로 넘어간다.
    function localDateKey(d) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }

    function getDefaultStartDate() {
      // 기본값은 오늘(새 진료 주기 시작 1일차)
      return localDateKey(new Date());
    }

    let lastVisitDate = (function() {
      try {
        const d = localStorage.getItem('lifeguard_last_visit_date');
        if (d && !isNaN(new Date(d).getTime())) return d;
      } catch(e) {}
      return getDefaultStartDate();
    })();

    function updatePatientNameSim(name) {
      patientName = (name || '').trim();
      try { localStorage.setItem('lifeguard_patient_name', patientName); } catch(e) {}
      const titleText = document.getElementById('reportTitleText');
      const badge = document.getElementById('periodPatientBadge');
      const input = document.getElementById('settingsPatientNameInput');
      if (input && input.value !== patientName) {
        input.value = patientName;
      }
      if (titleText) {
        titleText.textContent = patientName ? `함께 보는 기록 · ${patientName}님` : '함께 보는 기록';
      }
      if (badge) {
        badge.textContent = patientName ? `${patientName}님 진료 참고자료` : '병원 진료용 참고자료';
      }
    }

    function editPatientNameSim() {
      const res = prompt('이름 또는 닉네임을 입력하세요 (선택사항, 비우면 숨김):', patientName);
      if (res !== null) {
        updatePatientNameSim(res);
      }
    }

    // 복약 기록 관리 설정 UI 업데이트 및 토글
    function updateMedicationSettingUI() {
      const toggleBtn = document.getElementById('medToggleBtn');
      const toggleCircle = document.getElementById('medToggleCircle');
      const statusText = document.getElementById('medSettingStatusText');
      const reportStatsCard = document.getElementById('reportStatsCard');
      const effective = getEffectiveTheme(currentTheme);
      const isDark = effective === 'dark';
      const isNeutral = effective === 'neutral';

      const activeBg = isDark ? '#9ec0c4' : (isNeutral ? '#455a5c' : '#597075');
      const activeTextColor = isDark ? '#9ec0c4' : (isNeutral ? '#455a5c' : '#597075');
      const offBg = isDark ? '#343a3d' : '#d1d5db';

      if (toggleBtn && toggleCircle) {
        if (isMedicationEnabled) {
          toggleBtn.style.backgroundColor = activeBg;
          toggleCircle.style.transform = 'translateX(20px)';
        } else {
          toggleBtn.style.backgroundColor = offBg;
          toggleCircle.style.transform = 'translateX(0px)';
        }
      }

      if (statusText) {
        if (isMedicationEnabled) {
          statusText.textContent = '현재: 복약 기록 사용 중';
          statusText.style.color = activeTextColor;
        } else {
          statusText.textContent = '현재: 복약 기록 끔 (기분만 기록)';
          statusText.style.color = isDark ? '#889295' : '#6b7280';
        }
      }

      if (reportStatsCard) {
        reportStatsCard.style.display = 'none';
      }

      // 안드로이드 홈 위젯의 캡슐도 같은 설정을 따른다
      try {
        if (window.AndroidBridge && typeof window.AndroidBridge.setMedicationEnabled === 'function') {
          window.AndroidBridge.setMedicationEnabled(!!isMedicationEnabled);
        }
      } catch (_) {}

      if (!isMedicationEnabled) {
        const pillSection = document.getElementById('pillSection');
        if (pillSection) {
          pillSection.style.display = 'none';
          pillSection.classList.add('opacity-0', 'pointer-events-none');
          pillSection.classList.remove('opacity-100', 'pointer-events-auto');
        }
        pillVisible = false;
      }
    }

    function toggleMedicationSetting() {
      isMedicationEnabled = !isMedicationEnabled;
      try {
        localStorage.setItem('lifeguard_med_enabled', isMedicationEnabled.toString());
      } catch (_) {}
      updateMedicationSettingUI();
      if (!isMedicationEnabled && pillVisible) {
        hidePill();
      }
      renderReportData();
    }

    // 매일 기분 기록 알림 설정 (기본: 켜짐, 저녁 6시 18:00) 및 데일리요 스타일 기분 선택창
    let isAlarmEnabled = (function() {
      try {
        const v = localStorage.getItem('lifeguard_alarm_enabled');
        if (v === 'false') return false;
        if (v === 'true') return true;
      } catch (_) {}
      return true;
    })();

    let alarmTime = (function() {
      try {
        const t = localStorage.getItem('lifeguard_alarm_time');
        if (t && /^\d{2}:\d{2}$/.test(t)) return t;
      } catch (_) {}
      return '18:00';
    })();

    // 1.2.11 (사용자: 하루 여러 번 알림): 시각 여럿. 첫째는 예전 alarmTime 자리 그대로 (lifeguard_alarm_time도 같이 적는다)
    const ALARM_MAX = 5;
    let alarmTimes = (function() {
      try {
        const a = JSON.parse(localStorage.getItem('lifeguard_alarm_times') || 'null');
        if (Array.isArray(a)) { const ok = a.filter(t => typeof t === 'string' && /^\d{2}:\d{2}$/.test(t)).slice(0, ALARM_MAX); if (ok.length) return ok; }
      } catch (_) {}
      return [alarmTime];
    })();
    alarmTime = alarmTimes[0];
    function saveAlarmTimes() {
      alarmTime = alarmTimes[0];
      try {
        localStorage.setItem('lifeguard_alarm_times', JSON.stringify(alarmTimes));
        localStorage.setItem('lifeguard_alarm_time', alarmTime);
      } catch (_) {}
    }
    function alarmTimesText() { return [...new Set(alarmTimes)].sort().map(formatAlarmTimeKorean).join(' · '); }

    let dailyCheckinMedChecked = false;
    let dailyCheckinMood = null; // { sym, score, idx } : 고른 도형 (아직 저장 전)

    function formatAlarmTimeKorean(timeStr) {
      const parts = (timeStr || '18:00').split(':');
      const h = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10);
      if (isNaN(h) || isNaN(m)) return '오후 6:00';
      const ampm = h < 12 ? '오전' : '오후';
      const h12 = h % 12 === 0 ? 12 : h % 12;
      return `${ampm} ${h12}:${String(m).padStart(2, '0')}`;
    }

    function syncAlarmWithNative() {
      try {
        const parts = (alarmTime || '18:00').split(':');
        const hour = parseInt(parts[0], 10);
        const minute = parseInt(parts[1], 10);
        if (window.AndroidBridge && typeof window.AndroidBridge.setDailyAlarms === 'function') {
          window.AndroidBridge.setDailyAlarms(Boolean(isAlarmEnabled), [...new Set(alarmTimes)].sort().join(','));
        } else if (window.AndroidBridge && typeof window.AndroidBridge.setDailyAlarm === 'function') {
          window.AndroidBridge.setDailyAlarm(
            Boolean(isAlarmEnabled),
            isNaN(hour) ? 18 : hour,
            isNaN(minute) ? 0 : minute
          );
        }
      } catch (err) {
        console.warn('syncAlarmWithNative error:', err);
      }
    }

    function updateAlarmSettingUI() {
      // 정해진 시각 알림은 안드로이드 앱에서만 된다. 웹(아이폰 포함)에서는 울릴 수 없으니 이 칸을 숨긴다.
      const alarmCard = document.getElementById('settingsAlarmCard');
      if (alarmCard) alarmCard.style.display = window.AndroidBridge ? '' : 'none';
      const effective = getEffectiveTheme(currentTheme);
      const isDark = effective === 'dark';
      const isNeutral = effective === 'neutral';

      const activeBg = isDark ? '#9ec0c4' : (isNeutral ? '#455a5c' : '#597075');
      const activeTextColor = isDark ? '#9ec0c4' : (isNeutral ? '#455a5c' : '#597075');
      const offBg = isDark ? '#343a3d' : '#d1d5db';

      const card = document.getElementById('settingsAlarmCard');
      const title = document.getElementById('settingsAlarmTitle');
      const toggleBtn = document.getElementById('alarmToggleBtn');
      const toggleCircle = document.getElementById('alarmToggleCircle');
      const timeBox = document.getElementById('settingsAlarmTimeBox');
      const statusText = document.getElementById('alarmSettingStatusText');
      const timeInput = document.getElementById('alarmTimeInput');
      const desc = document.getElementById('settingsAlarmDesc');
      const testBtn = document.getElementById('alarmTestNotifyBtn');

      if (card) {
        card.className = isDark
          ? "bg-[#222628] rounded-2xl p-3.5 mb-4 border border-[#333a3d] shadow-sm text-xs text-white/80 space-y-2.5 transition-colors"
          : (isNeutral
            ? "bg-white/70 rounded-2xl p-3.5 mb-4 border border-[#dce2dc] shadow-sm text-xs text-gray-700 space-y-2.5 transition-colors"
            : "bg-white rounded-2xl p-3.5 mb-4 border border-gray-100 shadow-sm text-xs text-gray-700 space-y-2.5 transition-colors");
      }
      if (title) {
        title.className = `font-bold text-[13px] flex items-center gap-1.5 ${isDark ? 'text-[#9ec0c4]' : (isNeutral ? 'text-[#455a5c]' : 'text-[#597075]')}`;
      }
      if (toggleBtn && toggleCircle) {
        toggleBtn.setAttribute('aria-checked', isAlarmEnabled ? 'true' : 'false');
        if (isAlarmEnabled) {
          toggleBtn.style.backgroundColor = activeBg;
          toggleCircle.style.transform = 'translateX(20px)';
        } else {
          toggleBtn.style.backgroundColor = offBg;
          toggleCircle.style.transform = 'translateX(0px)';
        }
      }
      if (timeBox) {
        timeBox.className = isDark
          ? "flex items-center justify-between gap-3 bg-[#191d1e] rounded-xl px-3 py-2 border border-[#333a3d] transition-colors"
          : (isNeutral
            ? "flex items-center justify-between gap-3 bg-white rounded-xl px-3 py-2 border border-[#dce2dc] transition-colors"
            : "flex items-center justify-between gap-3 bg-[#f4f7f8] rounded-xl px-3 py-2 border border-transparent transition-colors");
      }
      if (timeInput) {
        if (timeInput.value !== alarmTime) timeInput.value = alarmTime;
        timeInput.disabled = !isAlarmEnabled;
        const chip = document.getElementById('alarmTimeChip');
        const txt = document.getElementById('alarmTimeText');
        if (txt) txt.textContent = formatAlarmTimeKorean(alarmTime);
        if (chip) chip.className = isDark
          ? `text-[13px] font-bold px-3 py-1.5 rounded-lg bg-[#222628] text-[#9ec0c4] border border-[#333a3d] ${isAlarmEnabled ? '' : 'opacity-40'}`
          : (isNeutral
            ? `text-[13px] font-bold px-3 py-1.5 rounded-lg bg-[#f4f7f2] text-[#455a5c] border border-[#dce2dc] ${isAlarmEnabled ? '' : 'opacity-40'}`
            : `text-[13px] font-bold px-3 py-1.5 rounded-lg bg-white text-[#597075] border border-gray-200 ${isAlarmEnabled ? '' : 'opacity-40'}`);
      }
      renderAlarmExtra(isDark, isNeutral);
      if (statusText) {
        if (isAlarmEnabled) {
          statusText.textContent = `켜짐 · 매일 ${alarmTimesText()}`;
          statusText.style.color = activeTextColor;
        } else {
          statusText.textContent = '꺼짐';
          statusText.style.color = isDark ? '#889295' : '#6b7280';
        }
      }
      if (desc) {
        desc.className = isDark ? "leading-relaxed text-[11px] text-white/50" : "leading-relaxed text-[11px] text-gray-500";
      }
      if (testBtn) {
        if (isDark) {
          testBtn.className = "w-full py-2 px-2 rounded-xl border border-[#333a3d] bg-[#191d1e] hover:bg-white/5 text-white/80 text-[11px] font-semibold transition flex items-center justify-center gap-1 cursor-pointer active:scale-95 whitespace-nowrap";
        } else if (isNeutral) {
          testBtn.className = "w-full py-2 px-2 rounded-xl border border-[#dce2dc] bg-white hover:bg-gray-50 text-gray-700 text-[11px] font-semibold transition flex items-center justify-center gap-1 cursor-pointer active:scale-95 whitespace-nowrap";
        } else {
          testBtn.className = "w-full py-2 px-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-[11px] font-semibold transition flex items-center justify-center gap-1 cursor-pointer active:scale-95 whitespace-nowrap";
        }
      }

      // 데일리요 스타일 기분 선택창(#dailyCheckinModal) 테마 동기화
      const checkinCard = document.getElementById('dailyCheckinCard');
      const checkinBadge = document.getElementById('dailyCheckinBadge');
      const checkinTitle = document.getElementById('dailyCheckinTitle');
      const checkinDesc = document.getElementById('dailyCheckinDesc');
      const checkinLaterBtn = document.getElementById('dailyCheckinLaterBtn');
      const checkinBtns = document.querySelectorAll('#dailyCheckinShapeGrid .checkin-shape-btn');

      if (checkinCard) {
        const isScaled = !checkinCard.classList.contains('scale-95');
        const scaleCls = isScaled ? 'scale-100' : 'scale-95';
        checkinCard.className = isDark
          ? `bg-[#222628] text-white rounded-3xl p-5 shadow-2xl w-full max-w-[288px] text-center transform ${scaleCls} transition-all duration-200 border border-[#333a3d] cursor-default`
          : (isNeutral
            ? `bg-[#f4f7f2] text-[#2c3e40] rounded-3xl p-5 shadow-2xl w-full max-w-[288px] text-center transform ${scaleCls} transition-all duration-200 border border-[#dce2dc] cursor-default`
            : `bg-white text-[#2c3e40] rounded-3xl p-5 shadow-2xl w-full max-w-[288px] text-center transform ${scaleCls} transition-all duration-200 border border-gray-100 cursor-default`);
      }
      if (checkinBadge) {
        checkinBadge.className = isDark
          ? "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#9ec0c4]/15 text-[#9ec0c4] mb-2"
          : (isNeutral
            ? "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#455a5c]/15 text-[#455a5c] mb-2"
            : "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#597075]/10 text-[#597075] mb-2");
      }
      if (checkinTitle) {
        checkinTitle.className = isDark
          ? "text-sm font-bold text-[#9ec0c4] mb-1"
          : (isNeutral ? "text-sm font-bold text-[#455a5c] mb-1" : "text-sm font-bold text-[#597075] mb-1");
      }
      if (checkinDesc) {
        checkinDesc.className = isDark
          ? "text-[11px] text-white/70 leading-relaxed mb-3.5"
          : "text-[11px] text-gray-500 leading-relaxed mb-3.5";
      }
      if (checkinLaterBtn) {
        checkinLaterBtn.className = isDark
          ? "w-full py-2 rounded-xl text-[11px] text-white/45 hover:text-white/80 font-medium transition cursor-pointer"
          : "w-full py-2 rounded-xl text-[11px] text-gray-400 hover:text-gray-600 font-medium transition cursor-pointer";
      }
      checkinBtns.forEach(btn => {
        btn.className = isDark
          ? "checkin-shape-btn h-12 rounded-2xl border border-[#333a3d] bg-[#191d1e] hover:border-[#9ec0c4] hover:bg-[#9ec0c4]/15 flex items-center justify-center text-[#9ec0c4] transition active:scale-90 cursor-pointer"
          : (isNeutral
            ? "checkin-shape-btn h-12 rounded-2xl border border-[#dce2dc] bg-white hover:border-[#455a5c] hover:bg-[#455a5c]/10 flex items-center justify-center text-[#455a5c] transition active:scale-90 cursor-pointer"
            : "checkin-shape-btn h-12 rounded-2xl border border-gray-200 bg-[#f4f7f8] hover:border-[#597075] hover:bg-[#597075]/10 flex items-center justify-center text-[#597075] transition active:scale-90 cursor-pointer");
      });

      updateDailyCheckinMedUI();
    }

    // 더한 알림 줄: 시각 칩(누르면 시각 고르기) + ✕, 맨 아래 '+ 알림 추가'
    function renderAlarmExtra(isDark, isNeutral) {
      const box = document.getElementById('alarmExtraList');
      if (!box) return;
      const chipCls = isDark
        ? 'bg-[#222628] text-[#9ec0c4] border border-[#333a3d]'
        : (isNeutral ? 'bg-[#f4f7f2] text-[#455a5c] border border-[#dce2dc]' : 'bg-white text-[#597075] border border-gray-200');
      const accent = isDark ? '#9ec0c4' : (isNeutral ? '#455a5c' : '#597075');
      const off = isAlarmEnabled ? '' : 'opacity-40';
      let html = '';
      for (let i = 1; i < alarmTimes.length; i++) {
        html += `<div class="flex justify-end"><div class="flex items-center" style="gap:10px">` + // 첫 줄처럼 바탕 없이 (#settingsAlarmTimeBox와 같은 간격)
          `<span class="alarm-extra-chip relative inline-flex items-center whitespace-nowrap text-[13px] font-bold px-3 py-1.5 rounded-lg cursor-pointer ${chipCls} ${off}">${formatAlarmTimeKorean(alarmTimes[i])}` +
          `<input type="time" value="${alarmTimes[i]}" ${isAlarmEnabled ? '' : 'disabled'} onchange="updateAlarmTimeAt(${i}, this.value)" aria-label="알림 시각 ${i + 1}" style="position:absolute;inset:0;width:100%;height:100%;opacity:0;border:0;padding:0;margin:0;cursor:pointer;font-size:16px;"></span>` +
          `<button type="button" onclick="removeAlarmAt(${i}, event)" aria-label="이 알림 지우기" class="shrink-0 flex items-center justify-center rounded-full text-[15px] font-bold" style="width:44px;height:24px;color:${accent};opacity:.7">✕</button>` +
          `</div></div>`;
      }
      if (alarmTimes.length < ALARM_MAX) {
        // 1.2.11 (사용자): '+'만, 스위치 아래 ✕와 같은 줄(너비 44)
        html += `<div class="flex justify-end"><button type="button" onclick="addAlarmTime(event)" aria-label="알림 추가" class="shrink-0 flex items-center justify-center rounded-full font-bold" style="width:44px;height:28px;font-size:20px;line-height:1;color:${accent};background:${isDark ? 'rgba(158,192,196,.12)' : 'rgba(89,112,117,.08)'}">+</button></div>`;
      }
      box.innerHTML = html;
    }
    function addAlarmTime(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      if (alarmTimes.length >= ALARM_MAX) return;
      triggerHaptic();
      // 새 시각: 마지막 알림 3시간 뒤 (이미 있으면 한 시간씩 뒤로)
      const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
      const fmt = (v) => `${String(Math.floor(v / 60) % 24).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`;
      let v = (toMin(alarmTimes[alarmTimes.length - 1]) + 180) % 1440;
      if (v >= 23 * 60 || v < 7 * 60) v = 9 * 60; // 밤중이면 아침 9시로
      for (let k = 0; k < 24 && alarmTimes.includes(fmt(v)); k++) v = (v + 60) % 1440;
      alarmTimes.push(fmt(v));
      isAlarmEnabled = true;
      try { localStorage.setItem('lifeguard_alarm_enabled', 'true'); } catch (_) {}
      saveAlarmTimes();
      updateAlarmSettingUI();
      syncAlarmWithNative();
      // 더한 줄의 시각 고르는 창을 바로 연다 (안 되는 폰이면 칸을 눌러 고르면 된다)
      try { const ins = document.querySelectorAll('#alarmExtraList input[type=time]'); const last = ins[ins.length - 1]; if (last && last.showPicker) last.showPicker(); } catch (_) {}
    }
    function updateAlarmTimeAt(i, v) {
      if (!v || !/^\d{2}:\d{2}$/.test(v) || i < 0 || i >= alarmTimes.length) return;
      if (i === 0) { updateAlarmTimeSetting(v); return; }
      triggerHaptic();
      alarmTimes[i] = v;
      isAlarmEnabled = true;
      try { localStorage.setItem('lifeguard_alarm_enabled', 'true'); } catch (_) {}
      saveAlarmTimes();
      updateAlarmSettingUI();
      syncAlarmWithNative();
      showToast(`매일 ${alarmTimesText()}에 알림을 보내드립니다 🔔`);
    }
    function removeAlarmAt(i, e) {
      if (e && e.stopPropagation) e.stopPropagation();
      if (i < 1 || i >= alarmTimes.length) return;
      triggerHaptic();
      alarmTimes.splice(i, 1);
      saveAlarmTimes();
      updateAlarmSettingUI();
      syncAlarmWithNative();
      showToast(`매일 ${alarmTimesText()}에 알림을 보내드립니다 🔔`);
    }

    function toggleAlarmSetting() {
      triggerHaptic();
      isAlarmEnabled = !isAlarmEnabled;
      try {
        localStorage.setItem('lifeguard_alarm_enabled', isAlarmEnabled.toString());
      } catch (_) {}
      updateAlarmSettingUI();
      syncAlarmWithNative();
      if (isAlarmEnabled) {
        showToast(`매일 ${alarmTimesText()} 기분 기록 알림이 켜졌습니다 🔔`);
      } else {
        showToast('매일 기분 기록 알림이 꺼졌습니다.');
      }
    }

    function updateAlarmTimeSetting(newTime) {
      if (!newTime || !/^\d{2}:\d{2}$/.test(newTime)) return;
      triggerHaptic();
      alarmTimes[0] = newTime;
      isAlarmEnabled = true;
      try { localStorage.setItem('lifeguard_alarm_enabled', 'true'); } catch (_) {}
      saveAlarmTimes();
      updateAlarmSettingUI();
      syncAlarmWithNative();
      showToast(`매일 ${alarmTimesText()}에 기분 선택 알림을 보내드립니다 🔔`);
    }

    function updateDailyCheckinMedUI() {
      const wrap = document.getElementById('dailyCheckinMedWrap');
      const btn = document.getElementById('dailyCheckinMedBtn');
      const icon = document.getElementById('dailyCheckinMedCheckIcon');
      if (!wrap || !btn || !icon) return;

      if (!isMedicationEnabled) {
        wrap.classList.add('hidden');
        return;
      }
      // 캡슐은 도형을 고른 다음 차례에만 보인다 (기분을 고를 때는 알약이 보이지 않게)
      wrap.classList.toggle('hidden', dailyCheckinStep !== 'med');

      const effective = getEffectiveTheme(currentTheme);
      const isDark = effective === 'dark';
      const isNeutral = effective === 'neutral';

      const c = isDark ? '#9ec0c4' : (isNeutral ? '#455a5c' : '#597075');
      const base = "mx-auto w-16 h-11 rounded-2xl flex items-center justify-center transition cursor-pointer active:scale-95 ";
      btn.style.color = c;
      btn.setAttribute('aria-pressed', dailyCheckinMedChecked ? 'true' : 'false');
      updateDailyCheckinCloseLabel();
      if (dailyCheckinMedChecked) {
        btn.className = base + "border-2";
        btn.style.borderColor = c;
        btn.style.backgroundColor = isDark ? 'rgba(158,192,196,0.15)' : 'rgba(89,112,117,0.12)';
        btn.style.opacity = '1';
      } else {
        btn.className = base + "border";
        btn.style.borderColor = isDark ? '#333a3d' : '#e5e7eb';
        btn.style.backgroundColor = 'transparent';
        btn.style.opacity = '0.45';
      }
    }

    function toggleDailyCheckinMed(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      if (dailyCheckinClosing) return;
      triggerHaptic();
      dailyCheckinMedChecked = !dailyCheckinMedChecked;
      updateDailyCheckinMedUI();
      if (dailyCheckinMedChecked && dailyCheckinMood) finishDailyCheckin();
    }

    let dailyCheckinStep = 'mood';     // 'mood': 도형 고르는 차례, 'med': 캡슐 차례
    let dailyCheckinClosing = false;   // 저장하고 닫히는 중. 이때 누른 것은 받지 않는다 (두 번 눌러 기록이 두 개 생기지 않게)

    function openDailyCheckinModal() {
      if (cloudWriteBlocked()) return; // 1.2.9: 인터넷이 없으면 보기만
      hideIntro();
      triggerHaptic();
      dailyCheckinMedChecked = false;
      updateDailyCheckinMedUI();

      dailyCheckinMood = null;
      dailyCheckinStep = 'mood';
      dailyCheckinClosing = false;
      updateDailyCheckinShapeUI();
      updateDailyCheckinMedUI();

      const modal = document.getElementById('dailyCheckinModal');
      const card = document.getElementById('dailyCheckinCard');
      if (!modal || !card) return;
      modal.classList.remove('hidden');
      modal.style.display = 'flex';
      void modal.offsetWidth;
      modal.classList.remove('opacity-0', 'pointer-events-none');
      modal.classList.add('opacity-100', 'pointer-events-auto');
      modal.style.pointerEvents = 'auto';
      card.style.pointerEvents = 'auto';
      card.classList.remove('scale-95');
      card.classList.add('scale-100');
    }

    function closeDailyCheckinModal(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      modalClosingUntil = Date.now() + 450;
      const modal = document.getElementById('dailyCheckinModal');
      const card = document.getElementById('dailyCheckinCard');
      if (!modal || !card) return;
      modal.classList.remove('opacity-100', 'pointer-events-auto');
      modal.classList.add('opacity-0', 'pointer-events-none');
      modal.style.pointerEvents = 'none';
      card.style.pointerEvents = 'none';
      card.classList.remove('scale-100');
      card.classList.add('scale-95');
      setTimeout(() => {
        if (modal.classList.contains('opacity-0')) {
          modal.classList.add('hidden');
          modal.style.display = 'none';
        }
      }, 220);
    }

    // 아래 버튼 글자: 아무것도 안 눌렀으면 '닫기', 하나라도 눌렀으면 저장된다는 것을 알려준다.
    // (약을 안 먹은 날, 창을 닫으려고 캡슐을 그냥 누르는 일이 없게. 기분·복약 같은 낱말은 쓰지 않는다)
    function updateDailyCheckinCloseLabel() {
      const btn = document.getElementById('dailyCheckinLaterBtn');
      if (!btn) return;
      const hasInput = !!dailyCheckinMood || (isMedicationEnabled && dailyCheckinMedChecked);
      btn.textContent = hasInput ? '이대로 저장하고 닫기' : '닫기';
    }

    // 고른 도형만 테두리로 표시 (글자 없음)
    function updateDailyCheckinShapeUI() {
      updateDailyCheckinCloseLabel();
      const grid = document.getElementById('dailyCheckinShapeGrid');
      if (grid) grid.classList.toggle('hidden', dailyCheckinStep === 'med');
      const effective = getEffectiveTheme(currentTheme);
      const c = effective === 'dark' ? '#9ec0c4' : (effective === 'neutral' ? '#455a5c' : '#597075');
      document.querySelectorAll('#dailyCheckinShapeGrid .checkin-shape-btn').forEach((b, i) => {
        const on = !!dailyCheckinMood && dailyCheckinMood.idx === i;
        b.style.boxShadow = on ? `inset 0 0 0 2px ${c}` : '';
        b.style.opacity = dailyCheckinMood && !on ? '0.45' : '';
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }

    // 도형을 고른다. 복약 기록을 쓰면 이어서 캡슐 차례가 나오고, 캡슐까지 눌러야 저장되고 닫힌다.
    function recordMoodFromCheckin(sym, score, clickedIdx, e) {
      if (e && e.stopPropagation) e.stopPropagation();
      if (dailyCheckinClosing) return;
      triggerHaptic();
      const picked = { sym, score, idx: clickedIdx };
      dailyCheckinMood = picked;
      updateDailyCheckinShapeUI();
      if (!isMedicationEnabled || dailyCheckinMedChecked) { finishDailyCheckin(); return; }
      // 고른 표시가 잠깐 보인 뒤, 도형은 물러나고 캡슐 차례로 넘어간다
      setTimeout(() => {
        if (dailyCheckinClosing || dailyCheckinMood !== picked) return;
        showDailyCheckinMedStep();
      }, 200);
    }

    function showDailyCheckinMedStep() {
      dailyCheckinStep = 'med';
      updateDailyCheckinShapeUI();
      updateDailyCheckinMedUI();
    }

    // 입력한 것만 저장하고 창을 닫는다.
    function saveDailyCheckinEntries() {
      const wantMed = isMedicationEnabled && dailyCheckinMedChecked;
      if (!dailyCheckinMood && !wantMed) return false;
      try {
        const nowIso = new Date().toISOString();
        if (dailyCheckinMood) {
          moodRecords.push({ sym: dailyCheckinMood.sym, score: dailyCheckinMood.score, time: nowIso });
          localStorage.setItem('lifeguard_mood_records', JSON.stringify(moodRecords));
        }
        if (wantMed) {
          pillRecords.push({ time: nowIso });
          localStorage.setItem('lifeguard_pill_records', JSON.stringify(pillRecords));
        }
        renderReportData();
      } catch (err) {
        console.warn('saveDailyCheckinEntries error:', err);
      }
      return true;
    }

    function finishDailyCheckin() {
      if (dailyCheckinClosing) return;
      // 1.2.12: 창을 열어 둔 사이 인터넷이 끊겼으면 적지 않고, 고른 것을 그대로 둔 채 창도 열어 둔다
      if ((dailyCheckinMood || (isMedicationEnabled && dailyCheckinMedChecked)) && cloudWriteBlocked()) return;
      dailyCheckinClosing = true;
      const saved = saveDailyCheckinEntries();
      dailyCheckinMood = null;
      // 고른 표시가 잠깐 보이고 나서 사르르 닫히게
      setTimeout(() => {
        closeDailyCheckinModal();
        closeSettingsModal();
        hideControls();
        if (!saved) return;
        // 글자 안내 없이 첫 화면과 같은 파문 피드백만 (주변에 기분·복약이 드러나지 않게)
        const screen = document.getElementById('phoneScreen');
        if (screen) {
          const rect = screen.getBoundingClientRect();
          triggerTouchEffect(rect.left + rect.width / 2, rect.top + rect.height * 0.48, true);
        }
        const fb = document.getElementById('moodFeedback');
        if (fb) {
          fb.classList.remove('opacity-0', 'anim-feedback');
          void fb.offsetWidth;
          fb.classList.add('anim-feedback');
        }
      }, 220);
    }

    // 아래 '닫기 / 이대로 저장하고 닫기' 버튼 (뒤로가기도 같음): 그때까지 입력한 것은 버리지 않고 저장하고 닫는다
    function dismissDailyCheckin(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      if (dailyCheckinClosing) return;
      triggerHaptic();
      if (dailyCheckinMood || (isMedicationEnabled && dailyCheckinMedChecked)) {
        finishDailyCheckin();
      } else {
        closeDailyCheckinModal();
      }
    }

    // 선택창이 이미 열려 있고 무언가 고른 상태면, 새로 열어 고른 것을 지우지 않고 그대로 둔다
    function isDailyCheckinInProgress() {
      return isWindowOpen('dailyCheckinModal') && !dailyCheckinClosing &&
        (!!dailyCheckinMood || (isMedicationEnabled && dailyCheckinMedChecked));
    }

    // 안드로이드 홈 위젯의 캡슐을 누르면: 캡슐이 눌린 채로 선택창을 열고, 도형을 고르면 저장
    // 1.2.12: 알림으로 들어오면 그 위에 남을 수 있던 창(잠·설문·크게 보기·보내기·작은 창)도 닫는다
    function closeOverlaysForCheckin() {
      try {
        if (cloudSheetOpen()) closeCloudSheet();
        if (isWindowOpen('sleepModal')) closeSleepModal();
        if (isWindowOpen('surveyModal')) closeSurvey();
        if (isWindowOpen('chartZoom')) closeChartZoom();
        if (isWindowOpen('reportShare')) closeReportShare();
      } catch (_) {}
    }
    window.openDailyCheckinWithMedFromNative = function() {
      if (isDailyCheckinInProgress()) return;
      closeOverlaysForCheckin();
      closeSettingsModal(); closeReportModal(); closePeaceModal(); saveAndCloseMemo();
      setTimeout(() => {
        openDailyCheckinModal();
        if (isMedicationEnabled) {
          dailyCheckinMedChecked = true;
          updateDailyCheckinMedUI();
        }
      }, 120);
    };

    // 안드로이드 상단 알림 본문 터치 시 호출: 데일리요 스타일 기분 선택창 즉시 오픈
    window.openDailyCheckinModalFromNative = function() {
      if (isDailyCheckinInProgress()) return;
      closeOverlaysForCheckin();
      closeSettingsModal();
      closeReportModal();
      closePeaceModal();
      saveAndCloseMemo();
      setTimeout(() => {
        openDailyCheckinModal();
      }, 120);
    };

    // 안드로이드 상단 알림 내부 5개 도형(▲ △ ○ ▽ ▼) 직접 터치 시 호출: 즉시 기록 & 파문 연출
    // 1.3.0 (사용자 12.5 "알림이 떠서 누르면, 앱이 열리지 않고, 데이터가 반영되게" → "기분 기록 입력 후 사라지고 복약 기록하게"):
    // 매일 알림의 도형·캡슐은 앱을 열지 않고 폰(PendingRecords)에 모아 둔다. 앱이 열리거나 돌아오면 안드로이드가 이것을 부른다.
    // DB와 맞추는 중이면 끝난 뒤에 넣는다(맞추기 전 옛 사본 위에 적으면 다른 곳 기록을 덮을 수 있어서). 넣은 것만 폰에서 지운다.
    // 기분·약은 누른 그때 시각 그대로. 같은 시각 기록이 이미 있으면 다시 넣지 않는다.
    let nativePendingTries = 0, nativePendingTimer = null;
    // 앱이 돌아올 때 DB 다시 보기(visibilitychange)가 먼저 시작되도록 조금 뒤에. 화면이 안 보이면(뒤에 있음) 돌아올 때 넣는다
    window.applyNativePending = function() {
      clearTimeout(nativePendingTimer);
      nativePendingTimer = setTimeout(applyNativePendingNow, 800);
    };
    function applyNativePendingNow() {
      const br = window.AndroidBridge;
      if (document.visibilityState === 'hidden') return;
      if (!br || typeof br.peekPendingRecords !== 'function') return;
      let list = [];
      try { list = JSON.parse(br.peekPendingRecords() || '[]'); } catch (_) { list = []; }
      if (!Array.isArray(list) || !list.length) { nativePendingTries = 0; return; }
      const waiting = cloudAvailable() && cloudOn() && (cloud.syncing || !cloud.checked || cloudOffline());
      if (waiting) {
        if (nativePendingTries++ < 40) nativePendingTimer = setTimeout(applyNativePendingNow, 1500); // 1분쯤 기다려 본다. 그래도면 다음에 열 때
        return;
      }
      nativePendingTries = 0;
      const symMap = { '2': '▲', '1': '△', '0': '○', '-1': '▽', '-2': '▼' };
      const moodTimes = new Set(moodRecords.map(r => r.time));
      const pillTimes = new Set(pillRecords.map(r => r.time));
      const done = [];
      let mood = 0, pill = 0;
      list.forEach(x => {
        if (!x || !x.id) return;
        const at = Number(x.at);
        if (!isFinite(at) || at <= 0) { done.push(x.id); return; }
        const time = new Date(at).toISOString();
        if (x.k === 'mood') {
          const sc = [2, 1, 0, -1, -2].includes(Number(x.score)) ? Number(x.score) : 0;
          if (!moodTimes.has(time)) { moodRecords.push({ sym: symMap[String(sc)], score: sc, time }); moodTimes.add(time); mood++; }
        } else if (x.k === 'pill') {
          if (!pillTimes.has(time)) { pillRecords.push({ time }); pillTimes.add(time); pill++; }
        }
        done.push(x.id);
      });
      try {
        if (mood) { moodRecords.sort((a, b) => a.time < b.time ? -1 : a.time > b.time ? 1 : 0); localStorage.setItem('lifeguard_mood_records', JSON.stringify(moodRecords)); }
        if (pill) { pillRecords.sort((a, b) => a.time < b.time ? -1 : a.time > b.time ? 1 : 0); localStorage.setItem('lifeguard_pill_records', JSON.stringify(pillRecords)); }
        if (mood || pill) renderReportData();
        br.ackPendingRecords(JSON.stringify(done));
      } catch (e) { console.warn('applyNativePending', e); }
    }

    window.recordMoodFromNativeNotification = function(scoreNum) {
      if (cloudWriteBlocked()) return; // 1.2.9: 인터넷이 없으면 보기만
      const s = Number(scoreNum);
      const symMap = { '2': '▲', '1': '△', '0': '○', '-1': '▽', '-2': '▼' };
      const sym = symMap[String(s)] || '○';
      const validScore = [2, 1, 0, -1, -2].includes(s) ? s : 0;

      // 복약 기록을 쓰면 알림에서 고른 도형을 미리 고른 채로 선택창을 열어, 약까지 누르면 저장되게 한다
      if (isMedicationEnabled) {
        closeSettingsModal(); closeReportModal(); closePeaceModal(); saveAndCloseMemo();
        setTimeout(() => {
          openDailyCheckinModal();
          dailyCheckinMood = { sym, score: validScore, idx: [2, 1, 0, -1, -2].indexOf(validScore) };
          showDailyCheckinMedStep(); // 도형은 이미 골랐으니 캡슐 차례부터
        }, 120);
        return;
      }

      try {
        moodRecords.push({ sym, score: validScore, time: new Date().toISOString() });
        localStorage.setItem('lifeguard_mood_records', JSON.stringify(moodRecords));
        renderReportData();
      } catch (e) {}

      closeDailyCheckinModal();
      closeSettingsModal();
      closeReportModal();
      closePeaceModal();
      hideControls();

      setTimeout(() => {
        const screen = document.getElementById('phoneScreen');
        if (screen) {
          const rect = screen.getBoundingClientRect();
          triggerTouchEffect(rect.left + rect.width / 2, rect.top + rect.height * 0.48, true);
        }
        const fb = document.getElementById('moodFeedback');
        if (fb) {
          fb.classList.remove('opacity-0', 'anim-feedback');
          void fb.offsetWidth;
          fb.classList.add('anim-feedback');
        }
      }, 180);
    };

    let isReordering = false;
    let draggedIndex = null;
