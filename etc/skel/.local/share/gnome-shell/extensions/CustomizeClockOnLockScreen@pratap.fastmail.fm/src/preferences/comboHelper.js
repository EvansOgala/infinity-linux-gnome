import Gtk from 'gi://Gtk';
import PangoCairo from 'gi://PangoCairo';

import {DEFAULT_OPTION} from '../shared/constants.js';

let cachedFontFamilies = null;

/**
 * Enumerate installed system font family names using PangoCairo.
 *
 * @returns {string[]} Sorted list of unique font family names.
 */
export function getInstalledFontFamilies() {
    if (cachedFontFamilies)
        return cachedFontFamilies;

    const families = PangoCairo.FontMap.get_default().list_families();
    const uniqueNames = new Set(families.map(family => family.get_name()).filter(Boolean));
    cachedFontFamilies = [...uniqueNames].sort((a, b) => a.localeCompare(b));
    return cachedFontFamilies;
}

/**
 * Populate and bidirectionally sync an `Adw.ComboRow` with a string GSettings key.
 *
 * @param {Adw.ComboRow} comboRow - Target combo row.
 * @param {Gio.Settings} settings - Extension settings.
 * @param {string} key - GSettings string key.
 * @param {Array<string | {id: string, label: string}>} options - Option items.
 * @param {(selectedId: string) => void} [onSelect] - Optional callback after selection changes.
 */
export function bindStringComboRow(comboRow, settings, key, options, onSelect = null) {
    const normalized = options.map(opt => (typeof opt === 'string' ? {id: opt, label: opt} : opt));
    const model = new Gtk.StringList();
    for (const opt of normalized)
        model.append(opt.label);

    comboRow.model = model;

    const idToIndex = new Map(normalized.map((opt, index) => [opt.id, index]));
    const syncFromSettings = () => {
        const current = settings.get_string(key);
        const idx = idToIndex.get(current);
        const fallbackIdx = idToIndex.get(DEFAULT_OPTION) ?? 0;
        const targetIdx = idx !== undefined ? idx : fallbackIdx;
        if (comboRow.selected !== targetIdx)
            comboRow.selected = targetIdx;
        onSelect?.(normalized[targetIdx]?.id ?? current);
    };

    syncFromSettings();

    let updating = false;
    const selectedId = comboRow.connect('notify::selected', () => {
        if (updating)
            return;
        const chosen = normalized[comboRow.selected];
        if (!chosen)
            return;

        updating = true;
        if (settings.get_string(key) !== chosen.id)
            settings.set_string(key, chosen.id);
        onSelect?.(chosen.id);
        updating = false;
    });

    const settingsId = settings.connect(`changed::${key}`, () => {
        if (updating)
            return;
        updating = true;
        syncFromSettings();
        updating = false;
    });

    comboRow.connect('destroy', () => {
        comboRow.disconnect(selectedId);
        settings.disconnect(settingsId);
    });
}
