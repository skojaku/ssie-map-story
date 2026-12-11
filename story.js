// A scroll-driven story of the SSIE map. The map is drawn as a function of a story time t (in seconds,
// the same timeline as the video): each .step covers a range of t (data-t="t0 t1"), and scrolling
// through a step moves t from t0 to t1. House style: cream paper, black ink, hot red for what is new,
// cool blue for the old; Libre Baskerville text, Caveat labels on the map.
"use strict";

const PAPER = "#FDFBF7", HOT = "#B14434", COOL = "#3959A6", GREY = "#8f8578";
const SSIE_URL = "https://skojaku-idea-atlas.static.hf.space/?pkg=https%3A%2F%2Fhuggingface.co%2Fdatasets%2Fskojaku%2Fidea-atlas-data%2Fresolve%2Fe6d5b7dfa76a085d9e5fbf6c4f0784d7f075e3fc%2Fatlas-ssie.zip";
document.getElementById("open").href = SSIE_URL;

// ------------------------------------------------------------------ timeline (seconds)
const T = { title: [0, 7], intro: [7, 21], grow: [21, 69], cmp: [69, 80], ppl0: 80, pplEach: 7, end: [139, 150] };
const GROW = [[21, 1969], [31, 1995], [36, 1995], [45, 2008], [50, 2008], [62, 2026], [69, 2026]];
function yearAt(t) {
  if (t <= GROW[0][0]) return GROW[0][1];
  for (let i = 1; i < GROW.length; i++) {
    const [ta, ya] = GROW[i - 1], [tb, yb] = GROW[i];
    if (t <= tb) return ya + (yb - ya) * ease((t - ta) / (tb - ta));
  }
  return GROW[GROW.length - 1][1];
}
function ease(x) { x = Math.max(0, Math.min(1, x)); return x < 0.5 ? 2 * x * x : 1 - 2 * (1 - x) * (1 - x); }
// opacity of something shown from a to b, with fades of d seconds
function op(t, a, b, d = 0.6) { return Math.max(0, Math.min(1, (t - a) / d, (b - t) / d)); }

// cluster centres of the faculty papers (k-means, 12 clusters, map coordinates in [0,1])
const C = {
  bone: [0.639, 0.684], ml: [0.501, 0.496], ie: [0.399, 0.44], materials: [0.806, 0.458], health: [0.453, 0.822],
  cooling: [0.592, 0.244], human: [0.377, 0.629], assembly: [0.679, 0.379], systems: [0.272, 0.51], energy: [0.481, 0.315],
  flex: [0.782, 0.32],
};
// [from, to, centre, dx, dy, text]; dx, dy in pixels of a 1080-pixel map
const GROW_LABELS = [
  [31.3, 61.8, C.systems, -60, -150, "systems science: fuzzy sets, uncertainty"],
  [32.0, 61.8, C.ie, 40, 170, "industrial engineering"],
  [32.7, 61.8, C.bone, 110, -110, "bone biomechanics"],
  [45.3, 61.8, C.cooling, 40, 150, "cooling of electronics"],
  [46.0, 61.8, C.assembly, 150, -120, "electronics assembly"],
  [62.3, 68.4, C.flex, 20, 130, "printed electronics"],
  [62.8, 68.4, C.materials, -20, -130, "batteries, materials"],
  [63.3, 68.4, C.health, 170, -40, "healthcare"],
  [63.8, 68.4, C.ml, -120, -170, "machine learning"],
  [64.3, 68.4, C.energy, -200, 120, "energy systems"],
];
const PEOPLE_LABELS = {
  "George Klir": [[C.systems, -40, -150, "fuzzy sets"]],
  "Krishnaswami Srihari": [[C.assembly, 150, -110, "solder joints"], [C.ie, 20, 170, "scheduling"]],
  "Sarah Lam": [[C.ie, 30, 170, "supply chain risk"]],
  "Daryl Santos": [[C.ie, 30, 170, "flow shops"]],
  "Bahgat Sammakia": [[C.cooling, 40, 150, "cooling of electronics"]],
  "Mohammad Khasawneh": [[C.human, -60, -150, "hospital operations"]],
  "Hiroki Sayama": [[C.systems, -40, -150, "complex systems"]],
  "Mark Poliks": [[C.flex, 0, 140, "flexible electronics"]],
};
const CIVIDIS = ["#00224E", "#35456C", "#666970", "#948E77", "#C8B866", "#E5CF52"];
function hex(h) { return [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16)); }
const CIV = CIVIDIS.map(hex);
function cividis(v) {
  v = Math.max(0, Math.min(1, v)) * (CIV.length - 1);
  const i = Math.min(CIV.length - 2, Math.floor(v)), f = v - i, a = CIV[i], b = CIV[i + 1];
  return `rgb(${a.map((x, k) => Math.round(x + (b[k] - x) * f)).join(",")})`;
}

// ------------------------------------------------------------------ data
let N = 0, U, V, YR, F, META;
const cv = document.getElementById("map"), g = cv.getContext("2d");
const ann = document.getElementById("ann"), yearEl = document.getElementById("year");
let W = 0, H = 0, DPR = 1, S = 1, X0 = 0, Y0 = 0, K = 1, X, Y;   // screen transform; K = scale vs. the 1080-px video

function layout() {
  W = innerWidth; H = innerHeight; DPR = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  ann.setAttribute("viewBox", `0 0 ${W} ${H}`);
  if (W > 820) {
    const left = 0.38 * W, room = W - left;
    S = Math.min(room * 1.02, H * 1.0); X0 = left + (room - S) / 2 - 0.02 * S; Y0 = (H - S) / 2;
  } else {
    S = Math.min(W * 1.15, H * 0.7); X0 = (W - S) / 2; Y0 = 0;
  }
  K = S / 1080;
  if (N) { for (let i = 0; i < N; i++) { X[i] = X0 + U[i] * S; Y[i] = Y0 + (1 - V[i]) * S; } }
  Object.assign(yearEl.style, { left: `${X0 + 0.14 * S}px`, top: `${Y0 + 0.08 * S}px` });
}
const px = (u) => X0 + u * S, py = (v) => Y0 + (1 - v) * S;

async function load() {
  const [buf, meta] = await Promise.all([fetch("data/pts.bin").then((r) => r.arrayBuffer()), fetch("data/meta.json").then((r) => r.json())]);
  META = meta; N = meta.n;
  const dv = new DataView(buf);
  U = new Float32Array(N); V = new Float32Array(N); YR = new Uint16Array(N); F = new Uint8Array(N);
  X = new Float32Array(N); Y = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const o = 12 * i;
    U[i] = dv.getFloat32(o, true); V[i] = dv.getFloat32(o + 4, true); YR[i] = dv.getUint16(o + 8, true); F[i] = dv.getUint8(o + 10);
  }
  for (const p of META.people) p.idx.sort((a, b) => YR[a] - YR[b]);
  buildPeople();
  layout();
  document.getElementById("loading").remove();
}

// one section per person, inserted before the end section
function buildPeople() {
  const box = document.getElementById("people");
  box.innerHTML = META.people.map((P, k) => {
    const t0 = T.ppl0 + 3 + k * T.pplEach;
    return `<section class="step" data-t="${t0} ${t0 + T.pplEach}"><div class="card person">
      <h2><b>${P.name}</b></h2><p class="role">${P.title}</p><p>${P.topic}</p>
      <p class="n">${P.n} papers on the map, ${P.y0}–${P.y1}</p>
      <div class="bar"><span>${P.y0}</span><i></i><span>${P.y1}</span></div></div></section>`;
  }).join("");
}

// ------------------------------------------------------------------ drawing
function dots(filter, colour, r, alpha) {
  if (alpha <= 0) return;
  r = Math.max(r * K, r * 0.55);
  g.globalAlpha = alpha; g.fillStyle = colour;
  if (r <= 2.2) { for (let i = 0; i < N; i++) if (filter(i)) g.fillRect(X[i] - r / 2, Y[i] - r / 2, r, r); return; }
  g.beginPath();
  for (let i = 0; i < N; i++) if (filter(i)) { g.moveTo(X[i] + r / 2, Y[i]); g.arc(X[i], Y[i], r / 2, 0, 6.2832); }
  g.fill();
}
function label(u, dx, dy, text, a, colour = "#000") {
  if (a <= 0) return "";
  const k = Math.max(K, 0.5), x = px(u[0]), y = py(u[1]), lx = x + dx * k, ly = y + dy * k;
  const fs = Math.max(17, 40 * K), toY = dy < 0 ? ly + 0.25 * fs : ly - 0.85 * fs;
  return `<g opacity="${a.toFixed(3)}">
    <path d="M${lx} ${toY} Q ${(lx + x) / 2 + 12 * k} ${(toY + y) / 2} ${x} ${y}" fill="none" stroke="${colour}" stroke-width="${Math.max(1.4, 2.2 * K)}" stroke-linecap="round"/>
    <circle cx="${x}" cy="${y}" r="${Math.max(3, 5 * K)}" fill="${colour}"/>
    <text x="${lx}" y="${ly}" text-anchor="middle" font-family="Caveat, cursive" font-weight="600" font-size="${fs}" fill="${colour}"
      stroke="${PAPER}" stroke-width="${0.22 * fs}" paint-order="stroke" stroke-linejoin="round">${text}</text></g>`;
}

function draw(t) {
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  g.globalAlpha = 1; g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
  let A = "", yearShown = "";

  if (t < T.title[1] + 0.6) dots(() => true, GREY, 1.6, 0.12 * op(t, -1, T.title[1]));
  if (t >= T.intro[0] - 0.6 && t < T.intro[1] + 0.6) {
    const a = op(t, T.intro[0], T.intro[1] + 0.6, 1.0);
    dots(() => true, GREY, 1.6, 0.28 * a);
    dots((i) => F[i], "#000", 2.6, 0.75 * op(t, 15, T.intro[1] + 0.6, 1.0));
  }
  if (t >= T.grow[0] - 0.6 && t < T.grow[1] + 0.6) {
    const a = op(t, T.grow[0], T.grow[1] + 0.3), y = Math.floor(yearAt(t));
    dots((i) => YR[i] && YR[i] <= y, GREY, 1.6, 0.26 * a);
    dots((i) => F[i] && YR[i] && YR[i] <= y - 3, "#000", 2.6, 0.8 * a);
    dots((i) => F[i] && YR[i] > y - 3 && YR[i] <= y, HOT, 3.6, 0.95 * a);
    yearShown = a > 0.3 ? String(y) : "";
    for (const [a0, a1, c, dx, dy, txt] of GROW_LABELS) A += label(c, dx, dy, txt, op(t, a0, a1, 0.5) * a);
  }
  if (t >= T.cmp[0] - 0.6 && t < T.cmp[1] + 0.6) {
    const a = op(t, T.cmp[0], T.cmp[1]);
    dots(() => true, GREY, 1.4, 0.12 * a);
    dots((i) => F[i] && YR[i] >= 2015, HOT, 3.2, 0.7 * op(t, T.cmp[0] + 2, T.cmp[1]));
    dots((i) => F[i] && YR[i] && YR[i] < 2000, COOL, 4.2, 0.95 * op(t, T.cmp[0] + 0.5, T.cmp[1]));
  }
  const pEnd = T.ppl0 + 3 + T.pplEach * META.people.length;
  if (t >= T.ppl0 - 0.6 && t < pEnd + 0.6) {
    const t0 = T.ppl0 + 3;
    dots(() => true, GREY, 1.4, 0.13 * op(t, T.ppl0, pEnd));
    const k = Math.floor((t - t0) / T.pplEach);
    if (k >= 0 && k < META.people.length) {
      const P = META.people[k], s = t0 + k * T.pplEach, e = s + T.pplEach, b = op(t, s, e, 0.45);
      const yShow = P.y0 + (P.y1 - P.y0) * ease((t - s - 0.4) / 2.6), r = Math.max(5.2 * K, 3.2);
      g.globalAlpha = b;
      for (const i of P.idx) {
        if (!YR[i] || YR[i] > yShow) continue;
        g.fillStyle = cividis((YR[i] - P.y0) / Math.max(1, P.y1 - P.y0));
        g.beginPath(); g.arc(X[i], Y[i], r, 0, 6.2832); g.fill();
      }
      for (const [c, dx, dy, txt] of PEOPLE_LABELS[P.name] || []) A += label(c, dx, dy, txt, op(t, s + 2.2, e, 0.45));
    }
  }
  if (t >= T.end[0] - 0.6) {
    const a = op(t, T.end[0], T.end[1] + 5);
    dots(() => true, GREY, 1.6, 0.22 * a);
    dots((i) => F[i], "#000", 2.6, 0.6 * a);
  }
  ann.innerHTML = A;
  if (yearShown) yearEl.textContent = yearShown;
  yearEl.style.opacity = yearShown ? 1 : 0;
}

// ------------------------------------------------------------------ scroll -> t
let steps = [];
function storyTime() {
  const mid = H * 0.5;
  for (const s of steps) {
    const r = s.el.getBoundingClientRect();
    if (r.top <= mid && r.bottom > mid) return s.t0 + (s.t1 - s.t0) * ((mid - r.top) / r.height);
  }
  const first = steps[0].el.getBoundingClientRect();
  return first.top > mid ? steps[0].t0 : steps[steps.length - 1].t1;
}
let lastT = -1, pending = false;
function frame() {
  pending = false;
  const t = storyTime();
  if (Math.abs(t - lastT) < 1e-3) return;
  lastT = t; draw(t);
}
const request = () => { if (!pending) { pending = true; requestAnimationFrame(frame); } };

(async () => {
  layout();
  await load();
  steps = [...document.querySelectorAll(".step")].map((el) => {
    const [t0, t1] = el.dataset.t.split(" ").map(Number);
    return { el, t0, t1 };
  });
  addEventListener("scroll", request, { passive: true });
  addEventListener("resize", () => { layout(); lastT = -1; request(); });
  await document.fonts.ready;
  request();
})();
