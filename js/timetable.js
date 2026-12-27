/* =========================================
   Константи та налаштування розкладу
   ========================================= */
const DS_LONG = ['Понеділок', 'Вівторок', 'Середа', 'Четвер', 'П\'ятниця', 'Субота', 'Неділя'];
const DS = ['Пн', 'Вв', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];

const DAYS_LONG = [];
const DAYS = [];

const rowDef = { grp: '', num: -1, chZn: 0, sub: '', tch: '', kab: '' };

const STORAGE_KEY = 'infoknyga_tt_state';

const kabSport = 'с/з';
const falseKabs = ['15', 'а/з', ''];
const errorKab = 'x';
const falseSubs = ['заміна', ''];
const nullItem = '---';

const lessonsTime = [558, 618, 683, 748, 813, 878, 1500];
const shift = 0; // 1 — з нульового уроку, 0 — з першого

const CLS = {
  day: 'tt-day',
  grp: 'tt-grp',
  tch: 'tt-tch',
  kab: 'tt-kab',
  sub: 'tt-sub',
  link: 'tt-link',
  ch: 'tt-ch',
  zn: 'tt-zn',
  color1: 'tt--color-1',
  color2: 'tt--color-2',
  error: 'tt--color-3',
  current: 'tt--color-4'
};

let a = [];
let selList = [];
let activeCol = '';
let currTime = shift;
let startX = 0;
let startY = 0;

/* =========================================
   Допоміжні функції часу, перевірок та сортування
   ========================================= */
function getCurrentTime() {
  const d = new Date();
  const day = d.getDay() - 1;
  if (day > 4 || day < 0) return shift;

  const min = 60 * d.getHours() + d.getMinutes();
  const i = lessonsTime.findIndex(x => x > min);
  return 10 * day + (i === -1 ? 0 : i) + shift;
}

function isWorkDay(num) {
  return num >= 0 && num < 50 && (num % 10 >= shift) && (num % 10 <= 6 + shift);
}

function isGrp59(grp) {
  return /^([5-9]|1[01])-/.test(grp);
}

function isGrp19(grp) {
  return /^([1-9]|1[01])-/.test(grp);
}

function mySort(x, y) {
  const xx = Number(x);
  const yy = Number(y);
  if (!isNaN(xx) && !isNaN(yy)) return xx - yy;
  if (isNaN(xx) && isNaN(yy)) return x.localeCompare(y);
  return isNaN(xx) ? 1 : -1;
}

function getColor(x) {
  if (x === '') return CLS.color1;
  if (typeof x === 'number') {
    if (x === currTime) return CLS.current;
    x = Math.trunc(x / 10);
  } else {
    x = Number(x[0]);
  }
  return (isNaN(x) || x % 2 === 1) ? CLS.color2 : CLS.color1;
}

/* =========================================
   Додавання порожніх слотів і списків для select
   ========================================= */
function addEmptyDays(value, col, rows) {
  for (let i = 0; i < DAYS.length; i++) {
    if (isWorkDay(i) && !rows.some(r => r.num === i)) {
      rows.push({ ...rowDef, [col]: value, num: i });
    }
  }
  return rows;
}

function addEmptyGrps(numValue, rows) {
  const uniqueGrps = [...new Set(a.map(r => r.grp))].filter(Boolean);
  for (const unGrp of uniqueGrps) {
    if (isGrp59(unGrp) && !rows.some(r => r.grp === unGrp)) {
      rows.push({ ...rowDef, num: numValue, grp: unGrp });
    }
  }
  return rows;
}

function getUniqueList(col) {
  const field = (col === 'day') ? 'num' : col;
  const list = [];

  for (const row of a) {
    const val = row[field];
    if (
      (field === 'grp' && isGrp19(val)) ||
      (field === 'kab' && val !== errorKab) ||
      (field === 'num' && isWorkDay(val)) ||
      field === 'tch'
    ) {
      list.push(val);
    }
  }

  const unique = [...new Set(list)].filter(v => v !== '' && v !== null && v !== undefined);

  if (field === 'num') {
    if (shift === 0 && !unique.includes(0)) unique.push(0);
    unique.sort((x, y) => x - y);
    return unique.map(num => DAYS_LONG[num]);
  }

  return unique.sort(mySort);
}

/* =========================================
   Створення комірок таблиці
   ========================================= */
function createCell(text, baseClass, colorClass, filterCol, canClick) {
  const td = document.createElement('td');
  td.className = `${baseClass} ${colorClass}`;

  const span = document.createElement('span');
  span.innerText = text;

  if (canClick) {
    span.className = CLS.link;
    span.addEventListener('click', () => Filter(filterCol, text));
  }

  td.appendChild(span);
  return td;
}

function createSubCell(sub, chZn, colorClass) {
  const color = falseSubs.includes(sub) ? CLS.error : colorClass;
  const td = document.createElement('td');
  td.className = `${CLS.sub} ${color}`;

  if (chZn !== 0) {
    const badge = document.createElement('span');
    badge.innerHTML = (chZn < 0) ? '1&nbsp;' : '2&nbsp;';
    badge.className = (chZn < 0) ? CLS.ch : CLS.zn;
    td.appendChild(badge);
  }

  const span = document.createElement('span');
  span.innerText = sub;
  td.appendChild(span);
  return td;
}

/* =========================================
   Єдина перевірка конфліктів (накладок)
   ========================================= */
function hasConflict(col, row, prev) {
  if (col === 'day' || col === 'grp') {
    const sameGroupKey = (col === 'day') ? (row.grp === prev.grp) : (row.num === prev.num);
    if (!sameGroupKey) return false;

    if (prev.chZn > row.chZn) return true;
    if (row.chZn === prev.chZn + 1 && (row.tch === prev.tch || row.kab === prev.kab)) return true;
    if (row.chZn === prev.chZn && row.tch === prev.tch) return true;
    if (row.chZn === prev.chZn && row.kab === prev.kab && row.kab !== kabSport) return true;
    return false;
  }

  if (row.num !== prev.num) return false;

  if (col === 'kab' && row.kab === kabSport) {
    if (prev.chZn === -1 && row.chZn === 0) return true;
    if (prev.chZn === 0 && row.chZn !== 0) return true;
    if (prev.chZn === 1 && row.chZn !== 1) return true;
    if (row.chZn === prev.chZn && row.tch === prev.tch) return true;
    return false;
  }

  // Спільна перевірка для вчителя та звичайного кабінету
  if (row.chZn !== 1 || prev.chZn !== -1) return true;
  if (row.chZn === 1 && prev.chZn === -1 && row.sub === prev.sub && row.grp === prev.grp) {
    return (col === 'tch') ? (row.kab === prev.kab) : (row.tch === prev.tch);
  }
  return false;
}

/* =========================================
   Єдиний рендер таблиці для всіх 4 режимів
   ========================================= */
function renderTable(col, value) {
  let rows = [];

  if (col === 'day') {
    const numVal = (value.length > 4) ? DAYS_LONG.indexOf(value) : DAYS.indexOf(value);
    rows = a.filter(r => r.num === numVal);
    if (isWorkDay(numVal)) rows = addEmptyGrps(numVal, rows);
    rows.sort((x, y) =>
      x.grp.localeCompare(y.grp) ||
      (x.chZn - y.chZn) ||
      x.sub.localeCompare(y.sub) ||
      mySort(x.kab, y.kab)
    );
  } else if (col === 'grp') {
    rows = a.filter(r => r.grp === value);
    if (isGrp59(value)) rows = addEmptyDays(value, 'grp', rows);
    rows.sort((x, y) =>
      (x.num - y.num) ||
      (x.chZn - y.chZn) ||
      x.sub.localeCompare(y.sub) ||
      mySort(x.kab, y.kab)
    );
  } else if (col === 'tch') {
    rows = addEmptyDays(value, 'tch', a.filter(r => r.tch === value));
    rows.sort((x, y) =>
      (x.num - y.num) ||
      (x.chZn - y.chZn) ||
      x.grp.localeCompare(y.grp) ||
      mySort(x.kab, y.kab)
    );
  } else if (col === 'kab') {
    rows = a.filter(r => r.kab === value);
    if (value !== errorKab) rows = addEmptyDays(value, 'kab', rows);
    rows.sort((x, y) =>
      (x.num - y.num) ||
      (x.chZn - y.chZn) ||
      x.sub.localeCompare(y.sub) ||
      x.grp.localeCompare(y.grp)
    );
  }

  const table = document.getElementById('ttData');
  table.innerHTML = '';

  let prev = { ...rowDef };
  let countNull = 0;

  for (const row of rows) {
    let color = (col === 'day') ? getColor(row.grp) : getColor(row.num);
    if (hasConflict(col, row, prev)) color = CLS.error;

    const tr = document.createElement('tr');

    if (col === 'day' || col === 'grp') {
      // 1-ша колонка: Клас (для дня) або День (для класу)
      const isSameFirst = (col === 'day') ? (row.grp === prev.grp) : (row.num === prev.num);
      const firstText = isSameFirst ? nullItem : (col === 'day' ? row.grp : DAYS[row.num]);
      const canClickFirst = !isSameFirst && firstText !== '' &&
        (col === 'day' ? isGrp19(firstText) : isWorkDay(DAYS.indexOf(firstText)));

      tr.appendChild(createCell(firstText, col === 'day' ? CLS.grp : CLS.day, color, col === 'day' ? 'grp' : 'day', canClickFirst));

      // 2-га колонка: Предмет
      const subText = (isSameFirst && row.sub === prev.sub && countNull === 0) ? nullItem : row.sub;
      countNull = (subText === nullItem) ? countNull + 1 : 0;
      tr.appendChild(createSubCell(subText, row.chZn, color));

      // 3-тя колонка: Кабінет
      const kabColor = (row.kab === errorKab && isGrp19(row.grp)) ? CLS.error : color;
      tr.appendChild(createCell(row.kab, CLS.kab, kabColor, 'kab', row.kab !== '' && row.kab !== errorKab));

      // 4-та колонка: Вчитель
      tr.appendChild(createCell(row.tch, CLS.tch, color, 'tch', row.tch !== nullItem && row.tch !== ''));
    } else {
      // 1-ша колонка: День
      const isSameDay = (row.num === prev.num);
      const dayText = isSameDay ? nullItem : DAYS[row.num];
      tr.appendChild(createCell(dayText, CLS.day, color, 'day', !isSameDay && dayText !== '' && isWorkDay(DAYS.indexOf(dayText))));

      if (col === 'tch') {
        // 2-га: Клас, 3-тя: Предмет, 4-та: Кабінет
        const grpText = (isSameDay && row.grp === prev.grp && countNull === 0) ? nullItem : row.grp;
        countNull = (grpText === nullItem) ? countNull + 1 : 0;
        tr.appendChild(createCell(grpText, CLS.grp, color, 'grp', grpText !== nullItem && grpText !== '' && isGrp19(grpText)));
        tr.appendChild(createSubCell(row.sub, row.chZn, color));

        const kabColor = (row.kab === errorKab && isGrp19(row.grp)) ? CLS.error : color;
        tr.appendChild(createCell(row.kab, CLS.kab, kabColor, 'kab', row.kab !== '' && row.kab !== errorKab));
      } else {
        // 2-га: Предмет, 3-тя: Клас, 4-та: Вчитель
        const subText = (isSameDay && row.sub === prev.sub && countNull === 0) ? nullItem : row.sub;
        countNull = (subText === nullItem) ? countNull + 1 : 0;
        tr.appendChild(createSubCell(subText, row.chZn, color));
        tr.appendChild(createCell(row.grp, CLS.grp, color, 'grp', row.grp !== nullItem && row.grp !== '' && isGrp19(row.grp)));
        tr.appendChild(createCell(row.tch, CLS.tch, color, 'tch', row.tch !== nullItem && row.tch !== ''));
      }
    }

    prev = { ...row };
    table.appendChild(tr);
  }
}

/* =========================================
   Навігація, фільтрація та свайпи
   ========================================= */
function Filter(col, value, saveState = true) {
  if (!value) return;

  if (col === 'day') {
    const idx = (value.length <= 4) ? DAYS.indexOf(value) : DAYS_LONG.indexOf(value);
    if (idx < 0) return;
  }

  currTime = getCurrentTime();
  const listBox = document.getElementById('listBox');

  if (col !== activeCol) {
    activeCol = col;
    selList = getUniqueList(col);
    listBox.innerHTML = selList.map(item => `<option>${item}</option>`).join('');
  }

  renderTable(col, value);

  const selectValue = (col === 'day' && value.length <= 4)
    ? DAYS_LONG[DAYS.indexOf(value)]
    : value;

  listBox.selectedIndex = selList.indexOf(selectValue);
  updateNavButtons();
  scrollToCurrentLesson();

  // Зберігаємо вибір лише для класу, вчителя чи кабінету (для днів лишаємо автовизначення "Зараз")
  if (saveState) {
    try {
      if (col === 'day') {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ col, value }));
      }
    } catch (e) { }
  }
}

function goNow() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (e) { }
  Filter('day', DAYS[getCurrentTime()], false);
}

function HTMLFilter(index) {
  if (index >= 0 && index < selList.length) {
    Filter(activeCol, selList[index]);
  }
}

function updateNavButtons() {
  const listBox = document.getElementById('listBox');
  const buttons = document.querySelectorAll('.task-header .task-button');
  if (buttons.length >= 2) {
    buttons[0].disabled = listBox.selectedIndex <= 0;
    buttons[1].disabled = listBox.selectedIndex >= selList.length - 1;
  }
}

function scrollToCurrentLesson() {
  const currentCell = document.querySelector('#ttData .tt--color-4');
  if (currentCell) {
    const row = currentCell.closest('tr');
    if (row) {
      row.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }
}

function touchStart(e) {
  const ev = e || window.event;
  if (!ev.touches || ev.touches.length !== 1) return;
  startX = ev.touches[0].clientX;
  startY = ev.touches[0].clientY;
}

function touchEnd(n, e) {
  const ev = e || window.event;
  if (!ev.changedTouches || ev.changedTouches.length !== 1) return;
  const dX = ev.changedTouches[0].clientX - startX;
  const dY = ev.changedTouches[0].clientY - startY;
  if (Math.abs(dX) > 50 && Math.abs(dX) > Math.abs(dY)) {
    HTMLFilter(dX > 0 ? n - 1 : n + 1);
  }
}

document.addEventListener('keydown', (e) => {
  const listBox = document.getElementById('listBox');
  if (!listBox || document.activeElement === listBox) return;

  if (e.key === 'ArrowLeft') HTMLFilter(listBox.selectedIndex - 1);
  if (e.key === 'ArrowRight') HTMLFilter(listBox.selectedIndex + 1);
});

(() => {
  const tip = document.createElement('div');
  tip.className = 'tt-tooltip';
  document.body.appendChild(tip);

  let activeCell = null;

  const hideTip = () => {
    tip.classList.remove('is-visible');
    activeCell = null;
  };

  document.addEventListener('click', (e) => {
    const cell = e.target.closest('.tt-tch');

    // Ховаємо підказку, якщо клікнули повз або повторно по тій самій клітинці
    if (!cell || cell === activeCell) {
      hideTip();
      return;
    }

    // Показуємо підказку лише тоді, коли текст реально обрізався
    if (cell.scrollWidth <= cell.clientWidth) {
      hideTip();
      return;
    }

    activeCell = cell;
    tip.textContent = cell.textContent.trim();
    tip.classList.add('is-visible');

    // Позиціонуємо підказку над клітинкою (або під нею, якщо зверху мало місця)
    const rect = cell.getBoundingClientRect();
    const tipRect = tip.getBoundingClientRect();

    let left = rect.left + (rect.width - tipRect.width) / 2;
    left = Math.max(10, Math.min(left, window.innerWidth - tipRect.width - 10));

    let top = rect.top - tipRect.height - 8;
    if (top < 10) {
      top = rect.bottom + 8;
    }

    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
  });

  // Автоматично ховаємо підказку при прокручуванні сторінки
  window.addEventListener('scroll', hideTip, { passive: true });
})();

/* =========================================
   Ініціалізація при завантаженні сторінки
   ========================================= */
function Start() {
  if (typeof a0 === 'undefined' || !Array.isArray(a0)) {
    console.error('Масив даних розкладу a0 не знайдено.');
    return;
  }

  for (let j = 0; j < 7; j++) {
    for (let i = 0; i < 10; i++) {
      DAYS.push(`${DS[j]}-${i + 1 - shift}`);
      DAYS_LONG.push(`${DS_LONG[j]}-${i + 1 - shift}`);
    }
  }

  a = a0.map(row => ({
    grp: row[0],
    num: row[1],
    chZn: row[2],
    sub: row[3],
    tch: row[4],
    kab: falseKabs.includes(row[5]) ? errorKab : row[5]
  }));

  // Пробуємо відновити збережений клас, вчителя чи кабінет
  let restored = false;
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && saved.col && saved.value && ['grp', 'tch', 'kab'].includes(saved.col)) {
      const available = getUniqueList(saved.col);
      if (available.includes(saved.value)) {
        Filter(saved.col, saved.value, false);
        restored = true;
      }
    }
  } catch (e) { }

  if (!restored) {
    Filter('day', DAYS[getCurrentTime()], false);
  }
}
