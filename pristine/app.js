const SNOWFLAKES = 110;
const GRAVITY = 1;
const FIRE_LIT = true;

const canvas = document.getElementById("snow");
const ctx = canvas.getContext("2d");
let flakes = [];

function resize() {
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  flakes = Array.from({ length: SNOWFLAKES }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: 1 + Math.random() * 3,
    speed: 0.4 + Math.random() * 1.2,
  }));
}

function snow(t) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  for (const f of flakes) {
    f.y = (f.y + f.speed * GRAVITY + canvas.height) % canvas.height;
    f.x += Math.sin(t / 1400 + f.r * 9) * 0.35;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
  }
  requestAnimationFrame(snow);
}

function flicker() {
  document.querySelectorAll(".flame").forEach((flame) => {
    flame.style.visibility = FIRE_LIT ? "visible" : "hidden";
    flame.style.transform = `scale(${0.92 + Math.random() * 0.12}, ${0.85 + Math.random() * 0.3})`;
  });
}

addEventListener("resize", resize);
resize();
requestAnimationFrame(snow);
flicker();
setInterval(flicker, 130);
