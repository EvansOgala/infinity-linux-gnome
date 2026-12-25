import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import GObject from 'gi://GObject';
import GnomeDesktop from 'gi://GnomeDesktop';
import Shell from 'gi://Shell';
import St from 'gi://St';

import * as Config from 'resource:///org/gnome/shell/misc/config.js';
import {formatDateWithCFormatString} from 'resource:///org/gnome/shell/misc/dateUtils.js';

import {
    COMMAND_TIMEOUT_SECONDS,
    DEFAULT_OPTION,
} from '../shared/constants.js';
import {createAnalogClock} from './clocks/analogClock.js';
import {createLedClock} from './clocks/ledClock.js';
import {execCommunicate} from './utils/commandRunner.js';

const HINT_TIMEOUT_SECONDS = 4;
const CROSSFADE_TIME_MS = 300;
const SHELL_VERSION = parseInt(Config.PACKAGE_VERSION.split('.')[0], 10);

/**
 * Custom lock-screen clock widget replacing GNOME Shell's `UnlockDialogClock`.
 */
export const ModifiedClock = GObject.registerClass(
class ModifiedClock extends St.BoxLayout {
    _init(settings, maxWidth) {
        const initProps = {
            style_class: 'unlock-dialog-clock',
            y_align: Clutter.ActorAlign.CENTER,
        };

        if (SHELL_VERSION >= 48)
            initProps.orientation = Clutter.Orientation.VERTICAL;
        else
            initProps.vertical = true;

        super._init(initProps);

        this._settings = settings;
        this._maxWidth = maxWidth;
        this._authHint = null;
        this._currentTimeText = '';
        this._clockFaceWidget = null;
        this._commandCancellable = null;
        this._commandRefreshId = null;
        this._commandTimeoutId = null;

        this._commandOutput = this._createStyledLabel('unlock-dialog-clock-date', true);
        this._time = this._createStyledLabel('unlock-dialog-clock-time', true);
        this._date = this._createStyledLabel('unlock-dialog-clock-date', true);
        this._hint = this._createStyledLabel('unlock-dialog-clock-hint', true, {opacity: 0});

        this._applyAllStyles();
        this._rebuildChildren();

        this._wallClock = new GnomeDesktop.WallClock({time_only: true});
        this._wallClockConnectId = this._wallClock.connect('notify::clock', () => this._updateClock());

        const backend = SHELL_VERSION >= 48
            ? this.get_context().get_backend()
            : Clutter.get_default_backend();
        this._seat = backend.get_default_seat();
        this._seat.connectObject('notify::touch-mode', () => this._updateHint(), this);

        this._monitorManager = global.backend.get_monitor_manager();
        this._monitorManager.connectObject('power-save-mode-changed', () => {
            this._hint.opacity = 0;
            if (this._commandRefreshId)
                this._createCommandText();
        }, this);

        this._idleMonitor = global.backend.get_core_idle_monitor();
        this._idleWatchId = this._idleMonitor.add_idle_watch(HINT_TIMEOUT_SECONDS * 1000, () => {
            this._hint.ease({
                opacity: 255,
                duration: CROSSFADE_TIME_MS,
            });
        });

        this._clockTickId = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 1, () => {
            this._updateClock();
            return GLib.SOURCE_CONTINUE;
        });

        this._settings.connectObject(
            'changed', (_settings, key) => this._onSettingChanged(key),
            this);

        this._updateClock();
        this._updateHint();

        this.connect('destroy', () => this._onDestroy());
    }

    _createStyledLabel(styleClass, wrap, extraProps = {}) {
        const label = new St.Label({
            style_class: styleClass,
            x_align: Clutter.ActorAlign.CENTER,
            ...extraProps,
        });
        if (wrap)
            label.clutter_text.set_line_wrap(true);
        return label;
    }

    _buildLabelCss(keyPrefix, includeAlignment) {
        const color = this._settings.get_string(`${keyPrefix}-font-color`);
        const size = this._settings.get_int(`${keyPrefix}-font-size`);
        const family = this._settings.get_string(`${keyPrefix}-font-family`);
        const weight = this._settings.get_string(`${keyPrefix}-font-weight`);
        const style = this._settings.get_string(`${keyPrefix}-font-style`);

        const parts = [];
        if (color)
            parts.push(`color: ${color};`);
        if (size)
            parts.push(`font-size: ${size}px;`);
        if (family !== DEFAULT_OPTION)
            parts.push(`font-family: "${family}", sans-serif;`);
        if (weight !== DEFAULT_OPTION)
            parts.push(`font-weight: ${weight};`);
        if (style !== DEFAULT_OPTION)
            parts.push(`font-style: ${style};`);

        if (keyPrefix === 'hint')
            parts.push('margin-top: 0;');

        if (includeAlignment) {
            parts.push('text-align: center;');
            parts.push(`max-width: ${this._maxWidth}px;`);
        }

        return parts.join('\n');
    }

    _applyAllStyles() {
        const spacing = this._settings.get_int('clock-spacing');
        this.set_style(`spacing: ${spacing}px;`);

        this._commandOutput.set_style(this._buildLabelCss('command-output', true));
        this._time.set_style(this._buildLabelCss('time', true));
        this._date.set_style(this._buildLabelCss('date', true));
        this._hint.set_style(this._buildLabelCss('hint', true));
    }

    _rebuildChildren() {
        for (const child of [this._commandOutput, this._time, this._date, this._hint]) {
            if (child.get_parent() === this)
                this.remove_child(child);
        }

        if (this._clockFaceWidget) {
            if (this._clockFaceWidget.get_parent() === this)
                this.remove_child(this._clockFaceWidget);
            this._clockFaceWidget.destroy();
            this._clockFaceWidget = null;
        }

        const removeCommandOutput = this._settings.get_boolean('remove-command-output');
        const command = this._settings.get_string('command');
        const removeTime = this._settings.get_boolean('remove-time');
        const removeDate = this._settings.get_boolean('remove-date');
        const removeHint = this._settings.get_boolean('remove-hint');

        this._clockStyle = this._settings.get_string('clock-style');
        const timeFontSize = this._settings.get_int('time-font-size');

        if (!removeCommandOutput && command) {
            this.add_child(this._commandOutput);
            this._createCommandText({cancelInFlight: true});
        }
        this._syncCommandRefreshTimer();

        if (!removeTime) {
            if (this._clockStyle === 'analog') {
                this._clockFaceWidget = createAnalogClock(this._settings, timeFontSize);
                this.add_child(this._clockFaceWidget);
            } else if (this._clockStyle === 'led') {
                this._clockFaceWidget = createLedClock(
                    this._settings,
                    timeFontSize,
                    () => this._currentTimeText || this._wallClock?.clock?.trim() || ''
                );
                this.add_child(this._clockFaceWidget);
            } else {
                this.add_child(this._time);
            }
        }

        if (!removeDate)
            this.add_child(this._date);

        if (!removeHint)
            this.add_child(this._hint);
    }

    _onSettingChanged(key) {
        if (
            key === 'stack-position' ||
            key === 'stack-padding-x' ||
            key === 'stack-padding-y' ||
            key === 'center-password-prompt'
        )
            return;

        this._applyAllStyles();

        const structuralKeys = new Set([
            'clock-style',
            'time-font-size',
            'remove-command-output',
            'remove-time',
            'remove-date',
            'remove-hint',
            'command',
        ]);

        if (structuralKeys.has(key))
            this._rebuildChildren();
        else if (key === 'command-refresh-interval')
            this._syncCommandRefreshTimer();

        this._updateClock();
    }

    _clearCommandRefreshTimer() {
        if (this._commandRefreshId) {
            GLib.source_remove(this._commandRefreshId);
            this._commandRefreshId = null;
        }
    }

    _syncCommandRefreshTimer() {
        this._clearCommandRefreshTimer();

        const removeCommandOutput = this._settings.get_boolean('remove-command-output');
        const command = this._settings.get_string('command');
        const interval = this._settings.get_int('command-refresh-interval');

        if (removeCommandOutput || !command || interval <= 0)
            return;

        this._commandRefreshId = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, interval, () => {
            this._createCommandText();
            return GLib.SOURCE_CONTINUE;
        });
    }

    _clearCommandTimeout() {
        if (this._commandTimeoutId) {
            GLib.source_remove(this._commandTimeoutId);
            this._commandTimeoutId = null;
        }
    }

    async _createCommandText({cancelInFlight = false} = {}) {
        if (this._commandCancellable) {
            if (!cancelInFlight)
                return;
            this._commandCancellable.cancel();
            this._commandCancellable = null;
            this._clearCommandTimeout();
        }

        const cancellable = new Gio.Cancellable();
        this._commandCancellable = cancellable;
        this._commandTimeoutId = GLib.timeout_add_seconds(
            GLib.PRIORITY_DEFAULT,
            COMMAND_TIMEOUT_SECONDS,
            () => {
                this._commandTimeoutId = null;
                cancellable.cancel();
                return GLib.SOURCE_REMOVE;
            }
        );

        try {
            const command = this._settings.get_string('command');
            const text = await execCommunicate(command, null, cancellable);
            if (!cancellable.is_cancelled() && this._commandOutput.text !== text)
                this._commandOutput.text = text;
        } catch (e) {
            if (!cancellable.is_cancelled()) {
                console.error(`CustomizeClockOnLockScreen: command failed: ${e.message}`);
                const errorText = 'Command execution failed';
                if (this._commandOutput.text !== errorText)
                    this._commandOutput.text = errorText;
            }
        } finally {
            if (this._commandCancellable === cancellable) {
                this._commandCancellable = null;
                this._clearCommandTimeout();
            }
        }
    }

    _updateClock() {
        const date = new Date();
        const customTimeText = this._settings.get_string('custom-time-text');
        const customDateText = this._settings.get_string('custom-date-text');

        let timeText;
        if (customTimeText?.startsWith('%')) {
            const format = Shell.util_translate_time_string(customTimeText);
            timeText = formatDateWithCFormatString(date, format);
        } else if (customTimeText) {
            timeText = customTimeText;
        } else {
            timeText = this._wallClock.clock.trim();
        }
        this._currentTimeText = timeText;

        if (this._clockStyle === 'analog' || this._clockStyle === 'led')
            this._clockFaceWidget?.queue_repaint();
        else
            this._time.text = timeText;

        if (customDateText?.startsWith('%')) {
            const format = Shell.util_translate_time_string(customDateText);
            this._date.text = formatDateWithCFormatString(date, format);
        } else if (customDateText) {
            this._date.text = customDateText;
        } else {
            const dateFormat = Shell.util_translate_time_string('%A %B %-d');
            this._date.text = formatDateWithCFormatString(date, dateFormat);
        }
    }

    /**
     * Update the unlock hint when the active authentication mechanism changes.
     * Required by GNOME Shell's `UnlockDialog._selectAuthMechanism()`.
     *
     * @param {string | undefined} hint - Mechanism hint text.
     */
    selectAuthHint(hint) {
        this._authHint = hint ?? null;
        this._updateHint();
    }

    _updateHint() {
        if (this._authHint)
            this._hint.text = this._authHint;
        else if (this._seat.touch_mode)
            this._hint.text = 'Swipe up to unlock';
        else
            this._hint.text = 'Click or press a key to unlock';
    }

    _onDestroy() {
        this._clearCommandRefreshTimer();
        this._clearCommandTimeout();

        if (this._commandCancellable) {
            this._commandCancellable.cancel();
            this._commandCancellable = null;
        }

        if (this._idleWatchId) {
            this._idleMonitor.remove_watch(this._idleWatchId);
            this._idleWatchId = 0;
        }

        if (this._clockTickId) {
            GLib.source_remove(this._clockTickId);
            this._clockTickId = null;
        }

        if (this._wallClockConnectId && this._wallClock) {
            this._wallClock.disconnect(this._wallClockConnectId);
            this._wallClockConnectId = 0;
        }
        this._wallClock = null;

        this._seat?.disconnectObject(this);
        this._monitorManager?.disconnectObject(this);
        this._settings?.disconnectObject(this);

        // Ensure labels not currently attached as children are cleaned up too
        for (const label of [this._commandOutput, this._time, this._date, this._hint]) {
            if (label && label.get_parent() !== this)
                label.destroy();
        }
    }
});
