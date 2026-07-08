import React, { useState } from 'react';
import { Container, STANDARD_CONTAINERS } from '../types';
import { Package, HelpCircle, AlertTriangle, ArrowRightLeft } from 'lucide-react';

interface ContainerSelectorProps {
  selectedContainer: Container;
  onContainerChange: (container: Container) => void;
}

export default function ContainerSelector({
  selectedContainer,
  onContainerChange,
}: ContainerSelectorProps) {
  const [isCustom, setIsCustom] = useState(selectedContainer.id === 'CUSTOM');
  const [length, setLength] = useState(selectedContainer.length);
  const [width, setWidth] = useState(selectedContainer.width);
  const [height, setHeight] = useState(selectedContainer.height);
  const [maxWeight, setMaxWeight] = useState(selectedContainer.maxWeight);

  const handlePresetSelect = (id: string) => {
    const found = STANDARD_CONTAINERS.find(c => c.id === id);
    if (!found) return;

    if (id === 'CUSTOM') {
      setIsCustom(true);
      onContainerChange({
        id: 'CUSTOM',
        name: 'Custom Container',
        length,
        width,
        height,
        maxWeight,
      });
    } else {
      setIsCustom(false);
      setLength(found.length);
      setWidth(found.width);
      setHeight(found.height);
      setMaxWeight(found.maxWeight);
      onContainerChange(found);
    }
  };

  const handleCustomChange = (field: 'length' | 'width' | 'height' | 'maxWeight', val: number) => {
    let updatedLength = length;
    let updatedWidth = width;
    let updatedHeight = height;
    let updatedMaxWeight = maxWeight;

    if (field === 'length') { updatedLength = val; setLength(val); }
    if (field === 'width') { updatedWidth = val; setWidth(val); }
    if (field === 'height') { updatedHeight = val; setHeight(val); }
    if (field === 'maxWeight') { updatedMaxWeight = val; setMaxWeight(val); }

    onContainerChange({
      id: 'CUSTOM',
      name: 'Custom Container',
      length: updatedLength,
      width: updatedWidth,
      height: updatedHeight,
      maxWeight: updatedMaxWeight,
    });
  };

  return (
    <div className="bg-bg-panel border border-white/10 rounded-xl p-5 shadow-lg" id="container-selector-card">
      <div className="flex items-center gap-2 mb-4">
        <Package className="text-accent-green" size={20} />
        <h3 className="text-sm font-bold text-white uppercase tracking-wider">Container Specifications</h3>
      </div>

      {/* Preset List */}
      <div className="space-y-2 mb-4">
        <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest block mb-1">Standard ISO Cargo Presets</label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {STANDARD_CONTAINERS.map((preset) => {
            const isSelected = selectedContainer.id === preset.id || (preset.id === 'CUSTOM' && isCustom);
            return (
              <button
                key={preset.id}
                onClick={() => handlePresetSelect(preset.id)}
                className={`p-3 text-left rounded-lg border text-xs transition-all flex flex-col justify-between cursor-pointer ${
                  isSelected
                    ? 'border-accent-green bg-accent-green/10 text-accent-green shadow-md'
                    : 'border-white/5 bg-bg-dark hover:bg-white/5 text-white/50'
                }`}
                id={`preset-${preset.id}`}
              >
                <div className="font-bold text-white mb-1">{preset.name}</div>
                <div className="font-mono text-[10px] space-y-0.5 opacity-80">
                  <div>Dimensions: {preset.length} × {preset.width} × {preset.height} cm</div>
                  <div>Max Payload: {preset.maxWeight.toLocaleString()} kg</div>
                  <div>Volume: {((preset.length * preset.width * preset.height) / 1000000).toFixed(1)} m³</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Controls */}
      {isCustom && (
        <div className="border-t border-white/10 pt-4 mt-4 space-y-3 animate-fade-in" id="custom-container-controls">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-white/50 uppercase tracking-widest">Custom Boundaries (cm)</span>
            <span className="text-[10px] text-white/30 italic">Adjust sliders or enter numbers</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] text-white/40 font-bold uppercase tracking-wider block mb-1">Length (X-axis)</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={length}
                  onChange={(e) => handleCustomChange('length', Math.max(1, Number(e.target.value)))}
                  className="w-full bg-bg-dark border border-white/10 rounded px-2 py-1.5 font-mono text-xs text-white focus:outline-none focus:border-accent-green"
                  id="custom-len-input"
                />
              </div>
              <input
                type="range"
                min="100"
                max="2000"
                value={length}
                onChange={(e) => handleCustomChange('length', Number(e.target.value))}
                className="w-full accent-accent-green mt-1.5 cursor-ew-resize"
                id="custom-len-range"
              />
            </div>

            <div>
              <label className="text-[10px] text-white/40 font-bold uppercase tracking-wider block mb-1">Width (Y-axis)</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={width}
                  onChange={(e) => handleCustomChange('width', Math.max(1, Number(e.target.value)))}
                  className="w-full bg-bg-dark border border-white/10 rounded px-2 py-1.5 font-mono text-xs text-white focus:outline-none focus:border-accent-green"
                  id="custom-wid-input"
                />
              </div>
              <input
                type="range"
                min="50"
                max="500"
                value={width}
                onChange={(e) => handleCustomChange('width', Number(e.target.value))}
                className="w-full accent-accent-green mt-1.5 cursor-ew-resize"
                id="custom-wid-range"
              />
            </div>

            <div>
              <label className="text-[10px] text-white/40 font-bold uppercase tracking-wider block mb-1">Height (Z-axis)</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={height}
                  onChange={(e) => handleCustomChange('height', Math.max(1, Number(e.target.value)))}
                  className="w-full bg-bg-dark border border-white/10 rounded px-2 py-1.5 font-mono text-xs text-white focus:outline-none focus:border-accent-green"
                  id="custom-hgt-input"
                />
              </div>
              <input
                type="range"
                min="50"
                max="500"
                value={height}
                onChange={(e) => handleCustomChange('height', Number(e.target.value))}
                className="w-full accent-accent-green mt-1.5 cursor-ew-resize"
                id="custom-hgt-range"
              />
            </div>

            <div>
              <label className="text-[10px] text-white/40 font-bold uppercase tracking-wider block mb-1">Max Payload (kg)</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={maxWeight}
                  onChange={(e) => handleCustomChange('maxWeight', Math.max(1, Number(e.target.value)))}
                  className="w-full bg-bg-dark border border-white/10 rounded px-2 py-1.5 font-mono text-xs text-white focus:outline-none focus:border-accent-green"
                  id="custom-wgt-input"
                />
              </div>
              <input
                type="range"
                min="1000"
                max="50000"
                step="500"
                value={maxWeight}
                onChange={(e) => handleCustomChange('maxWeight', Number(e.target.value))}
                className="w-full accent-accent-green mt-1.5 cursor-ew-resize"
                id="custom-wgt-range"
              />
            </div>
          </div>
        </div>
      )}

      {/* Quick Volume Stats */}
      <div className="mt-4 p-3 bg-bg-dark rounded-lg border border-white/5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-white/40">
        <span>Container Max Volume:</span>
        <span className="font-mono text-white/80 text-xs">
          {((selectedContainer.length * selectedContainer.width * selectedContainer.height) / 1000000).toFixed(2)} m³
        </span>
      </div>
    </div>
  );
}
