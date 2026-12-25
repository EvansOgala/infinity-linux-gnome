import Adw from 'gi://Adw';
import Gdk from 'gi://Gdk';
import Gio from 'gi://Gio';
import GObject from 'gi://GObject';
import Gtk from 'gi://Gtk';

import {
    DEFAULT_COMMAND_REFRESH_INTERVAL,
    DEFAULT_OPTION,
    FONT_SIZE_MAX,
    FONT_SIZE_MIN,
    FONT_STYLES,
    FONT_WEIGHTS,
    MAX_COMMAND_REFRESH_INTERVAL,
} from '../shared/constants.js';
import {bindStringComboRow, getInstalledFontFamilies} from './comboHelper.js';

/**
 * Reusable preferences group for configuring a lock-screen text/clock element
 * (visibility, color, font size, family, weight, style, and optional format/command entry).
 */
export const ElementPreferencesGroup = GObject.registerClass(
class ElementPreferencesGroup extends Adw.PreferencesGroup {
    _init({
        title,
        settings,
        keyPrefix,
        removeKey,
        textKey = null,
        textTitle = null,
        refreshIntervalKey = null,
        defaultFontSize,
    }) {
        super._init({title});

        this._settings = settings;

        const removeRow = new Adw.SwitchRow({title: 'Remove'});
        this._settings.bind(removeKey, removeRow, 'active', Gio.SettingsBindFlags.DEFAULT);
        this.add(removeRow);

        this.add(this._createColorRow(`${keyPrefix}-font-color`));
        this.add(this._createSpinRow({
            key: `${keyPrefix}-font-size`,
            title: 'Font Size',
            lower: FONT_SIZE_MIN,
            upper: FONT_SIZE_MAX,
            step: 2,
            page: 4,
            defaultValue: defaultFontSize,
        }));

        const familyRow = new Adw.ComboRow({
            title: 'Font Family',
            enable_search: true,
        });
        bindStringComboRow(
            familyRow,
            this._settings,
            `${keyPrefix}-font-family`,
            [DEFAULT_OPTION, ...getInstalledFontFamilies()]
        );
        this.add(familyRow);

        const weightRow = new Adw.ComboRow({title: 'Font Weight'});
        bindStringComboRow(
            weightRow,
            this._settings,
            `${keyPrefix}-font-weight`,
            [DEFAULT_OPTION, ...FONT_WEIGHTS]
        );
        this.add(weightRow);

        const styleRow = new Adw.ComboRow({title: 'Font Style'});
        bindStringComboRow(
            styleRow,
            this._settings,
            `${keyPrefix}-font-style`,
            [DEFAULT_OPTION, ...FONT_STYLES]
        );
        this.add(styleRow);

        if (textKey) {
            const entryRow = new Adw.EntryRow({title: textTitle ?? ''});
            this._settings.bind(textKey, entryRow, 'text', Gio.SettingsBindFlags.DEFAULT);
            this.add(entryRow);
        }

        if (refreshIntervalKey) {
            this.add(this._createSpinRow({
                key: refreshIntervalKey,
                title: 'Refresh Interval (seconds)',
                subtitle: 'How often to re-run the command while locked (0 = run once)',
                lower: 0,
                upper: MAX_COMMAND_REFRESH_INTERVAL,
                step: 5,
                page: 30,
                defaultValue: DEFAULT_COMMAND_REFRESH_INTERVAL,
            }));
        }
    }

    _createColorRow(colorKey) {
        const colorButton = new Gtk.ColorDialogButton({
            dialog: new Gtk.ColorDialog(),
            valign: Gtk.Align.CENTER,
        });

        const colorRow = new Adw.ActionRow({title: 'Color'});

        const syncButtonFromSettings = () => {
            const rgba = new Gdk.RGBA();
            const value = this._settings.get_string(colorKey);
            const hasCustomColor = Boolean(value && rgba.parse(value));
            if (!hasCustomColor)
                rgba.parse('rgba(0, 0, 0, 0)');
            colorButton.set_rgba(rgba);
            colorRow.subtitle = hasCustomColor ? '' : 'Using GNOME Shell theme default';
        };

        syncButtonFromSettings();

        let updating = false;
        const rgbaSignalId = colorButton.connect('notify::rgba', () => {
            if (updating)
                return;
            const {red, green, blue, alpha} = colorButton.rgba;
            const css = `rgba(${Math.round(red * 255)}, ${Math.round(green * 255)}, ${Math.round(blue * 255)}, ${Number(alpha.toFixed(3))})`;
            updating = true;
            this._settings.set_string(colorKey, css);
            colorRow.subtitle = '';
            updating = false;
        });

        const settingsSignalId = this._settings.connect(`changed::${colorKey}`, () => {
            if (updating)
                return;
            updating = true;
            syncButtonFromSettings();
            updating = false;
        });

        const resetButton = new Gtk.Button({
            label: 'Reset',
            valign: Gtk.Align.CENTER,
        });
        resetButton.connect('clicked', () => {
            this._settings.set_string(colorKey, '');
        });

        colorRow.add_suffix(colorButton);
        colorRow.add_suffix(resetButton);
        colorRow.connect('destroy', () => {
            colorButton.disconnect(rgbaSignalId);
            this._settings.disconnect(settingsSignalId);
        });

        return colorRow;
    }

    _createSpinRow({key, title, subtitle = null, lower, upper, step, page, defaultValue}) {
        const adjustment = new Gtk.Adjustment({
            lower,
            upper,
            page_increment: page,
            step_increment: step,
            value: this._settings.get_int(key),
        });

        const spinRow = new Adw.SpinRow({
            title,
            ...(subtitle ? {subtitle} : {}),
            adjustment,
            wrap: false,
        });
        this._settings.bind(key, spinRow, 'value', Gio.SettingsBindFlags.DEFAULT);

        const resetButton = new Gtk.Button({
            label: 'Reset',
            valign: Gtk.Align.CENTER,
        });
        resetButton.connect('clicked', () => {
            this._settings.set_int(key, defaultValue);
        });
        spinRow.add_suffix(resetButton);

        return spinRow;
    }
});
