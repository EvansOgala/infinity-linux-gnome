import GLib from 'gi://GLib';
import Gio from 'gi://Gio';

Gio._promisify(Gio.Subprocess.prototype, 'communicate_utf8_async');

const SHELL_OPERATORS = ['$', '`', '|', '>', '<', ';', '&&', '||'];

/**
 * Parse a command string into an argv array, routing shell expressions through `/bin/sh -c`.
 *
 * @param {string} command - Command line string.
 * @returns {string[]}
 */
export function buildCommandArgv(command) {
    const trimmed = command?.trim() ?? '';
    if (!trimmed)
        return [];

    if (SHELL_OPERATORS.some(op => trimmed.includes(op)))
        return ['/bin/sh', '-c', trimmed];

    try {
        const [ok, argv] = GLib.shell_parse_argv(trimmed);
        if (ok && argv.length > 0)
            return argv;
    } catch {
        // Fall back to /bin/sh if quote parsing fails
    }

    return ['/bin/sh', '-c', trimmed];
}

/**
 * Execute a shell command asynchronously and return trimmed stdout.
 *
 * @param {string} command - Command string to run.
 * @param {string | null} [input] - Optional stdin text.
 * @param {Gio.Cancellable | null} [cancellable] - Optional cancellable.
 * @returns {Promise<string>}
 */
export async function execCommunicate(command, input = null, cancellable = null) {
    const argv = buildCommandArgv(command);
    if (argv.length === 0)
        return '';

    let flags = Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_PIPE;
    if (input !== null)
        flags |= Gio.SubprocessFlags.STDIN_PIPE;

    const proc = new Gio.Subprocess({argv, flags});
    proc.init(cancellable);

    let cancelId = 0;
    if (cancellable instanceof Gio.Cancellable)
        cancelId = cancellable.connect(() => proc.force_exit());

    try {
        const [stdout, stderr] = await proc.communicate_utf8_async(input, cancellable);
        const status = proc.get_exit_status();
        if (status !== 0) {
            throw new Gio.IOErrorEnum({
                code: Gio.IOErrorEnum.FAILED,
                message: stderr ? stderr.trim() : `Command failed with exit code ${status}`,
            });
        }
        return stdout.trim();
    } finally {
        if (cancelId > 0 && cancellable)
            cancellable.disconnect(cancelId);
    }
}
