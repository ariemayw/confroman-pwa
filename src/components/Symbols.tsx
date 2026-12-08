import React from 'react';
import { CellValue } from '../types/confroman';

export const PositionSymbol: React.FC<{ val: CellValue; color: string }> = ({ val, color }) => {
  if (val === 'yes') {
    return <svg width="22" height="22" viewBox="0 0 22 22" className="mx-auto"><rect x="2" y="2" width="18" height="18" fill={color} /></svg>;
  }
  if (val === 'no') {
    return <svg width="22" height="22" viewBox="0 0 22 22" className="mx-auto"><rect x="2.5" y="2.5" width="17" height="17" fill="none" stroke={color} strokeWidth="2" /></svg>;
  }
  return <svg width="22" height="22" viewBox="0 0 22 22" className="mx-auto"><rect x="3" y="9" width="16" height="4" fill="#64748b" stroke="#0f172a" strokeWidth="0.8" /></svg>;
};

export const IntentionSymbol: React.FC<{ val: CellValue; color: string }> = ({ val, color }) => {
  if (val === 'yes') {
    return <svg width="22" height="22" viewBox="0 0 22 22" className="mx-auto"><polygon points="11,1 21,11 11,21 1,11" fill={color} /></svg>;
  }
  if (val === 'no') {
    return <svg width="22" height="22" viewBox="0 0 22 22" className="mx-auto"><polygon points="11,2 20,11 11,20 2,11" fill="none" stroke={color} strokeWidth="2" /></svg>;
  }
  return <svg width="22" height="22" viewBox="0 0 22 22" className="mx-auto"><rect x="3" y="9" width="16" height="4" fill={color} /></svg>;
};

export const DoubleArrow: React.FC<{ direction: 'left' | 'right'; color: string }> = ({ direction, color }) => {
  if (direction === 'right') {
    return (
      <svg width="28" height="18" viewBox="0 0 28 18" className="mx-auto">
        <line x1="2" y1="6.5" x2="18" y2="6.5" stroke={color} strokeWidth="2.2" />
        <line x1="2" y1="11.5" x2="18" y2="11.5" stroke={color} strokeWidth="2.2" />
        <polygon points="16,2 26,9 16,16" fill={color} />
      </svg>
    );
  }
  return (
    <svg width="28" height="18" viewBox="0 0 28 18" className="mx-auto">
      <line x1="10" y1="6.5" x2="26" y2="6.5" stroke={color} strokeWidth="2.2" />
      <line x1="10" y1="11.5" x2="26" y2="11.5" stroke={color} strokeWidth="2.2" />
      <polygon points="12,2 2,9 12,16" fill={color} />
    </svg>
  );
};
