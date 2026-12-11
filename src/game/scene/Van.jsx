import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Block, Cyl, Sign } from "../../floor/primitives";
import { ROAD, VAN_PARK } from "./layout";

const GROUND_Y = -0.16;
const LANE_Z = ROAD.z - ROAD.w / 4;
const EXIT_X = ROAD.length / 2 + 6;
const SPEED = 14;
const AWAY = 1.2;

function VanBody({ P }) {
  return (
    <>
      <Block size={[3.1, 1.85, 1.75]} radius={0.12} color={P.card} position={[-0.65, 1.33, 0]} />
      <Block size={[3.12, 0.22, 1.77]} radius={0.04} color={P.mint} position={[-0.65, 0.62, 0]} />
      <Block size={[1.35, 1.3, 1.75]} radius={0.16} color={P.mintDeep} position={[1.5, 1.05, 0]} />
      <Block size={[0.08, 0.5, 1.45]} radius={0.03} color={P.blueSoft} position={[2.16, 1.3, 0]} />
      {[-1, 1].map((side) => (
        <group key={side}>
          <Block size={[0.7, 0.45, 0.06]} radius={0.03} color={P.blueSoft} position={[1.55, 1.32, side * 0.86]} />
          <Sign text="KAZI" size={[1.9, 0.6]} color={P.mintDeep} background={P.card} position={[-0.65, 1.5, side * 0.885]} rotation={[0, side > 0 ? 0 : Math.PI, 0]} />
          {[-1.35, 1.35].map((x) => (
            <group key={x} position={[x, 0.38, side * 0.78]} rotation={[Math.PI / 2, 0, 0]}>
              <Cyl r={0.38} h={0.3} color={P.dark} />
              <Cyl r={0.16} h={0.32} color={P.ink5} segments={10} />
            </group>
          ))}
        </group>
      ))}
      <Block size={[0.14, 0.2, 1.8]} radius={0.04} color={P.ink4} position={[2.2, 0.5, 0]} />
    </>
  );
}

// Parked nose-out beside the door; each dispatch is a run to the right end of
// the road, a moment away, and a return from the left.
export function Van({ P, dispatches, onTrip }) {
  const group = useRef();
  const run = useRef(null);
  const seen = useRef(dispatches);
  const queued = useRef(0);

  useEffect(() => {
    if (dispatches > seen.current) queued.current += dispatches - seen.current;
    seen.current = dispatches;
  }, [dispatches]);

  useFrame((_, delta) => {
    const g = group.current;
    if (run.current == null) {
      if (!queued.current) return;
      queued.current = 0;
      run.current = { phase: "out", t: 0 };
      onTrip(true);
    }
    const r = run.current;
    r.t += delta;
    g.visible = true;
    if (r.phase === "out") {
      const pullOut = Math.min(1, r.t / 1.2);
      const x = VAN_PARK.x + pullOut * 2 + Math.max(0, r.t - 1.2) * SPEED;
      const z = VAN_PARK.z + (LANE_Z - VAN_PARK.z) * pullOut;
      g.position.set(x, GROUND_Y, z);
      g.rotation.y = 0;
      if (x > EXIT_X) {
        r.phase = "away";
        r.t = 0;
        g.visible = false;
      }
    } else if (r.phase === "away") {
      g.visible = false;
      if (r.t > AWAY) {
        r.phase = "back";
        r.t = 0;
      }
    } else {
      const x = -EXIT_X + r.t * SPEED;
      const arriving = x > VAN_PARK.x - 3;
      const pullIn = arriving ? Math.min(1, (x - (VAN_PARK.x - 3)) / 3) : 0;
      g.position.set(Math.min(x, VAN_PARK.x), GROUND_Y, LANE_Z + (VAN_PARK.z - LANE_Z) * pullIn);
      g.rotation.y = 0;
      if (x >= VAN_PARK.x) {
        g.position.set(VAN_PARK.x, GROUND_Y, VAN_PARK.z);
        run.current = null;
        onTrip(false);
      }
    }
  });

  return (
    <group ref={group} position={[VAN_PARK.x, GROUND_Y, VAN_PARK.z]}>
      <VanBody P={P} />
    </group>
  );
}
