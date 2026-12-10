// 라이프가드 11-back.js — 1.3.0 (사용자 12.5 "이젠 코드 파일 나누어도 될 것 같음")에 index.html의 큰 스크립트에서 그대로 떼어 냄.
// 모든 js 파일은 한 이름 공간(전역)을 함께 쓴다. index.html에 적힌 순서대로 불러야 한다. 지도: docs/CODE_MAP.md

    // ── 뒤로가기: 열려 있는 창이 있으면 그 창부터 닫는다 (안드로이드 앱·웹 공통) ──
    const BACK_WINDOW_IDS = ['specDaySheet', 'lifeEvSheet', 'specScrollModal', 'specZoomModal', 'specModal', 'surveyModal', 'sleepModal', 'reportShare', 'chartZoom', 'dailyCheckinModal', 'finishVisitModal', 'memoModal', 'peaceModal', 'settingsModal', 'reportModal'];
    function isWindowOpen(id) {
      const el = document.getElementById(id);
      return !!el && !el.classList.contains('opacity-0') && !el.classList.contains('hidden') && el.style.display !== 'none';
    }
    // 1.2.12: 그때그때 만드는 작은 창(설정 설명 등, 로그인 창은 빼고)과 아이폰 설치 안내도 창으로 친다
    function cloudSheetOpen() { const s = document.getElementById('cloudSheet'); return !!s && s.dataset.kind !== 'gate'; }
    function iosGuideOpen() { const m = document.getElementById('iosGuideModal'); return !!m && m.classList.contains('opacity-100'); }
    function isAnyWindowOpen() {
      return !!whatsNewEl || cloudSheetOpen() || iosGuideOpen() || BACK_WINDOW_IDS.some(isWindowOpen);
    }
    // 맨 위에 열린 창 하나를 닫는다. 닫은 것이 있으면 true.
    function closeTopWindow() {
      if (cloudSheetOpen()) { closeCloudSheet(); return true; } // 1.2.12: 맨 위(z-80)
      if (whatsNewEl) { closeWhatsNew(); return true; }
      if (isWindowOpen('reportShare') && reportShareBuild === buildSpecImage) { closeReportShare(); return true; } // 1.2.13: 스펙트럼 위에 뜬 보내기 창
      if (isWindowOpen('specDaySheet')) { closeSpecDay(); return true; } // 1.3.1 그날 크게
      if (isWindowOpen('lifeEvSheet')) { closeLifeEv(); return true; } // 1.2.14: 일 적기 (스펙트럼 위)
      if (isWindowOpen('specScrollModal')) { specScrollClose(); return true; } // 1.3.1 가로로 보기
      if (isWindowOpen('specZoomModal')) { specZoomClose(); return true; } // 1.2.12: 기분 스펙트럼 본판에
      if (isWindowOpen('specModal')) { specClose(); return true; }
      if (isWindowOpen('surveyModal')) { if (surveyRun && surveyRun.stage === 'q' && surveyRun.i > 0 || surveyRun && surveyRun.stage === 'extra') surveyBack(); else closeSurvey(); return true; }
      if (isWindowOpen('sleepModal')) { closeSleepModal(); return true; }
      if (isWindowOpen('reportShare')) { closeReportShare(); return true; }
      if (isWindowOpen('chartZoom')) { closeChartZoom(); return true; }
      if (isWindowOpen('dailyCheckinModal')) { dismissDailyCheckin(); return true; }
      if (isWindowOpen('finishVisitModal')) { closeFinishVisitModal(); return true; }
      if (isWindowOpen('memoModal')) { saveAndCloseMemo(); return true; }
      if (isWindowOpen('peaceModal')) { closePeaceModal(); return true; }
      if (isWindowOpen('settingsModal')) { closeSettingsModal(); return true; }
      if (isWindowOpen('reportModal')) { closeReportModal(); return true; }
      if (iosGuideOpen()) { dismissIosGuide(); return true; }
      return false;
    }

    // 안드로이드 앱: 뒤로가기 버튼을 누르면 네이티브가 부른다. false면 앱이 닫힌다.
    window.handleAndroidBackButton = function() {
      if (closeTopWindow()) return true;
      if (moodVisible || pillVisible) { hideControls(); return true; }
      return false;
    };

    // 웹(브라우저·아이폰): 창이 열려 있는 동안 '뒤로 갈 자리'를 하나 만들어 두어,
    // 뒤로가기를 누르면 페이지를 떠나지 않고 창만 닫히게 한다.
    const webBackEnabled = !window.AndroidBridge && !!(window.history && history.pushState);
    let webBackArmed = false;     // 뒤로 갈 자리를 만들어 둔 상태
    let webBackUnwinding = false; // 닫기 버튼으로 닫아서, 만들어 둔 자리를 거두는 중
    let webBackUnwindTimer = null;
    function syncBackState() {
      if (!webBackEnabled || webBackUnwinding) return;
      const open = isAnyWindowOpen();
      try {
        if (open && !webBackArmed) {
          history.pushState({ lgWindow: 1 }, '');
          webBackArmed = true;
        } else if (!open && webBackArmed) {
          webBackArmed = false;
          webBackUnwinding = true;
          // 1.2.12: popstate가 안 오는 브라우저에서 '거두는 중'이 굳어 뒤로가기가 영영 안 먹던 것 막기
          clearTimeout(webBackUnwindTimer); webBackUnwindTimer = setTimeout(() => { webBackUnwinding = false; }, 1000);
          history.back();
        }
      } catch (_) {}
    }
    if (webBackEnabled) {
      window.addEventListener('popstate', () => {
        if (webBackUnwinding) { webBackUnwinding = false; clearTimeout(webBackUnwindTimer); syncBackState(); return; }
        webBackArmed = false;
        closeTopWindow();
        syncBackState(); // 아래에 다른 창이 더 열려 있으면 다시 자리를 만든다
      });
      window.addEventListener('DOMContentLoaded', () => {
        // 창이 열리고 닫히는 것을 지켜보다가 뒤로가기 자리를 맞춘다
        const mo = new MutationObserver(() => syncBackState());
        BACK_WINDOW_IDS.forEach(id => {
          const el = document.getElementById(id);
          if (el) mo.observe(el, { attributes: true, attributeFilter: ['class', 'style'] });
        });
        // 다른 페이지(개인정보처리방침)에 다녀오면 남는 빈 자리 정리
        try { if (history.state && history.state.lgWindow) { webBackUnwinding = true; history.back(); } } catch (_) {}
      });
    }

    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        if (currentTheme === 'system') {
          setPreviewTheme('system');
        }
      });
    }
    window.addEventListener('resize', () => { try { fitSleepCenter(); } catch (_) {} });
    window.addEventListener('resize', () => {
      const peaceModal = document.getElementById('peaceModal');
      const isPeaceOpen = peaceModal && !peaceModal.classList.contains('opacity-0') && !peaceModal.classList.contains('hidden');
      syncSystemThemeColor(isPeaceOpen);
    });

    // 초기화 시 저장된 테마 또는 시스템 설정 연동(다크/라이트 모드 자동 감지) 기본 적용
    window.addEventListener('DOMContentLoaded', () => {
      let savedTheme = 'system';
      try {
        const t = localStorage.getItem('lifeguard_theme');
        if (t && ['system', 'white', 'neutral', 'dark'].includes(t)) savedTheme = t;
      } catch (_) {}
      setPreviewTheme(savedTheme);
      updateSettingsTabUI();
      bindCornerPress();
      try {
        if (new URLSearchParams(window.location.search).get('checkin') !== '1') {
          showIntro();
          setTimeout(showWhatsNew, 1700);
        }
      } catch (_) { showIntro(); }
      checkIosGuide();
      updatePatientNameSim(patientName);
      renderDoctorNotes();
      renderReportData();
      updateAlarmSettingUI();
      syncAlarmWithNative();

      // URL 파라미터(?checkin=1)로 진입 시 데일리요 스타일 기분 선택창 자동 오픈
      try {
        const params = new URLSearchParams(window.location.search);
        if (params.get('checkin') === '1') {
          setTimeout(() => openDailyCheckinModal(), 300);
        }
      } catch (_) {}

      // 활동 정보: 앱을 열 때, 다시 앞으로 올라올 때 다시 읽는다 (백그라운드 동기화 없음)
      updateActivitySettingUI();
      updateChartColorUI();
      applyMoodGlyphs(); // 첫 화면 기분 모양 (설정에서 고른 것)
      requestActivitySync();
      requestSleepEstimate();
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState !== 'visible') return;
        if (checkSleepAutoReturn()) return; // '사용 기록 접근' 설정에서 돌아왔다 (잠 자동으로 재기)
        requestSleepEstimate();
        if (activitySettingsPending && window.AndroidBridge && typeof window.AndroidBridge.checkActivityPermission === 'function') {
          // Health Connect 설정에서 돌아왔다: 창을 다시 띄우지 않고 허락 여부만 확인한다
          activitySettingsPending = false;
          try { window.AndroidBridge.checkActivityPermission(); } catch (_) {}
          return;
        }
        requestActivitySync();
      });

      // 알림 시각이 되어도 앱 안에서 선택창을 저절로 띄우지 않는다 (1.2.3).
      // 이미 쓰던 선택창이 다시 열리며 고른 도형이 사라지는 일을 막는다. 알림은 상단 알림으로만 온다.
    });
