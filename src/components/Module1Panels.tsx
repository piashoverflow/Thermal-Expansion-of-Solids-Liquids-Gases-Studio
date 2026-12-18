import React from 'react';
import {
  BIMETALLIC_PAIRS,
  formatSci,
  Lang,
  SOLID_MATERIALS,
  SolidGeometry,
  SolidView,
} from '../data/physics';
import { ProgressiveSlider } from './ProgressiveSlider';

export interface Module1State {
  view: SolidView;
  geometry: SolidGeometry;
  materialId: string;
  l0: number;
  deltaT: number;
  bimetallicPairId: string;
  cutoffDeltaT: number;
  railLength: number;
  railTemp: number;
  railGapMm: number;
}

interface Module1ControlsProps {
  lang: Lang;
  state: Module1State;
  onChange: (patch: Partial<Module1State>) => void;
}

export const Module1Controls: React.FC<Module1ControlsProps> = ({
  lang,
  state,
  onChange,
}) => {
  const views: { id: SolidView; label: Record<Lang, string> }[] = [
    {
      id: 'comparator',
      label: { bn: '১D / ২D / ৩D প্রসারণ', en: '1D / 2D / 3D Bench' },
    },
    {
      id: 'bimetallic',
      label: { bn: 'দ্বিধাতব থার্মোস্ট্যাট', en: 'Bimetallic Strip' },
    },
    {
      id: 'railway',
      label: { bn: 'রেললাইনের ফাঁক', en: 'Railway Track Gap' },
    },
  ];

  const geometries: { id: SolidGeometry; label: Record<Lang, string> }[] = [
    { id: 'rod', label: { bn: '১D দণ্ড (α)', en: '1D Rod (α)' } },
    { id: 'plate', label: { bn: '২D পাত (β)', en: '2D Plate (β)' } },
    { id: 'cube', label: { bn: '৩D ঘনক (γ)', en: '3D Cube (γ)' } },
  ];

  return (
    <div className="space-y-5">
      {/* Lab Apparatus View Switcher */}
      <div className="space-y-2">
        <p className="text-xs font-bold text-sky-900 tracking-wide">
          {lang === 'bn' ? 'পরীক্ষণ যন্ত্র নির্বাচন করুন' : 'Lab Apparatus View'}
        </p>
        <div className="grid grid-cols-1 gap-1.5">
          {views.map((v) => {
            const active = state.view === v.id;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => onChange({ view: v.id })}
                className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  active
                    ? 'bg-sky-700 text-white border-sky-700 shadow-xs'
                    : 'bg-sky-50/70 text-slate-800 border-sky-200 hover:bg-sky-100'
                }`}
              >
                {v.label[lang]}
              </button>
            );
          })}
        </div>
      </div>

      {/* View-Specific Controls */}
      {state.view === 'comparator' && (
        <>
          <div className="space-y-2 pt-3 border-t border-sky-100">
            <p className="text-xs font-bold text-sky-900">
              {lang === 'bn' ? 'নমুনার জ্যামিতি' : 'Specimen Geometry'}
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {geometries.map((g) => {
                const active = state.geometry === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => onChange({ geometry: g.id })}
                    className={`px-2 py-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-slate-800 border-sky-200 hover:bg-sky-50'
                    }`}
                  >
                    {g.label[lang]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-sky-100">
            <p className="text-xs font-bold text-sky-900">
              {lang === 'bn' ? 'কঠিন পদার্থ নির্বাচন' : 'Solid Material'}
            </p>
            <div className="space-y-1.5">
              {SOLID_MATERIALS.map((mat) => {
                const active = state.materialId === mat.id;
                return (
                  <button
                    key={mat.id}
                    type="button"
                    onClick={() => onChange({ materialId: mat.id })}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                      active
                        ? 'bg-emerald-50 border-emerald-500 text-slate-950 ring-1 ring-emerald-500/40'
                        : 'bg-white border-sky-200 text-slate-800 hover:bg-sky-50'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-sm border border-black/15 shrink-0"
                        style={{ backgroundColor: mat.baseColors[1] }}
                      />
                      <span>{mat.name[lang]}</span>
                    </span>
                    <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                      {mat.alphaDisplay}×10⁻⁶
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-4 pt-3 border-t border-sky-100">
            <ProgressiveSlider
              id="solid-l0"
              label={
                state.geometry === 'rod'
                  ? lang === 'bn'
                    ? 'আদি দৈর্ঘ্য (L₀)'
                    : 'Initial Length (L₀)'
                  : lang === 'bn'
                  ? 'আদি বাহু (L₀)'
                  : 'Initial Side (L₀)'
              }
              sublabel={
                state.geometry === 'plate'
                  ? `(A₀=${(state.l0 * state.l0).toFixed(0)} m²)`
                  : state.geometry === 'cube'
                  ? `(V₀=${(state.l0 ** 3).toFixed(0)} m³)`
                  : undefined
              }
              value={state.l0}
              min={1}
              max={50}
              step={0.5}
              unit="m"
              onChange={(l0) => onChange({ l0 })}
            />
            <ProgressiveSlider
              id="solid-dt"
              label={lang === 'bn' ? 'তাপমাত্রা বৃদ্ধি (ΔT)' : 'Temperature Rise (ΔT)'}
              value={state.deltaT}
              min={0}
              max={200}
              step={1}
              unit="°C"
              onChange={(deltaT) => onChange({ deltaT })}
            />
          </div>
        </>
      )}

      {state.view === 'bimetallic' && (
        <>
          <div className="space-y-2 pt-3 border-t border-sky-100">
            <p className="text-xs font-bold text-sky-900">
              {lang === 'bn' ? 'দ্বিধাতব জোড়া নির্বাচন' : 'Bimetallic Metal Pair'}
            </p>
            <div className="space-y-1.5">
              {BIMETALLIC_PAIRS.map((bp) => {
                const active = state.bimetallicPairId === bp.id;
                return (
                  <button
                    key={bp.id}
                    type="button"
                    onClick={() => onChange({ bimetallicPairId: bp.id })}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                      active
                        ? 'bg-emerald-50 border-emerald-500 text-slate-950 ring-1 ring-emerald-500/40'
                        : 'bg-white border-sky-200 text-slate-800 hover:bg-sky-50'
                    }`}
                  >
                    <span>{bp.label[lang]}</span>
                    <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                      Δα={((bp.alphaTop - bp.alphaBot) * 1e6).toFixed(1)}×10⁻⁶
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-4 pt-3 border-t border-sky-100">
            <ProgressiveSlider
              id="bimetal-dt"
              label={lang === 'bn' ? 'তাপমাত্রা বৃদ্ধি (ΔT)' : 'Temperature Rise (ΔT)'}
              value={state.deltaT}
              min={0}
              max={200}
              step={1}
              unit="°C"
              onChange={(deltaT) => onChange({ deltaT })}
            />
            <ProgressiveSlider
              id="bimetal-cut"
              label={
                lang === 'bn'
                  ? 'থার্মোস্ট্যাট কাট-অফ সীমা'
                  : 'Thermostat Cutoff ΔT'
              }
              value={state.cutoffDeltaT}
              min={40}
              max={160}
              step={5}
              unit="°C"
              onChange={(cutoffDeltaT) => onChange({ cutoffDeltaT })}
            />
          </div>
        </>
      )}

      {state.view === 'railway' && (
        <div className="space-y-4 pt-3 border-t border-sky-100">
          <div className="rounded-xl bg-sky-50 border border-sky-200 px-3 py-2.5 text-xs text-slate-800 leading-relaxed">
            {lang === 'bn'
              ? 'ইস্পাতের রেল (α = 11.5×10⁻⁶ K⁻¹) ২০°C তাপমাত্রায় স্থাপন করা হয়েছে। তাপমাত্রা বাড়িয়ে ফাঁকা জায়গার প্রভাব দেখুন।'
              : 'Steel rails (α = 11.5×10⁻⁶ K⁻¹) installed at 20°C. Raise track temperature to test safe clearance vs buckling.'}
          </div>
          <ProgressiveSlider
            id="rail-len"
            label={lang === 'bn' ? 'রেলখণ্ডের দৈর্ঘ্য (L₀)' : 'Rail Segment Length (L₀)'}
            value={state.railLength}
            min={10}
            max={50}
            step={1}
            unit="m"
            onChange={(railLength) => onChange({ railLength })}
          />
          <ProgressiveSlider
            id="rail-temp"
            label={lang === 'bn' ? 'রেললাইনের তাপমাত্রা (T)' : 'Track Temperature (T)'}
            value={state.railTemp}
            min={20}
            max={60}
            step={0.5}
            unit="°C"
            onChange={(railTemp) => onChange({ railTemp })}
          />
          <ProgressiveSlider
            id="rail-gap"
            label={lang === 'bn' ? 'প্রসারণ ফাঁক (Δx)' : 'Expansion Gap (Δx)'}
            value={state.railGapMm}
            min={1}
            max={25}
            step={0.5}
            unit="mm"
            onChange={(railGapMm) => onChange({ railGapMm })}
          />
        </div>
      )}
    </div>
  );
};

interface Module1TelemetryProps {
  lang: Lang;
  state: Module1State;
}

export const Module1Telemetry: React.FC<Module1TelemetryProps> = ({
  lang,
  state,
}) => {
  const mat =
    SOLID_MATERIALS.find((m) => m.id === state.materialId) ??
    SOLID_MATERIALS[0];
  const pair =
    BIMETALLIC_PAIRS.find((b) => b.id === state.bimetallicPairId) ??
    BIMETALLIC_PAIRS[0];

  const activeAlpha = state.view === 'railway' ? 11.5e-6 : mat.alpha;
  const beta = 2 * activeAlpha;
  const gamma = 3 * activeAlpha;

  const activeL0 = state.view === 'railway' ? state.railLength : state.l0;
  const activeDT =
    state.view === 'railway' ? Math.max(0, state.railTemp - 20) : state.deltaT;

  const deltaL = activeL0 * activeAlpha * activeDT; // meters
  const finalL = activeL0 + deltaL;
  const a0 = activeL0 * activeL0;
  const deltaA = a0 * beta * activeDT;
  const finalA = a0 + deltaA;
  const v0 = activeL0 * activeL0 * activeL0;
  const deltaV = v0 * gamma * activeDT;
  const finalV = v0 + deltaV;

  const isPlateMode = state.view === 'comparator' && state.geometry === 'plate';
  const isCubeMode = state.view === 'comparator' && state.geometry === 'cube';

  const railClosureMm = state.railLength * 11.5e-6 * Math.max(0, state.railTemp - 20) * 1000;
  const railRemMm = state.railGapMm - railClosureMm;

  return (
    <div className="space-y-4">
      {/* Expansion Coefficient Converter Card */}
      <div className="rounded-xl bg-sky-50/75 border border-sky-200 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-sky-950">
            {lang === 'bn'
              ? 'প্রসারণ সহগ সম্পর্ক (γ = 3α = 1.5β)'
              : 'Coefficient Identity (γ = 3α = 1.5β)'}
          </h3>
          <span className="text-[11px] font-mono font-semibold text-sky-700">
            K⁻¹
          </span>
        </div>

        <div className="space-y-1.5 font-mono text-xs tabular-nums">
          <div className="flex justify-between items-center py-1 border-b border-sky-200/70">
            <span className="text-slate-700">α ({lang === 'bn' ? 'দৈর্ঘ্য' : 'Linear'})</span>
            <span className="font-bold text-sky-800">{formatSci(activeAlpha, 2)} K⁻¹</span>
          </div>
          <div className="flex justify-between items-center py-1 border-b border-sky-200/70">
            <span className="text-slate-700">β = 2α ({lang === 'bn' ? 'ক্ষেত্রফল' : 'Area'})</span>
            <span className="font-bold text-emerald-700">{formatSci(beta, 2)} K⁻¹</span>
          </div>
          <div className="flex justify-between items-center py-1">
            <span className="text-slate-700">γ = 3α ({lang === 'bn' ? 'আয়তন' : 'Volume'})</span>
            <span className="font-bold text-amber-700">{formatSci(gamma, 2)} K⁻¹</span>
          </div>
        </div>
      </div>

      {/* Dimensional Change Calculator */}
      {state.view === 'comparator' && (
        <div className="rounded-xl bg-white border border-sky-200 p-3.5 space-y-2.5">
          <h3 className="text-xs font-bold text-slate-950">
            {lang === 'bn' ? 'মাত্রাগত পরিবর্তন গণনা' : 'Dimensional Changes'}
          </h3>
          <div className="grid grid-cols-2 gap-2 font-mono tabular-nums">
            {isPlateMode ? (
              <>
                <div className="rounded-lg bg-emerald-50 border border-emerald-300 p-2">
                  <div className="text-[11px] text-emerald-800 font-semibold">ΔA (β = 2α)</div>
                  <div className="text-sm font-bold text-emerald-700">
                    {(deltaA * 1e4).toFixed(2)} cm²
                  </div>
                </div>
                <div className="rounded-lg bg-emerald-50 border border-emerald-300 p-2">
                  <div className="text-[11px] text-emerald-800 font-semibold">
                    {lang === 'bn' ? 'চূড়ান্ত A' : 'Final A'}
                  </div>
                  <div className="text-sm font-bold text-slate-950">
                    {finalA.toFixed(4)} m²
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-2">
                  <div className="text-[11px] text-slate-600">ΔL (α)</div>
                  <div className="text-sm font-bold text-sky-800">
                    {(deltaL * 1000).toFixed(3)} mm
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-2">
                  <div className="text-[11px] text-slate-600">ΔV (γ = 3α)</div>
                  <div className="text-sm font-bold text-amber-700">
                    {(deltaV * 1e6).toFixed(1)} cm³
                  </div>
                </div>
              </>
            ) : isCubeMode ? (
              <>
                <div className="rounded-lg bg-amber-50 border border-amber-300 p-2">
                  <div className="text-[11px] text-amber-800 font-semibold">ΔV (γ = 3α)</div>
                  <div className="text-sm font-bold text-amber-700">
                    {deltaV >= 0.01
                      ? `${deltaV.toFixed(4)} m³`
                      : `${(deltaV * 1e6).toFixed(1)} cm³`}
                  </div>
                </div>
                <div className="rounded-lg bg-amber-50 border border-amber-300 p-2">
                  <div className="text-[11px] text-amber-800 font-semibold">
                    {lang === 'bn' ? 'চূড়ান্ত V' : 'Final V'}
                  </div>
                  <div className="text-sm font-bold text-slate-950">
                    {finalV.toFixed(3)} m³
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-2">
                  <div className="text-[11px] text-slate-600">ΔL (α)</div>
                  <div className="text-sm font-bold text-sky-800">
                    {(deltaL * 1000).toFixed(3)} mm
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-2">
                  <div className="text-[11px] text-slate-600">ΔA (β = 2α)</div>
                  <div className="text-sm font-bold text-emerald-700">
                    {(deltaA * 1e4).toFixed(2)} cm²
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="rounded-lg bg-sky-50 border border-sky-300 p-2">
                  <div className="text-[11px] text-sky-800 font-semibold">ΔL (α)</div>
                  <div className="text-sm font-bold text-emerald-700">
                    {(deltaL * 1000).toFixed(3)} mm
                  </div>
                </div>
                <div className="rounded-lg bg-sky-50 border border-sky-300 p-2">
                  <div className="text-[11px] text-sky-800 font-semibold">
                    {lang === 'bn' ? 'চূড়ান্ত L' : 'Final L'}
                  </div>
                  <div className="text-sm font-bold text-slate-950">
                    {finalL.toFixed(5)} m
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-2">
                  <div className="text-[11px] text-slate-600">ΔA (β = 2α)</div>
                  <div className="text-sm font-bold text-sky-800">
                    {(deltaA * 1e4).toFixed(2)} cm²
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-2">
                  <div className="text-[11px] text-slate-600">ΔV (γ = 3α)</div>
                  <div className="text-sm font-bold text-amber-700">
                    {(deltaV * 1e6).toFixed(1)} cm³
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {state.view === 'bimetallic' && (
        <div className="rounded-xl bg-white border border-sky-200 p-3.5 space-y-2.5">
          <h3 className="text-xs font-bold text-slate-950">
            {lang === 'bn' ? 'দ্বিধাতব থার্মোস্ট্যাট অবস্থা' : 'Thermostat Telemetry'}
          </h3>
          <div className="space-y-1.5 text-xs font-mono tabular-nums">
            <div className="flex justify-between">
              <span className="text-slate-600">α₁ ({pair.topName[lang]})</span>
              <span className="font-bold text-amber-700">{formatSci(pair.alphaTop, 2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">α₂ ({pair.botName[lang]})</span>
              <span className="font-bold text-slate-800">{formatSci(pair.alphaBot, 2)}</span>
            </div>
            <div className="flex justify-between border-t border-sky-100 pt-1.5">
              <span className="text-slate-700 font-semibold">Δα = α₁ − α₂</span>
              <span className="font-bold text-emerald-700">
                {formatSci(pair.alphaTop - pair.alphaBot, 2)} K⁻¹
              </span>
            </div>
            <div className="flex justify-between pt-1">
              <span className="text-slate-700">{lang === 'bn' ? 'বর্তনী' : 'Switch State'}</span>
              <span
                className={`font-bold ${
                  state.deltaT <= state.cutoffDeltaT
                    ? 'text-emerald-700'
                    : 'text-rose-600'
                }`}
              >
                {state.deltaT <= state.cutoffDeltaT
                  ? lang === 'bn'
                    ? 'সংযুক্ত (ON)'
                    : 'CLOSED (ON)'
                  : lang === 'bn'
                  ? 'বিচ্ছিন্ন (OFF)'
                  : 'OPEN (OFF)'}
              </span>
            </div>
          </div>
        </div>
      )}

      {state.view === 'railway' && (
        <div className="rounded-xl bg-white border border-sky-200 p-3.5 space-y-2.5">
          <h3 className="text-xs font-bold text-slate-950">
            {lang === 'bn' ? 'রেললাইন ফাঁক বিশ্লেষণ' : 'Track Clearance Analysis'}
          </h3>
          <div className="space-y-1.5 text-xs font-mono tabular-nums">
            <div className="flex justify-between">
              <span className="text-slate-600">{lang === 'bn' ? 'প্রাথমিক ফাঁক (Δx)' : 'Initial Gap (Δx)'}</span>
              <span className="font-bold text-slate-900">{state.railGapMm.toFixed(2)} mm</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">{lang === 'bn' ? 'তাপীয় প্রসারণ (ΔL)' : 'Thermal Closure'}</span>
              <span className="font-bold text-sky-800">{railClosureMm.toFixed(2)} mm</span>
            </div>
            <div className="flex justify-between border-t border-sky-100 pt-1.5">
              <span className="text-slate-700 font-semibold">
                {lang === 'bn' ? 'অবশিষ্ট ফাঁক' : 'Net Clearance'}
              </span>
              <span
                className={`font-bold ${
                  railRemMm < 0 ? 'text-rose-600' : 'text-emerald-700'
                }`}
              >
                {railRemMm >= 0
                  ? `${railRemMm.toFixed(2)} mm`
                  : `${railRemMm.toFixed(2)} mm (BUCKLE)`}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Step-by-Step Equation Substitution Card (Dynamic for 1D Length, 2D Area, 3D Volume) */}
      <div className="rounded-xl bg-slate-950 text-slate-50 p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="text-[11px] font-semibold text-sky-300">
            {lang === 'bn' ? 'ধাপে ধাপে সমীকরণ প্রতিস্থাপন' : 'Step-by-Step Substitution'}
          </div>
          {state.view === 'comparator' && (
            <span className="text-[10px] font-mono font-bold text-emerald-300">
              {isPlateMode
                ? lang === 'bn'
                  ? '২D ক্ষেত্রফল'
                  : '2D Area'
                : isCubeMode
                ? lang === 'bn'
                  ? '৩D আয়তন'
                  : '3D Volume'
                : lang === 'bn'
                ? '১D দৈর্ঘ্য'
                : '1D Linear'}
            </span>
          )}
        </div>

        {isPlateMode ? (
          <div className="font-mono text-xs leading-relaxed space-y-1.5 tabular-nums">
            <div className="text-emerald-300 font-semibold">
              ΔA = A₀ · β · ΔT <span className="text-slate-400 font-normal">(β = 2α)</span>
            </div>
            <div className="text-slate-300">
              = {a0.toFixed(1)} × ({formatSci(beta, 2)}) × {activeDT.toFixed(1)}
            </div>
            <div className="text-white font-bold">
              = {deltaA.toFixed(6)} m² = {(deltaA * 1e4).toFixed(2)} cm²
            </div>
            <div className="pt-1.5 border-t border-slate-800 text-sky-200">
              A = A₀(1 + βΔT) ={' '}
              <span className="text-white font-bold">{finalA.toFixed(5)} m²</span>
            </div>
          </div>
        ) : isCubeMode ? (
          <div className="font-mono text-xs leading-relaxed space-y-1.5 tabular-nums">
            <div className="text-amber-300 font-semibold">
              ΔV = V₀ · γ · ΔT <span className="text-slate-400 font-normal">(γ = 3α)</span>
            </div>
            <div className="text-slate-300">
              = {v0.toFixed(1)} × ({formatSci(gamma, 2)}) × {activeDT.toFixed(1)}
            </div>
            <div className="text-white font-bold">
              = {deltaV.toFixed(6)} m³ = {(deltaV * 1e6).toFixed(1)} cm³
            </div>
            <div className="pt-1.5 border-t border-slate-800 text-sky-200">
              V = V₀(1 + γΔT) ={' '}
              <span className="text-white font-bold">{finalV.toFixed(4)} m³</span>
            </div>
          </div>
        ) : (
          <div className="font-mono text-xs leading-relaxed space-y-1.5 tabular-nums">
            <div className="text-emerald-300 font-semibold">
              ΔL = L₀ · α · ΔT
            </div>
            <div className="text-slate-300">
              = {activeL0.toFixed(1)} × ({formatSci(activeAlpha, 2)}) × {activeDT.toFixed(1)}
            </div>
            <div className="text-white font-bold">
              = {deltaL.toFixed(6)} m = {(deltaL * 1000).toFixed(3)} mm
            </div>
            <div className="pt-1.5 border-t border-slate-800 text-sky-200">
              L = L₀(1 + αΔT) ={' '}
              <span className="text-white font-bold">{finalL.toFixed(5)} m</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
