import { useCallback, useEffect, useRef, useState } from 'react';
import { SlidersHorizontal, Activity } from 'lucide-react';
import { LabModule, Lang, UI_TEXT } from './data/physics';
import { TopNav } from './components/TopNav';
import { SolidCanvas } from './components/SolidCanvas';
import {
  Module1Controls,
  Module1State,
  Module1Telemetry,
} from './components/Module1Panels';
import { LiquidCanvas } from './components/LiquidCanvas';
import {
  Module2Controls,
  Module2State,
  Module2Telemetry,
} from './components/Module2Panels';
import { GasCanvas } from './components/GasCanvas';
import {
  Module3Controls,
  Module3State,
  Module3Telemetry,
} from './components/Module3Panels';

const DEFAULT_M1: Module1State = {
  view: 'comparator',
  geometry: 'rod',
  materialId: 'copper',
  l0: 10.0,
  deltaT: 100,
  bimetallicPairId: 'brass-steel',
  cutoffDeltaT: 110,
  railLength: 30,
  railTemp: 42,
  railGapMm: 10,
};

const DEFAULT_M2: Module2State = {
  liquidId: 'water',
  containerId: 'soda-glass',
  v0: 500,
  deltaT: 60,
  stage: 2,
  isPlayingSequence: false,
};

const DEFAULT_M3: Module3State = {
  gasId: 'air',
  v0: 300,
  thetaC: 100,
  showExtrapolation: true,
  isSweeping: false,
};

export default function App() {
  const [lang, setLang] = useState<Lang>('bn');
  const [activeModule, setActiveModule] = useState<LabModule>('solids');

  const [m1, setM1] = useState<Module1State>(DEFAULT_M1);
  const [m2, setM2] = useState<Module2State>(DEFAULT_M2);
  const [m3, setM3] = useState<Module3State>(DEFAULT_M3);

  const stageTimersRef = useRef<number[]>([]);

  const clearStageTimers = useCallback(() => {
    stageTimersRef.current.forEach((id) => window.clearTimeout(id));
    stageTimersRef.current = [];
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    return () => clearStageTimers();
  }, [clearStageTimers]);

  // Module 2 guided "Step-by-Step Stage Play" (A -> B dip -> C rise)
  const handleRunStagePlay = useCallback(() => {
    clearStageTimers();
    if (m2.isPlayingSequence) {
      setM2((prev) => ({ ...prev, isPlayingSequence: false }));
      return;
    }

    const effectiveDT = m2.deltaT < 15 ? 60 : m2.deltaT;
    setM2((prev) => ({
      ...prev,
      deltaT: effectiveDT,
      stage: 0,
      isPlayingSequence: true,
    }));

    const t1 = window.setTimeout(() => {
      setM2((prev) => ({ ...prev, stage: 1 }));
    }, 650);

    const t2 = window.setTimeout(() => {
      setM2((prev) => ({ ...prev, stage: 2 }));
    }, 3100);

    const t3 = window.setTimeout(() => {
      setM2((prev) => ({ ...prev, isPlayingSequence: false }));
    }, 4800);

    stageTimersRef.current = [t1, t2, t3];
  }, [clearStageTimers, m2.deltaT, m2.isPlayingSequence]);

  // Module 3 auto thermal sweep animation
  useEffect(() => {
    if (!m3.isSweeping || activeModule !== 'gases') return;
    const intervalId = window.setInterval(() => {
      setM3((prev) => {
        if (!prev.isSweeping) return prev;
        const nextTheta = prev.thetaC + 2;
        if (nextTheta >= 250) {
          return { ...prev, thetaC: 250, isSweeping: false };
        }
        return { ...prev, thetaC: nextTheta };
      });
    }, 45);
    return () => window.clearInterval(intervalId);
  }, [m3.isSweeping, activeModule]);

  const handleReset = useCallback(() => {
    clearStageTimers();
    if (activeModule === 'solids') {
      setM1(DEFAULT_M1);
    } else if (activeModule === 'liquids') {
      setM2(DEFAULT_M2);
    } else {
      setM3(DEFAULT_M3);
    }
  }, [activeModule, clearStageTimers]);

  return (
    <div className="min-h-screen flex flex-col bg-sky-50 text-slate-950">
      <TopNav
        activeModule={activeModule}
        onSelectModule={(mod) => {
          clearStageTimers();
          setM2((prev) => ({ ...prev, isPlayingSequence: false }));
          setM3((prev) => ({ ...prev, isSweeping: false }));
          setActiveModule(mod);
        }}
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === 'bn' ? 'en' : 'bn'))}
        onReset={handleReset}
      />

      {/* Global 3-Column Studio Dashboard: 340px Left | Flexible Canvas Center | 330px Right */}
      <main className="flex-1 w-full max-w-[1680px] mx-auto px-4 lg:px-5 py-4 flex flex-col lg:flex-row gap-4 items-stretch">
        {/* Left Vertical Sidebar (Fixed 340px on desktop) */}
        <aside className="w-full lg:w-[340px] shrink-0 bg-white/95 backdrop-blur-md border border-sky-200 rounded-2xl shadow-sm flex flex-col overflow-hidden lg:max-h-[calc(100vh-88px)]">
          <div className="px-4 py-3 border-b border-sky-100 flex items-center gap-2 bg-sky-50/50">
            <SlidersHorizontal className="w-4 h-4 text-sky-700 shrink-0" />
            <h2 className="text-sm font-bold text-slate-950">
              {UI_TEXT.controlsTitle[lang]}
            </h2>
          </div>

          <div className="p-4 overflow-y-auto studio-scroll flex-1">
            {activeModule === 'solids' && (
              <Module1Controls
                lang={lang}
                state={m1}
                onChange={(patch) => setM1((prev) => ({ ...prev, ...patch }))}
              />
            )}
            {activeModule === 'liquids' && (
              <Module2Controls
                lang={lang}
                state={m2}
                onChange={(patch) => {
                  if (patch.isPlayingSequence === false) clearStageTimers();
                  setM2((prev) => ({ ...prev, ...patch }));
                }}
                onRunStagePlay={handleRunStagePlay}
              />
            )}
            {activeModule === 'gases' && (
              <Module3Controls
                lang={lang}
                state={m3}
                onChange={(patch) => setM3((prev) => ({ ...prev, ...patch }))}
              />
            )}
          </div>
        </aside>

        {/* Center Canvas Stage (Flexible Width, 60 FPS Retina HTML5 Canvas) */}
        <section
          aria-label="Interactive physics simulation canvas"
          className="flex-1 min-w-0 bg-white/95 backdrop-blur-md border border-sky-200 rounded-2xl shadow-sm overflow-hidden min-h-[520px] lg:min-h-[600px] lg:h-[calc(100vh-88px)] relative"
        >
          {activeModule === 'solids' && (
            <SolidCanvas
              lang={lang}
              view={m1.view}
              geometry={m1.geometry}
              materialId={m1.materialId}
              l0={m1.l0}
              deltaT={m1.deltaT}
              bimetallicPairId={m1.bimetallicPairId}
              cutoffDeltaT={m1.cutoffDeltaT}
              railLength={m1.railLength}
              railTemp={m1.railTemp}
              railGapMm={m1.railGapMm}
            />
          )}

          {activeModule === 'liquids' && (
            <LiquidCanvas
              lang={lang}
              liquidId={m2.liquidId}
              containerId={m2.containerId}
              v0={m2.v0}
              deltaT={m2.deltaT}
              stage={m2.stage}
              isPlayingSequence={m2.isPlayingSequence}
            />
          )}

          {activeModule === 'gases' && (
            <GasCanvas
              lang={lang}
              gasId={m3.gasId}
              v0={m3.v0}
              thetaC={m3.thetaC}
              showExtrapolation={m3.showExtrapolation}
              onChangeTheta={(thetaC) =>
                setM3((prev) => ({ ...prev, thetaC, isSweeping: false }))
              }
            />
          )}
        </section>

        {/* Right Telemetry Panel (Fixed 330px on xl, 310px on lg) */}
        <aside className="w-full lg:w-[310px] xl:w-[330px] shrink-0 bg-white/95 backdrop-blur-md border border-sky-200 rounded-2xl shadow-sm flex flex-col overflow-hidden lg:max-h-[calc(100vh-88px)]">
          <div className="px-4 py-3 border-b border-sky-100 flex items-center gap-2 bg-sky-50/50">
            <Activity className="w-4 h-4 text-emerald-700 shrink-0" />
            <h2 className="text-sm font-bold text-slate-950">
              {UI_TEXT.telemetryTitle[lang]}
            </h2>
          </div>

          <div className="p-4 overflow-y-auto studio-scroll flex-1">
            {activeModule === 'solids' && (
              <Module1Telemetry lang={lang} state={m1} />
            )}
            {activeModule === 'liquids' && (
              <Module2Telemetry lang={lang} state={m2} />
            )}
            {activeModule === 'gases' && (
              <Module3Telemetry lang={lang} state={m3} />
            )}
          </div>
        </aside>
      </main>
    </div>
  );
}
