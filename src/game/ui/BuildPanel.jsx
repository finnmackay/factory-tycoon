import { useState } from "react";
import { FOOTPRINTS, MACHINES, MACHINE_TYPES, MAX_STOREYS, RENT, STAGE_LABEL, storeyPrice } from "../sim/catalogue";
import { freeSlots, rentFor, skillOf, slotCount, tierIndex } from "../sim/game";
import { money, plural, stars } from "./format";

const TABS = ["machines", "staff", "expand"];
const TAB_LABEL = { machines: "Machines", staff: "Staff", expand: "Expand" };

function MachinesTab({ state, placing, onPlace }) {
  const free = freeSlots(state).length;
  const tier = tierIndex(state) + 1;
  return (
    <ul className="ktycoon-list">
      <li className="ktycoon-note">{free ? `${plural(free, "free slot")} on the floor.` : "No free slots. Expand the floor or sell a machine."}</li>
      {MACHINE_TYPES.map((type) => {
        const spec = MACHINES[type];
        const owned = state.machines.filter((m) => m.type === type).length;
        const locked = (spec.tier || 1) > tier;
        const can = !locked && state.cash >= spec.price && free > 0;
        return (
          <li key={type} className={`ktycoon-item${placing === type ? " is-selected" : ""}`}>
            <div className="ktycoon-item-main">
              <b>{spec.name} <span className="mono">×{owned}</span></b>
              <small>{spec.blurb}</small>
              <small>{STAGE_LABEL[spec.stage]} · {spec.rate} pcs/hour with one worker</small>
            </div>
            <div className="ktycoon-item-side">
              <span className="mono">{money(spec.price)}</span>
              {locked ? <small>Needs tier {spec.tier}</small> : (
                <button type="button" className="is-primary" disabled={!can} onClick={() => onPlace(placing === type ? null : type)}>
                  {placing === type ? "Cancel" : "Place"}
                </button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function StaffTab({ state, onHire, onFire, onSelect, selection }) {
  const machineOf = (w) => state.machines.find((m) => m.id === w.machineId);
  const idle = state.workers.filter((w) => !w.machineId).length;
  return (
    <ul className="ktycoon-list">
      <li className="ktycoon-note">
        {plural(state.workers.length, "worker")} for {plural(state.machines.length, "machine")}.
        {idle > 0 && state.workers.length > state.machines.length ? ` ${plural(idle, "person")} with nothing to run.` : ""}
        {state.machines.length > state.workers.length ? ` ${plural(state.machines.length - state.workers.length, "machine")} standing idle.` : ""}
      </li>
      {state.workers.map((w) => {
        const machine = machineOf(w);
        return (
          <li key={w.id} className={`ktycoon-item${selection?.type === "worker" && selection.id === w.id ? " is-selected" : ""}`}>
            <button type="button" className="ktycoon-item-main" onClick={() => onSelect({ type: "worker", id: w.id })}>
              <b>{w.name} <span className="ktycoon-stars">{stars(skillOf(w))}</span></b>
              <small>{machine ? `At the ${MACHINES[machine.type].name.toLowerCase()}` : "Nothing to run"} · {plural(w.daysWorked, "day")} here</small>
            </button>
            <div className="ktycoon-item-side">
              <span className="mono">{money(w.wage)}/day</span>
              <button type="button" onClick={() => onFire(w.id)}>Let go</button>
            </div>
          </li>
        );
      })}
      <li className="ktycoon-subhead">Looking for work today</li>
      {state.candidates.length === 0 && <li className="kfloor-empty">Nobody else today. Check back tomorrow.</li>}
      {state.candidates.map((c) => (
        <li key={c.id} className="ktycoon-item">
          <div className="ktycoon-item-main">
            <b>{c.name} <span className="ktycoon-stars">{stars(c.base)}</span></b>
            <small>{c.base >= 1.25 ? "Experienced machinist" : c.base >= 1.05 ? "Some factory experience" : "New to the trade"}</small>
          </div>
          <div className="ktycoon-item-side">
            <span className="mono">{money(c.wage)}/day</span>
            <button type="button" className="is-primary" onClick={() => onHire(c.id)}>Hire</button>
          </div>
        </li>
      ))}
    </ul>
  );
}

function ExpandTab({ state, onExpand, onStorey }) {
  const now = FOOTPRINTS[state.footprint];
  const next = FOOTPRINTS[state.footprint + 1];
  const storey = storeyPrice(state.storeys);
  const slotsPerStorey = slotCount(state) / state.storeys;
  return (
    <ul className="ktycoon-list">
      <li className="ktycoon-note">
        {now.name} on {plural(state.storeys, "floor")}: {plural(slotCount(state), "slot")}. Rent {money(rentFor(state))} a day ({money(RENT.perSlot)} a slot).
      </li>
      <li className="ktycoon-item">
        <div className="ktycoon-item-main">
          <b>Buy the plot next door</b>
          <small>{next ? `${next.name}: ${next.cols * 3 * next.rows * 2 - slotsPerStorey} more slots on every floor.` : "You own the whole street."}</small>
        </div>
        <div className="ktycoon-item-side">
          {next && <span className="mono">{money(next.price)}</span>}
          {next && <button type="button" className="is-primary" disabled={state.cash < next.price} onClick={onExpand}>Buy</button>}
        </div>
      </li>
      <li className="ktycoon-item">
        <div className="ktycoon-item-main">
          <b>Build a floor on top</b>
          <small>{state.storeys < MAX_STOREYS ? `Floor ${state.storeys + 1}: another ${plural(slotsPerStorey, "slot")}. Buy the plot first if you can, floors multiply it.` : "Four floors is as high as the council allows."}</small>
        </div>
        <div className="ktycoon-item-side">
          {state.storeys < MAX_STOREYS && <span className="mono">{money(storey)}</span>}
          {state.storeys < MAX_STOREYS && <button type="button" className="is-primary" disabled={state.cash < storey} onClick={onStorey}>Build</button>}
        </div>
      </li>
    </ul>
  );
}

export function BuildPanel({ state, placing, selection, onPlace, onHire, onFire, onExpand, onStorey, onSelect }) {
  const [tab, setTab] = useState("machines");
  return (
    <div className="kfloor-card ktycoon-panel">
      <div className="kfloor-tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t} type="button" role="tab" className={tab === t ? "is-active" : ""} onClick={() => setTab(t)}>
            {TAB_LABEL[t]}
          </button>
        ))}
      </div>
      {tab === "machines" && <MachinesTab state={state} placing={placing} onPlace={onPlace} />}
      {tab === "staff" && <StaffTab state={state} onHire={onHire} onFire={onFire} onSelect={onSelect} selection={selection} />}
      {tab === "expand" && <ExpandTab state={state} onExpand={onExpand} onStorey={onStorey} />}
    </div>
  );
}
