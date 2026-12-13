const CONFIG = {
  canvas: null,
  ctx: null,
  width: 0,
  height: 0,
  score: 0,
  highScore: 0,
  gameActive: false,
  gameOver: false,
  castLine: false,
  reelActive: false,
  lineAngle: 0,
  lineLength: 0,
  bobberPosition: { x: 0, y: 0 },
  castDirection: { x: 0, y: -1 },
  fish: [],
  castCooldown: 0,
  reelActive: false,
  reelProgress: 0,
  timerEnd: 0,
  timerRunning: true,
  secondsElapsed: 0
};

const FISH_TYPES = [
  { name: "Small Fish", points: 10, size: 12, color: "#3498db", speed: 2.5 },
  { name: "Medium Fish", points: 25, size: 20, color: "#2ecc71", speed: 2 },
  { name: "Large Fish", points: 50, size: 30, color: "#e74c3c", speed: 1.5 },
  { name: "Golden Fish", points: 100, size: 35, color: "#f1c40f", speed: 1.2 }
];

function initGame() {
  CONFIG.canvas = document.getElementById('gameCanvas');
  CONFIG.ctx = CONFIG.canvas.getContext('2d');
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  document.getElementById('startMenu').style.display = 'none';
  CONFIG.gameActive = true;
  CONFIG.score = 0;
  CONFIG.gameOver = false;
  CONFIG.castLine = false;
  CONFIG.reelActive = false;
  CONFIG.reelProgress = 0;
  CONFIG.castCooldown = 0;
  CONFIG.bitePending = false;
  CONFIG.biteFish = null;
  CONFIG.particles = [];
  CONFIG.splashParticles = [];
  
  // High score from localStorage
  const stored = localStorage.getItem('fishingHighScore');
  CONFIG.highScore = stored !== null ? parseInt(stored, 10) : 0;
  document.getElementById('highScore').innerText = 'High Score: ' + CONFIG.highScore;
  
  // Timer (180 seconds = 3 min)
  CONFIG.timerEnd = Date.now() + 180 * 1000;
  CONFIG.secondsElapsed = 0;
  CONFIG.timerRunning = true;
  if (CONFIG.timerInterval) clearInterval(CONFIG.timerInterval);
  CONFIG.timerInterval = setInterval(updateTimerDisplay, 1000);
  
  // Show timer & score UI
  document.getElementById('timer').style.display = 'block';
  document.getElementById('score').innerText = 'Score: 0';
  
  // Spawn fish & event listeners
  CONFIG.fish = [];
  CONFIG.caughtFish = [];
  spawnFish();
  setupEventListeners();
  
  // Hide overlays
  document.getElementById('catchOverlay').style.display = 'none';
  document.getElementById('gameOverOverlay').style.display = 'none';
  
  // Start the main loop
  requestAnimationFrame(gameLoop);
}

function resizeCanvas() {
  CONFIG.width = window.innerWidth;
  CONFIG.height = window.innerHeight;
  CONFIG.canvas.width = CONFIG.width;
  CONFIG.canvas.height = CONFIG.height;
}

function spawnFish() {
  CONFIG.fish = [];
  const fishCount = 5 + Math.floor(Math.random() * 3);
  for (let i = 0; i < fishCount; i++) {
    const fishType = FISH_TYPES[Math.floor(Math.random() * FISH_TYPES.length)];
    const x = CONFIG.width + Math.random() * CONFIG.width;
    const y = 80 + Math.random() * (CONFIG.height - 160);
    const speed = fishType.speed + Math.random() * 0.5;
    CONFIG.fish.push({
      x: x, y: y,
      width: fishType.size,
      height: fishType.size,
      points: fishType.points,
      color: fishType.color,
      speed: speed,
      angle: Math.random() * Math.PI * 2,
      wobble: Math.random() * Math.PI * 2,
      type: fishType
    });
  }
}

function setupEventListeners() {
  CONFIG.canvas.addEventListener('click', function(e) {
    if (!CONFIG.castLine && CONFIG.castCooldown <= 0) {
      castLine(e);
    }
  });
  CONFIG.canvas.addEventListener('mousemove', function(e) {
    if (!CONFIG.castLine) {
      const rect = CONFIG.canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      const centerX = CONFIG.width / 2;
      const centerY = CONFIG.height / 2;
      CONFIG.castDirection = { x: mouseX - centerX, y: mouseY - centerY };
      const dirLen = Math.sqrt(CONFIG.castDirection.x ** 2 + CONFIG.castDirection.y ** 2);
      CONFIG.castDirection = { x: CONFIG.castDirection.x / dirLen, y: CONFIG.castDirection.y / dirLen };
    }
  });
}

function castLine(e) {
  CONFIG.castLine = true;
  CONFIG.reelActive = false;
  const castPower = 1 + Math.random() * 0.5;
  CONFIG.bobberPosition = {
    x: CONFIG.width / 2 + CONFIG.castDirection.x * CONFIG.width * 0.6 * castPower,
    y: CONFIG.height / 2 + CONFIG.castDirection.y * CONFIG.height * 0.4 * castPower
  };
  CONFIG.lineLength = Math.sqrt(
    (CONFIG.bobberPosition.x - CONFIG.width / 2) ** 2 +
    (CONFIG.bobberPosition.y - CONFIG.height / 2) ** 2
  );
  CONFIG.castCooldown = 1.5;
  animateCast();
}

function animateCast() {
  if (!CONFIG.castLine) return;
  CONFIG.lineLength -= 15;
  if (CONFIG.lineLength > 0) {
    CONFIG.bobberPosition.x = CONFIG.width / 2 + CONFIG.castDirection.x * CONFIG.lineLength;
    CONFIG.bobberPosition.y = CONFIG.height / 2 + CONFIG.castDirection.y * CONFIG.lineLength;
    requestAnimationFrame(animateCast);
  } else {
    CONFIG.castLine = false;
    CONFIG.reelActive = true;
  }
}

function checkCatch() {
  if (!CONFIG.castLine && CONFIG.reelActive) {
    CONFIG.fish.forEach((fish, index) => {
      const dx = fish.x - CONFIG.bobberPosition.x;
      const dy = fish.y - CONFIG.bobberPosition.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (distance < fish.width / 2 + 15) {
        CONFIG.score += fish.points;
        document.getElementById('score').innerText = 'Score: ' + CONFIG.score;
        if (CONFIG.score > CONFIG.highScore) {
          CONFIG.highScore = CONFIG.score;
          localStorage.setItem('fishingHighScore', CONFIG.highScore);
          document.getElementById('highScore').innerText = 'High Score: ' + CONFIG.highScore;
        }
        CONFIG.fish.splice(index, 1);
      }
    });
  }
}

function updateTimerDisplay() {
  CONFIG.secondsElapsed++;
  const remaining = CONFIG.timerEnd - Date.now();
  const mins = Math.max(0, Math.floor(remaining / 60000));
  const secs = Math.max(0, Math.floor((remaining % 60000) / 1000));
  if (UI.timerEl) {
    UI.timerEl.innerText = 'Time: ' + mins + ':' + (secs < 10 ? '0' : '') + secs;
  }
  if (remaining <= 0) {
    CONFIG.timerRunning = false;
    clearInterval(CONFIG.timerInterval);
    gameOver();
  }
}

function gameLoop() {
  if (!CONFIG.gameActive || CONFIG.gameOver) return;
  CONFIG.ctx.fillStyle = '#2c3e50';
  CONFIG.ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  CONFIG.fish.forEach((fish, index) => {
    fish.x -= fish.speed;
    fish.wobble += 0.3;
    fish.angle += 0.1;
    if (fish.x < -fish.width) {
      fish.x = CONFIG.width + Math.random() * CONFIG.width;
      fish.y = 80 + Math.random() * (CONFIG.height - 160);
    }
    CONFIG.ctx.save();
    CONFIG.ctx.translate(fish.x, fish.y);
    CONFIG.ctx.rotate(fish.angle);
    CONFIG.ctx.fillStyle = fish.color;
    CONFIG.ctx.beginPath();
    CONFIG.ctx.ellipse(0, 0, fish.width / 2, fish.height / 2, 0, 0, Math.PI * 2);
    CONFIG.ctx.fill();
    CONFIG.ctx.fillStyle = '#2c3e50';
    CONFIG.ctx.beginPath();
    CONFIG.ctx.ellipse(fish.width / 3, 0, 3, 5, 0, 0, Math.PI * 2);
    CONFIG.ctx.fill();
    CONFIG.ctx.restore();
  });
  if (CONFIG.castLine || CONFIG.reelActive) {
    CONFIG.ctx.save();
    CONFIG.ctx.strokeStyle = '#e67e22';
    CONFIG.ctx.lineWidth = 4;
    CONFIG.ctx.lineCap = 'round';
    CONFIG.ctx.beginPath();
    CONFIG.ctx.moveTo(CONFIG.width / 2, CONFIG.height / 2);
    if (CONFIG.castLine) {
      CONFIG.ctx.lineTo(CONFIG.bobberPosition.x, CONFIG.bobberPosition.y);
    } else {
      const progress = CONFIG.reelProgress / 100;
      const lineX = CONFIG.width / 2 + CONFIG.castDirection.x * (CONFIG.lineLength * (1 - progress));
      const lineY = CONFIG.height / 2 + CONFIG.castDirection.y * (CONFIG.lineLength * (1 - progress));
      CONFIG.ctx.lineTo(lineX, lineY);
    }
    CONFIG.ctx.stroke();
    CONFIG.ctx.restore();
  }
  CONFIG.ctx.fillStyle = '#f1c40f';
  CONFIG.ctx.beginPath();
  CONFIG.ctx.arc(CONFIG.bobberPosition.x, CONFIG.bobberPosition.y, 8, 0, Math.PI * 2);
  CONFIG.ctx.fill();
  CONFIG.ctx.fillStyle = '#2c3e50';
  CONFIG.ctx.beginPath();
  CONFIG.ctx.arc(CONFIG.bobberPosition.x - 3, CONFIG.bobberPosition.y - 3, 3, 0, Math.PI * 2);
  CONFIG.ctx.arc(CONFIG.bobberPosition.x + 3, CONFIG.bobberPosition.y - 3, 3, 0, Math.PI * 2);
  CONFIG.ctx.arc(CONFIG.bobberPosition.x, CONFIG.bobberPosition.y + 3, 3, 0, Math.PI * 2);
  CONFIG.ctx.fill();
  checkCatch();
  if (CONFIG.castCooldown > 0) {
    CONFIG.castCooldown -= 1 / 60;
    if (CONFIG.castCooldown <= 0) CONFIG.castCooldown = 0;
  }
  if (CONFIG.fish.length < 3) spawnFish();
  requestAnimationFrame(gameLoop);
}

document.getElementById('startBtn').addEventListener('click', initGame);

// ---- Game Over ----
function gameOver() {
  CONFIG.gameActive = false;
  CONFIG.timerRunning = false;
  if (CONFIG.score > CONFIG.highScore) {
    CONFIG.highScore = CONFIG.score;
    localStorage.setItem('fishingHighScore', CONFIG.highScore);
    document.getElementById('highScore').innerText = 'High Score: ' + CONFIG.highScore;
  }
  document.getElementById('gameOverOverlay').style.display = 'block';
  document.getElementById('finalScore').innerText = CONFIG.score;
}

// ---- Catch Feedback ----
function showCatchFeedback(fish) {
  const overlay = document.getElementById('catchOverlay');
  if (!overlay) return;
  overlay.innerHTML = 'Catch! +' + fish.points + ' points';
  overlay.style.display = 'block';
  setTimeout(() => { overlay.style.display = 'none'; }, 1500);
}

// ---- Reel Progress Update ----
function updateReelProgress() {
  if (CONFIG.reelActive && CONFIG.reelProgress < 100) {
    CONFIG.reelProgress += 5;
    const bar = document.getElementById('reelProgress');
    if (bar) bar.value = CONFIG.reelProgress;
  }
}

// ---- Restart Game ----
function restartGame() {
  document.getElementById('startMenu').style.display = 'block';
  document.getElementById('gameContainer').style.display = 'none';
  document.getElementById('timer').style.display = 'none';
  document.getElementById('catchOverlay').style.display = 'none';
  document.getElementById('gameOverOverlay').style.display = 'none';
  CONFIG.gameActive = false;
  if (CONFIG.timerInterval) clearInterval(CONFIG.timerInterval);
}
