function clampUnit(value) {
    return Math.min(1, Math.max(0, value));
}

/**
 * Parse a CSS color string (`rgb(...)`, `rgba(...)`, or `#hex`) into normalized
 * `[0, 1]` RGBA components for Cairo rendering.
 *
 * @param {string} value - CSS color string.
 * @param {{red: number, green: number, blue: number, alpha: number}} fallback - Fallback RGBA object.
 * @returns {{red: number, green: number, blue: number, alpha: number}}
 */
export function parseCssColor(value, fallback = {red: 1, green: 1, blue: 1, alpha: 1}) {
    if (!value || typeof value !== 'string')
        return fallback;

    const trimmed = value.trim();

    const rgbMatch = trimmed.match(/^rgba?\(\s*([^)]+)\s*\)$/i);
    if (rgbMatch) {
        const parts = rgbMatch[1].split(',').map(part => parseFloat(part.trim()));
        if (parts.length < 3 || parts.slice(0, 3).some(Number.isNaN))
            return fallback;

        const [r, g, b, a = 1] = parts;
        return {
            red: clampUnit(r / 255),
            green: clampUnit(g / 255),
            blue: clampUnit(b / 255),
            alpha: Number.isNaN(a) ? fallback.alpha : clampUnit(a),
        };
    }

    const hexMatch = trimmed.match(/^#([0-9a-f]+)$/i);
    if (hexMatch) {
        const hex = hexMatch[1];
        if (hex.length === 3 || hex.length === 4) {
            const r = parseInt(hex[0] + hex[0], 16) / 255;
            const g = parseInt(hex[1] + hex[1], 16) / 255;
            const b = parseInt(hex[2] + hex[2], 16) / 255;
            const a = hex.length === 4 ? parseInt(hex[3] + hex[3], 16) / 255 : 1;
            return {red: r, green: g, blue: b, alpha: a};
        }
        if (hex.length === 6 || hex.length === 8) {
            const r = parseInt(hex.slice(0, 2), 16) / 255;
            const g = parseInt(hex.slice(2, 4), 16) / 255;
            const b = parseInt(hex.slice(4, 6), 16) / 255;
            const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
            return {red: r, green: g, blue: b, alpha: a};
        }
    }

    return fallback;
}
