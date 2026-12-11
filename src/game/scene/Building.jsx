import { useMemo } from "react";
import { FOOTPRINTS } from "../sim/catalogue";
import { palette } from "../../floor/palette";
import { Block, Cyl, Sign, Tree, mix } from "../../floor/primitives";
import { DOOR, MARGIN, ORIGIN, ROAD, SLOT, STOREY_H, VAN_PARK, footprintBox, gridOf, stairsAt, storeyY } from "./layout";

const WALL = 0.35;
const KERB_H = 0.45;
const DOOR_W = 2.6;

function Storey({ P, box, storey, open, footprint, storeysOwned }) {
  const y = storeyY(storey);
  const wall = mix(P.card, P.bg, 0.25);
  const windows = Math.max(2, Math.floor(box.w / 4.5));
  const sideWindows = Math.max(1, Math.floor(box.d / 5));
  const [sx, , sz] = stairsAt(footprint, storey);
  return (
    <group position={[0, y, 0]}>
      <Block size={[box.w, 0.3, box.d]} radius={0.04} color={storey ? mix(P.card, P.bg, 0.1) : P.card} position={[box.cx, -0.15, box.cz]} />
      <Block size={[box.w + WALL * 2, STOREY_H - 0.3, WALL]} color={wall} position={[box.cx, (STOREY_H - 0.3) / 2, box.z0 - WALL / 2]} />
      <Block size={[WALL, STOREY_H - 0.3, box.d]} color={wall} position={[box.x0 - WALL / 2, (STOREY_H - 0.3) / 2, box.cz]} />
      {Array.from({ length: windows }, (_, i) => (
        <Block
          key={i}
          size={[2.2, 1.1, 0.06]}
          radius={0.03}
          color={P.blueSoft}
          position={[box.x0 + ((i + 0.5) * box.w) / windows, 3.4, box.z0 + 0.02]}
        />
      ))}
      {Array.from({ length: sideWindows }, (_, i) => (
        <Block
          key={i}
          size={[0.06, 1.1, 2.4]}
          radius={0.03}
          color={P.blueSoft}
          position={[box.x0 + 0.02, 3.4, box.z0 + ((i + 0.5) * box.d) / sideWindows]}
        />
      ))}
      {open ? (
        <>
          <Block size={[box.w + WALL * 2 + 0.2, 0.3, WALL + 0.2]} color={P.mintDeep} position={[box.cx, STOREY_H - 0.15, box.z0 - WALL / 2]} />
          <Block size={[WALL + 0.2, 0.3, box.d + 0.2]} color={P.mintDeep} position={[box.x0 - WALL / 2, STOREY_H - 0.15, box.cz]} />
        </>
      ) : (
        <>
          <Block size={[WALL, STOREY_H - 0.3, box.d]} color={wall} position={[box.x1 + WALL / 2, (STOREY_H - 0.3) / 2, box.cz]} />
          <Block size={[box.w + WALL * 2, STOREY_H - 0.3, WALL]} color={wall} position={[box.cx, (STOREY_H - 0.3) / 2, box.z1 + WALL / 2]} />
          {Array.from({ length: windows }, (_, i) => (
            <Block key={i} size={[2.2, 1.1, 0.06]} radius={0.03} color={P.blueSoft} position={[box.x0 + ((i + 0.5) * box.w) / windows, 3.4, box.z1 + WALL - 0.02]} />
          ))}
          {Array.from({ length: sideWindows }, (_, i) => (
            <Block key={i} size={[0.06, 1.1, 2.4]} radius={0.03} color={P.blueSoft} position={[box.x1 + WALL - 0.02, 3.4, box.z0 + ((i + 0.5) * box.d) / sideWindows]} />
          ))}
          <Block size={[box.w + WALL * 2, 0.5, box.d + WALL * 2]} color={P.mintDeep} position={[box.cx, STOREY_H - 0.25, box.cz]} />
        </>
      )}
      {open && storey > 0 && (
        <>
          <Block size={[box.w, KERB_H, 0.2]} color={P.ink5} position={[box.cx, KERB_H / 2, box.z1 - 0.1]} />
          <Block size={[0.2, KERB_H, box.d]} color={P.ink5} position={[box.x1 - 0.1, KERB_H / 2, box.cz]} />
        </>
      )}
      {storey === 0 && open && (
        <>
          <Block size={[box.w - (DOOR[0] - box.x0) - DOOR_W / 2, KERB_H, 0.3]} color={wall} position={[(DOOR[0] + DOOR_W / 2 + box.x1) / 2, KERB_H / 2, box.z1 - 0.15]} />
          <Block size={[DOOR[0] - DOOR_W / 2 - box.x0, KERB_H, 0.3]} color={wall} position={[(box.x0 + DOOR[0] - DOOR_W / 2) / 2, KERB_H / 2, box.z1 - 0.15]} />
          <Block size={[0.3, KERB_H, box.d]} color={wall} position={[box.x1 + 0.15, KERB_H / 2, box.cz]} />
        </>
      )}
      {storey === 0 && !open && <Block size={[DOOR_W, 3.2, 0.1]} radius={0.03} color={P.dark3} position={[DOOR[0], 1.6, box.z1 + WALL - 0.03]} />}
      {storey === 0 && (
        <>
          <Block size={[DOOR_W + 0.4, 0.12, 1.4]} radius={0.03} color={P.ink5} position={[DOOR[0], 0.02, box.z1 + 0.6]} />
          <Sign text="KAZI" size={[3.2, 1]} color={P.card} background={P.mintDeep} position={[box.x0 + 0.03, 4.9, box.cz]} rotation={[0, Math.PI / 2, 0]} />
        </>
      )}
      {open && storey > 0 && (
        <group position={[sx, 0, sz]}>
          <Block size={[2.2, 0.08, 2.4]} radius={0.02} color={P.ink5} position={[0, 0.04, 0.3]} />
          <Block size={[2.2, 1, 0.08]} radius={0.02} color={P.ink4} position={[0, 0.5, -0.9]} />
          <Block size={[0.08, 1, 2.4]} radius={0.02} color={P.ink4} position={[1.1, 0.5, 0.3]} />
        </group>
      )}
      {open && storey < storeysOwned - 1 && (
        <group position={[sx, 0, sz]}>
          {Array.from({ length: 8 }, (_, i) => (
            <Block key={i} size={[1.6, 0.3, 0.6]} radius={0.02} color={P.ink5} position={[0, 0.15 + i * (STOREY_H / 8), -0.6 + i * 0.52]} />
          ))}
        </group>
      )}
    </group>
  );
}

function Plot({ P, footprint }) {
  const next = FOOTPRINTS[footprint + 1];
  if (!next) return null;
  const now = footprintBox(footprint);
  const then = footprintBox(footprint + 1);
  const strips = [];
  if (then.x1 > now.x1 + 0.1) strips.push({ x: (now.x1 + then.x1) / 2, z: (then.z0 + then.z1) / 2, w: then.x1 - now.x1, d: then.d });
  if (then.z0 < now.z0 - 0.1) strips.push({ x: (now.x0 + now.x1) / 2, z: (then.z0 + now.z0) / 2, w: now.w, d: now.z0 - then.z0 });
  return strips.map((s, i) => (
    <group key={i}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[s.x, -0.05, s.z]}>
        <planeGeometry args={[s.w - 0.6, s.d - 0.6]} />
        <meshBasicMaterial color={P.mint2} transparent opacity={0.12} depthWrite={false} />
      </mesh>
      {i === 0 && (
        <group position={[s.x + s.w / 2 - 2.2, 0, s.z + s.d / 2 - 1.6]}>
          <Cyl r={0.05} h={1.6} color={P.ink4} segments={8} position={[0, 0.8, 0]} />
          <Sign text="FOR SALE" size={[2.2, 0.7]} color={P.ink} background={P.card} position={[0, 1.7, 0]} rotation={[0, 0.6, 0]} />
        </group>
      )}
    </group>
  ));
}

const MAX_BOX = footprintBox(FOOTPRINTS.length - 1);

const TREES = [
  [-7, -17, 1.1], [3, -18, 0.9], [14, -17.5, 1.2], [24, -18, 1], [-6, -26, 1], [9, -27, 1.15], [20, -26, 0.9],
  [-24, -12, 1.2], [-25, -2, 0.9], [-24, 7, 1.1], [-25, 17, 1],
  [36, -10, 1], [38, 0, 1.2], [37, 10, 0.9],
  [-22, 29, 1.1], [-10, 30, 0.9], [4, 29.5, 1.2], [16, 30.5, 1], [28, 29, 1.15], [38, 30, 0.9],
].filter(([x, z]) => !(x > MAX_BOX.x0 - 2 && x < MAX_BOX.x1 + 2 && z > MAX_BOX.z0 - 2 && z < MAX_BOX.z1 + 2));

function Grounds({ P }) {
  const tarmac = mix(P.ink4, P.ink5, 0.55);
  const dashes = Math.floor(ROAD.length / 4);
  const driveLen = ROAD.z - ROAD.w / 2 - (ORIGIN.z + MARGIN.front);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.31, 0]} receiveShadow>
        <planeGeometry args={[400, 400]} />
        <shadowMaterial transparent opacity={0.1} />
      </mesh>
      <Block size={[MAX_BOX.w + 16, 0.14, MAX_BOX.d + 18]} radius={0.06} color={mix(P.card, P.bg, 0.5)} position={[MAX_BOX.cx, -0.24, MAX_BOX.cz + 3]} />
      <Block size={[ROAD.length, 0.1, ROAD.w + 1.6]} radius={0.04} color={P.bg2} position={[0, -0.24, ROAD.z]} />
      <Block size={[ROAD.length, 0.1, ROAD.w]} radius={0.02} color={tarmac} position={[0, -0.21, ROAD.z]} />
      {Array.from({ length: dashes }, (_, i) => (
        <Block key={i} size={[1.6, 0.02, 0.14]} radius={0.005} color={P.card} position={[(i - (dashes - 1) / 2) * 4, -0.155, ROAD.z]} />
      ))}
      <Block size={[7, 0.1, driveLen + 0.4]} radius={0.02} color={tarmac} position={[VAN_PARK.x, -0.21, ORIGIN.z + MARGIN.front + driveLen / 2]} />
      {TREES.map(([x, z, scale]) => (
        <group key={`${x}:${z}`} position={[x, -0.3, z]}>
          <Cyl r={1.5 * scale} h={0.06} color={P.mintSoft} segments={24} position={[0, 0.03, 0]} />
          <Tree scale={scale} canopy={scale > 1 ? P.mint2 : P.mint} trunk={mix(P.amber, P.ink3, 0.5)} />
        </group>
      ))}
    </group>
  );
}

// Floors above the one being looked at are left out, so the open floor is
// always the top of what is drawn; the floors under it are closed boxes.
export function Building({ footprint, storeys, floor }) {
  const P = palette();
  const box = useMemo(() => footprintBox(footprint), [footprint]);
  const { cols, rows } = gridOf(footprint);
  return (
    <group>
      <Grounds P={P} />
      {Array.from({ length: floor + 1 }, (_, storey) => (
        <Storey key={storey} P={P} box={box} storey={storey} open={storey === floor} footprint={footprint} storeysOwned={storeys} />
      ))}
      {Array.from({ length: rows }, (_, row) =>
        Array.from({ length: cols }, (_, col) => (
          <Block
            key={`${row}:${col}`}
            size={[SLOT.w - 0.25, 0.04, SLOT.d - 0.25]}
            radius={0.01}
            color={mix(P.card, P.bg2, 0.5)}
            position={[ORIGIN.x + (col + 0.5) * SLOT.w, storeyY(floor) + 0.02, ORIGIN.z - (row + 0.5) * SLOT.d]}
          />
        ))
      )}
      <Plot P={P} footprint={footprint} />
    </group>
  );
}
