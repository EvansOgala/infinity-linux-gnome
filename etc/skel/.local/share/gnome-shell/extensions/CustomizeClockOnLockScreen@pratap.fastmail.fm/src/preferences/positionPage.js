import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';

import {
    DEFAULT_CLOCK_SPACING,
    DEFAULT_STACK_PADDING,
    MAX_CLOCK_SPACING,
    MAX_STACK_PADDING,
    STACK_POSITIONS,
} from '../shared/constants.js';
import {bindStringComboRow} from './comboHelper.js';

function createPixelSpinRow({settings, key, title, subtitle, upper, step, page, defaultValue}) {
    const adjustment = new Gtk.Adjustment({
        lower: 0,
        upper,
        step_increment: step,
        page_increment: page,
        value: settings.get_int(key),
    });

    const spinRow = new Adw.SpinRow({
        title,
        subtitle,
        adjustment,
        wrap: false,
    });
    settings.bind(key, spinRow, 'value', Gio.SettingsBindFlags.DEFAULT);

    const resetButton = new Gtk.Button({
        label: 'Reset',
        valign: Gtk.Align.CENTER,
    });
    resetButton.connect('clicked', () => {
        settings.set_int(key, defaultValue);
    });
    spinRow.add_suffix(resetButton);

    return spinRow;
}

/**
 * Create the PreferencesPage for configuring lock-screen stack position and edge padding.
 *
 * @param {Gio.Settings} settings - Extension settings.
 * @returns {Adw.PreferencesPage}
 */
export function createPositionPage(settings) {
    const positionPage = new Adw.PreferencesPage({
        title: 'Position',
        icon_name: 'view-grid-symbolic',
    });

    const positionGroup = new Adw.PreferencesGroup({
        title: 'Stack Position',
        description: 'Choose where the clock and unlock prompt appear on the lock screen',
    });

    const positionRow = new Adw.ComboRow({
        title: 'Position',
        subtitle: 'Anchor position on the primary monitor',
    });

    const horizRow = createPixelSpinRow({
        settings,
        key: 'stack-padding-x',
        title: 'Horizontal Padding',
        subtitle: 'Distance in pixels from the left or right edge',
        upper: MAX_STACK_PADDING,
        step: 4,
        page: 20,
        defaultValue: DEFAULT_STACK_PADDING,
    });
    const vertRow = createPixelSpinRow({
        settings,
        key: 'stack-padding-y',
        title: 'Vertical Padding',
        subtitle: 'Distance in pixels from the top or bottom edge',
        upper: MAX_STACK_PADDING,
        step: 4,
        page: 20,
        defaultValue: DEFAULT_STACK_PADDING,
    });

    const updateSensitivity = selectedId => {
        horizRow.sensitive = selectedId.endsWith('-left') || selectedId.endsWith('-right');
        vertRow.sensitive = selectedId.startsWith('top-') || selectedId.startsWith('bottom-');
    };

    bindStringComboRow(positionRow, settings, 'stack-position', STACK_POSITIONS, updateSensitivity);

    const centerPromptRow = new Adw.SwitchRow({
        title: 'Keep Password Prompt Centered',
        subtitle: 'Keep the unlock password prompt centered while positioning only the clock',
    });
    settings.bind('center-password-prompt', centerPromptRow, 'active', Gio.SettingsBindFlags.DEFAULT);

    positionGroup.add(positionRow);
    positionGroup.add(horizRow);
    positionGroup.add(vertRow);
    positionGroup.add(centerPromptRow);
    positionPage.add(positionGroup);

    const spacingGroup = new Adw.PreferencesGroup({
        title: 'Spacing',
        description: 'Control vertical spacing between clock elements',
    });
    spacingGroup.add(createPixelSpinRow({
        settings,
        key: 'clock-spacing',
        title: 'Element Spacing',
        subtitle: 'Vertical gap in pixels between command output, time, date, and hint',
        upper: MAX_CLOCK_SPACING,
        step: 2,
        page: 8,
        defaultValue: DEFAULT_CLOCK_SPACING,
    }));
    positionPage.add(spacingGroup);

    return positionPage;
}
