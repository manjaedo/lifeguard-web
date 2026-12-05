// 라이프가드 02-peace.js — 1.3.0 (사용자 12.5 "이젠 코드 파일 나누어도 될 것 같음")에 index.html의 큰 스크립트에서 그대로 떼어 냄.
// 모든 js 파일은 한 이름 공간(전역)을 함께 쓴다. index.html에 적힌 순서대로 불러야 한다. 지도: docs/CODE_MAP.md

    // Web Audio Synthesizer for Peace Scenes
    function initAudio() {
      if (!audioCtx) {
        // 1.2.7: 폰이 바쁠 때 소리가 잠깐 끊겨 '탁탁' 튀던 것(기기가 만드는 장면) → 소리를 넉넉히 미리 만들어 두는 'playback'
        const AC = window.AudioContext || window.webkitAudioContext;
        try { audioCtx = new AC({ latencyHint: 'playback' }); } catch (_) { audioCtx = new AC(); }
      }
      if (!peaceAnalyser && audioCtx) {
        peaceAnalyser = audioCtx.createAnalyser();
        peaceAnalyser.fftSize = 256;
        peaceMasterGain = audioCtx.createGain();
        peaceMasterGain.gain.setValueAtTime(0.85, audioCtx.currentTime);
        peaceMasterGain.connect(peaceAnalyser);
        peaceAnalyser.connect(audioCtx.destination);
        peaceAudioTarget = peaceMasterGain;
      }
      // 아이폰은 다른 앱에 다녀오면 'suspended'가 아니라 'interrupted'가 되기도 한다
      if (audioCtx.state !== 'running') {
        try { const pr = audioCtx.resume(); if (pr && pr.catch) pr.catch(() => {}); } catch (_) {}
      }
      startPeaceScopeVisualizer();
    }
    // 1.2.12: 아이폰에서 화면을 껐다 켜거나 다른 앱에 다녀오면 소리가 멈춘 채 다시 안 나던 것 → 돌아올 때 다시 깨운다
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible' || !audioCtx || audioCtx.state === 'running' || audioCtx.state === 'closed') return;
      try { if (isSoundOn && isWindowOpen('peaceModal')) { const pr = audioCtx.resume(); if (pr && pr.catch) pr.catch(() => {}); } } catch (_) {}
    });

    // 소리청음실의 호흡 원 아래 실시간 떨리는 파형 선 (원의 지름 길이와 일치)
    let scopeLevel = 0;   // 소리 크기를 아주 천천히 따라가는 값 (0~1)
    let scopePhase = 0;
    let scopeData = null; // 매 장면마다 새로 만들지 않고 다시 쓴다
    // 구명튜브를 닫으면 그리기를 멈춘다 (안 보이는데 배터리를 쓰지 않게). 다시 열면 startPeaceScopeVisualizer가 새로 시작한다.
    function stopPeaceScopeVisualizer() {
      if (peaceScopeAnimFrame) cancelAnimationFrame(peaceScopeAnimFrame);
      peaceScopeAnimFrame = null;
    }
    function startPeaceScopeVisualizer() {
      if (peaceScopeAnimFrame) return;

      function renderScope() {
        peaceScopeAnimFrame = requestAnimationFrame(renderScope);
        const canvas = document.getElementById('peaceScopeCanvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const w = canvas.width;
        const h = canvas.height;
        const midY = h / 2;
        ctx.clearRect(0, 0, w, h);

        // 장면 색을 따라 그린다 (소리를 켜면 가운데가 더 밝아진다)
        const sc = peaceScenes[currentPeaceIdx] || peaceScenes[0];
        const c = sc.rgb.join(', '), lc = sc.light.join(', ');
        const grad = ctx.createLinearGradient(0, 0, w, 0);
        const dim = sc.kind === 'velvet' ? 0.6 : 1;
        grad.addColorStop(0, `rgba(${c}, 0)`);
        grad.addColorStop(0.2, `rgba(${c}, ${(isSoundOn ? 0.7 : 0.38) * dim})`);
        grad.addColorStop(0.5, isSoundOn ? `rgba(${lc}, ${0.95 * dim})` : `rgba(${c}, ${0.75 * dim})`);
        grad.addColorStop(0.8, `rgba(${c}, ${(isSoundOn ? 0.7 : 0.38) * dim})`);
        grad.addColorStop(1, `rgba(${c}, 0)`);

        ctx.strokeStyle = grad;
        ctx.lineWidth = isSoundOn ? 2.2 : 1.5;
        ctx.lineCap = 'round';
        ctx.beginPath();

        const points = 48;
        const slice = w / points;

        if (isSoundOn && peaceAnalyser) {
          // 소리의 '크기'만 읽어서 아주 천천히 따라간다. 파형을 그대로 그리면 잘게 떨려 눈이 바빠진다.
          const bufferLength = peaceAnalyser.fftSize;
          if (!scopeData || scopeData.length !== bufferLength) scopeData = new Uint8Array(bufferLength);
          const dataArray = scopeData;
          peaceAnalyser.getByteTimeDomainData(dataArray);
          let sum = 0;
          for (let i = 0; i < bufferLength; i++) { const v = (dataArray[i] - 128) / 128; sum += v * v; }
          const level = Math.min(1, Math.sqrt(sum / bufferLength) * 4);
          scopeLevel += (level - scopeLevel) * 0.03;
          scopePhase += 0.018;
          const amp = h * 0.4 * scopeLevel * sc.scopeAmp;
          for (let i = 0; i <= points; i++) {
            const ratio = i / points;
            const x = i * slice;
            const env = Math.sin(ratio * Math.PI);
            const y = midY + (Math.sin(ratio * Math.PI * 3 + scopePhase) + Math.sin(ratio * Math.PI * 5 - scopePhase * 0.7) * 0.3) * amp * env;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
        } else {
          // 소리가 꺼져 있을 때도 은은하게 숨쉬는 수평 잔물결 라인
          scopeLevel *= 0.97; // 소리를 끄면 출렁임도 서서히 가라앉는다
          const t = Date.now() / 1000;
          const breathAmp = (1.0 + Math.sin(t * (Math.PI / 4)) * 0.8) * (sc.kind === 'velvet' ? 0.6 : 1);
          for (let i = 0; i <= points; i++) {
            const ratio = i / points;
            const x = i * slice;
            const env = Math.sin(ratio * Math.PI);
            const y = midY + (Math.sin(ratio * 10 + t * 0.9) * 1.5 + Math.sin(ratio * 18 - t * 1.4) * 0.8) * breathAmp * env;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      }
      renderScope();
    }

    // 핑크 노이즈 버퍼 생성 (파도/빗소리/자연 음향용)
    function getPinkNoiseBuffer() {
      if (pinkNoiseBuffer) return pinkNoiseBuffer;
      const bufferSize = audioCtx.sampleRate * 5;
      const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;
      }
      pinkNoiseBuffer = buffer;
      return buffer;
    }

    let meditationIntervals = [];
    let meditationActiveNodes = [];

    // 장면마다 소리 통로(bus)를 하나씩 둔다. 켤 때는 서서히 커지고, 끌 때는 서서히 작아진 뒤 멈춘다 (뚝 끊기는 소리 없게)
    let soundGen = 0;          // 장면을 바꾸거나 끌 때마다 1씩 늘어, 예전 장면의 예약된 소리가 울리지 않게 한다
    let currentSceneBus = null;
    function sceneOut() { return currentSceneBus || peaceAudioTarget || audioCtx.destination; }

    // fadeSec: 몇 초에 걸쳐 사라질지. 0이면 바로 멈춘다 (앱이 뒤로 갈 때 등)
    // ── 실제 녹음 소리 (Pixabay, 사용자가 골라 준 파일). 못 불러오면 기기가 만든 소리로 대신한다 ──
    const REAL_SOUNDS = { fire: 'sounds/fire.m4a', spring: 'sounds/birds.m4a', forest: 'sounds/forest.m4a', rain: 'sounds/rain.m4a', river: 'sounds/river.m4a', stream: 'sounds/stream.m4a' };
    const realSoundLoads = {};
    const realSoundFailed = {};
    // 안드로이드 앱에서는 앱이 파일을 대신 읽어 준다 (WebView는 file:// 에서 fetch를 못 씀). 웹에서는 fetch
    function readRealSoundBytes(path) {
      const bridge = window.AndroidBridge;
      if (bridge && typeof bridge.readSoundAsset === 'function') {
        return new Promise((res, rej) => setTimeout(() => {
          try {
            const b64 = bridge.readSoundAsset(path.replace(/^sounds\//, ''));
            if (!b64) { rej(new Error('asset not found')); return; }
            const bin = atob(b64); const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            res(bytes.buffer);
          } catch (e) { rej(e); }
        }, 0));
      }
      return fetch(path).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); });
    }
    function loadRealSound(kind) {
      if (!realSoundLoads[kind]) {
        realSoundLoads[kind] = readRealSoundBytes(REAL_SOUNDS[kind])
          .then(ab => new Promise((res, rej) => audioCtx.decodeAudioData(ab, res, rej)))
          .catch(e => { console.warn('real sound load failed:', kind, e); realSoundLoads[kind] = null; return null; });
      }
      return realSoundLoads[kind];
    }
    // 1.2.12: 끝난 타이머는 목록에서 뺀다 (오래 틀어 두면 목록이 끝없이 길어지던 것)
    function medLater(fn, ms) {
      const id = setTimeout(() => { const i = meditationIntervals.indexOf(id); if (i >= 0) meditationIntervals.splice(i, 1); fn(); }, ms);
      return id;
    }
    // 녹음을 끝없이 이어 튼다: 한 바퀴가 끝나기 3초 전부터 다음 바퀴를 겹쳐 넣어 이음새가 들리지 않게
    function startRealSound(kind, gen, idx, vol) {
      vol = vol || 1;
      const bus = currentSceneBus;
      loadRealSound(kind).then(buf => {
        if (gen !== soundGen || !audioCtx || !isSoundOn) return;
        if (!buf) { realSoundFailed[kind] = true; playMeditationSound(idx); return; }
        const XF = 3;
        const N = 64, fadeIn = new Float32Array(N), fadeOut = new Float32Array(N);
        for (let i = 0; i < N; i++) { const x = i / (N - 1); fadeIn[i] = Math.max(0.0001, vol * Math.sin(x * Math.PI / 2)); fadeOut[i] = Math.max(0.0001, vol * Math.cos(x * Math.PI / 2)); }
        const playOnce = (startAt, offset) => {
          const src = audioCtx.createBufferSource(); src.buffer = buf;
          const g = audioCtx.createGain();
          src.connect(g); g.connect(bus);
          const len = buf.duration - offset;
          if (len >= 2 * XF + 0.1) {
            g.gain.setValueCurveAtTime(fadeIn, startAt, XF);
            g.gain.setValueCurveAtTime(fadeOut, startAt + len - XF, XF);
          } else { g.gain.setValueAtTime(Math.max(0.0001, vol), startAt); } // 1.2.12: 남은 길이가 6초보다 짧으면 겹치는 곡선이 오류를 냈다
          src.start(startAt, offset); src.stop(startAt + len + 0.05);
          meditationActiveNodes.push(src, g);
          src.onended = () => { // 1.2.12: 다 끝난 소리는 목록에서 뺀다
            [src, g].forEach(nd => { const i = meditationActiveNodes.indexOf(nd); if (i >= 0) meditationActiveNodes.splice(i, 1); });
            try { g.disconnect(); } catch (_) {}
          };
          const nextAt = startAt + len - XF;
          meditationIntervals.push(medLater(() => {
            if (gen === soundGen && audioCtx && isSoundOn) playOnce(nextAt, 0.1);
          }, Math.max(0, (nextAt - audioCtx.currentTime - 1) * 1000)));
        };
        // 매번 같은 곳에서 시작하지 않도록 앞쪽 절반 안에서 아무 데서나
        playOnce(audioCtx.currentTime + 0.05, 0.1 + Math.random() * (buf.duration * 0.5));
      });
    }

    let meditationFading = []; // 1.2.12: 사라지는 중인 소리 (바로 멈춰야 할 때 함께 멈춘다)
    function stopMeditationSound(fadeSec) {
      fadeSec = fadeSec || 0;
      soundGen++;
      if (!fadeSec && meditationFading.length) { const f = meditationFading; meditationFading = []; f.forEach(x => { clearTimeout(x.timer); x.kill(); }); }
      meditationIntervals.forEach(t => { clearInterval(t); clearTimeout(t); });
      meditationIntervals = [];
      const nodes = meditationActiveNodes;
      meditationActiveNodes = [];
      const bus = currentSceneBus;
      currentSceneBus = null;
      const kill = () => {
        nodes.forEach(node => {
          try {
            if (node.stop) node.stop();
            node.disconnect();
          } catch (_) {}
        });
        if (bus) { try { bus.disconnect(); } catch (_) {} }
      };
      if (fadeSec > 0 && bus && audioCtx) {
        try {
          const t = audioCtx.currentTime;
          bus.gain.cancelScheduledValues(t);
          bus.gain.setValueAtTime(Math.max(bus.gain.value, 0.0001), t);
          bus.gain.exponentialRampToValueAtTime(0.0001, t + fadeSec);
        } catch (_) {}
        const item = { kill };
        item.timer = setTimeout(() => { meditationFading = meditationFading.filter(x => x !== item); kill(); }, fadeSec * 1000 + 100);
        meditationFading.push(item);
      } else {
        kill();
      }
    }

    // 티베트 싱잉볼 맑고 깊은 타종 (배음 합산 합성)
    function strikeTibetanBowl(fundamental, strength) {
      strength = strength || 1;
      if (!audioCtx || !isSoundOn) return;
      try {
        const t = audioCtx.currentTime;
        const partials = [
          { f: fundamental, g: 0.32, d: 7.2 },
          { f: fundamental * 2.01, g: 0.16, d: 5.5 },
          { f: fundamental * 3.02, g: 0.08, d: 4.2 },
          { f: fundamental * 4.76, g: 0.04, d: 2.8 }
        ];

        partials.forEach(p => {
          const osc = audioCtx.createOscillator();
          const g = audioCtx.createGain();
          const filter = audioCtx.createBiquadFilter();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(p.f, t);

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(1800, t);

          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(p.g * strength, t + 0.12);
          g.gain.exponentialRampToValueAtTime(0.0001, t + p.d);

          osc.connect(filter);
          filter.connect(g);
          g.connect(sceneOut());

          osc.start(t);
          osc.stop(t + p.d + 0.1);
        });
      } catch (e) {
        console.warn('Tibetan bowl error:', e);
      }
    }

    // 윈드차임 맑은 금속 벨 울림 함수
    function ringBell(freq, volume, duration) {
      if (!audioCtx || !isSoundOn) return;
      try {
        const t = audioCtx.currentTime;
        const freqs = [freq, freq * 2.76];
        const gains = [volume, volume * 0.4];

        freqs.forEach((fVal, idx) => {
          const osc = audioCtx.createOscillator();
          const g = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(fVal, t);

          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(gains[idx], t + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, t + duration);

          osc.connect(g);
          g.connect(sceneOut());
          osc.start(t);
          osc.stop(t + duration + 0.1);
        });
      } catch (e) {
        console.warn('Chime bell error:', e);
      }
    }

    // 3가지 엄선된 힐링 장면에 특화된 실시간 사운드 합성
    function playMeditationSound(idx) {
      if (!isSoundOn) return;
      initAudio();
      stopMeditationSound(0.9); // 앞 장면 소리는 0.9초에 걸쳐 사라지고, 새 장면이 겹쳐 스며든다

      try {
        const kind = peaceScenes[idx % peaceScenes.length].kind;
        const now = audioCtx.currentTime;
        const gen = soundGen;
        currentSceneBus = audioCtx.createGain();
        currentSceneBus.gain.setValueAtTime(0.0001, now);
        // ── 장면별 소리 크기 (원음 파일은 그대로 두고 이 숫자로만 키우고 줄인다) ──
        // 1.2.6: '별 하늘 밤'(1.2)에 맞춤. 폰 스피커로 들리는 크기(300Hz 아래를 거의 못 내는 스피커를 흉내 내어 잰 값) 기준.
        // 더 크게 = 숫자를 키운다 (2배 ≈ 6dB 크게). 측정 방법은 HANDOFF 참고.
        const realLevel = { fire: 0.63, spring: 0.32, forest: 0.21, rain: 0.2, stream: 0.23 }; // 실제 녹음 소리일 때 (숲은 강물 녹음 0.55배를 함께 틈)
        // 1.2.6 귀로 들어 보고: 비·시냇물·숲·개나리(새소리)는 재서 맞춘 값보다 크게 들려 0.63배(약 4dB 작게)로 더 줄임 (사용자 폰 스피커)
        const synthLevel = { chime: 0.29, stars: 1.68, wave: 0.18, velvet: 0.83, sunset: 0.69, maple: 1.08,
          spring: 3.3, forest: 3, fire: 1.3 }; // 기기가 만든 소리. 아랫줄은 녹음 파일을 못 불러왔을 때만 쓰는 대신 소리(1.2.6에서 다시 재지 않음)
        // 1.2.7(사용자 귀): 별 하늘 밤·벨벳·노을·단풍이 작게 들려 1.4배(약 3dB) 키움
        const sceneLevel = (REAL_SOUNDS[kind] && !realSoundFailed[kind]) ? realLevel[kind] : synthLevel[kind] || 1;
        currentSceneBus.gain.exponentialRampToValueAtTime(sceneLevel, now + 1.8);
        currentSceneBus.connect(peaceAudioTarget || audioCtx.destination);
        // 소리 크기나 높이를 아주 천천히 출렁이게 하는 도우미
        const addLfo = (param, rate, depth) => {
          const o = audioCtx.createOscillator();
          o.frequency.setValueAtTime(rate, now);
          const g = audioCtx.createGain();
          g.gain.setValueAtTime(depth, now);
          o.connect(g); g.connect(param); o.start(now);
          meditationActiveNodes.push(o, g);
        };
        const noiseSrc = (offset) => {
          const n = audioCtx.createBufferSource();
          n.buffer = getPinkNoiseBuffer(); n.loop = true;
          n.start(now, offset || 0);
          meditationActiveNodes.push(n);
          return n;
        };

        // 0. 실제 해변 파도 & 티베트 싱잉볼 (8초 호흡 동기화)
        if (REAL_SOUNDS[kind] && !realSoundFailed[kind]) {
          startRealSound(kind, gen, idx);
          // 숲: 숲 녹음에 물소리가 없어서, 강물 녹음(사용자가 골라 줌)을 함께 튼다
          if (kind === 'forest' && !realSoundFailed.river) {
            startRealSound('river', gen, idx, 0.55);
          }
          // 강물 파일을 못 불러오면 기기가 만든 시냇물과 물방울로 대신
          else if (kind === 'forest') {
            const rf = audioCtx.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.setValueAtTime(1100, now); rf.Q.setValueAtTime(1.4, now);
            const rg = audioCtx.createGain(); rg.gain.setValueAtTime(0.14, now);
            noiseSrc(2.3).connect(rf); rf.connect(rg); rg.connect(sceneOut());
            meditationActiveNodes.push(rf, rg);
            addLfo(rg.gain, 0.73, 0.04);
            addLfo(rg.gain, 1.9, 0.025);
            addLfo(rf.frequency, 0.31, 180);
            const dropOut = audioCtx.createBiquadFilter(); dropOut.type = 'lowpass'; dropOut.frequency.setValueAtTime(3500, now);
            dropOut.connect(sceneOut());
            meditationActiveNodes.push(dropOut);
            const drop = (when, base, vol) => {
              const o = audioCtx.createOscillator(); o.type = 'sine';
              const g = audioCtx.createGain();
              o.frequency.setValueAtTime(base, when);
              o.frequency.exponentialRampToValueAtTime(base * 1.45, when + 0.045);
              g.gain.setValueAtTime(0.0001, when);
              g.gain.linearRampToValueAtTime(vol, when + 0.008);
              g.gain.exponentialRampToValueAtTime(0.0001, when + 0.07);
              o.connect(g); g.connect(dropOut);
              o.start(when); o.stop(when + 0.09);
            };
            const scheduleDrops = () => {
              meditationIntervals.push(medLater(() => {
                if (gen !== soundGen || !audioCtx || !isSoundOn) return;
                const t = audioCtx.currentTime + 0.02;
                const n = 1 + Math.floor(Math.random() * 3);
                for (let i = 0; i < n; i++) drop(t + i * (0.07 + Math.random() * 0.08), 700 + Math.random() * 900, 0.03 + Math.random() * 0.04);
                scheduleDrops();
              }, 250 + Math.random() * 900));
            };
            scheduleDrops();
          }
        }

        else if (kind === 'wave') {
          const noiseBuf = getPinkNoiseBuffer();
          const noiseSource = audioCtx.createBufferSource();
          noiseSource.buffer = noiseBuf;
          noiseSource.loop = true;

          const waveFilter = audioCtx.createBiquadFilter();
          waveFilter.type = 'lowpass';
          waveFilter.frequency.setValueAtTime(250, now);
          waveFilter.Q.setValueAtTime(1.8, now);

          const waveGain = audioCtx.createGain();
          waveGain.gain.setValueAtTime(0.08, now);

          const foamFilter = audioCtx.createBiquadFilter();
          foamFilter.type = 'bandpass';
          foamFilter.frequency.setValueAtTime(1800, now);
          foamFilter.Q.setValueAtTime(1.0, now);

          const foamGain = audioCtx.createGain();
          foamGain.gain.setValueAtTime(0.02, now);

          noiseSource.connect(waveFilter);
          waveFilter.connect(waveGain);
          waveGain.connect(sceneOut());

          noiseSource.connect(foamFilter);
          foamFilter.connect(foamGain);
          foamGain.connect(sceneOut());

          noiseSource.start(now);
          meditationActiveNodes.push(noiseSource, waveFilter, waveGain, foamFilter, foamGain);

          let breathCount = 0;
          let nextBowlAt = 0;
          function swellWave() {
            if (gen !== soundGen || !audioCtx || !isSoundOn) return;
            const t = audioCtx.currentTime;
            waveGain.gain.cancelScheduledValues(t);
            waveFilter.frequency.cancelScheduledValues(t);
            foamGain.gain.cancelScheduledValues(t);

            // 0~4초 들이쉬기: 250Hz -> 880Hz 밀려옴, gain 0.08 -> 0.48
            waveGain.gain.setValueAtTime(0.08, t);
            waveGain.gain.linearRampToValueAtTime(0.48, t + 3.8);
            waveGain.gain.linearRampToValueAtTime(0.08, t + 7.9);

            waveFilter.frequency.setValueAtTime(250, t);
            waveFilter.frequency.linearRampToValueAtTime(880, t + 3.8);
            waveFilter.frequency.linearRampToValueAtTime(250, t + 7.9);

            foamGain.gain.setValueAtTime(0.02, t);
            foamGain.gain.linearRampToValueAtTime(0.12, t + 3.5);
            foamGain.gain.linearRampToValueAtTime(0.02, t + 7.9);

            if (breathCount === nextBowlAt) {
              const delayMs = Math.random() * 1500;
              const strength = 0.7 + Math.random() * 0.45;
              meditationIntervals.push(medLater(() => {
                if (gen === soundGen) strikeTibetanBowl(340, strength);
              }, delayMs));
              nextBowlAt = breathCount + 3 + Math.floor(Math.random() * 2);
            }
            breathCount++;
          }

          swellWave();
          meditationIntervals.push(setInterval(swellWave, 8000));
        }

        // 1. 포근한 벨벳 화음 패드 (잡음 없음)
        else if (kind === 'velvet') {
          const notes = [87.31, 130.81, 220.00, 261.63, 329.63, 392.00]; // Major 9th
          const padMasterFilter = audioCtx.createBiquadFilter();
          padMasterFilter.type = 'lowpass';
          padMasterFilter.frequency.setValueAtTime(420, now);
          padMasterFilter.Q.setValueAtTime(1.0, now);

          const padMasterGain = audioCtx.createGain();
          padMasterGain.gain.setValueAtTime(0.18, now);

          padMasterFilter.connect(padMasterGain);
          padMasterGain.connect(sceneOut());
          meditationActiveNodes.push(padMasterFilter, padMasterGain);

          notes.forEach((freq, i) => {
            const osc1 = audioCtx.createOscillator();
            const osc2 = audioCtx.createOscillator();
            const g = audioCtx.createGain();

            osc1.type = 'triangle';
            osc2.type = 'sawtooth';

            osc1.frequency.setValueAtTime(freq - 0.4, now);
            osc2.frequency.setValueAtTime(freq + 0.4, now);

            const sawFilter = audioCtx.createBiquadFilter();
            sawFilter.type = 'lowpass';
            sawFilter.frequency.setValueAtTime(320, now);

            g.gain.setValueAtTime(0.14 / (i + 1), now);

            osc1.connect(g);
            osc2.connect(sawFilter);
            sawFilter.connect(g);
            g.connect(padMasterFilter);

            osc1.start(now);
            osc2.start(now);
            meditationActiveNodes.push(osc1, osc2, g, sawFilter);
          });

          function pulsePad() {
            if (gen !== soundGen || !audioCtx || !isSoundOn) return;
            const t = audioCtx.currentTime;
            padMasterFilter.frequency.cancelScheduledValues(t);
            padMasterGain.gain.cancelScheduledValues(t);

            padMasterFilter.frequency.setValueAtTime(380, t);
            padMasterFilter.frequency.linearRampToValueAtTime(700, t + 4.0);
            padMasterFilter.frequency.linearRampToValueAtTime(380, t + 8.0);

            padMasterGain.gain.setValueAtTime(0.16, t);
            padMasterGain.gain.linearRampToValueAtTime(0.32, t + 4.0);
            padMasterGain.gain.linearRampToValueAtTime(0.16, t + 8.0);
          }

          pulsePad();
          meditationIntervals.push(setInterval(pulsePad, 8000));
        }

        // 2. 새벽 숲의 산들바람과 크리스탈 윈드차임
        else if (kind === 'chime') {
          const noiseBuf = getPinkNoiseBuffer();
          const wind = audioCtx.createBufferSource();
          wind.buffer = noiseBuf;
          wind.loop = true;

          const windFilter = audioCtx.createBiquadFilter();
          windFilter.type = 'bandpass';
          windFilter.frequency.setValueAtTime(520, now);
          windFilter.Q.setValueAtTime(2.2, now);

          const windGain = audioCtx.createGain();
          windGain.gain.setValueAtTime(0.25, now);

          wind.connect(windFilter);
          windFilter.connect(windGain);
          windGain.connect(sceneOut());
          wind.start(now);
          meditationActiveNodes.push(wind, windFilter, windGain);

          const windStart = audioCtx.currentTime;
          function breatheWind() {
            if (gen !== soundGen || !audioCtx || !isSoundOn) return;
            const t = audioCtx.currentTime;
            windFilter.frequency.cancelScheduledValues(t);
            windGain.gain.cancelScheduledValues(t);

            windFilter.frequency.setValueAtTime(450, t);
            windFilter.frequency.linearRampToValueAtTime(750, t + 4.0);
            windFilter.frequency.linearRampToValueAtTime(450, t + 8.0);

            windGain.gain.setValueAtTime(0.20, t);
            windGain.gain.linearRampToValueAtTime(0.38, t + 4.0);
            windGain.gain.linearRampToValueAtTime(0.20, t + 8.0);
          }
          breatheWind();
          meditationIntervals.push(setInterval(breatheWind, 8000));

          const chimePitches = [440.00, 523.25, 587.33, 659.25, 783.99, 880.00, 1046.50];
          const pickPitch = () => chimePitches[Math.floor(Math.random() * chimePitches.length)];
          // 바람 세기 0~1: 8초 호흡의 가운데(4초)에서 가장 세다
          const windStrength = () => Math.sin((((audioCtx.currentTime - windStart) % 8) / 8) * Math.PI);
          function scheduleChime(first) {
            const waitMs = first ? 1500 : 3000 + Math.random() * 4000; // 3~7초 사이 불규칙
            meditationIntervals.push(medLater(() => {
              if (gen !== soundGen || !audioCtx || !isSoundOn) return;
              const w = windStrength();
              if (Math.random() < 0.3 + 0.65 * w) {
                ringBell(pickPitch(), 0.09 + 0.09 * w, 3.6);
                // 바람이 셀 때만 가끔 한 번 더, 더 작게
                if (w > 0.7 && Math.random() < 0.35) {
                  meditationIntervals.push(medLater(() => {
                    if (gen === soundGen) ringBell(pickPitch(), 0.05 + 0.05 * w, 3.2);
                  }, 350 + Math.random() * 450));
                }
              }
              scheduleChime(false);
            }, waitMs));
          }
          scheduleChime(true);
        }

        // 남색: 별 하늘 밤 — 아주 옅은 낮은 울림 위로, 높고 맑은 크리스탈 음이 별처럼 하나둘 반짝인다
        else if (kind === 'stars') {
          const bf = audioCtx.createBiquadFilter(); bf.type = 'lowpass'; bf.frequency.setValueAtTime(700, now);
          const bg = audioCtx.createGain(); bg.gain.setValueAtTime(0.06, now);
          bf.connect(bg); bg.connect(sceneOut());
          meditationActiveNodes.push(bf, bg);
          [[110.00, 0.4], [164.81, 0.25], [220.00, 0.15]].forEach(([f, v], i) => {
            const o = audioCtx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f, now);
            const g = audioCtx.createGain(); g.gain.setValueAtTime(v, now);
            addLfo(g.gain, 0.02 + i * 0.013, v * 0.4);
            o.connect(g); g.connect(bf); o.start(now);
            meditationActiveNodes.push(o, g);
          });
          const cOut = audioCtx.createBiquadFilter(); cOut.type = 'lowpass'; cOut.frequency.setValueAtTime(6000, now);
          const echo = audioCtx.createDelay(2.0); echo.delayTime.setValueAtTime(0.9, now);
          const echoFb = audioCtx.createGain(); echoFb.gain.setValueAtTime(0.38, now);
          const echoLp = audioCtx.createBiquadFilter(); echoLp.type = 'lowpass'; echoLp.frequency.setValueAtTime(3000, now);
          const echoWet = audioCtx.createGain(); echoWet.gain.setValueAtTime(0.4, now);
          cOut.connect(sceneOut());
          cOut.connect(echo); echo.connect(echoLp); echoLp.connect(echoFb); echoFb.connect(echo); echoLp.connect(echoWet); echoWet.connect(sceneOut());
          meditationActiveNodes.push(cOut, echo, echoFb, echoLp, echoWet);
          // 유리잔을 살짝 친 듯한 음: 맑은 기음 + 금방 사라지는 높은 배음
          function crystal(when, f, vol, pan) {
            const g = audioCtx.createGain();
            g.gain.setValueAtTime(0.0001, when);
            g.gain.linearRampToValueAtTime(vol, when + 0.01);
            g.gain.exponentialRampToValueAtTime(0.0001, when + 5.5);
            let out = g;
            if (audioCtx.createStereoPanner) { const pn = audioCtx.createStereoPanner(); pn.pan.setValueAtTime(pan, when); g.connect(pn); out = pn; }
            out.connect(cOut);
            [[f, 1, 5.5], [f * 2.76, 0.18, 1.6], [f * 5.4, 0.06, 0.6]].forEach(([ff, v, d]) => {
              const o = audioCtx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(ff, when);
              const og = audioCtx.createGain(); og.gain.setValueAtTime(v, when); og.gain.exponentialRampToValueAtTime(0.0001, when + d);
              o.connect(og); og.connect(g); o.start(when); o.stop(when + 5.6);
            });
          }
          const scale = [659.25, 783.99, 880.00, 987.77, 1174.66, 1318.51];
          function twinkle(first) {
            const waitMs = first ? 1200 : 1600 + Math.random() * 3000;
            meditationIntervals.push(medLater(() => {
              if (gen !== soundGen || !audioCtx || !isSoundOn) return;
              const t = audioCtx.currentTime + 0.05;
              crystal(t, scale[Math.floor(Math.random() * scale.length)], 0.035 + Math.random() * 0.025, Math.random() * 1.2 - 0.6);
              if (Math.random() < 0.3) crystal(t + 0.25 + Math.random() * 0.3, scale[Math.floor(Math.random() * scale.length)], 0.02, Math.random() * 1.2 - 0.6);
              twinkle(false);
            }, waitMs));
          }
          twinkle(true);
        }

        // 번외: 해 질 녘 노을 — 차분한 저녁 음악. 낮게 깔린 따뜻한 화음 위로, 맑은 음이 하나씩 천천히 떨어진다
        else if (kind === 'sunset') {
          // 1) 바탕 화음 (D장조 계열, 음마다 다른 빠르기로 아주 천천히 떠올랐다 가라앉음. 8초 출렁임 없음)
          const pf = audioCtx.createBiquadFilter(); pf.type = 'lowpass'; pf.frequency.setValueAtTime(900, now); pf.Q.setValueAtTime(0.7, now);
          const pg = audioCtx.createGain(); pg.gain.setValueAtTime(0.11, now);
          pf.connect(pg); pg.connect(sceneOut());
          meditationActiveNodes.push(pf, pg);
          [73.42, 110.00, 146.83, 185.00, 220.00, 277.18].forEach((f, i) => {
            [-0.6, 0.6].forEach((dt, j) => {
              const o = audioCtx.createOscillator(); o.type = j ? 'sine' : 'triangle';
              o.frequency.setValueAtTime(f + dt, now);
              const g = audioCtx.createGain(); g.gain.setValueAtTime(0.16 / (i * 0.6 + 1), now);
              addLfo(g.gain, 0.03 + i * 0.017 + j * 0.011, 0.07 / (i * 0.6 + 1));
              o.connect(g); g.connect(pf); o.start(now);
              meditationActiveNodes.push(o, g);
            });
          });
          // 2) 맑은 음: 부드럽게 울리고 길게 사라짐. 메아리를 살짝
          const bellOut = audioCtx.createBiquadFilter(); bellOut.type = 'lowpass'; bellOut.frequency.setValueAtTime(2600, now);
          const echo = audioCtx.createDelay(1.5); echo.delayTime.setValueAtTime(0.62, now);
          const echoFb = audioCtx.createGain(); echoFb.gain.setValueAtTime(0.32, now);
          const echoWet = audioCtx.createGain(); echoWet.gain.setValueAtTime(0.35, now);
          bellOut.connect(sceneOut());
          bellOut.connect(echo); echo.connect(echoFb); echoFb.connect(echo); echo.connect(echoWet); echoWet.connect(sceneOut());
          meditationActiveNodes.push(bellOut, echo, echoFb, echoWet);
          const scale = [293.66, 329.63, 369.99, 440.00, 493.88, 587.33];
          let last = 3;
          function note(when, f, vol) {
            const g = audioCtx.createGain();
            g.gain.setValueAtTime(0.0001, when);
            g.gain.linearRampToValueAtTime(vol, when + 0.03);
            g.gain.exponentialRampToValueAtTime(vol * 0.35, when + 0.8);
            g.gain.exponentialRampToValueAtTime(0.0001, when + 4.5);
            g.connect(bellOut);
            [[f, 1], [f * 2, 0.18], [f * 3.01, 0.05]].forEach(([ff, v]) => {
              const o = audioCtx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(ff, when);
              const og = audioCtx.createGain(); og.gain.setValueAtTime(v, when);
              o.connect(og); og.connect(g); o.start(when); o.stop(when + 4.6);
            });
          }
          function scheduleNote(first) {
            const waitMs = first ? 2000 : 2200 + Math.random() * 2800; // 2~5초에 한 음
            meditationIntervals.push(medLater(() => {
              if (gen !== soundGen || !audioCtx || !isSoundOn) return;
              // 앞 음에서 크게 튀지 않게 한두 칸만 움직인다
              last = Math.max(0, Math.min(scale.length - 1, last + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)]));
              const t = audioCtx.currentTime + 0.05;
              note(t, scale[last], 0.05 + Math.random() * 0.025);
              // 가끔 아래 음 하나를 함께 (화음처럼)
              if (Math.random() < 0.25) note(t + 0.02, scale[Math.max(0, last - 2)] / 2, 0.03);
              scheduleNote(false);
            }, waitMs));
          }
          scheduleNote(true);
        }

        // 노랑: 봄 아침 개나리 — 바닥의 아주 옅은 밝은 화음과, 멀리서 가끔 들리는 작은 새소리
        else if (kind === 'spring') {
          const bf = audioCtx.createBiquadFilter(); bf.type = 'lowpass'; bf.frequency.setValueAtTime(1800, now);
          const bg = audioCtx.createGain(); bg.gain.setValueAtTime(0.04, now);
          bf.connect(bg); bg.connect(sceneOut());
          meditationActiveNodes.push(bf, bg);
          [392.00, 493.88, 587.33].forEach(f => {
            const o = audioCtx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f, now);
            const g = audioCtx.createGain(); g.gain.setValueAtTime(0.25, now);
            o.connect(g); g.connect(bf); o.start(now);
            meditationActiveNodes.push(o, g);
          });
          // 봄 아침의 옅은 공기 소리
          const airF = audioCtx.createBiquadFilter(); airF.type = 'bandpass'; airF.frequency.setValueAtTime(900, now); airF.Q.setValueAtTime(0.5, now);
          const airG = audioCtx.createGain(); airG.gain.setValueAtTime(0.05, now);
          noiseSrc(3.1).connect(airF); airF.connect(airG); airG.connect(sceneOut());
          meditationActiveNodes.push(airF, airG);
          function breatheBed() {
            if (gen !== soundGen || !audioCtx || !isSoundOn) return;
            const t = audioCtx.currentTime;
            bg.gain.cancelScheduledValues(t);
            bg.gain.setValueAtTime(0.008, t); bg.gain.linearRampToValueAtTime(0.014, t + 4); bg.gain.linearRampToValueAtTime(0.008, t + 8);
            airG.gain.cancelScheduledValues(t);
            airG.gain.setValueAtTime(0.025, t); // 고르게
          }
          breatheBed();
          meditationIntervals.push(setInterval(breatheBed, 8000));

          const birdOut = audioCtx.createBiquadFilter(); birdOut.type = 'lowpass'; birdOut.frequency.setValueAtTime(5000, now);
          birdOut.connect(sceneOut());
          meditationActiveNodes.push(birdOut);
          function chirp(when, base, vol, pan) {
            const o = audioCtx.createOscillator(); o.type = 'sine';
            const g = audioCtx.createGain();
            o.frequency.setValueAtTime(base, when);
            o.frequency.exponentialRampToValueAtTime(base * 1.3, when + 0.05);
            o.frequency.exponentialRampToValueAtTime(base * 0.95, when + 0.11);
            g.gain.setValueAtTime(0.0001, when);
            g.gain.linearRampToValueAtTime(vol, when + 0.015);
            g.gain.exponentialRampToValueAtTime(0.0001, when + 0.13);
            o.connect(g);
            if (audioCtx.createStereoPanner) {
              const p = audioCtx.createStereoPanner(); p.pan.setValueAtTime(pan, when);
              g.connect(p); p.connect(birdOut);
            } else {
              g.connect(birdOut);
            }
            o.start(when); o.stop(when + 0.16);
          }
          function birdPhrase() {
            const t = audioCtx.currentTime + 0.05;
            const base = 2600 + Math.random() * 1200;
            const n = 2 + Math.floor(Math.random() * 3);
            const vol = 0.05 + Math.random() * 0.04;
            const pan = Math.random() * 1.2 - 0.6;
            for (let i = 0; i < n; i++) {
              chirp(t + i * (0.14 + Math.random() * 0.06), base * (1 + (Math.random() - 0.5) * 0.08), vol * (i === n - 1 ? 0.7 : 1), pan);
            }
          }
          // 두 번째 새: 조금 낮고 느리게 '휘-이' 두 음
          function birdPhrase2() {
            const t = audioCtx.currentTime + 0.05;
            const base = 1700 + Math.random() * 500, vol = 0.04 + Math.random() * 0.03, pan = Math.random() * 1.4 - 0.7;
            [[0, 1], [0.32, 0.84]].forEach(([dt, r]) => {
              const o = audioCtx.createOscillator(); o.type = 'sine';
              const g = audioCtx.createGain();
              o.frequency.setValueAtTime(base * r, t + dt);
              o.frequency.linearRampToValueAtTime(base * r * 1.06, t + dt + 0.22);
              g.gain.setValueAtTime(0.0001, t + dt);
              g.gain.linearRampToValueAtTime(vol, t + dt + 0.04);
              g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.26);
              o.connect(g);
              if (audioCtx.createStereoPanner) { const pn = audioCtx.createStereoPanner(); pn.pan.setValueAtTime(pan, t); g.connect(pn); pn.connect(birdOut); }
              else g.connect(birdOut);
              o.start(t + dt); o.stop(t + dt + 0.3);
            });
          }
          function scheduleBird2() {
            meditationIntervals.push(medLater(() => {
              if (gen !== soundGen || !audioCtx || !isSoundOn) return;
              birdPhrase2(); scheduleBird2();
            }, 5000 + Math.random() * 8000));
          }
          scheduleBird2();
          function scheduleBird(first) {
            const waitMs = first ? 1500 : 2500 + Math.random() * 4500; // 2.5~7초 사이 불규칙
            meditationIntervals.push(medLater(() => {
              if (gen !== soundGen || !audioCtx || !isSoundOn) return;
              birdPhrase();
              if (Math.random() < 0.25) {
                meditationIntervals.push(medLater(() => { if (gen === soundGen) birdPhrase(); }, 600 + Math.random() * 700));
              }
              scheduleBird(false);
            }, waitMs));
          }
          scheduleBird(true);
        }

        // 빨강: 모닥불 — 불길이 후르르 일렁이는 소리, 잘게 계속 타닥거리는 소리, 가끔 '탁' 하고 튀는 소리
        else if (kind === 'fire') {
          // 1) 불길: 낮은 바람 같은 소리가 박자 없이 빠르게 떨린다 (후르르)
          const ff = audioCtx.createBiquadFilter(); ff.type = 'lowpass'; ff.frequency.setValueAtTime(520, now); ff.Q.setValueAtTime(0.4, now);
          const fg = audioCtx.createGain(); fg.gain.setValueAtTime(0.16, now);
          noiseSrc(1.7).connect(ff); ff.connect(fg); fg.connect(sceneOut());
          // 떨림: 잡음을 아주 느리게 틀어 만든 불규칙한 흔들림
          const fl = audioCtx.createBufferSource(); fl.buffer = getPinkNoiseBuffer(); fl.loop = true;
          fl.playbackRate.setValueAtTime(0.004, now);
          const flf = audioCtx.createBiquadFilter(); flf.type = 'lowpass'; flf.frequency.setValueAtTime(14, now);
          const fld = audioCtx.createGain(); fld.gain.setValueAtTime(0.5, now);
          fl.connect(flf); flf.connect(fld); fld.connect(fg.gain); fl.start(now, Math.random() * 4);
          // 2) 옅은 '쉬' 소리: 나무에서 김이 새는 소리
          const hf = audioCtx.createBiquadFilter(); hf.type = 'highpass'; hf.frequency.setValueAtTime(3500, now);
          const hg = audioCtx.createGain(); hg.gain.setValueAtTime(0.012, now);
          noiseSrc(2.9).connect(hf); hf.connect(hg); hg.connect(sceneOut());
          meditationActiveNodes.push(ff, fg, fl, flf, fld, hf, hg);
          // 3) 타닥: 아주 짧은 소리 조각. 조각마다 높이가 다르다
          function tick(when, vol, len, freq, q) {
            const n = audioCtx.createBufferSource(); n.buffer = getPinkNoiseBuffer();
            const f = audioCtx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(freq, when); f.Q.setValueAtTime(q, when);
            const g = audioCtx.createGain();
            g.gain.setValueAtTime(0.0001, when);
            g.gain.linearRampToValueAtTime(vol, when + 0.001);
            g.gain.exponentialRampToValueAtTime(0.0001, when + len);
            n.connect(f); f.connect(g);
            if (audioCtx.createStereoPanner) {
              const pn = audioCtx.createStereoPanner(); pn.pan.setValueAtTime(Math.random() * 0.9 - 0.45, when);
              g.connect(pn); pn.connect(sceneOut());
            } else {
              g.connect(sceneOut());
            }
            n.start(when, Math.random() * 4); n.stop(when + len + 0.02);
          }
          // 불이 바쁘게 탈 때와 잠잠할 때가 천천히 오간다
          let busy = 0.5;
          function crackleLoop() {
            meditationIntervals.push(medLater(() => {
              if (gen !== soundGen || !audioCtx || !isSoundOn) return;
              const t = audioCtx.currentTime + 0.02;
              busy = Math.min(1, Math.max(0.15, busy + (Math.random() - 0.5) * 0.12));
              // 잔 타닥: 0.25초 동안 0~4개
              const n = Math.floor(Math.random() * (1 + busy * 4.5));
              for (let k = 0; k < n; k++) {
                tick(t + Math.random() * 0.25, 0.15 + Math.random() * 0.45, 0.004 + Math.random() * 0.01, 1800 + Math.random() * 4200, 1.2);
              }
              // 가끔 '탁': 조금 더 낮고 굵게, 바로 뒤에 잔 조각 몇 개
              if (Math.random() < 0.035 + 0.05 * busy) {
                const w = t + Math.random() * 0.2;
                tick(w, 0.7 + Math.random() * 0.5, 0.03 + Math.random() * 0.03, 700 + Math.random() * 700, 1.6);
                tick(w, 0.3, 0.008, 3000 + Math.random() * 2000, 1);
                const m = 2 + Math.floor(Math.random() * 3);
                for (let k = 0; k < m; k++) tick(w + 0.03 + Math.random() * 0.15, 0.15 + Math.random() * 0.25, 0.005 + Math.random() * 0.008, 2500 + Math.random() * 3000, 1.2);
              }
              crackleLoop();
            }, 250));
          }
          crackleLoop();
        }

        // 번외: 단풍길 — 가을 오후의 차분한 음악. 낮게 머무는 울림 위로, 나무 건반 같은 맑은 음이 느리게 이어진다
        else if (kind === 'maple') {
          // 1) 바탕 울림: 아주 낮은 두 음(5도)이 옅게 머문다. 8초 출렁임 없음
          const df = audioCtx.createBiquadFilter(); df.type = 'lowpass'; df.frequency.setValueAtTime(600, now);
          const dg = audioCtx.createGain(); dg.gain.setValueAtTime(0.05, now);
          df.connect(dg); dg.connect(sceneOut());
          meditationActiveNodes.push(df, dg);
          [[55.00, 0.5], [82.41, 0.35], [110.00, 0.22], [164.81, 0.12]].forEach(([f, v], i) => {
            const o = audioCtx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(f, now);
            const g = audioCtx.createGain(); g.gain.setValueAtTime(v, now);
            addLfo(g.gain, 0.025 + i * 0.013, v * 0.35);
            o.connect(g); g.connect(df); o.start(now);
            meditationActiveNodes.push(o, g);
          });
          // 2) 나무 건반(칼림바) 같은 음: 톡 하고 울린 뒤 빨리 잦아든다. 메아리를 살짝
          const kOut = audioCtx.createBiquadFilter(); kOut.type = 'lowpass'; kOut.frequency.setValueAtTime(3200, now);
          const echo = audioCtx.createDelay(1.5); echo.delayTime.setValueAtTime(0.48, now);
          const echoFb = audioCtx.createGain(); echoFb.gain.setValueAtTime(0.28, now);
          const echoWet = audioCtx.createGain(); echoWet.gain.setValueAtTime(0.3, now);
          kOut.connect(sceneOut());
          kOut.connect(echo); echo.connect(echoFb); echoFb.connect(echo); echo.connect(echoWet); echoWet.connect(sceneOut());
          meditationActiveNodes.push(kOut, echo, echoFb, echoWet);
          // A단조 5음 (라 도 레 미 솔): 어느 음을 눌러도 부딪히지 않는다
          const scale = [220.00, 261.63, 293.66, 329.63, 392.00, 440.00, 523.25];
          function pluck(when, f, vol, pan) {
            const g = audioCtx.createGain();
            g.gain.setValueAtTime(0.0001, when);
            g.gain.linearRampToValueAtTime(vol, when + 0.006);
            g.gain.exponentialRampToValueAtTime(vol * 0.25, when + 0.35);
            g.gain.exponentialRampToValueAtTime(0.0001, when + 2.6);
            let out = g;
            if (audioCtx.createStereoPanner) { const pn = audioCtx.createStereoPanner(); pn.pan.setValueAtTime(pan, when); g.connect(pn); out = pn; }
            out.connect(kOut);
            [[f, 1], [f * 2.0, 0.12], [f * 5.4, 0.04]].forEach(([ff, v]) => {
              const o = audioCtx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(ff, when);
              const og = audioCtx.createGain(); og.gain.setValueAtTime(v, when);
              o.connect(og); og.connect(g); o.start(when); o.stop(when + 2.7);
            });
          }
          // 짧은 한 소절(3~5음)을 느리게 치고, 잠깐 쉬었다가 다음 소절
          let pos = 3;
          function phrase(first) {
            const waitMs = first ? 1500 : 3500 + Math.random() * 3000;
            meditationIntervals.push(medLater(() => {
              if (gen !== soundGen || !audioCtx || !isSoundOn) return;
              const t = audioCtx.currentTime + 0.05;
              const n = 3 + Math.floor(Math.random() * 3);
              const gap = 0.75 + Math.random() * 0.35;
              for (let i = 0; i < n; i++) {
                pos = Math.max(0, Math.min(scale.length - 1, pos + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)]));
                pluck(t + i * gap, scale[pos], 0.06 + Math.random() * 0.03, (Math.random() - 0.5) * 0.5);
              }
              phrase(false);
            }, waitMs));
          }
          phrase(true);
        }

        // 초록: 오월의 숲 — 나뭇잎 스치는 바람과 작은 시냇물
        else if (kind === 'forest') {
          const lf = audioCtx.createBiquadFilter(); lf.type = 'bandpass'; lf.frequency.setValueAtTime(2400, now); lf.Q.setValueAtTime(0.6, now);
          const lg = audioCtx.createGain(); lg.gain.setValueAtTime(0.05, now);
          noiseSrc(0).connect(lf); lf.connect(lg); lg.connect(sceneOut());
          const rf = audioCtx.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.setValueAtTime(1100, now); rf.Q.setValueAtTime(1.4, now);
          const rg = audioCtx.createGain(); rg.gain.setValueAtTime(0.12, now);
          noiseSrc(2.3).connect(rf); rf.connect(rg); rg.connect(sceneOut());
          meditationActiveNodes.push(lf, lg, rf, rg);
          // 시냇물: 크기와 높이가 조금씩 다른 빠르기로 출렁여 졸졸 흐르는 느낌
          addLfo(lg.gain, 1.3, 0.02); addLfo(lg.gain, 2.9, 0.012); // 잎이 잘게 살랑이는 떨림
          addLfo(rg.gain, 0.73, 0.035);
          addLfo(rg.gain, 1.9, 0.02);
          addLfo(rf.frequency, 0.31, 180);
          // 물방울: 짧고 맑은 소리가 불규칙하게 또르르
          const dropOut = audioCtx.createBiquadFilter(); dropOut.type = 'lowpass'; dropOut.frequency.setValueAtTime(3500, now);
          dropOut.connect(sceneOut());
          meditationActiveNodes.push(dropOut);
          function drop(when, base, vol) {
            const o = audioCtx.createOscillator(); o.type = 'sine';
            const g = audioCtx.createGain();
            o.frequency.setValueAtTime(base, when);
            o.frequency.exponentialRampToValueAtTime(base * 1.45, when + 0.045);
            g.gain.setValueAtTime(0.0001, when);
            g.gain.linearRampToValueAtTime(vol, when + 0.008);
            g.gain.exponentialRampToValueAtTime(0.0001, when + 0.07);
            o.connect(g); g.connect(dropOut);
            o.start(when); o.stop(when + 0.09);
          }
          function scheduleDrops() {
            meditationIntervals.push(medLater(() => {
              if (gen !== soundGen || !audioCtx || !isSoundOn) return;
              const t = audioCtx.currentTime + 0.02;
              const n = 1 + Math.floor(Math.random() * 3);
              for (let i = 0; i < n; i++) drop(t + i * (0.07 + Math.random() * 0.08), 700 + Math.random() * 900, 0.02 + Math.random() * 0.025);
              scheduleDrops();
            }, 250 + Math.random() * 900));
          }
          scheduleDrops();
          function breatheLeaves() {
            if (gen !== soundGen || !audioCtx || !isSoundOn) return;
            const t = audioCtx.currentTime;
            lg.gain.cancelScheduledValues(t); lf.frequency.cancelScheduledValues(t);
            lg.gain.setValueAtTime(0.07, t);
            lf.frequency.setValueAtTime(2600, t);
          }
          breatheLeaves();
          meditationIntervals.push(setInterval(breatheLeaves, 8000));
        }

        // 번외: 양수리 시냇물 — 파일을 못 불러올 때만 쓰는 대신 소리 (졸졸 흐르는 물)
        else if (kind === 'stream') {
          const rf = audioCtx.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.setValueAtTime(1300, now); rf.Q.setValueAtTime(1.1, now);
          const rg = audioCtx.createGain(); rg.gain.setValueAtTime(0.14, now);
          noiseSrc(1.7).connect(rf); rf.connect(rg); rg.connect(sceneOut());
          meditationActiveNodes.push(rf, rg);
          addLfo(rg.gain, 0.61, 0.035);
          addLfo(rf.frequency, 0.27, 200);
        }

        // 번외: 비 오는 날 — 파일을 못 불러올 때만 쓰는 대신 소리 (고르게 쏴- 하는 소리)
        else if (kind === 'rain') {
          const rf = audioCtx.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.setValueAtTime(2500, now); rf.Q.setValueAtTime(0.35, now);
          const rg = audioCtx.createGain(); rg.gain.setValueAtTime(0.12, now);
          noiseSrc(0.9).connect(rf); rf.connect(rg); rg.connect(sceneOut());
          meditationActiveNodes.push(rf, rg);
        }
      } catch (e) {
        console.warn('Meditation audio error:', e);
      }
    }

    // ── 소리 저절로 끄기 (30분 / 1시간 / 계속). 고른 값은 기억한다 ──
    // 소리를 켠 때부터 센다. 장면을 바꿔도 다시 세지 않는다. 다 되면 소리를 천천히 줄여 끄고,
    // '화면 끔' 중이면 까만 화면은 그대로 두고 밝기와 화면 꺼짐만 원래대로 돌려 폰이 스스로 잠들게 한다.
    const PEACE_TIMER_OPTIONS = [30, 60, 0]; // 분. 0 = 계속
    let peaceTimerMin = (function() {
      try {
        const v = parseInt(localStorage.getItem('lifeguard_peace_timer_min') || '30', 10);
        return PEACE_TIMER_OPTIONS.includes(v) ? v : 30;
      } catch (_) { return 30; }
    })();
    let peaceSleepTimer = null;
    let peaceSleepEndsAt = 0; // 소리가 저절로 꺼질 시각 (0 = 없음). 앱 밖에서는 네이티브가 이 시각에 끈다
    function updatePeaceTimerUI() {
      const btn = document.getElementById('peaceTimerBtn');
      if (btn) btn.textContent = '⏲ ' + (peaceTimerMin === 0 ? '계속' : peaceTimerMin === 60 ? '1시간' : peaceTimerMin + '분');
    }
    function clearPeaceSleepTimer() {
      if (peaceSleepTimer) { clearTimeout(peaceSleepTimer); peaceSleepTimer = null; }
      peaceSleepEndsAt = 0;
    }
    function startPeaceSleepTimer() {
      clearPeaceSleepTimer();
      if (!isSoundOn || peaceTimerMin === 0) { syncNativePeaceSound(); return; }
      peaceSleepEndsAt = Date.now() + peaceTimerMin * 60000;
      syncNativePeaceSound();
      peaceSleepTimer = setTimeout(() => {
        peaceSleepTimer = null;
        peaceSleepEndsAt = 0;
        if (!isSoundOn) return;
        isSoundOn = false;
        updateSoundTrackUI();
        stopMeditationSound(4);
      }, peaceTimerMin * 60000);
    }
    function cyclePeaceSleepTimer(e) {
      if (e) e.stopPropagation();
      triggerHaptic();
      peaceTimerMin = PEACE_TIMER_OPTIONS[(PEACE_TIMER_OPTIONS.indexOf(peaceTimerMin) + 1) % PEACE_TIMER_OPTIONS.length];
      try { localStorage.setItem('lifeguard_peace_timer_min', String(peaceTimerMin)); } catch (_) {}
      updatePeaceTimerUI();
      startPeaceSleepTimer(); // 바꾼 때부터 다시 센다
      startPeaceChromeTimer();
    }

    function updateSoundTrackUI() {
      // 소리가 켜지면 타이머를 걸고(이미 걸려 있으면 그대로), 꺼지면 거둔다
      if (!isSoundOn) clearPeaceSleepTimer();
      else if (!peaceSleepTimer) startPeaceSleepTimer();
      updatePeaceTimerUI();
      syncNativePeaceSound();
      const icon = document.getElementById('soundIcon');
      const statusText = document.getElementById('soundStatusText');
      const trackName = document.getElementById('soundTrackName');
      if (icon) icon.textContent = isSoundOn ? '🔊' : '🔇';
      if (statusText) statusText.textContent = isSoundOn ? '소리 켬' : '소리 끔';
      if (trackName) {
        trackName.style.display = 'inline-block';
        // 1.2.5: 타이머 버튼이 들어와 자리가 좁아져, 곡 이름은 띄우지 않는다 (바로 아래 장면 제목에 같은 이름이 있다)
        if (false) {
          trackName.style.opacity = '0';
          trackName.style.maxWidth = '0px';
          trackName.style.marginLeft = '0px';
        }
      }
    }

    function toggleMeditationAudio() {
      isSoundOn = !isSoundOn;
      updateSoundTrackUI();
      if (isSoundOn) {
        restartPeaceBreath();
        playMeditationSound(currentPeaceIdx);
      } else {
        stopMeditationSound(1.2);
      }
    }

    // ── 호흡 박자: 화면의 원, 소리, 아래 안내 글자가 같은 8초(4초 들이쉬고·4초 내쉬고)를 따른다 ──
    let peaceBreathStart = performance.now();
    let peaceGuideTimer = null;
    let peaceGuidePhase = null;
    function restartPeaceBreath() {
      document.querySelectorAll('#peaceVisualContent .anim-breath').forEach(el => {
        el.style.animationName = 'none';
        void el.offsetWidth;
        el.style.animationName = '';
      });
      peaceBreathStart = performance.now();
      peaceGuidePhase = null;
      updatePeaceBreathGuide();
    }
    // 파도 장면: 원이 커질 때 '들이쉬고', 작아질 때 '내쉬고'가 옅게 번갈아 뜬다 (⑦)
    function updatePeaceBreathGuide() {
      const q = document.getElementById('peaceSceneQuote');
      if (!q || peaceScenes[currentPeaceIdx].kind !== 'wave') return;
      const phase = ((performance.now() - peaceBreathStart) % 8000) < 4000 ? 'in' : 'out';
      if (phase === peaceGuidePhase) return;
      const first = peaceGuidePhase === null;
      peaceGuidePhase = phase;
      const text = phase === 'in' ? '천천히 들이쉬고' : '천천히 내쉬고';
      if (first) { q.textContent = text; q.style.opacity = '1'; return; }
      q.style.opacity = '0';
      setTimeout(() => {
        if (peaceScenes[currentPeaceIdx].kind !== 'wave') return; // 그새 다른 장면으로 바꿨으면 그대로 둔다
        q.textContent = text; q.style.opacity = '1';
      }, 450);
    }
    function startPeaceBreathGuide() {
      if (peaceGuideTimer) clearInterval(peaceGuideTimer);
      peaceGuideTimer = setInterval(updatePeaceBreathGuide, 200);
    }
    function stopPeaceBreathGuide() {
      if (peaceGuideTimer) { clearInterval(peaceGuideTimer); peaceGuideTimer = null; }
    }

    let currentTouchStyle = 'breath'; // 디폴트: 3가지 중 2번째 (숨결)
