// src/styles/theme.js

export const COLORS = {
    primary: '#4F46E5',
    primaryDark: '#3730A3',
    secondary: '#7C3AED',
    accent: '#8B5CF6',
    background: '#F9FAFB',
    surface: '#FFFFFF',
    surfaceAlt: '#F3F4F6',
    text: '#111827',
    textSecondary: '#6B7280',
    textLight: '#9CA3AF',
    border: '#E5E7EB',
    success: '#10B981',
    error: '#EF4444',
    warning: '#F59E0B',
    info: '#3B82F6',
    sold: '#EF4444',
    verified: '#3B82F6',
    white: '#FFFFFF',
    black: '#000000',
    overlay: 'rgba(0,0,0,0.5)',
    gradient: ['#4F46E5', '#7C3AED'],
    gradientSoft: ['#6366F1', '#A78BFA'],
    gradientWarm: ['#F59E0B', '#EF4444'],
    gradientSuccess: ['#10B981', '#059669'],
};

export const SHADOWS = {
    small: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 2,
    },
    medium: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.12,
        shadowRadius: 8,
        elevation: 5,
    },
    large: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 16,
        elevation: 10,
    },
};

export const SPACING = {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
};

export const FONT_SIZES = {
    xs: 10,
    sm: 12,
    md: 14,
    body: 16,
    lg: 18,
    xl: 22,
    xxl: 28,
    hero: 34,
};

export const BORDER_RADIUS = {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    full: 999,
};
