import Clutter from 'gi://Clutter';
import GObject from 'gi://GObject';

import {
    computeStackAllocation,
    interpolateWithCenteredPrompt,
} from '../shared/layoutMath.js';

/**
 * Wraps GNOME Shell's `UnlockDialogLayout` so notifications and bottom buttons
 * retain native positioning across GNOME Shell versions while `_stack` is anchored
 * according to extension settings.
 */
export const CustomUnlockDialogLayout = GObject.registerClass(
class CustomUnlockDialogLayout extends Clutter.LayoutManager {
    _init(originalLayout, stack, notifications, settings) {
        super._init();

        this._originalLayout = originalLayout;
        this._stack = stack;
        this._notifications = notifications;
        this._settings = settings;
    }

    vfunc_get_preferred_width(container, forHeight) {
        return this._originalLayout.get_preferred_width(container, forHeight);
    }

    vfunc_get_preferred_height(container, forWidth) {
        return this._originalLayout.get_preferred_height(container, forWidth);
    }

    vfunc_allocate(container, box) {
        this._originalLayout.allocate(container, box);

        const [width, height] = box.get_size();
        const [, , natWidth] = this._stack.get_preferred_size();
        const stackWidth = Math.min(natWidth, width);
        const [, stackHeight] = this._stack.get_preferred_height(stackWidth);

        let notificationsInfo = null;
        if (this._notifications && this._notifications.visible) {
            const [, , notificationsWidth, notificationsHeight] =
                this._notifications.get_preferred_size();
            notificationsInfo = {
                visible: true,
                width: notificationsWidth,
                height: notificationsHeight,
            };
        }

        const progress = this._stack.progress ?? 0;
        const centerPrompt = this._settings.get_boolean('center-password-prompt');

        if (centerPrompt && progress >= 1)
            return;

        let targetBox = computeStackAllocation({
            width,
            height,
            stackWidth,
            stackHeight,
            position: this._settings.get_string('stack-position'),
            padX: this._settings.get_int('stack-padding-x'),
            padY: this._settings.get_int('stack-padding-y'),
            progress: centerPrompt ? 0 : progress,
            notifications: notificationsInfo,
        });

        if (!targetBox)
            return;

        if (centerPrompt && progress > 0) {
            const nativeBox = this._stack.get_allocation_box();
            targetBox = interpolateWithCenteredPrompt(targetBox, nativeBox, progress);
            if (!targetBox)
                return;
        }

        const actorBox = new Clutter.ActorBox();
        actorBox.x1 = targetBox.x1;
        actorBox.y1 = targetBox.y1;
        actorBox.x2 = targetBox.x2;
        actorBox.y2 = targetBox.y2;

        this._stack.allocate(actorBox);
    }
});
