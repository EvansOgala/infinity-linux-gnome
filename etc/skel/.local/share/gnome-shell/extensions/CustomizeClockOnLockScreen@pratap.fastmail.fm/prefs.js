import Adw from 'gi://Adw';

import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

import {CLOCK_STYLES, ELEMENT_DEFAULTS} from './src/shared/constants.js';
import {bindStringComboRow} from './src/preferences/comboHelper.js';
import {ElementPreferencesGroup} from './src/preferences/elementGroup.js';
import {createFormatsHelpGroup} from './src/preferences/formatsHelpGroup.js';
import {createPositionPage} from './src/preferences/positionPage.js';

export default class CustomizeClockExtensionPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();

        const cmdPage = new Adw.PreferencesPage({
            title: 'Cmd Output',
            icon_name: 'utilities-terminal-symbolic',
        });
        cmdPage.add(new ElementPreferencesGroup({
            title: 'Command Output as Text',
            settings,
            keyPrefix: 'command-output',
            removeKey: 'remove-command-output',
            textKey: 'command',
            textTitle: 'Enter bash command - the output will be displayed on lockscreen',
            refreshIntervalKey: 'command-refresh-interval',
            defaultFontSize: ELEMENT_DEFAULTS.commandOutput,
        }));

        const timePage = new Adw.PreferencesPage({
            title: 'Time',
            icon_name: 'preferences-system-time-symbolic',
        });
        const clockStyleGroup = new Adw.PreferencesGroup({title: 'Clock Style'});
        const styleRow = new Adw.ComboRow({
            title: 'Clock Style',
            subtitle: 'Choose text, analog hands, or a LED ring with center digits',
        });
        bindStringComboRow(styleRow, settings, 'clock-style', CLOCK_STYLES);
        clockStyleGroup.add(styleRow);
        timePage.add(clockStyleGroup);
        timePage.add(new ElementPreferencesGroup({
            title: 'Clock Time',
            settings,
            keyPrefix: 'time',
            removeKey: 'remove-time',
            textKey: 'custom-time-text',
            textTitle: 'Leave it blank for default time format',
            defaultFontSize: ELEMENT_DEFAULTS.time,
        }));
        timePage.add(createFormatsHelpGroup());

        const datePage = new Adw.PreferencesPage({
            title: 'Date',
            icon_name: 'x-office-calendar-symbolic',
        });
        datePage.add(new ElementPreferencesGroup({
            title: 'Clock Date',
            settings,
            keyPrefix: 'date',
            removeKey: 'remove-date',
            textKey: 'custom-date-text',
            textTitle: 'Leave it blank for default date format',
            defaultFontSize: ELEMENT_DEFAULTS.date,
        }));
        datePage.add(createFormatsHelpGroup());

        const hintPage = new Adw.PreferencesPage({
            title: 'Hint',
            icon_name: 'dialog-information-symbolic',
        });
        hintPage.add(new ElementPreferencesGroup({
            title: 'Unlock Hint',
            settings,
            keyPrefix: 'hint',
            removeKey: 'remove-hint',
            defaultFontSize: ELEMENT_DEFAULTS.hint,
        }));

        window.add(cmdPage);
        window.add(timePage);
        window.add(datePage);
        window.add(hintPage);
        window.add(createPositionPage(settings));

        window.set_default_size(800, 800);
    }
}
