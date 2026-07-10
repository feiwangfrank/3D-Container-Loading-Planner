import React from 'react';
import { Container, BoxType, PackingResult } from '../types';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, Cell } from 'recharts';
import { BarChart3, Weight, HelpCircle, AlertCircle, Sparkles, Compass } from 'lucide-react';

interface AnalyticsPanelProps {
  container: Container;
  boxTypes: BoxType[];
  result: PackingResult;
}

export default function AnalyticsPanel({
  container,
  boxTypes,
  result,
}: AnalyticsPanelProps) {
  const containerVol = (container.length * container.width * container.height) / 1000000; // in m³
  const volUsed = result.totalVolumeUsed / 1000000; // in m³
  const emptyVol = Math.max(0, containerVol - volUsed);

  // Prepare chart data: Volume and Weight contributions per Box Type
  const chartData = boxTypes.map((bt) => {
    const placedList = result.placedBoxes.filter((b) => b.boxTypeId === bt.id);
    const count = placedList.length;
    const volContribution = (count * bt.length * bt.width * bt.height) / 1000000; // in m³
    const wtContribution = count * bt.weight; // in kg

    return {
      name: bt.name,
      volume: parseFloat(volContribution.toFixed(2)),
      weight: wtContribution,
      color: bt.color,
    };
  }).filter(d => d.volume > 0 || d.weight > 0);

  // Center of Gravity warnings
  const cg = result.centerOfGravity;
  const isCgBalancedX = Math.abs(cg.x - 0.5) < 0.1;
  const isCgBalancedY = Math.abs(cg.y - 0.5) < 0.1;
  const isCgBalancedZ = cg.z < 0.45; // Low center of gravity is safer for shipping

  // Circular gauge generator
  const renderGauge = (percentage: number, label: string, subtitle: string, strokeColor: string) => {
    const pct = Math.min(100, Math.max(0, percentage));
    const radius = 35;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (pct / 100) * circumference;

    return (
      <div className="flex flex-col items-center p-4 bg-bg-dark rounded-xl border border-white/10 flex-1">
        <div className="relative w-20 h-20">
          {/* Background circle */}
          <svg className="w-full h-full transform -rotate-90">
            <circle
              cx="40"
              cy="40"
              r={radius}
              className="stroke-white/5"
              strokeWidth="6"
              fill="transparent"
            />
            {/* Value circle */}
            <circle
              cx="40"
              cy="40"
              r={radius}
              stroke={strokeColor}
              strokeWidth="6"
              fill="transparent"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
            />
          </svg>
          {/* Central text */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-sm font-bold text-white font-mono">{pct.toFixed(1)}%</span>
          </div>
        </div>
        <span className="text-[10px] font-bold text-white/70 uppercase tracking-wider mt-2.5">{label}</span>
        <span className="text-[10px] text-white/30 font-bold uppercase tracking-wider text-center mt-0.5">{subtitle}</span>
      </div>
    );
  };

  return (
    <div className="bg-bg-panel border border-white/10 rounded-xl p-5 shadow-lg space-y-5" id="analytics-panel-card">
      <div className="flex items-center gap-2 border-b border-white/10 pb-3">
        <BarChart3 className="text-accent-green" size={20} />
        <h3 className="text-sm font-bold text-white uppercase tracking-wider">Load Analytics & Diagnostics</h3>
      </div>

      {/* Utilization Gauges */}
      <div className="flex flex-col sm:flex-row gap-3">
        {renderGauge(
          result.volumeUtilization,
          'Volumetric Utilization',
          `${volUsed.toFixed(2)} m³ of ${containerVol.toFixed(2)} m³`,
          '#1f77b4' // accent-blue
        )}
        {renderGauge(
          result.weightUtilization,
          'Weight Load Capacity',
          `${result.totalWeight.toLocaleString()} kg of ${container.maxWeight.toLocaleString()} kg`,
          result.weightUtilization > 95 ? '#ef4444' : '#2ca02c' // red or accent-green
        )}
      </div>

      {/* Quick Summary Numbers */}
      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="p-3 bg-bg-dark rounded-lg border border-white/10">
          <div className="text-[9px] font-bold text-white/40 uppercase tracking-widest mb-1">Loaded Cartons</div>
          <div className="text-sm font-bold text-white font-mono">
            {result.placedBoxes.length} {boxTypes.some(b => b.quantity === 0) ? (
              <span className="text-[11px] font-semibold text-white/40">loaded (Auto-Optimal)</span>
            ) : (
              <span className="text-xs font-semibold text-white/40">/ {boxTypes.reduce((a, b) => a + b.quantity, 0)}</span>
            )}
          </div>
          <div className="text-[10px] text-accent-green font-bold uppercase tracking-wider mt-1">
            {result.unplacedBoxes.length === 0 ? '✓ 100% Load factor' : `⚠ ${result.unplacedBoxes.reduce((a, b) => a + b.count, 0)} unplaced`}
          </div>
        </div>

        <div className="p-3 bg-bg-dark rounded-lg border border-white/10">
          <div className="text-[9px] font-bold text-white/40 uppercase tracking-widest mb-1">Remaining Space</div>
          <div className="text-sm font-bold text-white font-mono">{emptyVol.toFixed(2)} m³</div>
          <div className="text-[10px] text-white/30 font-bold uppercase tracking-wider mt-1">
            ~{((emptyVol / containerVol) * 100).toFixed(0)}% available
          </div>
        </div>
      </div>

      {/* Center of Gravity (CG) Analytics */}
      <div className="p-4 bg-bg-dark border border-white/10 rounded-xl space-y-3">
        <div className="flex items-center gap-1.5 text-xs font-bold text-white uppercase tracking-wider">
          <Compass size={14} className="text-accent-green" />
          <span>Center of Gravity (CoG) Balance</span>
        </div>

        {/* CG Crosshair schematic */}
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col items-center">
            <span className="text-[9px] text-white/40 font-bold uppercase tracking-widest mb-1.5">Top-down (X / Y)</span>
            {/* Visual Grid target */}
            <div className="w-24 h-24 bg-bg-panel border border-white/5 relative rounded">
              {/* Center crosshair */}
              <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-white/10" />
              <div className="absolute inset-y-0 left-1/2 border-l border-dashed border-white/10" />
              {/* CoG dot */}
              <div
                className={`absolute w-3.5 h-3.5 rounded-full border-2 border-bg-dark flex items-center justify-center transform -translate-x-1/2 -translate-y-1/2 shadow-lg transition-all duration-300 ${
                  isCgBalancedX && isCgBalancedY ? 'bg-accent-green' : 'bg-red-500'
                }`}
                style={{
                  left: `${cg.x * 100}%`,
                  top: `${cg.y * 100}%`,
                }}
              >
                <div className="w-1.5 h-1.5 bg-white rounded-full" />
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center">
            <span className="text-[9px] text-white/40 font-bold uppercase tracking-widest mb-1.5">Front-face (X / Z)</span>
            <div className="w-24 h-24 bg-bg-panel border border-white/5 relative rounded">
              {/* Center crosshair */}
              <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-white/10" />
              <div className="absolute inset-y-0 left-1/2 border-l border-dashed border-white/10" />
              {/* CoG dot (Z represents height) */}
              <div
                className={`absolute w-3.5 h-3.5 rounded-full border-2 border-bg-dark flex items-center justify-center transform -translate-x-1/2 -translate-y-1/2 shadow-lg transition-all duration-300 ${
                  isCgBalancedZ ? 'bg-accent-green' : 'bg-amber-500'
                }`}
                style={{
                  left: `${cg.x * 100}%`,
                  bottom: `${cg.z * 100}%`, // height from bottom
                }}
              >
                <div className="w-1.5 h-1.5 bg-white rounded-full" />
              </div>
            </div>
          </div>
        </div>

        <div className="text-[10px] space-y-1 text-white/60 font-bold uppercase tracking-wider leading-normal bg-bg-panel/50 p-2.5 rounded border border-white/5">
          <div className="flex justify-between">
            <span>Lateral Balance (L/R):</span>
            <span className={isCgBalancedX ? 'text-accent-green font-bold' : 'text-red-400 font-bold'}>
              {isCgBalancedX ? '✓ Optimized Center' : '⚠ Off-center weight shifts'}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Longitudinal Balance (F/B):</span>
            <span className={isCgBalancedY ? 'text-accent-green font-bold' : 'text-red-400 font-bold'}>
              {isCgBalancedY ? '✓ Safe Distribution' : '⚠ Rear/Front heavy load'}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Vertical Center (High/Low):</span>
            <span className={isCgBalancedZ ? 'text-accent-green font-bold' : 'text-amber-400 font-bold'}>
              {isCgBalancedZ ? '✓ Stable low CoG' : '⚠ High tipover risk'}
            </span>
          </div>
        </div>
      </div>

      {/* Cargo Contribution Recharts Chart */}
      {chartData.length > 0 && (
        <div className="space-y-2">
          <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest block">Volume Breakdown by Cargo Type (m³)</label>
          <div className="h-44 w-full bg-bg-dark p-2 rounded-xl border border-white/10" id="utilization-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                <XAxis dataKey="name" tick={{ fill: 'rgba(255, 255, 255, 0.4)', fontSize: 9, fontWeight: 'bold' }} axisLine={{ stroke: 'rgba(255, 255, 255, 0.1)' }} tickLine={{ stroke: 'rgba(255, 255, 255, 0.1)' }} />
                <YAxis tick={{ fill: 'rgba(255, 255, 255, 0.4)', fontSize: 9, fontWeight: 'bold' }} axisLine={{ stroke: 'rgba(255, 255, 255, 0.1)' }} tickLine={{ stroke: 'rgba(255, 255, 255, 0.1)' }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f1115', borderColor: 'rgba(255, 255, 255, 0.1)', borderRadius: '6px' }}
                  labelStyle={{ color: '#ffffff', fontWeight: 'bold', fontSize: '10px', textTransform: 'uppercase', tracking: 'wider' }}
                  itemStyle={{ color: '#2ca02c', fontSize: '10px', fontWeight: 'bold' }}
                />
                <Bar dataKey="volume" name="Volume (m³)">
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
