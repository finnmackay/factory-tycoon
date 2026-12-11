import { useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, OrthographicCamera } from "@react-three/drei";
import * as THREE from "three";
import { palette } from "../../floor/palette";
import { mix } from "../../floor/primitives";
import { Building } from "./Building";
import { Machine, MachineTag, SlotTile } from "./Machines";
import { STOREY_H, footprintBox } from "./layout";
import { Van } from "./Van";
import { Workers } from "./Workers";

const VIEW_DIR = [26, 30, 46];
const MIN_ZOOM = 9;
const ROTATE_STEP = Math.PI / 4;
const CAMERA_EASE = 6;
const HOME = new THREE.Spherical().setFromVector3(new THREE.Vector3(...VIEW_DIR));

function fitZoom({ width, height }, footprint, floor) {
  const box = footprintBox(footprint);
  const spanX = box.w + box.d * 0.6 + 12;
  const spanY = box.d * 0.8 + (floor + 1) * STOREY_H + 12;
  return Math.max(MIN_ZOOM, Math.min((width - 400) / spanX, (height - 120) / spanY));
}

function homeTarget(footprint, floor) {
  const box = footprintBox(footprint);
  return new THREE.Vector3(box.cx + 2, floor * STOREY_H + 1, box.cz + 2);
}

function CameraRig({ handle, footprint, floor }) {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls);
  const size = useThree((s) => s.size);
  const goal = useRef({});
  const started = useRef(false);

  useEffect(() => {
    if (!controls) return undefined;
    const target = homeTarget(footprint, floor);
    goal.current = { zoom: fitZoom(size, footprint, floor), target };
    if (!started.current) {
      started.current = true;
      camera.zoom = goal.current.zoom;
      camera.updateProjectionMatrix();
      controls.target.copy(target);
      camera.position.copy(target).add(new THREE.Vector3(...VIEW_DIR));
      controls.update();
      goal.current = {};
    }
  }, [camera, controls, footprint, floor, size.width, size.height]);

  useEffect(() => {
    if (!controls) return undefined;
    const letGo = () => { goal.current = {}; };
    controls.addEventListener("start", letGo);
    handle.current = {
      zoomBy: (factor) => {
        goal.current.zoom = THREE.MathUtils.clamp((goal.current.zoom || camera.zoom) * factor, controls.minZoom, controls.maxZoom);
      },
      rotate: () => controls.setAzimuthalAngle(controls.getAzimuthalAngle() + ROTATE_STEP),
      focus: ([x, y, z]) => {
        goal.current.target = new THREE.Vector3(x, y, z);
      },
      reset: () => {
        goal.current = { zoom: fitZoom(size, footprint, floor), target: homeTarget(footprint, floor) };
        controls.setAzimuthalAngle(HOME.theta);
        controls.setPolarAngle(HOME.phi);
      },
    };
    return () => {
      controls.removeEventListener("start", letGo);
      handle.current = null;
    };
  }, [camera, controls, handle, size, footprint, floor]);

  useFrame((_, delta) => {
    const { zoom, target } = goal.current;
    const ease = 1 - Math.exp(-delta * CAMERA_EASE);
    if (zoom) {
      camera.zoom = Math.abs(zoom - camera.zoom) < 0.01 ? zoom : camera.zoom + (zoom - camera.zoom) * ease;
      camera.updateProjectionMatrix();
      if (camera.zoom === zoom) delete goal.current.zoom;
    }
    if (target && controls) {
      const before = controls.target.clone();
      controls.target.lerp(target, ease);
      camera.position.add(controls.target.clone().sub(before));
      if (controls.target.distanceTo(target) < 0.01) delete goal.current.target;
    }
  });
  return null;
}

const DAY_LIGHT = "#ffffff";
const NIGHT_AMBIENT = "#6f7fb8";
const MOONLIGHT = "#9fb2ff";

export default function GameScene({ view, floor, placing, selection, onSelect, onPlace, cameraHandle, darkness, onVanTrip }) {
  const P = palette();
  const machines = view.machines.filter((m) => m.storey === floor);
  const workers = view.workers.filter((w) => w.storey === floor);
  const slots = view.freeSlots.filter((s) => s.storey === floor);
  const dim = (day, night) => day + (night - day) * darkness;
  return (
    <Canvas
      shadows
      flat
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      style={{ overflow: "clip" }}
      onPointerMissed={() => onSelect(null)}
    >
      <OrthographicCamera makeDefault position={VIEW_DIR} near={-200} far={400} />
      <CameraRig handle={cameraHandle} footprint={view.footprint} floor={floor} />
      <OrbitControls makeDefault enableDamping minZoom={5} maxZoom={70} minPolarAngle={0.6} maxPolarAngle={1.25} />

      <ambientLight intensity={dim(1.7, 0.55)} color={mix(DAY_LIGHT, NIGHT_AMBIENT, darkness)} />
      <directionalLight
        position={[-30, 50, 26]}
        intensity={dim(1.9, 0.35)}
        color={mix(DAY_LIGHT, MOONLIGHT, darkness)}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
      >
        <orthographicCamera attach="shadow-camera" args={[-70, 70, 60, -60, 1, 180]} />
      </directionalLight>

      <Building footprint={view.footprint} storeys={view.storeys} floor={floor} />
      {machines.map((machine) => (
        <Machine
          key={machine.id}
          machine={machine}
          cloth={machine.cloth}
          selected={selection?.type === "machine" && selection.id === machine.id}
          onSelect={() => onSelect({ type: "machine", id: machine.id })}
        />
      ))}
      {machines.filter((m) => m.tag).map((machine) => (
        <MachineTag key={`tag:${machine.id}`} machine={machine} text={machine.tag} tone={machine.tagTone} onSelect={() => onSelect({ type: "machine", id: machine.id })} />
      ))}
      {placing && slots.map((slot) => (
        <SlotTile key={`${slot.storey}:${slot.col}:${slot.row}`} slot={slot} placing={placing} onPlace={() => onPlace(slot)} />
      ))}
      <Workers workers={workers} footprint={view.footprint} selection={selection} onSelect={onSelect} />
      <Van P={P} dispatches={view.dispatches} onTrip={onVanTrip} />
    </Canvas>
  );
}
