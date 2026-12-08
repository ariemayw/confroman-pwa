import React from 'react';
import { AnalysisResult, Interaction } from '../types/confroman';
import { getPref } from '../engine/dramaTheory';
import { isLightColor } from '../data/defaultMission';

export const TugOfWar: React.FC<{ inter: Interaction; analysis: AnalysisResult }> = ({ inter, analysis }) => {
  const parties = inter.parties;
  if (!parties.length) {
    return <div className="text-xs text-slate-400 italic py-4 text-center">Add parties to view Tug of War diagram.</div>;
  }

  const cx = 360;
  const boxW = 148, boxH = 68;
  const n = parties.length;
  const svgH = n <= 2 ? 180 : n === 3 ? 235 : 280;
  const tY = n <= 2 ? 90 : n === 3 ? 80 : 140;

  const coords: { x: number; y: number }[] = [];
  if (n === 1) coords.push({ x: 130, y: 90 });
  else if (n === 2) coords.push({ x: 115, y: 90 }, { x: 605, y: 90 });
  else if (n === 3) coords.push({ x: 115, y: 80 }, { x: 605, y: 80 }, { x: 360, y: 195 });
  else {
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n - Math.PI;
      coords.push({ x: cx + Math.cos(a) * 245, y: 140 + Math.sin(a) * 100 });
    }
  }

  return (
    <svg viewBox={`0 0 720 ${svgH}`} className="w-full max-w-3xl h-auto mx-auto block">
      {parties.map((target, idx) => {
        const pullers = parties.filter((p) => p.id !== target.id && getPref(inter, p.id, target.id) === 'prefer_pos');
        const pos = coords[idx];
        const rx = 74, ry = 32;
        const dx = pos.x - cx, dy = pos.y - tY;
        const dist = Math.hypot(dx, dy) || 1;
        const ux = dx / dist, uy = dy / dist;
        const startX = cx + ux * (Math.abs(ux) > Math.abs(uy) ? boxW / 2 + 4 : boxH / 2 + 4);
        const startY = tY + uy * (Math.abs(ux) > Math.abs(uy) ? (boxW / 2) * Math.abs(uy / ux) : boxH / 2 + 4);
        const endX = pos.x - ux * (rx + 6);
        const endY = pos.y - uy * (ry + 6);
        const midX = (startX + endX) / 2;
        const midY = (startY + endY) / 2;
        const markerId = `tow_arrow_${idx}`;
        const arrowColor = pullers[0]?.color || '#cbd5e1';

        return (
          <g key={target.id}>
            {pullers.length > 0 ? (
              <>
                <defs>
                  <marker id={markerId} markerWidth="10" markerHeight="10" refX="7" refY="3.5" orient="auto">
                    <polygon points="0 0, 9 3.5, 0 7" fill={arrowColor} />
                  </marker>
                </defs>
                <line x1={startX} y1={startY} x2={endX} y2={endY} stroke={arrowColor} strokeWidth="4" markerEnd={`url(#${markerId})`} />
                <rect x={midX - 24} y={midY + 6} width="48" height="16" rx="3" fill="#ffffff" fillOpacity="0.92" />
                <text x={midX} y={midY + 18} textAnchor="middle" fontSize="11" fontWeight="600" fill="#1e293b">
                  {pullers.map((p) => p.code).join('; ')}
                </text>
              </>
            ) : (
              <line x1={startX} y1={startY} x2={endX} y2={endY} stroke="#cbd5e1" strokeWidth="2" strokeDasharray="4 3" />
            )}
          </g>
        );
      })}

      <rect x={cx - boxW / 2} y={tY - boxH / 2} width={boxW} height={boxH} rx="6" fill="#fffbeb" stroke="#f6b137" strokeWidth="1.8" />
      <text x={cx} y={tY + 4} textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#0d1427">
        {analysis.threatenedFuture ? '[t]: Threatened future' : '[t]: Stated intentions'}
      </text>

      {parties.map((target, idx) => {
        const pos = coords[idx];
        const tc = isLightColor(target.color) ? '#0f172a' : '#ffffff';
        return (
          <g key={target.id}>
            <ellipse cx={pos.x} cy={pos.y} rx="74" ry="32" fill={target.color} stroke="#0f172a" strokeWidth="1.2" />
            <text x={pos.x} y={pos.y + 4} textAnchor="middle" fontSize="11" fontWeight="600" fill={tc}>
              [{target.code}]: {target.name}'s pos.
            </text>
          </g>
        );
      })}
    </svg>
  );
};
