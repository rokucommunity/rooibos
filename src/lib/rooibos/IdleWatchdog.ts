/** The timer functions the watchdog uses. Defaults to the global ones; tests pass a fake clock. */
export interface WatchdogTimers {
    setTimeout: (callback: () => void, ms: number) => any;
    clearTimeout: (handle: any) => void;
}

export interface IdleWatchdogOptions {
    /** Seconds without device console output after which the run is considered stalled. Undefined or 0 turns the watchdog off. */
    timeoutSec?: number;
    /** Called once with the message to print when the device has been silent for too long. */
    onIdle: (message: string) => void;
    timers?: WatchdogTimers;
}

/** The longest delay setTimeout accepts; anything larger fires at once. */
const MAX_TIMER_MS = 2147483647;

/**
 * Checks the `--idle-timeout` value of parsed CLI arguments.
 * @returns an error message, or undefined when the option is absent or valid
 */
export function validateIdleTimeoutOption(argv: Record<string, any>): string | undefined {
    if (!('idle-timeout' in argv)) {
        return undefined;
    }
    const value = argv['idle-timeout'];
    if (typeof value !== 'number' || !(value > 0)) {
        return '--idle-timeout needs a number of seconds greater than 0';
    }
    if (value * 1000 > MAX_TIMER_MS) {
        return `--idle-timeout is too large (at most ${Math.floor(MAX_TIMER_MS / 1000)} seconds)`;
    }
    return undefined;
}

/**
 * Opt-in watchdog for the CLI: if the device prints nothing for `timeoutSec` seconds after deploy,
 * `onIdle` is called so the run can end instead of waiting for ever. Without a timeout it does nothing.
 */
export class IdleWatchdog {
    private timer: any;
    private started = false;
    private timers: WatchdogTimers;

    constructor(private options: IdleWatchdogOptions) {
        this.timers = options.timers ?? { setTimeout: setTimeout, clearTimeout: clearTimeout };
    }

    private get enabled() {
        return !!this.options.timeoutSec && this.options.timeoutSec > 0;
    }

    /** Call once the package has been sideloaded. Starts the countdown. */
    public start() {
        this.started = true;
        this.reset();
    }

    /** Call for every chunk of device console output. */
    public onOutput() {
        this.reset();
    }

    /** Call when the CLI is about to exit. */
    public dispose() {
        this.started = false;
        this.clear();
    }

    private reset() {
        if (!this.enabled || !this.started) {
            return;
        }
        this.clear();
        const seconds = this.options.timeoutSec;
        this.timer = this.timers.setTimeout(() => {
            this.timer = undefined;
            this.options.onIdle(`[rooibos] no device output for ${seconds} seconds - the run is stalled, failing the run`);
        }, seconds * 1000);
    }

    private clear() {
        if (this.timer) {
            this.timers.clearTimeout(this.timer);
            this.timer = undefined;
        }
    }
}
