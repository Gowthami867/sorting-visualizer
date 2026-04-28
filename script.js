/* ============================================================
   SORTLAB — script.js
   Clean, modular sorting algorithm visualizer
   ============================================================ */

// ── STATE ────────────────────────────────────────────────────
console.log("JS is working");
const state = {
  array: [],            // current array values
  steps: [],            // all recorded steps
  stepIndex: 0,         // current step position
  isPlaying: false,     // animation running?
  playTimer: null,      // animation interval handle
  currentAlgo: 'bubble',
  arraySize: 30,
  speed: 3,             // 1 (slowest) – 5 (fastest)
  soundEnabled: false,
  audioCtx: null,
};

// ── ALGORITHM METADATA ───────────────────────────────────────
const ALGO_INFO = {
  bubble: {
    name: 'Bubble Sort',
    best: 'O(n)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)',
    desc: 'Bubble Sort repeatedly steps through the list, compares adjacent elements and swaps them if out of order. Largest values "bubble" to the end each pass.',
  },
  selection: {
    name: 'Selection Sort',
    best: 'O(n²)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)',
    desc: 'Selection Sort divides the list into sorted and unsorted parts. It repeatedly selects the smallest element from the unsorted section and moves it to the end of the sorted section.',
  },
  insertion: {
    name: 'Insertion Sort',
    best: 'O(n)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)',
    desc: 'Insertion Sort builds the sorted array one item at a time by taking each element and inserting it into its correct position, shifting larger elements to the right.',
  },
  merge: {
    name: 'Merge Sort',
    best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n log n)', space: 'O(n)',
    desc: 'Merge Sort is a divide-and-conquer algorithm. It splits the array into halves, recursively sorts each half, then merges the sorted halves back together.',
  },
  quick: {
    name: 'Quick Sort',
    best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n²)', space: 'O(log n)',
    desc: 'Quick Sort picks a pivot element and partitions the array so elements smaller than the pivot come before it and larger ones after. It recurses on each partition.',
  },
};

// ── SPEED MAP: step delay in ms ──────────────────────────────
const SPEED_MAP = { 1: 600, 2: 250, 3: 100, 4: 40, 5: 10 };
const SPEED_LABELS = { 1: 'Slowest', 2: 'Slow', 3: 'Medium', 4: 'Fast', 5: 'Fastest' };

// ── DOM REFS ─────────────────────────────────────────────────
const barCanvas    = document.getElementById('barCanvas');
const opBadge      = document.getElementById('opBadge');
const progressFill = document.getElementById('progressFill');
const infoAlgo     = document.getElementById('infoAlgo');
const infoStep     = document.getElementById('infoStep');
const infoBest     = document.getElementById('infoBest');
const infoAvg      = document.getElementById('infoAvg');
const infoWorst    = document.getElementById('infoWorst');
const infoSpace    = document.getElementById('infoSpace');
const algoDesc     = document.getElementById('algoDesc');
const playBtn      = document.getElementById('playBtn');
const playIcon     = document.getElementById('playIcon');
const prevBtn      = document.getElementById('prevBtn');
const nextBtn      = document.getElementById('nextBtn');
const resetBtn     = document.getElementById('resetBtn');
const generateBtn  = document.getElementById('generateBtn');
const arraySizeSlider = document.getElementById('arraySizeSlider');
const speedSlider  = document.getElementById('speedSlider');
const sizeVal      = document.getElementById('sizeVal');
const speedVal     = document.getElementById('speedVal');
const themeToggle  = document.getElementById('themeToggle');
const soundToggle  = document.getElementById('soundToggle');
const algoBtns     = document.querySelectorAll('.algo-btn');

// ── INITIALIZATION ───────────────────────────────────────────
function init() {
  generateArray();
  updateAlgoInfo();
  bindEvents();
}

// ── ARRAY GENERATION ─────────────────────────────────────────
function generateArray() {
  stopPlayback();
  state.steps = [];
  state.stepIndex = 0;

  const size = state.arraySize;
  state.array = Array.from({ length: size }, () =>
    Math.floor(Math.random() * 90) + 10   // values 10–99
  );

  renderBars(state.array, [], [], 'default');
  updateStepInfo();
  updateProgress();
  setOpBadge('READY', '');
  nextBtn.disabled = true;
  prevBtn.disabled = true;
}

// ── RENDER BARS ──────────────────────────────────────────────
/**
 * Renders the bar chart from the given array state.
 * @param {number[]} arr         - array values
 * @param {number[]} highlighted - indices to highlight (compare/swap)
 * @param {number[]} sorted      - indices marked as sorted
 * @param {string}   opType      - 'default' | 'compare' | 'swap' | 'sorted' | 'pivot' | 'overwrite'
 * @param {number[]} pivotIdx    - indices acting as pivot (quicksort)
 * @param {number[]} overwriteIdx- indices being overwritten (mergesort)
 */
function renderBars(arr, highlighted = [], sorted = [], opType = 'default', pivotIdx = [], overwriteIdx = []) {
  const maxVal = Math.max(...arr);
  const canvasH = barCanvas.clientHeight - 16; // subtract padding

  barCanvas.innerHTML = '';

  arr.forEach((val, i) => {
    const bar = document.createElement('div');
    bar.className = 'bar';
    bar.setAttribute('data-value', val);
    const heightPct = Math.max(4, (val / maxVal) * 100);
    bar.style.height = `${heightPct}%`;

    // Assign visual state class
    if (sorted.includes(i)) {
      bar.classList.add('sorted');
    } else if (overwriteIdx.includes(i)) {
      bar.classList.add('overwriting');
    } else if (pivotIdx.includes(i)) {
      bar.classList.add('pivot');
    } else if (highlighted.includes(i)) {
      bar.classList.add(opType === 'swap' ? 'swapping' : 'comparing');
    } else {
      bar.classList.add('default');
    }

    barCanvas.appendChild(bar);
  });
}

// ── UPDATE INFO PANEL ────────────────────────────────────────
function updateAlgoInfo() {
  const info = ALGO_INFO[state.currentAlgo];
  infoAlgo.textContent  = info.name;
  infoBest.textContent  = info.best;
  infoAvg.textContent   = info.avg;
  infoWorst.textContent = info.worst;
  infoSpace.textContent = info.space;
  algoDesc.textContent  = info.desc;
}

function updateStepInfo() {
  const total = state.steps.length;
  infoStep.textContent = `${state.stepIndex} / ${total}`;
}

function updateProgress() {
  const total = state.steps.length;
  if (total === 0) {
    progressFill.style.width = '0%';
    progressFill.classList.remove('done');
    return;
  }
  const pct = (state.stepIndex / total) * 100;
  progressFill.style.width = `${pct}%`;
  progressFill.classList.toggle('done', state.stepIndex === total);
}

// ── OPERATION BADGE ──────────────────────────────────────────
function setOpBadge(text, type) {
  opBadge.textContent = text;
  opBadge.className = 'op-badge';
  if (type) opBadge.classList.add(type);
}

// ── RENDER STEP ──────────────────────────────────────────────
/**
 * Applies the visual state for the given step index.
 */
function applyStep(index) {
  if (index < 0 || index > state.steps.length) return;

  if (index === state.steps.length) {
    // All done — mark everything sorted
    renderBars(state.array, [], Array.from({ length: state.array.length }, (_, i) => i), 'sorted');
    setOpBadge('✓ SORTED — COMPLETE', 'done');
    return;
  }

  const step = state.steps[index];
  const { arr, indices, op, pivotIdx = [], overwriteIdx = [], sortedTail = [] } = step;

  renderBars(arr, indices, sortedTail, op, pivotIdx, overwriteIdx);

  const opLabels = {
    compare:   'COMPARING',
    swap:      'SWAPPING',
    overwrite: 'OVERWRITING',
    sorted:    'MARKING SORTED',
  };

  setOpBadge(opLabels[op] || op.toUpperCase(), op);

  // Play sound
  if (state.soundEnabled && op !== 'sorted') {
    const maxVal = Math.max(...arr);
    const freq   = indices.length > 0 ? 150 + (arr[indices[0]] / maxVal) * 600 : 300;
    playTone(freq, op === 'swap' ? 80 : 40);
  }
}

// ── STEP NAVIGATION ──────────────────────────────────────────
function stepForward() {
  if (state.stepIndex >= state.steps.length) return;
  applyStep(state.stepIndex);
  state.stepIndex++;
  updateStepInfo();
  updateProgress();
  updateNavButtons();

  if (state.stepIndex > state.steps.length) {
    stopPlayback();
    setOpBadge('✓ SORTED — COMPLETE', 'done');
  }
}

function stepBackward() {
  if (state.stepIndex <= 0) return;
  state.stepIndex--;
  applyStep(state.stepIndex);
  updateStepInfo();
  updateProgress();
  updateNavButtons();
}

function updateNavButtons() {
  prevBtn.disabled = state.stepIndex === 0;
  nextBtn.disabled = state.stepIndex >= state.steps.length;
}

// ── PLAYBACK ─────────────────────────────────────────────────
function startPlayback() {
  if (state.steps.length === 0) {
    buildSteps();
    if (state.steps.length === 0) return;
  }

  if (state.stepIndex >= state.steps.length) {
    state.stepIndex = 0; // replay from start
  }

  state.isPlaying = true;
  setPlayBtnState(true);
  generateBtn.disabled = true;
  algoBtns.forEach(b => b.disabled = true);

  const delay = SPEED_MAP[state.speed];

  state.playTimer = setInterval(() => {
    if (state.stepIndex >= state.steps.length) {
      stopPlayback();
      // Final frame: show completed
      applyStep(state.steps.length);
      state.stepIndex = state.steps.length;
      updateStepInfo();
      updateProgress();
      updateNavButtons();
      return;
    }
    stepForward();
  }, delay);
}

function stopPlayback() {
  state.isPlaying = false;
  clearInterval(state.playTimer);
  state.playTimer = null;
  setPlayBtnState(false);
  generateBtn.disabled = false;
  algoBtns.forEach(b => b.disabled = false);
}

function togglePlayback() {
  if (state.isPlaying) {
    stopPlayback();
  } else {
    startPlayback();
  }
}

function setPlayBtnState(isPlaying) {
  if (isPlaying) {
    playBtn.classList.add('playing');
    // Pause icon SVG
    playIcon.innerHTML = `<rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect>`;
    playIcon.setAttribute('fill', 'none');
    playIcon.setAttribute('stroke', 'currentColor');
    playIcon.setAttribute('stroke-width', '2');
  } else {
    playBtn.classList.remove('playing');
    // Play icon SVG
    playIcon.innerHTML = `<polygon points="5 3 19 12 5 21 5 3"></polygon>`;
    playIcon.setAttribute('fill', 'currentColor');
    playIcon.removeAttribute('stroke');
  }
}

// ── RESET ────────────────────────────────────────────────────
function resetVisualizer() {
  stopPlayback();
  state.stepIndex = 0;
  renderBars(state.array, [], [], 'default');
  setOpBadge('READY', '');
  updateStepInfo();
  updateProgress();
  updateNavButtons();
}

// ── BUILD STEPS ──────────────────────────────────────────────
/**
 * Generates all steps for the selected algorithm.
 * Steps are built from a COPY of the array so the original is preserved for reset.
 */
function buildSteps() {
  state.steps = [];
  state.stepIndex = 0;

  const arr = [...state.array];

  switch (state.currentAlgo) {
    case 'bubble':    recordBubbleSort(arr);    break;
    case 'selection': recordSelectionSort(arr); break;
    case 'insertion': recordInsertionSort(arr); break;
    case 'merge':     recordMergeSort(arr);     break;
    case 'quick':     recordQuickSort(arr);     break;
  }

  // Update state.array to the sorted result
  if (state.steps.length > 0) {
    state.array = [...state.steps[state.steps.length - 1].arr];
  }

  updateStepInfo();
  updateNavButtons();
}

// Helper: push a step record
function pushStep(arr, indices, op, extra = {}) {
  state.steps.push({
    arr:          [...arr],
    indices:      [...indices],
    op,
    sortedTail:   extra.sortedTail   ? [...extra.sortedTail]   : [],
    pivotIdx:     extra.pivotIdx     ? [...extra.pivotIdx]     : [],
    overwriteIdx: extra.overwriteIdx ? [...extra.overwriteIdx] : [],
  });
}

// ── BUBBLE SORT ──────────────────────────────────────────────
function recordBubbleSort(arr) {
  const n = arr.length;
  const sortedTail = [];

  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < n - i - 1; j++) {
      // Compare step
      pushStep(arr, [j, j + 1], 'compare', { sortedTail });

      if (arr[j] > arr[j + 1]) {
        // Swap step
        [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
        pushStep(arr, [j, j + 1], 'swap', { sortedTail });
      }
    }
    // Mark element as sorted
    sortedTail.unshift(n - 1 - i);
    pushStep(arr, [], 'sorted', { sortedTail });
  }
  sortedTail.unshift(0);
  pushStep(arr, [], 'sorted', { sortedTail });
}

// ── SELECTION SORT ───────────────────────────────────────────
function recordSelectionSort(arr) {
  const n = arr.length;
  const sortedTail = [];

  for (let i = 0; i < n - 1; i++) {
    let minIdx = i;

    for (let j = i + 1; j < n; j++) {
      pushStep(arr, [minIdx, j], 'compare', { sortedTail });

      if (arr[j] < arr[minIdx]) {
        minIdx = j;
      }
    }

    if (minIdx !== i) {
      [arr[i], arr[minIdx]] = [arr[minIdx], arr[i]];
      pushStep(arr, [i, minIdx], 'swap', { sortedTail });
    }

    sortedTail.push(i);
    pushStep(arr, [], 'sorted', { sortedTail });
  }
  sortedTail.push(n - 1);
  pushStep(arr, [], 'sorted', { sortedTail });
}

// ── INSERTION SORT ───────────────────────────────────────────
function recordInsertionSort(arr) {
  const n = arr.length;
  const sortedTail = [0]; // index 0 is trivially sorted

  for (let i = 1; i < n; i++) {
    let j = i;
    while (j > 0) {
      pushStep(arr, [j - 1, j], 'compare', { sortedTail });

      if (arr[j] < arr[j - 1]) {
        [arr[j], arr[j - 1]] = [arr[j - 1], arr[j]];
        pushStep(arr, [j - 1, j], 'swap', { sortedTail });
        j--;
      } else {
        break;
      }
    }
    sortedTail.push(i);
    pushStep(arr, [], 'sorted', { sortedTail });
  }
}

// ── MERGE SORT ───────────────────────────────────────────────
function recordMergeSort(arr) {
  mergeSortHelper(arr, 0, arr.length - 1);
}

function mergeSortHelper(arr, left, right) {
  if (left >= right) return;

  const mid = Math.floor((left + right) / 2);
  mergeSortHelper(arr, left, mid);
  mergeSortHelper(arr, mid + 1, right);
  merge(arr, left, mid, right);
}

function merge(arr, left, mid, right) {
  const leftArr  = arr.slice(left, mid + 1);
  const rightArr = arr.slice(mid + 1, right + 1);
  let i = 0, j = 0, k = left;

  while (i < leftArr.length && j < rightArr.length) {
    // Compare
    pushStep(arr, [left + i, mid + 1 + j], 'compare');

    if (leftArr[i] <= rightArr[j]) {
      arr[k] = leftArr[i]; i++;
    } else {
      arr[k] = rightArr[j]; j++;
    }
    // Overwrite step
    pushStep(arr, [], 'overwrite', { overwriteIdx: [k] });
    k++;
  }

  while (i < leftArr.length) {
    arr[k] = leftArr[i]; i++;
    pushStep(arr, [], 'overwrite', { overwriteIdx: [k] });
    k++;
  }

  while (j < rightArr.length) {
    arr[k] = rightArr[j]; j++;
    pushStep(arr, [], 'overwrite', { overwriteIdx: [k] });
    k++;
  }
}

// ── QUICK SORT ───────────────────────────────────────────────
function recordQuickSort(arr) {
  quickSortHelper(arr, 0, arr.length - 1);
}

function quickSortHelper(arr, low, high) {
  if (low < high) {
    const pivotPos = partition(arr, low, high);
    quickSortHelper(arr, low, pivotPos - 1);
    quickSortHelper(arr, pivotPos + 1, high);
  }
}

function partition(arr, low, high) {
  const pivot = arr[high];
  let i = low - 1;

  for (let j = low; j < high; j++) {
    // Show pivot
    pushStep(arr, [j, high], 'compare', { pivotIdx: [high] });

    if (arr[j] <= pivot) {
      i++;
      if (i !== j) {
        [arr[i], arr[j]] = [arr[j], arr[i]];
        pushStep(arr, [i, j], 'swap', { pivotIdx: [high] });
      }
    }
  }

  [arr[i + 1], arr[high]] = [arr[high], arr[i + 1]];
  pushStep(arr, [i + 1, high], 'swap');
  return i + 1;
}

// ── SOUND ENGINE ─────────────────────────────────────────────
function getAudioContext() {
  if (!state.audioCtx) {
    state.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  return state.audioCtx;
}

function playTone(freq, durationMs) {
  try {
    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationMs / 1000);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + durationMs / 1000);
  } catch (e) {
    // Silently ignore audio errors
  }
}

// ── THEME TOGGLE ─────────────────────────────────────────────
function toggleTheme() {
  const html = document.documentElement;
  const isDark = html.getAttribute('data-theme') === 'dark';
  html.setAttribute('data-theme', isDark ? 'light' : 'dark');
}

// ── SOUND TOGGLE ─────────────────────────────────────────────
function toggleSound() {
  state.soundEnabled = !state.soundEnabled;
  const icon = document.getElementById('soundIcon');
  if (!state.soundEnabled) {
    // Muted icon
    icon.innerHTML = `
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
      <line x1="23" y1="9" x2="17" y2="15"></line>
      <line x1="17" y1="9" x2="23" y2="15"></line>
    `;
  } else {
    icon.innerHTML = `
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
    `;
    // Resume audio context if suspended
    if (state.audioCtx && state.audioCtx.state === 'suspended') {
      state.audioCtx.resume();
    }
  }
  soundToggle.style.color = state.soundEnabled ? 'var(--text-accent)' : '';
}

// ── EVENT BINDING ────────────────────────────────────────────
function bindEvents() {

  // Algorithm selection
  algoBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      algoBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.currentAlgo = btn.dataset.algo;
      updateAlgoInfo();
      resetVisualizer();
      state.steps = [];
      updateStepInfo();
      updateNavButtons();
    });
  });

  // Generate
  generateBtn.addEventListener('click', generateArray);

  // Playback
  playBtn.addEventListener('click', () => {
    if (state.steps.length === 0 || state.stepIndex >= state.steps.length) {
      // Build steps if not yet done or restart
      if (!state.isPlaying) {
        if (state.steps.length === 0) buildSteps();
        else state.stepIndex = 0;
        updateStepInfo();
        updateProgress();
        updateNavButtons();
      }
    }
    togglePlayback();
  });

  nextBtn.addEventListener('click', () => {
    if (state.steps.length === 0) buildSteps();
    stepForward();
  });

  prevBtn.addEventListener('click', stepBackward);
  resetBtn.addEventListener('click', resetVisualizer);

  // Size slider
  arraySizeSlider.addEventListener('input', () => {
    state.arraySize = parseInt(arraySizeSlider.value);
    sizeVal.textContent = state.arraySize;
    generateArray();
  });

  // Speed slider
  speedSlider.addEventListener('input', () => {
    state.speed = parseInt(speedSlider.value);
    speedVal.textContent = SPEED_LABELS[state.speed];

    // If playing, restart with new speed
    if (state.isPlaying) {
      clearInterval(state.playTimer);
      const delay = SPEED_MAP[state.speed];
      state.playTimer = setInterval(() => {
        if (state.stepIndex >= state.steps.length) {
          stopPlayback();
          applyStep(state.steps.length);
          state.stepIndex = state.steps.length;
          updateStepInfo();
          updateProgress();
          updateNavButtons();
          return;
        }
        stepForward();
      }, delay);
    }
  });

  themeToggle.addEventListener('click', toggleTheme);
  soundToggle.addEventListener('click', toggleSound);

  // Rebuild bars on window resize
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      renderBars(state.array, [], [], 'default');
    }, 150);
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    switch (e.key) {
      case ' ':
      case 'k':
        e.preventDefault();
        playBtn.click();
        break;
      case 'ArrowRight':
      case 'l':
        if (!nextBtn.disabled) nextBtn.click();
        break;
      case 'ArrowLeft':
      case 'j':
        if (!prevBtn.disabled) prevBtn.click();
        break;
      case 'r':
      case 'R':
        resetBtn.click();
        break;
      case 'g':
      case 'G':
        if (!generateBtn.disabled) generateBtn.click();
        break;
    }
  });
}

// ── START ────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  init();
});