import { useCallback, useEffect, useRef, useState } from "react";
import { darknessAt } from "../floor/daylight";
import GameScene from "./scene/GameScene";
import { breakSpot, machineSpot, workerSpot } from "./scene/layout";
import { ARRIVE, MACHINES, WORK } from "./sim/catalogue";
import {
  accept, addStorey, advance, buyMachine, decline, expand, fire, freeSlots, hire, isOpen, newGame, sellMachine, setSpeed, staffOnSite,
} from "./sim/game";
import { clearGame, loadGame, saveGame } from "./sim/save";
import { BuildPanel } from "./ui/BuildPanel";
import { DetailPanel } from "./ui/DetailPanel";
import { money } from "./ui/format";
import { OrdersPanel } from "./ui/OrdersPanel";
import { CameraButtons, FloorPicker, TopBar } from "./ui/TopBar";

const HOURS_PER_SECOND = 0.5;
const NIGHT_RUSH = 6;
const SNAPSHOT_MS = 100;
const SAVE_MS = 5000;

const isNight = (state) => state.hour >= WORK.end + 0.4 || state.hour < ARRIVE - 0.3;

function buildView(state) {
  const orderById = new Map(state.orders.map((o) => [o.id, o]));
  const open = isOpen(state);
  const onSite = staffOnSite(state);
  const machines = state.machines.map((m) => ({
    ...m,
    cloth: m.active ? orderById.get(m.orderId)?.colour.hex : null,
    tag: open && !m.workerId ? "No staff" : null,
    tagTone: "is-hold",
  }));
  const machineById = new Map(state.machines.map((m) => [m.id, m]));
  let idle = 0;
  const workers = state.workers.map((w) => {
    const machine = w.machineId && machineById.get(w.machineId);
    return {
      id: w.id,
      name: w.name,
      kind: machine ? MACHINES[machine.type].kind : "generic",
      storey: machine ? machine.storey : 0,
      spot: machine ? workerSpot(machine) : breakSpot(idle++),
      present: onSite,
      busy: Boolean(machine?.active),
      idle: !machine,
    };
  });
  return { footprint: state.footprint, storeys: state.storeys, machines, workers, freeSlots: freeSlots(state), dispatches: state.dispatches };
}

function Tutorial({ step, onNext }) {
  const steps = [
    ["Welcome to Factory Tycoon", "You run a tiny garment workshop in Thamel. Orders come in overnight, you accept the ones you can make, and the team sews them through the day."],
    ["Accept an order", "Open the Inbox on the right. Fabric is paid up front, the rest on delivery. Keep an eye on the deadline: late deliveries cost money and reputation."],
    ["Keep the machines busy", "Three staff, five machines. Hire from the Staff tab so every machine runs, then buy more sewing machines: sewing is always the bottleneck."],
    ["Grow", "When cash allows, buy the plot next door or build a floor on top. Reputation unlocks bigger clients and better prices."],
  ];
  const [title, body] = steps[step];
  return (
    <div className="kfloor-card ktycoon-tutorial">
      <span className="kfloor-eyebrow">{step + 1} of {steps.length}</span>
      <h3>{title}</h3>
      <p>{body}</p>
      <div className="ktycoon-actions">
        <button type="button" className="is-primary" onClick={onNext}>{step + 1 === steps.length ? "Let's go" : "Next"}</button>
      </div>
    </div>
  );
}

function GameOver({ state, onRestart }) {
  return (
    <div className="ktycoon-overlay">
      <div className="kfloor-card ktycoon-tutorial">
        <span className="kfloor-eyebrow">Day {state.day}</span>
        <h3>The workshop has closed</h3>
        <p>The overdraft ran past {money(-50000)}. You delivered {state.delivered} orders and earned {money(state.earned)} along the way.</p>
        <div className="ktycoon-actions">
          <button type="button" className="is-primary" onClick={onRestart}>Start again</button>
        </div>
      </div>
    </div>
  );
}

export default function Game() {
  const stateRef = useRef(null);
  if (!stateRef.current) stateRef.current = loadGame() || newGame();
  const [, setTick] = useState(0);
  const [placing, setPlacing] = useState(null);
  const [selection, setSelection] = useState(null);
  const [vanOut, setVanOut] = useState(false);
  const [menu, setMenu] = useState(false);
  const [floor, setFloor] = useState(0);
  const [sheet, setSheet] = useState("orders");
  const camera = useRef(null);
  const state = stateRef.current;
  const shownFloor = Math.min(floor, state.storeys - 1);

  const refresh = useCallback(() => setTick((t) => t + 1), []);
  const act = useCallback((fn) => {
    fn(stateRef.current);
    saveGame(stateRef.current);
    refresh();
  }, [refresh]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let lastSnapshot = last;
    let lastSave = last;
    const frame = (now) => {
      const s = stateRef.current;
      const seconds = Math.min(0.25, (now - last) / 1000);
      last = now;
      if (s.speed > 0 && !s.over && s.tutorial >= 4) {
        advance(s, seconds * HOURS_PER_SECOND * s.speed * (isNight(s) ? NIGHT_RUSH : 1));
      }
      if (now - lastSnapshot > SNAPSHOT_MS) {
        lastSnapshot = now;
        refresh();
      }
      if (now - lastSave > SAVE_MS) {
        lastSave = now;
        saveGame(s);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [refresh]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === "INPUT") return;
      if (e.key === "Escape") {
        setPlacing(null);
        setSelection(null);
        setMenu(false);
      }
      if (e.key === " ") {
        e.preventDefault();
        act((s) => setSpeed(s, s.speed ? 0 : 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [act]);

  const select = useCallback((picked) => {
    setSelection(picked);
    const machineId = picked?.type === "machine" ? picked.id : picked?.type === "worker" ? stateRef.current.workers.find((w) => w.id === picked.id)?.machineId : null;
    const machine = machineId && stateRef.current.machines.find((m) => m.id === machineId);
    if (machine) {
      setFloor(machine.storey);
      camera.current?.focus(machineSpot(machine));
    }
  }, []);

  const place = (slot) => {
    const type = placing;
    act((s) => {
      if (buyMachine(s, type, slot) && (s.cash < MACHINES[type].price || freeSlots(s).length === 0)) setPlacing(null);
    });
  };

  const restart = () => {
    clearGame();
    stateRef.current = newGame();
    setPlacing(null);
    setSelection(null);
    setMenu(false);
    refresh();
  };

  const view = buildView(state);
  const darkness = darknessAt(state.hour);
  const night = isNight(state);

  return (
    <div className="kfloor ktycoon" style={{ "--night": darkness }}>
      <div className="kfloor-scene">
        <GameScene
          view={view}
          floor={shownFloor}
          placing={placing}
          selection={selection}
          onSelect={select}
          onPlace={place}
          cameraHandle={camera}
          darkness={darkness}
          onVanTrip={setVanOut}
        />
      </div>
      <div className="ktycoon-hud">
        <div className="ktycoon-hud-tl">
          <TopBar state={state} night={night} onSpeed={(speed) => act((s) => setSpeed(s, speed))} />
          <div className="ktycoon-under">
            <CameraButtons camera={camera} />
            {state.storeys > 1 && <FloorPicker storeys={state.storeys} floor={shownFloor} onPick={setFloor} />}
            <button type="button" className="kfloor-card ktycoon-menu-btn" onClick={() => setMenu((m) => !m)}>Menu</button>
            {vanOut && <span className="kfloor-live is-demo"><i />Van out delivering</span>}
          </div>
          {menu && (
            <div className="kfloor-card ktycoon-menu">
              <p>Your game saves itself in this browser.</p>
              <button type="button" onClick={() => { if (window.confirm("Start a new game? The current one is lost.")) restart(); }}>New game</button>
              <button type="button" onClick={() => act((s) => { s.tutorial = 0; })}>Show the tutorial again</button>
            </div>
          )}
        </div>
        <div className="ktycoon-sheet-tabs" role="tablist">
          {[["orders", "Orders"], ["build", "Build"], ["log", "Log"]].map(([id, label]) => (
            <button key={id} type="button" role="tab" className={sheet === id ? "is-active" : ""} onClick={() => setSheet(id)}>{label}</button>
          ))}
        </div>
        <div className={`ktycoon-hud-tr${sheet === "orders" ? " is-shown" : ""}`}>
          <OrdersPanel
            state={state}
            selection={selection}
            onAccept={(id) => act((s) => accept(s, id))}
            onDecline={(id) => act((s) => decline(s, id))}
            onSelect={select}
          />
        </div>
        <div className={`ktycoon-hud-bl${sheet === "log" ? " is-shown" : ""}`}>
          <DetailPanel
            state={state}
            selection={selection}
            onClose={() => setSelection(null)}
            onSell={(id) => { act((s) => sellMachine(s, id)); setSelection(null); }}
            onFire={(id) => { act((s) => fire(s, id)); setSelection(null); }}
          />
        </div>
        <div className={`ktycoon-hud-br${sheet === "build" ? " is-shown" : ""}`}>
          <BuildPanel
            state={state}
            placing={placing}
            selection={selection}
            onPlace={setPlacing}
            onHire={(id) => act((s) => hire(s, id))}
            onFire={(id) => { act((s) => fire(s, id)); setSelection(null); }}
            onExpand={() => act(expand)}
            onStorey={() => act((s) => { if (addStorey(s)) setFloor(s.storeys - 1); })}
            onSelect={select}
          />
        </div>
        {placing && (
          <div className="ktycoon-banner">
            <span>Click a glowing slot to place the {MACHINES[placing].name.toLowerCase()}.</span>
            <button type="button" onClick={() => setPlacing(null)}>Cancel</button>
          </div>
        )}
        {state.tutorial < 4 && !state.over && (
          <div className="ktycoon-overlay is-soft">
            <Tutorial step={state.tutorial} onNext={() => act((s) => { s.tutorial += 1; })} />
          </div>
        )}
        {state.over && <GameOver state={state} onRestart={restart} />}
      </div>
    </div>
  );
}
