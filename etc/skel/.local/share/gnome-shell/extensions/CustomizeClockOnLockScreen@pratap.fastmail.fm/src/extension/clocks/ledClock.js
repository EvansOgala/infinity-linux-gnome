import Clutter from 'gi://Clutter';
import St from 'gi://St';

import {parseCssColor} from '../../shared/colorUtils.js';

const DEFAULT_BASE = {red: 1, green: 0, blue: 0, alpha: 1};
const DEFAULT_ACCENT = {red: 1, green: 0.2, blue: 0.2, alpha: 1};

export const SEVEN_SEGMENT_MAP = {
    '0': ['a', 'b', 'c', 'd', 'e', 'f'],
    '1': ['b', 'c'],
    '2': ['a', 'b', 'g', 'e', 'd'],
    '3': ['a', 'b', 'c', 'd', 'g'],
    '4': ['f', 'g', 'b', 'c'],
    '5': ['a', 'f', 'g', 'c', 'd'],
    '6': ['a', 'f', 'g', 'c', 'd', 'e'],
    '7': ['a', 'b', 'c'],
    '8': ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
    '9': ['a', 'b', 'c', 'd', 'f', 'g'],
    'A': ['a', 'b', 'c', 'e', 'f', 'g'],
    'P': ['a', 'b', 'e', 'f', 'g'],
    'M': ['a', 'b', 'c', 'e', 'f'],
    '-': ['g'],
};

/**
 * Normalize locale clock text (including Unicode ratio U+2236) for 7-segment display.
 *
 * @param {string} text - Raw clock text.
 * @returns {string}
 */
export function normalizeClockText(text) {
    return (text ?? '')
        .replace(/\u2236/g, ':')
        .toUpperCase()
        .trim();
}

function drawSegment(cr, id, x, y, thickness, length) {
    switch (id) {
    case 'a':
        cr.rectangle(x + thickness, y, length, thickness);
        break;
    case 'b':
        cr.rectangle(x + thickness + length, y + thickness, thickness, length);
        break;
    case 'c':
        cr.rectangle(x + thickness + length, y + 2 * thickness + length, thickness, length);
        break;
    case 'd':
        cr.rectangle(x + thickness, y + 2 * length + 2 * thickness, length, thickness);
        break;
    case 'e':
        cr.rectangle(x, y + 2 * thickness + length, thickness, length);
        break;
    case 'f':
        cr.rectangle(x, y + thickness, thickness, length);
        break;
    case 'g':
        cr.rectangle(x + thickness, y + length + thickness, length, thickness);
        break;
    }
}

function drawSevenSegmentText(cr, rawText, maxWidth, targetHeight, color) {
    const text = normalizeClockText(rawText);
    if (!text)
        return;

    let thickness = targetHeight * 0.08;
    let length = targetHeight * 0.3;
    let digitHeight = 2 * length + 3 * thickness;
    const scaleH = targetHeight / digitHeight;
    thickness *= scaleH;
    length *= scaleH;
    digitHeight = 2 * length + 3 * thickness;
    let digitWidth = length + 2 * thickness;
    let spacing = thickness * 1.4;
    let colonWidth = thickness * 0.8;
    let spaceWidth = digitWidth * 0.45;

    const charAdvance = ch => {
        if (ch === ':')
            return colonWidth;
        if (ch === ' ')
            return spaceWidth;
        return digitWidth;
    };

    const chars = Array.from(text);
    const rawTotalWidth = chars.reduce(
        (sum, ch, idx) => sum + charAdvance(ch) + (idx < chars.length - 1 ? spacing : 0),
        0
    );

    const scale = rawTotalWidth > maxWidth ? Math.min(1, maxWidth / rawTotalWidth) : 1;
    thickness *= scale;
    length *= scale;
    digitWidth *= scale;
    digitHeight *= scale;
    spacing *= scale;
    colonWidth *= scale;
    spaceWidth *= scale;

    const totalWidth = rawTotalWidth * scale;
    let x = -totalWidth / 2;
    const y = -digitHeight / 2;

    cr.setSourceRGBA(color.red, color.green, color.blue, 0.9);

    for (const ch of chars) {
        if (ch === ':') {
            const dotRadius = thickness * 0.7;
            const centerX = x + colonWidth / 2;
            cr.arc(centerX, y + thickness * 1.2 + length * 0.6, dotRadius, 0, 2 * Math.PI);
            cr.fill();
            cr.arc(centerX, y + digitHeight - (thickness * 1.2 + length * 0.6), dotRadius, 0, 2 * Math.PI);
            cr.fill();
            x += colonWidth + spacing;
            continue;
        }

        if (ch === ' ') {
            x += spaceWidth + spacing;
            continue;
        }

        const segs = SEVEN_SEGMENT_MAP[ch] ?? [];
        for (const id of segs) {
            drawSegment(cr, id, x, y, thickness, length);
            cr.fill();
        }
        x += digitWidth + spacing;
    }
}

/**
 * Paint an LED ring clock with 60 second dots and a centered 7-segment digital readout.
 */
export function paintLedClock(cr, width, height, settings, timeText) {
    const radius = Math.min(width, height) / 2 - 8;
    const base = parseCssColor(settings.get_string('time-font-color'), DEFAULT_BASE);
    const accent = parseCssColor(settings.get_string('hint-font-color'), DEFAULT_ACCENT);

    const now = new Date();
    const seconds = now.getSeconds();
    const minutes = now.getMinutes() + seconds / 60;
    const hours = (now.getHours() % 12) + minutes / 60;

    const hourPos = Math.floor((hours % 12) * 5);
    const minutePos = Math.floor(minutes);
    const secondPos = seconds;

    const dotRadius = Math.max(2.5, radius * 0.05);
    const baseAlpha = 0.1;
    const litAlpha = 0.85;
    const hourAlpha = 0.55;
    const minuteAlpha = 0.75;

    cr.save();
    cr.translate(width / 2, height / 2);

    // Subtle outer glow ring
    cr.setSourceRGBA(base.red, base.green, base.blue, baseAlpha * 0.6);
    cr.setLineWidth(dotRadius * 1.4);
    cr.arc(0, 0, radius - dotRadius, 0, 2 * Math.PI);
    cr.stroke();

    // 60 LED dots around the perimeter
    for (let i = 0; i < 60; i++) {
        const angle = (Math.PI / 30) * i;
        const x = (radius - dotRadius * 1.2) * Math.sin(angle);
        const y = -(radius - dotRadius * 1.2) * Math.cos(angle);

        let alpha = i <= secondPos ? litAlpha : baseAlpha;
        let color = base;

        if (i === minutePos) {
            alpha = Math.max(alpha, minuteAlpha);
            color = accent;
        }
        if (i === hourPos) {
            alpha = Math.max(alpha, hourAlpha);
            color = accent;
        }

        cr.setSourceRGBA(color.red, color.green, color.blue, alpha);
        cr.arc(x, y, dotRadius, 0, 2 * Math.PI);
        cr.fill();
    }

    drawSevenSegmentText(cr, timeText, width * 0.7, height * 0.25, base);

    cr.restore();
}

/**
 * Create an St.DrawingArea displaying an LED ring clock sized from the configured font size.
 *
 * @param {Gio.Settings} settings - Extension settings.
 * @param {number} fontSize - Base time font size in pixels.
 * @param {() => string} getTimeText - Callback returning the current time text.
 * @returns {St.DrawingArea}
 */
export function createLedClock(settings, fontSize, getTimeText) {
    const diameter = Math.max(200, fontSize * 2);

    const area = new St.DrawingArea({
        style_class: 'unlock-dialog-led-clock',
        x_align: Clutter.ActorAlign.CENTER,
        y_align: Clutter.ActorAlign.CENTER,
        width: diameter,
        height: diameter,
    });
    area.set_size(diameter, diameter);

    const repaintId = area.connect('repaint', widget => {
        const cr = widget.get_context();
        const [width, height] = widget.get_surface_size();
        paintLedClock(cr, width, height, settings, getTimeText());
    });

    area.connect('destroy', () => {
        area.disconnect(repaintId);
    });

    area.queue_repaint();
    return area;
}
