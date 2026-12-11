import {
  ARRIVE, BANKRUPT_AT, BAY, COLOURS, FABRIC_SHARE, FIRST_NAMES, FOOTPRINTS, INBOX_DAYS, LAST_NAMES,
  LATE_PENALTY_PER_DAY, MACHINES, MAX_STOREYS, MIN_PAYOUT_SHARE, RENT, REP_EXPIRE, REP_LATE, REP_ON_TIME,
  SELL_SHARE, SKILL_CAP_DAYS, SKILL_PER_DAY, START_CASH, START_REP, STYLES, TIERS, WORK, storeyPrice,
} from "./catalogue";

const rand = (lo, hi) => lo + Math.random() * (hi - lo);
const randInt = (lo, hi) => Math.floor(rand(lo, hi + 1));
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const roundTo = (n, unit) => Math.round(n / unit) * unit;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

export const clock = (hour) => `${String(Math.floor(hour)).padStart(2, "0")}:${String(Math.floor((hour % 1) * 60)).padStart(2, "0")}`;

export function tierIndex(state) {
  let index = 0;
  TIERS.forEach((tier, i) => {
    if (state.rep >= tier.rep && state.delivered >= tier.delivered) index = i;
  });
  return index;
}

export function slotCount(state) {
  const fp = FOOTPRINTS[state.footprint];
  return fp.cols * BAY.cols * fp.rows * BAY.rows * state.storeys;
}

export function rentFor(state) {
  return RENT.base + RENT.perSlot * slotCount(state);
}

export function skillOf(worker) {
  return worker.base + Math.min(worker.daysWorked, SKILL_CAP_DAYS) * SKILL_PER_DAY;
}

export function wageBill(state) {
  return state.workers.reduce((sum, w) => sum + w.wage, 0);
}

export function available(order, stage) {
  const i = order.stages.indexOf(stage);
  if (i < 0) return 0;
  const upstream = i === 0 ? order.pieces : order.done[order.stages[i - 1]];
  return upstream - order.done[stage];
}

export function progress(order) {
  const last = order.stages[order.stages.length - 1];
  return order.done[last] / order.pieces;
}

export function daysLeft(state, order) {
  return order.dueDay - state.day;
}

function log(state, text, tone = "") {
  state.log = [{ day: state.day, hour: state.hour, text, tone, id: state.nextId++ }, ...state.log].slice(0, 40);
}

function makeName(taken) {
  for (let i = 0; i < 50; i++) {
    const name = `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
    if (!taken.has(name)) return name;
  }
  return `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
}

function makeCandidate(state) {
  const taken = new Set([...state.workers, ...state.candidates].map((w) => w.name));
  const base = roundTo(rand(0.9, 1.35), 0.05);
  return {
    id: `c${state.nextId++}`,
    name: makeName(taken),
    base,
    daysWorked: 0,
    wage: roundTo(700 + (base - 0.9) * 1400 + rand(-80, 80), 50),
  };
}

function makeOrder(state) {
  const t = tierIndex(state);
  const tier = TIERS[t];
  const style = pick(STYLES.filter((s) => (s.tier || 1) <= t + 1));
  const pieces = roundTo(rand(tier.pieces[0], tier.pieces[1]) * (0.85 + state.rep / 200), 10);
  const embroider = Math.random() < tier.embroider;
  const stages = ["cut", "sew", ...(embroider ? ["embroider"] : []), ...(style.press ? ["press"] : []), "qc", "pack"];
  const unit = style.price * tier.priceMul * (embroider ? 1.35 : 1) * rand(0.9, 1.1);
  const payout = roundTo(unit * pieces, 100);
  return {
    id: `o${state.nextId++}`,
    code: `ORD-${state.nextOrder++}`,
    client: pick(tier.clients),
    tier: t,
    style: style.id,
    styleName: style.name,
    colour: pick(COLOURS),
    pieces,
    stages,
    payout,
    fabricCost: roundTo(payout * FABRIC_SHARE, 100),
    dueDay: state.day + randInt(tier.deadline[0], tier.deadline[1]),
    expiresDay: state.day + INBOX_DAYS,
    state: "inbox",
    done: Object.fromEntries(stages.map((s) => [s, 0])),
  };
}

function machineAt(state, storey, col, row) {
  return state.machines.find((m) => m.storey === storey && m.col === col && m.row === row);
}

export function freeSlots(state) {
  const fp = FOOTPRINTS[state.footprint];
  const slots = [];
  for (let storey = 0; storey < state.storeys; storey++) {
    for (let row = 0; row < fp.rows * BAY.rows; row++) {
      for (let col = 0; col < fp.cols * BAY.cols; col++) {
        if (!machineAt(state, storey, col, row)) slots.push({ storey, col, row });
      }
    }
  }
  return slots;
}

function placeMachine(state, type, slot) {
  const machine = { id: `m${state.nextId++}`, type, ...slot, workerId: null, orderId: null, active: false };
  state.machines.push(machine);
  state.dirty = true;
  return machine;
}

function addWorker(state, candidate) {
  const worker = { ...candidate, id: `w${state.nextId++}`, machineId: null, hiredDay: state.day, workedToday: false };
  state.workers.push(worker);
  state.dirty = true;
  return worker;
}

export function newGame() {
  const state = {
    version: 1,
    day: 1,
    hour: ARRIVE - 0.25,
    cash: START_CASH,
    rep: START_REP,
    delivered: 0,
    onTime: 0,
    late: 0,
    earned: 0,
    footprint: 0,
    storeys: 1,
    machines: [],
    workers: [],
    candidates: [],
    orders: [],
    nextOrder: 101,
    nextId: 1,
    log: [],
    speed: 1,
    over: false,
    dispatches: 0,
    dirty: true,
    tutorial: 0,
  };
  placeMachine(state, "cutting", { storey: 0, col: 0, row: 0 });
  placeMachine(state, "sewing", { storey: 0, col: 1, row: 0 });
  placeMachine(state, "sewing", { storey: 0, col: 2, row: 0 });
  placeMachine(state, "qc", { storey: 0, col: 0, row: 1 });
  placeMachine(state, "packing", { storey: 0, col: 1, row: 1 });
  for (let i = 0; i < 3; i++) addWorker(state, makeCandidate(state));
  state.candidates = [makeCandidate(state), makeCandidate(state), makeCandidate(state)];
  state.orders = [makeOrder(state), makeOrder(state)];
  log(state, "Welcome to your workshop in Thamel. Two orders are waiting in the inbox.", "good");
  return state;
}

export function accept(state, orderId) {
  const order = state.orders.find((o) => o.id === orderId);
  if (!order || order.state !== "inbox") return;
  if (state.cash < order.fabricCost) {
    log(state, `Not enough cash for ${order.code}'s fabric.`, "bad");
    return;
  }
  state.cash -= order.fabricCost;
  order.state = "active";
  order.acceptedDay = state.day;
  state.dirty = true;
  log(state, `Accepted ${order.code} from ${order.client}: ${order.pieces} × ${order.styleName}.`);
}

export function decline(state, orderId) {
  const order = state.orders.find((o) => o.id === orderId);
  if (!order || order.state !== "inbox") return;
  order.state = "declined";
}

export function buyMachine(state, type, slot) {
  const spec = MACHINES[type];
  if (!spec || state.cash < spec.price) return false;
  if (machineAt(state, slot.storey, slot.col, slot.row)) return false;
  state.cash -= spec.price;
  placeMachine(state, type, slot);
  log(state, `Bought a ${spec.name.toLowerCase()}.`);
  return true;
}

export function sellMachine(state, machineId) {
  const machine = state.machines.find((m) => m.id === machineId);
  if (!machine) return;
  const spec = MACHINES[machine.type];
  state.cash += Math.round(spec.price * SELL_SHARE);
  state.machines = state.machines.filter((m) => m.id !== machineId);
  for (const worker of state.workers) if (worker.machineId === machineId) worker.machineId = null;
  state.dirty = true;
  log(state, `Sold a ${spec.name.toLowerCase()} for ${Math.round(spec.price * SELL_SHARE).toLocaleString()}.`);
}

export function hire(state, candidateId) {
  const candidate = state.candidates.find((c) => c.id === candidateId);
  if (!candidate) return;
  state.candidates = state.candidates.filter((c) => c.id !== candidateId);
  addWorker(state, candidate);
  log(state, `${candidate.name} joined the team.`);
}

export function fire(state, workerId) {
  const worker = state.workers.find((w) => w.id === workerId);
  if (!worker) return;
  state.workers = state.workers.filter((w) => w.id !== workerId);
  for (const machine of state.machines) if (machine.workerId === workerId) machine.workerId = null;
  state.dirty = true;
  log(state, `${worker.name} left the team.`);
}

export function expand(state) {
  const next = FOOTPRINTS[state.footprint + 1];
  if (!next || state.cash < next.price) return false;
  state.cash -= next.price;
  state.footprint += 1;
  log(state, `Bought the plot next door. The floor is now ${next.name.toLowerCase()}.`, "good");
  return true;
}

export function addStorey(state) {
  const price = storeyPrice(state.storeys);
  if (state.storeys >= MAX_STOREYS || state.cash < price) return false;
  state.cash -= price;
  state.storeys += 1;
  log(state, `Built floor ${state.storeys}.`, "good");
  return true;
}

export function setSpeed(state, speed) {
  state.speed = speed;
}

function assign(state) {
  const demand = {};
  for (const order of state.orders) {
    if (order.state !== "active") continue;
    for (const stage of order.stages) demand[stage] = (demand[stage] || 0) + Math.max(0, available(order, stage));
  }
  const perStage = {};
  for (const m of state.machines) perStage[MACHINES[m.type].stage] = (perStage[MACHINES[m.type].stage] || 0) + 1;
  const pressure = (m) => {
    const stage = MACHINES[m.type].stage;
    return (demand[stage] || 0) / (perStage[stage] * MACHINES[m.type].rate);
  };
  const ranked = [...state.machines].sort((a, b) => pressure(b) - pressure(a));
  const workers = [...state.workers].sort((a, b) => skillOf(b) - skillOf(a));
  const byId = new Map(state.machines.map((m) => [m.id, m]));

  for (const m of state.machines) m.workerId = null;
  const placed = new Set();
  for (const worker of workers) {
    const current = worker.machineId && byId.get(worker.machineId);
    if (current && pressure(current) > 0) {
      current.workerId = worker.id;
      placed.add(worker.id);
    } else worker.machineId = null;
  }
  for (const machine of ranked) {
    if (machine.workerId) continue;
    const worker = workers.find((w) => !placed.has(w.id));
    if (!worker) break;
    worker.machineId = machine.id;
    machine.workerId = worker.id;
    placed.add(worker.id);
  }
  state.dirty = false;
}

function deliver(state, order) {
  const lateDays = Math.max(0, state.day - order.dueDay);
  const share = Math.max(MIN_PAYOUT_SHARE, 1 - lateDays * LATE_PENALTY_PER_DAY);
  const paid = Math.round(order.payout * share);
  order.state = "delivered";
  order.deliveredDay = state.day;
  order.paid = paid;
  order.lateDays = lateDays;
  state.cash += paid;
  state.earned += paid;
  state.delivered += 1;
  state.dispatches += 1;
  if (lateDays) {
    state.late += 1;
    state.rep = clamp(state.rep - REP_LATE, 0, 100);
    log(state, `${order.code} delivered ${lateDays} day${lateDays > 1 ? "s" : ""} late. Paid ${paid.toLocaleString()} of ${order.payout.toLocaleString()}.`, "bad");
  } else {
    state.onTime += 1;
    state.rep = clamp(state.rep + REP_ON_TIME, 0, 100);
    log(state, `${order.code} delivered on time to ${order.client}. Paid ${paid.toLocaleString()}.`, "good");
  }
  state.dirty = true;
}

function work(state, dt) {
  const active = state.orders.filter((o) => o.state === "active").sort((a, b) => a.dueDay - b.dueDay);
  const workerById = new Map(state.workers.map((w) => [w.id, w]));
  for (const machine of state.machines) {
    const worker = machine.workerId && workerById.get(machine.workerId);
    const spec = MACHINES[machine.type];
    machine.active = false;
    machine.orderId = null;
    if (!worker) continue;
    const order = active.find((o) => available(o, spec.stage) > 1e-6);
    if (!order) continue;
    const style = STYLES.find((s) => s.id === order.style);
    const effort = style.work[spec.stage] || 1;
    const amount = Math.min(available(order, spec.stage), (spec.rate * skillOf(worker) * dt) / effort);
    order.done[spec.stage] += amount;
    machine.active = true;
    machine.orderId = order.id;
    worker.workedToday = true;
  }
  for (const order of active) {
    if (progress(order) >= 1 - 1e-6) deliver(state, order);
  }
}

function endOfDay(state) {
  const wages = wageBill(state);
  state.cash -= wages;
  for (const worker of state.workers) {
    if (worker.workedToday) worker.daysWorked += 1;
    worker.workedToday = false;
  }
  log(state, `Paid ${wages.toLocaleString()} in wages.`);
}

function midnight(state) {
  state.day += 1;
  state.hour -= 24;
  const rent = rentFor(state);
  state.cash -= rent;
  for (const order of state.orders) {
    if (order.state === "inbox" && state.day > order.expiresDay) {
      order.state = "expired";
      state.rep = clamp(state.rep - REP_EXPIRE, 0, 100);
      log(state, `${order.client} took ${order.code} elsewhere.`, "bad");
    }
  }
  state.orders = state.orders.filter((o) => o.state === "active" || o.state === "inbox" || state.day - (o.deliveredDay || o.expiresDay || 0) < 6);
  const tier = TIERS[tierIndex(state)];
  const count = randInt(tier.perDay[0], tier.perDay[1]);
  for (let i = 0; i < count; i++) state.orders.push(makeOrder(state));
  state.candidates = [makeCandidate(state), makeCandidate(state), makeCandidate(state)];
  log(state, `Day ${state.day}. Rent ${rent.toLocaleString()}. ${count} new order${count > 1 ? "s" : ""} in the inbox.`);
  if (state.cash < BANKRUPT_AT) {
    state.over = true;
    log(state, "The bank has called in the overdraft. The workshop is closed.", "bad");
  }
}

const STEP = 0.05;

export function advance(state, hours) {
  if (state.over) return;
  let remaining = hours;
  while (remaining > 0) {
    const dt = Math.min(STEP, remaining);
    remaining -= dt;
    const before = state.hour;
    state.hour += dt;
    const open = state.hour >= WORK.start && state.hour < WORK.end;
    if (open) {
      if (state.dirty || Math.floor(before) !== Math.floor(state.hour)) assign(state);
      work(state, dt);
    }
    if (before < WORK.end && state.hour >= WORK.end) endOfDay(state);
    if (state.hour >= 24) midnight(state);
  }
}

export function isOpen(state) {
  return state.hour >= WORK.start && state.hour < WORK.end;
}

export function staffOnSite(state) {
  return state.hour >= ARRIVE && state.hour < WORK.end + 0.01;
}
