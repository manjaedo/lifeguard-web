// 라이프가드 04-visit.js — 1.3.0 (사용자 12.5 "이젠 코드 파일 나누어도 될 것 같음")에 index.html의 큰 스크립트에서 그대로 떼어 냄.
// 모든 js 파일은 한 이름 공간(전역)을 함께 쓴다. index.html에 적힌 순서대로 불러야 한다. 지도: docs/CODE_MAP.md

    // 사용자가 쓴 글을 화면에 넣을 때: <, >, & 같은 글자가 태그로 읽히지 않고 그대로 보이게
    function escapeHtml(text) {
      return String(text == null ? '' : text)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    // 1.2.12 (사용자: "글자 제일 크게 하니 글 들어갈 공간이 너무 좁네"): 글 칸이 좁아질 때만 기분·날짜·시를 글 아래 줄로 내린다.
    // 폰 자체 글자 크기도 함께 잡히도록 글자 크기 단계가 아니라 실제로 남는 폭을 잰다. 모든 메모를 같은 방식으로 맞춘다.
    const NOTE_TEXT_MIN_EM = 12; // 글 칸에 한 줄 12글자쯤은 남아야 오른쪽에 둔다
    let noteWhenObserver = null;
    function layoutNoteWhen() {
      const c = document.getElementById('memoItemsContainer');
      if (!c) return;
      if (!noteWhenObserver && typeof ResizeObserver === 'function') {
        let lastW = 0;
        noteWhenObserver = new ResizeObserver(() => { const w = c.clientWidth; if (w && w !== lastW) { lastW = w; layoutNoteWhen(); } });
        noteWhenObserver.observe(c);
      }
      const w = c.querySelector('.memo-when');
      if (!w) { c.classList.remove('memo-when-below'); return; }
      const area = w.parentElement, text = area.firstElementChild;
      if (!area.clientWidth) return; // 창이 닫혀 있으면 열릴 때 다시 잰다
      const fs = parseFloat(getComputedStyle(text).fontSize) || 14;
      const left = area.clientWidth - w.offsetWidth - 8;
      c.classList.toggle('memo-when-below', left < fs * NOTE_TEXT_MIN_EM);
    }

    function renderDoctorNotes() {
      const container = document.getElementById('memoItemsContainer');
      if (!container) return;
      if (doctorNotes.length === 0) {
        container.innerHTML = '<div class="text-gray-400 italic text-[11px] py-2 text-center">남겨진 메모가 없습니다. 맨 아래 칸에 적어두세요.</div>';
        return;
      }

      const isDark = getEffectiveTheme(currentTheme) === 'dark';

      const cardBg = isDark ? '#242a2c' : '#f4f7f8';
      const cardBorder = isDark ? '#384246' : '#e2e7ea';
      const cardText = isDark ? '#eff3f2' : '#2d3748';
      const cardNum = isDark ? '#9ec0c4' : '#597075';
      const handleColor = isDark ? '#9ec0c4' : '#597075';
      const subColor = isDark ? 'rgba(255,255,255,.42)' : '#9aa7ab';
      const starBg = isDark ? '#27302f' : '#edf2f2', starBorder = isDark ? 'rgba(158,192,196,.45)' : 'rgba(89,112,117,.35)';
      sortNotesByStar();
      const firstPlain = doctorNotes.findIndex(n => !noteMeta(n).star);
      const anyStar = doctorNotes.some(n => noteMeta(n).star);

      container.innerHTML = doctorNotes.map((note, idx) => {
        const star = !!noteMeta(note).star, when = noteWhen(note), nm = noteMood(note);
        // 1.2.12 (사용자: "정렬이 엉망, 기분은 날짜 앞, 날짜도 위아래 정렬"): 기분 칸·날짜 칸을 늘 같은 너비로 둔다 (기분이 없어도 칸은 비워 둠)
        const moodMark = `<span aria-label="${nm === null ? '' : '그때 기분'}" style="display: inline-block; width: calc(14px * var(--fs)); text-align: center; color: ${nm === null ? 'transparent' : (noteMoodColorOn() ? moodInk(moodColor(nm)) : cardNum)}; font-size: calc(11px * var(--fs));">${nm === null ? '' : NOTE_MOOD_GLYPH[String(nm)]}</span>`;
        return `
        <div id="memo-wrapper-${idx}" class="memo-wrapper relative rounded-xl mb-1.5 select-none transition-all duration-200" data-idx="${idx}" style="overflow: hidden;${anyStar && idx === firstPlain && idx > 0 ? ' margin-top: 12px;' : ''}">
          <!-- 뒤쪽 '삭제' 버튼 영역 (평소엔 opacity 0으로 완전히 숨겨져 절대 삐져나오지 않음, 좌로 밀 때만 부드럽게 페이드인 노출) -->
          <div id="memo-del-btn-${idx}"
               style="position: absolute; top: 0; bottom: 0; right: 0; width: 56px; background-color: #d9534f; color: white; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: calc(11px * var(--fs)); border-radius: 10px; cursor: pointer; user-select: none; opacity: 0; pointer-events: none; transition: opacity 0.15s ease;"
               onclick="confirmDeleteMemoItem(${idx})">
            삭제
          </div>
          <!-- 전면 카드: 좌로 밀면 '삭제' 영역 노출 (엑스 표시 없음) -->
          <div id="memo-front-${idx}"
               class="memo-front-card relative z-10 rounded-xl p-2.5 text-[11px] flex items-start justify-between"
               style="background-color: ${star ? starBg : cardBg}; border: 1px solid ${star ? starBorder : cardBorder}; color: ${cardText}; transition: transform 0.2s cubic-bezier(0.2, 0.8, 0.2, 1); transform: translateX(0px);"
               data-idx="${idx}">
            <!-- 1.2.12 ★: 누르면 진료 때 꼭 말할 것으로 맨 위에 -->
            <button type="button" class="memo-star shrink-0" onclick="toggleMemoStar(${idx}, event)" aria-label="${star ? '꼭 말할 것 끄기' : '꼭 말할 것으로 표시'}" aria-pressed="${star}"
                    style="color: ${star ? cardNum : subColor}; font-size: calc(15px * var(--fs)); line-height: 1.1; width: 24px; margin: -2px 4px -2px -2px; padding: 0; text-align: center;">${star ? '★' : '☆'}</button>
            <!-- 텍스트 영역 (좌우 스와이프 전용). 길면 여러 줄로 다 보이고, 적은 때는 첫 줄 오른쪽에 -->
            <div class="memo-swipe-area flex items-start gap-2 flex-1 pr-1 cursor-pointer" data-idx="${idx}">
              <span class="flex-1 leading-snug ${star ? 'font-bold' : ''}" style="color: ${cardText}; word-break: break-all; overflow-wrap: anywhere;">${escapeHtml(note)}</span>
              ${when ? `<span class="memo-when shrink-0 leading-snug" style="color: ${subColor}; font-size: calc(8.5px * var(--fs)); white-space: nowrap; padding-top: 2px; opacity: .85;">${moodMark}<span>${noteMonoHtml(noteWhenParts(note)[0])}</span><span style="margin-left: 0.4em;">${noteMonoHtml(noteWhenParts(note)[1])}</span></span>` : ''}
            </div>
            <!-- 순서 이동 드래그 핸들 (위아래 드래그 전용) -->
            <div class="memo-drag-handle p-1.5 -my-1 cursor-grab active:cursor-grabbing shrink-0" data-idx="${idx}" title="터치 후 끌어서 순서 이동">
              <svg class="w-4 h-4 opacity-60 hover:opacity-100" viewBox="0 0 24 24" fill="${handleColor}">
                <circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="6" r="1.5"/>
                <circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/>
                <circle cx="9" cy="18" r="1.5"/><circle cx="15" cy="18" r="1.5"/>
              </svg>
            </div>
          </div>
        </div>
      `; }).join('');
      layoutNoteWhen();

      // 1. 좌로 밀기 (Swipe-to-delete) 핸들러 등록
      container.querySelectorAll('.memo-swipe-area').forEach(swipeArea => {
        const idx = swipeArea.dataset.idx;
        const front = document.getElementById(`memo-front-${idx}`);
        const delBtn = document.getElementById(`memo-del-btn-${idx}`);
        let startX = 0, startY = 0;
        let currentX = 0;
        let isDragging = false;
        let isOpen = false;
        let lock = null; // 1.2.9 (사용자: 스크롤하다 삭제가 보임): 'h' 옆으로 민 것만 / 'v' 위아래면 스크롤로 두고 무시
        let buzzed = false;

        const onStart = (clientX, clientY) => {
          startX = clientX; startY = clientY || 0;
          isDragging = true; lock = null; buzzed = false;
          currentX = isOpen ? -56 : 0;
        };

        const onMove = (clientX, clientY) => {
          if (!isDragging) return;
          if (!lock) {
            const dx = Math.abs(clientX - startX), dy = Math.abs((clientY || 0) - startY);
            if (dy > 8 && dy >= dx) { lock = 'v'; return; }
            if (dx > 14 && dx > dy * 1.8) { lock = 'h'; front.style.transition = 'none'; }
            else return;
          }
          if (lock !== 'h') return;
          const diff = clientX - startX;
          const offset = isOpen ? Math.min(0, Math.max(-56, -56 + diff)) : Math.min(0, Math.max(-56, diff));
          front.style.transform = `translateX(${offset}px)`;
          currentX = offset;
          if (!isOpen && !buzzed && offset < -24) { buzzed = true; triggerHaptic(); } // 삭제가 보일 때 살짝
          if (delBtn) {
            delBtn.style.opacity = Math.abs(offset) > 4 ? Math.min(1, Math.abs(offset) / 50) : 0;
            delBtn.style.pointerEvents = offset < -24 ? 'auto' : 'none';
          }
        };

        const onEnd = () => {
          if (!isDragging) return;
          isDragging = false;
          if (lock !== 'h') return;
          front.style.transition = 'transform 0.22s cubic-bezier(0.2, 0.8, 0.2, 1)';
          if (currentX < -24) {
            front.style.transform = 'translateX(-56px)';
            if (delBtn) {
              delBtn.style.opacity = '1';
              delBtn.style.pointerEvents = 'auto';
            }
            isOpen = true;
          } else {
            front.style.transform = 'translateX(0px)';
            if (delBtn) {
              delBtn.style.opacity = '0';
              delBtn.style.pointerEvents = 'none';
            }
            isOpen = false;
          }
        };

        swipeArea.addEventListener('touchstart', (e) => onStart(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
        swipeArea.addEventListener('touchmove', (e) => onMove(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
        swipeArea.addEventListener('touchend', onEnd);

        swipeArea.addEventListener('mousedown', (e) => {
          onStart(e.clientX, e.clientY);
          const mouseMove = (ev) => onMove(ev.clientX, ev.clientY);
          const mouseUp = () => {
            onEnd();
            window.removeEventListener('mousemove', mouseMove);
            window.removeEventListener('mouseup', mouseUp);
          };
          window.addEventListener('mousemove', mouseMove);
          window.addEventListener('mouseup', mouseUp);
        });
      });

      // 2. 드래그 앤 드롭 (순서 이동) - 부드러운 물리 애니메이션 및 슬라이딩 (손맛 UX)
      let isReordering = false;
      let activeDragIdx = null;

      container.querySelectorAll('.memo-drag-handle').forEach(handle => {
        const fromIdx = parseInt(handle.dataset.idx, 10);
        const wrapper = document.getElementById(`memo-wrapper-${fromIdx}`);
        if (!wrapper) return;

        let startY = 0;
        let currentSlot = fromIdx;
        let itemRects = [];
        let H = 48;
        let wrappers = [];

        const onDragStart = (clientY) => {
          if (isReordering) return;
          if (cloudWriteBlocked()) return; // 1.2.9: 순서 바꾸기도 막는다
          isReordering = true;
          activeDragIdx = fromIdx;
          currentSlot = fromIdx;
          startY = clientY;
          triggerHaptic(); // 1.2.9: 잡았을 때 살짝

          wrappers = Array.from(container.querySelectorAll('.memo-wrapper'));
          itemRects = wrappers.map(w => w.getBoundingClientRect());
          H = wrapper.offsetHeight + 6; // 6px = margin-bottom (mb-1.5)

          wrapper.style.transition = 'box-shadow 0.2s ease, transform 0.05s ease';
          wrapper.style.zIndex = '60';
          wrapper.style.boxShadow = '0 10px 24px rgba(0,0,0,0.22)';
          wrapper.style.transform = 'translateY(0px) scale(1.03)';
          wrapper.style.pointerEvents = 'none';

          wrappers.forEach((w, i) => {
            if (i !== fromIdx) {
              w.style.transition = 'transform 0.28s cubic-bezier(0.2, 0.8, 0.2, 1)';
              w.style.transform = 'translateY(0px)';
            }
          });
        };

        const onDragMove = (clientY) => {
          if (!isReordering || activeDragIdx !== fromIdx) return;
          const dy = clientY - startY;
          wrapper.style.transform = `translateY(${dy}px) scale(1.03)`;

          const draggedCenter = itemRects[fromIdx].top + itemRects[fromIdx].height / 2 + dy;
          let newSlot = fromIdx;

          for (let i = 0; i < wrappers.length; i++) {
            if (i === fromIdx) continue;
            const mid = itemRects[i].top + itemRects[i].height / 2;
            if (fromIdx < i && draggedCenter > mid) {
              newSlot = i;
            } else if (fromIdx > i && draggedCenter < mid) {
              if (newSlot === fromIdx || i < newSlot) {
                newSlot = i;
              }
            }
          }

          if (newSlot !== currentSlot) triggerHaptic(); // 자리가 바뀔 때마다 살짝
          currentSlot = newSlot;

          // 아래/위 항목들이 딸려 올라오거나 밀려내려가는 부드러운 위치 변경
          wrappers.forEach((w, i) => {
            if (i === fromIdx) return;
            if (fromIdx < currentSlot) {
              if (i > fromIdx && i <= currentSlot) {
                w.style.transform = `translateY(-${H}px)`;
              } else {
                w.style.transform = 'translateY(0px)';
              }
            } else if (fromIdx > currentSlot) {
              if (i >= currentSlot && i < fromIdx) {
                w.style.transform = `translateY(${H}px)`;
              } else {
                w.style.transform = 'translateY(0px)';
              }
            } else {
              w.style.transform = 'translateY(0px)';
            }
          });
        };

        const onDragEnd = () => {
          if (!isReordering || activeDragIdx !== fromIdx) return;
          isReordering = false;
          activeDragIdx = null;

          // 착지 위치 계산
          let targetY = 0;
          if (currentSlot !== fromIdx && itemRects[currentSlot]) {
            targetY = itemRects[currentSlot].top - itemRects[fromIdx].top;
          }

          // 손을 떼었을 때 제자리로 스무스하게 쏙 빨려들어가는 감속 애니메이션
          wrapper.style.transition = 'transform 0.24s cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 0.24s ease';
          wrapper.style.transform = `translateY(${targetY}px) scale(1.0)`;
          wrapper.style.boxShadow = 'none';

          setTimeout(() => {
            wrapper.style.pointerEvents = '';
            wrapper.style.zIndex = '';
            wrapper.style.transform = '';
            wrappers.forEach(w => {
              w.style.transition = '';
              w.style.transform = '';
            });

            if (currentSlot !== fromIdx) {
              const [moved] = doctorNotes.splice(fromIdx, 1);
              doctorNotes.splice(currentSlot, 0, moved);
              sortNotesByStar(); // 1.2.12: ★는 늘 위에 (★ 말씀끼리·나머지끼리만 순서가 바뀜)
              saveDoctorNotes();
            }
            renderDoctorNotes();
          }, 240);
        };

        // 1.2.9 (사용자: 스크롤하다 순서가 너무 쉽게 바뀜): 손잡이를 0.35초 꾹 누르고 있어야 잡힌다.
        // 그 전에 손가락이 움직이면 그냥 스크롤
        handle.addEventListener('touchstart', (e) => {
          const t0 = e.touches[0];
          const sx = t0.clientX, sy = t0.clientY;
          let held = false;
          const timer = setTimeout(() => { held = true; onDragStart(sy); }, 350);
          const touchMove = (ev) => {
            const t = ev.touches[0];
            if (!held) {
              if (Math.abs(t.clientX - sx) > 8 || Math.abs(t.clientY - sy) > 8) cleanup();
              return;
            }
            ev.preventDefault();
            onDragMove(t.clientY);
          };
          const touchEnd = () => {
            const wasHeld = held;
            cleanup();
            if (wasHeld) onDragEnd();
          };
          const cleanup = () => {
            clearTimeout(timer);
            window.removeEventListener('touchmove', touchMove);
            window.removeEventListener('touchend', touchEnd);
            window.removeEventListener('touchcancel', touchEnd);
          };
          window.addEventListener('touchmove', touchMove, { passive: false });
          window.addEventListener('touchend', touchEnd);
          window.addEventListener('touchcancel', touchEnd);
        }, { passive: true });
        handle.addEventListener('contextmenu', (e) => e.preventDefault());

        handle.addEventListener('mousedown', (e) => {
          e.preventDefault();
          onDragStart(e.clientY);
          const mouseMove = (ev) => onDragMove(ev.clientY);
          const mouseUp = () => {
            onDragEnd();
            window.removeEventListener('mousemove', mouseMove);
            window.removeEventListener('mouseup', mouseUp);
          };
          window.addEventListener('mousemove', mouseMove);
          window.addEventListener('mouseup', mouseUp);
        });
      });
    }

    // 스무스 슬라이드 아웃 & 리스트 매꿈 애니메이션 삭제 (손맛 나는 2단계 애니메이션)
    function confirmDeleteMemoItem(idx) {
      if (cloudWriteBlocked()) return; // 1.2.9: 인터넷이 없으면 지우기도 막는다 (보기만)
      const wrapper = document.getElementById(`memo-wrapper-${idx}`);
      const front = document.getElementById(`memo-front-${idx}`);
      const delBtn = document.getElementById(`memo-del-btn-${idx}`);
      if (!wrapper || !front) return;
      triggerHaptic(); // 1.2.9: 지울 때 살짝

      if (delBtn) delBtn.style.opacity = '0';

      // 1. 현재 높이 고정 (CSS 트랜지션을 위한 명시적 픽셀 높이 부여)
      const currentH = wrapper.offsetHeight;
      wrapper.style.height = currentH + 'px';
      wrapper.style.maxHeight = currentH + 'px'; void wrapper.offsetHeight; // 줄어드는 움직임의 시작점
      wrapper.style.overflow = 'hidden';

      // 2. 카드가 왼쪽으로 경쾌하게 미끄러지며 페이드아웃 (손맛 슬라이드)
      front.style.transition = 'transform 0.26s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.2s ease-out';
      front.style.transform = 'translateX(-130%)';
      front.style.opacity = '0';

      // 3. 살짝 겹치는 타이밍에 아래 항목들이 위로 매끄럽게 올라옴 (Height Collapse)
      setTimeout(() => {
        wrapper.style.transition = 'height 0.24s cubic-bezier(0.2, 0.8, 0.2, 1), margin 0.24s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.18s ease';
        wrapper.style.height = '0px';
        wrapper.style.marginBottom = '0px';
        wrapper.style.paddingTop = '0px';
        wrapper.style.paddingBottom = '0px';
        wrapper.style.opacity = '0';

        setTimeout(() => {
          // 1.2.9: 사용자가 직접 지운 것은 폰이 비어도 그대로 지운다 (1.2.12: 다른 기기 기록은 덮지 않고, 지운 것만 뺀다)
          if (doctorNotes[idx] !== undefined) cloudMarkRemoved('lifeguard_doctor_notes', String(doctorNotes[idx]));
          const gone = doctorNotes.splice(idx, 1)[0];
          if (gone !== undefined) noteRemoved(gone);
          saveDoctorNotes();
          renderDoctorNotes();
        }, 250);
      }, 100);
    }

    // 함께 보는 기록 맨 아래 입력창: 적고 '추가'(또는 키보드 완료)를 누르면 목록 맨 아래에 붙는다.
    // 창은 닫지 않고 칸을 비워 두어, 이어서 여러 줄을 정리할 수 있게 한다.
    function addReportMemo(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      if (cloudWriteBlocked()) return; // 1.2.9: 인터넷이 없으면 보기만
      const input = document.getElementById('reportMemoInput');
      const val = (input?.value || '').trim();
      if (!val) { if (input) input.focus(); return; }
      triggerHaptic();
      cloudUnmarkRemoved('lifeguard_doctor_notes', val);
      noteAdded(val);
      doctorNotes.push(val);
      saveDoctorNotes();
      input.value = '';
      renderDoctorNotes();
      // 1.2.14 (사용자 12.3 "한줄 추가가 버튼 2개를 가림.. 가리지 않게 깔끔하게 보이도록 스크롤을 좀 내려봐"):
      // 예전엔 새 말씀만 보일 만큼 내려서 진료 완료·보내기가 아래 입력 칸에 가려짐 → 맨 아래까지 내려 두 단추가 입력 칸 위에 보이게
      reportScrollToEnd();
    }
    function reportScrollToEnd() {
      const m = document.getElementById('reportModal');
      if (!m) return;
      requestAnimationFrame(() => { try { m.scrollTo({ top: m.scrollHeight, behavior: 'smooth' }); } catch (_) { m.scrollTop = m.scrollHeight; } });
    }

    function handleMemoBackdropClick(e) {
      if (e) {
        e.stopPropagation();
        e.preventDefault();
      }
      saveAndCloseMemo(e);
    }

    function saveAndCloseMemo(e) {
      if (e && e.stopPropagation) {
        e.stopPropagation();
      }
      const input = document.getElementById('memoInput');
      const val = (input?.value || '').trim();
      if (val && cloudWriteBlocked()) return; // 1.2.9: 적은 글은 칸에 그대로 두고 막는다
      if (val) {
        cloudUnmarkRemoved('lifeguard_doctor_notes', val);
        noteAdded(val);
        doctorNotes.push(val);
        saveDoctorNotes();
        if (input) input.value = '';
        renderDoctorNotes();
        showToast('선생님께 드릴 말씀이 저장되었습니다 💬');
      }
      const backdrop = document.getElementById('memoBackdrop');
      const modal = document.getElementById('memoModal');
      if (backdrop) {
        backdrop.classList.remove('opacity-100', 'pointer-events-auto');
        backdrop.classList.add('opacity-0', 'pointer-events-none');
        setTimeout(() => {
          if (backdrop.classList.contains('opacity-0')) {
            backdrop.classList.add('hidden');
            backdrop.style.display = 'none';
          }
        }, 250);
      }
      if (modal) {
        modal.classList.remove('opacity-100', 'pointer-events-auto', 'translate-y-0');
        modal.classList.add('opacity-0', 'pointer-events-none', 'translate-y-full');
        setTimeout(() => {
          if (modal.classList.contains('opacity-0')) {
            modal.classList.add('hidden');
            modal.style.display = 'none';
          }
        }, 250);
      }
      if (input) input.blur();
    }

    // 진료 완료: 블러 팝업 모달 열기 (함께보는기록 화면이 열려있을 때만 안전하게 실행)
    function confirmResetCycle(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      if (cloudWriteBlocked()) return; // 1.2.9: 인터넷이 없으면 보기만
      const reportModal = document.getElementById('reportModal');
      if (!reportModal || reportModal.classList.contains('opacity-0') || reportModal.classList.contains('hidden') || reportModal.style.display === 'none') {
        return;
      }
      openFinishVisitModal();
    }

    function openFinishVisitModal() {
      hideControls();
      const modal = document.getElementById('finishVisitModal');
      const card = document.getElementById('finishVisitCard');
      const cancelBtn = document.getElementById('finishVisitCancelBtn');
      const confirmBtn = document.getElementById('finishVisitConfirmBtn');
      const actions = document.getElementById('finishVisitActions');
      if (!modal || !card) return;
      if (actions) actions.style.display = 'flex';
      // 1.2.9 (사용자 철학, PHILOSOPHY 3-③): 지난 기록은 DB 보관함에 쌓이지만 화면에서는 말하지 않는다. 당사자는 비우고 다시 시작할 뿐
      const fvDesc = document.getElementById('finishVisitDesc');
      if (fvDesc) fvDesc.innerHTML = '오늘부터 새로 시작합니다.';
      modal.classList.remove('hidden');
      modal.style.display = 'flex';
      void modal.offsetWidth; // force reflow for smooth opacity transition
      modal.classList.remove('opacity-0', 'pointer-events-none');
      modal.classList.add('opacity-100', 'pointer-events-auto');
      modal.style.pointerEvents = 'auto';
      card.style.pointerEvents = 'auto';
      if (cancelBtn) cancelBtn.style.pointerEvents = 'auto';
      if (confirmBtn) confirmBtn.style.pointerEvents = 'auto';
      card.classList.remove('scale-95');
      card.classList.add('scale-100');
    }

    function closeFinishVisitModal(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      modalClosingUntil = Date.now() + 500;
      const modal = document.getElementById('finishVisitModal');
      const card = document.getElementById('finishVisitCard');
      const cancelBtn = document.getElementById('finishVisitCancelBtn');
      const confirmBtn = document.getElementById('finishVisitConfirmBtn');
      if (!modal || !card) return;
      modal.classList.remove('opacity-100', 'pointer-events-auto');
      modal.classList.add('opacity-0', 'pointer-events-none');
      modal.style.pointerEvents = 'none';
      card.style.pointerEvents = 'none';
      if (cancelBtn) cancelBtn.style.pointerEvents = 'none';
      if (confirmBtn) confirmBtn.style.pointerEvents = 'none';
      card.classList.remove('scale-100');
      card.classList.add('scale-95');
      setTimeout(() => {
        if (modal.classList.contains('opacity-0')) {
          modal.classList.add('hidden');
          modal.style.display = 'none';
        }
      }, 220);
      hideControls();
    }

    // 모든 기록 초기화 (백지 상태 복귀). 복약 기록 설정은 사용자가 정한 그대로 둔다.
    // keepToday (진료 완료): 진료일은 새 주기의 첫날이므로, 진료일 아침에 깬 잠(지난밤)과 진료일 걸음은 비우지 않는다 (1.2.13)
    function performDataReset(keepToday) {
      moodRecords = [];
      pillRecords = [];
      doctorNotes = [];
      doctorNoteMeta = {};
      const today = new Date();
      const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      lastVisitDate = todayStr;
      try {
        localStorage.setItem('lifeguard_mood_records', '[]');
        localStorage.setItem('lifeguard_pill_records', '[]');
        localStorage.setItem('lifeguard_doctor_notes', '[]');
        localStorage.setItem('lifeguard_doctor_notes_meta', '{}');
        localStorage.setItem('lifeguard_last_visit_date', todayStr);
        localStorage.setItem('lifeguard_surveys', '[]'); // 1.2.9: 설문도 이 주기 것은 보관함에 담겼으니 비운다
      } catch(e) {}
      clearActivityData(keepToday);
      clearSleepLog(keepToday);
      sleepLive = null; saveSleepLive(); // 1.2.12: '지금 잘게요'도 함께 비운다
      if (!keepToday) { lifeEvents = []; saveLifeEvents(); } // 1.2.14: 적은 일은 진료가 바뀌어도 남긴다 (긴 기간 라이프 차트). 데이터 비우기 때만 비움
      updateMedicationSettingUI();
      renderDoctorNotes();
      renderReportData(); // 설문 칸도 함께 다시 그린다
    }

    // 진료 완료: 블러 팝업 모달에서 확인 시 실행
    let finishVisitBusy = false;
    async function executeFinishVisit(e) {
      if (e && e.stopPropagation) e.stopPropagation();
      const finishVisitModal = document.getElementById('finishVisitModal');
      if (!finishVisitModal || finishVisitModal.classList.contains('opacity-0') || finishVisitModal.classList.contains('hidden') || finishVisitModal.style.display === 'none') {
        return;
      }
      if (cloudWriteBlocked()) return;
      if (finishVisitBusy) return;
      finishVisitBusy = true;
      // 비우기 전에 지난 주기를 보관함에 담고, 담긴 것을 확인한 뒤에만 비운다 (1.2.9)
      let res = 'fail';
      try { res = await cloudArchiveCycle(); } catch (_) { res = 'fail'; } // 1.2.12: 무슨 일이 있어도 단추가 잠기지 않게
      finally { finishVisitBusy = false; }
      if (res === 'fail') { showToast('인터넷이 이어지면 다시 눌러 주세요.'); return; }
      modalClosingUntil = Date.now() + 2000;
      hideControls();
      cloudMarkReset(); // 일부러 비움: 빈 것을 DB에 담아도 됨 (1.2.12: 폰에도 적어 둠)
      performDataReset(true); // 1.2.13: 진료일 아침에 깬 잠·진료일 걸음은 새 주기 첫날 것
      cloudSave(); // 1.2.12: 2~3초 기다리지 않고 바로 담는다
      // 1.2.11: 방금 보관함으로 넘긴 주기의 설문 점수도 '지난 점수'에 바로 보이게, 보관함을 다시 읽는다
      if (res === 'done') cloudCountArchive();

      // 블러 팝업 내부를 '초기화 완료' 상태로 전환
      const iconWrap = document.getElementById('finishVisitIconWrap');
      const title = document.getElementById('finishVisitTitle');
      const desc = document.getElementById('finishVisitDesc');
      const actions = document.getElementById('finishVisitActions');
      if (iconWrap) iconWrap.textContent = '🌿';
      if (title) title.textContent = '초기화되었습니다';
      if (desc) desc.innerHTML = '다시 기록을 시작합니다.<br>새로운 백지에서 오늘을 맞이합니다.';
      if (actions) actions.style.display = 'none';

      // 1.1초 후 팝업 닫고 첫 화면으로 복귀
      setTimeout(() => {
        modalClosingUntil = Date.now() + 600;
        closeFinishVisitModal();
        closeReportModal();
        hideControls();
        showToast('초기화되었습니다. 다시 기록을 시작합니다. 🌿');
        setTimeout(() => {
          if (iconWrap) iconWrap.textContent = '✓';
          if (title) title.textContent = '오늘 진료를 마치셨나요?';
          if (desc) desc.innerHTML = '오늘부터 새로 시작합니다.';
          if (actions) actions.style.display = 'flex';
          hideControls();
        }, 400);
      }, 1100);
    }
