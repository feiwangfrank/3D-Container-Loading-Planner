import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Container, PlacedBox } from '../types';
import { Maximize2, RotateCcw, Box, Layers, Eye, Disc } from 'lucide-react';

interface ThreeCanvasProps {
  container: Container;
  placedBoxes: PlacedBox[];
  currentStep: number;
  selectedBoxId: string | null;
  onSelectBox: (boxId: string | null) => void;
  visualizationMode: 'solid' | 'transparent' | 'xray' | 'stepColor';
}

export default function ThreeCanvas({
  container,
  placedBoxes,
  currentStep,
  selectedBoxId,
  onSelectBox,
  visualizationMode,
}: ThreeCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hoveredBox, setHoveredBox] = useState<PlacedBox | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Keep references to clean up easily
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const boxMeshesRef = useRef<Map<string, THREE.Group>>(new Map());

  // Function to check if a box is on the outer boundary of the cargo stack
  const isOuterBox = (box: PlacedBox, allBoxes: PlacedBox[], nx: number, ny: number, nz: number) => {
    // Collect coordinates
    const xs = allBoxes.map(b => b.x);
    const ys = allBoxes.map(b => b.y);
    const zs = allBoxes.map(b => b.z);

    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const minZ = Math.min(...zs);
    const maxZ = Math.max(...zs);

    return (
      box.x === minX ||
      box.x + box.w >= maxX ||
      box.y === minY ||
      box.y + box.h >= maxY ||
      box.z === minZ ||
      box.z + box.d >= maxZ
    );
  };

  // Build/Rebuild the Scene
  useEffect(() => {
    if (!mountRef.current || !canvasRef.current) return;

    // 1. Initialize Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#07080a'); // Dark Immersive Background
    sceneRef.current = scene;

    // 2. Initialize Camera
    // We scale the scene so coordinates match actual centimeters, but camera is positioned to view it all
    const maxDim = Math.max(container.length, container.width, container.height);
    const camera = new THREE.PerspectiveCamera(
      45,
      mountRef.current.clientWidth / mountRef.current.clientHeight,
      1,
      maxDim * 10
    );
    // Position camera at an angle looking down, similar to Python script view_init(elev=25, azim=-60)
    camera.position.set(container.length * 1.4, container.height * 1.5, container.width * 1.6);
    cameraRef.current = camera;

    // 3. Initialize Renderer
    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true,
      alpha: true,
    });
    renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    rendererRef.current = renderer;

    // 4. Initialize Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2 - 0.01; // Don't go below ground level
    // Set target to center of container
    controls.target.set(container.length / 2, container.height / 3, container.width / 2);
    controlsRef.current = controls;

    // 5. Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.7);
    dirLight1.position.set(container.length, container.height * 2, container.width * 1.5);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0xa5b4fc, 0.3); // Slight indigo secondary light
    dirLight2.position.set(-container.length, container.height, -container.width);
    scene.add(dirLight2);

    // 6. Draw Grid Floor / Base
    const gridHelper = new THREE.GridHelper(
      maxDim * 2,
      50,
      0x475569, // Center line color
      0x1e293b  // Grid line color
    );
    gridHelper.position.set(container.length / 2, 0, container.width / 2);
    scene.add(gridHelper);

    // 7. Draw Container Outer Boundaries (Red transparent outline, like Python script)
    const containerGeom = new THREE.BoxGeometry(container.length, container.height, container.width);
    // Shift geometry center to match our positive-only coordinate packing
    containerGeom.translate(container.length / 2, container.height / 2, container.width / 2);
    
    // Create container wireframe
    const edges = new THREE.EdgesGeometry(containerGeom);
    const containerOutline = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: 0xef4444, linewidth: 2 }) // Red border
    );
    scene.add(containerOutline);

    // Semi-transparent solid container back & bottom to give volumetric depth
    const containerMat = new THREE.MeshBasicMaterial({
      color: 0x334155,
      transparent: true,
      opacity: 0.03,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const containerMesh = new THREE.Mesh(containerGeom, containerMat);
    scene.add(containerMesh);

    // 8. Draw Packed Boxes
    const boxMeshes = new Map<string, THREE.Group>();
    const visibleBoxes = placedBoxes.filter(box => box.step <= currentStep);

    visibleBoxes.forEach((box) => {
      const group = new THREE.Group();
      group.name = box.id;

      // Box Geometry
      // We shrink slightly to show small gap between loaded boxes (adds realism and clarity)
      const shrink = 0.6; // 0.6 cm margin
      const boxGeom = new THREE.BoxGeometry(
        Math.max(0.2, box.w - shrink),
        Math.max(0.2, box.d - shrink), // Z represents height, in our Three.js, let's map:
        // standard BoxGeometry takes width, height, depth.
        // We pack as x=length, y=width, z=height (depth)
        // Let's match axes exactly:
        // Container L = X axis, H = Y axis, W = Z axis
        Math.max(0.2, box.h - shrink)
      );

      // Shift box center so local (0,0,0) of geometry aligns with standard bounding box
      boxGeom.translate(
        (box.w - shrink) / 2,
        (box.d - shrink) / 2,
        (box.h - shrink) / 2
      );

      // Determine colors and transparency based on visualizationMode
      let colorStr = box.color;
      let opacity = 1.0;
      let transparent = false;

      if (visualizationMode === 'stepColor') {
        // Color based on step loading sequence
        const ratio = box.step / Math.max(1, placedBoxes.length);
        // HSL gradient from Deep Blue (240) to Light Cyan/Green (120)
        const hue = 240 - ratio * 140;
        colorStr = `hsl(${hue}, 80%, 55%)`;
      }

      if (visualizationMode === 'transparent') {
        transparent = true;
        opacity = 0.45;
      } else if (visualizationMode === 'xray') {
        transparent = true;
        // Python Mode: Outer boxes are green shell (0.45 opacity), inner boxes are blue translucent (0.15 opacity)
        const isOuter = isOuterBox(box, visibleBoxes, 0, 0, 0);
        if (isOuter) {
          colorStr = '#10b981'; // Green
          opacity = 0.45;
        } else {
          colorStr = '#3b82f6'; // Blue
          opacity = 0.15;
        }
      }

      // Check if this box is selected
      const isSelected = selectedBoxId === box.id;
      if (isSelected) {
        colorStr = '#eab308'; // Highlight selected with Bright Yellow
        transparent = true;
        opacity = 0.95;
      }

      const material = new THREE.MeshPhongMaterial({
        color: new THREE.Color(colorStr),
        transparent: transparent,
        opacity: opacity,
        shininess: 40,
        specular: 0x333333,
        depthWrite: opacity > 0.8, // Only write to depth if mostly opaque to prevent sorting glitches on transparent styles
      });

      const mesh = new THREE.Mesh(boxGeom, material);
      group.add(mesh);

      // Add a subtle wireframe overlay/edges to make box borders sharp
      const boxEdges = new THREE.EdgesGeometry(boxGeom);
      const edgeMaterial = new THREE.LineBasicMaterial({
        color: isSelected ? 0xffffff : 0x000000,
        linewidth: isSelected ? 2 : 1,
        transparent: true,
        opacity: isSelected ? 0.9 : 0.25,
      });
      const edgeLines = new THREE.LineSegments(boxEdges, edgeMaterial);
      group.add(edgeLines);

      // Set box absolute coordinates in 3D scene (x=length, y=height, z=width)
      group.position.set(box.x, box.z, box.y);
      group.renderOrder = box.step; // Ensure stable, deterministic rendering order to prevent rotation glitches

      scene.add(group);
      boxMeshes.set(box.id, group);
    });

    boxMeshesRef.current = boxMeshes;

    // 9. Resize Observer
    const handleResize = () => {
      if (!mountRef.current || !renderer || !camera) return;
      const width = mountRef.current.clientWidth;
      const height = mountRef.current.clientHeight;

      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };

    const resizeObserver = new ResizeObserver(() => handleResize());
    resizeObserver.observe(mountRef.current);

    // 10. Animation Loop
    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      if (controls) controls.update();
      if (renderer && scene && camera) {
        renderer.render(scene, camera);
      }
    };
    animate();

    // Cleanup on unmount / change
    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      if (renderer) renderer.dispose();
      containerGeom.dispose();
      edges.dispose();
      
      boxMeshes.forEach((grp) => {
        grp.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.geometry.dispose();
            if (Array.isArray(child.material)) {
              child.material.forEach((m) => m.dispose());
            } else {
              child.material.dispose();
            }
          }
        });
      });
    };
  }, [container, placedBoxes, currentStep, selectedBoxId, visualizationMode]);

  // Click & Hover Handler (Raycasting)
  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current || !cameraRef.current || !sceneRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(x, y), cameraRef.current);

    // Gather all box groups inside our visible map
    const meshesToIntersect: THREE.Object3D[] = [];
    boxMeshesRef.current.forEach((group) => {
      // We only intersect with the solid box mesh, which is the first child
      if (group.children[0]) {
        meshesToIntersect.push(group.children[0]);
      }
    });

    const intersects = raycaster.intersectObjects(meshesToIntersect);

    if (intersects.length > 0) {
      // Find parent group of intersected mesh to get the Box ID
      const clickedMesh = intersects[0].object;
      const boxId = clickedMesh.parent?.name || null;
      onSelectBox(boxId);
    } else {
      onSelectBox(null);
    }
  };

  // Hover tracker
  const handleCanvasMouseMove = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current || !cameraRef.current || !sceneRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(x, y), cameraRef.current);

    const meshesToIntersect: THREE.Object3D[] = [];
    boxMeshesRef.current.forEach((group) => {
      if (group.children[0]) {
        meshesToIntersect.push(group.children[0]);
      }
    });

    const intersects = raycaster.intersectObjects(meshesToIntersect);

    if (intersects.length > 0) {
      const hoveredMesh = intersects[0].object;
      const boxId = hoveredMesh.parent?.name;
      const foundBox = placedBoxes.find((b) => b.id === boxId);
      if (foundBox) {
        setHoveredBox(foundBox);
        return;
      }
    }
    setHoveredBox(null);
  };

  // Reset Camera View
  const handleResetCamera = () => {
    if (!cameraRef.current || !controlsRef.current) return;
    cameraRef.current.position.set(container.length * 1.4, container.height * 1.5, container.width * 1.6);
    controlsRef.current.target.set(container.length / 2, container.height / 3, container.width / 2);
    controlsRef.current.update();
  };

  const handleSetOrthographic = (view: 'top' | 'front' | 'side') => {
    if (!cameraRef.current || !controlsRef.current) return;
    const dist = Math.max(container.length, container.width, container.height) * 1.8;
    
    // Target center
    const tx = container.length / 2;
    const ty = container.height / 3;
    const tz = container.width / 2;
    controlsRef.current.target.set(tx, ty, tz);

    if (view === 'top') {
      cameraRef.current.position.set(tx, dist, tz);
    } else if (view === 'front') {
      cameraRef.current.position.set(tx, ty, dist);
    } else if (view === 'side') {
      cameraRef.current.position.set(dist, ty, tz);
    }
    controlsRef.current.update();
  };

  return (
    <div className="relative w-full h-full bg-[#07080a] rounded-xl overflow-hidden shadow-2xl border border-white/10" ref={mountRef}>
      {/* 3D Canvas element */}
      <canvas
        ref={canvasRef}
        className="w-full h-full cursor-grab active:cursor-grabbing block"
        onClick={handleCanvasClick}
        onMouseMove={handleCanvasMouseMove}
        id="three-container-canvas"
      />

      {/* Floating 3D Control Rails */}
      <div className="absolute top-4 left-4 flex flex-col gap-2 z-10 pointer-events-auto">
        <button
          onClick={handleResetCamera}
          className="p-2 bg-bg-panel/95 hover:bg-white/5 text-white/70 hover:text-white rounded-lg shadow-lg border border-white/10 transition-all flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider"
          title="Reset Camera Position"
          id="btn-reset-cam"
        >
          <RotateCcw size={12} className="text-accent-green" />
          Reset View
        </button>

        <div className="flex gap-1 p-1 bg-bg-panel/95 rounded-lg border border-white/10 shadow-lg">
          <button
            onClick={() => handleSetOrthographic('top')}
            className="px-2 py-1 hover:bg-white/5 text-white/60 hover:text-white rounded text-[10px] font-bold tracking-wider uppercase transition-all"
            id="btn-cam-top"
          >
            Top
          </button>
          <button
            onClick={() => handleSetOrthographic('front')}
            className="px-2 py-1 hover:bg-white/5 text-white/60 hover:text-white rounded text-[10px] font-bold tracking-wider uppercase transition-all"
            id="btn-cam-front"
          >
            Front
          </button>
          <button
            onClick={() => handleSetOrthographic('side')}
            className="px-2 py-1 hover:bg-white/5 text-white/60 hover:text-white rounded text-[10px] font-bold tracking-wider uppercase transition-all"
            id="btn-cam-side"
          >
            Side
          </button>
        </div>
      </div>

      {/* Hover Info Tooltip */}
      {hoveredBox && (
        <div className="absolute bottom-4 left-4 bg-bg-panel/95 border border-white/10 p-3 rounded-lg shadow-2xl max-w-xs z-10 animate-fade-in pointer-events-none">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-3 h-3 rounded" style={{ backgroundColor: hoveredBox.color }} />
            <h4 className="text-xs font-bold text-white">{hoveredBox.name}</h4>
          </div>
          <p className="text-[10px] text-white/50">Step loaded: <span className="text-accent-green font-bold">#{hoveredBox.step}</span></p>
          <div className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1 text-[10px] text-white/75 border-t border-white/10 pt-1.5">
            <div>Dim: <span className="font-mono text-white">{hoveredBox.w}×{hoveredBox.h}×{hoveredBox.d} cm</span></div>
            <div>Pos: <span className="font-mono text-white">({Math.round(hoveredBox.x)}, {Math.round(hoveredBox.y)}, {Math.round(hoveredBox.z)})</span></div>
            <div>Weight: <span className="font-mono text-white">{hoveredBox.weight} kg</span></div>
          </div>
        </div>
      )}

      {/* Mode Status Legend Indicator */}
      <div className="absolute top-4 right-4 bg-bg-panel/90 border border-white/10 px-2.5 py-1.5 rounded-lg flex items-center gap-3 text-[10px] text-white/50 font-bold uppercase tracking-wider z-10 shadow-md">
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-sm border border-red-500 bg-red-500/10" />
          <span>Container (Red)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-sm bg-accent-blue" />
          <span>Cargo Box</span>
        </div>
      </div>
    </div>
  );
}
