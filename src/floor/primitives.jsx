import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";

export function mix(a, b, t) {
  return "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
}

// Dragging the camera ends in a click too; only a press that stayed put selects.
const CLICK_SLOP_PX = 4;

export function pickable(onPick) {
  return {
    onClick: (e) => {
      e.stopPropagation();
      if (e.delta <= CLICK_SLOP_PX) onPick();
    },
    onPointerOver: (e) => {
      e.stopPropagation();
      document.body.style.cursor = "pointer";
    },
    onPointerOut: () => {
      document.body.style.cursor = "";
    },
  };
}

// Tags and chips are DOM nodes inside the canvas wrapper. Left to bubble, their
// click also reaches the canvas, which reads it as a miss and clears the selection.
export function pickableTag(onPick) {
  return (e) => {
    e.stopPropagation();
    onPick();
  };
}

export function HitBox({ size, ...rest }) {
  return (
    <mesh {...rest}>
      <boxGeometry args={size} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

export const ignoreRaycast = () => null;

export function SelectionRing({ r, color, ...rest }) {
  const ring = useRef();
  useFrame(({ clock }) => {
    const scale = 1 + Math.sin(clock.elapsedTime * 4) * 0.06;
    ring.current.scale.set(scale, scale, 1);
  });
  return (
    <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} raycast={ignoreRaycast} {...rest}>
      <ringGeometry args={[r * 0.84, r, 48]} />
      <meshBasicMaterial color={color} transparent opacity={0.9} depthWrite={false} />
    </mesh>
  );
}

export function Block({ size, color, radius = 0.06, roughness = 0.85, ...rest }) {
  const r = Math.min(radius, Math.min(...size) / 2 - 0.005);
  return (
    <RoundedBox args={size} radius={r} smoothness={2} castShadow receiveShadow {...rest}>
      <meshStandardMaterial color={color} roughness={roughness} />
    </RoundedBox>
  );
}

export function Cyl({ r, h, color, segments = 18, ...rest }) {
  return (
    <mesh castShadow receiveShadow {...rest}>
      <cylinderGeometry args={[r, r, h, segments]} />
      <meshStandardMaterial color={color} roughness={0.85} />
    </mesh>
  );
}

export function Table({ size: [w, h, d], top, legs, ...rest }) {
  const inset = 0.12;
  return (
    <group {...rest}>
      <Block size={[w, 0.1, d]} color={top} position={[0, h - 0.05, 0]} />
      <Block size={[0.1, h - 0.1, d - 2 * inset]} color={legs} position={[-w / 2 + inset, (h - 0.1) / 2, 0]} />
      <Block size={[0.1, h - 0.1, d - 2 * inset]} color={legs} position={[w / 2 - inset, (h - 0.1) / 2, 0]} />
    </group>
  );
}

export function FabricRoll({ length = 1.6, r = 0.2, color, core, ...rest }) {
  return (
    <group {...rest}>
      <Cyl r={r} h={length} color={color} rotation={[0, 0, Math.PI / 2]} />
      <Cyl r={r * 0.3} h={length + 0.12} color={core} rotation={[0, 0, Math.PI / 2]} />
    </group>
  );
}

export function Tree({ scale = 1, canopy, trunk, ...rest }) {
  return (
    <group scale={scale} {...rest}>
      <Cyl r={0.16} h={1} color={trunk} segments={8} position={[0, 0.5, 0]} />
      <mesh castShadow position={[0, 1.75, 0]}>
        <icosahedronGeometry args={[1.05, 1]} />
        <meshStandardMaterial color={canopy} roughness={0.9} flatShading />
      </mesh>
      <mesh castShadow position={[0.45, 2.45, 0.2]}>
        <icosahedronGeometry args={[0.62, 1]} />
        <meshStandardMaterial color={canopy} roughness={0.9} flatShading />
      </mesh>
    </group>
  );
}

// Lettering is drawn to a canvas rather than loaded as a font file, so the
// scene has no network dependency of its own.
export function useLabelTexture(text, { color, background }) {
  return useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 160;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = color;
    ctx.font = `700 104px ${getComputedStyle(document.body).fontFamily}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 6);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }, [text, color, background]);
}

export function Sign({ text, size: [w, h], color, background, ...rest }) {
  const map = useLabelTexture(text, { color, background });
  return (
    <mesh {...rest}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial map={map} toneMapped={false} />
    </mesh>
  );
}
