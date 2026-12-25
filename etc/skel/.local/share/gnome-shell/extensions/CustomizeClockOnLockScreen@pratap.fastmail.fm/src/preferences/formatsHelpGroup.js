import Adw from 'gi://Adw';
import Gtk from 'gi://Gtk';

/**
 * Create the Date/Time format documentation group for preferences pages.
 *
 * @returns {Adw.PreferencesGroup}
 */
export function createFormatsHelpGroup() {
    const hintGroup = new Adw.PreferencesGroup({title: 'Date/Time Formats Help'});

    const noteRow = new Adw.ActionRow({title: 'Note 1'});
    noteRow.add_suffix(new Gtk.Label({
        label: "Use custom format in above entry box. Custom format starts with '%', for example '%A %B %Y %T %Z', or enter your own text.",
        selectable: true,
        wrap: true,
        halign: Gtk.Align.START,
    }));
    hintGroup.add(noteRow);

    const url = 'https://docs.gtk.org/glib/method.DateTime.format.html';
    const linkButton = Gtk.LinkButton.new_with_label(url, 'Web link for valid Date/Time Format Codes');
    linkButton.set_halign(Gtk.Align.START);
    const linkRow = new Adw.ActionRow({title: 'Note 2'});
    linkRow.add_suffix(linkButton);
    hintGroup.add(linkRow);

    return hintGroup;
}
