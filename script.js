/* ═══════════════════════════════════════════════════════
   SSC Mock Analyzer – script.js
   All app logic: table, charts, timers, storage, export
═══════════════════════════════════════════════════════ */

'use strict';

/* ── Constants ── */
const SUBJECTS = ['MATHS', 'REASONING', 'ENGLISH', 'GS'];
const SUB_ROWS  = ['Attempts', 'Right', 'Wrong', 'Marks'];
const TOTAL_QUESTIONS = 25; // per subject in SSC CGL Pre

/* ── State ── */
let state = {
  mocks:      [],   // [{id, name, date, data: {MATHS:{attempts,right,wrong}, ...}, notes:''}]
  target:     null,
  streak:     0,
  lastStudy:  null,
  totalStudySecs: 0,
  pomCount:   0,
};

/* ── Charts refs ── */
let charts = { trend: null, subject: null, accuracy: null, radar: null };

/* ══════════════════ STORAGE ══════════════════ */
function saveState() {
  localStorage.setItem('ssc_analyzer_v2', JSON.stringify(state));
}
function loadState() {
  try {
    const raw = localStorage.getItem('ssc_analyzer_v2');
    if (raw) {
      const saved = JSON.parse(raw);
      state = { ...state, ...saved };
    }
  } catch (e) { /* ignore */ }
}

/* ══════════════════ MOCK HELPERS ══════════════════ */
function calcMarks(right, wrong) {
  const r = parseFloat(right) || 0;
  const w = parseFloat(wrong) || 0;
  return +(r * 2 - w * 0.5).toFixed(2);
}
function totalMarksForMock(mock) {
  return SUBJECTS.reduce((sum, s) => {
    const d = mock.data[s] || {};
    return sum + calcMarks(d.right, d.wrong);
  }, 0);
}
function estimatePercentile(score) {
  // Rough SSC CGL Pre percentile estimates (200 max)
  if (score >= 185) return '99.9+';
  if (score >= 175) return '99.5';
  if (score >= 165) return '99';
  if (score >= 155) return '98';
  if (score >= 145) return '96';
  if (score >= 135) return '93';
  if (score >= 125) return '88';
  if (score >= 115) return '80';
  if (score >= 105) return '70';
  if (score >= 95)  return '58';
  if (score >= 80)  return '42';
  return '<40';
}
function subjectMarks(mock, subject) {
  const d = mock.data[subject] || {};
  return calcMarks(d.right, d.wrong);
}
function allScores() {
  return state.mocks.map(m => totalMarksForMock(m));
}

/* ══════════════════ TABLE RENDER ══════════════════ */
function renderTable() {
  const head  = document.getElementById('mockTableHead');
  const tbody = document.getElementById('mockTableBody');
  const mocks = state.mocks;

  /* ── HEAD ── */
  head.innerHTML = '';
  const hRow1 = document.createElement('tr');
  // Subject col + Row label col
  const thS = document.createElement('th');
  thS.className = 'subject-col'; thS.textContent = 'SUBJECT';
  thS.rowSpan = 1;
  const thL = document.createElement('th');
  thL.className = 'row-label-col'; thL.textContent = 'MOCK →';
  hRow1.appendChild(thS); hRow1.appendChild(thL);

  mocks.forEach((m, idx) => {
    const th = document.createElement('th');
    th.className = 'mock-col';
    th.innerHTML = `<div class="col-header">
      <span>Mock ${idx + 1}</span>
      <span class="col-date">${m.name ? m.name : ''}${m.date ? ' · ' + m.date : ''}</span>
    </div>
    <button class="del-col" data-idx="${idx}" title="Delete mock">✕</button>`;
    hRow1.appendChild(th);
  });
  head.appendChild(hRow1);

  /* ── BODY ── */
  tbody.innerHTML = '';

  SUBJECTS.forEach(subject => {
    // Subject group row
    const groupRow = document.createElement('tr');
    groupRow.className = 'subject-group-row';
    const tdGroup = document.createElement('td');
    tdGroup.colSpan = 2 + mocks.length;
    tdGroup.textContent = subject;
    groupRow.appendChild(tdGroup);
    tbody.appendChild(groupRow);

    // Sub-rows
    SUB_ROWS.forEach(rowLabel => {
      const tr = document.createElement('tr');
      const tdSubject = document.createElement('td'); // empty for subject col alignment
      tdSubject.style.display = 'none';
      const tdLabel = document.createElement('td');
      tdLabel.className = 'row-label' + (rowLabel === 'Marks' ? ' marks-label' : '');
      tdLabel.textContent = rowLabel;
      tr.appendChild(tdLabel);

      mocks.forEach((m, mIdx) => {
        const td = document.createElement('td');
        if (rowLabel === 'Marks') {
          td.className = 'cell-marks';
          const marks = calcMarks(m.data[subject]?.right, m.data[subject]?.wrong);
          td.textContent = marks;
          if (marks < 0) td.classList.add('negative');
          td.id = `marks_${subject}_${mIdx}`;
        } else {
          const input = document.createElement('input');
          input.type = 'number'; input.min = '0'; input.max = String(TOTAL_QUESTIONS);
          input.className = 'cell-input';
          const field = rowLabel.toLowerCase();
          input.value = m.data[subject]?.[field] ?? '';
          input.placeholder = '—';
          input.dataset.subject = subject;
          input.dataset.field   = field;
          input.dataset.midx    = mIdx;
          input.addEventListener('input', onCellInput);
          td.appendChild(input);
        }
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
  });

  /* ── TOTAL MARKS ROW ── */
  const totalRow = document.createElement('tr');
  totalRow.className = 'total-row';
  const tdTotalLabel = document.createElement('td');
  tdTotalLabel.colSpan = 2; tdTotalLabel.className = 'row-label';
  tdTotalLabel.textContent = 'TOTAL MARKS';
  totalRow.appendChild(tdTotalLabel);
  mocks.forEach((m, idx) => {
    const td = document.createElement('td');
    const total = totalMarksForMock(m);
    td.textContent = total.toFixed(2);
    td.id = `total_${idx}`;
    totalRow.appendChild(td);
  });
  tbody.appendChild(totalRow);

  /* ── PERCENTILE ROW ── */
  const pctRow = document.createElement('tr');
  pctRow.className = 'percentile-row';
  const tdPctLabel = document.createElement('td');
  tdPctLabel.colSpan = 2; tdPctLabel.className = 'row-label';
  tdPctLabel.textContent = 'PERCENTILE';
  pctRow.appendChild(tdPctLabel);
  mocks.forEach((m, idx) => {
    const td = document.createElement('td');
    td.textContent = estimatePercentile(totalMarksForMock(m)) + '%ile';
    td.id = `pct_${idx}`;
    pctRow.appendChild(td);
  });
  tbody.appendChild(pctRow);

  // Delete column listeners
  document.querySelectorAll('.del-col').forEach(btn => {
    btn.addEventListener('click', e => {
      const idx = parseInt(e.currentTarget.dataset.idx);
      if (confirm(`Delete Mock ${idx + 1} (${state.mocks[idx].name || ''})?`)) {
        state.mocks.splice(idx, 1);
        saveState();
        renderAll();
      }
    });
  });
}

/* ── Cell input handler ── */
function onCellInput(e) {
  const { subject, field, midx } = e.target.dataset;
  const idx = parseInt(midx);
  const val = parseFloat(e.target.value) || 0;

  if (!state.mocks[idx]) return;
  if (!state.mocks[idx].data[subject]) state.mocks[idx].data[subject] = {};
  state.mocks[idx].data[subject][field] = val;

  // Auto-calc wrong if attempts and right are filled
  const d = state.mocks[idx].data[subject];
  if (field === 'attempts' || field === 'right') {
    const attempts = d.attempts || 0;
    const right    = d.right    || 0;
    if (attempts > 0 && right >= 0) {
      // wrong = attempts - right (approximate; user can override)
      if (field === 'right') {
        const wrongInput = document.querySelector(
          `input[data-subject="${subject}"][data-field="wrong"][data-midx="${midx}"]`
        );
        if (wrongInput && !parseFloat(wrongInput.value)) {
          const autoWrong = Math.max(0, attempts - right);
          wrongInput.value = autoWrong;
          d.wrong = autoWrong;
        }
      }
    }
  }

  // Update marks cell
  const marksCell = document.getElementById(`marks_${subject}_${idx}`);
  if (marksCell) {
    const marks = calcMarks(d.right, d.wrong);
    marksCell.textContent = marks;
    marksCell.classList.toggle('negative', marks < 0);
  }
  // Update total
  const totalCell = document.getElementById(`total_${idx}`);
  if (totalCell) totalCell.textContent = totalMarksForMock(state.mocks[idx]).toFixed(2);
  // Update percentile
  const pctCell = document.getElementById(`pct_${idx}`);
  if (pctCell) pctCell.textContent = estimatePercentile(totalMarksForMock(state.mocks[idx])) + '%ile';

  saveState();
  updateDashboard();
  updateCharts();
  updateInsights();
  renderNotes();
}

/* ══════════════════ DASHBOARD ══════════════════ */
function updateDashboard() {
  const mocks = state.mocks;
  const scores = allScores();

  document.getElementById('dTotalMocks').textContent  = mocks.length;
  document.getElementById('dAvgScore').textContent    = scores.length ? (scores.reduce((a,b)=>a+b,0)/scores.length).toFixed(1) : '—';
  document.getElementById('dBestScore').textContent   = scores.length ? Math.max(...scores).toFixed(1) : '—';

  // Improvement: last vs first
  if (scores.length >= 2) {
    const imp = scores[scores.length-1] - scores[0];
    const sign = imp >= 0 ? '+' : '';
    document.getElementById('dImprovement').textContent = sign + imp.toFixed(1);
  } else {
    document.getElementById('dImprovement').textContent = '—';
  }

  // Goal progress
  const target = state.target;
  const best   = scores.length ? Math.max(...scores) : 0;
  document.getElementById('goalLabel').textContent = `${best.toFixed(1)} / ${target || '—'} pts`;
  if (target) {
    const pct = Math.min(100, (best / target) * 100);
    document.getElementById('goalProgress').style.width = pct + '%';
  }

  // Warnings
  renderWarnings();

  // Streak
  document.getElementById('streakCount').textContent = state.streak;
}

/* ── Warnings for declining subjects ── */
function renderWarnings() {
  const container = document.getElementById('warningsContainer');
  container.innerHTML = '';
  if (state.mocks.length < 2) return;
  const last   = state.mocks[state.mocks.length - 1];
  const prev   = state.mocks[state.mocks.length - 2];
  SUBJECTS.forEach(s => {
    const lm = subjectMarks(last, s);
    const pm = subjectMarks(prev, s);
    if (lm < pm && pm > 0) {
      const div = document.createElement('div');
      div.className = 'warning-card';
      div.textContent = `⚠ ${s} performance declining (${pm.toFixed(1)} → ${lm.toFixed(1)}) — review your ${s} topics!`;
      container.appendChild(div);
    }
  });
}

/* ══════════════════ CHARTS ══════════════════ */
function updateCharts() {
  const mocks  = state.mocks;
  const labels = mocks.map((m, i) => m.name || `Mock ${i+1}`);
  const scores = mocks.map(m => +totalMarksForMock(m).toFixed(2));

  const palette = ['#1E88E5','#43A047','#FB8C00','#E53935'];
  const isDark  = document.body.classList.contains('dark-mode');
  const gridCol = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
  const fontCol = isDark ? '#94AABF' : '#5A7299';

  const baseOpts = {
    responsive: true,
    plugins: { legend: { labels: { color: fontCol, font: { family: 'Sora' } } } },
    scales: {
      x: { ticks: { color: fontCol }, grid: { color: gridCol } },
      y: { ticks: { color: fontCol }, grid: { color: gridCol } }
    }
  };

  /* Trend chart */
  if (charts.trend) charts.trend.destroy();
  const tCtx = document.getElementById('trendChart').getContext('2d');
  charts.trend = new Chart(tCtx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Total Score',
        data: scores,
        borderColor: '#1E88E5',
        backgroundColor: 'rgba(30,136,229,0.12)',
        tension: 0.4, fill: true, pointRadius: 5,
        pointBackgroundColor: '#1E88E5'
      }]
    },
    options: { ...baseOpts }
  });

  /* Subject chart (last mock) */
  if (charts.subject) charts.subject.destroy();
  const sCtx = document.getElementById('subjectChart').getContext('2d');
  const lastMock = mocks[mocks.length - 1];
  charts.subject = new Chart(sCtx, {
    type: 'bar',
    data: {
      labels: SUBJECTS,
      datasets: [{
        label: 'Marks (Last Mock)',
        data: SUBJECTS.map(s => lastMock ? +subjectMarks(lastMock, s).toFixed(2) : 0),
        backgroundColor: palette,
        borderRadius: 6,
      }]
    },
    options: { ...baseOpts }
  });

  /* Accuracy chart */
  if (charts.accuracy) charts.accuracy.destroy();
  const aCtx = document.getElementById('accuracyChart').getContext('2d');
  const accData = mocks.map(m => {
    let totalAttempts = 0, totalRight = 0;
    SUBJECTS.forEach(s => {
      totalAttempts += parseFloat(m.data[s]?.attempts) || 0;
      totalRight    += parseFloat(m.data[s]?.right)    || 0;
    });
    return totalAttempts > 0 ? +((totalRight/totalAttempts)*100).toFixed(1) : 0;
  });
  charts.accuracy = new Chart(aCtx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Accuracy %',
        data: accData,
        borderColor: '#43A047',
        backgroundColor: 'rgba(67,160,71,0.10)',
        tension: 0.4, fill: true, pointRadius: 5,
        pointBackgroundColor: '#43A047'
      }]
    },
    options: { ...baseOpts, scales: { ...baseOpts.scales, y: { ...baseOpts.scales.y, max: 100 } } }
  });

  /* Radar (avg across mocks per subject) */
  if (charts.radar) charts.radar.destroy();
  const rCtx = document.getElementById('radarChart').getContext('2d');
  const avgSubj = SUBJECTS.map(s => {
    if (!mocks.length) return 0;
    const sum = mocks.reduce((acc, m) => acc + subjectMarks(m, s), 0);
    return +(sum / mocks.length).toFixed(2);
  });
  charts.radar = new Chart(rCtx, {
    type: 'radar',
    data: {
      labels: SUBJECTS,
      datasets: [{
        label: 'Avg Marks',
        data: avgSubj,
        backgroundColor: 'rgba(30,136,229,0.18)',
        borderColor: '#1E88E5',
        pointBackgroundColor: '#1E88E5',
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { labels: { color: fontCol } } },
      scales: { r: { ticks: { color: fontCol }, grid: { color: gridCol }, pointLabels: { color: fontCol } } }
    }
  });
}

/* ══════════════════ INSIGHTS ══════════════════ */
function updateInsights() {
  const mocks  = state.mocks;
  const scores = allScores();

  if (!mocks.length) return;

  // Best mock
  const bestIdx = scores.indexOf(Math.max(...scores));
  document.getElementById('iBestMock').textContent = mocks[bestIdx]?.name || `Mock ${bestIdx+1}`;

  // Subject avg
  const subjAvgs = SUBJECTS.map(s => {
    const sum = mocks.reduce((acc, m) => acc + subjectMarks(m, s), 0);
    return { s, avg: sum / mocks.length };
  });
  subjAvgs.sort((a,b) => b.avg - a.avg);
  document.getElementById('iHighSubject').textContent = subjAvgs[0]?.s || '—';
  document.getElementById('iWeakSubject').textContent = subjAvgs[subjAvgs.length-1]?.s || '—';

  // Accuracy
  let totalAttempts = 0, totalRight = 0;
  mocks.forEach(m => {
    SUBJECTS.forEach(s => {
      totalAttempts += parseFloat(m.data[s]?.attempts) || 0;
      totalRight    += parseFloat(m.data[s]?.right)    || 0;
    });
  });
  const acc = totalAttempts > 0 ? ((totalRight/totalAttempts)*100).toFixed(1) : '—';
  document.getElementById('iAccuracy').textContent = acc !== '—' ? acc + '%' : '—';

  // Completion: mocks that have at least 1 data entry / total
  const completed = mocks.filter(m => SUBJECTS.some(s => m.data[s]?.attempts > 0)).length;
  document.getElementById('iCompletion').textContent = `${completed}/${mocks.length}`;

  // Percentile for best
  const bestScore = scores.length ? Math.max(...scores) : 0;
  document.getElementById('iPercentile').textContent = estimatePercentile(bestScore) + '%ile';
}

/* ══════════════════ NOTES ══════════════════ */
function renderNotes() {
  const container = document.getElementById('notesContainer');
  container.innerHTML = '';
  if (!state.mocks.length) {
    container.innerHTML = '<div class="note-empty">Add mocks to write notes here.</div>';
    return;
  }
  state.mocks.forEach((m, idx) => {
    const div = document.createElement('div');
    div.className = 'note-item';
    div.innerHTML = `<span class="note-mock-label">Mock ${idx+1}${m.name ? ' · '+m.name : ''}</span>`;
    const ta = document.createElement('textarea');
    ta.className = 'note-textarea';
    ta.placeholder = 'Add notes… e.g. "Geometry weak", "Vocabulary issues"';
    ta.value = m.notes || '';
    ta.rows = 2;
    ta.addEventListener('input', () => {
      state.mocks[idx].notes = ta.value;
      saveState();
    });
    div.appendChild(ta);
    container.appendChild(div);
  });
}

/* ══════════════════ ADD MOCK ══════════════════ */
function openModal() {
  document.getElementById('modalOverlay').classList.add('open');
  document.getElementById('mockName').value = '';
  document.getElementById('mockDate').value = new Date().toISOString().split('T')[0];
  document.getElementById('mockName').focus();
}
function closeModal() { document.getElementById('modalOverlay').classList.remove('open'); }

function addMock() {
  const name = document.getElementById('mockName').value.trim();
  const date = document.getElementById('mockDate').value;
  const mock = {
    id:    Date.now(),
    name:  name || `Mock ${state.mocks.length + 1}`,
    date:  date || '',
    data:  {},
    notes: '',
  };
  SUBJECTS.forEach(s => { mock.data[s] = { attempts: '', right: '', wrong: '' }; });
  state.mocks.push(mock);
  saveState();
  closeModal();
  renderAll();
}

/* ══════════════════ SEARCH ══════════════════ */
function filterTable(query) {
  const q = query.toLowerCase();
  document.querySelectorAll('.mock-table th.mock-col').forEach((th, idx) => {
    const m = state.mocks[idx];
    const match = !q || (m.name||'').toLowerCase().includes(q) || (m.date||'').includes(q);
    // Hide whole columns via colgroup-style: traverse all rows
    const colIdx = idx + 2; // 0=subject, 1=row-label, then mocks
    document.querySelectorAll(`#mockTable td:nth-child(${colIdx+1}), #mockTable th:nth-child(${colIdx+1})`).forEach(el => {
      el.style.display = match ? '' : 'none';
    });
  });
}

/* ══════════════════ DARK MODE ══════════════════ */
function toggleDark() {
  document.body.classList.toggle('dark-mode');
  const isDark = document.body.classList.contains('dark-mode');
  document.getElementById('darkToggle').textContent = isDark ? '☀️' : '🌙';
  localStorage.setItem('ssc_dark', isDark ? '1' : '0');
  updateCharts(); // re-render with correct colors
}

/* ══════════════════ EXPORT ══════════════════ */
function exportCSV() {
  const mocks = state.mocks;
  const cols  = ['Subject', 'Row', ...mocks.map((m,i) => m.name || `Mock ${i+1}`)];
  const rows  = [cols];

  SUBJECTS.forEach(s => {
    SUB_ROWS.forEach(row => {
      const r = [s, row];
      mocks.forEach((m, idx) => {
        if (row === 'Marks') {
          r.push(calcMarks(m.data[s]?.right, m.data[s]?.wrong));
        } else {
          r.push(m.data[s]?.[row.toLowerCase()] ?? '');
        }
      });
      rows.push(r);
    });
  });
  // Total row
  const totalRow = ['', 'TOTAL MARKS', ...mocks.map(m => totalMarksForMock(m).toFixed(2))];
  rows.push(totalRow);
  const pctRow   = ['', 'PERCENTILE',  ...mocks.map(m => estimatePercentile(totalMarksForMock(m)) + '%ile')];
  rows.push(pctRow);

  const csv = rows.map(r => r.map(v => `"${v}"`).join(',')).join('\n');
  downloadBlob(csv, 'ssc-mock-analysis.csv', 'text/csv');
}

function exportPDF() {
  // Open print dialog focused on the table section
  window.print();
}

function downloadBlob(content, filename, type) {
  const blob = new Blob([content], { type });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

/* ══════════════════ TIMERS ══════════════════ */

/* ── Study Timer ── */
let studyInterval = null;
let studySecs     = 0;
let studyRunning  = false;

function fmt(s) {
  const h = String(Math.floor(s / 3600)).padStart(2, '0');
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const sc = String(s % 60).padStart(2, '0');
  return `${h}:${m}:${sc}`;
}
function fmtM(s) { return `${Math.floor(s/3600)}h ${Math.floor((s%3600)/60)}m`; }

document.getElementById('studyStart').addEventListener('click', () => {
  if (studyRunning) return;
  studyRunning = true;
  studyInterval = setInterval(() => {
    studySecs++;
    state.totalStudySecs = (state.totalStudySecs || 0) + 1;
    document.getElementById('studyTimerDisplay').textContent = fmt(studySecs);
    document.getElementById('totalStudyTime').textContent    = fmtM(state.totalStudySecs);
    if (studySecs % 30 === 0) saveState(); // save every 30s
  }, 1000);
  updateStreak();
});
document.getElementById('studyPause').addEventListener('click', () => {
  studyRunning = false;
  clearInterval(studyInterval);
});
document.getElementById('studyReset').addEventListener('click', () => {
  studyRunning = false;
  clearInterval(studyInterval);
  studySecs = 0;
  document.getElementById('studyTimerDisplay').textContent = '00:00:00';
});

/* ── Pomodoro ── */
const POM_FOCUS = 25 * 60;
const POM_BREAK = 5  * 60;
let pomSecs     = POM_FOCUS;
let pomRunning  = false;
let pomBreak    = false;
let pomInterval = null;

function fmtPom(s) {
  const m = String(Math.floor(s / 60)).padStart(2, '0');
  const sc = String(s % 60).padStart(2, '0');
  return `${m}:${sc}`;
}
function pomTick() {
  pomSecs--;
  document.getElementById('pomodoroDisplay').textContent = fmtPom(pomSecs);
  if (pomSecs <= 0) {
    clearInterval(pomInterval); pomRunning = false;
    if (!pomBreak) {
      state.pomCount = (state.pomCount || 0) + 1;
      document.getElementById('pomCount').textContent = state.pomCount;
      saveState();
      pomBreak = true; pomSecs = POM_BREAK;
      document.getElementById('pomodoroMode').textContent = '☕ Break Time!';
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('SSC Mock Analyzer', { body: 'Focus done! Take a 5-min break 🎉' });
      }
    } else {
      pomBreak = false; pomSecs = POM_FOCUS;
      document.getElementById('pomodoroMode').textContent = 'Focus Session';
    }
    document.getElementById('pomodoroDisplay').textContent = fmtPom(pomSecs);
  }
}
document.getElementById('pomStart').addEventListener('click', () => {
  if (pomRunning) return;
  pomRunning = true;
  if ('Notification' in window) Notification.requestPermission();
  pomInterval = setInterval(pomTick, 1000);
});
document.getElementById('pomPause').addEventListener('click', () => {
  pomRunning = false; clearInterval(pomInterval);
});
document.getElementById('pomReset').addEventListener('click', () => {
  pomRunning = false; clearInterval(pomInterval);
  pomBreak = false; pomSecs = POM_FOCUS;
  document.getElementById('pomodoroDisplay').textContent = fmtPom(pomSecs);
  document.getElementById('pomodoroMode').textContent = 'Focus Session';
});

/* ══════════════════ STREAK ══════════════════ */
function updateStreak() {
  const today = new Date().toDateString();
  if (state.lastStudy === today) return;
  const yesterday = new Date(Date.now() - 86400000).toDateString();
  if (state.lastStudy === yesterday) {
    state.streak = (state.streak || 0) + 1;
  } else if (state.lastStudy !== today) {
    state.streak = 1;
  }
  state.lastStudy = today;
  document.getElementById('streakCount').textContent = state.streak;
  saveState();
}

/* ══════════════════ RENDER ALL ══════════════════ */
function renderAll() {
  renderTable();
  updateDashboard();
  updateCharts();
  updateInsights();
  renderNotes();
}

/* ══════════════════ EVENT LISTENERS ══════════════════ */
// FAB + nav button
document.getElementById('fabAddMock').addEventListener('click', openModal);
document.getElementById('navAddMock').addEventListener('click', openModal);
document.getElementById('modalClose').addEventListener('click', closeModal);
document.getElementById('modalCancel').addEventListener('click', closeModal);
document.getElementById('modalOverlay').addEventListener('click', e => {
  if (e.target === e.currentTarget) closeModal();
});
document.getElementById('modalConfirm').addEventListener('click', addMock);
// Enter to confirm
document.getElementById('mockName').addEventListener('keydown', e => { if (e.key === 'Enter') addMock(); });

// Dark mode
document.getElementById('darkToggle').addEventListener('click', toggleDark);

// Search
document.getElementById('searchToggle').addEventListener('click', () => {
  document.getElementById('searchBar').classList.toggle('open');
  if (document.getElementById('searchBar').classList.contains('open')) {
    document.getElementById('searchInput').focus();
  }
});
document.getElementById('searchInput').addEventListener('input', e => filterTable(e.target.value));

// Goal
document.getElementById('setGoalBtn').addEventListener('click', () => {
  const val = parseFloat(document.getElementById('targetScore').value);
  if (val > 0) { state.target = val; saveState(); updateDashboard(); }
});

// Export
document.getElementById('exportCSV').addEventListener('click', exportCSV);
document.getElementById('exportPDF').addEventListener('click', exportPDF);
document.getElementById('printSheet').addEventListener('click', () => window.print());

// Sticky navbar shrink
window.addEventListener('scroll', () => {
  document.getElementById('navbar').style.boxShadow =
    window.scrollY > 10 ? '0 4px 24px rgba(30,136,229,0.18)' : '';
});

/* ══════════════════ INIT ══════════════════ */
(function init() {
  loadState();

  // Restore dark mode
  if (localStorage.getItem('ssc_dark') === '1') {
    document.body.classList.add('dark-mode');
    document.getElementById('darkToggle').textContent = '☀️';
  }

  // Restore pomCount display
  document.getElementById('pomCount').textContent = state.pomCount || 0;
  document.getElementById('totalStudyTime').textContent = fmtM(state.totalStudySecs || 0);

  // Restore goal input
  if (state.target) document.getElementById('targetScore').value = state.target;

  renderAll();
})();

/* ══════════════════ PWA SERVICE WORKER REGISTRATION ══════════════════ */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js')
      .then(reg => console.log('[PWA] SW registered:', reg.scope))
      .catch(err => console.warn('[PWA] SW failed:', err));
  });
}
