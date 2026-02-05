const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const nextCanvas = document.getElementById("next");
const nextCtx = nextCanvas.getContext("2d");

const scoreEl = document.getElementById("score");
const levelEl = document.getElementById("level");
const linesEl = document.getElementById("lines");
const statusEl = document.getElementById("status");
const startBtn = document.getElementById("startBtn");

const PIECES = [
  [[1, 1, 1, 1]],
  [[1, 0, 0], [1, 1, 1]],
  [[0, 0, 1], [1, 1, 1]],
  [[1, 1], [1, 1]],
  [[0, 1, 1], [1, 1, 0]],
  [[0, 1, 0], [1, 1, 1]],
  [[1, 1, 0], [0, 1, 1]]
];

const COLORS = [
  "#5ad0ff", "#ff8fc8", "#ffc86d", "#b7ff7f", "#6bf0d8", "#e0a9ff", "#ff7f7f"
];

let board;
let piece;
let nextPiece;
let dropCounter;
let lastTime;
let running;
let score;
let level;
let lines;

function createBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

function createPiece() {
  const idx = Math.floor(Math.random() * PIECES.length);
  return {
    shape: PIECES[idx].map(r => [...r]),
    color: COLORS[idx],
    x: Math.floor(COLS / 2) - 1,
    y: 0
  };
}

function collide(test = piece) {
  return test.shape.some((row, y) => row.some((value, x) => {
    if (!value) return false;
    const nx = x + test.x;
    const ny = y + test.y;
    return ny >= ROWS || nx < 0 || nx >= COLS || (ny >= 0 && board[ny][nx]);
  }));
}

function merge() {
  piece.shape.forEach((row, y) => row.forEach((value, x) => {
    if (value) board[piece.y + y][piece.x + x] = piece.color;
  }));
}

function clearLines() {
  let cleared = 0;
  for (let y = ROWS - 1; y >= 0; y--) {
    if (board[y].every(Boolean)) {
      board.splice(y, 1);
      board.unshift(Array(COLS).fill(0));
      cleared++;
      y++;
    }
  }
  if (cleared) {
    lines += cleared;
    score += [0, 100, 300, 500, 800][cleared] * level;
    level = Math.floor(lines / 10) + 1;
  }
}

function rotate(dir) {
  const rotated = piece.shape[0].map((_, i) => piece.shape.map(r => r[i]));
  if (dir < 0) rotated.reverse();
  else rotated.forEach(r => r.reverse());

  const old = piece.shape;
  piece.shape = rotated;
  const oldX = piece.x;
  let offset = 1;
  while (collide()) {
    piece.x += offset;
    offset = -(offset + (offset > 0 ? 1 : -1));
    if (Math.abs(offset) > piece.shape[0].length) {
      piece.shape = old;
      piece.x = oldX;
      return;
    }
  }
}

function spawnPiece() {
  piece = nextPiece || createPiece();
  piece.x = Math.floor(COLS / 2) - Math.ceil(piece.shape[0].length / 2);
  piece.y = 0;
  nextPiece = createPiece();
  if (collide()) {
    running = false;
    statusEl.textContent = "Fim da missão. Aperte iniciar para jogar novamente.";
  }
}

function drop() {
  piece.y++;
  if (collide()) {
    piece.y--;
    merge();
    clearLines();
    spawnPiece();
  }
  dropCounter = 0;
}

function hardDrop() {
  while (!collide()) piece.y++;
  piece.y--;
  merge();
  clearLines();
  spawnPiece();
  dropCounter = 0;
}

function drawBlock(cx, cy, color, gctx = ctx, size = BLOCK) {
  gctx.fillStyle = color;
  gctx.fillRect(cx * size, cy * size, size, size);
  gctx.strokeStyle = "#ffffff22";
  gctx.strokeRect(cx * size, cy * size, size, size);
}

function drawBoard() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      ctx.strokeStyle = "#1f2b5f";
      ctx.strokeRect(x * BLOCK, y * BLOCK, BLOCK, BLOCK);
      if (board[y][x]) drawBlock(x, y, board[y][x]);
    }
  }

  piece.shape.forEach((row, y) => row.forEach((v, x) => {
    if (v) drawBlock(piece.x + x, piece.y + y, piece.color);
  }));
}

function drawNext() {
  nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  const s = 30;
  const ox = Math.floor((nextCanvas.width - nextPiece.shape[0].length * s) / 2);
  const oy = Math.floor((nextCanvas.height - nextPiece.shape.length * s) / 2);
  nextPiece.shape.forEach((row, y) => row.forEach((v, x) => {
    if (!v) return;
    nextCtx.fillStyle = nextPiece.color;
    nextCtx.fillRect(ox + x * s, oy + y * s, s, s);
    nextCtx.strokeStyle = "#ffffff22";
    nextCtx.strokeRect(ox + x * s, oy + y * s, s, s);
  }));
}

function updateUI() {
  scoreEl.textContent = score;
  levelEl.textContent = level;
  linesEl.textContent = lines;
}

function update(time = 0) {
  if (!running) {
    drawBoard();
    drawNext();
    updateUI();
    return;
  }

  const delta = time - lastTime;
  lastTime = time;
  dropCounter += delta;

  const interval = Math.max(100, 800 - (level - 1) * 65);
  if (dropCounter > interval) drop();

  drawBoard();
  drawNext();
  updateUI();
  requestAnimationFrame(update);
}

function startGame() {
  board = createBoard();
  score = 0;
  level = 1;
  lines = 0;
  dropCounter = 0;
  lastTime = 0;
  running = true;
  nextPiece = createPiece();
  spawnPiece();
  statusEl.textContent = "Missão ativa: alinhe blocos para limpar linhas.";
  update();
}

startBtn.addEventListener("click", startGame);

document.addEventListener("keydown", (e) => {
  if (!running) return;

  if (e.key === "ArrowLeft") {
    piece.x--;
    if (collide()) piece.x++;
  } else if (e.key === "ArrowRight") {
    piece.x++;
    if (collide()) piece.x--;
  } else if (e.key === "ArrowDown") {
    drop();
  } else if (e.key.toLowerCase() === "z") {
    rotate(-1);
  } else if (e.key.toLowerCase() === "x" || e.key === "ArrowUp") {
    rotate(1);
  } else if (e.key === " ") {
    hardDrop();
  }
});

board = createBoard();
nextPiece = createPiece();
piece = createPiece();
drawBoard();
drawNext();
