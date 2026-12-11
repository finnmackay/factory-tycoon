import { MACHINES, SELL_SHARE, STAGE_LABEL } from "../sim/catalogue";
import { clock, daysLeft, progress, skillOf } from "../sim/game";
import { money, plural, stars } from "./format";

function Log({ state }) {
  return (
    <div className="kfloor-card ktycoon-log">
      <span className="kfloor-eyebrow">What happened</span>
      <ul>
        {state.log.slice(0, 7).map((entry) => (
          <li key={entry.id} className={entry.tone ? `is-${entry.tone}` : ""}>
            <span className="mono">D{entry.day} {clock(entry.hour)}</span>
            {entry.text}
          </li>
        ))}
      </ul>
    </div>
  );
}

function MachineDetail({ state, machine, onSell, onClose }) {
  const spec = MACHINES[machine.type];
  const worker = state.workers.find((w) => w.id === machine.workerId);
  const order = state.orders.find((o) => o.id === machine.orderId);
  return (
    <div className="kfloor-card ktycoon-detail">
      <div className="kfloor-card-h">
        <div>
          <span className="kfloor-eyebrow">{STAGE_LABEL[spec.stage]} · floor {machine.storey + 1}</span>
          <h3>{spec.name}</h3>
        </div>
        <button type="button" className="kfloor-close" onClick={onClose} aria-label="Close">×</button>
      </div>
      <dl className="kfloor-rows">
        <div><dt>Run by</dt><dd>{worker ? `${worker.name} (${stars(skillOf(worker))})` : "Nobody"}</dd></div>
        <div><dt>Working on</dt><dd>{order ? `${order.code} · ${order.client}` : machine.active ? "" : "Waiting for work"}</dd></div>
        <div><dt>Output</dt><dd>{Math.round(spec.rate * (worker ? skillOf(worker) : 1))} pcs/hour</dd></div>
      </dl>
      <div className="ktycoon-actions">
        <button type="button" onClick={onSell}>Sell for {money(spec.price * SELL_SHARE)}</button>
      </div>
    </div>
  );
}

function WorkerDetail({ state, worker, onFire, onClose }) {
  const machine = state.machines.find((m) => m.id === worker.machineId);
  return (
    <div className="kfloor-card ktycoon-detail">
      <div className="kfloor-card-h">
        <div>
          <span className="kfloor-eyebrow">Team member</span>
          <h3>{worker.name}</h3>
        </div>
        <button type="button" className="kfloor-close" onClick={onClose} aria-label="Close">×</button>
      </div>
      <dl className="kfloor-rows">
        <div><dt>Skill</dt><dd>{stars(skillOf(worker))} · {Math.round(skillOf(worker) * 100)}% speed</dd></div>
        <div><dt>Wage</dt><dd>{money(worker.wage)} a day</dd></div>
        <div><dt>With you</dt><dd>{plural(worker.daysWorked, "working day")}</dd></div>
        <div><dt>Station</dt><dd>{machine ? `${MACHINES[machine.type].name}, floor ${machine.storey + 1}` : "Nothing to run"}</dd></div>
      </dl>
      <p className="ktycoon-note">People get faster the longer they stay. Letting someone go resets that.</p>
      <div className="ktycoon-actions">
        <button type="button" onClick={onFire}>Let go</button>
      </div>
    </div>
  );
}

function OrderDetail({ state, order, onClose }) {
  const left = daysLeft(state, order);
  return (
    <div className="kfloor-card ktycoon-detail">
      <div className="kfloor-card-h">
        <div>
          <span className="kfloor-eyebrow">{order.client}</span>
          <h3>{order.code} <span>{order.pieces} × {order.styleName}</span></h3>
        </div>
        <button type="button" className="kfloor-close" onClick={onClose} aria-label="Close">×</button>
      </div>
      <dl className="kfloor-rows">
        <div><dt>Progress</dt><dd>{Math.round(progress(order) * 100)}% packed</dd></div>
        <div><dt>Deadline</dt><dd className={left < 0 ? "is-late" : ""}>{left < 0 ? `${plural(-left, "day")} late` : left === 0 ? "Today" : `Day ${order.dueDay}, in ${plural(left, "day")}`}</dd></div>
        <div><dt>Pays</dt><dd>{money(order.payout)}</dd></div>
      </dl>
      <div className="ktycoon-pipeline is-big">
        {order.stages.map((s) => (
          <div key={s}>
            <i style={{ width: `${(order.done[s] / order.pieces) * 100}%` }} />
            <span>{STAGE_LABEL[s]} {Math.floor(order.done[s])}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DetailPanel({ state, selection, onClose, onSell, onFire }) {
  if (selection?.type === "machine") {
    const machine = state.machines.find((m) => m.id === selection.id);
    if (machine) return <MachineDetail state={state} machine={machine} onSell={() => onSell(machine.id)} onClose={onClose} />;
  }
  if (selection?.type === "worker") {
    const worker = state.workers.find((w) => w.id === selection.id);
    if (worker) return <WorkerDetail state={state} worker={worker} onFire={() => onFire(worker.id)} onClose={onClose} />;
  }
  if (selection?.type === "order") {
    const order = state.orders.find((o) => o.id === selection.id);
    if (order) return <OrderDetail state={state} order={order} onClose={onClose} />;
  }
  return <Log state={state} />;
}
