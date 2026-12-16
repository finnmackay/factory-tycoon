import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { MACHINES } from "../sim/catalogue";
import { palette } from "../../floor/palette";
import { Block, Cyl, FabricRoll, HitBox, SelectionRing, Table, mix, pickable, pickableTag } from "../../floor/primitives";
import { SLOT, machineSpot, slotCentre } from "./layout";

function kraft(P) {
  return mix(P.amber, P.amberSoft, 0.55);
}

function Stool({ P, ...rest }) {
  return (
    <group {...rest}>
      <Cyl r={0.2} h={0.08} color={P.dark3} position={[0, 0.46, 0]} />
      <Cyl r={0.04} h={0.44} color={P.ink4} segments={8} position={[0, 0.22, 0]} />
    </group>
  );
}

function Cloth({ cloth, size = [0.7, 0.06, 0.5], ...rest }) {
  if (!cloth) return null;
  return <Block size={size} radius={0.02} color={cloth} {...rest} />;
}

function Wheel({ P, active, ...rest }) {
  const ref = useRef();
  useFrame((_, delta) => {
    if (active) ref.current.rotation.z += delta * 9;
  });
  return (
    <group ref={ref} {...rest}>
      <Cyl r={0.11} h={0.05} color={P.ink3} rotation={[0, 0, Math.PI / 2]} />
      <Block size={[0.03, 0.18, 0.02]} radius={0.005} color={P.card} />
    </group>
  );
}

function Sewing({ P, cloth, active }) {
  return (
    <>
      <Table size={[1.9, 0.76, 0.95]} top={P.card} legs={P.ink5} />
      <group position={[0.25, 0.76, -0.12]}>
        <Block size={[0.82, 0.08, 0.34]} color={P.card} radius={0.03} position={[0, 0.04, 0]} />
        <Block size={[0.18, 0.4, 0.26]} color={P.card} position={[0.3, 0.28, 0]} />
        <Block size={[0.66, 0.16, 0.24]} color={P.card} position={[0.06, 0.48, 0]} />
        <Block size={[0.16, 0.22, 0.22]} color={P.mintDeep} radius={0.04} position={[-0.26, 0.33, 0]} />
        <Wheel P={P} active={active} position={[0.42, 0.42, 0]} />
        <Cyl r={0.06} h={0.14} color={P.amber} segments={10} position={[0.2, 0.63, 0]} />
      </group>
      <Cloth cloth={cloth} position={[-0.5, 0.79, 0.12]} rotation={[0, 0.2, 0]} />
      <Stool P={P} position={[0.1, 0, 0.95]} />
    </>
  );
}

function Cutting({ P, cloth }) {
  return (
    <>
      <Table size={[2.9, 0.86, 1.5]} top={P.card} legs={P.ink5} />
      <Cloth cloth={cloth} size={[2.2, 0.04, 1.2]} position={[0.2, 0.88, 0]} />
      {cloth && <Block size={[0.9, 0.03, 0.7]} radius={0.01} color={mix(cloth, P.card, 0.45)} position={[0.6, 0.915, 0.1]} rotation={[0, 0.25, 0]} />}
      <FabricRoll length={1.3} r={0.18} color={cloth || P.ink5} core={kraft(P)} position={[-1.1, 1.06, 0]} rotation={[0, Math.PI / 2, 0]} />
      <Block size={[0.4, 0.05, 0.1]} radius={0.02} color={P.terra} position={[1.1, 0.92, 0.5]} rotation={[0, -0.5, 0]} />
    </>
  );
}

function Press({ P, cloth, active }) {
  const steam = useRef();
  useFrame(({ clock }) => {
    if (!steam.current) return;
    const t = (clock.elapsedTime * 1.4) % 1;
    steam.current.visible = active;
    steam.current.position.y = 1.15 + t * 0.6;
    steam.current.scale.setScalar(0.6 + t * 0.8);
    steam.current.material.opacity = 0.5 * (1 - t);
  });
  return (
    <>
      <Block size={[2, 0.08, 0.64]} radius={0.3} color={P.mintSoft} position={[0, 0.9, 0]} />
      <Cyl r={0.04} h={1.1} color={P.ink4} segments={8} position={[-0.45, 0.45, 0]} rotation={[0, 0, 0.5]} />
      <Cyl r={0.04} h={1.1} color={P.ink4} segments={8} position={[0.45, 0.45, 0]} rotation={[0, 0, -0.5]} />
      <Cloth cloth={cloth} size={[0.9, 0.04, 0.5]} position={[-0.3, 0.96, 0]} />
      <group position={[0.5, 0.98, 0]}>
        <Block size={[0.46, 0.1, 0.26]} radius={0.04} color={P.dark} />
        <Block size={[0.32, 0.07, 0.07]} radius={0.03} color={P.mint2} position={[0, 0.14, 0]} />
      </group>
      <mesh ref={steam} position={[0.5, 1.2, 0]} visible={false}>
        <sphereGeometry args={[0.14, 8, 8]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.4} depthWrite={false} />
      </mesh>
      <Cyl r={0.3} h={0.9} color={P.card} position={[1.35, 0.45, -0.3]} />
      <Cyl r={0.31} h={0.12} color={P.terra} position={[1.35, 0.75, -0.3]} />
    </>
  );
}

function Embroidery({ P, cloth, active }) {
  const head = useRef();
  useFrame(({ clock }) => {
    if (head.current) head.current.position.y = 1.12 + (active ? Math.abs(Math.sin(clock.elapsedTime * 14)) * 0.08 : 0);
  });
  return (
    <>
      <Table size={[2.4, 0.8, 1.2]} top={P.card} legs={P.ink5} />
      <Block size={[2.2, 0.42, 0.44]} color={P.dark} position={[0, 1.5, -0.3]} />
      {[-0.7, 0.7].map((x, i) => (
        <group key={x} position={[x, 0, 0]}>
          <group ref={i === 0 ? head : undefined} position={[0, 1.12, -0.26]}>
            <Block size={[0.3, 0.52, 0.3]} color={P.card} />
          </group>
          <Cyl r={0.34} h={0.04} color={[P.terra, P.amber][i]} position={[0, 0.84, 0.2]} />
          <Cyl r={0.27} h={0.05} color={cloth || P.card} position={[0, 0.845, 0.2]} />
        </group>
      ))}
      {[-0.9, -0.3, 0.3, 0.9].map((x, i) => (
        <Cyl key={x} r={0.07} h={0.22} segments={8} color={[P.mint, P.amber, P.terra, P.blue][i]} position={[x, 1.82, -0.3]} />
      ))}
    </>
  );
}

function QualityCheck({ P, cloth }) {
  return (
    <>
      <Table size={[2.6, 0.9, 1.3]} top={P.card} legs={P.ink5} />
      <Cloth cloth={cloth} size={[1.1, 0.05, 0.8]} position={[-0.5, 0.93, 0]} />
      <Block size={[0.7, 0.03, 0.5]} radius={0.01} color={P.card} position={[0.6, 0.92, 0.2]} rotation={[0, -0.2, 0]} />
      <Cyl r={0.04} h={1.1} color={P.ink4} segments={8} position={[-1.1, 1.45, -0.4]} />
      <Block size={[1, 0.08, 0.3]} radius={0.03} color={P.dark} position={[-0.65, 2, -0.4]} />
      <mesh position={[-0.65, 1.95, -0.4]}>
        <boxGeometry args={[0.9, 0.02, 0.22]} />
        <meshStandardMaterial color={P.amberSoft} emissive={P.amberSoft} emissiveIntensity={0.9} />
      </mesh>
      <Block size={[0.6, 0.5, 0.7]} color={P.mint2} position={[1.0, 0.25, -0.9]} />
      <Block size={[0.6, 0.5, 0.7]} color={P.terra} position={[1.7, 0.25, -0.9]} />
    </>
  );
}

function Packing({ P, cloth }) {
  const colour = kraft(P);
  return (
    <>
      <Table size={[2.6, 0.86, 1.3]} top={P.card} legs={P.ink5} />
      <Block size={[0.8, 0.5, 0.7]} radius={0.03} color={colour} position={[-0.8, 1.11, 0]} />
      <Cloth cloth={cloth} size={[0.66, 0.06, 0.56]} position={[-0.8, 1.34, 0]} />
      {[0, 1, 2].map((i) => (
        <Cloth key={i} cloth={cloth} size={[0.6, 0.07, 0.46]} position={[0.3, 0.9 + i * 0.075, 0.05]} />
      ))}
      <Cyl r={0.16} h={0.12} color={P.amberSoft} position={[1.0, 0.92, 0.2]} />
      {[0, 1, 2].map((i) => (
        <group key={i} position={[1.2 - (i % 2) * 0.78, 0.3 + Math.floor(i / 2) * 0.6, -1.15]}>
          <Block size={[0.72, 0.56, 0.72]} radius={0.03} color={colour} />
          <Block size={[0.14, 0.565, 0.725]} radius={0.01} color={P.amberSoft} />
        </group>
      ))}
    </>
  );
}

const PROPS = { sewing: Sewing, cutting: Cutting, press: Press, embroidery: Embroidery, qc: QualityCheck, packing: Packing };

export function Machine({ machine, cloth, selected, onSelect }) {
  const P = palette();
  const Props = PROPS[machine.type];
  return (
    <group position={machineSpot(machine)} {...(onSelect ? pickable(onSelect) : {})}>
      <Props P={P} cloth={cloth} active={machine.active} />
      {onSelect && <HitBox size={[2.9, 2.2, 2.4]} position={[0, 1.1, 0.4]} />}
      {selected && <SelectionRing r={1.7} color={P.mintDeep} position={[0, 0.03, 0.4]} />}
    </group>
  );
}

export function SlotTile({ slot, placing, onPlace }) {
  const P = palette();
  const [x, y, z] = slotCentre(slot);
  const pulse = useRef();
  useFrame(({ clock }) => {
    if (pulse.current) pulse.current.material.opacity = 0.35 + Math.sin(clock.elapsedTime * 4) * 0.15;
  });
  if (!placing) return null;
  return (
    <group position={[x, y + 0.03, z]} {...pickable(onPlace)}>
      <HitBox size={[SLOT.w, 1.6, SLOT.d]} position={[0, 0.8, 0]} />
      <mesh ref={pulse} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[SLOT.w - 0.3, SLOT.d - 0.3]} />
        <meshBasicMaterial color={P.mint2} transparent opacity={0.4} depthWrite={false} />
      </mesh>
      <Html center position={[0, 0.6, 0]} zIndexRange={[4, 0]} style={{ pointerEvents: "none" }}>
        <span className="ktycoon-slot-hint">+ {MACHINES[placing].name}</span>
      </Html>
    </group>
  );
}

export function MachineTag({ machine, text, tone, onSelect }) {
  const [x, y, z] = machineSpot(machine);
  return (
    <Html center position={[x, y + 2.6, z]} zIndexRange={[4, 0]}>
      <button type="button" className={`kfloor-chip${tone ? ` ${tone}` : ""}`} onClick={onSelect ? pickableTag(onSelect) : undefined}>
        {text}
      </button>
    </Html>
  );
}
