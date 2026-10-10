import React, { useState, useRef, useEffect } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { Palette, Check, Sun, Moon, Sparkles, RotateCcw } from 'lucide-react';

const CATEGORIES = [
  { id: 'all', label: 'All', taLabel: 'அனைத்தும்' },
  { id: 'vibrant', label: 'Vibrant', taLabel: 'ஒளிரும்' },
  { id: 'nature', label: 'Nature', taLabel: 'இயற்கை' },
  { id: 'blue', label: 'Blues', taLabel: 'நீலம்' },
  { id: 'purple', label: 'Purples', taLabel: 'ஊதா' },
  { id: 'warm', label: 'Warm', taLabel: 'சூரிய நிறம்' },
  { id: 'dark', label: 'Dark', taLabel: 'இருண்ட' }
];

export const ThemePaletteButton = () => {
  const { accentColor, setAccentColor, accentThemes, isDark, toggleTheme } = useTheme();
  const { language } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState('all');
  const popoverRef = useRef(null);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const currentAccent = accentThemes.find((t) => t.id === accentColor) || accentThemes[0];

  const [customHex, setCustomHex] = useState(
    accentColor.startsWith('#') ? accentColor : currentAccent.hex
  );

  // Sync customHex whenever accentColor updates
  useEffect(() => {
    if (accentColor.startsWith('#')) {
      setCustomHex(accentColor);
    } else {
      const match = accentThemes.find((t) => t.id === accentColor);
      if (match) setCustomHex(match.hex);
    }
  }, [accentColor, accentThemes]);

  const handleCustomHexChange = (e) => {
    let val = e.target.value.trim();
    if (!val.startsWith('#') && val.length > 0) {
      val = `#${val}`;
    }
    setCustomHex(val);
    if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
      setAccentColor(val);
    }
  };

  const filteredThemes = activeCategory === 'all'
    ? accentThemes
    : accentThemes.filter((t) => t.category === activeCategory || (activeCategory === 'blue' && t.category === 'blue') || (activeCategory === 'purple' && (t.category === 'purple' || t.category === 'pink')));

  // Quick 8 popular presets
  const popularSwatches = ['#06B6D4', '#10B981', '#3B82F6', '#8B5CF6', '#EC4899', '#F97316', '#F59E0B', '#E11D48'];

  const isTamil = language === 'ta';

  return (
    <div className="relative" ref={popoverRef}>
      {/* Trigger Button with Active Swatch Indicator */}
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1F222B] hover:bg-slate-200 dark:hover:bg-[#282C37] border border-slate-200 dark:border-[#2E3340] text-slate-700 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer shadow-xs group"
        title={isTamil ? "வண்ண தீம் மற்றும் நிறங்களை மாற்று" : "Change App Theme Color Palette"}
        aria-label="Theme Color Palette"
      >
        <div
          className="w-3.5 h-3.5 rounded-full ring-2 ring-white dark:ring-[#1F222B] shadow-xs transition-transform group-hover:scale-110"
          style={{ backgroundColor: accentColor.startsWith('#') ? accentColor : currentAccent.hex }}
        />
        <Palette className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
        <span className="hidden lg:inline text-[11px]">
          {accentColor.startsWith('#')
            ? (isTamil ? 'விருப்ப நிறம்' : 'Custom')
            : currentAccent.name.split(' ')[0]}
        </span>
      </button>

      {/* Floating Theme Palette Popover */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-84 sm:w-96 p-4 bg-white dark:bg-[#1A1D24] rounded-2xl border border-slate-200 dark:border-[#2E3340] shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100 dark:border-[#2E3340]">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-500" />
              <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                {isTamil ? 'வண்ண தீம்கள் (Color Palette)' : 'Color Palette & Themes'}
              </span>
            </div>
            <button
              onClick={toggleTheme}
              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-[#12141A] dark:hover:bg-[#282C37] text-slate-700 dark:text-slate-300 text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-slate-700" />}
              <span className="text-[10px] font-bold">
                {isDark ? (isTamil ? 'வெளிச்சம்' : 'Light') : (isTamil ? 'இருள்' : 'Dark')}
              </span>
            </button>
          </div>

          {/* Quick Popular 1-Tap Swatches */}
          <div className="mb-3">
            <div className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5 flex items-center justify-between">
              <span>{isTamil ? 'விரைவு நிறங்கள்' : 'Quick Swatches'}</span>
              <button
                type="button"
                onClick={() => {
                  setAccentColor('cyan');
                  setCustomHex('#06B6D4');
                }}
                className="text-[10px] text-cyan-500 hover:underline flex items-center gap-1 cursor-pointer font-bold"
                title={isTamil ? 'இயல்பு நிறத்திற்கு மாற்று' : 'Reset to Default Cyan'}
              >
                <RotateCcw className="w-2.5 h-2.5" />
                <span>{isTamil ? 'இயல்பு நிறம்' : 'Default Cyan'}</span>
              </button>
            </div>
            <div className="flex items-center gap-2 justify-between p-2 rounded-xl bg-slate-50 dark:bg-[#12141A] border border-slate-100 dark:border-[#2E3340]">
              {popularSwatches.map((hex) => {
                const isSelected = accentColor.toLowerCase() === hex.toLowerCase();
                return (
                  <button
                    key={hex}
                    onClick={() => {
                      setCustomHex(hex);
                      setAccentColor(hex);
                    }}
                    className={`w-6 h-6 rounded-full transition-transform hover:scale-115 cursor-pointer flex items-center justify-center shadow-xs ${
                      isSelected ? 'ring-2 ring-cyan-500 ring-offset-2 scale-110' : ''
                    }`}
                    style={{ backgroundColor: hex }}
                    title={hex}
                  >
                    {isSelected && <Check className="w-3 h-3 text-white stroke-[3]" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Custom Color Picker Box */}
          <div className="p-3 mb-3 rounded-xl bg-slate-50 dark:bg-[#12141A] border border-slate-200 dark:border-[#2E3340] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-cyan-500" />
                <span>{isTamil ? 'விருப்ப நிறத் தேர்வு' : 'Custom Color Picker'}</span>
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                {isTamil ? 'எந்த HEX நிறமும்' : 'Any HEX Color'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {/* HTML5 Native Color Disc */}
              <div
                className="relative w-8 h-8 rounded-lg overflow-hidden shrink-0 border border-slate-300 dark:border-[#2E3340] cursor-pointer shadow-xs group"
                title={isTamil ? "நிறத் தட்டிலிருந்து தேர்வு செய்க" : "Choose from color spectrum"}
              >
                <input
                  type="color"
                  value={accentColor.startsWith('#') ? accentColor : currentAccent.hex}
                  onChange={(e) => {
                    const picked = e.target.value;
                    setCustomHex(picked);
                    setAccentColor(picked);
                  }}
                  className="absolute -inset-2 w-12 h-12 cursor-pointer border-0 p-0"
                />
              </div>

              {/* Text HEX input */}
              <input
                type="text"
                value={customHex}
                onChange={handleCustomHexChange}
                placeholder="#06B6D4"
                maxLength={7}
                className="flex-1 px-3 py-1.5 bg-white dark:bg-[#1E222B] border border-slate-200 dark:border-[#2E3340] rounded-lg text-xs font-mono font-bold uppercase text-slate-900 dark:text-white focus:outline-hidden focus:border-cyan-500"
              />

              {/* Apply Button */}
              <button
                type="button"
                onClick={() => {
                  if (/^#[0-9A-Fa-f]{6}$/.test(customHex)) {
                    setAccentColor(customHex);
                  }
                }}
                className="px-3 py-1.5 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg text-[11px] font-bold transition-all cursor-pointer shadow-xs"
              >
                {isTamil ? 'பயன்படுத்து' : 'Apply'}
              </button>
            </div>
          </div>

          {/* Palette Category Filter Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 mb-2 scrollbar-none">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  activeCategory === cat.id
                    ? 'bg-cyan-500 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-[#1E222B] text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-[#282C37]'
                }`}
              >
                {isTamil ? cat.taLabel : cat.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
            <span>{isTamil ? 'அனைத்து வண்ணங்கள்' : 'Curated Themes'} ({filteredThemes.length})</span>
            <span className="font-mono text-[9px] lowercase text-slate-400">click to apply</span>
          </div>

          {/* 24 Curated Color Swatches Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
            {filteredThemes.map((t) => {
              const isSelected = accentColor === t.id || accentColor.toLowerCase() === t.hex.toLowerCase();
              return (
                <button
                  key={t.id}
                  onClick={() => {
                    setCustomHex(t.hex);
                    setAccentColor(t.id);
                  }}
                  className={`flex items-center gap-2 p-2 rounded-xl border text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'border-cyan-500 bg-cyan-500/10 ring-2 ring-cyan-500/40 shadow-xs'
                      : 'border-slate-200 dark:border-[#2E3340] hover:bg-slate-50 dark:hover:bg-[#232731]'
                  }`}
                >
                  <div
                    className="w-4 h-4 rounded-full shrink-0 flex items-center justify-center text-white shadow-xs"
                    style={{ backgroundColor: t.hex }}
                  >
                    {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </div>
                  <div className="overflow-hidden">
                    <div className="text-[10px] font-bold text-slate-900 dark:text-white truncate">
                      {t.name.split(' ')[0]}
                    </div>
                    <div className="text-[8px] font-mono text-slate-400 uppercase truncate">
                      {t.hex}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
