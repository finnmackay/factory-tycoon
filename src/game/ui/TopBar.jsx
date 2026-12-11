import { TIERS, WORK } from "../sim/catalogue";
import { clock, rentFor, tierIndex, wageBill } from "../sim/game";
import { money, shortMoney } from "./format";

const SPEEDS = [
  { value: 0, label: "❚❚", title: "Pause (space)" },
  { value: 1, label: "1×", title: "Normal speed" },
  { value: 2, label: "2×", title: "Double speed" },
  { value: 4, label: "4×", title: "Fast" },
];

export function TopBar({ state, onSpeed, night }) {
  const tier = tierIndex(state);
  const next = TIERS[tier + 1];
  const burn = rentFor(state) + wageBill(state);
  return (
    <div className="ktycoon-top">
      <div className="kfloor-card kfloor-kpi">
        <span className="kfloor-eyebrow">Cash</span>
        <strong className={state.cash < 0 ? "is-bad" : ""}>{money(state.cash)}</strong>
        <span className="kfloor-kpi-c"><em className="is-bad">-{shortMoney(burn)}</em>a day in rent and wages</span>
      </div>
      <div className="kfloor-card kfloor-kpi ktycoon-clock">
        <span className="kfloor-eyebrow">Day {state.day}</span>
        <strong className="mono">{clock(state.hour)} <small>{night ? "night" : state.hour < WORK.start ? "morning" : "open"}</small></strong>
        <div className="ktycoon-speeds" role="group" aria-label="Game speed">
          {SPEEDS.map((s) => (
            <button key={s.value} type="button" title={s.title} className={state.speed === s.value ? "is-active" : ""} onClick={() => onSpeed(s.value)}>
              {s.label}
            </button>
          ))}
        </div>
      </div>
      <div className="kfloor-card kfloor-kpi ktycoon-rep">
        <span className="kfloor-eyebrow">Reputation · {TIERS[tier].name}</span>
        <strong>{Math.round(state.rep)}<small>/100</small></strong>
        <div className="ktycoon-bar"><i style={{ width: `${state.rep}%` }} /></div>
        <span className="kfloor-kpi-c">
          {next ? `${next.name} at ${next.rep} rep and ${next.delivered} deliveries` : `${state.delivered} delivered · ${state.onTime} on time`}
        </span>
      </div>
    </div>
  );
}

export function CameraButtons({ camera }) {
  return (
    <div className="kfloor-card kfloor-cam">
      <button type="button" title="Zoom in" onClick={() => camera.current?.zoomBy(1.25)}>+</button>
      <button type="button" title="Zoom out" onClick={() => camera.current?.zoomBy(0.8)}>-</button>
      <button type="button" title="Rotate" onClick={() => camera.current?.rotate()}>↻</button>
      <button type="button" title="Reset view" onClick={() => camera.current?.reset()}>Fit</button>
    </div>
  );
}

export function FloorPicker({ storeys, floor, onPick }) {
  return (
    <div className="kfloor-card kfloor-cam ktycoon-floors" role="group" aria-label="Floor">
      {Array.from({ length: storeys }, (_, i) => storeys - 1 - i).map((i) => (
        <button key={i} type="button" className={i === floor ? "is-active" : ""} title={`Floor ${i + 1}`} onClick={() => onPick(i)}>{i + 1}</button>
      ))}
    </div>
  );
}
