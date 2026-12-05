// 라이프가드 01-base.js — 1.3.0 (사용자 12.5 "이젠 코드 파일 나누어도 될 것 같음")에 index.html의 큰 스크립트에서 그대로 떼어 냄.
// 모든 js 파일은 한 이름 공간(전역)을 함께 쓴다. index.html에 적힌 순서대로 불러야 한다. 지도: docs/CODE_MAP.md
    let iosHapticLabel = null;
    function iosHaptic() {
      // iOS 18 사파리/홈 화면 앱: <input type="checkbox" switch>를 누르면 시스템이 짧은 햅틱을 준다
      if (!iosHapticLabel) {
        const label = document.createElement('label');
        label.setAttribute('aria-hidden', 'true');
        label.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none;';
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.setAttribute('switch', '');
        input.tabIndex = -1;
        label.appendChild(input);
        label.addEventListener('click', e => e.stopPropagation());
        document.body.appendChild(label);
        iosHapticLabel = label;
      }
      iosHapticLabel.click();
    }

    // 진동: 기본은 켬. 싫은 사람은 설정 > 터치 효과 옆 스위치로 끈다 (이 기기에만 기억)
    let isHapticEnabled = (function() {
      try { return localStorage.getItem('lifeguard_haptic_enabled') !== 'false'; } catch (_) { return true; }
    })();

    function updateHapticSettingUI() {
      const btn = document.getElementById('hapticToggleBtn');
      const circle = document.getElementById('hapticToggleCircle');
      if (!btn || !circle) return;
      btn.style.backgroundColor = isHapticEnabled ? getThemeColor() : 'rgba(128,128,128,0.4)';
      circle.style.transform = isHapticEnabled ? 'translateX(1.25rem)' : 'translateX(0)';
      btn.setAttribute('aria-checked', isHapticEnabled ? 'true' : 'false');
    }

    function toggleHapticSetting() {
      isHapticEnabled = !isHapticEnabled;
      try { localStorage.setItem('lifeguard_haptic_enabled', isHapticEnabled ? 'true' : 'false'); } catch (_) {}
      updateHapticSettingUI();
      triggerHaptic(); // 켰을 때만 한 번 울려 알려준다
    }

    // 한 번 누를 때 여러 곳에서 불려도 한 번만 울리게 (귀퉁이·닫기 버튼이 두 번 울리던 문제)
    let lastHapticAt = 0;
    function triggerHaptic() {
      if (!isHapticEnabled) return;
      const now = Date.now();
      if (now - lastHapticAt < 150) return;
      lastHapticAt = now;
      try {
        if (window.AndroidBridge && typeof window.AndroidBridge.haptic === 'function') {
          window.AndroidBridge.haptic();
        } else if (navigator.vibrate) {
          navigator.vibrate(12);
        } else if (/iPhone|iPad|iPod/.test(navigator.userAgent)) {
          iosHaptic();
        }
      } catch (_) {}
    }

    // 귀퉁이 버튼: 손가락이 닿는 순간 눌린 모양 + 살짝 진동
    function bindCornerPress() {
      document.querySelectorAll('.corner-btn, .close-btn').forEach(btn => {
        const release = () => setTimeout(() => btn.classList.remove('is-pressed'), 90);
        btn.addEventListener('pointerdown', () => { btn.classList.add('is-pressed'); triggerHaptic(); });
        btn.addEventListener('pointerup', release);
        btn.addEventListener('pointercancel', release);
        btn.addEventListener('pointerleave', release);
      });
    }

    function isMobileFullScreenViewport() {
      return window.matchMedia && (
        window.matchMedia('(max-width: 639px)').matches ||
        window.matchMedia('(display-mode: standalone)').matches ||
        !!window.navigator.standalone ||
        !!window.AndroidBridge
      );
    }

    function syncSystemThemeColor(forceDark = false) {
      try {
        const eff = forceDark ? 'dark' : getEffectiveTheme(currentTheme);
        const bgHex = eff === 'dark' ? '#141718' : (eff === 'neutral' ? '#ecefea' : '#fbfcfc');
        const meta = document.getElementById('metaThemeColor');
        if (meta) meta.setAttribute('content', bgHex);
        if (isMobileFullScreenViewport()) {
          document.body.style.backgroundColor = bgHex;
          document.documentElement.style.backgroundColor = bgHex;
        } else {
          document.body.style.backgroundColor = '#e9ecef';
          document.documentElement.style.backgroundColor = '#e9ecef';
        }
        if (window.AndroidBridge && typeof window.AndroidBridge.setSystemBars === 'function') {
          window.AndroidBridge.setSystemBars(bgHex, eff === 'dark');
        }
      } catch (_) {}
    }
    let moodVisible = false;
    let pillVisible = false;
    let isMedicationEnabled = (function() {
      try {
        const v = localStorage.getItem('lifeguard_med_enabled');
        if (v !== null) return v === 'true';
      } catch (_) {}
      return false; // 기본값: 복약 없는 것이 기본값
    })();
    let audioCtx = null;
    let isSoundOn = false; // 기본값: 진입 시 소리 끔 시작
    let meditationInterval = null;
    let droneOsc1 = null;
    let droneOsc2 = null;
    let droneGain = null;
    let noiseNode = null;
    let waveFilter = null;
    let waveGain = null;
    let pinkNoiseBuffer = null;
    let currentTheme = 'white';
    let peaceAnalyser = null;
    let peaceMasterGain = null;
    let peaceAudioTarget = null;
    let peaceScopeAnimFrame = null;
