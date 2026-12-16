import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, Html } from "@react-three/drei";
import * as THREE from "three";
import { palette } from "../../floor/palette";
import { SelectionRing, ignoreRaycast, pickable } from "../../floor/primitives";
import { ANIMS, EMOTE, FRAME, FRAME_COUNT, KIND_EMOTE, blobShadow, emoteMaterial, hash, lookFor, spriteMaterial } from "../../floor/sprites";
import { DOOR, OUTSIDE, STOREY_H, stairsAt } from "./layout";

const HEIGHT = 2.6;
const WIDTH = (HEIGHT * FRAME.w) / FRAME.h;
const WALK_SPEED = 4.2;
const DEPTH_NUDGE = 0.6;
const TEXEL_INSET = 0.02 / (FRAME.w * FRAME_COUNT);
const EMOTE_TIME = 2.2;
const EMOTE_POP = 0.16;
const EMOTE_GAP = [8, 18];
const DETAIL_PIXEL = HEIGHT / 28;
const EMOTE_PIXEL = DETAIL_PIXEL * 1.1;
const emotePlane = new THREE.PlaneGeometry(EMOTE.w * EMOTE_PIXEL, EMOTE.h * EMOTE_PIXEL);
const cameraRight = new THREE.Vector3();

function showFrame(geometry, frame, flipped) {
  const near = frame / FRAME_COUNT + TEXEL_INSET;
  const far = (frame + 1) / FRAME_COUNT - TEXEL_INSET;
  const [left, right] = flipped ? [far, near] : [near, far];
  const uv = geometry.attributes.uv;
  uv.setXY(0, left, 1);
  uv.setXY(1, right, 1);
  uv.setXY(2, left, 0);
  uv.setXY(3, right, 0);
  uv.needsUpdate = true;
}

const storeyOf = (y) => Math.round(y / STOREY_H);

// Every walk goes by the door and, for an upper floor, the stairs: ground
// level across the floor, up the stair well, then across to the spot.
function route(from, to, footprint) {
  const fromStorey = storeyOf(from.y);
  const toStorey = storeyOf(to[1]);
  if (fromStorey === toStorey) return [to];
  const path = [];
  if (fromStorey !== 0) {
    const [sx, sy, sz] = stairsAt(footprint, fromStorey);
    path.push([sx, sy, sz], [sx, 0, sz]);
  }
  if (toStorey !== 0) {
    const [sx, sy, sz] = stairsAt(footprint, toStorey);
    path.push([sx, 0, sz], [sx, sy, sz]);
  }
  path.push(to);
  return path;
}

function Person({ P, worker, footprint, selected, onSelect }) {
  const group = useRef();
  const bubble = useRef();
  const [hovered, setHovered] = useState(false);
  const material = spriteMaterial(lookFor(worker.id, worker.kind));
  const geometry = useMemo(() => new THREE.PlaneGeometry(WIDTH, HEIGHT), []);
  const seed = hash(worker.id);
  const motion = useRef({ path: [], shown: "", facingLeft: seed % 2 === 1, visible: false });
  const [x, y, z] = worker.spot;

  useEffect(() => () => geometry.dispose(), [geometry]);

  useEffect(() => {
    const m = motion.current;
    const p = group.current.position;
    if (!m.started) {
      m.started = true;
      if (worker.present) {
        p.set(x, y, z);
        m.visible = true;
        return;
      }
    }
    if (worker.present && !m.visible) {
      p.set(...OUTSIDE);
      m.visible = true;
      m.leaving = false;
      m.path = [DOOR, ...route({ x: DOOR[0], y: 0, z: DOOR[2] }, [x, y, z], footprint)];
      return;
    }
    if (!worker.present && m.visible) {
      if (!m.leaving) m.path = [...route(p, DOOR, footprint), OUTSIDE];
      m.leaving = true;
      return;
    }
    if (!worker.present) return;
    const last = m.path[m.path.length - 1];
    const heading = m.leaving ? null : last || [p.x, p.y, p.z];
    if (heading && heading[0] === x && heading[1] === y && heading[2] === z) return;
    m.leaving = false;
    m.path = m.path.length && m.path[0] === DOOR ? [DOOR, ...route({ x: DOOR[0], y: 0, z: DOOR[2] }, [x, y, z], footprint)] : route(p, [x, y, z], footprint);
  }, [worker.present, x, y, z, footprint]);

  useFrame(({ clock, camera }, delta) => {
    const m = motion.current;
    const p = group.current.position;
    const now = clock.elapsedTime;
    group.current.visible = m.visible;
    if (!m.visible) return;
    let anim = "idle";
    if (m.path.length) {
      const [tx, ty, tz] = m.path[0];
      const dx = tx - p.x;
      const dy = ty - p.y;
      const dz = tz - p.z;
      const distance = Math.hypot(dx, dy, dz);
      const step = WALK_SPEED * delta;
      if (distance <= step) {
        p.set(tx, ty, tz);
        m.path.shift();
        if (!m.path.length) {
          m.facingLeft = seed % 2 === 1;
          if (m.leaving) {
            m.leaving = false;
            m.visible = false;
          }
        }
      } else {
        p.set(p.x + (dx / distance) * step, p.y + (dy / distance) * step, p.z + (dz / distance) * step);
        const across = cameraRight.setFromMatrixColumn(camera.matrixWorld, 0);
        const sideways = dx * across.x + dz * across.z;
        if (Math.abs(sideways) > 0.2 * distance) m.facingLeft = sideways < 0;
      }
      anim = "walk";
    } else if (worker.busy) {
      anim = "work";
    }

    const settled = anim !== "walk";
    if (m.nextEmote === undefined) m.nextEmote = now + 2 + Math.random() * EMOTE_GAP[1];
    if (settled && now > m.nextEmote) {
      const name = !worker.busy && !worker.present ? "sleep" : worker.idle ? "alert" : Math.random() < 0.3 ? "heart" : KIND_EMOTE[worker.kind] || "note";
      m.emote = { name, born: now };
      m.nextEmote = now + EMOTE_GAP[0] + Math.random() * (EMOTE_GAP[1] - EMOTE_GAP[0]);
    }
    const age = m.emote ? now - m.emote.born : EMOTE_TIME;
    const showing = settled && age < EMOTE_TIME && !hovered && !selected;
    bubble.current.visible = showing;
    if (showing) {
      const pop = Math.min(1, age / EMOTE_POP, (EMOTE_TIME - age) / EMOTE_POP);
      bubble.current.material = emoteMaterial(m.emote.name);
      bubble.current.scale.setScalar(pop);
      bubble.current.position.y = HEIGHT + (EMOTE.h * EMOTE_PIXEL) / 2 + 0.1 + Math.sin(age * 5) * 0.05;
    }
    const [first, count, fps] = ANIMS[anim];
    const frame = first + (Math.floor((now + (seed % 13) / 13) * fps) % count);
    const shown = `${frame}:${m.facingLeft}`;
    if (shown !== m.shown) {
      m.shown = shown;
      showFrame(geometry, frame, m.facingLeft);
    }
  });

  const pick = pickable(onSelect);
  return (
    <group ref={group} position={OUTSIDE} visible={false}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]} raycast={ignoreRaycast} material={blobShadow()}>
        <planeGeometry args={[1.5, 1]} />
      </mesh>
      {selected && <SelectionRing r={0.85} color={P.mintDeep} position={[0, 0.035, 0]} />}
      <Billboard>
        <mesh
          geometry={geometry}
          material={material}
          position={[0, HEIGHT / 2, DEPTH_NUDGE]}
          onClick={onSelect ? pick.onClick : undefined}
          onPointerOver={(e) => { pick.onPointerOver(e); setHovered(true); }}
          onPointerOut={() => { pick.onPointerOut(); setHovered(false); }}
        />
        <mesh ref={bubble} geometry={emotePlane} material={emoteMaterial("heart")} visible={false} renderOrder={10} raycast={ignoreRaycast} />
      </Billboard>
      {(hovered || selected) && (
        <Html center position={[0, HEIGHT + 0.55, 0]} zIndexRange={[6, 0]} style={{ pointerEvents: "none" }}>
          <span className={`kfloor-nametag${selected ? " is-selected" : ""}`}>{worker.name}</span>
        </Html>
      )}
    </group>
  );
}

export function Workers({ workers, footprint, selection, onSelect }) {
  const P = palette();
  return workers.map((worker) => (
    <Person
      key={worker.id}
      P={P}
      worker={worker}
      footprint={footprint}
      selected={selection?.type === "worker" && selection.id === worker.id}
      onSelect={() => onSelect({ type: "worker", id: worker.id })}
    />
  ));
}
