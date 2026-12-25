export const DEFAULT_OPTION = 'Default';

export const CLOCK_STYLES = [
    {id: 'digital', label: 'Digital (Text)'},
    {id: 'analog', label: 'Analog (Hands with seconds)'},
    {id: 'led', label: 'LED Ring (Digital core)'},
];

export const STACK_POSITIONS = [
    {id: 'top-left', label: 'Top Left'},
    {id: 'top-center', label: 'Top Center'},
    {id: 'top-right', label: 'Top Right'},
    {id: 'center-left', label: 'Center Left'},
    {id: 'center', label: 'Center (Default)'},
    {id: 'center-right', label: 'Center Right'},
    {id: 'bottom-left', label: 'Bottom Left'},
    {id: 'bottom-center', label: 'Bottom Center'},
    {id: 'bottom-right', label: 'Bottom Right'},
];

export const VALID_STACK_POSITIONS = new Set(STACK_POSITIONS.map(pos => pos.id));

export const DEFAULT_STACK_PADDING = 48;
export const MAX_STACK_PADDING = 500;
export const DEFAULT_CLOCK_SPACING = 16;
export const MAX_CLOCK_SPACING = 100;
export const DEFAULT_COMMAND_REFRESH_INTERVAL = 0;
export const MAX_COMMAND_REFRESH_INTERVAL = 3600;
export const COMMAND_TIMEOUT_SECONDS = 15;
export const AUTH_PROMPT_VERTICAL_CENTER_OFFSET = 50;

export const FONT_SIZE_MIN = 20;
export const FONT_SIZE_MAX = 96;

export const FONT_WEIGHTS = ['100', '200', '300', '400', '500', '600', '700', '800', '900'];
export const FONT_STYLES = ['normal', 'italic', 'oblique'];

export const ELEMENT_DEFAULTS = {
    commandOutput: 48,
    time: 96,
    date: 28,
    hint: 20,
};
