// 🦄 PARTY MODE 🦄
// Everything in this file is decoration: confetti, the bouncing title,
// the floating emoji and the clickable unicorns. The CRUD code in
// client.js only ever calls one thing from here: celebrate().

// People who ask their computer for less motion get a calm page:
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;


// - - - CONFETTI - - - - - - - - - - - - - - - - - - - - - - - - - - -

const confettiCanvas = document.getElementById('confettiCanvas');
const confettiPen = confettiCanvas.getContext('2d');

const CONFETTI_COLORS = ['#ff3b6b', '#ff9f1c', '#ffe14d', '#2ee59d', '#34b3ff', '#a66bff', '#ff6bd6'];
const CONFETTI_AMOUNTS = { small: 35, medium: 110, big: 260 };
const GRAVITY = 0.35;

let confettiPieces = [];
let confettiIsRunning = false;
let lastFrameTime = 0;

// Keep the canvas the same size as the window (and sharp on retina screens):
function resizeConfettiCanvas() {
  const sharpness = window.devicePixelRatio || 1;
  confettiCanvas.width = window.innerWidth * sharpness;
  confettiCanvas.height = window.innerHeight * sharpness;
  confettiPen.setTransform(sharpness, 0, 0, sharpness, 0, 0);
}
window.addEventListener('resize', resizeConfettiCanvas);
resizeConfettiCanvas();

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

// Fire confetti out of two cannons in the bottom corners.
//   size:   'small', 'medium' or 'big'
//   emojis: optional array of emoji to mix in with the paper confetti
function celebrate(size = 'medium', emojis = []) {
  if (reduceMotion) {
    return;
  }

  const width = window.innerWidth;
  const height = window.innerHeight;
  const amount = CONFETTI_AMOUNTS[size] || CONFETTI_AMOUNTS.medium;

  for (let i = 0; i < amount; i++) {
    const fromLeft = i % 2 === 0;

    // Launch fast enough to reach somewhere between 35% and 100% of
    // the way up the window, whatever size the window is:
    const upSpeed = Math.sqrt(2 * GRAVITY * height * randomBetween(0.35, 1));
    const framesInTheAir = (2 * upSpeed) / GRAVITY;
    const sideSpeed = (randomBetween(0.05, 0.75) * width) / framesInTheAir;

    const isEmoji = emojis.length > 0 && Math.random() < 0.2;

    confettiPieces.push({
      x: fromLeft ? 0 : width,
      y: height,
      speedX: fromLeft ? sideSpeed : -sideSpeed,
      speedY: -upSpeed,
      size: randomBetween(7, 14),
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      emoji: isEmoji ? emojis[Math.floor(Math.random() * emojis.length)] : null,
      angle: randomBetween(0, Math.PI * 2),
      spin: randomBetween(-0.25, 0.25),
      flip: randomBetween(0, Math.PI * 2),
    });
  }

  if (!confettiIsRunning) {
    confettiIsRunning = true;
    lastFrameTime = performance.now();
    requestAnimationFrame(drawConfettiFrame);
  }
}

function drawConfettiFrame(now) {
  // "step" is 1 on a 60fps screen, so confetti moves at the same
  // speed on faster screens too:
  const step = Math.min((now - lastFrameTime) / 16.67, 3);
  lastFrameTime = now;

  const height = window.innerHeight;
  confettiPen.clearRect(0, 0, window.innerWidth, height);

  for (const piece of confettiPieces) {
    piece.speedY += GRAVITY * step;
    piece.x += piece.speedX * step;
    piece.y += piece.speedY * step;
    piece.angle += piece.spin * step;
    piece.flip += 0.2 * step;

    confettiPen.save();
    confettiPen.translate(piece.x, piece.y);
    confettiPen.rotate(piece.angle);

    if (piece.emoji !== null) {
      confettiPen.font = `${piece.size * 2.2}px serif`;
      confettiPen.textAlign = 'center';
      confettiPen.fillText(piece.emoji, 0, 0);
    } else {
      // Squashing the width back and forth makes the paper look like it flutters:
      confettiPen.scale(Math.cos(piece.flip), 1);
      confettiPen.fillStyle = piece.color;
      confettiPen.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
    }

    confettiPen.restore();
  }

  // Throw away pieces that have fallen off the bottom of the window:
  confettiPieces = confettiPieces.filter((piece) => piece.y < height + 60);

  if (confettiPieces.length > 0) {
    requestAnimationFrame(drawConfettiFrame);
  } else {
    confettiPen.clearRect(0, 0, window.innerWidth, height);
    confettiIsRunning = false;
  }
}


// - - - BOUNCING RAINBOW TITLE - - - - - - - - - - - - - - - - - - - -

// Wrap each letter of the <h1> in its own <span>, so every letter
// can have its own colour and bounce a moment after the one before it:
function makeTitleWavy() {
  const title = document.getElementById('title');
  const letters = Array.from(title.textContent);

  // Screen readers get the plain title instead of 13 separate letters:
  title.setAttribute('aria-label', title.textContent);
  title.textContent = '';

  letters.forEach((letter, i) => {
    const span = document.createElement('span');
    span.textContent = letter === ' ' ? ' ' : letter;
    span.setAttribute('aria-hidden', 'true');
    span.style.color = `hsl(${(i * 28) % 360}, 95%, 48%)`;
    span.style.animationDelay = `${i * 0.08}s`;
    title.append(span);
  });
}


// - - - FLOATING EMOJI IN THE BACKGROUND - - - - - - - - - - - - - - -

function addFloaters() {
  const floaters = document.getElementById('floaters');
  const choices = ['✨', '🌈', '⭐', '🍕', '💖', '🎉', '🦄'];

  for (let i = 0; i < 16; i++) {
    const floater = document.createElement('span');
    floater.textContent = choices[i % choices.length];
    floater.style.left = `${randomBetween(0, 95)}%`;
    floater.style.fontSize = `${randomBetween(1.2, 2.8)}rem`;
    floater.style.animationDuration = `${randomBetween(9, 20)}s`;
    // A negative delay starts each one part-way up, so the page
    // doesn't begin with an empty sky:
    floater.style.animationDelay = `${randomBetween(-20, 0)}s`;
    floaters.append(floater);
  }
}


// - - - THE UNICORNS - - - - - - - - - - - - - - - - - - - - - - - - -

// Clicking any dancing unicorn fires unicorn-flavoured confetti:
function makeUnicornsClickable() {
  for (const unicorn of document.querySelectorAll('.unicorn')) {
    unicorn.onclick = () => celebrate('medium', ['🦄', '🌈', '✨']);
  }
}


// - - - START THE PARTY - - - - - - - - - - - - - - - - - - - - - - -

makeTitleWavy();
makeUnicornsClickable();

if (!reduceMotion) {
  addFloaters();
  // A welcome blast, just after the page appears:
  setTimeout(() => celebrate('big', ['🦄', '🍕']), 500);
}
