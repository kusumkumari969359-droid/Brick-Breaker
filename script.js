// Brick Breaker — plain HTML5 Canvas + JS, no libraries, no server needed.

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

// Fixed internal resolution; CSS scales it to fit the screen (see style.css: width:100%).
const WIDTH = 400;
const HEIGHT = 600;
canvas.width = WIDTH;
canvas.height = HEIGHT;

const scoreEl = document.getElementById("score");
const levelEl = document.getElementById("level");
const livesEl = document.getElementById("lives");
const pauseBtn = document.getElementById("pauseBtn");
const overlay = document.getElementById("overlay");
const startBtn = document.getElementById("startBtn");
const gameOverOverlay = document.getElementById("gameOverOverlay");
const gameOverTitle = document.getElementById("gameOverTitle");
const finalScore = document.getElementById("finalScore");
const restartBtn = document.getElementById("restartBtn");

const PADDLE_WIDTH = 80;
const PADDLE_HEIGHT = 12;
const BALL_RADIUS = 7;
const BRICK_ROWS_BASE = 4;
const BRICK_COLS = 7;
const BRICK_HEIGHT = 20;
const BRICK_GAP = 4;
const BRICK_TOP_OFFSET = 50;

const COLORS = ["#ff6b6b", "#feca57", "#48dbfb", "#1dd1a1", "#a06bff", "#ff9ff3"];

let paddle, ball, bricks, score, level, lives, running, paused, animationId;

function initGame() {
  score = 0;
  level = 1;
  lives = 3;
  updateHUD();
  setupLevel();
}

function setupLevel() {
  paddle = { x: WIDTH / 2 - PADDLE_WIDTH / 2, y: HEIGHT - 30, w: PADDLE_WIDTH, h: PADDLE_HEIGHT };
  resetBall();
  buildBricks();
}

function resetBall() {
  const speed = 3 + (level - 1) * 0.5;
  ball = {
    x: WIDTH / 2,
    y: HEIGHT - 50,
    r: BALL_RADIUS,
    dx: speed * (Math.random() > 0.5 ? 1 : -1),
    dy: -speed,
  };
}

function buildBricks() {
  bricks = [];
  const rows = Math.min(BRICK_ROWS_BASE + level - 1, 8);
  const brickWidth = (WIDTH - BRICK_GAP * (BRICK_COLS + 1)) / BRICK_COLS;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < BRICK_COLS; c++) {
      bricks.push({
        x: BRICK_GAP + c * (brickWidth + BRICK_GAP),
        y: BRICK_TOP_OFFSET + r * (BRICK_HEIGHT + BRICK_GAP),
        w: brickWidth,
        h: BRICK_HEIGHT,
        alive: true,
        color: COLORS[r % COLORS.length],
        points: (rows - r) * 5,
      });
    }
  }
}

function updateHUD() {
  scoreEl.textContent = score;
  levelEl.textContent = level;
  livesEl.textContent = lives;
}

// --- Controls ---
function movePaddleTo(clientX) {
  const rect = canvas.getBoundingClientRect();
  const scale = WIDTH / rect.width;
  const x = (clientX - rect.left) * scale;
  paddle.x = Math.max(0, Math.min(WIDTH - paddle.w, x - paddle.w / 2));
}

canvas.addEventListener("mousemove", (e) => {
  if (running && !paused) movePaddleTo(e.clientX);
});

canvas.addEventListener(
  "touchmove",
  (e) => {
    if (running && !paused && e.touches[0]) movePaddleTo(e.touches[0].clientX);
    e.preventDefault();
  },
  { passive: false }
);

const keys = {};
window.addEventListener("keydown", (e) => (keys[e.key] = true));
window.addEventListener("keyup", (e) => (keys[e.key] = false));

function handleKeyboard() {
  const speed = 6;
  if (keys["ArrowLeft"]) paddle.x = Math.max(0, paddle.x - speed);
  if (keys["ArrowRight"]) paddle.x = Math.min(WIDTH - paddle.w, paddle.x + speed);
}

// --- Game loop ---
function update() {
  handleKeyboard();

  ball.x += ball.dx;
  ball.y += ball.dy;

  if (ball.x - ball.r < 0 || ball.x + ball.r > WIDTH) ball.dx *= -1;
  if (ball.y - ball.r < 0) ball.dy *= -1;

  // Paddle collision
  if (
    ball.y + ball.r >= paddle.y &&
    ball.y + ball.r <= paddle.y + paddle.h &&
    ball.x >= paddle.x &&
    ball.x <= paddle.x + paddle.w &&
    ball.dy > 0
  ) {
    const hitPos = (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2); // -1..1
    const speed = Math.hypot(ball.dx, ball.dy);
    ball.dx = hitPos * speed;
    ball.dy = -Math.abs(ball.dy);
  }

  // Brick collisions
  for (const b of bricks) {
    if (!b.alive) continue;
    if (ball.x + ball.r > b.x && ball.x - ball.r < b.x + b.w && ball.y + ball.r > b.y && ball.y - ball.r < b.y + b.h) {
      b.alive = false;
      ball.dy *= -1;
      score += b.points;
      updateHUD();
      break;
    }
  }

  // Ball lost
  if (ball.y - ball.r > HEIGHT) {
    lives--;
    updateHUD();
    if (lives <= 0) {
      endGame(false);
      return;
    }
    resetBall();
  }

  // Level cleared
  if (bricks.every((b) => !b.alive)) {
    level++;
    updateHUD();
    setupLevel();
  }
}

function draw() {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);

  // Bricks
  for (const b of bricks) {
    if (!b.alive) continue;
    ctx.fillStyle = b.color;
    roundRect(b.x, b.y, b.w, b.h, 4);
  }

  // Paddle
  ctx.fillStyle = "#ffffff";
  roundRect(paddle.x, paddle.y, paddle.w, paddle.h, 6);

  // Ball
  ctx.beginPath();
  ctx.fillStyle = "#ffffff";
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fill();
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}

function loop() {
  if (!running || paused) return;
  update();
  draw();
  animationId = requestAnimationFrame(loop);
}

function startGame() {
  overlay.classList.add("hidden");
  gameOverOverlay.classList.add("hidden");
  running = true;
  paused = false;
  initGame();
  draw();
  animationId = requestAnimationFrame(loop);
}

function endGame(won) {
  running = false;
  cancelAnimationFrame(animationId);
  gameOverTitle.textContent = won ? "You Win!" : "Game Over";
  finalScore.textContent = `Score: ${score} — Level ${level}`;
  gameOverOverlay.classList.remove("hidden");
}

pauseBtn.addEventListener("click", () => {
  if (!running) return;
  paused = !paused;
  pauseBtn.textContent = paused ? "▶" : "⏸";
  if (!paused) {
    animationId = requestAnimationFrame(loop);
  }
});

startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", startGame);

// Initial static frame before the player starts
paddle = { x: WIDTH / 2 - PADDLE_WIDTH / 2, y: HEIGHT - 30, w: PADDLE_WIDTH, h: PADDLE_HEIGHT };
ball = { x: WIDTH / 2, y: HEIGHT - 50, r: BALL_RADIUS, dx: 0, dy: 0 };
level = 1;
buildBricks();
draw();
