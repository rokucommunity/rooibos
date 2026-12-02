const RESULT_REGEX = /\[Rooibos Result\]: (FAIL|PASS)/;

export const APP_EXIT_FAILURE = '[rooibos] the app exited without a [Rooibos Result] line - failing the run';

/** The timer functions the guard uses. Defaults to the global ones; tests pass a fake clock. */
export interface GuardTimers {
    setTimeout: (callback: () => void, ms: number) => any;
    clearTimeout: (handle: any) => void;
}

export interface AppExitGuardOptions {
    /**
     * Milliseconds after deploy during which an `app-exit` is treated as the previously running channel
     * closing. Undefined turns the guard off, and `app-exit` is then always honoured straight away.
     */
    graceMs?: number;
    /**
     * Called when the grace window ends and an `app-exit` was held back during it and no output from the
     * new app followed it. `failure` is set when no `[Rooibos Result]` line was seen.
     */
    onDeferredExit?: (failure?: string) => void;
    timers?: GuardTimers;
}

export interface AppExitDecision {
    /** false: the `app-exit` is held back (still inside the grace window) */
    exit: boolean;
    /** set when the run must be reported as failed */
    failure?: string;
}

/** The longest delay setTimeout accepts; anything larger fires at once. */
const MAX_TIMER_MS = 2147483647;

/**
 * Checks the `--app-exit-grace` value of parsed CLI arguments.
 * @returns an error message, or undefined when the option is absent or valid
 */
export function validateAppExitGraceOption(argv: Record<string, any>): string | undefined {
    if (!('app-exit-grace' in argv)) {
        return undefined;
    }
    const value = argv['app-exit-grace'];
    if (typeof value !== 'number' || !(value >= 0)) {
        return '--app-exit-grace needs a number of milliseconds (0 or more)';
    }
    if (value > MAX_TIMER_MS) {
        return `--app-exit-grace is too large (at most ${MAX_TIMER_MS} milliseconds)`;
    }
    return undefined;
}

/**
 * Opt-in guard for the CLI: an app that exits before it printed a `[Rooibos Result]` line fails the run
 * instead of ending it with exit code 0. Without `graceMs` it does nothing.
 */
export class AppExitGuard {
    private armed: boolean;
    private resultSeen = false;
    private heldExit = false;
    private deployDone = false;
    private timer: any;
    private timers: GuardTimers;

    constructor(private options: AppExitGuardOptions = {}) {
        this.armed = options.graceMs === undefined;
        this.timers = options.timers ?? { setTimeout: setTimeout, clearTimeout: clearTimeout };
    }

    /** Call once the package has been sideloaded. Starts the grace window. */
    public deployed() {
        this.deployDone = true;
        if (this.options.graceMs === undefined) {
            return;
        }
        this.timer = this.timers.setTimeout(() => {
            this.timer = undefined;
            this.armed = true;
            //an exit held back inside the window is a real exit once the window is over
            if (this.heldExit) {
                this.heldExit = false;
                this.options.onDeferredExit?.(this.resultSeen ? undefined : APP_EXIT_FAILURE);
            }
        }, this.options.graceMs);
    }

    /** Call for every chunk of device console output. */
    public onOutput(output: string) {
        //the telnet connection is open before the deploy, so a held exit is usually the previous channel closing.
        //Output after deploy means the new app is running, so that exit was not the new app's.
        if (this.heldExit && this.deployDone) {
            this.heldExit = false;
        }
        if (RESULT_REGEX.test(output)) {
            this.resultSeen = true;
        }
    }

    /** Call when the device reports `app-exit`. */
    public onAppExit(): AppExitDecision {
        if (!this.armed) {
            this.heldExit = true;
            return { exit: false };
        }
        if (this.options.graceMs !== undefined && !this.resultSeen) {
            return { exit: true, failure: APP_EXIT_FAILURE };
        }
        return { exit: true };
    }

    /** Call when the CLI is about to exit. */
    public dispose() {
        if (this.timer) {
            this.timers.clearTimeout(this.timer);
            this.timer = undefined;
        }
    }
}
