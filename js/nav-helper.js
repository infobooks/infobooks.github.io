/* =========================================
   Спільна навігація для сторінок із вибором елементів
   (projects, python, scratch, works)
   ========================================= */
function initPageNav({ listEl, prevBtn, nextBtn, totalItems, onSelect, ignoreSwipeSelector = 'video, pre, .task-tests' }) {
  if (!listEl || totalItems <= 0) return;

  let currentIdx = 0;
  let startX = 0;
  let startY = 0;

  function goTo(index) {
    currentIdx = Math.max(0, Math.min(index, totalItems - 1));
    listEl.selectedIndex = currentIdx;
    if (prevBtn) prevBtn.disabled = (currentIdx === 0);
    if (nextBtn) nextBtn.disabled = (currentIdx === totalItems - 1);
    onSelect(currentIdx);
  }

  // Кнопки ◄ / ► та випадаючий список
  if (prevBtn) prevBtn.addEventListener('click', () => goTo(currentIdx - 1));
  if (nextBtn) nextBtn.addEventListener('click', () => goTo(currentIdx + 1));
  listEl.addEventListener('change', () => goTo(listEl.selectedIndex));

  // Навігація клавіатурою (стрілки вліво / вправо)
  document.addEventListener('keydown', (e) => {
    if (document.activeElement === listEl) return;
    if (e.key === 'ArrowLeft') goTo(currentIdx - 1);
    if (e.key === 'ArrowRight') goTo(currentIdx + 1);
  });

  // Свайпи на сенсорних екранах
  document.addEventListener('touchstart', (e) => {
    if ((ignoreSwipeSelector && e.target.closest(ignoreSwipeSelector)) || e.touches.length !== 1) return;
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
  }, { passive: true });

  document.addEventListener('touchend', (e) => {
    if ((ignoreSwipeSelector && e.target.closest(ignoreSwipeSelector)) || e.changedTouches.length !== 1) return;
    const dX = e.changedTouches[0].clientX - startX;
    const dY = e.changedTouches[0].clientY - startY;
    if (Math.abs(dX) > 50 && Math.abs(dX) > Math.abs(dY)) {
      goTo(dX > 0 ? currentIdx - 1 : currentIdx + 1);
    }
  }, { passive: true });

  // Зчитування номера з URL (?1, ?2, ...)
  let startIndex = 0;
  try {
    const par = decodeURI(location.search).trim().slice(1);
    if (par.length > 0 && !isNaN(par) && Number.isInteger(Number(par))) {
      startIndex = Number(par) - 1;
    }
  } catch (e) { }

  goTo(startIndex);

  return { goTo, getCurrentIdx: () => currentIdx };
}
