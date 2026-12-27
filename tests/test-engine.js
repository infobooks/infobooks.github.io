let A = [];          // перемішані питання
let B = [];          // перемішані відповіді
let gOrderN = -1;    // порядковий номер питання на екрані: 0, 1, 2...
let gN = -1;         // реальний індекс питання в тесті
let pause = false;   // пауза після вибору відповіді
let q = null;        // поточне питання test.questions[gN]
let qCount = 0;
let globalRes = '';  // рядок протоколу для збереження у файл
let isFinished = false;

//-------------------------------------
const myQuestCount = document.getElementById('questCount');
const myQuestNum = document.getElementById('questNum');
const myCorrectCount = document.getElementById('correctCount');
const myQuest = document.getElementById('quest');
const myQuestImgWrapper = document.getElementById('questImgWrapper');
const myQuestImg = document.getElementById('questImg');
const myTestsHeader = document.getElementById('tests_header');
const myTestForm = document.getElementById('testForm');
const myResForm = document.getElementById('resForm');
const myTestMark = document.getElementById('testMark');
const myResPercent = document.getElementById('resPercent');
const myRadios = document.querySelectorAll('input[type="radio"]');
const myAnswers = document.querySelectorAll('.test-answer');
const myLabels = document.querySelectorAll("span[id*='label']");

//-------------------------------------
function GetMixArray(size, mix) {
  const nums = Array.from({ length: size }, (_, i) => i);
  if (mix) {
    for (let i = size - 1; i > 0; i--) {
      const rndNum = Math.floor(Math.random() * (i + 1));
      [nums[i], nums[rndNum]] = [nums[rndNum], nums[i]];
    }
  }
  return nums;
}

function GetSelectCount(n) {
  return test.questions[n].answers.filter(item => item.select).length;
}

function GetCorrectCount(n) {
  return test.questions[n].answers.filter(item => item.correct).length;
}

//-------------------------------------
function StartTest() {
  if (typeof test === 'undefined' || !Array.isArray(test.questions) || test.questions.length === 0) {
    alert('Помилка: некоректний файл тесту.');
    return;
  }

  qCount = test.questions.length;

  const rawQuery = window.location.search.slice(1);
  let fileName = rawQuery ? decodeURIComponent(rawQuery) : 'Тест';
  let par = '';

  if (fileName.endsWith('1') || fileName.endsWith('*')) {
    par = fileName.at(-1);
    fileName = fileName.slice(0, -1);
  }

  document.title = `Тести — ${fileName}`;

  test.offlineFolder ??= 'img/';
  test.minMark ??= 1;
  test.maxMark ??= 12;

  test.type ??= 'view';
  if (test.type === 'view' && par === '1') test.type = 'rep';
  if (par === '*') test.type = 'ctrl';

  for (let i = 0; i < qCount; i++) {
    const item = test.questions[i];
    item.text ??= '---';
    item.notRnd ??= false;
    item.img ??= item.Obj ?? '';
    if (item.img !== '' && !item.img.startsWith(test.offlineFolder)) {
      item.img = test.offlineFolder + item.img;
    }

    item.answers = [];
    for (let j = 0; j < item.mas.length; j++) {
      const raw = String(item.mas[j]);
      const isCorrect = raw.endsWith(' ');
      const cleanText = isCorrect ? raw.trimEnd() : raw;
      item.answers.push({ text: cleanText, correct: isCorrect, select: false });
    }

    if (item.mas.length < 2) {
      alert(`Замало варіантів відповідей (${item.mas.length}) у питанні № ${i + 1}`);
      return;
    }
    if (item.mas.length > 6) {
      alert(`Забагато варіантів відповідей (${item.mas.length}) у питанні № ${i + 1}`);
      return;
    }
    const count = GetCorrectCount(i);
    if (count === 0) {
      alert(`Немає правильних відповідей у питанні № ${i + 1}`);
      return;
    }
    if (count >= item.mas.length) {
      alert(`Забагато правильних відповідей у питанні № ${i + 1}`);
      return;
    }
  }

  globalRes += `${new Date().toLocaleString()} - ${test.minMark}-${test.maxMark} - ${decodeURI(window.location.href)}\n`;

  myQuestCount.textContent = `(${qCount} пит.)`;
  A = GetMixArray(qCount, true);
  NextQuestion();
}

//-------------------------------------
function NextQuestion() {
  if (gOrderN >= 0 && q) {
    globalRes += `- ${q.text}\n`;
    for (const ans of q.answers) {
      if (ans.select) globalRes += `  * ${ans.text}\n`;
    }
  }

  if (gOrderN >= qCount - 1) {
    ExitTest();
    return;
  }

  pause = false;
  gOrderN++;
  gN = A[gOrderN];
  q = test.questions[gN];

  const answersCount = q.answers.length;
  B = GetMixArray(answersCount, !q.notRnd);

  myQuestNum.textContent = gOrderN + 1;
  myQuest.innerHTML = q.text;

  if (q.img) {
    myQuestImg.src = q.img;
    myQuestImgWrapper.hidden = false;
  } else {
    myQuestImg.removeAttribute('src');
    myQuestImgWrapper.hidden = true;
  }

  const c = GetCorrectCount(gN);
  if (c > 1) {
    myCorrectCount.textContent = `Оберіть ${c} правильні відповіді`;
    myCorrectCount.hidden = false;
  } else {
    myCorrectCount.textContent = '';
    myCorrectCount.hidden = true;
  }

  for (let i = 0; i <= 5; i++) {
    myRadios[i].type = (c > 1) ? 'checkbox' : 'radio';
    myRadios[i].checked = false;
    myAnswers[i].style.backgroundColor = '#ffffff';
    myAnswers[i].style.borderColor = '';
    myAnswers[i].hidden = i >= answersCount;
    myLabels[i].innerHTML = i >= answersCount ? '' : q.answers[B[i]].text;
  }
}

//-------------------------------------
function CheckAnswer(num) {
  if (pause) return;

  const needCount = GetCorrectCount(gN);
  const ansObj = q.answers[B[num]];
  const isSelect = (needCount === 1) ? true : !ansObj.select;

  ansObj.select = isSelect;
  myRadios[num].checked = isSelect;
  myAnswers[num].style.backgroundColor = isSelect ? '#fef9c3' : '#ffffff';
  myAnswers[num].style.borderColor = isSelect ? '#eab308' : '';

  if (GetSelectCount(gN) >= needCount) {
    pause = true;
    if (test.type === 'rep') {
      for (let i = 0; i < q.answers.length; i++) {
        if (q.answers[B[i]].correct) {
          myAnswers[i].style.backgroundColor = '#dcfce7';
          myAnswers[i].style.borderColor = '#22c55e';
        } else if (q.answers[B[i]].select) {
          myAnswers[i].style.backgroundColor = '#fee2e2';
          myAnswers[i].style.borderColor = '#ef4444';
        }
      }
      setTimeout(NextQuestion, 2000);
    } else {
      setTimeout(NextQuestion, 600);
    }
  }
}

//-------------------------------------
function ExitTest() {
  isFinished = true;
  myTestsHeader.style.display = 'none';
  myTestForm.style.display = 'none';
  myQuestImg.removeAttribute('src');
  myQuestImgWrapper.hidden = true;
  myResForm.hidden = false;

  const p = GetPointsPercent();
  const m = GetMark(p);

  ViewRes(p, m);
  if (test.type === 'ctrl') SaveToFile(p, m);
}

//-------------------------------------
function GetPointsPercent() {
  let pointSum = 0;
  let wrongAnswersCount = 0;
  for (let i = 0; i < qCount; i++) {
    pointSum += CorrectSelectCount(i) / GetCorrectCount(i);
    wrongAnswersCount += WrongSelectCount(i);
  }
  if (test.type === 'ctrl') pointSum -= wrongAnswersCount * GetPenaltyPoint();
  return 100 * pointSum / qCount;
}

function CorrectSelectCount(n) {
  return test.questions[n].answers.filter(item => item.select && item.correct).length;
}

function WrongSelectCount(n) {
  return test.questions[n].answers.filter(item => item.select && !item.correct).length;
}

function GetPenaltyPoint() {
  let numerator = 0;
  let denominator = 0;
  for (let i = 0; i < qCount; i++) {
    const statMinus = MFromN(GetSelectCount(i) - 1, test.questions[i].answers.length - 1);
    numerator += statMinus;
    denominator += (test.questions[i].answers.length - GetCorrectCount(i)) * statMinus;
  }
  return denominator === 0 ? 0 : numerator / denominator;
}

function MFromN(m, n) {
  if (m < 0 || m > n) return 0;
  return factorial(n) / (factorial(m) * factorial(n - m));
}

function factorial(n) {
  let result = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

//-------------------------------------
function GetMark(markPercent) {
  if (test.minMark < 0 || test.maxMark < 0 || test.minMark >= test.maxMark) return -1;
  if (markPercent > 100) markPercent = 100;
  if (markPercent < 0) markPercent = 0;

  let oneMarkStep = 100 / (test.maxMark - test.minMark);
  const isMarkWithPlus = test.maxMark <= 9;
  if (isMarkWithPlus) oneMarkStep /= 2;

  const mark = markPercent > 0 ? Math.floor(Math.abs(markPercent / oneMarkStep - 0.00001)) + 1 : 0;
  let res = test.minMark + mark;
  if (isMarkWithPlus) {
    res = test.minMark + Math.floor(mark / 2);
    if (mark % 2 === 1) return `${res}+`;
  }
  return String(res);
}

//-------------------------------------
function SaveToFile(p, m) {
  globalRes += `${new Date().toLocaleString()} --> Оцінка: ${m} (${Math.round(p)}%)`;
  try {
    const blob = new Blob([globalRes], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'test_result.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return true;
  } catch (error) {
    alert('Помилка! Результат не збережено :(');
    return false;
  }
}

//-------------------------------------
function ViewRes(p, m) {
  const percentText = (p < 0) ? '< 0&nbsp;%' : `${Math.round(p)}&nbsp;%`;
  if (test.type === 'ctrl') {
    myResPercent.innerHTML = percentText;
    myTestMark.innerHTML = m;
  } else {
    myResPercent.innerHTML = '';
    myTestMark.innerHTML = percentText;
  }

  let s = '#FFD1D1';
  if (p > 0) s = '#FFE1E1';
  if (p > 10) s = '#FFEAA7';
  if (p > 20) s = '#FFE0B2';
  if (p > 30) s = '#FFF9C4';
  if (p > 40) s = '#FFFDE7';
  if (p > 50) s = '#E8F5E9';
  if (p > 60) s = '#A3E4D7';
  if (p > 70) s = '#C8E6C9';
  if (p > 80) s = '#E3F2FD';
  if (p > 90) s = '#BBDEFB';
  if (p === 100) s = '#E1BEE7';
  myTestMark.style.backgroundColor = s;
}

// Попередження при спробі випадково закрити вкладку під час контрольного тесту
window.addEventListener('beforeunload', (e) => {
  if (!isFinished && typeof test !== 'undefined' && test.type === 'ctrl' && gOrderN >= 0) {
    e.preventDefault();
  }
});
