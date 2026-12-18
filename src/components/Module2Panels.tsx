import React from 'react';
import { Play, Pause, CheckCircle2 } from 'lucide-react';
import {
  CONTAINER_MATERIALS,
  formatSci,
  Lang,
  LIQUID_SUBSTANCES,
  LiquidStage,
} from '../data/physics';
import { ProgressiveSlider } from './ProgressiveSlider';

export interface Module2State {
  liquidId: string;
  containerId: string;
  v0: number;
  deltaT: number;
  stage: LiquidStage;
  isPlayingSequence: boolean;
}

interface Module2ControlsProps {
  lang: Lang;
  state: Module2State;
  onChange: (patch: Partial<Module2State>) => void;
  onRunStagePlay: () => void;
}

export const Module2Controls: React.FC<Module2ControlsProps> = ({
  lang,
  state,
  onChange,
  onRunStagePlay,
}) => {
  const stages: { id: LiquidStage; label: Record<Lang, string> }[] = [
    { id: 0, label: { bn: '০. আদি স্তর (A)', en: '0. Initial (A)' } },
    { id: 1, label: { bn: '১. পতন (A → B)', en: '1. Dip (A → B)' } },
    { id: 2, label: { bn: '২. উত্থান (B → C)', en: '2. Rise (B → C)' } },
  ];

  return (
    <div className="space-y-5">
      {/* Step-by-Step Guided Stage Play */}
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={onRunStagePlay}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-xs transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
        >
          {state.isPlayingSequence ? (
            <>
              <Pause className="w-4 h-4" />
              <span>
                {lang === 'bn' ? 'পরীক্ষা চলছে...' : 'Playing Stages...'}
              </span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-current" />
              <span>
                {lang === 'bn'
                  ? 'ধাপে ধাপে পরীক্ষা চালান (A→B→C)'
                  : 'Step-by-Step Stage Play (A→B→C)'}
              </span>
            </>
          )}
        </button>

        <div className="grid grid-cols-3 gap-1.5">
          {stages.map((st) => {
            const active = state.stage === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() =>
                  onChange({ stage: st.id, isPlayingSequence: false })
                }
                className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-sky-700 text-white border-sky-700'
                    : 'bg-sky-50/70 text-slate-800 border-sky-200 hover:bg-sky-100'
                }`}
              >
                {st.label[lang]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Liquid Selector */}
      <div className="space-y-2 pt-3 border-t border-sky-100">
        <p className="text-xs font-bold text-sky-900">
          {lang === 'bn' ? 'তরল পদার্থ নির্বাচন (γᵣ)' : 'Select Liquid (γᵣ)'}
        </p>
        <div className="space-y-1.5">
          {LIQUID_SUBSTANCES.map((liq) => {
            const active = state.liquidId === liq.id;
            return (
              <button
                key={liq.id}
                type="button"
                onClick={() => onChange({ liquidId: liq.id })}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  active
                    ? 'bg-emerald-50 border-emerald-500 text-slate-950 ring-1 ring-emerald-500/40'
                    : 'bg-white border-sky-200 text-slate-800 hover:bg-sky-50'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                    style={{ backgroundColor: liq.colorMid }}
                  />
                  <span>{liq.name[lang]}</span>
                </span>
                <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                  {formatSci(liq.gammaR, 2)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Container Material Selector */}
      <div className="space-y-2 pt-3 border-t border-sky-100">
        <p className="text-xs font-bold text-sky-900">
          {lang === 'bn' ? 'ফ্লাস্ক / পাত্রের উপাদান (γ_g)' : 'Flask Container Material (γ_g)'}
        </p>
        <div className="space-y-1.5">
          {CONTAINER_MATERIALS.map((cont) => {
            const active = state.containerId === cont.id;
            return (
              <button
                key={cont.id}
                type="button"
                onClick={() => onChange({ containerId: cont.id })}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  active
                    ? 'bg-sky-100/90 border-sky-600 text-slate-950'
                    : 'bg-white border-sky-200 text-slate-800 hover:bg-sky-50'
                }`}
              >
                <span>{cont.name[lang]}</span>
                <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                  {formatSci(cont.gammaG, 2)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Initial Volume & Temp Sliders */}
      <div className="space-y-4 pt-3 border-t border-sky-100">
        <ProgressiveSlider
          id="liquid-v0"
          label={lang === 'bn' ? 'আদি আয়তন (V₀)' : 'Initial Volume (V₀)'}
          value={state.v0}
          min={100}
          max={1000}
          step={10}
          unit="cm³"
          onChange={(v0) => onChange({ v0 })}
        />
        <ProgressiveSlider
          id="liquid-dt"
          label={lang === 'bn' ? 'তাপমাত্রা বৃদ্ধি (ΔT)' : 'Temperature Rise (ΔT)'}
          value={state.deltaT}
          min={0}
          max={80}
          step={1}
          unit="°C"
          onChange={(deltaT) =>
            onChange({
              deltaT,
              stage: deltaT === 0 ? 0 : state.stage === 0 ? 2 : state.stage,
              isPlayingSequence: false,
            })
          }
        />
      </div>
    </div>
  );
};

interface Module2TelemetryProps {
  lang: Lang;
  state: Module2State;
}

export const Module2Telemetry: React.FC<Module2TelemetryProps> = ({
  lang,
  state,
}) => {
  const liquid =
    LIQUID_SUBSTANCES.find((l) => l.id === state.liquidId) ??
    LIQUID_SUBSTANCES[0];
  const container =
    CONTAINER_MATERIALS.find((c) => c.id === state.containerId) ??
    CONTAINER_MATERIALS[0];

  const gammaR = liquid.gammaR;
  const gammaG = container.gammaG;
  const gammaA = Math.max(0, gammaR - gammaG);

  const dVg = state.v0 * gammaG * state.deltaT;
  const dVa = state.v0 * gammaA * state.deltaT;
  const dVr = state.v0 * gammaR * state.deltaT;

  const pctG = dVr > 0 ? (dVg / dVr) * 100 : 0;
  const pctA = dVr > 0 ? (dVa / dVr) * 100 : 100;

  return (
    <div className="space-y-4">
      {/* Real vs Apparent Volume Split Meter */}
      <div className="rounded-xl bg-sky-50/80 border border-sky-200 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-sky-950">
            {lang === 'bn'
              ? 'আয়তন প্রসারণ বিভাজন (ΔVᵣ = ΔVₐ + ΔV_g)'
              : 'Real vs Apparent Volume Split'}
          </h3>
        </div>

        {/* Stacked proportional bar */}
        <div className="h-3.5 w-full rounded-full bg-slate-200 overflow-hidden flex">
          <div
            className="bg-sky-600 h-full transition-all duration-200"
            style={{ width: `${pctA}%` }}
            title="Apparent Expansion ΔVa"
          />
          <div
            className="bg-amber-500 h-full transition-all duration-200"
            style={{ width: `${pctG}%` }}
            title="Container Expansion ΔVg"
          />
        </div>

        <div className="flex justify-between text-[11px] font-mono text-slate-700 tabular-nums">
          <span className="text-sky-800 font-semibold">
            ΔVₐ: {pctA.toFixed(1)}%
          </span>
          <span className="text-amber-700 font-semibold">
            ΔV_g: {pctG.toFixed(1)}%
          </span>
        </div>

        {/* Exact Numeric Volume Cards */}
        <div className="space-y-1.5 pt-1 font-mono text-xs tabular-nums">
          <div className="flex justify-between items-center py-1 border-b border-sky-200/70">
            <span className="text-slate-700">
              {lang === 'bn' ? 'পাত্রের প্রসারণ (A→B)' : 'Container (A→B)'}
            </span>
            <span className="font-bold text-amber-700">{dVg.toFixed(3)} cm³</span>
          </div>
          <div className="flex justify-between items-center py-1 border-b border-sky-200/70">
            <span className="text-slate-700">
              {lang === 'bn' ? 'আপাত প্রসারণ (A→C)' : 'Apparent (A→C)'}
            </span>
            <span className="font-bold text-sky-800">{dVa.toFixed(3)} cm³</span>
          </div>
          <div className="flex justify-between items-center py-1">
            <span className="text-slate-900 font-bold">
              {lang === 'bn' ? 'প্রকৃত প্রসারণ (B→C)' : 'Real Total (B→C)'}
            </span>
            <span className="font-bold text-emerald-700">{dVr.toFixed(3)} cm³</span>
          </div>
        </div>
      </div>

      {/* γr = γa + γg Verifier Card */}
      <div className="rounded-xl bg-white border border-sky-200 p-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-950">
            {lang === 'bn' ? 'সহগ যাচাইকরণ (γᵣ = γₐ + γ_g)' : 'Coefficient Verifier'}
          </h3>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {lang === 'bn' ? 'প্রমাণিত' : 'Verified'}
          </span>
        </div>

        <div className="space-y-1.5 font-mono text-xs tabular-nums">
          <div className="flex justify-between">
            <span className="text-slate-600">γ_g ({lang === 'bn' ? 'পাত্র' : 'Flask'})</span>
            <span className="font-bold text-amber-700">{formatSci(gammaG, 2)} K⁻¹</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">γₐ ({lang === 'bn' ? 'আপাত' : 'Apparent'})</span>
            <span className="font-bold text-sky-800">{formatSci(gammaA, 2)} K⁻¹</span>
          </div>
          <div className="flex justify-between pt-1.5 border-t border-sky-100">
            <span className="text-slate-900 font-bold">γᵣ = γₐ + γ_g</span>
            <span className="font-bold text-emerald-700">{formatSci(gammaR, 2)} K⁻¹</span>
          </div>
        </div>
      </div>

      {/* Step-by-step Substitution Card */}
      <div className="rounded-xl bg-slate-950 text-slate-50 p-3.5 space-y-2">
        <div className="text-[11px] font-semibold text-sky-300">
          {lang === 'bn' ? 'সমীকরণ প্রতিস্থাপন' : 'Live Equation Substitution'}
        </div>
        <div className="font-mono text-xs leading-relaxed space-y-1.5 tabular-nums">
          <div className="text-emerald-300 font-semibold">
            ΔVᵣ = ΔVₐ + ΔV_g = V₀·γᵣ·ΔT
          </div>
          <div className="text-slate-300">
            ΔVᵣ = {dVa.toFixed(3)} + {dVg.toFixed(3)}
          </div>
          <div className="text-white font-bold">
            = {dVr.toFixed(3)} cm³
          </div>
          <div className="pt-1.5 border-t border-slate-800 text-sky-200">
            V_final = V₀ + ΔVᵣ ={' '}
            <span className="text-white font-bold">
              {(state.v0 + dVr).toFixed(2)} cm³
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
