export const STAGES = ["cut", "sew", "embroider", "press", "qc", "pack"];
export const STAGE_LABEL = {
  cut: "Cutting",
  sew: "Sewing",
  embroider: "Embroidery",
  press: "Pressing",
  qc: "Quality check",
  pack: "Packing",
};

export const MACHINES = {
  cutting: { name: "Cutting table", stage: "cut", rate: 60, price: 90000, kind: "cutting", blurb: "Lays and cuts fabric. One table keeps several sewing machines fed." },
  sewing: { name: "Sewing machine", stage: "sew", rate: 14, price: 60000, kind: "stitching", blurb: "The slow step. Most factories are sewing machines wall to wall." },
  press: { name: "Steam press", stage: "press", rate: 40, price: 70000, kind: "pressing", blurb: "Needed for hoodies, bottoms and anything with a seam to set." },
  embroidery: { name: "Embroidery head", stage: "embroider", rate: 16, price: 260000, kind: "embellishment", tier: 2, blurb: "Unlocks embroidered orders, which pay a third more." },
  qc: { name: "QC bench", stage: "qc", rate: 55, price: 40000, kind: "qc", blurb: "Every piece is checked before it goes in a box." },
  packing: { name: "Packing table", stage: "pack", rate: 80, price: 30000, kind: "packing", blurb: "Folds, bags and boxes finished pieces for the van." },
};
export const MACHINE_TYPES = Object.keys(MACHINES);
export const SELL_SHARE = 0.5;

export const STYLES = [
  { id: "tee", name: "Loose Fit Tee", price: 420, work: { sew: 1 } },
  { id: "tank", name: "Slim Fit Tank", price: 360, work: { sew: 0.85 } },
  { id: "longsleeve", name: "Regular Fit Long Sleeve", price: 520, work: { sew: 1.25 } },
  { id: "shorts", name: "Regular Fit Shorts", price: 560, work: { sew: 1.2 }, press: true },
  { id: "sweatpants", name: "Loose Fit Sweatpants", price: 820, work: { sew: 1.6 }, press: true },
  { id: "hoodie", name: "Regular Fit Hoodie", price: 1350, work: { sew: 2.2, cut: 1.3 }, press: true, tier: 2 },
  { id: "jacket", name: "Windcheater Jacket", price: 1900, work: { sew: 2.8, cut: 1.4 }, press: true, tier: 3 },
  { id: "jeans", name: "Straight Fit Jeans", price: 1600, work: { sew: 2.5, cut: 1.3 }, press: true, tier: 3 },
];

export const COLOURS = [
  { name: "Black", hex: "#1A1A1A" },
  { name: "White", hex: "#F2F2EE" },
  { name: "Forest", hex: "#1F6E4C" },
  { name: "Sage", hex: "#8FAE8B" },
  { name: "Navy", hex: "#27506B" },
  { name: "Rust", hex: "#B5552F" },
  { name: "Clay", hex: "#C58A6A" },
  { name: "Sky", hex: "#7FB3D5" },
  { name: "Oat", hex: "#D9CBB1" },
  { name: "Indigo", hex: "#3B3F8C" },
  { name: "Blush", hex: "#E8A9B8" },
  { name: "Charcoal", hex: "#4A4A4F" },
];

export const TIERS = [
  {
    name: "Thamel workshop",
    rep: 0,
    delivered: 0,
    clients: ["Thamel Tees", "Patan Atelier", "Lumbini Yoga Co", "Boudha Prints"],
    pieces: [40, 160],
    priceMul: 0.9,
    deadline: [5, 9],
    perDay: [1, 2],
    embroider: 0,
  },
  {
    name: "Kathmandu brands",
    rep: 45,
    delivered: 4,
    clients: ["Himalayan Outfitters", "Everest Base Apparel", "Kora Studio", "Northbound Supply", "Sherpa Trail Co"],
    pieces: [150, 500],
    priceMul: 1.05,
    deadline: [5, 10],
    perDay: [1, 3],
    embroider: 0.3,
  },
  {
    name: "Export",
    rep: 70,
    delivered: 12,
    clients: ["Bristol Bouldering", "Peak & Pine", "Virli", "Blend London", "Meadowell", "Copenhagen Basics"],
    pieces: [400, 1500],
    priceMul: 1.3,
    deadline: [7, 14],
    perDay: [1, 3],
    embroider: 0.5,
  },
];

export const BAY = { cols: 3, rows: 2 };
export const FOOTPRINTS = [
  { cols: 1, rows: 1, price: 0, name: "One bay" },
  { cols: 2, rows: 1, price: 350000, name: "Two bays wide" },
  { cols: 2, rows: 2, price: 700000, name: "Four bays" },
  { cols: 3, rows: 2, price: 1200000, name: "Six bays" },
];
export const MAX_STOREYS = 4;
export const storeyPrice = (storeysOwned) => 900000 * storeysOwned;

export const RENT = { base: 2500, perSlot: 120 };
export const WORK = { start: 9, end: 18 };
export const ARRIVE = 8.5;
export const START_CASH = 400000;
export const START_REP = 30;
export const FABRIC_SHARE = 0.38;
export const LATE_PENALTY_PER_DAY = 0.08;
export const MIN_PAYOUT_SHARE = 0.3;
export const INBOX_DAYS = 2;
export const REP_ON_TIME = 3;
export const REP_LATE = 6;
export const REP_DECLINE = 0;
export const REP_EXPIRE = 2;
export const BANKRUPT_AT = -50000;
export const SKILL_PER_DAY = 0.02;
export const SKILL_CAP_DAYS = 30;

export const FIRST_NAMES = [
  "Sita", "Anmol", "Anusha", "Monika", "Sunam", "Sarbagya", "Sudhansu", "Bedhant", "Prakash", "Rojina",
  "Bikash", "Sabina", "Dipesh", "Kripa", "Nabin", "Sunita", "Rajan", "Asmita", "Kiran", "Pratima",
  "Suresh", "Laxmi", "Binod", "Sarita", "Manish", "Pooja", "Ramesh", "Nisha", "Santosh", "Gita",
];
export const LAST_NAMES = [
  "Gurung", "Tamang", "Shrestha", "Rai", "Magar", "Lama", "Karki", "Thapa", "Maharjan", "Limbu",
  "Sherpa", "Adhikari", "Basnet", "Khadka", "Pradhan", "Dahal", "Bhattarai", "Koirala", "Ghale", "Poudel",
];
