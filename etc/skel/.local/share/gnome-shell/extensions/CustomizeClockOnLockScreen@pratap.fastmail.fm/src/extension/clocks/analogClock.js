import Clutter from 'gi://Clutter';
import St from 'gi://St';

import {parseCssColor} from '../../shared/colorUtils.js';

const DEFAULT_PRIMARY = {red: 1, green: 1, blue: 1, alpha: 1};
const DEFAULT_ACCENT = {red: 1, green: 0.3, blue: 0.3, alpha: 1};

/**
 * Paint an analog clock face with hour, minute, and second hands onto a Cairo context.
 */
export function paintAnalogClock(cr, width, height, settings) {
    const radius = Math.min(width, height) / 2 - 4;
    const primary = parseCssColor(settings.get_string('time-font-color'), DEFAULT_PRIMARY);
    const accent = parseCssColor(settings.get_string('hint-font-color'), DEFAULT_ACCENT);

    const now = new Date();
    const seconds = now.getSeconds();
    const minutes = now.getMinutes() + seconds / 60;
    const hours = (now.getHours() % 12) + minutes / 60;

    cr.save();
    cr.translate(width / 2, height / 2);

    // Outer face
    cr.setLineWidth(Math.max(2, radius * 0.05));
    cr.setSourceRGBA(primary.red, primary.green, primary.blue, primary.alpha * 0.6);
    cr.arc(0, 0, radius, 0, 2 * Math.PI);
    cr.strokePreserve();
    cr.setSourceRGBA(primary.red, primary.green, primary.blue, primary.alpha * 0.1);
    cr.fill();

    // Hour ticks
    cr.setLineWidth(Math.max(2, radius * 0.04));
    cr.setSourceRGBA(primary.red, primary.green, primary.blue, primary.alpha * 0.7);
    for (let i = 0; i < 12; i++) {
        const angle = (Math.PI / 6) * i;
        const inner = radius * 0.8;
        const outer = radius * 0.95;
        cr.moveTo(inner * Math.sin(angle), -inner * Math.cos(angle));
        cr.lineTo(outer * Math.sin(angle), -outer * Math.cos(angle));
    }
    cr.stroke();

    // Hour hand
    cr.setLineWidth(Math.max(3, radius * 0.07));
    const hourAngle = (Math.PI / 6) * hours;
    cr.setSourceRGBA(primary.red, primary.green, primary.blue, primary.alpha);
    cr.moveTo(0, 0);
    cr.lineTo(radius * 0.5 * Math.sin(hourAngle), -radius * 0.5 * Math.cos(hourAngle));
    cr.stroke();

    // Minute hand
    cr.setLineWidth(Math.max(2, radius * 0.05));
    const minuteAngle = (Math.PI / 30) * minutes;
    cr.moveTo(0, 0);
    cr.lineTo(radius * 0.75 * Math.sin(minuteAngle), -radius * 0.75 * Math.cos(minuteAngle));
    cr.stroke();

    // Second hand
    cr.setLineWidth(Math.max(1.5, radius * 0.03));
    const secondAngle = (Math.PI / 30) * seconds;
    cr.setSourceRGBA(accent.red, accent.green, accent.blue, accent.alpha);
    cr.moveTo(0, 0);
    cr.lineTo(radius * 0.82 * Math.sin(secondAngle), -radius * 0.82 * Math.cos(secondAngle));
    cr.stroke();

    // Center cap
    cr.setLineWidth(1);
    cr.arc(0, 0, radius * 0.05, 0, 2 * Math.PI);
    cr.setSourceRGBA(primary.red, primary.green, primary.blue, primary.alpha);
    cr.fill();

    cr.restore();
}

/**
 * Create an St.DrawingArea displaying an analog clock sized from the configured font size.
 *
 * @param {Gio.Settings} settings - Extension settings.
 * @param {number} fontSize - Base time font size in pixels.
 * @returns {St.DrawingArea}
 */
export function createAnalogClock(settings, fontSize) {
    const diameter = Math.max(180, fontSize * 2);

    const area = new St.DrawingArea({
        style_class: 'unlock-dialog-analog-clock',
        x_align: Clutter.ActorAlign.CENTER,
        y_align: Clutter.ActorAlign.CENTER,
        width: diameter,
        height: diameter,
    });
    area.set_size(diameter, diameter);

    const repaintId = area.connect('repaint', widget => {
        const cr = widget.get_context();
        const [width, height] = widget.get_surface_size();
        paintAnalogClock(cr, width, height, settings);
    });

    area.connect('destroy', () => {
        area.disconnect(repaintId);
    });

    area.queue_repaint();
    return area;
}
