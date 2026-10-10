import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
export const hexToTheme = (hex, name = 'Custom Theme') => {
    const cleanHex = hex.startsWith('#') ? hex : `#${hex}`;
    const r = parseInt(cleanHex.slice(1, 3), 16) || 6;
    const g = parseInt(cleanHex.slice(3, 5), 16) || 182;
    const b = parseInt(cleanHex.slice(5, 7), 16) || 212;

    const hr = Math.max(0, Math.floor(r * 0.85));
    const hg = Math.max(0, Math.floor(g * 0.85));
    const hb = Math.max(0, Math.floor(b * 0.85));
    const hoverHex = `#${hr.toString(16).padStart(2, '0')}${hg.toString(16).padStart(2, '0')}${hb.toString(16).padStart(2, '0')}`;

    return {
        id: cleanHex.toLowerCase(),
        name,
        hex: cleanHex,
        hover: hoverHex,
        light: `rgba(${r}, ${g}, ${b}, 0.08)`,
        glow: `rgba(${r}, ${g}, ${b}, 0.45)`,
        rgb: `${r}, ${g}, ${b}`
    };
};

export const ACCENT_THEMES = [
    { id: 'cyan', name: 'Electric Cyan', hex: '#06B6D4', hover: '#0891b2', light: '#ecfeff', glow: 'rgba(6, 182, 212, 0.45)', rgb: '6, 182, 212', category: 'vibrant' },
    { id: 'teal', name: 'Ocean Teal', hex: '#14B8A6', hover: '#0d9488', light: '#f0fdfa', glow: 'rgba(20, 184, 166, 0.45)', rgb: '20, 184, 166', category: 'nature' },
    { id: 'emerald', name: 'Emerald Fleet', hex: '#10B981', hover: '#059669', light: '#ecfdf5', glow: 'rgba(16, 185, 129, 0.45)', rgb: '16, 185, 129', category: 'nature' },
    { id: 'mint', name: 'Fresh Mint', hex: '#2DD4BF', hover: '#14b8a6', light: '#f0fdfa', glow: 'rgba(45, 212, 191, 0.45)', rgb: '45, 212, 191', category: 'vibrant' },
    { id: 'lime', name: 'Neon Lime', hex: '#84CC16', hover: '#65a30d', light: '#f7fee7', glow: 'rgba(132, 204, 22, 0.45)', rgb: '132, 204, 22', category: 'vibrant' },
    { id: 'green', name: 'Forest Green', hex: '#16A34A', hover: '#15803d', light: '#f0fdf4', glow: 'rgba(22, 163, 74, 0.45)', rgb: '22, 163, 74', category: 'nature' },
    { id: 'jade', name: 'Deep Jade', hex: '#059669', hover: '#047857', light: '#ecfdf5', glow: 'rgba(5, 150, 105, 0.45)', rgb: '5, 150, 105', category: 'nature' },
    { id: 'sky', name: 'Sky Azure', hex: '#0EA5E9', hover: '#0284c7', light: '#f0f9ff', glow: 'rgba(14, 165, 233, 0.45)', rgb: '14, 165, 233', category: 'blue' },
    { id: 'blue', name: 'Sapphire Blue', hex: '#3B82F6', hover: '#2563eb', light: '#eff6ff', glow: 'rgba(59, 130, 246, 0.45)', rgb: '59, 130, 246', category: 'blue' },
    { id: 'indigo', name: 'Royal Indigo', hex: '#6366F1', hover: '#4f46e5', light: '#eef2ff', glow: 'rgba(99, 102, 241, 0.45)', rgb: '99, 102, 241', category: 'blue' },
    { id: 'violet', name: 'Electric Violet', hex: '#8B5CF6', hover: '#7c3aed', light: '#f5f3ff', glow: 'rgba(139, 92, 246, 0.45)', rgb: '139, 92, 246', category: 'purple' },
    { id: 'purple', name: 'Neon Purple', hex: '#A855F7', hover: '#9333ea', light: '#faf5ff', glow: 'rgba(168, 85, 247, 0.45)', rgb: '168, 85, 247', category: 'purple' },
    { id: 'fuchsia', name: 'Neon Fuchsia', hex: '#D946EF', hover: '#c026d3', light: '#fdf4ff', glow: 'rgba(217, 70, 239, 0.45)', rgb: '217, 70, 239', category: 'purple' },
    { id: 'magenta', name: 'Orchid Magenta', hex: '#C026D3', hover: '#a21caf', light: '#fdf4ff', glow: 'rgba(192, 38, 211, 0.45)', rgb: '192, 38, 211', category: 'purple' },
    { id: 'pink', name: 'Flamingo Pink', hex: '#EC4899', hover: '#db2777', light: '#fdf2f8', glow: 'rgba(236, 72, 153, 0.45)', rgb: '236, 72, 153', category: 'pink' },
    { id: 'rose', name: 'Ruby Rose', hex: '#F43F5E', hover: '#e11d48', light: '#fff1f2', glow: 'rgba(244, 63, 94, 0.45)', rgb: '244, 63, 94', category: 'pink' },
    { id: 'crimson', name: 'Deep Crimson', hex: '#E11D48', hover: '#be123c', light: '#fff1f2', glow: 'rgba(225, 29, 72, 0.45)', rgb: '225, 29, 72', category: 'warm' },
    { id: 'orange', name: 'Sunburst Orange', hex: '#F97316', hover: '#ea580c', light: '#fff7ed', glow: 'rgba(249, 115, 22, 0.45)', rgb: '249, 115, 22', category: 'warm' },
    { id: 'coral', name: 'Coral Vermilion', hex: '#FB923C', hover: '#f97316', light: '#fff7ed', glow: 'rgba(251, 146, 60, 0.45)', rgb: '251, 146, 60', category: 'warm' },
    { id: 'amber', name: 'Sunset Amber', hex: '#F59E0B', hover: '#d97706', light: '#fffbeb', glow: 'rgba(245, 158, 11, 0.45)', rgb: '245, 158, 11', category: 'warm' },
    { id: 'gold', name: 'Golden Honey', hex: '#EAB308', hover: '#ca8a04', light: '#fefce8', glow: 'rgba(234, 179, 8, 0.45)', rgb: '234, 179, 8', category: 'warm' },
    { id: 'bronze', name: 'Warm Bronze', hex: '#B45309', hover: '#92400e', light: '#fffbeb', glow: 'rgba(180, 83, 9, 0.45)', rgb: '180, 83, 9', category: 'warm' },
    { id: 'slate', name: 'Midnight Slate', hex: '#475569', hover: '#334155', light: '#f8fafc', glow: 'rgba(71, 85, 105, 0.45)', rgb: '71, 85, 105', category: 'dark' },
    { id: 'charcoal', name: 'Deep Charcoal', hex: '#334155', hover: '#1e293b', light: '#f8fafc', glow: 'rgba(51, 65, 85, 0.45)', rgb: '51, 65, 85', category: 'dark' }
];

const ThemeContext = createContext(undefined);
export const ThemeProvider = ({ children }) => {
    const [theme, setThemeState] = useState(() => {
        const saved = localStorage.getItem('nearby_theme');
        return saved || 'light';
    });
    const [accentColor, setAccentColorState] = useState(() => {
        const saved = localStorage.getItem('nearby_accent_color');
        return saved || 'cyan';
    });
    const [isDark, setIsDark] = useState(() => {
        if (typeof window === 'undefined')
            return false;
        const saved = localStorage.getItem('nearby_theme');
        if (saved === 'dark')
            return true;
        if (saved === 'light')
            return false;
        return window.matchMedia('(prefers-color-scheme: dark)').matches;
    });
    useEffect(() => {
        const root = document.documentElement;
        const computeIsDark = () => {
            if (theme === 'dark')
                return true;
            if (theme === 'light')
                return false;
            return window.matchMedia('(prefers-color-scheme: dark)').matches;
        };
        const dark = computeIsDark();
        setIsDark(dark);
        if (dark) {
            root.classList.add('dark');
        }
        else {
            root.classList.remove('dark');
        }
        localStorage.setItem('nearby_theme', theme);
    }, [theme]);

    // Apply accent color attribute and CSS variables
    useEffect(() => {
        const root = document.documentElement;
        root.setAttribute('data-accent', accentColor.startsWith('#') ? 'custom' : accentColor);
        const selected = accentColor.startsWith('#')
            ? hexToTheme(accentColor)
            : (ACCENT_THEMES.find((a) => a.id === accentColor) || ACCENT_THEMES[0]);

        root.style.setProperty('--theme-accent', selected.hex);
        root.style.setProperty('--color-primary', selected.hex);
        root.style.setProperty('--color-primary-hover', selected.hover);
        root.style.setProperty('--color-primary-light', selected.light);
        root.style.setProperty('--color-primary-glow', selected.glow);
        root.style.setProperty('--color-primary-rgb', selected.rgb);
        localStorage.setItem('nearby_accent_color', accentColor);
    }, [accentColor]);
    // Listen to system theme changes if theme is set to 'system'
    useEffect(() => {
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
        const handleChange = () => {
            if (theme === 'system') {
                const dark = mediaQuery.matches;
                setIsDark(dark);
                if (dark) {
                    document.documentElement.classList.add('dark');
                }
                else {
                    document.documentElement.classList.remove('dark');
                }
            }
        };
        mediaQuery.addEventListener('change', handleChange);
        return () => mediaQuery.removeEventListener('change', handleChange);
    }, [theme]);
    const setTheme = (newTheme) => {
        setThemeState(newTheme);
    };
    const setAccentColor = (newAccent) => {
        setAccentColorState(newAccent);
        localStorage.setItem('nearby_accent_color', newAccent);
        // Persist to backend user profile if authenticated
        api.updateProfile({ preferredTheme: newAccent }).catch(() => {});
    };
    const toggleTheme = () => {
        setThemeState((prev) => {
            if (prev === 'light')
                return 'dark';
            if (prev === 'dark')
                return 'light';
            return isDark ? 'light' : 'dark';
        });
    };
    return (<ThemeContext.Provider value={{
            theme,
            isDark,
            setTheme,
            toggleTheme,
            accentColor,
            setAccentColor,
            accentThemes: ACCENT_THEMES
        }}>
      {children}
    </ThemeContext.Provider>);
};
export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
};
