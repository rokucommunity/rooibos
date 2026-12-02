/** The timer functions the continuer uses. Defaults to the global ones; tests pass a fake clock. */
export interface ContinuerTimers {
    setTimeout: (callback: () => void, ms: number) => any;
    clearTimeout: (handle: any) => void;
}

export interface RuntimeErrorContinuerOptions {
    /** Off by default: a runtime error then ends the run straight away, as it always has. */
    enabled?: boolean;
    /** Sends `c` at the debugger prompt. */
    sendContinue: () => Promise<unknown>;
    /** Called once with a message when the device did not continue and the run must end. */
    onGiveUp: (message: string) => void;
    /** How long to wait for real output after a continue before giving up. Defaults to 5000. */
    waitMs?: number;
    timers?: ContinuerTimers;
}

const PROMPT_REGEX = /Brightscript Debugger>|can't continue/i;

/**
 * Opt-in behaviour for the CLI: after a device runtime error, send `c` at the debugger prompt instead of
 * ending the run. This is bounded: if the device does not produce any further output, or says it cannot
 * continue, `onGiveUp` is called so the run still ends with a clear message. Whether a faulted thread can
 * be resumed at all is up to the device, so giving up is an expected outcome.
 */
export class RuntimeErrorContinuer {
    private timer: any;
    private timers: ContinuerTimers;
    /** A runtime error happened and the run has not been seen going on yet. */
    private waiting = false;
    /** The continue was written to the debugger. Output before that cannot be a reaction to it. */
    private continueSent = false;
    /** A debugger prompt was seen since the runtime error, i.e. the dump is over and the app is waiting at it */
    private promptSeen = false;

    constructor(private options: RuntimeErrorContinuerOptions) {
        this.timers = options.timers ?? { setTimeout: setTimeout, clearTimeout: clearTimeout };
    }

    /**
     * Call on a device runtime error.
     * @returns true when a continue was sent and the run goes on, false when the CLI should end the run now.
     */
    public onRuntimeError(): boolean {
        if (!this.options.enabled) {
            return false;
        }
        this.clear();
        this.waiting = true;
        this.continueSent = false;
        this.promptSeen = false;
        this.timer = this.timers.setTimeout(() => {
            this.timer = undefined;
            this.giveUp('the app did not continue after the runtime error');
        }, this.options.waitMs ?? 5000);
        Promise.resolve().then(() => this.options.sendContinue()).then(() => {
            this.continueSent = true;
        }, e => {
            this.giveUp(`could not send continue after the runtime error (${e?.message ?? e})`);
        });
        return true;
    }

    /**
     * Call for every chunk of device console output. The app is taken to have gone on once, after the
     * continue was sent and the debugger prompt was seen, it prints something other than blank space or the
     * echo of the continue. Output before that (the rest of the crash dump, the blank line before the prompt)
     * says nothing about whether the app resumed.
     */
    public onOutput(output: string) {
        if (!this.waiting) {
            return;
        }
        if (PROMPT_REGEX.test(output)) {
            this.promptSeen = true;
            return;
        }
        if (this.promptSeen && this.continueSent && !/^\s*c?\s*$/.test(output)) {
            this.waiting = false;
            this.clear();
        }
    }

    /** Call when the debugger says it can't continue. */
    public onCannotContinue() {
        if (this.waiting) {
            this.giveUp('the debugger cannot continue after the runtime error');
        }
    }

    /** Call when the CLI is about to exit. */
    public dispose() {
        this.waiting = false;
        this.clear();
    }

    private giveUp(reason: string) {
        //report once per runtime error, whichever of the bounds trips first
        if (!this.waiting) {
            return;
        }
        this.waiting = false;
        this.clear();
        this.options.onGiveUp(`[rooibos] --continue-on-runtime-error: ${reason} - failing the run`);
    }

    private clear() {
        if (this.timer) {
            this.timers.clearTimeout(this.timer);
            this.timer = undefined;
        }
    }
}
