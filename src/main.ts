import "./style.css";

const get = <T extends Element>(selector: string) =>
  document.querySelector<T>(selector)!;
const field = get<SVGSVGElement>("#field");
const ink = "#202b23",
  gold = "#f5b941",
  red = "#d64a36",
  paper = "#f3f6fa";
const path = (d: string, fill: string, stroke = "none", width = 1) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const circle = (
  x: number,
  y: number,
  r: number,
  fill: string,
  stroke = "none",
  width = 1,
) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const branches: { left: number; right: number; y: number }[] = [];
function pine(x: number, y: number, w: number, depth: number): string {
  const h = w * 0.8;
  if (!depth) {
    branches.push({ left: x - w / 2 + 2, right: x + w / 2 - 2, y: y + h });
    return (
      path(`M${x} ${y}l${w / 2} ${h}h-${w}Z`, "#27513a", ink, 0.65) +
      path(`M${x} ${y + 2}l-${w * 0.35} ${h * 0.8}l${w * 0.28} -3Z`, "#4e7853")
    );
  }
  return (
    pine(x, y, w / 2, depth - 1) +
    pine(x - w / 4, y + h / 2, w / 2, depth - 1) +
    pine(x + w / 4, y + h / 2, w / 2, depth - 1)
  );
}
function eye(x: number, y: number, s: number) {
  return (
    `<g transform="translate(${x} ${y}) scale(${s})">` +
    path("M-8 0Q0 -10 8 0Q0 10 -8 0Z", paper, ink, 1.3) +
    circle(0, 0, 3, ink) +
    "</g>"
  );
}
let angel = "";
for (const angle of [0, 60, 120]) {
  angel += `<g transform="rotate(${angle})"><ellipse rx="39" ry="15" fill="none" stroke="${ink}" stroke-width="8"/><ellipse rx="39" ry="15" fill="none" stroke="${gold}" stroke-width="5"/>`;
  for (const a of [0, 1, 2, 3, 4, 5])
    angel += eye(
      38 * Math.cos((a * Math.PI) / 3),
      15 * Math.sin((a * Math.PI) / 3),
      0.52,
    );
  angel += "</g>";
}
type Wire = [number, number, number, number, number, number];
const originalWires: Wire[] = [
  [269, 174, 303, 206, 376, 184],
  [221, 253, 336, 304, 415, 249],
  [166, 345, 314, 409, 466, 332],
];
const placements: [number, number][] = [
  [315, 143],
  [280, 187],
  [351, 172],
  [249, 228],
  [297, 215],
  [374, 225],
  [220, 271],
  [268, 297],
  [318, 268],
  [411, 275],
  [183, 328],
  [232, 347],
  [353, 321],
  [389, 350],
  [455, 322],
  [149, 391],
  [205, 405],
  [264, 382],
  [312, 400],
  [367, 400],
  [429, 383],
  [486, 401],
];
const lastLevel = 4;
let level = 1,
  remaining = 0,
  transitioning = false;
let wires: Wire[] = [];
let balls: { x: number; y: number; anchorY: number }[] = [];
function branchAnchor(x: number, y: number, ceiling = Infinity) {
  const anchors = branches
    .filter((b) => b.y <= ceiling)
    .map((b) => ({ x: Math.max(b.left, Math.min(x, b.right)), y: b.y }));
  return anchors.reduce((a, b) =>
    Math.hypot(a.x - x, a.y - y) <= Math.hypot(b.x - x, b.y - y) ? a : b,
  );
}
function buildTree() {
  branches.length = 0;
  const canopy = pine(320, 86, 450, level + 2);
  wires =
    level === 1
      ? [originalWires[1]!, [154, 368, 208, 403, 267, 374]]
      : [...originalWires];
  if (level >= 3)
    wires.push([244, 221, 267, 240, 290, 224], [371, 394, 416, 420, 461, 399]);
  if (level >= 4)
    wires.push([180, 323, 200, 340, 222, 325], [343, 163, 354, 175, 365, 164]);
  if (level !== 2) {
    wires = wires.map(([x, y, cx, cy, ex, ey]) => {
      const a = branchAnchor(x, y),
        b = branchAnchor(ex, ey);
      return [a.x, a.y, cx, cy + (a.y - y + b.y - ey) / 2, b.x, b.y];
    });
  }
  const positions =
    level === 1 ? placements.filter((_, i) => i % 2 === 0) : placements;
  balls = positions.map(([preferredX, preferredY]) => {
    const anchor = branchAnchor(preferredX, preferredY - 10, preferredY - 4);
    return {
      x: anchor.x,
      y: Math.min(preferredY, anchor.y + 22),
      anchorY: anchor.y,
    };
  });
  // Fill the widest gaps first so the extra ornaments remain individually hittable.
  for (let i = 0; i < Math.max(0, level - 2) * 7; i++) {
    const candidates = branches
      .filter((b) => b.y < 431)
      .map((b) => ({ x: (b.left + b.right) / 2, y: b.y + 6, anchorY: b.y }));
    const clearance = (candidate: (typeof balls)[number]) =>
      Math.min(
        ...balls.map((b) => Math.hypot(candidate.x - b.x, candidate.y - b.y)),
      );
    balls.push(
      candidates.reduce((a, b) => (clearance(a) > clearance(b) ? a : b)),
    );
  }
  remaining = balls.filter((_, i) => i % 5 !== 3).length + wires.length;
  return canopy;
}
function hanger(x: number, y: number, anchorY: number, i: number) {
  return (
    `<g id="hanger-${i}" pointer-events="none">` +
    path(`M${x} ${anchorY}V${y + 2}`, "none", ink, 1.35) +
    "</g>"
  );
}
function ornament(x: number, y: number, i: number) {
  const glass = i % 5 === 3;
  const art = glass
    ? path("M0 4L11 15 0 30 -11 15Z", "#cbe2dc", ink, 2) +
      path("M0 4L-3 15 0 29 5 15Z", paper, "#719a91")
    : circle(0, 16, 11, i % 2 ? gold : red, ink, 2) +
      path("M-9 13Q-3 18 2 12T10 13", "none", paper, 2) +
      circle(-4, 10, 2, paper);
  return (
    `<g data-ball="${i}" transform="translate(${x} ${y})"><g>` +
    `<g transform="scale(${[1.16, 1, 0.82, 0.68][level - 1]})">` +
    path("M-4 1H4V6H-4Z", ink) +
    art +
    '<g pointer-events="none" transform="translate(-5 8)"><path class="glint" d="M0 -12Q1 -2 9 0Q1 1 0 11Q-1 2 -9 0Q-1 -1 0 -12Z"/></g>' +
    "</g></g></g>"
  );
}
const outerRings = angel;
for (const a of [0, 2.0944, 4.1888]) {
  angel +=
    `<g transform="translate(${32 * Math.sin(a)} ${-32 * Math.cos(a)}) scale(.19)">` +
    outerRings +
    eye(0, 0, 1.75) +
    "</g>";
}
function impact(x: number, i: number) {
  const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
  group.setAttribute("transform", `translate(${x} 473)`);
  group.setAttribute("pointer-events", "none");
  group.innerHTML = Array.from({ length: 6 }, (_, k) =>
    path(
      `M${k * 5 - 15} 0l3 -${2 + ((i + k) % 5)} 2 6Z`,
      i % 5 === 3 ? "#86b7ad" : i % 2 ? gold : red,
      ink,
      0.8,
    ),
  ).join("");
  field.append(group);
  tone(175, 0.13, "sawtooth");
}
let lives = 7,
  score = 0,
  start = 0,
  ended = false,
  muted = false,
  phase = -1,
  msgTimer = 0;
let audio: AudioContext | undefined;
function tone(freq: number, duration: number, type: OscillatorType = "square") {
  if (muted || !audio) return;
  const o = audio.createOscillator(),
    g = audio.createGain(),
    now = audio.currentTime;
  o.type = type;
  o.frequency.setValueAtTime(freq, now);
  o.frequency.exponentialRampToValueAtTime(freq * 0.38, now + duration);
  g.gain.setValueAtTime(0.065, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + duration);
  o.connect(g);
  g.connect(audio.destination);
  o.start();
  o.stop(now + duration);
}
function catCry(hurt: boolean) {
  if (muted || !audio) return;
  const now = audio.currentTime;
  const duration = hurt ? 0.53 : 0.24;
  const voice = audio.createOscillator();
  voice.type = "sawtooth";
  voice.frequency.setValueAtTime(hurt ? 530 : 230, now);
  voice.frequency.exponentialRampToValueAtTime(
    hurt ? 1150 : 415,
    now + duration * 0.21,
  );
  voice.frequency.exponentialRampToValueAtTime(
    hurt ? 410 : 110,
    now + duration,
  );
  const throat = audio.createBiquadFilter();
  throat.type = "bandpass";
  throat.Q.value = 1.3;
  throat.frequency.setValueAtTime(hurt ? 2400 : 1350, now);
  throat.frequency.exponentialRampToValueAtTime(
    hurt ? 1500 : 620,
    now + duration,
  );
  const tremor = audio.createOscillator();
  const depth = audio.createGain();
  tremor.frequency.value = hurt ? 24 : 43;
  depth.gain.value = hurt ? 46 : 36;
  tremor.connect(depth).connect(voice.frequency);
  const volume = audio.createGain();
  volume.gain.setValueAtTime(0.001, now);
  volume.gain.exponentialRampToValueAtTime(hurt ? 0.36 : 0.27, now + 0.014);
  volume.gain.exponentialRampToValueAtTime(0.001, now + duration);
  voice.connect(throat).connect(volume).connect(audio.destination);
  tremor.start(now);
  voice.start(now);
  tremor.stop(now + duration);
  voice.stop(now + duration);
}
function say(words: string) {
  if (!muted && "speechSynthesis" in window) {
    speechSynthesis.cancel();
    let u = new SpeechSynthesisUtterance(words);
    u.pitch = 0.65;
    u.rate = 1.05;
    speechSynthesis.speak(u);
  }
}
function hud() {
  get("#hearts").setAttribute("aria-label", lives + " lives");
  get("#score").setAttribute("aria-label", `Score: ${score}`);
  get("#score").textContent = "✦ " + String(score).padStart(3, "0");
}
function finish(label: string) {
  ended = true;
  get("#end").removeAttribute("hidden");
  get("h2").textContent = label;
  get("#end p").textContent = "✦ " + score;
  say(label);
}
function reset() {
  lives = 7;
  score = start = 0;
  ended = false;
  level = 1;
  get("#hearts").innerHTML = '<span class="heart">♥</span>'.repeat(lives);
  renderLevel();
}
function renderLevel() {
  const canopy = buildTree();
  transitioning = false;
  phase = -1;
  start = level === 1 ? 0 : performance.now();
  clearTimeout(msgTimer);
  hud();
  get("#level").textContent = "LVL " + level;
  get("time").textContent = "◷ 30";
  get("#end").setAttribute("hidden", "");
  get("#message").textContent = "";
  field.innerHTML =
    path("M72 475H568", "none", ink) +
    path("M312 446H328V464H312Z", "#886042", ink, 2) +
    path(
      "M303 455H337L334 465 351 471V475H339L320 467 301 475H289V471L306 465Z",
      "#688797",
      ink,
      2,
    ) +
    circle(320, 460, 2, gold, ink) +
    canopy +
    balls.map(({ x, y, anchorY }, i) => hanger(x, y, anchorY, i)).join("") +
    wires
      .map(([x, y, cx, cy, ex, ey], i) => {
        const d = `M${x} ${y}Q${cx} ${cy} ${ex} ${ey}`;
        return (
          `<g data-wire="${i}">` +
          path(d, "none", ink, 6) +
          `<path class="pulse" d="${d}" fill="none" stroke="#887b60" stroke-width="2"/>` +
          circle(x, y, 3.8, "#aebac1", ink, 1.3) +
          circle(ex, ey, 3.8, "#aebac1", ink, 1.3) +
          path(d, "none", "transparent", 8) +
          "</g>"
        );
      })
      .join("") +
    balls.map(({ x, y }, i) => ornament(x, y, i)).join("") +
    `<g transform="translate(320 57)"><g id="angel">` +
    circle(0, 0, 42, "transparent") +
    angel +
    eye(0, 0, 1.75) +
    "</g></g>";
  scheduleGlints();
}
function snip(wire: Element, hitX: number) {
  const [x, y, cx, cy, ex, ey] = wires[Number(wire.getAttribute("data-wire"))]!;
  // Bisect the cable's monotone horizontal coordinate to split the Bézier at the claw.
  let lo = 0,
    hi = 1;
  for (let i = 0; i < 12; i++) {
    const t = (lo + hi) / 2,
      u = 1 - t;
    if (u * u * x + 2 * u * t * cx + t * t * ex < hitX) lo = t;
    else hi = t;
  }
  const t = (lo + hi) / 2,
    u = 1 - t;
  const ax = u * x + t * cx,
    ay = u * y + t * cy,
    bx = u * cx + t * ex,
    by = u * cy + t * ey;
  const sx = u * ax + t * bx,
    sy = u * ay + t * by;
  function end(px: number, py: number, qx: number, qy: number) {
    const from = `M${px} ${py} Q${qx} ${qy} ${sx} ${sy}`;
    const dx = sx - px;
    const floorY = Math.min(471, py + Math.hypot(dx, sy - py));
    const restingX = px + dx * 0.22;
    const to = `M${px} ${py} Q${px + dx * 0.32} ${(py + floorY) / 2} ${restingX} ${floorY}`;
    return (
      `<path d="${to}" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round"><animate attributeName="d" from="${from}" to="${to}" begin="indefinite" dur=".35s"/></path>` +
      circle(px, py, 3.8, "#aebac1", ink, 1.3)
    );
  }
  wire.innerHTML = end(x, y, ax, ay) + end(ex, ey, bx, by);
  wire.setAttribute("pointer-events", "none");
  wire
    .querySelectorAll("animate")
    .forEach((animation) => animation.beginElement());
  tone(1800, 0.07, "sawtooth");
}
async function shatter() {
  transitioning = true;
  const angel = get<SVGGElement>("#angel");
  angel.classList.remove("vulnerable", "shake");
  clearTimeout(msgTimer);
  get("#message").textContent = "";
  angel.insertAdjacentHTML(
    "beforeend",
    '<text class="angel-cry" x="30" y="-19">Noooo…</text>',
  );
  say("Nooooo!");
  tone(480, 1.08, "triangle");
  // The rotated crown is 40 units tall below its centre. Its rim meets y=475.
  const landing = "translate(45px, 378px) rotate(65deg)";
  const fall = angel.animate(
    [
      { transform: "translate(0,0) rotate(0deg)", offset: 0 },
      {
        transform: "translate(5px,-5px) rotate(-13deg)",
        offset: 0.19,
        easing: "cubic-bezier(.45,0,.92,.6)",
      },
      { transform: landing, offset: 1 },
    ],
    { duration: 1200, fill: "forwards" },
  );
  await fall.finished;
  fall.cancel();
  angel.setAttribute("transform", "translate(45 414)");
  angel.innerHTML = Array.from({ length: 14 + level * 4 }, (_, i) => {
    const angle = i * 2.4,
      dx = Math.cos(angle) * (38 + i * 3);
    const piece =
      i % 3 === 0
        ? eye(0, 0, 0.65)
        : path("M-8 -3Q0 -7 9 -3L6 2Q0 -1 -7 3Z", gold, ink, 1.3);
    return `<g class="shard" style="--dx:${dx}px;--lift:${-14 - ((i * 17) % 47)}px;--spin:${i * 53}deg">${piece}</g>`;
  }).join("");
  tone(175, 0.32, "sawtooth");
  tone(1480, 0.18, "square");
  if (lives < 7) {
    const heart = get("#hearts").children[lives++]!;
    heart.classList.remove("broken");
    heart.classList.add("regained");
    hud();
  }
  setTimeout(() => {
    if (level === lastLevel) finish("Heaven in pieces!");
    else {
      level++;
      renderLevel();
    }
  }, 1050);
}
function awardPoints(points: number, p: DOMPoint) {
  score += points;
  field.insertAdjacentHTML(
    "beforeend",
    `<g pointer-events="none" transform="translate(${p.x + 12} ${p.y - 13})"><text class="point">+${points}</text></g>`,
  );
  const point = field.lastElementChild!;
  point.addEventListener("animationend", () => point.remove(), {
    once: true,
  });
}
field.onpointerdown = (e) => {
  if (ended || transitioning) return;
  if (start && performance.now() - start >= 30000) {
    finish("Humans home!");
    return;
  }
  audio ??= new AudioContext();
  if (audio.state === "suspended") void audio.resume();
  if (!start) start = performance.now();
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
    field.getScreenCTM()!.inverse(),
  );
  const target = e.target as Element,
    ball = target.closest("[data-ball]"),
    wire = target.closest("[data-wire]");
  let fx = "",
    hurt = false,
    laughing = false;
  if (target.closest("#angel")) {
    if (remaining === 0) {
      shatter();
      return;
    }
    const a = get("#angel");
    a.classList.remove("shake");
    a.getBoundingClientRect();
    a.classList.add("shake");
    const words = "I am beyond your reach, a feline spawn of hell";
    get("#message").textContent = words;
    say(words);
    clearTimeout(msgTimer);
    msgTimer = window.setTimeout(
      () => (get("#message").textContent = ""),
      3500,
    );
  } else if (ball) {
    const index = Number(ball.getAttribute("data-ball"));
    get(`#hanger-${index}`).remove();
    const { x, y } = balls[index]!;
    (ball as SVGElement).style.setProperty("--drop", 454 - y + "px");
    setTimeout(() => {
      if (ball.isConnected) impact(x, index);
    }, 450);
    ball.setAttribute("pointer-events", "none");
    ball.firstElementChild!.classList.add("fall");
    hurt = index % 5 === 3;
    const bonus = ball.classList.contains("bonus");
    ball.classList.remove("bonus");
    if (!hurt) remaining--;
    if (bonus || !hurt) awardPoints(bonus ? 10 : 1, p);
    laughing = bonus && hurt;
    if (hurt) {
      for (let i = 0; i < 16; i++)
        fx += circle(
          Math.cos(i * 2.4) * i * 1.7,
          Math.sin(i * 2.4) * i * 2,
          2 + (i % 4),
          "#a82322",
        );
    }
  } else if (wire?.querySelector(".lit")) {
    hurt = true;
    fx = path("M3 -49L-12 -4H-2L-9 37 18 -13H5Z", gold, ink, 2);
  } else if (wire) {
    remaining--;
    snip(wire, p.x);
    awardPoints(2, p);
  }
  if (laughing) say("Ha! Ha! Ha!");
  else catCry(hurt);
  for (let i = 0; i < 3; i++)
    fx += path(`M${-17 + i * 7} 16q5 -17 23 -32l-18 29Z`, ink);
  field.insertAdjacentHTML(
    "beforeend",
    `<g pointer-events="none" transform="translate(${p.x} ${p.y})"><g class="scratch">${fx}</g></g>`,
  );
  const mark = field.lastElementChild!;
  setTimeout(() => mark.remove(), 700);
  if (hurt) {
    lives--;
    const heart = get("#hearts").children[lives]!;
    heart.classList.remove("regained");
    heart.classList.add("broken");
  }
  hud();
  if (!lives) finish("Cat down");
  else if (remaining === 0 && !get("#angel").classList.contains("vulnerable")) {
    clearTimeout(msgTimer);
    get("#message").textContent = "";
    get("#angel").classList.add("vulnerable");
    tone(1100, 0.25);
  }
};
let glints: { ornament: Element; next: number }[] = [];
function lightGlint(entry: (typeof glints)[number], now: number, phase = 0) {
  const duration = 2100 + Math.random() * 600;
  const elapsed = duration * phase;
  const style = (entry.ornament as SVGElement).style;
  style.setProperty("--glint-duration", duration + "ms");
  style.setProperty("--glint-delay", -elapsed + "ms");
  entry.ornament.classList.add("bonus");
  entry.next = now + duration - elapsed;
}
function scheduleGlints() {
  const now = performance.now();
  glints = Array.from(field.querySelectorAll("[data-ball]"), (ornament) => ({
    ornament,
    next: now + Math.random() * 11000,
  })).sort((a, b) => a.next - b.next);
  const opening = glints.slice(0, Math.ceil(glints.length / 8));
  opening.forEach((entry, index) => {
    const phase = (index + Math.random() * 0.2) / opening.length;
    lightGlint(entry, now, phase);
  });
}
function updateGlints(now: number) {
  for (const entry of glints) {
    if (now < entry.next || entry.ornament.hasAttribute("pointer-events"))
      continue;
    if (entry.ornament.classList.contains("bonus")) {
      entry.ornament.classList.remove("bonus");
      entry.next = now + 5500 + Math.random() * 10000;
    } else {
      lightGlint(entry, now);
    }
  }
}
function tick(now: number) {
  if (!ended && !transitioning) {
    const next = Math.floor(now / 1100) % 4;
    if (phase !== next) {
      phase = next;
      field
        .querySelectorAll(".pulse")
        .forEach((el) =>
          el.classList.toggle(
            "lit",
            (phase + Number(el.parentElement!.getAttribute("data-wire"))) % 4 <
              2,
          ),
        );
      if (start) tone(80, 0.07, "sawtooth");
    }
    updateGlints(now);
    if (start) {
      const left = Math.max(0, 30 - Math.floor((now - start) / 1000));
      get("time").textContent = "◷ " + left;
      if (!left) finish("Humans home!");
    }
  }
  requestAnimationFrame(tick);
}
get<HTMLButtonElement>("#again").onclick = reset;
get<HTMLButtonElement>("#sound").onclick = (e) => {
  muted = !muted;
  if (muted) window.speechSynthesis?.cancel();
  const b = e.currentTarget as HTMLButtonElement;
  b.textContent = muted ? "×♪" : "♪";
  b.setAttribute("aria-label", muted ? "Enable sound" : "Mute sound");
};
const narrow = matchMedia("(max-width:650px)");
function fit() {
  field.setAttribute(
    "viewBox",
    narrow.matches ? "82 0 476 490" : "0 0 640 490",
  );
}
narrow.addEventListener("change", fit);
fit();
reset();
requestAnimationFrame(tick);
