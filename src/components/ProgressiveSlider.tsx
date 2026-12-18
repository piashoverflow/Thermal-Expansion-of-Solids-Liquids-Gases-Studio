import React from 'react';

interface ProgressiveSliderProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  displayValue?: string;
  onChange: (value: number) => void;
  minLabel?: string;
  maxLabel?: string;
  sublabel?: string;
}

export const ProgressiveSlider: React.FC<ProgressiveSliderProps> = ({
  id,
  label,
  value,
  min,
  max,
  step,
  unit,
  displayValue,
  onChange,
  minLabel,
  maxLabel,
  sublabel,
}) => {
  const clamped = Math.min(max, Math.max(min, value));
  const pct = max === min ? 0 : ((clamped - min) / (max - min)) * 100;

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={id}
          className="text-sm font-semibold text-slate-900 leading-snug"
        >
          {label}
          {sublabel && (
            <span className="ml-1.5 text-xs font-normal text-slate-500">
              {sublabel}
            </span>
          )}
        </label>
        <span className="font-mono text-sm font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md tabular-nums whitespace-nowrap shrink-0">
          {displayValue ?? value.toFixed(step < 1 ? 1 : 0)} {unit}
        </span>
      </div>

      <div className="relative flex items-center py-1">
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={clamped}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="emerald-slider"
          style={{
            background: `linear-gradient(to right, #059669 0%, #059669 ${pct}%, #d1fae5 ${pct}%, #d1fae5 100%)`,
          }}
        />
      </div>

      <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 tabular-nums">
        <span>{minLabel ?? `${min} ${unit}`}</span>
        <span>{maxLabel ?? `${max} ${unit}`}</span>
      </div>
    </div>
  );
};
