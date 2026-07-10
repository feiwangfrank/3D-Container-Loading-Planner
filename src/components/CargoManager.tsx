import React, { useState } from 'react';
import { BoxType } from '../types';
import { Layers3, Plus, Trash2, Edit2, Check, RefreshCw, Box, Layers } from 'lucide-react';

interface CargoManagerProps {
  boxes: BoxType[];
  onAddBox: (box: BoxType) => void;
  onUpdateBox: (box: BoxType) => void;
  onDeleteBox: (id: string) => void;
  onLoadPreset: (presetName: 'homogeneous' | 'mixed' | 'heavyLight' | 'crushSensitive') => void;
}

export default function CargoManager({
  boxes,
  onAddBox,
  onUpdateBox,
  onDeleteBox,
  onLoadPreset,
}: CargoManagerProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [length, setLength] = useState(42);
  const [width, setWidth] = useState(34);
  const [height, setHeight] = useState(27);
  const [weight, setWeight] = useState(12);
  const [quantity, setQuantity] = useState(100);
  const [color, setColor] = useState('#6366f1');
  const [maxStack, setMaxStack] = useState<number | undefined>(undefined);
  const [allowedOrientations, setAllowedOrientations] = useState<string[]>(['XYZ', 'XZY', 'YXZ', 'YZX', 'ZXY', 'ZYX']);

  const PRESET_COLORS = [
    '#6366f1', // Indigo
    '#10b981', // Emerald
    '#3b82f6', // Blue
    '#f59e0b', // Amber
    '#ef4444', // Red
    '#ec4899', // Pink
    '#8b5cf6', // Purple
    '#14b8a6', // Teal
  ];

  const handleOpenAddForm = () => {
    setIsAdding(true);
    setEditingId(null);
    setName(`Cargo Type ${boxes.length + 1}`);
    setLength(40);
    setWidth(30);
    setHeight(25);
    setWeight(10);
    setQuantity(50);
    setColor(PRESET_COLORS[boxes.length % PRESET_COLORS.length]);
    setMaxStack(undefined);
    setAllowedOrientations(['XYZ', 'XZY', 'YXZ', 'YZX', 'ZXY', 'ZYX']);
  };

  const handleOpenEditForm = (b: BoxType) => {
    setEditingId(b.id);
    setIsAdding(false);
    setName(b.name);
    setLength(b.length);
    setWidth(b.width);
    setHeight(b.height);
    setWeight(b.weight);
    setQuantity(b.quantity);
    setColor(b.color);
    setMaxStack(b.maxStack);
    setAllowedOrientations(b.allowedOrientations || ['XYZ', 'XZY', 'YXZ', 'YZX', 'ZXY', 'ZYX']);
  };

  const handleSave = () => {
    if (!name.trim()) return;

    const boxData: BoxType = {
      id: editingId || `box-${Date.now()}`,
      name,
      length,
      width,
      height,
      weight,
      quantity,
      color,
      maxStack: maxStack || undefined,
      allowedOrientations: allowedOrientations as any[],
    };

    if (editingId) {
      onUpdateBox(boxData);
      setEditingId(null);
    } else {
      onAddBox(boxData);
      setIsAdding(false);
    }
  };

  const toggleOrientation = (orientation: string) => {
    if (allowedOrientations.includes(orientation)) {
      if (allowedOrientations.length > 1) {
        setAllowedOrientations(allowedOrientations.filter(o => o !== orientation));
      }
    } else {
      setAllowedOrientations([...allowedOrientations, orientation]);
    }
  };

  return (
    <div className="bg-bg-panel border border-white/10 rounded-xl p-5 shadow-lg flex flex-col h-full" id="cargo-manager-card">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Layers3 className="text-accent-green" size={20} />
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">Cargo Items Inventory</h3>
        </div>
        {!isAdding && !editingId && (
          <button
            onClick={handleOpenAddForm}
            className="px-2.5 py-1.5 bg-accent-green hover:bg-accent-green-hover text-white rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1 shadow-md transition-all cursor-pointer"
            id="btn-add-cargo"
          >
            <Plus size={14} /> Add Cargo
          </button>
        )}
      </div>

      {/* Demo Load Presets */}
      <div className="mb-4">
        <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest block mb-1.5">Load Configuration Scenarios</label>
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => onLoadPreset('homogeneous')}
            className="px-2 py-1 bg-bg-dark hover:bg-white/5 text-[10px] text-white/70 font-bold uppercase tracking-wider rounded border border-white/10 flex items-center gap-1 transition-all cursor-pointer"
            id="preset-homo-load"
          >
            <RefreshCw size={10} className="text-accent-green" /> Python Grid (1512 Boxes)
          </button>
          <button
            onClick={() => onLoadPreset('mixed')}
            className="px-2 py-1 bg-bg-dark hover:bg-white/5 text-[10px] text-white/70 font-bold uppercase tracking-wider rounded border border-white/10 flex items-center gap-1 transition-all cursor-pointer"
            id="preset-mixed-load"
          >
            <RefreshCw size={10} className="text-accent-blue" /> Mixed Logistics (Multi-Box)
          </button>
          <button
            onClick={() => onLoadPreset('heavyLight')}
            className="px-2 py-1 bg-bg-dark hover:bg-white/5 text-[10px] text-white/70 font-bold uppercase tracking-wider rounded border border-white/10 flex items-center gap-1 transition-all cursor-pointer"
            id="preset-heavylight-load"
          >
            <RefreshCw size={10} className="text-amber-500" /> Heavy Bottom Balance
          </button>
        </div>
      </div>

      {/* Box Form Mode (Add or Edit) */}
      {(isAdding || editingId) ? (
        <div className="bg-bg-dark border border-accent-green/30 p-4 rounded-xl space-y-3 mb-4 animate-slide-in">
          <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-1">
            <span className="text-xs font-bold text-accent-green uppercase tracking-wider">
              {editingId ? 'Edit Cargo Properties' : 'New Cargo Type Specification'}
            </span>
            <button
              onClick={() => { setIsAdding(false); setEditingId(null); }}
              className="text-white/40 hover:text-white/80 text-xs font-bold uppercase tracking-wider cursor-pointer"
              id="btn-cancel-form"
            >
              Cancel
            </button>
          </div>

          <div className="space-y-2.5">
            {/* Box Name */}
            <div>
              <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest block mb-1">Cargo Name / Label</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-bg-panel border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-accent-green font-medium"
                placeholder="e.g. Medical Cartons"
                id="form-cargo-name"
              />
            </div>

            {/* Dimensions (LxWxH) */}
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1">Length (cm)</label>
                <input
                  type="number"
                  value={length}
                  onChange={(e) => setLength(Math.max(1, Number(e.target.value)))}
                  className="w-full bg-bg-panel border border-white/10 rounded px-2 py-1 font-mono text-xs text-white focus:outline-none focus:border-accent-green"
                  id="form-cargo-len"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1">Width (cm)</label>
                <input
                  type="number"
                  value={width}
                  onChange={(e) => setWidth(Math.max(1, Number(e.target.value)))}
                  className="w-full bg-bg-panel border border-white/10 rounded px-2 py-1 font-mono text-xs text-white focus:outline-none focus:border-accent-green"
                  id="form-cargo-wid"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1">Height (cm)</label>
                <input
                  type="number"
                  value={height}
                  onChange={(e) => setHeight(Math.max(1, Number(e.target.value)))}
                  className="w-full bg-bg-panel border border-white/10 rounded px-2 py-1 font-mono text-xs text-white focus:outline-none focus:border-accent-green"
                  id="form-cargo-hgt"
                />
              </div>
            </div>

            {/* Weight, Qty, Max Stack */}
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1">Weight (kg)</label>
                <input
                  type="number"
                  value={weight}
                  onChange={(e) => setWeight(Math.max(0.1, Number(e.target.value)))}
                  className="w-full bg-bg-panel border border-white/10 rounded px-2 py-1 font-mono text-xs text-white focus:outline-none focus:border-accent-green"
                  id="form-cargo-wgt"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1">Quantity (pcs)</label>
                <input
                  type="number"
                  value={quantity === 0 ? '' : quantity}
                  onChange={(e) => {
                    const val = e.target.value;
                    setQuantity(val === '' ? 0 : Math.max(0, parseInt(val, 10)));
                  }}
                  placeholder="Auto (Optimal)"
                  className="w-full bg-bg-panel border border-white/10 rounded px-2 py-1 font-mono text-xs text-white focus:outline-none focus:border-accent-green placeholder-white/20"
                  id="form-cargo-qty"
                  title="Leave empty or enter 0 to auto-calculate the optimal maximum count that fits"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-white/40 uppercase tracking-wider block mb-1">Max Stack</label>
                <input
                  type="number"
                  value={maxStack || ''}
                  onChange={(e) => setMaxStack(e.target.value ? Math.max(1, Number(e.target.value)) : undefined)}
                  className="w-full bg-bg-panel border border-white/10 rounded px-2 py-1 font-mono text-xs text-white placeholder-white/20 focus:outline-none focus:border-accent-green"
                  placeholder="Unlimited"
                  id="form-cargo-stack"
                />
              </div>
            </div>

            {/* Color Palette */}
            <div>
              <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest block mb-1">Visual Highlight Color</label>
              <div className="flex items-center gap-2">
                <div className="flex gap-1.5">
                  {PRESET_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`w-5 h-5 rounded-full border transition-all cursor-pointer ${
                        color === c ? 'border-white scale-110 ring-2 ring-accent-green' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: c }}
                      id={`preset-color-${c}`}
                    />
                  ))}
                </div>
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-6 h-6 rounded border border-white/10 bg-transparent cursor-pointer ml-auto"
                  id="form-cargo-color-picker"
                />
              </div>
            </div>

            {/* Allowed Orientations */}
            <div>
              <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest block mb-1">Rotation Permitted</label>
              <div className="grid grid-cols-3 gap-1 text-[9px] font-mono text-white/75">
                {['XYZ', 'XZY', 'YXZ', 'YZX', 'ZXY', 'ZYX'].map((orientation) => {
                  const allowed = allowedOrientations.includes(orientation);
                  return (
                    <button
                      key={orientation}
                      type="button"
                      onClick={() => toggleOrientation(orientation)}
                      className={`py-1 rounded border text-center font-bold tracking-wider transition-all cursor-pointer ${
                        allowed
                          ? 'border-accent-green/40 bg-accent-green/10 text-accent-green'
                          : 'border-white/10 bg-bg-panel text-white/40'
                      }`}
                      id={`orient-${orientation}`}
                    >
                      {orientation}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              onClick={handleSave}
              className="w-full py-2 bg-accent-green hover:bg-accent-green-hover text-white rounded-lg text-xs font-bold uppercase tracking-wider shadow-lg flex items-center justify-center gap-1 transition-all mt-2 cursor-pointer"
              id="btn-save-cargo"
            >
              <Check size={14} /> Save Cargo Specification
            </button>
          </div>
        </div>
      ) : null}

      {/* Cargo List Inventory */}
      <div className="flex-1 overflow-y-auto space-y-2 pr-1 max-h-[360px] md:max-h-none">
        {boxes.length === 0 ? (
          <div className="text-center py-8 text-white/30 text-xs italic flex flex-col items-center justify-center gap-2">
            <Box size={24} className="stroke-1 text-white/20" />
            No cargo items declared yet. Click 'Add Cargo' or select a preset scenario.
          </div>
        ) : (
          boxes.map((b) => (
            <div
              key={b.id}
              className="p-3 bg-bg-dark border border-white/5 rounded-lg hover:border-white/20 transition-all flex items-center justify-between group"
              id={`cargo-item-${b.id}`}
            >
              <div className="flex items-center gap-2.5">
                {/* Colored visual indicator */}
                <div className="w-3.5 h-3.5 rounded" style={{ backgroundColor: b.color }} />
                
                <div>
                  <h4 className="text-xs font-bold text-white mb-0.5">{b.name}</h4>
                  <div className="font-mono text-[10px] text-white/50 space-y-0.5 leading-none">
                    <div>
                      Dim: <span className="text-white/80 font-semibold">{b.length}×{b.width}×{b.height} cm</span> | Qty: <span className="text-accent-green font-bold">{b.quantity > 0 ? `${b.quantity} pcs` : 'Auto (Optimal)'}</span>
                    </div>
                    <div className="opacity-75">
                      Wt: {b.weight} kg | Vol: {((b.length * b.width * b.height) / 1000).toFixed(1)} L
                      {b.maxStack && ` | Max stack: ${b.maxStack} layers`}
                    </div>
                  </div>
                </div>
              </div>

              {/* Edit / Delete Buttons */}
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => handleOpenEditForm(b)}
                  className="p-1 bg-bg-panel hover:bg-white/10 text-white/50 hover:text-accent-green rounded transition-all cursor-pointer"
                  title="Edit"
                  id={`btn-edit-cargo-${b.id}`}
                >
                  <Edit2 size={12} />
                </button>
                <button
                  onClick={() => onDeleteBox(b.id)}
                  className="p-1 bg-bg-panel hover:bg-white/10 text-white/50 hover:text-red-400 rounded transition-all cursor-pointer"
                  title="Delete"
                  id={`btn-delete-cargo-${b.id}`}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
