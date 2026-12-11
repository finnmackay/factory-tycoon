import { BAY, FOOTPRINTS } from "../sim/catalogue";

export const SLOT = { w: 3.4, d: 3.8 };
export const STOREY_H = 6.5;
export const MARGIN = { side: 0.6, back: 0.6, front: 1.2 };
export const ORIGIN = { x: -16, z: 8 };
export const ROAD = { z: ORIGIN.z + 11, w: 5, length: 160 };

export function gridOf(footprint) {
  const fp = FOOTPRINTS[footprint];
  return { cols: fp.cols * BAY.cols, rows: fp.rows * BAY.rows };
}

export function footprintBox(footprint) {
  const { cols, rows } = gridOf(footprint);
  const x0 = ORIGIN.x - MARGIN.side;
  const x1 = ORIGIN.x + cols * SLOT.w + MARGIN.side;
  const z0 = ORIGIN.z - rows * SLOT.d - MARGIN.back;
  const z1 = ORIGIN.z + MARGIN.front;
  return { x0, x1, z0, z1, w: x1 - x0, d: z1 - z0, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2 };
}

export const storeyY = (storey) => storey * STOREY_H;

export function slotCentre({ col, row, storey }) {
  return [ORIGIN.x + (col + 0.5) * SLOT.w, storeyY(storey), ORIGIN.z - (row + 0.5) * SLOT.d];
}

export function machineSpot(slot) {
  const [x, y, z] = slotCentre(slot);
  return [x, y, z - 0.7];
}

export function workerSpot(slot) {
  const [x, y, z] = slotCentre(slot);
  return [x - 1.15, y, z + 0.55];
}

export const DOOR = [ORIGIN.x + 2.4, 0, ORIGIN.z + MARGIN.front];
export const OUTSIDE = [DOOR[0], 0, DOOR[2] + 3.5];
export const VAN_PARK = { x: ORIGIN.x + 9, z: ORIGIN.z + 6 };

export function stairsAt(footprint, storey) {
  const box = footprintBox(footprint);
  return [box.x0 + 1.6, storeyY(storey), box.z0 + 1.7];
}

export function breakSpot(i) {
  return [OUTSIDE[0] + 3 + (i % 6) * 1.1, 0, OUTSIDE[2] - 1.2 + Math.floor(i / 6) * 1.2];
}
