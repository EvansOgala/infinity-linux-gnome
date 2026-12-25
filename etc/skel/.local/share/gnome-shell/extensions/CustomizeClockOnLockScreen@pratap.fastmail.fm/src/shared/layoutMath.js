import {
    AUTH_PROMPT_VERTICAL_CENTER_OFFSET,
    VALID_STACK_POSITIONS,
} from './constants.js';

/**
 * Parse a stack position identifier into vertical and horizontal alignment tokens.
 *
 * @param {string} position - Position ID such as `'top-left'` or `'center'`.
 * @returns {[string, string]} `[vAlign, hAlign]`
 */
export function parseStackPosition(position) {
    if (!VALID_STACK_POSITIONS.has(position) || position === 'center')
        return ['center', 'center'];

    return position.split('-');
}

/**
 * Compute the `[x1, y1, x2, y2]` allocation box for `UnlockStack` within the primary monitor.
 * Returns `null` when position is `'center'` so GNOME Shell's default layout is preserved unchanged.
 *
 * @param {object} params
 * @param {number} params.width - Container width.
 * @param {number} params.height - Container height.
 * @param {number} params.stackWidth - Preferred stack width.
 * @param {number} params.stackHeight - Preferred stack height.
 * @param {string} params.position - Configured stack position ID.
 * @param {number} params.padX - Horizontal edge padding in pixels.
 * @param {number} params.padY - Vertical edge padding in pixels.
 * @param {number} [params.progress=0] - Unlock transition progress `[0, 1]`.
 * @param {{visible: boolean, width: number, height: number} | null} [params.notifications=null]
 * @returns {{x1: number, y1: number, x2: number, y2: number} | null}
 */
export function computeStackAllocation({
    width,
    height,
    stackWidth,
    stackHeight,
    position,
    padX,
    padY,
    progress = 0,
    notifications = null,
}) {
    const [vAlign, hAlign] = parseStackPosition(position);
    if (vAlign === 'center' && hAlign === 'center')
        return null;

    let stackX;
    if (hAlign === 'left')
        stackX = padX;
    else if (hAlign === 'right')
        stackX = width - stackWidth - padX;
    else
        stackX = Math.floor((width - stackWidth) / 2.0);

    stackX = Math.max(0, Math.min(Math.floor(stackX), Math.max(0, width - stackWidth)));

    let maxNotificationsHeight = 0;
    let overlapsNotifications = false;
    if (notifications && notifications.visible) {
        const tenthOfHeight = height / 10.0;
        maxNotificationsHeight = Math.min(
            notifications.height,
            Math.max(0, height - tenthOfHeight - stackHeight)
        );

        const notifX1 = Math.floor((width - notifications.width) / 2.0);
        overlapsNotifications =
            stackX < notifX1 + notifications.width &&
            stackX + stackWidth > notifX1;
    }

    let stackY;
    if (vAlign === 'top') {
        stackY = padY;
    } else if (vAlign === 'bottom') {
        stackY = height - stackHeight - padY;
        if (overlapsNotifications)
            stackY = Math.min(stackY, height - stackHeight - maxNotificationsHeight);
    } else {
        const offsetY = AUTH_PROMPT_VERTICAL_CENTER_OFFSET * progress;
        stackY = Math.floor((height - stackHeight) / 2.0) + offsetY;
        if (overlapsNotifications)
            stackY = Math.min(stackY, height - stackHeight - maxNotificationsHeight);
    }

    stackY = Math.max(0, Math.min(Math.floor(stackY), Math.max(0, height - stackHeight)));

    return {
        x1: stackX,
        y1: stackY,
        x2: stackX + stackWidth,
        y2: stackY + stackHeight,
    };
}

/**
 * Linearly interpolate between a custom clock box (`progress = 0`) and a native
 * centered box (`progress = 1`) while preserving `(stackWidth, stackHeight)`.
 *
 * @param {{x1: number, y1: number, x2: number, y2: number}} customBox
 * @param {{x1: number, y1: number, x2: number, y2: number}} nativeBox
 * @param {number} progress - Transition progress `[0, 1]`.
 * @returns {{x1: number, y1: number, x2: number, y2: number} | null}
 */
export function interpolateWithCenteredPrompt(customBox, nativeBox, progress) {
    const t = Math.max(0, Math.min(1, progress));
    if (t >= 1)
        return null;

    if (t <= 0)
        return customBox;

    const stackWidth = customBox.x2 - customBox.x1;
    const stackHeight = customBox.y2 - customBox.y1;
    const nativeWidth = nativeBox.x2 - nativeBox.x1;
    const centeredX1 = nativeBox.x1 + Math.floor((nativeWidth - stackWidth) / 2.0);
    const centeredY1 = nativeBox.y1;

    const x1 = Math.round(customBox.x1 + (centeredX1 - customBox.x1) * t);
    const y1 = Math.round(customBox.y1 + (centeredY1 - customBox.y1) * t);

    return {
        x1,
        y1,
        x2: x1 + stackWidth,
        y2: y1 + stackHeight,
    };
}
