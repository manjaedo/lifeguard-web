// 라이프가드 12-cloud.js — 1.3.0 (사용자 12.5 "이젠 코드 파일 나누어도 될 것 같음")에 index.html의 큰 스크립트에서 그대로 떼어 냄.
// 모든 js 파일은 한 이름 공간(전역)을 함께 쓴다. index.html에 적힌 순서대로 불러야 한다. 지도: docs/CODE_MAP.md
    // ───────── 기록 지키기 (1.2.8) ─────────
    // 아이폰 사파리는 폰 안 기록(localStorage)을 스스로 지울 때가 있다 → 켠 사람만 Firebase(Firestore, 서울)에 저절로 담는다.
    // 웹판은 Firebase 구글 로그인 창, 안드로이드 앱은 앱이 구글 로그인을 하고 토큰만 넘긴다(WebView 안 구글 로그인은 막혀 있음). 이름·기분 모양 그림처럼 이 기기에만 두는 값은 담지 않는다.
    // 저장 자리: lifeguard/{uid}/cycles/current (지금 주기), lifeguard/{uid}/cycles/{c날짜} (진료 완료로 넘긴 지난 주기 = 보관함).
    // 값은 localStorage 문자열 그대로 담는다(data 칸) → 불러올 때 그대로 되돌리고, 나중에 가공할 때 JSON.parse.
    // Firebase 웹 앱 설정 (haru-hanjul 프로젝트를 함께 씀, Life Guard 기록은 lifeguard/{uid} 칸에만). apiKey는 비밀이 아님 — 지키는 것은 Firestore 규칙.
    const CLOUD_CONFIG = {
      apiKey: 'AIzaSyDroq35SSRzp-oTmE4rtkjLpgQzbxqWfTo',
      authDomain: 'haru-hanjul-f16fc.firebaseapp.com',
      projectId: 'haru-hanjul-f16fc',
      appId: '1:6418622627:web:551e87825217d28fa0b716'
    };
    const CLOUD_SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';
    const CLOUD_SKIP = /^lifeguard_(patient_name|ios_guide_dismissed|whats_new_hidden|activity_granted|sleep_auto|mood_glyph_sets|mood_glyphs|mood_glyph_active|mood_size|cloud_.*)$/;
    const cloud = { fb: null, loading: null, user: null, ready: false, status: 'idle', timer: null, checked: false, archiveCount: null };
    const cloudOrigSet = Storage.prototype.setItem;
    const cloudOrigRemove = Storage.prototype.removeItem;

    // 안드로이드 앱: 구글 로그인은 앱(Credential Manager)이 하고 토큰만 넘겨받는다 (googleSignInReady가 있어야 보임)
    function cloudNative() {
      try { return !!(window.AndroidBridge && typeof window.AndroidBridge.googleSignInReady === 'function' && window.AndroidBridge.googleSignInReady()); } catch (_) { return false; }
    }
    function cloudAvailable() { return !!CLOUD_CONFIG && (!window.AndroidBridge || cloudNative()); }
    function cloudGet(k) { try { return localStorage.getItem(k); } catch (_) { return null; } }
    function cloudPut(k, v) { try { if (v === null) cloudOrigRemove.call(localStorage, k); else cloudOrigSet.call(localStorage, k, v); } catch (_) {} }
    function cloudOn() { return cloudGet('lifeguard_cloud_on') === 'true'; }
    function cloudIsSynced(k) { return typeof k === 'string' && k.startsWith('lifeguard_') && !CLOUD_SKIP.test(k); }

    // 기록이 바뀌면(어느 함수에서 저장하든) 몇 초 모았다가 한 번 담는다
    Storage.prototype.setItem = function(k, v) {
      // 1.2.9: 값이 그대로면 '못 담음'으로 치지 않는다 (앱을 열 때마다 테마·글자 크기를 같은 값으로 다시 적어서,
      //        다른 기기에서 적은 새 기록을 이 폰의 옛 것으로 덮을 뻔했다)
      const watch = this === window.localStorage && cloudIsSynced(k);
      const same = watch && this.getItem(k) === String(v);
      cloudOrigSet.call(this, k, v);
      if (watch && !same) cloudMarkDirty();
    };
    Storage.prototype.removeItem = function(k) {
      cloudOrigRemove.call(this, k);
      if (this === window.localStorage && cloudIsSynced(k)) cloudMarkDirty();
    };

    function cloudSnapshot() {
      const data = {};
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (cloudIsSynced(k)) data[k] = localStorage.getItem(k);
        }
      } catch (_) {}
      return data;
    }
    function cloudHasRecords(data) {
      const n = (k) => { try { const v = JSON.parse(data[k] || 'null'); return Array.isArray(v) ? v.length : (v && typeof v === 'object' ? Object.keys(v).length : 0); } catch (_) { return 0; } };
      return n('lifeguard_mood_records') + n('lifeguard_pill_records') + n('lifeguard_doctor_notes') + n('lifeguard_sleep_log') > 0;
    }

    function cloudLoadSdk() {
      if (cloud.fb) return Promise.resolve(cloud.fb);
      if (cloud.loading) return cloud.loading;
      cloud.loading = Promise.all([
        import(CLOUD_SDK + 'firebase-app.js'),
        import(CLOUD_SDK + 'firebase-auth.js'),
        import(CLOUD_SDK + 'firebase-firestore-lite.js')
      ]).then(([appM, authM, fsM]) => {
        const app = appM.initializeApp(CLOUD_CONFIG);
        // 앱(file://)에서는 IndexedDB가 안 될 수 있어 localStorage로도 로그인 상태를 지킨다
        const auth = window.AndroidBridge
          ? authM.initializeAuth(app, { persistence: [authM.indexedDBLocalPersistence, authM.browserLocalPersistence] })
          : authM.getAuth(app);
        const db = fsM.getFirestore(app);
        cloud.fb = { authM, fsM, auth, db };
        if (!window.AndroidBridge) authM.getRedirectResult(auth).catch(() => {});
        authM.onAuthStateChanged(auth, (u) => {
          cloud.user = u;
          // 앱: 켜 두었는데 로그인이 풀려 있으면, 전에 고른 계정으로 조용히 한 번 다시 잇는다 (창 없음)
          if (!u && window.AndroidBridge && cloudOn() && !cloud.silentTried) {
            cloud.silentTried = true;
            try { window.AndroidBridge.googleSignIn(true); return; } catch (_) {}
          }
          cloud.ready = true;
          if (u) {
            cloudPut('lifeguard_cloud_on', 'true');
            cloudCloseGate();
            cloudAfterLogin();
          } else {
            cloudShowGate();
          }
          renderCloudCard();
        });
        return cloud.fb;
      }).catch((err) => {
        cloud.loading = null;
        cloud.status = 'offline';
        renderCloudCard();
        cloudOfflineCheck();
        throw err;
      });
      return cloud.loading;
    }
    function cloudRef(id) {
      const { fsM, db } = cloud.fb;
      return fsM.doc(db, 'lifeguard', cloud.user.uid, 'cycles', id);
    }

    function cloudMarkDirty() {
      if (!cloudOn()) return;
      cloudPut('lifeguard_cloud_local_at', String(Date.now()));
      cloudPut('lifeguard_cloud_dirty', 'true');
      clearTimeout(cloud.timer);
      cloud.timer = setTimeout(cloudSave, 2500);
    }
    // 1.2.12: 일부러 비움(진료 완료·데이터 비우기)은 폰에도 적어 둔다.
    //   예전에는 메모리에만 있어서, 비운 뒤 DB에 담기 전에 앱을 닫으면 다시 열 때 '폰이 비었으니 DB 것을 가져오기'가 지난 기록을 되살렸다.
    function cloudMarkReset() {
      cloud.allowEmpty = true;
      if (cloudOn() && cloud.user) cloudPut('lifeguard_cloud_reset', 'true'); // 로그인 안 한 때는 남기지 않는다 (나중에 로그인하며 DB를 비우지 않게)
    }
    function cloudResetPending() { return !!cloud.allowEmpty || cloudGet('lifeguard_cloud_reset') === 'true'; }
    // 1.2.12: 한 건 지움(말씀·잠)은 합치기를 건너뛰지 않는다. 지운 것만 적어 두었다가 합친 뒤에 다시 뺀다.
    //   (예전에는 지울 때도 합치기를 건너뛰어, 그 사이 다른 기기에서 적은 기록을 덮었다)
    //   k: 기록 이름, id: 합칠 때 쓰는 열쇠 (말씀은 글, 잠은 날짜)
    function cloudRemovedList() {
      try { const v = JSON.parse(cloudGet('lifeguard_cloud_removed') || '[]'); return Array.isArray(v) ? v.filter(x => x && x.k && typeof x.id === 'string') : []; } catch (_) { return []; }
    }
    function cloudMarkRemoved(k, id) {
      if (!cloudOn()) return;
      const list = cloudRemovedList();
      list.push({ k, id: String(id), t: Date.now() + '-' + Math.random().toString(36).slice(2, 7) });
      cloudPut('lifeguard_cloud_removed', JSON.stringify(list.slice(-200)));
    }
    // 지운 뒤 담기 전에 같은 것을 다시 적으면(같은 날 잠, 같은 글) 지움 표시를 뗀다
    function cloudUnmarkRemoved(k, id) {
      const list = cloudRemovedList();
      const left = list.filter(x => !(x.k === k && (k === 'lifeguard_doctor_notes' ? x.id.trim() === String(id).trim() : x.id === String(id))));
      if (left.length !== list.length) cloudPut('lifeguard_cloud_removed', left.length ? JSON.stringify(left) : null);
    }
    function cloudApplyRemoved(data, removed) {
      if (!removed.length) return data;
      const out = Object.assign({}, data);
      const notes = removed.filter(x => x.k === 'lifeguard_doctor_notes').map(x => x.id.trim());
      const days = removed.filter(x => x.k === 'lifeguard_sleep_log').map(x => x.id);
      if (notes.length && out.lifeguard_doctor_notes) {
        try {
          const left = notes.slice();
          out.lifeguard_doctor_notes = JSON.stringify(JSON.parse(out.lifeguard_doctor_notes).filter(n => { const i = left.indexOf(String(n).trim()); if (i < 0) return true; left.splice(i, 1); return false; }));
        } catch (_) {}
      }
      if (days.length && out.lifeguard_sleep_log) {
        try { const o = JSON.parse(out.lifeguard_sleep_log); days.forEach(d => { delete o[d]; }); out.lifeguard_sleep_log = JSON.stringify(o); } catch (_) {}
      }
      const drinks = removed.filter(x => x.k === 'lifeguard_drink_log').map(x => x.id); // 1.3.1: 지운 술 마신 날
      if (drinks.length && out.lifeguard_drink_log) {
        try { const o = JSON.parse(out.lifeguard_drink_log); drinks.forEach(d => { delete o[d]; }); out.lifeguard_drink_log = JSON.stringify(o); } catch (_) {}
      }
      const evs = removed.filter(x => x.k === 'lifeguard_life_events').map(x => x.id); // 1.2.14: 지운 일
      if (evs.length && out.lifeguard_life_events) {
        try { out.lifeguard_life_events = JSON.stringify(JSON.parse(out.lifeguard_life_events).filter(e => !evs.includes(String(e && e.id)))); } catch (_) {}
      }
      return out;
    }

    // 1.2.12: 담기는 한 번에 하나씩. 담는 중에 또 부르면, 끝난 뒤 한 번 더 담는다 (그때의 새 기록으로).
    //   (예전에는 두 번이 겹쳐 먼저 시작한 옛 것이 나중에 담기거나, 담는 중에 적은 기록의 '못 담음' 표시가 지워질 수 있었다)
    let cloudSaveChain = Promise.resolve();
    function cloudSave() {
      clearTimeout(cloud.timer);
      if (cloud.saveQueued) return cloud.saveQueued;
      const run = cloudSaveChain.then(() => { cloud.saveQueued = null; return cloudSaveOnce(); });
      cloud.saveQueued = run;
      cloudSaveChain = run.catch(() => {});
      return run;
    }
    async function cloudSaveOnce() {
      clearTimeout(cloud.timer);
      if (!cloudOn() || !cloud.fb || !cloud.user || !cloud.checked) return;
      cloud.status = 'saving';
      renderCloudCard();
      const localAt = cloudGet('lifeguard_cloud_local_at');
      const reset = cloudResetPending();
      const removed = cloudRemovedList();
      let snap = cloudSnapshot();
      let merged = false;
      // 담기 직전에 DB를 한 번 본다
      let rd = null;
      try {
        const cur = await cloud.fb.fsM.getDoc(cloudRef('current'));
        rd = cur.exists() ? cur.data() : null;
      } catch (_) {
        cloud.status = 'failed';
        renderCloudCard();
        cloudOfflineCheck();
        return;
      }
      // 1.2.9 안전장치 (사용자): 이 폰에 기록이 하나도 없는데 DB에는 있으면, 빈 것으로 덮지 않고 DB 것을 가져온다.
      // (예전 판에서 지워진 폰이 빈 기록으로 DB를 덮어 기록이 사라진 일이 있었다)
      // 진료 완료·데이터 비우기(reset), 사용자가 직접 지운 때(removed)는 빈 것도 담는다
      if (!cloudHasRecords(snap) && !reset && !removed.length) {
        if (rd && rd.data && cloudHasRecords(rd.data)) {
          cloud.status = 'idle';
          cloudWriteLocal(rd.data, rd.savedAt, false);
          cloudReloadWith('');
          return;
        }
      }
      // 1.2.11 안전장치: 이 폰이 마지막으로 본 뒤에 다른 곳(웹판·앱·다른 기기)이 DB에 담았으면, 덮지 않고 합쳐서 담는다.
      // (기분·약은 시각, 말씀은 글, 잠은 날짜, 설문은 종류+시각으로 — 로그인 전 폰을 합칠 때와 같은 방식)
      // 진료 완료·데이터 비우기(reset)는 일부러 비운 것이라 합치지 않는다. 한 건 지운 것은 합친 뒤 다시 뺀다 (1.2.12).
      const knownAt = parseInt(cloudGet('lifeguard_cloud_saved_at') || '0', 10);
      if (!reset && rd && rd.data && Object.keys(rd.data).length && (rd.savedAt || 0) !== knownAt) { // 시계가 기기마다 달라 '더 큰지'가 아니라 '내가 본 것과 다른지'로
        snap = cloudApplyRemoved(cloudMergeData(rd.data, snap, false), removed);
        merged = true;
      }
      const at = Date.now();
      try {
        await cloud.fb.fsM.setDoc(cloudRef('current'), { savedAt: at, app: 'web', data: snap });
        if (reset) { cloud.allowEmpty = false; cloudPut('lifeguard_cloud_reset', null); }
        if (removed.length) { const done = new Set(removed.map(x => x.t)); const left = cloudRemovedList().filter(x => !done.has(x.t)); cloudPut('lifeguard_cloud_removed', left.length ? JSON.stringify(left) : null); }
        cloudPut('lifeguard_cloud_saved_at', String(at));
        // 담는 동안 새로 적은 것이 없을 때만 '못 담음' 표시를 지운다 (있으면 곧 한 번 더 담는다)
        if (cloudGet('lifeguard_cloud_local_at') === localAt) cloudPut('lifeguard_cloud_dirty', null);
        cloud.status = 'idle';
        if (merged) { cloudWriteLocal(snap, at, false); cloudReloadWith(''); return; } // 합친 것을 화면에도
      } catch (_) {
        cloud.status = 'failed';
      }
      renderCloudCard();
      cloudOfflineCheck();
    }

    // 로그인하면(앱을 열 때마다·다시 볼 때마다) DB와 맞춘다. 1.2.9 사용자 결정: 기록의 주인은 DB, 폰은 보기용 사본.
    // 인터넷이 없으면 새로 적지 못하므로(cloudWriteBlocked) 합칠 일이 없다 → 못 담은 것만 먼저 담고, 나머지는 늘 DB 것을 그대로.
    async function cloudAfterLogin() {
      if (cloud.checked || cloud.syncing) return;
      cloud.syncing = true;
      let remote = null;
      try {
        const snap = await cloud.fb.fsM.getDoc(cloudRef('current'));
        remote = snap.exists() ? snap.data() : null;
      } catch (_) {
        cloud.syncing = false;
        cloud.status = 'failed';
        renderCloudCard();
        cloudOfflineCheck();
        return; // 이어지면 다시 (cloudRetry)
      }
      cloud.syncing = false;
      cloud.checked = true;
      cloud.lastCheck = Date.now();
      cloudCountArchive();
      const local = cloudSnapshot();
      const savedAt = parseInt(cloudGet('lifeguard_cloud_saved_at') || '0', 10);
      const dirty = cloudGet('lifeguard_cloud_dirty') === 'true';
      const rData = remote && remote.data;
      // ① DB가 비어 있으면 이 폰 것을 담는다
      if (!rData || !Object.keys(rData).length) { cloudSave(); return; }
      // ② 이 폰에 못 담은 것(담다가 끊긴 기록)이 있으면 먼저 담는다
      if (dirty || cloudResetPending() || cloudRemovedList().length) { cloudSave(); return; } // 1.2.12: 일부러 비운 것·지운 것도 먼저
      // ③ 이미 DB와 같은 것을 들고 있으면 그대로
      if ((remote.savedAt || 0) === savedAt) return; // 1.2.11: 기기마다 시계가 달라 '같은지'로 본다
      // ④ 딱 한 번: 로그인 없이 쓰던 폰(안드로이드 예전 판)에 기록이 있고 DB에도 있으면 합쳐서 담는다
      if (!savedAt && cloudHasRecords(local) && cloudHasRecords(rData)) {
        cloudWriteLocal(cloudMergeData(rData, local, false), remote.savedAt, true);
        await cloudSave();
        cloudReloadWith('');
        return;
      }
      // ⑤ 그 밖에는 늘 DB 것을 그대로 가져온다
      cloudWriteLocal(rData, remote.savedAt, false);
      cloudReloadWith('');
    }
    // 합치기 (④ 딱 한 번, 로그인 없이 쓰던 폰만): 기분·약은 시각으로, 설문은 종류+시각으로, 말씀은 글로, 잠은 날짜로 (같은 날은 먼저 고른 쪽).
    // preferRemote면 설정·같은 날 잠은 DB 쪽 (이 폰이 지워져 기본값만 있을 때)
    function cloudMergeData(remote, local, preferRemote) {
      const out = {};
      const arr = (d, k) => { try { const v = JSON.parse(d[k] || '[]'); return Array.isArray(v) ? v : []; } catch (_) { return []; } };
      const obj = (d, k) => { try { const v = JSON.parse(d[k] || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (_) { return {}; } };
      const unionBy = (a, b, keyOf) => { const m = new Map(); a.concat(b).forEach(x => { const kk = keyOf(x); if (kk && !m.has(kk)) m.set(kk, x); }); return [...m.values()]; };
      const timeOf = (x) => typeof x === 'string' ? x : String((x && x.time) || '');
      const first = preferRemote ? remote : local, second = preferRemote ? local : remote;
      new Set(Object.keys(remote).concat(Object.keys(local))).forEach(k => {
        if (!cloudIsSynced(k)) return;
        if (k === 'lifeguard_mood_records' || k === 'lifeguard_pill_records') {
          out[k] = JSON.stringify(unionBy(arr(first, k), arr(second, k), timeOf).sort((a, b) => timeOf(a) < timeOf(b) ? -1 : timeOf(a) > timeOf(b) ? 1 : 0));
        } else if (k === 'lifeguard_surveys') {
          out[k] = JSON.stringify(unionBy(arr(first, k), arr(second, k), x => x && x.id ? x.id + '|' + x.time : '').sort((a, b) => a.time < b.time ? -1 : 1));
        } else if (k === 'lifeguard_life_events') { // 1.2.14
          out[k] = JSON.stringify(unionBy(arr(first, k), arr(second, k), x => x && x.id ? String(x.id) : '').sort((a, b) => a.date < b.date ? -1 : 1));
        } else if (k === 'lifeguard_doctor_notes') {
          out[k] = JSON.stringify(unionBy(arr(first, k), arr(second, k), x => String(x).trim()));
        } else if (k === 'lifeguard_sleep_log' || k === 'lifeguard_sleep_auto_days' || k === 'lifeguard_drink_log' || k === 'lifeguard_doctor_notes_meta') { // 1.3.1: 술 마신 날도 날짜로 // 1.3.0: 자동으로 잰 잠도 날짜로 // 1.2.12: 말씀의 ★·적은 때도 글로 합친다
          out[k] = JSON.stringify(Object.assign({}, obj(second, k), obj(first, k)));
        } else if (k === 'lifeguard_last_visit_date') {
          // 지워졌다 다시 이은 폰은 오늘이 '지난 진료일'로 새로 적혀 있어서 DB 것을 쓴다. 둘 다 쓰던 폰이면 진료 완료가 늦은 쪽
          const a = remote[k] || '', b = local[k] || '';
          out[k] = preferRemote ? (a || b) : (a > b ? a : b);
        } else {
          out[k] = (k in first) ? first[k] : second[k];
        }
      });
      // 한쪽에서 진료 완료를 했으면, 그 전 주기의 기분·약은 다시 살리지 않는다 (보관함에 있음)
      const lv = out['lifeguard_last_visit_date'];
      if (lv && !preferRemote && remote['lifeguard_last_visit_date'] !== local['lifeguard_last_visit_date']) {
        const [y, m, d] = lv.split('-').map(Number);
        const start = new Date(y, (m || 1) - 1, d || 1).getTime();
        ['lifeguard_mood_records', 'lifeguard_pill_records'].forEach(k => {
          if (!out[k]) return;
          out[k] = JSON.stringify(JSON.parse(out[k]).filter(x => { const t = new Date(timeOf(x)).getTime(); return isNaN(t) || t >= start; }));
        });
      }
      return out;
    }
    function cloudWriteLocal(data, savedAt, dirty) {
      try {
        const old = [];
        for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (cloudIsSynced(k)) old.push(k); }
        old.forEach(k => { if (!(k in data)) cloudOrigRemove.call(localStorage, k); });
        Object.keys(data || {}).forEach(k => { if (cloudIsSynced(k)) cloudOrigSet.call(localStorage, k, data[k]); });
        cloudPut('lifeguard_cloud_saved_at', String(savedAt || Date.now()));
        cloudPut('lifeguard_cloud_local_at', String(Date.now()));
        cloudPut('lifeguard_cloud_dirty', dirty ? 'true' : null);
      } catch (_) {}
    }
    // 불러온 기록으로 화면을 새로 연다 (알림은 새로 연 뒤에)
    function cloudReloadWith(msg) {
      try { if (msg) sessionStorage.setItem('lifeguard_cloud_notice', msg); } catch (_) {}
      location.reload();
    }
    async function cloudCountArchive() {
      try {
        const { fsM, db } = cloud.fb;
        const qs = await fsM.getDocs(fsM.collection(db, 'lifeguard', cloud.user.uid, 'cycles'));
        const arch = qs.docs.filter(d => d.id !== 'current');
        cloud.archiveCount = arch.length;
        // 1.2.9 (사용자: "지난 점수는 DB에서 불러와 보면 되지"): 보관함에 넘어간 지난 주기 설문 결과
        const past = [];
        arch.forEach(d => { try { const v = JSON.parse(((d.data() || {}).data || {}).lifeguard_surveys || '[]'); if (Array.isArray(v)) past.push(...v); } catch (_) {} });
        cloud.archSurveys = past;
        // 1.2.13: 기분 스펙트럼 '3개월 · 1년 · 전부'에서 지난 기록을 이어 그릴 때 쓴다 (화면에는 '보관함'이라는 말을 쓰지 않는다)
        cloud.archData = arch.map(d => { const v = d.data() || {}; return { id: d.id, from: v.from || null, to: v.to || null, data: v.data || {} }; });
        try { carryFirstDaySleep(arch.map(d => ({ id: d.id, data: (d.data() || {}).data || {} }))); } catch (_) {}
        renderCloudCard();
        try { renderSurveyCard(); if (surveyRun && surveyRun.stage === 'result') renderSurvey(); } catch (_) {}
      } catch (_) {}
    }


    // 1.2.13 (사용자 11.27 "디비에서 수면 기록 불러와서 맞춰봐"): 이 판 전에 진료 완료를 한 주기는 첫날(진료일) 잠이 비어 있다.
    // 주기마다 한 번: ① 다시 읽는 시작을 진료일 0시로 돌려 워치·자동 잠과 진료일 하루 걸음을 다시 읽고,
    // ② 직접 적은 진료일 잠이 지금 칸에 없으면 보관함(가장 최근 것부터)에서 가져온다. 워치 잠도 보관함에만 있으면 잠 값만 가져온다.
    function carryFirstDaySleep(arch) {
      const { d1 } = getReportRange();
      const key = localDateKey(d1);
      if (cloudGet('lifeguard_cloud_sleep_carry') === key) return;
      let changed = false;
      const d1ms = d1.getTime();
      const cleared = parseInt(cloudGet('lifeguard_activity_cleared_at') || '0', 10);
      if (cleared > d1ms && cleared < d1ms + 86400000) {
        try { localStorage.setItem('lifeguard_activity_cleared_at', String(d1ms)); } catch (_) {}
        requestActivitySync(true); requestSleepEstimate(true);
      }
      const sorted = (arch || []).slice().sort((a, b) => a.id < b.id ? 1 : -1);
      const parse = (v, def) => { try { const o = JSON.parse(v || 'null'); return o == null ? def : o; } catch (_) { return def; } };
      if (!sleepLog[key]) {
        for (const a of sorted) {
          const o = parse(a.data.lifeguard_sleep_log, {});
          if (o && o[key] && typeof o[key].sleep_min === 'number') { sleepLog[key] = o[key]; saveSleepLog(); changed = true; break; }
        }
      }
      const cur = activityDaily.find(d => d.date === key);
      if (!cur || cur.sleep_min === null || cur.sleep_min === undefined) {
        for (const a of sorted) {
          const old = parse(a.data.lifeguard_activity_daily, []).find(d => d && d.date === key && typeof d.sleep_min === 'number');
          if (old) {
            const merged = Object.assign({ date: key, steps: null }, cur || {}, { sleep_min: old.sleep_min, nap_min: old.nap_min ?? null, wake_count: old.wake_count ?? null });
            activityDaily = activityDaily.filter(d => d.date !== key).concat([merged]).sort((x, y) => x.date < y.date ? -1 : 1);
            saveActivity(); changed = true; break;
          }
        }
      }
      // 가져왔으면 표시는 다음에 다시 열 때(가져온 것이 DB에 담긴 걸 본 뒤) 남긴다 — 그 사이 DB에서 새로 받아 덮여도 다시 가져오게.
      // 표시가 남은 뒤에는 당사자가 진료일 잠을 지워도 되살리지 않는다.
      if (changed) { try { renderActivityData(); } catch (_) {} }
      else cloudPut('lifeguard_cloud_sleep_carry', key);
    }

    // 진료 완료: 비우기 전에 지금 주기를 보관함으로 넘긴다
    // 1.2.9 (사용자): 보관함에 담긴 것을 확인한 뒤에만 비운다. 돌려주는 값: 'done' 담음 / 'none' 담을 것 없음 / 'fail' 못 담음
    async function cloudArchiveCycle() {
      if (!cloudOn() || !cloud.fb || !cloud.user) return cloudAvailable() ? 'fail' : 'none';
      const data = cloudSnapshot();
      const cnt = (k) => { try { const v = JSON.parse(data[k] || '[]'); return Array.isArray(v) ? v.length : 0; } catch (_) { return 0; } };
      // 1.2.12: 걸음만 있는 주기도 보관함에 담는다
      if (!cloudHasRecords(data) && !cnt('lifeguard_surveys') && !cnt('lifeguard_activity_daily')) return 'none';
      const now = new Date();
      const p = (n) => String(n).padStart(2, '0');
      const id = 'c' + now.getFullYear() + p(now.getMonth() + 1) + p(now.getDate()) + '-' + p(now.getHours()) + p(now.getMinutes()) + p(now.getSeconds());
      try {
        await cloud.fb.fsM.setDoc(cloudRef(id), {
          savedAt: now.getTime(), app: 'web', archived: true,
          from: data.lifeguard_last_visit_date || null, to: id.slice(1, 9),
          data
        });
      } catch (_) { return 'fail'; }
      cloud.archiveCount = (cloud.archiveCount || 0) + 1;
      return 'done';
    }

    // ── 화면 ──
    function cloudIsDark() {
      const pc = document.getElementById('settingsPatientCard');
      return !!(pc && pc.className.indexOf('#222628') >= 0);
    }
    // 1.2.9 (사용자): 기록은 구글 계정(DB)에 담긴다. 설정에는 로그인한 이메일만 보인다 (담기·끄기·담은 때 없음)
    const CLOUD_G = '<svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true" style="display:inline;flex-shrink:0"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.7z"/><path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.1 1.4-4.9 2.3-8.2 2.3-6.2 0-11.5-4.1-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>';
    function renderCloudCard() {
      const card = document.getElementById('cloudCard');
      if (!card) return;
      if (!cloudAvailable()) { card.style.display = 'none'; return; }
      const pc = document.getElementById('settingsPatientCard');
      if (pc) card.className = pc.className;
      card.style.display = '';
      const dark = cloudIsDark();
      const sub = dark ? 'text-white/55' : 'text-gray-500';
      const email = cloud.user ? escapeHtml(cloud.user.email || '구글 계정') : '';
      let body;
      if (email) body = '<span class="font-semibold text-[13px] truncate ' + (dark ? 'text-white/85' : 'text-gray-700') + '">' + email + '</span>';
      else if (cloudOn() && !cloud.ready) body = '<span class="text-[12px] ' + sub + '">잇는 중…</span>';
      else body = '<button type="button" onclick="cloudSignIn(event)" class="font-semibold text-[13px] ' + (dark ? 'text-[#9ec0c4]' : 'text-[#597075]') + '">구글로 로그인</button>';
      const out = email ? '<button type="button" onclick="openCloudSignOut(event)" class="shrink-0 text-[11.5px] font-semibold px-2.5 py-1.5 rounded-lg ' + (dark ? 'bg-white/10 text-white/70' : 'bg-[#597075]/10 text-[#597075]') + '">로그아웃</button>' : '';
      card.innerHTML = '<div class="flex items-center justify-between gap-2"><div class="flex items-center gap-2 min-w-0">' + CLOUD_G + body + '</div>' + out + '</div>';
    }
    // 로그아웃 (1.2.9): 기록은 DB에 그대로 두고, 이 폰에 있던 사본만 비운다 → 다시 '구글로 로그인' 창
    function openCloudSignOut(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      cloudSheet(
        '<div class="text-[15px] font-bold text-[#597075]">로그아웃할까요?</div>' +
        cloudBtn('로그아웃', 'cloudSignOut(event)', true) +
        cloudBtn('취소', 'closeCloudSheet(event)', false)
      , 'signout');
    }
    async function cloudSignOut(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      // 아직 DB에 못 담은 것이 있으면 먼저 담는다. 못 담으면 로그아웃하지 않는다 (기록이 사라지지 않게)
      if (cloudGet('lifeguard_cloud_dirty') === 'true') {
        await cloudSave();
        if (cloudGet('lifeguard_cloud_dirty') === 'true') { closeCloudSheet(); showToast('인터넷이 이어졌을 때 다시 해 주세요.'); return; }
      }
      clearTimeout(cloud.timer);
      try {
        const ks = [];
        for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (cloudIsSynced(k) || /^lifeguard_cloud_/.test(k)) ks.push(k); }
        ks.forEach(k => cloudOrigRemove.call(localStorage, k));
      } catch (_) {}
      try { if (cloud.fb) await cloud.fb.authM.signOut(cloud.fb.auth); } catch (_) {}
      try { if (window.AndroidBridge && window.AndroidBridge.googleSignOut) window.AndroidBridge.googleSignOut(); } catch (_) {}
      cloudReloadWith('로그아웃했어요');
    }

    // 작은 창 하나로 동의·불러오기·끄기를 모두 그린다
    function cloudSheet(html, kind) {
      closeCloudSheet();
      const dark = cloudIsDark();
      const wrap = document.createElement('div');
      wrap.id = 'cloudSheet';
      wrap.dataset.kind = kind || '';
      wrap.onclick = (ev) => { if (ev.target === wrap && kind !== 'gate') closeCloudSheet(); };
      wrap.style.cssText = 'position:fixed;inset:0;z-index:80;background:rgba(20,28,30,0.45);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:20px';
      wrap.innerHTML = '<div onclick="event.stopPropagation()" class="rounded-3xl p-5 w-full space-y-3 shadow-2xl ' + (dark ? 'bg-[#222628] text-white/85 border border-[#333a3d]' : 'bg-white text-gray-700') + '" style="max-width:340px;max-height:86vh;overflow-y:auto;word-break:keep-all">' + html + '</div>';
      document.body.appendChild(wrap);
      try { syncBackState(); } catch (_) {} // 1.2.12: 설정 설명·로그아웃 등 작은 창도 뒤로가기로 닫히게
    }
    function closeCloudSheet(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      const s = document.getElementById('cloudSheet');
      if (s) { s.remove(); try { syncBackState(); } catch (_) {} }
    }
    function cloudBtn(label, onclick, primary) {
      const dark = cloudIsDark();
      const cls = primary ? 'bg-[#597075] text-white font-bold' : (dark ? 'text-white/60' : 'text-gray-500');
      return '<button type="button" onclick="' + onclick + '" class="w-full py-2.5 rounded-xl text-[13px] ' + cls + ' active:scale-95 transition cursor-pointer">' + label + '</button>';
    }

    // 1.2.9 (사용자): 구글로 로그인해야 쓸 수 있다. 로그인 안 되어 있으면 '구글로 로그인' 단추 하나만 있는 창 (닫을 수 없음)
    function cloudGateNeeded() { return cloudAvailable() && !cloud.user && (!cloudOn() || cloud.ready); }
    function cloudShowGate() {
      if (!cloudGateNeeded()) return;
      const cur = document.getElementById('cloudSheet');
      if (cur && cur.dataset.kind === 'gate') return;
      cloudLoadSdk().catch(() => {});
      cloudSheet(
        '<button type="button" onclick="cloudSignIn(event)" class="w-full flex items-center justify-center gap-2 py-3 rounded-2xl text-[15px] font-bold border active:scale-95 transition cursor-pointer ' +
          (cloudIsDark() ? 'border-white/20 text-white/90' : 'border-gray-300 bg-white text-gray-700') + '">' + CLOUD_G + ' 구글로 로그인</button>'
      , 'gate');
    }
    // 1.2.9 (사용자 결정): 기록의 주인은 DB. 인터넷이 없으면 보기만 되고 새로 적지 못한다 (폰에만 있는 기록이 생기지 않게).
    // 1.2.9: 안드로이드 앱은 켜 둔 채 비행기 모드로 바꾸면 navigator.onLine이 늦게(또는 안) 바뀌어서, 앱에 직접 묻는다
    function cloudNativeOnline() {
      try { if (window.AndroidBridge && typeof window.AndroidBridge.isOnline === 'function') return window.AndroidBridge.isOnline() !== false; } catch (e) {}
      return true;
    }
    function cloudNativeNetwork(on) {
      if (on) { clearTimeout(cloud.retryTimer); setTimeout(cloudRetry, 300); }
      else cloudOfflineCheck();
    }
    function cloudOffline() { return navigator.onLine === false || !cloudNativeOnline() || cloud.status === 'offline'; }
    function cloudWriteBlocked() {
      // 1.2.11: DB와 맞추는 중(1~2초)에 적으면, 맞추기 전의 옛 기록 위에 적혀 다른 곳에서 적은 것을 덮을 수 있다 → 잠깐 기다리게
      if (cloudAvailable() && cloud.syncing) { showToast('잠시만요, 기록을 맞추고 있어요'); return true; }
      if (!cloudAvailable() || !cloudOffline()) return false;
      showToast('인터넷이 이어지면 기록할 수 있어요');
      return true;
    }
    // 담다가 끊기면(드묾): 그 기록은 이 폰에 '못 담음'으로 들고 있다가 이어지면 담는다
    function cloudOfflineCheck() {
      if (!cloudAvailable()) return;
      if (cloudOffline() || cloud.status === 'failed') { clearTimeout(cloud.retryTimer); cloud.retryTimer = setTimeout(cloudRetry, 8000); }
    }
    function cloudRetry() {
      if (navigator.onLine === false || !cloudNativeOnline()) { cloud.retryTimer = setTimeout(cloudRetry, 8000); return; }
      if (cloudOn() && !cloud.fb) { cloud.status = 'idle'; cloudLoadSdk().then(() => cloudOfflineCheck()).catch(() => { cloud.status = 'offline'; cloudOfflineCheck(); }); return; }
      if (cloud.user && !cloud.checked) { cloud.status = 'idle'; cloudAfterLogin().then(() => cloudOfflineCheck()); return; }
      if (cloud.user && cloud.checked && (cloud.status === 'failed' || cloudGet('lifeguard_cloud_dirty') === 'true')) { cloud.status = 'idle'; cloudSave().then(() => cloudOfflineCheck()); return; }
      if (cloud.status === 'failed' || cloud.status === 'offline') cloud.status = 'idle';
      cloudOfflineCheck();
    }
    function cloudCloseGate() {
      const sh = document.getElementById('cloudSheet');
      if (sh && sh.dataset.kind === 'gate') sh.remove();
    }

    function cloudSignIn(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      if (!cloud.fb) {
        showToast('잠시만요, 준비하고 있어요…');
        cloudLoadSdk().then(() => showToast('준비됐어요. 한 번 더 눌러 주세요.')).catch(() => showToast('인터넷이 이어졌을 때 다시 눌러 주세요.'));
        return;
      }
      const { authM, auth } = cloud.fb;
      if (window.AndroidBridge) {
        try { window.AndroidBridge.googleSignIn(false); } catch (_) { showToast('로그인하지 못했어요. 잠시 뒤 다시 눌러 주세요.'); }
        return; // 결과는 window.onGoogleSignIn으로 온다
      }
      const provider = new authM.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      authM.signInWithPopup(auth, provider).then(() => {
        // 동의 창만 닫는다 (그 사이 '담아 둔 기록이 있어요' 창이 떴을 수 있음)
        cloudCloseGate();
      }).catch((err) => {
        const code = err && err.code || '';
        if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
          authM.signInWithRedirect(auth, provider).catch((e2) => showToast('로그인하지 못했어요. (' + ((e2 && e2.code) || 'redirect') + ')'));
          return;
        }
        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
        // 원인을 찾을 수 있게 짧은 코드를 함께 보여 준다
        showToast('로그인하지 못했어요. (' + (code || (err && err.message) || '알 수 없음') + ')');
      });
    }

    // 안드로이드 앱이 구글 로그인 결과를 돌려준다: { ok, token, silent, reason }
    window.onGoogleSignIn = function(payload) {
      let r = payload;
      try { if (typeof r === 'string') r = JSON.parse(r); } catch (_) { r = { ok: false, reason: 'parse' }; }
      if (!cloud.fb) return;
      const { authM, auth } = cloud.fb;
      if (r && r.ok && r.token) {
        authM.signInWithCredential(auth, authM.GoogleAuthProvider.credential(r.token)).then(() => {
          cloudCloseGate();
        }).catch(() => {
          cloud.ready = true; renderCloudCard(); cloudShowGate();
          if (!r.silent) showToast('로그인하지 못했어요. 잠시 뒤 다시 눌러 주세요.');
        });
        return;
      }
      // 조용히 잇기가 안 되면 '구글로 로그인' 창 (1.2.9: 로그인해야 쓸 수 있음)
      cloud.ready = true;
      renderCloudCard();
      cloudShowGate();
      if (r && !r.silent && r.reason !== 'cancelled') showToast('로그인하지 못했어요. 잠시 뒤 다시 눌러 주세요.');
    };



    // 시작: 켜 둔 사람만 SDK를 불러 로그인 상태를 되살린다. 화면을 떠날 때는 기다리지 않고 바로 담는다
    document.addEventListener('DOMContentLoaded', () => {
      renderCloudCard();
      if (cloudAvailable() && cloudOn()) cloudLoadSdk().catch(() => {});
      try { const n = sessionStorage.getItem('lifeguard_cloud_notice'); if (n) { sessionStorage.removeItem('lifeguard_cloud_notice'); setTimeout(() => showToast(n), 600); } } catch (_) {}
      // 1.2.9: 아이폰 등에서 저장 공간이 모자랄 때 이 앱 기록을 지우지 말아 달라고 부탁 (웹판만, 안 되면 그만)
      try { if (!window.AndroidBridge && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (_) {}
      setTimeout(cloudShowGate, 400);
      const pc = document.getElementById('settingsPatientCard');
      if (pc && window.MutationObserver) new MutationObserver(renderCloudCard).observe(pc, { attributes: true, attributeFilter: ['class'] });
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden' && cloudGet('lifeguard_cloud_dirty') === 'true') cloudSave();
      // 다시 열면 다른 곳(웹판·앱·다른 기기)에서 적은 것이 있는지 DB를 다시 본다.
      // 1.2.11: 예전에는 1분이 안 지났으면 건너뛰어, 웹판↔앱을 금방 오가며 적으면 옛 기록으로 DB를 덮었다 → 늘 본다
      if (document.visibilityState === 'visible' && cloudOn() && cloud.user && cloud.checked && !cloud.syncing) {
        cloud.checked = false; cloudAfterLogin();
      }
    });
    window.addEventListener('offline', cloudOfflineCheck);
    window.addEventListener('online', () => {
      clearTimeout(cloud.retryTimer);
      setTimeout(cloudRetry, 300); // 다시 이어지면: 로그인 잇기 · DB 맞추기 · 못 담은 것 담기
    });

    // 웹판(https)에서만: 안드로이드 크롬 '앱 설치'용 도우미. 앱(APK) 안에서는 건너뛴다
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
