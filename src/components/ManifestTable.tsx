import React, { useState } from 'react';
import { PlacedBox, BoxType } from '../types';
import { Search, Download, FileSpreadsheet, Eye, ChevronRight } from 'lucide-react';

interface ManifestTableProps {
  placedBoxes: PlacedBox[];
  boxTypes: BoxType[];
  selectedBoxId: string | null;
  onSelectBox: (boxId: string | null) => void;
  onSetStep: (step: number) => void;
}

export default function ManifestTable({
  placedBoxes,
  boxTypes,
  selectedBoxId,
  onSelectBox,
  onSetStep,
}: ManifestTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('ALL');

  // Filter list of boxes based on search and selected box type
  const filteredBoxes = placedBoxes.filter((box) => {
    const matchesSearch = box.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      box.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'ALL' || box.boxTypeId === filterType;
    return matchesSearch && matchesType;
  });

  // Export Manifest to CSV
  const handleExportCSV = () => {
    if (placedBoxes.length === 0) return;

    const headers = ['Loading Step', 'Box ID', 'Cargo Type', 'Weight (kg)', 'Pos X (cm)', 'Pos Y (cm)', 'Pos Z (cm)', 'Dim L (cm)', 'Dim W (cm)', 'Dim H (cm)'];
    const rows = placedBoxes.map((b) => [
      b.step,
      b.id,
      b.name,
      b.weight,
      Math.round(b.x),
      Math.round(b.y),
      Math.round(b.z),
      b.w,
      b.h,
      b.d,
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.map((val) => `"${val}"`).join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `container_packing_manifest_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-bg-panel border border-white/10 rounded-xl p-5 shadow-lg space-y-4" id="manifest-table-card">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
            <FileSpreadsheet className="text-accent-green" size={18} />
            Loading Manifest & Packing Instructions
          </h3>
          <p className="text-[10px] text-white/40 font-bold uppercase tracking-wider">Sequential coordinates step-by-step for packing crews</p>
        </div>

        {placedBoxes.length > 0 && (
          <button
            onClick={handleExportCSV}
            className="px-2.5 py-1.5 bg-bg-dark hover:bg-white/5 text-white/70 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border border-white/10 shadow transition-all cursor-pointer"
            id="btn-export-manifest"
          >
            <Download size={13} className="text-accent-green" /> Export Manifest CSV
          </button>
        )}
      </div>

      {/* Filter Options */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {/* Search */}
        <div className="relative">
          <span className="absolute inset-y-0 left-0 flex items-center pl-2.5 text-white/30 pointer-events-none">
            <Search size={14} />
          </span>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search manifest by box ID..."
            className="w-full bg-bg-dark border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-white/20 focus:outline-none focus:border-accent-green"
            id="manifest-search"
          />
        </div>

        {/* Filter */}
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="bg-bg-dark border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white/70 focus:outline-none focus:border-accent-green cursor-pointer"
          id="manifest-filter-type"
        >
          <option value="ALL">All Cargo Types ({placedBoxes.length})</option>
          {boxTypes.map((bt) => (
            <option key={bt.id} value={bt.id}>
              {bt.name} ({placedBoxes.filter((b) => b.boxTypeId === bt.id).length})
            </option>
          ))}
        </select>
      </div>

      {/* Table List */}
      <div className="border border-white/10 rounded-lg overflow-hidden bg-bg-dark max-h-72 overflow-y-auto">
        {filteredBoxes.length === 0 ? (
          <div className="text-center py-10 text-white/30 text-xs italic">
            No loading records match the filter criteria.
          </div>
        ) : (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-bg-panel border-b border-white/10 text-white/40 font-bold text-[10px] uppercase tracking-widest">
                <th className="py-2.5 px-3">Step</th>
                <th className="py-2.5 px-3">Cargo Type</th>
                <th className="py-2.5 px-3">Coords (X, Y, Z) cm</th>
                <th className="py-2.5 px-3">Orientation (L×W×H)</th>
                <th className="py-2.5 px-3 text-right">Weight</th>
                <th className="py-2.5 px-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredBoxes.map((box) => {
                const isSelected = selectedBoxId === box.id;
                return (
                  <tr
                    key={box.id}
                    onClick={() => {
                      onSelectBox(isSelected ? null : box.id);
                      onSetStep(box.step); // jump player timeline to this step to highlight it!
                    }}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-accent-green/10 text-accent-green border-accent-green/20'
                        : 'hover:bg-white/5 text-white/70'
                    }`}
                    id={`manifest-row-${box.id}`}
                  >
                    <td className="py-2 px-3 font-mono font-bold text-[10px] text-white/30">
                      #{box.step}
                    </td>
                    <td className="py-2 px-3">
                      <div className="flex items-center gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: box.color }} />
                        <span className="font-bold">{box.name}</span>
                      </div>
                    </td>
                    <td className="py-2 px-3 font-mono text-white/50">
                      ({Math.round(box.x)}, {Math.round(box.y)}, {Math.round(box.z)})
                    </td>
                    <td className="py-2 px-3 font-mono text-white/50">
                      {box.w} × {box.h} × {box.d}
                    </td>
                    <td className="py-2 px-3 font-mono text-right text-white/50">
                      {box.weight} kg
                    </td>
                    <td className="py-2 px-3 text-center">
                      <button
                        className="p-1 bg-bg-panel hover:bg-white/10 text-white/40 hover:text-accent-green rounded transition-all cursor-pointer"
                        title="Locate in 3D view"
                        id={`btn-locate-${box.id}`}
                      >
                        <ChevronRight size={12} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Sequential Operator Guide Card */}
      {selectedBoxId && (
        <div className="p-3.5 bg-accent-green/5 border border-accent-green/20 rounded-xl space-y-1.5 animate-slide-in">
          <h4 className="text-[10px] font-bold uppercase tracking-widest text-accent-green">Step-by-Step Operator Instruction</h4>
          {(() => {
            const currentBox = placedBoxes.find((b) => b.id === selectedBoxId);
            if (!currentBox) return null;
            return (
              <div className="text-xs text-white/80 leading-relaxed">
                Retrieve a <strong className="text-white">{currentBox.name}</strong> ({currentBox.weight} kg). 
                Position it at coordinates <strong className="text-accent-green">X = {Math.round(currentBox.x)} cm, Y = {Math.round(currentBox.y)} cm, Z = {Math.round(currentBox.z)} cm</strong>. 
                Keep it oriented with length parallel to container wall <span className="font-mono text-accent-blue">({currentBox.w} × {currentBox.h} × {currentBox.d} cm)</span>. 
                Ensure flat contact with adjacent structural box guides.
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}
