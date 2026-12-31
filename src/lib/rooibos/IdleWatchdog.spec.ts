import { expect } from 'chai';
import { IdleWatchdog, validateIdleTimeoutOption } from './IdleWatchdog';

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

function spy() {
    const fn = (...args: any[]) => {
        fn.calls.push(args);
    };
    fn.calls = [] as any[][];
    return fn;
}

describe('IdleWatchdog', () => {
    let clock: FakeClock;

    beforeEach(() => {
        clock = new FakeClock();
    });

    it('never fires when no timeout is given (default behaviour)', () => {
        const onIdle = spy();
        const watchdog = new IdleWatchdog({ onIdle: onIdle, timers: clock.timers });
        watchdog.start();
        clock.tick(24 * 3600 * 1000);
        expect(onIdle.calls).to.eql([]);
    });

    it('never fires for a timeout of 0', () => {
        const onIdle = spy();
        const watchdog = new IdleWatchdog({ timeoutSec: 0, onIdle: onIdle, timers: clock.timers });
        watchdog.start();
        clock.tick(24 * 3600 * 1000);
        expect(onIdle.calls).to.eql([]);
    });

    it('fires with a clear message after the device has been silent for the timeout', () => {
        const onIdle = spy();
        const watchdog = new IdleWatchdog({ timeoutSec: 30, onIdle: onIdle, timers: clock.timers });
        watchdog.start();
        clock.tick(29999);
        expect(onIdle.calls).to.eql([]);
        clock.tick(1);
        expect(onIdle.calls).to.eql([['[rooibos] no device output for 30 seconds - the run is stalled, failing the run']]);
    });

    it('is pushed back by every chunk of output', () => {
        const onIdle = spy();
        const watchdog = new IdleWatchdog({ timeoutSec: 10, onIdle: onIdle, timers: clock.timers });
        watchdog.start();
        for (let i = 0; i < 5; i++) {
            clock.tick(9000);
            watchdog.onOutput();
        }
        expect(onIdle.calls).to.eql([]);
        clock.tick(10000);
        expect(onIdle.calls.length).to.equal(1);
    });

    it('does not start counting before deploy', () => {
        const onIdle = spy();
        const watchdog = new IdleWatchdog({ timeoutSec: 10, onIdle: onIdle, timers: clock.timers });
        watchdog.onOutput();
        clock.tick(60000);
        expect(onIdle.calls).to.eql([]);
    });

    it('fires only once', () => {
        const onIdle = spy();
        const watchdog = new IdleWatchdog({ timeoutSec: 10, onIdle: onIdle, timers: clock.timers });
        watchdog.start();
        clock.tick(100000);
        expect(onIdle.calls.length).to.equal(1);
    });

    it('does not fire after dispose, even if output arrives later', () => {
        const onIdle = spy();
        const watchdog = new IdleWatchdog({ timeoutSec: 10, onIdle: onIdle, timers: clock.timers });
        watchdog.start();
        watchdog.dispose();
        watchdog.onOutput();
        clock.tick(60000);
        expect(onIdle.calls).to.eql([]);
    });
});

describe('validateIdleTimeoutOption', () => {
    it('accepts an absent option', () => {
        expect(validateIdleTimeoutOption({})).to.be.undefined;
    });

    it('accepts a normal value and the largest value that fits a timer', () => {
        expect(validateIdleTimeoutOption({ 'idle-timeout': 30 })).to.be.undefined;
        expect(validateIdleTimeoutOption({ 'idle-timeout': 2147483 })).to.be.undefined;
    });

    it('rejects a bare flag with no value', () => {
        expect(validateIdleTimeoutOption({ 'idle-timeout': undefined })).to.include('--idle-timeout needs');
    });

    it('rejects a value that is not a positive number', () => {
        for (const value of [NaN, 0, -5, 'abc']) {
            expect(validateIdleTimeoutOption({ 'idle-timeout': value }), String(value)).to.include('--idle-timeout needs');
        }
    });

    it('rejects a value whose delay would overflow a timer', () => {
        expect(validateIdleTimeoutOption({ 'idle-timeout': 2147484 })).to.include('too large');
        expect(validateIdleTimeoutOption({ 'idle-timeout': 1e12 })).to.include('too large');
    });
});
