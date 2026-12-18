import React from 'react';
import { Flame, FlaskConical, Gauge, RotateCcw, Languages } from 'lucide-react';
import { LabModule, Lang, UI_TEXT } from '../data/physics';

interface TopNavProps {
  activeModule: LabModule;
  onSelectModule: (m: LabModule) => void;
  lang: Lang;
  onToggleLang: () => void;
  onReset: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeModule,
  onSelectModule,
  lang,
  onToggleLang,
  onReset,
}) => {
  const tabs: { id: LabModule; icon: React.ReactNode; label: string }[] = [
    {
      id: 'solids',
      icon: <Flame className="w-4 h-4 shrink-0" />,
      label: UI_TEXT.tabs.solids[lang],
    },
    {
      id: 'liquids',
      icon: <FlaskConical className="w-4 h-4 shrink-0" />,
      label: UI_TEXT.tabs.liquids[lang],
    },
    {
      id: 'gases',
      icon: <Gauge className="w-4 h-4 shrink-0" />,
      label: UI_TEXT.tabs.gases[lang],
    },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-sky-200 shadow-xs">
      <div className="max-w-[1680px] mx-auto px-4 lg:px-6 py-2.5 flex flex-wrap xl:flex-nowrap items-center justify-between gap-3">
        {/* Left: Studio Title */}
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shadow-xs shrink-0">
            <Flame className="w-5 h-5" />
          </div>
          <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-950 truncate">
            {UI_TEXT.studioTitle[lang]}
          </h1>
        </div>

        {/* Center: 3 Interactive Lab Mode Tabs (Pill Navigation) */}
        <nav
          aria-label="Lab modules"
          className="order-3 xl:order-2 w-full xl:w-auto flex items-center gap-1 p-1 bg-sky-100/80 border border-sky-200 rounded-full overflow-x-auto"
        >
          {tabs.map((tab) => {
            const active = activeModule === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectModule(tab.id)}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-[13px] font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${
                  active
                    ? 'bg-sky-700 text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-950 hover:bg-white/80'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: Language Switcher, Reset Button & Bold Red Institution Badge */}
        <div className="order-2 xl:order-3 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleLang}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-slate-900 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
            title="Switch Language"
          >
            <Languages className="w-3.5 h-3.5 text-sky-700" />
            <span>{UI_TEXT.langSwitch[lang]}</span>
          </button>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-600" />
            <span>{UI_TEXT.reset[lang]}</span>
          </button>

          <span className="bg-rose-50 border border-rose-300 text-rose-600 font-extrabold px-3 py-1 rounded-full text-sm whitespace-nowrap shrink-0">
            উদ্ভাস
          </span>
        </div>
      </div>
    </header>
  );
};
