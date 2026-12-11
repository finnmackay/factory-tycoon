import { useState } from "react";
import { MACHINES, STAGE_LABEL, STYLES, TIERS, WORK } from "../sim/catalogue";
import { daysLeft, progress } from "../sim/game";
import { money, plural } from "./format";

const TABS = ["inbox", "active", "done"];
const TAB_LABEL = { inbox: "Inbox", active: "In work", done: "Done" };

function sewingDays(state, order) {
  const style = STYLES.find((s) => s.id === order.style);
  const machines = state.machines.filter((m) => m.type === "sewing").length;
  if (!machines) return null;
  const hours = (order.pieces * (style.work.sew || 1)) / (MACHINES.sewing.rate * machines);
  return hours / (WORK.end - WORK.start);
}

function missing(state, order) {
  const owned = new Set(state.machines.map((m) => MACHINES[m.type].stage));
  return order.stages.filter((s) => !owned.has(s));
}

function Due({ state, order }) {
  const left = daysLeft(state, order);
  if (left < 0) return <small className="is-late">{plural(-left, "day")} late</small>;
  if (left === 0) return <small className="is-late">Due today</small>;
  return <small>Due in {plural(left, "day")}</small>;
}

function InboxCard({ state, order, onAccept, onDecline }) {
  const days = sewingDays(state, order);
  const lacks = missing(state, order);
  const canPay = state.cash >= order.fabricCost;
  const expires = order.expiresDay - state.day;
  return (
    <li className="ktycoon-order">
      <div className="ktycoon-order-h">
        <div>
          <b>{order.client}</b>
          <span className="ktycoon-tier">{TIERS[order.tier].name}</span>
        </div>
        <span className="mono">{order.code}</span>
      </div>
      <p>
        <i className="ktycoon-swatch" style={{ background: order.colour.hex }} />
        {order.pieces} × {order.styleName} in {order.colour.name}
      </p>
      <dl>
        <div><dt>Pays</dt><dd>{money(order.payout)}</dd></div>
        <div><dt>Fabric now</dt><dd className={canPay ? "" : "is-late"}>{money(order.fabricCost)}</dd></div>
        <div><dt>Deadline</dt><dd>Day {order.dueDay} · {plural(daysLeft(state, order), "day")}</dd></div>
        <div><dt>Sewing</dt><dd>{days == null ? "No sewing machines" : days < 0.5 ? "Under half a day" : `About ${plural(Math.ceil(days), "day")}`}</dd></div>
      </dl>
      <div className="ktycoon-stages">
        {order.stages.map((s) => (
          <span key={s} className={lacks.includes(s) ? "is-missing" : ""}>{STAGE_LABEL[s]}</span>
        ))}
      </div>
      {lacks.length > 0 && <p className="ktycoon-warn">You have no {lacks.map((s) => STAGE_LABEL[s].toLowerCase()).join(" or ")} machine. The order will stall there.</p>}
      <div className="ktycoon-actions">
        <button type="button" className="is-primary" disabled={!canPay} onClick={onAccept}>Accept</button>
        <button type="button" onClick={onDecline}>Decline</button>
        <small>{expires <= 0 ? "Expires tonight" : `Expires in ${plural(expires, "day")}`}</small>
      </div>
    </li>
  );
}

function ActiveCard({ state, order, selected, onSelect }) {
  return (
    <li className={`ktycoon-order is-active${selected ? " is-selected" : ""}`}>
      <button type="button" className="ktycoon-order-pick" onClick={onSelect}>
        <div className="ktycoon-order-h">
          <div>
            <b>{order.code}</b>
            <span>{order.client}</span>
          </div>
          <Due state={state} order={order} />
        </div>
        <p>
          <i className="ktycoon-swatch" style={{ background: order.colour.hex }} />
          {order.pieces} × {order.styleName} · {Math.round(progress(order) * 100)}%
        </p>
        <div className="ktycoon-pipeline">
          {order.stages.map((s) => (
            <div key={s} title={`${STAGE_LABEL[s]}: ${Math.floor(order.done[s])} of ${order.pieces}`}>
              <i style={{ width: `${(order.done[s] / order.pieces) * 100}%` }} />
              <span>{STAGE_LABEL[s]}</span>
            </div>
          ))}
        </div>
      </button>
    </li>
  );
}

function DoneCard({ order }) {
  const outcome = order.state === "delivered"
    ? order.lateDays ? `Late by ${plural(order.lateDays, "day")} · paid ${money(order.paid)}` : `On time · paid ${money(order.paid)}`
    : order.state === "expired" ? "Expired in the inbox" : "Declined";
  return (
    <li className={`ktycoon-order is-done${order.state === "delivered" && !order.lateDays ? " is-good" : ""}`}>
      <div className="ktycoon-order-h">
        <div>
          <b>{order.code}</b>
          <span>{order.client}</span>
        </div>
        <span className="mono">{order.pieces} pcs</span>
      </div>
      <p>{outcome}</p>
    </li>
  );
}

export function OrdersPanel({ state, selection, onAccept, onDecline, onSelect }) {
  const [tab, setTab] = useState("inbox");
  const inbox = state.orders.filter((o) => o.state === "inbox");
  const active = state.orders.filter((o) => o.state === "active").sort((a, b) => a.dueDay - b.dueDay);
  const done = state.orders.filter((o) => !["inbox", "active"].includes(o.state)).reverse();
  const counts = { inbox: inbox.length, active: active.length, done: done.length };
  const shown = tab === "inbox" ? inbox : tab === "active" ? active : done;
  return (
    <div className="kfloor-card ktycoon-panel">
      <div className="kfloor-tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t} type="button" role="tab" className={tab === t ? "is-active" : ""} onClick={() => setTab(t)}>
            {TAB_LABEL[t]} <span>{counts[t]}</span>
          </button>
        ))}
      </div>
      <ul className="ktycoon-list">
        {shown.length === 0 && (
          <li className="kfloor-empty">
            {tab === "inbox" ? "No offers right now. New ones arrive overnight." : tab === "active" ? "Nothing in work. Accept an order from the inbox." : "Nothing finished yet."}
          </li>
        )}
        {tab === "inbox" && inbox.map((o) => <InboxCard key={o.id} state={state} order={o} onAccept={() => onAccept(o.id)} onDecline={() => onDecline(o.id)} />)}
        {tab === "active" && active.map((o) => <ActiveCard key={o.id} state={state} order={o} selected={selection?.type === "order" && selection.id === o.id} onSelect={() => onSelect({ type: "order", id: o.id })} />)}
        {tab === "done" && done.map((o) => <DoneCard key={o.id} order={o} />)}
      </ul>
    </div>
  );
}
