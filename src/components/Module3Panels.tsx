import React from 'react';
import { CheckCircle2, Play, Pause } from 'lucide-react';
import {
  GAMMA_P_UNIVERSAL,
  GAS_SUBSTANCES,
  Lang,
} from '../data/physics';
import { ProgressiveSlider } from './ProgressiveSlider';

export interface Module3State {
  gasId: string;
  v0: number;
  thetaC: number;
  showExtrapolation: boolean;
  isSweeping: boolean;
}

interface Module3ControlsProps {
  lang: Lang;
  state: Module3State;
  onChange: (patch: Partial<Module3State>) => void;
}

export const Module3Controls: React.FC<Module3ControlsProps> = ({
  lang,
  state,
  onChange,
}) => {
  const presets = [-100, 0, 100, 200];

  return (
    <div className="space-y-5">
      {/* Gas Type Selector */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-sky-900">
            {lang === 'bn' ? 'গ্যাসের ধরন নির্বাচন' : 'Ideal Gas Specimen'}
          </p>
          <span className="text-[11px] font-mono text-emerald-700 font-semibold">
            P = 1 atm
          </span>
        </div>
        <div className="space-y-1.5">
          {GAS_SUBSTANCES.map((gas) => {
            const active = state.gasId === gas.id;
            return (
              <button
                key={gas.id}
                type="button"
                onClick={() => onChange({ gasId: gas.id })}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  active
                    ? 'bg-emerald-50 border-emerald-500 text-slate-950 ring-1 ring-emerald-500/40'
                    : 'bg-white border-sky-200 text-slate-800 hover:bg-sky-50'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: gas.particleColor }}
                  />
                  <span>{gas.name[lang]}</span>
                </span>
                <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                  γₚ = 3.66×10⁻³
                </span>
              </button>
            );
          })}
        </div>
        <p className="text-[11.5px] text-slate-600 leading-snug">
          {lang === 'bn'
            ? 'লক্ষ্য করুন: যেকোনো আদর্শ গ্যাস বেছে নিলেও স্থির চাপে γₚ সর্বদা অভিন্ন থাকে!'
            : 'Notice: Switching gases proves γₚ stays strictly identical at constant pressure!'}
        </p>
      </div>

      {/* Sliders */}
      <div className="space-y-4 pt-3 border-t border-sky-100">
        <ProgressiveSlider
          id="gas-v0"
          label={lang === 'bn' ? '০°C-এ আদি আয়তন (V₀)' : 'Initial Volume at 0°C (V₀)'}
          value={state.v0}
          min={100}
          max={500}
          step={10}
          unit="cm³"
          onChange={(v0) => onChange({ v0 })}
        />

        <ProgressiveSlider
          id="gas-theta"
          label={lang === 'bn' ? 'গ্যাসের তাপমাত্রা (θ)' : 'Gas Temperature (θ)'}
          value={state.thetaC}
          min={-100}
          max={250}
          step={1}
          unit="°C"
          displayValue={`${state.thetaC > 0 ? '+' : ''}${state.thetaC.toFixed(0)}`}
          onChange={(thetaC) => onChange({ thetaC, isSweeping: false })}
        />
      </div>

      {/* Quick Temperature Presets & Thermal Sweep */}
      <div className="space-y-2.5 pt-3 border-t border-sky-100">
        <p className="text-xs font-bold text-sky-900">
          {lang === 'bn' ? 'দ্রুত তাপমাত্রা নির্বাচন' : 'Quick Temperature Presets'}
        </p>
        <div className="grid grid-cols-4 gap-1.5">
          {presets.map((tVal) => {
            const active = Math.round(state.thetaC) === tVal;
            return (
              <button
                key={tVal}
                type="button"
                onClick={() => onChange({ thetaC: tVal, isSweeping: false })}
                className={`py-1.5 rounded-lg font-mono text-xs font-semibold border transition-colors cursor-pointer tabular-nums ${
                  active
                    ? 'bg-sky-700 text-white border-sky-700'
                    : 'bg-sky-50/70 text-slate-800 border-sky-200 hover:bg-sky-100'
                }`}
              >
                {tVal > 0 ? `+${tVal}°` : `${tVal}°`}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => onChange({ isSweeping: !state.isSweeping })}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            {state.isSweeping ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>{lang === 'bn' ? 'থামান' : 'Pause Sweep'}</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{lang === 'bn' ? 'স্বয়ংক্রিয় তাপ বৃদ্ধি' : 'Auto Thermal Sweep'}</span>
              </>
            )}
          </button>
        </div>

        <label className="flex items-center gap-2 pt-1 text-xs font-semibold text-slate-800 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={state.showExtrapolation}
            onChange={(e) => onChange({ showExtrapolation: e.target.checked })}
            className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
          />
          <span>
            {lang === 'bn'
              ? 'পরম শূন্য (-273.15°C) বর্ধিত রেখা দেখান'
              : 'Show Absolute Zero (-273.15°C) Extrapolation'}
          </span>
        </label>
      </div>
    </div>
  );
};

interface Module3TelemetryProps {
  lang: Lang;
  state: Module3State;
}

export const Module3Telemetry: React.FC<Module3TelemetryProps> = ({
  lang,
  state,
}) => {
  const tempK = state.thetaC + 273.15;
  const vTheta = state.v0 * (1 + state.thetaC / 273.15);
  const deltaV = vTheta - state.v0;
  const ratioVT = vTheta / tempK;
  const ratioV0T0 = state.v0 / 273.15;

  return (
    <div className="space-y-4">
      {/* Dual Temperature & Volume Readout Card */}
      <div className="rounded-xl bg-sky-50/80 border border-sky-200 p-3.5 space-y-2.5">
        <h3 className="text-xs font-bold text-sky-950">
          {lang === 'bn' ? 'তাপমাত্রা ও আয়তন পরিমাপ' : 'Temperature & Volume State'}
        </h3>

        <div className="grid grid-cols-2 gap-2 font-mono tabular-nums">
          <div className="rounded-lg bg-white border border-sky-200 p-2">
            <div className="text-[11px] text-slate-500">
              {lang === 'bn' ? 'সেলসিয়াস (θ)' : 'Celsius (θ)'}
            </div>
            <div className="text-sm font-bold text-slate-950">
              {state.thetaC > 0 ? '+' : ''}
              {state.thetaC.toFixed(1)} °C
            </div>
          </div>
          <div className="rounded-lg bg-white border border-sky-200 p-2">
            <div className="text-[11px] text-slate-500">
              {lang === 'bn' ? 'কেলভিন (T)' : 'Kelvin (T)'}
            </div>
            <div className="text-sm font-bold text-sky-800">
              {tempK.toFixed(2)} K
            </div>
          </div>
          <div className="rounded-lg bg-white border border-sky-200 p-2">
            <div className="text-[11px] text-slate-500">
              {lang === 'bn' ? 'আয়তন পরিবর্তন (ΔV)' : 'Volume Change (ΔV)'}
            </div>
            <div
              className={`text-sm font-bold ${
                deltaV >= 0 ? 'text-emerald-700' : 'text-sky-700'
              }`}
            >
              {deltaV >= 0 ? '+' : ''}
              {deltaV.toFixed(2)} cm³
            </div>
          </div>
          <div className="rounded-lg bg-white border border-sky-200 p-2">
            <div className="text-[11px] text-slate-500">
              {lang === 'bn' ? 'চূড়ান্ত আয়তন (V_θ)' : 'Final Volume (V_θ)'}
            </div>
            <div className="text-sm font-bold text-emerald-700">
              {vTheta.toFixed(2)} cm³
            </div>
          </div>
        </div>
      </div>

      {/* Universal Coefficient & Charles's Law Constancy Verifier */}
      <div className="rounded-xl bg-white border border-sky-200 p-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-950">
            {lang === 'bn' ? 'চার্লসের সূত্র যাচাইকরণ' : "Charles's Law Constancy"}
          </h3>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {lang === 'bn' ? 'ধ্রুবক' : 'Constant'}
          </span>
        </div>

        <div className="space-y-1.5 font-mono text-xs tabular-nums">
          <div className="flex justify-between items-center py-1 border-b border-sky-100">
            <span className="text-slate-600">γₚ = 1 / 273.15</span>
            <span className="font-bold text-emerald-700">
              {(GAMMA_P_UNIVERSAL * 1e3).toFixed(3)}×10⁻³ K⁻¹
            </span>
          </div>
          <div className="flex justify-between items-center py-1 border-b border-sky-100">
            <span className="text-slate-600">V₀ / T₀ (0°C)</span>
            <span className="font-bold text-sky-800">{ratioV0T0.toFixed(4)} cm³/K</span>
          </div>
          <div className="flex justify-between items-center py-1">
            <span className="text-slate-900 font-bold">V_θ / T</span>
            <span className="font-bold text-emerald-700">{ratioVT.toFixed(4)} cm³/K</span>
          </div>
        </div>
      </div>

      {/* Live Equation Substitution Card */}
      <div className="rounded-xl bg-slate-950 text-slate-50 p-3.5 space-y-2">
        <div className="text-[11px] font-semibold text-sky-300">
          {lang === 'bn' ? 'ধাপে ধাপে সমীকরণ প্রতিস্থাপন' : 'Step-by-Step Substitution'}
        </div>
        <div className="font-mono text-xs leading-relaxed space-y-1.5 tabular-nums">
          <div className="text-emerald-300 font-semibold">
            V_θ = V₀ (1 + θ / 273.15)
          </div>
          <div className="text-slate-300">
            = {state.v0.toFixed(0)} × (1 + {state.thetaC.toFixed(0)} / 273.15)
          </div>
          <div className="text-white font-bold">
            = {vTheta.toFixed(2)} cm³
          </div>
          <div className="pt-1.5 border-t border-slate-800 text-sky-200">
            V₁/T₁ = V₂/T₂ ={' '}
            <span className="text-white font-bold">{ratioVT.toFixed(4)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
