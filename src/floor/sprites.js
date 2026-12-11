import * as THREE from "three";

export const FRAME = { w: 8, h: 14 };

// [first frame, frame count, frames per second] on the one-row sheet.
export const ANIMS = {
  idle: [0, 2, 2],
  walk: [2, 4, 7],
  work: [6, 4, 4],
  wave: [10, 2, 5],
};
export const FRAME_COUNT = 12;

const OUTLINE = "#2b2233";
const EYE = "#2a1f1a";
const SHOE = "#2b2233";
const SKIN = ["#ffd9b0", "#f4c08e", "#e0a070", "#c68050", "#a5633c"];
const HAIR = ["#1d1a22", "#33241c", "#5a3a22", "#8a4a26", "#b0302a", "#8c8c96"];
const HAIR_STYLES = ["short", "long", "bald"];
const TROUSERS = ["#34406b", "#3a3a48", "#6b4a34", "#4d5c3a", "#27506b"];

export const KIND_COLOURS = {
  office: "#4f7df0",
  fabricStore: "#f59a23",
  cutting: "#ee5340",
  stitching: "#27b872",
  pressing: "#f266a2",
  embellishment: "#a468f2",
  qc: "#16b4c9",
  packing: "#f2c22b",
  dock: "#5b66d6",
  destination: "#5b66d6",
  generic: "#8f9bab",
};

const STEEL_DARK = "#7d8896";
const PAPER = "#fffdf5";

export function hash(text) {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
  return Math.abs(h);
}

// Every person with the same id always gets the same face, hair and trousers;
// the shirt and the tool come from the job they do.
export function lookFor(id, kind) {
  const h = hash(id);
  return {
    kind: KIND_COLOURS[kind] ? kind : "generic",
    skin: h % SKIN.length,
    hair: Math.floor(h / 5) % HAIR.length,
    style: Math.floor(h / 31) % HAIR_STYLES.length,
    trousers: Math.floor(h / 191) % TROUSERS.length,
  };
}

const lookKey = (look) => `${look.kind}:${look.skin}:${look.hair}:${look.style}:${look.trousers}`;

const LEGS = {
  stand: [[2, 2], [4, 2]],
  stepL: [[1, 2], [4, 1]],
  stepR: [[2, 1], [5, 2]],
};

// Arm heights for the left and right arm: 0 hangs at the side, 1 is raised to work.
function drawPerson(r, c, look, { bob = 0, legs = "stand", arms = [0, 0] }) {
  const y = bob;
  const style = HAIR_STYLES[look.style];
  LEGS[legs].forEach(([x, h]) => {
    r(x, 11, 2, h, c.trousers);
    r(x, 11 + h, 2, 1, SHOE);
  });
  r(1, y + 6, 6, 5, c.shirt);
  [0, 7].forEach((x, side) => {
    const lift = arms[side] * 2;
    r(x, y + 6 - lift, 1, 3, c.shirt);
    r(x, y + 9 - lift, 1, 1, c.skin);
  });
  r(1, y + 1, 6, 5, c.skin);
  r(2, y + 3, 1, 1, EYE);
  r(5, y + 3, 1, 1, EYE);
  if (style !== "bald") r(1, y, 6, 2, c.hair);
  if (style === "long") {
    r(1, y + 2, 1, 4, c.hair);
    r(6, y + 2, 1, 4, c.hair);
  }
}

const FRAMES = [
  {},
  { bob: 1 },
  { legs: "stepL" },
  { bob: 1 },
  { legs: "stepR" },
  { bob: 1 },
  { arms: [1, 0] },
  { arms: [0, 1], bob: 1 },
  { arms: [1, 0] },
  { arms: [0, 1], bob: 1 },
  { arms: [0, 1] },
  { arms: [0, 0] },
];

function outline(ctx, width, height, frameW = FRAME.w) {
  const image = ctx.getImageData(0, 0, width, height);
  const { data } = image;
  const solid = new Uint8Array(width * height);
  for (let i = 0; i < solid.length; i++) solid[i] = data[i * 4 + 3] > 0 ? 1 : 0;
  const ink = new THREE.Color(OUTLINE);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      if (solid[i]) continue;
      const frameX = x % frameW;
      const touches =
        (frameX > 0 && solid[i - 1]) ||
        (frameX < frameW - 1 && solid[i + 1]) ||
        (y > 0 && solid[i - width]) ||
        (y < height - 1 && solid[i + width]);
      if (!touches) continue;
      data[i * 4] = ink.r * 255;
      data[i * 4 + 1] = ink.g * 255;
      data[i * 4 + 2] = ink.b * 255;
      data[i * 4 + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
}

function pixelTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  return texture;
}

function paintSheet(look) {
  const canvas = document.createElement("canvas");
  canvas.width = FRAME.w * FRAME_COUNT;
  canvas.height = FRAME.h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const skin = SKIN[look.skin];
  const hair = HAIR[look.hair];
  const shirt = KIND_COLOURS[look.kind];
  const trousers = TROUSERS[look.trousers];
  const colours = { skin, hair, shirt, trousers };
  FRAMES.forEach((frame, i) => {
    const rect = (x, y, w, h, colour) => {
      if (w <= 0 || h <= 0) return;
      ctx.fillStyle = colour;
      ctx.fillRect(i * FRAME.w + x, y, w, h);
    };
    drawPerson(rect, colours, look, frame);
  });
  return canvas;
}

const sheets = new Map();

// One texture per distinct look, however many people share it.
export function spriteSheet(look) {
  const key = lookKey(look);
  if (!sheets.has(key)) sheets.set(key, pixelTexture(paintSheet(look)));
  return sheets.get(key);
}

const materials = new Map();

export function spriteMaterial(look) {
  const key = lookKey(look);
  if (!materials.has(key)) {
    materials.set(key, new THREE.MeshBasicMaterial({ map: spriteSheet(look), alphaTest: 0.5, toneMapped: false }));
  }
  return materials.get(key);
}

let shadow = null;

export function blobShadow() {
  if (shadow) return shadow;
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const fade = ctx.createRadialGradient(32, 32, 4, 32, 32, 32);
  fade.addColorStop(0, "rgba(20,16,30,0.42)");
  fade.addColorStop(0.6, "rgba(20,16,30,0.22)");
  fade.addColorStop(1, "rgba(20,16,30,0)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 64, 64);
  shadow = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false, toneMapped: false });
  return shadow;
}

export const EMOTE = { w: 15, h: 17 };

const EMOTE_INK = { r: "#f0425c", p: "#ffb3c0", g: "#1fae6a", o: "#f2681d", b: "#4f7df0", s: STEEL_DARK, h: "#ee5340", n: STEEL_DARK, t: "#f266a2", m: "#7a4fd6" };

const EMOTES = {
  heart: [".........", ".rr...rr.", "rprr.rrrr", "rprrrrrrr", "rrrrrrrrr", ".rrrrrrr.", "..rrrrr..", "...rrr...", "....r...."],
  check: [".........", "........g", ".......gg", "......gg.", "g....gg..", "gg..gg...", ".gggg....", "..gg.....", "........."],
  alert: ["...ooo...", "...ooo...", "...ooo...", "...ooo...", "...ooo...", "....o....", ".........", "...ooo...", "...ooo..."],
  sleep: ["bbbbb....", "...b.....", "..b......", ".b.......", "bbbbb....", ".....bbbb", ".......b.", "......b..", ".....bbbb"],
  scissors: ["s.......s", ".s.....s.", "..s...s..", "...s.s...", "....s....", "...s.s...", ".hh...hh.", "h..h.h..h", ".hh...hh."],
  needle: [".......nn", "......n.n", ".....nn..", "....nn...", "...nn..t.", "..nn..t..", ".nn.tt...", "n..t.....", "..t......"],
  note: ["...mmmmm.", "...m...m.", "...m...m.", "...m...m.", "...m...m.", ".mmm.mmm.", "mmmm.mmmm", ".mm...mm.", "........."],
};

// What someone at each kind of station thinks about between hearts and tunes.
export const KIND_EMOTE = { cutting: "scissors", stitching: "needle", embellishment: "needle", qc: "check" };

function paintEmote(name) {
  const canvas = document.createElement("canvas");
  canvas.width = EMOTE.w;
  canvas.height = EMOTE.h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = PAPER;
  ctx.fillRect(2, 1, 11, 13);
  ctx.fillRect(1, 2, 13, 11);
  ctx.fillRect(6, 14, 3, 1);
  ctx.fillRect(7, 15, 1, 1);
  EMOTES[name].forEach((row, y) => {
    [...row].forEach((ink, x) => {
      if (ink === ".") return;
      ctx.fillStyle = EMOTE_INK[ink];
      ctx.fillRect(3 + x, 3 + y, 1, 1);
    });
  });
  outline(ctx, EMOTE.w, EMOTE.h, EMOTE.w);
  return canvas;
}

// Bubbles and puffs are drawn over the scene so a wall never hides them.
function overlayMaterial(canvas) {
  return new THREE.MeshBasicMaterial({ map: pixelTexture(canvas), alphaTest: 0.5, transparent: true, depthTest: false, toneMapped: false });
}

const emotes = new Map();

export function emoteMaterial(name) {
  if (!emotes.has(name)) emotes.set(name, overlayMaterial(paintEmote(name)));
  return emotes.get(name);
}

export const PUFF = { size: 18, frames: 4 };

function paintPuff(frame) {
  const canvas = document.createElement("canvas");
  canvas.width = PUFF.size;
  canvas.height = PUFF.size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const reach = 2 + frame * 1.6;
  const blob = 6 - frame * 1.4;
  const middle = PUFF.size / 2;
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + 0.4;
    const size = Math.max(1, Math.round(blob - (i % 2)));
    ctx.fillStyle = i % 2 ? "#e4e0ee" : PAPER;
    ctx.fillRect(Math.round(middle + Math.cos(angle) * reach - size / 2), Math.round(middle + Math.sin(angle) * reach * 0.8 - size / 2), size, size);
  }
  outline(ctx, PUFF.size, PUFF.size, PUFF.size);
  return canvas;
}

const puffs = [];

export function puffMaterial(frame) {
  if (!puffs[frame]) puffs[frame] = overlayMaterial(paintPuff(frame));
  return puffs[frame];
}
