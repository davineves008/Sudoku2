// ---------- Puzzle generation ----------
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function isValid(grid, pos, n) {
  const r = Math.floor(pos / 9), c = pos % 9;
  for (let i = 0; i < 9; i++) {
    if (grid[r * 9 + i] === n || grid[i * 9 + c] === n) return false;
  }
  const br = r - (r % 3), bc = c - (c % 3);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++)
      if (grid[(br + i) * 9 + bc + j] === n) return false;
  return true;
}

function fill(grid) {
  const pos = grid.indexOf(0);
  if (pos === -1) return true;
  for (const n of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])) {
    if (isValid(grid, pos, n)) {
      grid[pos] = n;
      if (fill(grid)) return true;
      grid[pos] = 0;
    }
  }
  return false;
}

function newPuzzle(blanks = 45) {
  const solution = Array(81).fill(0);
  fill(solution);
  const puzzle = solution.slice();
  shuffle([...Array(81).keys()]).slice(0, blanks).forEach(i => (puzzle[i] = 0));
  return { solution, puzzle };
}

// ---------- State ----------
let solution, puzzle, current, selected = null;
let seconds = 0, timerId = null;

const $ = id => document.getElementById(id);
const boardEl = $("board");

// ---------- Screens ----------
function show(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  $(id).classList.add("active");
}

// ---------- Timer ----------
function fmt(s) {
  return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
}
function startTimer() {
  stopTimer();
  timerId = setInterval(() => { seconds++; $("timer").textContent = fmt(seconds); }, 1000);
}
function stopTimer() { clearInterval(timerId); timerId = null; }

// ---------- Game ----------
function startGame() {
  ({ solution, puzzle } = newPuzzle());
  current = puzzle.slice();
  selected = null;
  seconds = 0;
  $("timer").textContent = "00:00";
  $("overlay").classList.add("hidden");
  buildBoard();
  render();
  show("game");
  startTimer();
}

function buildBoard() {
  boardEl.innerHTML = "";
  for (let i = 0; i < 81; i++) {
    const d = document.createElement("div");
    d.className = "cell";
    d.tabIndex = 0;
    d.setAttribute("role", "gridcell");
    d.addEventListener("click", () => select(i));
    boardEl.appendChild(d);
  }
}

function select(i) { selected = i; render(); }

function hasConflict(i) {
  const v = current[i];
  if (!v) return false;
  current[i] = 0;
  const ok = isValid(current, i, v);
  current[i] = v;
  return !ok;
}

function render() {
  const cells = boardEl.children;
  for (let i = 0; i < 81; i++) {
    const el = cells[i];
    el.textContent = current[i] || "";
    el.className = "cell";
    if (puzzle[i]) el.classList.add("given");
    if (i === selected) el.classList.add("sel");
    if (!puzzle[i] && hasConflict(i)) el.classList.add("err");
  }
  updatePad();
}

function place(n) {
  if (selected === null || puzzle[selected]) return;
  current[selected] = n;
  render();
  checkWin();
}

function checkWin() {
  if (current.every((v, i) => v === solution[i])) {
    stopTimer();
    $("overlay-title").textContent = "Solved!";
    $("overlay-text").textContent = "Time: " + fmt(seconds);
    $("btn-resume").style.display = "none";
    $("overlay").classList.remove("hidden");
  }
}

// ---------- Number pad ----------
function buildPad() {
  const pad = $("pad");
  for (let n = 1; n <= 9; n++) {
    const b = document.createElement("button");
    b.textContent = n;
    b.dataset.n = n;
    b.addEventListener("click", () => place(n));
    pad.appendChild(b);
  }
}

function updatePad() {
  const counts = Array(10).fill(0);
  current.forEach(v => counts[v]++);
  document.querySelectorAll("#pad button[data-n]").forEach(b => {
    b.disabled = counts[b.dataset.n] >= 9;
  });
}

// ---------- Pause ----------
function pause() {
  stopTimer();
  $("overlay-title").textContent = "Paused";
  $("overlay-text").textContent = "Time: " + fmt(seconds);
  $("btn-resume").style.display = "";
  $("overlay").classList.remove("hidden");
}
function resume() {
  $("overlay").classList.add("hidden");
  startTimer();
}

// ---------- Events ----------
$("btn-start").onclick = startGame;
$("btn-how").onclick = () => show("how");
$("btn-how-start").onclick = startGame;
$("btn-how-back").onclick = () => show("menu");
$("btn-pause").onclick = pause;
$("btn-erase").onclick = () => place(0);
$("btn-resume").onclick = resume;
$("btn-new").onclick = startGame;
$("btn-quit").onclick = () => { stopTimer(); show("menu"); };

document.addEventListener("keydown", e => {
  if (!$("game").classList.contains("active") || !$("overlay").classList.contains("hidden")) return;
  if (e.key >= "1" && e.key <= "9") place(Number(e.key));
  else if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") place(0);
  else if (selected !== null) {
    const r = Math.floor(selected / 9), c = selected % 9;
    if (e.key === "ArrowUp" && r > 0) select(selected - 9);
    if (e.key === "ArrowDown" && r < 8) select(selected + 9);
    if (e.key === "ArrowLeft" && c > 0) select(selected - 1);
    if (e.key === "ArrowRight" && c < 8) select(selected + 1);
  }
});

buildPad();