import { Container, BoxType, PlacedBox, PackingResult } from '../types';

/**
 * Calculates packing layouts.
 * Supports homogeneous grid optimization and heterogeneous 3D bin packing.
 */
export function packContainer(container: Container, boxes: BoxType[]): PackingResult {
  const containerVol = container.length * container.width * container.height;
  
  // Process boxes: if quantity is 0, undefined, null, or NaN, calculate the optimal quantity (max possible by volume)
  const processedBoxes = boxes.map(b => {
    const q = b.quantity;
    if (q === undefined || q === null || q <= 0 || isNaN(q)) {
      const boxVol = b.length * b.width * b.height;
      const maxPossible = Math.floor(containerVol / boxVol);
      return {
        ...b,
        quantity: maxPossible,
        isOptimal: true
      };
    }
    return {
      ...b,
      quantity: q,
      isOptimal: false
    };
  });

  // Filter box types that have positive quantities
  const activeBoxes = processedBoxes.filter(b => b.quantity > 0);
  if (activeBoxes.length === 0) {
    return {
      placedBoxes: [],
      unplacedBoxes: [],
      totalVolumeUsed: 0,
      totalWeight: 0,
      volumeUtilization: 0,
      weightUtilization: 0,
      centerOfGravity: { x: 0.5, y: 0.5, z: 0.5 }
    };
  }

  // Check if it is a single box type (homogeneous cargo)
  const isHomogeneous = activeBoxes.length === 1;

  if (isHomogeneous) {
    return packHomogeneous(container, activeBoxes[0]);
  } else {
    return packHeterogeneous(container, activeBoxes);
  }
}

/**
 * Optimizes packing for a single cargo type by testing all 6 orientations
 * and choosing the one that maximizes packed quantity (up to box.quantity limit).
 */
function packHomogeneous(container: Container, box: BoxType): PackingResult {
  const containerVol = container.length * container.width * container.height;
  const boxVol = box.length * box.width * box.height;

  // Standard 6 3D orientations for a rectangular cuboid:
  // [dx, dy, dz] mapped to [length, width, height]
  const orientations = [
    { name: 'XYZ', dx: box.length, dy: box.width,  dz: box.height },
    { name: 'XZY', dx: box.length, dy: box.height, dz: box.width  },
    { name: 'YXZ', dx: box.width,  dy: box.length, dz: box.height },
    { name: 'YZX', dx: box.width,  dy: box.height, dz: box.length },
    { name: 'ZXY', dx: box.height, dy: box.length, dz: box.width  },
    { name: 'ZYX', dx: box.height, dy: box.width,  dz: box.length },
  ];

  let bestResult: PackingResult | null = null;
  let maxPackedCount = -1;

  for (const opt of orientations) {
    // Check if orientation is allowed (if configured)
    if (box.allowedOrientations && box.allowedOrientations.length > 0) {
      if (!box.allowedOrientations.includes(opt.name as any)) {
        continue;
      }
    }

    const nx = Math.floor(container.length / opt.dx);
    const ny = Math.floor(container.width / opt.dy);
    const nz = Math.floor(container.height / opt.dz);

    if (nx <= 0 || ny <= 0 || nz <= 0) continue;

    // Calculate grid packing
    const placedBoxes: PlacedBox[] = [];
    let count = 0;
    let currentWeight = 0;

    // We pack bottom to top (Z), back to front (Y), left to right (X)
    outer: for (let k = 0; k < nz; k++) {
      // Check max stacking limit
      if (box.maxStack !== undefined && k >= box.maxStack) {
        break;
      }

      for (let j = 0; j < ny; j++) {
        for (let i = 0; i < nx; i++) {
          if (count >= box.quantity) break outer;
          
          const x = i * opt.dx;
          const y = j * opt.dy;
          const z = k * opt.dz;
          
          if (currentWeight + box.weight > container.maxWeight) {
            break outer; // Weight limit exceeded
          }

          placedBoxes.push({
            id: `${box.id}-${count}`,
            boxTypeId: box.id,
            name: box.name,
            color: box.color,
            x, y, z,
            w: opt.dx,
            h: opt.dy,
            d: opt.dz,
            weight: box.weight,
            step: count + 1,
          });

          count++;
          currentWeight += box.weight;
        }
      }
    }

    const totalVolume = count * boxVol;
    const volUtil = (totalVolume / containerVol) * 100;
    const wtUtil = (currentWeight / container.maxWeight) * 100;

    // Calculate Center of Gravity
    let cgX = 0, cgY = 0, cgZ = 0;
    if (count > 0) {
      placedBoxes.forEach(p => {
        cgX += (p.x + p.w / 2);
        cgY += (p.y + p.h / 2);
        cgZ += (p.z + p.d / 2);
      });
      cgX = (cgX / count) / container.length;
      cgY = (cgY / count) / container.width;
      cgZ = (cgZ / count) / container.height;
    } else {
      cgX = 0.5; cgY = 0.5; cgZ = 0.5;
    }

    const unplacedCount = box.quantity - count;
    const unplacedBoxes = (box as any).isOptimal ? [] : (unplacedCount > 0 ? [{ boxTypeId: box.id, name: box.name, count: unplacedCount }] : []);

    const result: PackingResult = {
      placedBoxes,
      unplacedBoxes,
      totalVolumeUsed: totalVolume,
      totalWeight: currentWeight,
      volumeUtilization: volUtil,
      weightUtilization: wtUtil,
      centerOfGravity: { x: cgX, y: cgY, z: cgZ }
    };

    if (count > maxPackedCount) {
      maxPackedCount = count;
      bestResult = result;
    }
  }

  if (bestResult) return bestResult;

  // Return empty result if nothing fits
  return {
    placedBoxes: [],
    unplacedBoxes: (box as any).isOptimal ? [] : [{ boxTypeId: box.id, name: box.name, count: box.quantity }],
    totalVolumeUsed: 0,
    totalWeight: 0,
    volumeUtilization: 0,
    weightUtilization: 0,
    centerOfGravity: { x: 0.5, y: 0.5, z: 0.5 }
  };
}

interface EmptySpace {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
}

/**
 * Packs multiple box types using a greedy 3D bin packing heuristic.
 * Sorts boxes, tracks free spaces, and fills them, respecting constraints.
 */
function packHeterogeneous(container: Container, boxTypes: BoxType[]): PackingResult {
  const containerVol = container.length * container.width * container.height;
  
  // Create copies of boxes we need to pack, sorting them by volume descending (best for packing)
  const itemsToPack: { type: BoxType; index: number }[] = [];
  boxTypes.forEach(bt => {
    for (let i = 0; i < bt.quantity; i++) {
      itemsToPack.push({ type: bt, index: i });
    }
  });

  // Sort: Volume descending, then weight descending
  itemsToPack.sort((a, b) => {
    const volA = a.type.length * a.type.width * a.type.height;
    const volB = b.type.length * b.type.width * b.type.height;
    if (volB !== volA) return volB - volA;
    return b.type.weight - a.type.weight;
  });

  const placedBoxes: PlacedBox[] = [];
  let totalWeight = 0;
  let totalVolume = 0;

  // Track unplaced items
  const unplacedMap = new Map<string, number>();
  boxTypes.forEach(b => unplacedMap.set(b.id, b.quantity));

  // Maintain list of empty spaces in the container.
  // Initially, one large space of the entire container size.
  let spaces: EmptySpace[] = [
    { x: 0, y: 0, z: 0, w: container.length, h: container.width, d: container.height }
  ];

  let stepCounter = 1;

  for (const item of itemsToPack) {
    const box = item.type;

    // Check container weight limit
    if (totalWeight + box.weight > container.maxWeight) {
      continue;
    }

    // Try to find the best space and orientation for this box.
    // We prefer spaces that are lower in Z (bottom-first), then closer to Y=0 (back-first), then closer to X=0 (left-first).
    let bestSpaceIndex = -1;
    let bestOrientation: { w: number; h: number; d: number } | null = null;
    let bestScore = Infinity; // Lower score is better

    // Find allowed orientations
    const orientations = [
      { name: 'XYZ', w: box.length, h: box.width,  d: box.height },
      { name: 'XZY', w: box.length, h: box.height, d: box.width  },
      { name: 'YXZ', w: box.width,  h: box.length, d: box.height },
      { name: 'YZX', w: box.width,  h: box.height, d: box.length },
      { name: 'ZXY', w: box.height, h: box.length, d: box.width  },
      { name: 'ZYX', w: box.height, h: box.width,  d: box.length },
    ];

    const allowedOrientations = orientations.filter(opt => {
      if (box.allowedOrientations && box.allowedOrientations.length > 0) {
        return box.allowedOrientations.includes(opt.name as any);
      }
      return true;
    });

    for (let sIdx = 0; sIdx < spaces.length; sIdx++) {
      const space = spaces[sIdx];

      for (const opt of allowedOrientations) {
        // Fits in space?
        if (opt.w <= space.w && opt.h <= space.h && opt.d <= space.d) {
          // Calculate score. We want to place boxes:
          // 1. At the lowest possible Z height (base level)
          // 2. Deepest in the container (Y coordinate)
          // 3. Closest to the left (X coordinate)
          const score = space.z * 1000000 + space.y * 1000 + space.x;
          
          if (score < bestScore) {
            // Check max stack height constraint.
            // If z > 0, check if we're stacking too high (we'd need support below it)
            // Let's assume packing from bottom up ensures support, and we respect box.maxStack
            if (box.maxStack !== undefined) {
              const currentLayers = Math.round(space.z / opt.d);
              if (currentLayers > box.maxStack) {
                continue; 
              }
            }

            bestScore = score;
            bestSpaceIndex = sIdx;
            bestOrientation = opt;
          }
        }
      }
    }

    if (bestSpaceIndex !== -1 && bestOrientation) {
      const space = spaces[bestSpaceIndex];
      const pBox: PlacedBox = {
        id: `${box.id}-${item.index}-${stepCounter}`,
        boxTypeId: box.id,
        name: box.name,
        color: box.color,
        x: space.x,
        y: space.y,
        z: space.z,
        w: bestOrientation.w,
        h: bestOrientation.h,
        d: bestOrientation.d,
        weight: box.weight,
        step: stepCounter++,
      };

      placedBoxes.push(pBox);
      totalWeight += box.weight;
      totalVolume += box.length * box.width * box.height;
      unplacedMap.set(box.id, (unplacedMap.get(box.id) || 1) - 1);

      // Split the space where the box was placed into 3 smaller spaces.
      // This is a standard 3D bin packing space splitting.
      const remSpaceX: EmptySpace = {
        x: space.x + pBox.w,
        y: space.y,
        z: space.z,
        w: space.w - pBox.w,
        h: space.h,
        d: space.d
      };
      const remSpaceY: EmptySpace = {
        x: space.x,
        y: space.y + pBox.h,
        z: space.z,
        w: pBox.w,
        h: space.h - pBox.h,
        d: space.d
      };
      const remSpaceZ: EmptySpace = {
        x: space.x,
        y: space.y,
        z: space.z + pBox.d,
        w: pBox.w,
        h: pBox.h,
        d: space.d - pBox.d
      };

      // Remove the filled space and insert the split spaces (if they have positive volume)
      spaces.splice(bestSpaceIndex, 1);
      if (remSpaceX.w > 0 && remSpaceX.h > 0 && remSpaceX.d > 0) spaces.push(remSpaceX);
      if (remSpaceY.w > 0 && remSpaceY.h > 0 && remSpaceY.d > 0) spaces.push(remSpaceY);
      if (remSpaceZ.w > 0 && remSpaceZ.h > 0 && remSpaceZ.d > 0) spaces.push(remSpaceZ);

      // Clean up & merge spaces that are contained within others, and sort spaces to prioritize packing order
      spaces = cleanAndSortSpaces(spaces);
    }
  }

  // Prep unplaced list
  const unplacedBoxes: { boxTypeId: string; name: string; count: number }[] = [];
  unplacedMap.forEach((count, boxTypeId) => {
    if (count > 0) {
      const box = boxTypes.find(bt => bt.id === boxTypeId);
      if (box && !(box as any).isOptimal) {
        unplacedBoxes.push({ boxTypeId, name: box.name, count });
      }
    }
  });

  // Center of Gravity calculation
  let cgX = 0, cgY = 0, cgZ = 0;
  if (placedBoxes.length > 0) {
    let weightSum = 0;
    placedBoxes.forEach(p => {
      const boxWeight = p.weight;
      cgX += (p.x + p.w / 2) * boxWeight;
      cgY += (p.y + p.h / 2) * boxWeight;
      cgZ += (p.z + p.d / 2) * boxWeight;
      weightSum += boxWeight;
    });
    if (weightSum > 0) {
      cgX = (cgX / weightSum) / container.length;
      cgY = (cgY / weightSum) / container.width;
      cgZ = (cgZ / weightSum) / container.height;
    } else {
      cgX = 0.5; cgY = 0.5; cgZ = 0.5;
    }
  } else {
    cgX = 0.5; cgY = 0.5; cgZ = 0.5;
  }

  return {
    placedBoxes,
    unplacedBoxes,
    totalVolumeUsed: totalVolume,
    totalWeight,
    volumeUtilization: (totalVolume / containerVol) * 100,
    weightUtilization: (totalWeight / container.maxWeight) * 100,
    centerOfGravity: { x: cgX, y: cgY, z: cgZ }
  };
}

/**
 * Removes sub-optimal spaces and sorts empty spaces.
 */
function cleanAndSortSpaces(spaces: EmptySpace[]): EmptySpace[] {
  // Filter out any spaces that are fully enclosed by another space
  const filtered = spaces.filter((s1, idx1) => {
    const isEnclosed = spaces.some((s2, idx2) => {
      if (idx1 === idx2) return false;
      return (
        s1.x >= s2.x &&
        s1.y >= s2.y &&
        s1.z >= s2.z &&
        s1.x + s1.w <= s2.x + s2.w &&
        s1.y + s1.h <= s2.y + s2.h &&
        s1.z + s1.d <= s2.z + s2.d
      );
    });
    return !isEnclosed;
  });

  // Sort space to prioritize lower height (Z), then depth (Y), then horizontal width (X)
  return filtered.sort((a, b) => {
    if (a.z !== b.z) return a.z - b.z;
    if (a.y !== b.y) return a.y - b.y;
    return a.x - b.x;
  });
}
