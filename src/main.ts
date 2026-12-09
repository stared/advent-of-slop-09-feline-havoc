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
const wires: [number, number, number, number, number, number][] = [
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
const canopy = pine(320, 86, 450, 4);
const balls = placements.map(([preferredX, preferredY]) => {
  const anchors = branches
    .filter((branch) => branch.y <= preferredY - 4)
    .map((branch) => ({
      x: Math.max(branch.left, Math.min(branch.right, preferredX)),
      y: branch.y,
    }));
  const distance = (point: { x: number; y: number }) =>
    Math.hypot(point.x - preferredX, point.y - (preferredY - 10));
  const anchor = anchors.reduce((a, b) => (distance(a) <= distance(b) ? a : b));
  return {
    x: anchor.x,
    y: Math.min(preferredY, anchor.y + 22),
    anchorY: anchor.y,
  };
});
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
    path("M-4 1H4V6H-4Z", ink) +
    art +
    "</g></g>"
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
  phase = -1;
  get("#hearts").innerHTML = '<span class="heart">♥</span>'.repeat(lives);
  hud();
  get("time").textContent = "◷ 01:00";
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
field.onpointerdown = (e) => {
  if (ended) return;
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
    hurt = false;
  if (target.closest("#angel")) {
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
    if (hurt) {
      for (let i = 0; i < 16; i++)
        fx += circle(
          Math.cos(i * 2.4) * i * 1.7,
          Math.sin(i * 2.4) * i * 2,
          2 + (i % 4),
          "#a82322",
        );
    } else {
      score++;
      fx +=
        '<text x="12" y="-13" font-family="monospace" font-weight="bold">+1</text>';
    }
  } else if (wire?.querySelector(".lit")) {
    hurt = true;
    fx = path("M3 -49L-12 -4H-2L-9 37 18 -13H5Z", gold, ink, 2);
  } else if (wire) {
    snip(wire, p.x);
  }
  catCry(hurt);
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
    get("#hearts").children[lives]!.classList.add("broken");
  }
  hud();
  if (!lives) finish("Cat down");
  else if (score === balls.filter((_, i) => i % 5 !== 3).length)
    finish("Tree trashed!");
};
function tick(now: number) {
  if (!ended) {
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
    if (start) {
      const left = Math.max(0, 60 - Math.floor((now - start) / 1000));
      get("time").textContent =
        "◷ " + (left === 60 ? "01:00" : "00:" + String(left).padStart(2, "0"));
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
