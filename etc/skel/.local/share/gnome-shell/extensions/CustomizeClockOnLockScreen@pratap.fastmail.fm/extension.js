import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {CustomUnlockDialogLayout} from './src/extension/customUnlockDialogLayout.js';
import {ModifiedClock} from './src/extension/modifiedClock.js';

export default class CustomizeClockOnLockScreenExtension extends Extension {
    enable() {
        const primaryMonitor = Main.layoutManager.primaryMonitor;
        this._dialog = Main.screenShield?._dialog ?? null;

        if (!this._dialog || !primaryMonitor)
            return;

        this._settings = this.getSettings();
        this._originalClock = this._dialog._clock;

        const customClock = new ModifiedClock(this._settings, primaryMonitor.width);
        customClock.set_pivot_point(0.5, 0.5);

        this._dialog._stack.remove_child(this._originalClock);
        this._dialog._clock = customClock;
        if (Object.hasOwn(this._dialog._stack, '_clock'))
            this._dialog._stack._clock = customClock;
        this._dialog._stack.add_child(customClock);
        this._dialog._stack.queue_relayout();

        this._mainBox = this._dialog._stack.get_parent();
        if (this._mainBox?.layout_manager) {
            this._originalLayoutManager = this._mainBox.layout_manager;
            this._customLayoutManager = new CustomUnlockDialogLayout(
                this._originalLayoutManager,
                this._dialog._stack,
                this._dialog._notificationsBox,
                this._settings);
            this._mainBox.layout_manager = this._customLayoutManager;

            this._mainBox.connectObject('destroy', () => {
                this._customLayoutManager = null;
                this._originalLayoutManager = null;
                this._mainBox = null;
                this._dialog = null;
            }, this);

            this._settings.connectObject(
                'changed::stack-position', () => this._customLayoutManager?.layout_changed(),
                'changed::stack-padding-x', () => this._customLayoutManager?.layout_changed(),
                'changed::stack-padding-y', () => this._customLayoutManager?.layout_changed(),
                'changed::center-password-prompt', () => this._customLayoutManager?.layout_changed(),
                this);
        }
    }

    disable() {
        // unlock-dialog session-mode is used so lock-screen customizations apply only while locked.
        this._settings?.disconnectObject(this);
        this._mainBox?.disconnectObject(this);

        if (this._mainBox && this._originalLayoutManager) {
            this._mainBox.layout_manager = this._originalLayoutManager;
            this._mainBox.queue_relayout();
        }

        this._customLayoutManager = null;
        this._originalLayoutManager = null;
        this._mainBox = null;

        if (this._dialog) {
            const customClock = this._dialog._clock;
            if (customClock && customClock !== this._originalClock) {
                if (customClock.get_parent() === this._dialog._stack)
                    this._dialog._stack.remove_child(customClock);
                customClock.destroy();
            }

            if (this._originalClock && this._originalClock.get_parent() !== this._dialog._stack)
                this._dialog._stack.add_child(this._originalClock);

            this._dialog._clock = this._originalClock ?? null;
            if (this._originalClock && Object.hasOwn(this._dialog._stack, '_clock'))
                this._dialog._stack._clock = this._originalClock;
            this._dialog._stack.queue_relayout();
        }

        this._originalClock = null;
        this._dialog = null;
        this._settings = null;
    }
}
