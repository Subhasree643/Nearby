/**
 * Nearby Visual Design System — "Aqua + Charcoal + Light Gray"
 * Pure White Mode (Light) & Luxury Charcoal Mode (Dark)
 */
export const THEME_COLORS = {
    // Primary / Brand
    brand: {
        charcoal: '#12141A', // Dark mode background
        charcoalCard: '#1F222B', // Dark mode card surfaces
        charcoalHover: '#282C37',
        charcoalBorder: '#2E3340',
    },
    // Accent / Action
    accent: {
        aqua: '#06B6D4', // Primary Aqua accent
        aquaBright: '#22D3EE',
        aquaHover: '#0891B2',
        aquaLight: '#ECFEFF',
        aquaGlow: 'rgba(6, 182, 212, 0.40)',
        pink: '#06B6D4',
        coral: '#06B6D4',
        amber: '#06B6D4',
    },
    // Background & Surfaces
    surface: {
        lightBg: '#FFFFFF', // Pure White Mode background
        lightCard: '#FFFFFF', // Pure White card
        lightBorder: '#E2E8F0', // Crisp light gray border
        darkBg: '#12141A', // Charcoal dark mode background
        darkCard: '#1F222B', // Charcoal dark mode card
        darkBorder: '#2E3340', // Charcoal border
        lightGrayText: '#E2E8F0', // Light Gray text in dark mode
        mutedText: '#94A3B8',
    },
    // Semantic Context Colors
    semantic: {
        // Financial screens
        financial: {
            primary: '#0D9488',
            light: '#F0FDFA',
            dark: '#0F766E',
            border: '#99F6E4',
        },
        // Alert / Priority screens
        alert: {
            primary: '#06B6D4',
            light: '#ECFEFF',
            dark: '#0891B2',
            border: '#A5F3FC',
        },
        // Success / Confirmation states
        success: {
            primary: '#10B981',
            light: '#ECFDF5',
            dark: '#047857',
            border: '#A7F3D0',
        },
        // Error / Rejected / Failed states
        error: {
            primary: '#EF4444',
            light: '#FEF2F2',
            dark: '#B91C1C',
            border: '#FECACA',
        },
    },
};
export const FORMAT_RUPEE = (amount) => {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
    }).format(amount);
};
