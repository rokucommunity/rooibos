import { expect } from 'chai';
import { RuntimeErrorContinuer } from './RuntimeErrorContinuer';

/** A manual clock: timers only fire when the test advances it. */
class FakeClock {
    private now = 0;
    private nextId = 1;
    private pending = new Map<number, { at: number; callback: () => void }>();

    public timers = {
        setTimeout: (callback: () => void, ms: number) => {
            const id = this.nextId++;
            this.pending.set(id, { at: this.now + ms, callback: callback });
            return id;
        },
        clearTimeout: (id: number) => {
            this.pending.delete(id);
        }
    };

    public tick(ms: number) {
        const target = this.now + ms;
        for (;;) {
            const due = [...this.pending.entries()].filter(([, t]) => t.at <= target).sort((a, b) => a[1].at - b[1].at)[0];
            if (!due) {
                break;
            }
            this.pending.delete(due[0]);
            this.now = due[1].at;
            due[1].callback();
        }
        this.now = target;
    }
}

function flush() {
    return new Promise<void>((resolve) => {
        setImmediate(resolve);
    });
}

describe('RuntimeErrorContinuer', () => {
    let clock: FakeClock;
    let sent: number;
    let giveUps: string[];

    function make(options: { enabled?: boolean; sendContinue?: () => Promise<unknown> } = {}) {
        return new RuntimeErrorContinuer({
            enabled: options.enabled,
            sendContinue: options.sendContinue ?? (() => {
                sent++;
                return Promise.resolve('');
            }),
            onGiveUp: (message) => giveUps.push(message),
            waitMs: 5000,
            timers: clock.timers
        });
    }

    beforeEach(() => {
        clock = new FakeClock();
        sent = 0;
        giveUps = [];
    });

    it('does nothing when the flag is off (default behaviour)', async () => {
        const continuer = make();
        expect(continuer.onRuntimeError()).to.be.false;
        await Promise.resolve();
        clock.tick(60000);
        expect(sent).to.equal(0);
        expect(giveUps).to.eql([]);
    });

    it('sends a continue when the flag is on', async () => {
        const continuer = make({ enabled: true });
        expect(continuer.onRuntimeError()).to.be.true;
        await flush();
        expect(sent).to.equal(1);
    });

    it('stops waiting once the app prints something other than the debugger prompt', async () => {
        const continuer = make({ enabled: true });
        continuer.onRuntimeError();
        await flush();
        continuer.onOutput('Brightscript Debugger> ');
        continuer.onOutput('[Rooibos Result]: FAIL');
        clock.tick(60000);
        expect(giveUps).to.eql([]);
    });

    it('gives up with a clear message when the app stays at the debugger prompt', async () => {
        const continuer = make({ enabled: true });
        continuer.onRuntimeError();
        await flush();
        continuer.onOutput('Brightscript Debugger> ');
        clock.tick(4999);
        expect(giveUps).to.eql([]);
        clock.tick(1);
        expect(giveUps).to.eql(['[rooibos] --continue-on-runtime-error: the app did not continue after the runtime error - failing the run']);
    });

    it('gives up straight away when the debugger cannot continue', () => {
        const continuer = make({ enabled: true });
        continuer.onRuntimeError();
        continuer.onCannotContinue();
        expect(giveUps).to.eql(['[rooibos] --continue-on-runtime-error: the debugger cannot continue after the runtime error - failing the run']);
        clock.tick(60000);
        expect(giveUps.length).to.equal(1);
    });

    it('gives up when sending the continue fails', async () => {
        const continuer = make({ enabled: true, sendContinue: () => Promise.reject(new Error('socket closed')) });
        continuer.onRuntimeError();
        await flush();
        expect(giveUps).to.eql(['[rooibos] --continue-on-runtime-error: could not send continue after the runtime error (socket closed) - failing the run']);
    });

    it('is not fooled by blank space or the echo of the continue arriving after it was sent', async () => {
        const continuer = make({ enabled: true });
        continuer.onRuntimeError();
        await flush();
        continuer.onOutput('\r\n');
        continuer.onOutput('Brightscript Debugger> c\r\n');
        continuer.onOutput('c\r\n');
        clock.tick(5000);
        expect(giveUps.length).to.equal(1);
    });

    it('does not take output after the continue for a resume before the prompt was seen', async () => {
        const continuer = make({ enabled: true });
        continuer.onRuntimeError();
        await flush();
        continuer.onOutput('Local Variables:\n');
        clock.tick(5000);
        expect(giveUps.length).to.equal(1);
    });

    it('is not fooled by the rest of the crash dump arriving before the continue was sent (then cannot-continue)', () => {
        const continuer = make({ enabled: true });
        continuer.onRuntimeError();
        continuer.onOutput('Backtrace:\n#0  Function main() As Void\nLocal Variables:\n');
        continuer.onCannotContinue();
        expect(giveUps.length).to.equal(1);
        clock.tick(60000);
        expect(giveUps.length).to.equal(1);
    });

    it('is not fooled by the rest of the crash dump arriving before the continue was sent (then the bound)', () => {
        const continuer = make({ enabled: true });
        continuer.onRuntimeError();
        continuer.onOutput('Backtrace:\n#0  Function main() As Void\n');
        clock.tick(5000);
        expect(giveUps.length).to.equal(1);
        continuer.onCannotContinue();
        expect(giveUps.length).to.equal(1);
    });

    it('ignores cannot-continue once the app was seen going on', async () => {
        const continuer = make({ enabled: true });
        continuer.onRuntimeError();
        await flush();
        continuer.onOutput('Brightscript Debugger> c\r\n');
        continuer.onOutput('some output');
        continuer.onCannotContinue();
        expect(giveUps).to.eql([]);
    });

    it('handles a second runtime error after the run went on', async () => {
        const continuer = make({ enabled: true });
        continuer.onRuntimeError();
        await flush();
        continuer.onOutput('Brightscript Debugger> c\r\n');
        continuer.onOutput('[Rooibos] next suite');
        continuer.onRuntimeError();
        await flush();
        clock.tick(5000);
        expect(giveUps.length).to.equal(1);
    });

    it('ignores cannot-continue when no continue is pending', () => {
        const continuer = make({ enabled: true });
        continuer.onCannotContinue();
        expect(giveUps).to.eql([]);
    });

    it('does not give up after dispose', () => {
        const continuer = make({ enabled: true });
        continuer.onRuntimeError();
        continuer.dispose();
        clock.tick(60000);
        expect(giveUps).to.eql([]);
    });
});
