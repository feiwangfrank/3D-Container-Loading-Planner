export interface Container {
  id: string;
  name: string;
  length: number; // in cm
  width: number;  // in cm
  height: number; // in cm
  maxWeight: number; // in kg
}

export interface BoxType {
  id: string;
  name: string;
  length: number; // in cm
  width: number;  // in cm
  height: number; // in cm
  weight: number; // in kg
  color: string;
  quantity: number;
  maxStack?: number; // max layers allowed above this box
  allowedOrientations?: ('XYZ' | 'XZY' | 'YXZ' | 'YZX' | 'ZXY' | 'ZYX')[];
}

export interface PlacedBox {
  id: string;
  boxTypeId: string;
  name: string;
  color: string;
  // Position of the bottom-front-left corner
  x: number;
  y: number;
  z: number;
  // Actual dimensions after orientation
  w: number;
  h: number;
  d: number;
  weight: number;
  step: number; // Order of loading
}

export interface PackingResult {
  placedBoxes: PlacedBox[];
  unplacedBoxes: { boxTypeId: string; name: string; count: number }[];
  totalVolumeUsed: number; // in cm3
  totalWeight: number;    // in kg
  volumeUtilization: number; // percentage (0-100)
  weightUtilization: number; // percentage (0-100)
  centerOfGravity: { x: number; y: number; z: number }; // relative (0-1)
}

export const STANDARD_CONTAINERS: Container[] = [
  {
    id: '20GP',
    name: "20' General Purpose (20GP)",
    length: 589.8,
    width: 235.2,
    height: 239.3,
    maxWeight: 28200,
  },
  {
    id: '40GP',
    name: "40' General Purpose (40GP)",
    length: 1203.2,
    width: 235.2,
    height: 239.3,
    maxWeight: 28800,
  },
  {
    id: '40HQ',
    name: "40' High Cube (40HQ)",
    length: 1203.2,
    width: 235.2,
    height: 269.8,
    maxWeight: 28620,
  },
  {
    id: '45HQ',
    name: "45' High Cube (45HQ)",
    length: 1355.6,
    width: 235.2,
    height: 269.8,
    maxWeight: 27700,
  },
  {
    id: 'CUSTOM',
    name: "Custom Container",
    length: 1200,
    width: 235,
    height: 269,
    maxWeight: 28000,
  },
];
