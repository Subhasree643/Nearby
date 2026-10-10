import React from 'react';
import { useTheme } from '../../context/ThemeContext';
import { Palette, Check, Sparkles } from 'lucide-react';
export const ThemePalettePicker = ({ className = '', showTitle = true }) => {
    const { accentColor, setAccentColor, accentThemes, isDark, toggleTheme } = useTheme();
    return (<div className={`p-5 rounded-2xl bg-white dark:bg-[#1F222B] border border-slate-200 dark:border-[#2E3340] shadow-xs space-y-4 ${className}`}>
      {showTitle && (<div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-[#2E3340]">
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-cyan-500"/>
            <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Personalized Theme & Color Palette
            </span>
          </div>
          <span className="text-[10px] font-bold text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded-full border border-cyan-500/20 flex items-center gap-1">
            <Sparkles className="w-3 h-3"/> Live Active
          </span>
        </div>)}

      <div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
          Choose your personal accent color palette. This custom theme is saved specifically for your account.
        </p>

        {/* Color Palette Grid - Circular Swatches */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {accentThemes.map((t) => {
            const isSelected = accentColor === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setAccentColor(t.id)}
                className={`p-3 rounded-2xl border text-center transition-all cursor-pointer relative overflow-hidden group flex flex-col items-center justify-center gap-1.5 ${
                  isSelected
                    ? 'border-cyan-500 ring-2 ring-cyan-500/50 bg-cyan-500/10 dark:bg-cyan-500/15 shadow-md font-bold'
                    : 'border-slate-200 dark:border-[#2E3340] hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-[#1A1D24]'
                }`}
              >
                {/* Large Circular Swatch */}
                <div
                  className={`w-9 h-9 rounded-full shadow-md flex items-center justify-center text-white transition-transform group-hover:scale-105 ${
                    isSelected ? 'ring-4 ring-white dark:ring-[#1F222B]' : ''
                  }`}
                  style={{ backgroundColor: t.hex }}
                >
                  {isSelected && <Check className="w-4 h-4 stroke-[3]" />}
                </div>

                <div className="text-[12px] font-bold text-slate-900 dark:text-white leading-tight mt-1">
                  {t.name}
                </div>
                <div className="text-[10px] font-mono text-slate-400 uppercase">
                  {t.hex}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>);
};
