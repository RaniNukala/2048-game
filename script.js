const SIZE = 4;
let board = [];
let score = 0;
let best = Number(localStorage.getItem("best2048") || 0);
let won = false;

const gridEl = document.getElementById("grid");
const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const overlayEl = document.getElementById("overlay");
const overlayMsgEl = document.getElementById("overlay-message");

function initGame() {
  board = Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
  score = 0;
  won = false;
  overlayEl.classList.add("hidden");
  addRandomTile();
  addRandomTile();
  render();
}

function addRandomTile() {
  const empty = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[r][c] === 0) empty.push({ r, c });
    }
  }
  if (empty.length === 0) return;
  const { r, c } = empty[Math.floor(Math.random() * empty.length)];
  board[r][c] = Math.random() < 0.9 ? 2 : 4;
}

function render() {
  gridEl.innerHTML = "";
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const val = board[r][c];
      const cell = document.createElement("div");
      cell.className = "cell";
      if (val > 0) {
        cell.textContent = val;
        cell.classList.add(val <= 2048 ? `tile-${val}` : "tile-super");
      }
      gridEl.appendChild(cell);
    }
  }
  scoreEl.textContent = score;
  if (score > best) {
    best = score;
    localStorage.setItem("best2048", best);
  }
  bestEl.textContent = best;
}

function slideAndMerge(row) {
  let arr = row.filter((v) => v !== 0);
  for (let i = 0; i < arr.length - 1; i++) {
    if (arr[i] === arr[i + 1]) {
      arr[i] *= 2;
      score += arr[i];
      if (arr[i] === 2048 && !won) {
        won = true;
        showOverlay("You Win!");
      }
      arr[i + 1] = 0;
    }
  }
  arr = arr.filter((v) => v !== 0);
  while (arr.length < SIZE) arr.push(0);
  return arr;
}

function rotateClockwise(matrix) {
  return matrix[0].map((_, idx) => matrix.map((row) => row[idx]).reverse());
}

function move(direction) {
  // 0: left, 1: up, 2: right, 3: down
  let rotated = board.map((r) => [...r]);
  for (let i = 0; i < direction; i++) rotated = rotateClockwise(rotated);

  let moved = false;
  const next = rotated.map((row) => {
    const merged = slideAndMerge(row);
    if (merged.some((val, idx) => val !== row[idx])) moved = true;
    return merged;
  });

  for (let i = 0; i < (4 - direction) % 4; i++) {
    rotated = rotateClockwise(next);
  }
  if (direction === 0) rotated = next;

  if (moved) {
    board = rotated;
    addRandomTile();
    render();
    if (isGameOver()) showOverlay("Game Over!");
  }
}

function isGameOver() {
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[r][c] === 0) return false;
      if (c < SIZE - 1 && board[r][c] === board[r][c + 1]) return false;
      if (r < SIZE - 1 && board[r][c] === board[r + 1][c]) return false;
    }
  }
  return true;
}

function showOverlay(msg) {
  overlayMsgEl.textContent = msg;
  overlayEl.classList.remove("hidden");
}

document.addEventListener("keydown", (e) => {
  const map = { ArrowLeft: 0, ArrowDown: 1, ArrowRight: 2, ArrowUp: 3 };
  if (e.key in map) {
    e.preventDefault();
    move(map[e.key]);
  }
});

let touchStartX = 0;
let touchStartY = 0;
gridEl.addEventListener("touchstart", (e) => {
  touchStartX = e.touches[0].clientX;
  touchStartY = e.touches[0].clientY;
});

gridEl.addEventListener("touchend", (e) => {
  const dx = e.changedTouches[0].clientX - touchStartX;
  const dy = e.changedTouches[0].clientY - touchStartY;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return;
  if (Math.abs(dx) > Math.abs(dy)) {
    move(dx > 0 ? 2 : 0);
  } else {
    move(dy > 0 ? 1 : 3);
  }
});

document.getElementById("new-game").addEventListener("click", initGame);
document.getElementById("try-again").addEventListener("click", initGame);

initGame();
