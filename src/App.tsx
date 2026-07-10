import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Container, BoxType, STANDARD_CONTAINERS } from './types';
import { packContainer } from './utils/packing';
import ContainerSelector from './components/ContainerSelector';
import CargoManager from './components/CargoManager';
import ThreeCanvas from './components/ThreeCanvas';
import AnalyticsPanel from './components/AnalyticsPanel';
import ManifestTable from './components/ManifestTable';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  HelpCircle,
  TrendingUp,
  LayoutGrid,
  Info,
  Layers,
  Sparkles,
  Database,
  Anchor,
  Clock,
  Settings
} from 'lucide-react';

export default function App() {
  // 1. Initial State matching the Homogeneous Python Script Container Load (1512 Boxes)
  const [selectedContainer, setSelectedContainer] = useState<Container>(
    STANDARD_CONTAINERS.find(c => c.id === '40HQ') || STANDARD_CONTAINERS[2]
  );

  const [boxes, setBoxes] = useState<BoxType[]>([
    {
      id: 'box-python-demo',
      name: 'Standard Box (Python Grid)',
      length: 42,
      width: 34,
      height: 27,
      weight: 12,
      color: '#1f77b4',
      quantity: 1512,
    }
  ]);

  const [currentStep, setCurrentStep] = useState<number>(0);
  const [selectedBoxId, setSelectedBoxId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playSpeed, setPlaySpeed] = useState(150); // ms per step
  const [visualizationMode, setVisualizationMode] = useState<'solid' | 'transparent' | 'xray' | 'stepColor'>('xray');

  // 2. Perform Packing on State Change
  const packingResult = useMemo(() => {
    return packContainer(selectedContainer, boxes);
  }, [selectedContainer, boxes]);

  const totalPlacedCount = packingResult.placedBoxes.length;

  // Set step to maximum loaded count initially or on container/boxes change
  useEffect(() => {
    setCurrentStep(totalPlacedCount);
  }, [totalPlacedCount]);

  // 3. Playback Animation Engine
  useEffect(() => {
    if (!isPlaying) return;

    const interval = setInterval(() => {
      setCurrentStep((prev) => {
        if (prev >= totalPlacedCount) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, playSpeed);

    return () => clearInterval(interval);
  }, [isPlaying, totalPlacedCount, playSpeed]);

  // 4. State mutator handlers
  const handleAddBox = (newBox: BoxType) => {
    setBoxes([...boxes, newBox]);
  };

  const handleUpdateBox = (updatedBox: BoxType) => {
    setBoxes(boxes.map(b => b.id === updatedBox.id ? updatedBox : b));
  };

  const handleDeleteBox = (id: string) => {
    setBoxes(boxes.filter(b => b.id !== id));
  };

  // Preset Configurations
  const handleLoadPreset = (presetName: 'homogeneous' | 'mixed' | 'heavyLight' | 'crushSensitive') => {
    setIsPlaying(false);
    setSelectedBoxId(null);

    if (presetName === 'homogeneous') {
      // Python's exact Homogeneous Grid
      setSelectedContainer(STANDARD_CONTAINERS.find(c => c.id === '40HQ') || STANDARD_CONTAINERS[2]);
      setBoxes([
        {
          id: 'box-python-demo',
          name: 'Standard Box (Python Grid)',
          length: 42,
          width: 34,
          height: 27,
          weight: 12,
          color: '#1f77b4',
          quantity: 1512,
        }
      ]);
    } else if (presetName === 'mixed') {
      // Mixed Logistics
      setSelectedContainer(STANDARD_CONTAINERS.find(c => c.id === '40HQ') || STANDARD_CONTAINERS[2]);
      setBoxes([
        {
          id: 'box-mixed-lg',
          name: 'Heavy Engine Parts Crate',
          length: 120,
          width: 80,
          height: 90,
          weight: 240,
          color: '#ef4444', // Red
          quantity: 8,
          maxStack: 2,
        },
        {
          id: 'box-mixed-md',
          name: 'Consumer Electronics Carton',
          length: 55,
          width: 45,
          height: 35,
          weight: 18,
          color: '#10b981', // Emerald
          quantity: 120,
        },
        {
          id: 'box-mixed-sm',
          name: 'Retail Accessory Box',
          length: 30,
          width: 25,
          height: 20,
          weight: 4,
          color: '#3b82f6', // Blue
          quantity: 240,
        },
        {
          id: 'box-mixed-tube',
          name: 'Poster Shipping Roll Tube',
          length: 20,
          width: 20,
          height: 100,
          weight: 3,
          color: '#f59e0b', // Amber
          quantity: 45,
        }
      ]);
    } else if (presetName === 'heavyLight') {
      // Heavy bottom distribution
      setSelectedContainer(STANDARD_CONTAINERS.find(c => c.id === '40GP') || STANDARD_CONTAINERS[1]);
      setBoxes([
        {
          id: 'heavy-machinery',
          name: 'Industrial Cast-Iron Tool Block',
          length: 150,
          width: 120,
          height: 80,
          weight: 1500, // Very heavy
          color: '#8b5cf6', // Purple
          quantity: 4,
          maxStack: 1, // Absolutely no stacking on top
        },
        {
          id: 'light-packaging',
          name: 'Bubble Wrap Protective Box',
          length: 45,
          width: 45,
          height: 45,
          weight: 2.5,
          color: '#ec4899', // Pink
          quantity: 180,
        }
      ]);
    }
  };

  return (
    <div className="min-h-screen bg-bg-dark text-slate-100 flex flex-col font-sans">
      {/* Upper Navigation Command Bar */}
      <header className="border-b border-white/10 bg-bg-header px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-accent-green/10 rounded-xl border border-accent-green/30 shadow-inner">
            <Anchor className="text-accent-green" size={24} />
          </div>
          <div>
            <h1 className="text-base font-extrabold tracking-wider uppercase text-white">3D Container Loading Planner</h1>
            <p className="text-xs text-white/50 font-medium">Professional cargo load calculation, 3D visualization & balance diagnostics</p>
          </div>
        </div>

        {/* Current system status, active timestamp */}
        <div className="flex items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 bg-bg-dark px-3 py-1.5 rounded-lg border border-white/5">
            <Clock size={13} className="text-white/40" />
            <span className="font-mono text-white/60 text-[11px] tracking-wide">UTC: 2026-07-06 23:52:16</span>
          </div>
          <div className="flex items-center gap-1.5 bg-bg-dark px-3 py-1.5 rounded-lg border border-white/5">
            <Database size={13} className="text-accent-blue" />
            <span className="font-mono text-white/60 text-[11px] tracking-wide">Offline Local Engine</span>
          </div>
        </div>
      </header>

      {/* Main Workspace Layout */}
      <main className="flex-1 p-6 overflow-y-auto space-y-6">
        {/* Core Loading Plan overview cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 bg-bg-panel border border-white/10 rounded-xl shadow-lg">
            <div className="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1">Loaded Volume</div>
            <div className="text-xl font-extrabold text-white font-mono">
              {(packingResult.totalVolumeUsed / 1000000).toFixed(2)} <span className="text-xs font-normal text-white/40">m³</span>
            </div>
            <p className="text-[10px] text-accent-blue mt-1.5 font-semibold">
              {packingResult.volumeUtilization.toFixed(1)}% volumetric efficiency
            </p>
          </div>

          <div className="p-4 bg-bg-panel border border-white/10 rounded-xl shadow-lg">
            <div className="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1">Loaded Weight</div>
            <div className="text-xl font-extrabold text-white font-mono">
              {packingResult.totalWeight.toLocaleString()} <span className="text-xs font-normal text-white/40">kg</span>
            </div>
            <p className={`text-[10px] mt-1.5 font-semibold ${packingResult.weightUtilization > 95 ? 'text-red-400' : 'text-accent-green'}`}>
              {packingResult.weightUtilization.toFixed(1)}% weight capacity
            </p>
          </div>

          <div className="p-4 bg-bg-panel border border-white/10 rounded-xl shadow-lg">
            <div className="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1">Load Completeness</div>
            <div className="text-xl font-extrabold text-white font-mono">
              {packingResult.placedBoxes.length} {boxes.some(b => b.quantity === 0) ? (
                <span className="text-xs font-normal text-white/45">pcs (Auto-Optimal)</span>
              ) : (
                <span className="text-xs font-normal text-white/40">/ {boxes.reduce((a, b) => a + b.quantity, 0)} pcs</span>
              )}
            </div>
            <p className="text-[10px] text-white/50 mt-1.5">
              {packingResult.unplacedBoxes.length === 0 ? '✓ All cargo placed successfully' : `⚠ ${packingResult.unplacedBoxes.reduce((a, b) => a + b.count, 0)} boxes bypassed`}
            </p>
          </div>

          <div className="p-4 bg-bg-panel border border-white/10 rounded-xl shadow-lg">
            <div className="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1">Center of Gravity</div>
            <div className="text-xl font-extrabold text-white font-mono">
              {Math.abs(packingResult.centerOfGravity.x - 0.5) < 0.1 && Math.abs(packingResult.centerOfGravity.y - 0.5) < 0.1 ? (
                <span className="text-accent-green text-base font-bold">Perfect Balance</span>
              ) : (
                <span className="text-amber-500 text-base font-bold">Imbalanced Vector</span>
              )}
            </div>
            <p className="text-[10px] text-white/50 mt-1.5">
              CoG: ({packingResult.centerOfGravity.x.toFixed(2)}, {packingResult.centerOfGravity.y.toFixed(2)})
            </p>
          </div>
        </div>

        {/* Dashboard 3D Sandbox and Sidebar Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Container & Cargo Input settings */}
          <div className="space-y-6 lg:col-span-1">
            <ContainerSelector
              selectedContainer={selectedContainer}
              onContainerChange={setSelectedContainer}
            />
            <CargoManager
              boxes={boxes}
              onAddBox={handleAddBox}
              onUpdateBox={handleUpdateBox}
              onDeleteBox={handleDeleteBox}
              onLoadPreset={handleLoadPreset}
            />
          </div>

          {/* Right Column: 3D Simulator Interactive Box */}
          <div className="lg:col-span-2 flex flex-col h-full space-y-4">
            {/* 3D Viewer Box */}
            <div className="h-[440px] w-full flex-1 min-h-[380px]">
              <ThreeCanvas
                container={selectedContainer}
                placedBoxes={packingResult.placedBoxes}
                currentStep={currentStep}
                selectedBoxId={selectedBoxId}
                onSelectBox={setSelectedBoxId}
                visualizationMode={visualizationMode}
              />
            </div>

            {/* Animation Player Timeline Control panel */}
            <div className="bg-bg-panel border border-white/10 rounded-xl p-4 shadow-lg space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 bg-bg-dark rounded text-accent-green">
                    <Layers size={14} />
                  </span>
                  <div>
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Load Sequence Interactive Player</h4>
                    <p className="text-[10px] text-white/45">Slide timeline to inspect individual layers step-by-step</p>
                  </div>
                </div>

                {/* Transparency Modes Selector */}
                <div className="flex items-center gap-1.5 bg-bg-dark p-1 rounded-lg border border-white/5">
                  <span className="text-[9px] text-white/40 font-extrabold uppercase px-1.5">View:</span>
                  {(['solid', 'transparent', 'xray', 'stepColor'] as const).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setVisualizationMode(mode)}
                      className={`px-2.5 py-1 text-[10px] rounded font-bold uppercase tracking-wider transition-all cursor-pointer ${
                        visualizationMode === mode
                          ? 'bg-accent-green text-white shadow-md'
                          : 'text-white/40 hover:text-white/70'
                      }`}
                      id={`view-mode-${mode}`}
                    >
                      {mode === 'xray' ? 'Python X-Ray' : mode === 'stepColor' ? 'Heatmap' : mode}
                    </button>
                  ))}
                </div>
              </div>

              {/* Slider timeline */}
              <div className="flex items-center gap-4">
                <div className="flex gap-1.5">
                  <button
                    onClick={() => { setIsPlaying(false); setCurrentStep(0); }}
                    className="p-1.5 bg-bg-dark hover:bg-white/5 text-white/50 hover:text-white rounded border border-white/10 cursor-pointer"
                    title="Rewind to start"
                    id="btn-timeline-rewind"
                  >
                    <SkipBack size={13} />
                  </button>
                  <button
                    onClick={() => setIsPlaying(!isPlaying)}
                    className={`p-1.5 rounded border cursor-pointer transition-all ${
                      isPlaying
                        ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border-amber-500/30'
                        : 'bg-accent-green hover:bg-accent-green-hover text-white border-transparent'
                    }`}
                    title={isPlaying ? 'Pause' : 'Play Auto-Loading'}
                    id="btn-timeline-play-pause"
                  >
                    {isPlaying ? <Pause size={13} /> : <Play size={13} />}
                  </button>
                  <button
                    onClick={() => { setIsPlaying(false); setCurrentStep(totalPlacedCount); }}
                    className="p-1.5 bg-bg-dark hover:bg-white/5 text-white/50 hover:text-white rounded border border-white/10 cursor-pointer"
                    title="Jump to completion"
                    id="btn-timeline-forward"
                  >
                    <SkipForward size={13} />
                  </button>
                </div>

                <input
                  type="range"
                  min="0"
                  max={totalPlacedCount}
                  value={currentStep}
                  onChange={(e) => {
                    setIsPlaying(false);
                    setCurrentStep(Number(e.target.value));
                  }}
                  className="flex-1 accent-accent-green cursor-ew-resize py-2 h-4"
                  id="timeline-slider"
                />

                <div className="font-mono text-xs text-white/50 w-24 text-right">
                  Step <span className="text-white font-bold">{currentStep}</span> / {totalPlacedCount}
                </div>
              </div>

              {/* Playback speed options */}
              {isPlaying && (
                <div className="flex items-center justify-end gap-2 text-[10px] text-white/40 animate-fade-in">
                  <span>Playback speed:</span>
                  <div className="flex gap-1">
                    {[300, 150, 50].map((speed) => (
                      <button
                        key={speed}
                        onClick={() => setPlaySpeed(speed)}
                        className={`px-1.5 py-0.5 rounded border transition-all cursor-pointer font-bold ${
                          playSpeed === speed
                            ? 'border-accent-green/40 text-accent-green bg-accent-green/5'
                            : 'border-white/10 bg-bg-dark text-white/40'
                        }`}
                        id={`speed-${speed}`}
                      >
                        {speed === 300 ? '0.5x' : speed === 150 ? '1.0x' : '2.0x'}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Diagnostic Reports, Center of Gravity and Manifest details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <AnalyticsPanel
            container={selectedContainer}
            boxTypes={boxes}
            result={packingResult}
          />

          <ManifestTable
            placedBoxes={packingResult.placedBoxes}
            boxTypes={boxes}
            selectedBoxId={selectedBoxId}
            onSelectBox={setSelectedBoxId}
            onSetStep={setCurrentStep}
          />
        </div>
      </main>
    </div>
  );
}
