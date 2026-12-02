import { expect } from 'chai';
import { AppExitGuard, APP_EXIT_FAILURE, validateAppExitGraceOption } from './AppExitGuard';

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

describe('AppExitGuard', () => {
    let clock: FakeClock;

    beforeEach(() => {
        clock = new FakeClock();
    });

    it('leaves app-exit alone when no grace is given (default behaviour)', () => {
        const onDeferredExit = spy();
        const guard = new AppExitGuard({ timers: clock.timers, onDeferredExit: onDeferredExit });
        guard.deployed();
        expect(guard.onAppExit()).to.eql({ exit: true });
        clock.tick(60000);
        expect(onDeferredExit.calls).to.eql([]);
    });

    it('fails an app-exit after the grace window when no result line was seen', () => {
        const guard = new AppExitGuard({ timers: clock.timers, graceMs: 1000 });
        guard.deployed();
        clock.tick(1000);
        expect(guard.onAppExit()).to.eql({ exit: true, failure: APP_EXIT_FAILURE });
    });

    it('passes an app-exit after the grace window when a result line was seen', () => {
        const guard = new AppExitGuard({ timers: clock.timers, graceMs: 1000 });
        guard.deployed();
        guard.onOutput('[Rooibos Result]: PASS');
        clock.tick(1000);
        expect(guard.onAppExit()).to.eql({ exit: true });
    });

    it('holds back an app-exit inside the grace window', () => {
        const guard = new AppExitGuard({ timers: clock.timers, graceMs: 1000 });
        guard.deployed();
        clock.tick(999);
        expect(guard.onAppExit()).to.eql({ exit: false });
    });

    it('fails when the window ends with a held back app-exit and no result line', () => {
        const onDeferredExit = spy();
        const guard = new AppExitGuard({ timers: clock.timers, graceMs: 1000, onDeferredExit: onDeferredExit });
        guard.deployed();
        clock.tick(200);
        guard.onAppExit();
        clock.tick(799);
        expect(onDeferredExit.calls).to.eql([]);
        clock.tick(1);
        expect(onDeferredExit.calls).to.eql([[APP_EXIT_FAILURE]]);
    });

    it('ends without a failure when the window ends with a held back app-exit and a result line', () => {
        const onDeferredExit = spy();
        const guard = new AppExitGuard({ timers: clock.timers, graceMs: 1000, onDeferredExit: onDeferredExit });
        guard.deployed();
        guard.onOutput('[Rooibos Result]: FAIL');
        guard.onAppExit();
        clock.tick(1000);
        expect(onDeferredExit.calls).to.eql([[undefined]]);
    });

    it('does nothing at the end of the window when no app-exit was held back', () => {
        const onDeferredExit = spy();
        const guard = new AppExitGuard({ timers: clock.timers, graceMs: 1000, onDeferredExit: onDeferredExit });
        guard.deployed();
        clock.tick(5000);
        expect(onDeferredExit.calls).to.eql([]);
    });

    it('does not fire after dispose', () => {
        const onDeferredExit = spy();
        const guard = new AppExitGuard({ timers: clock.timers, graceMs: 1000, onDeferredExit: onDeferredExit });
        guard.deployed();
        guard.onAppExit();
        guard.dispose();
        clock.tick(5000);
        expect(onDeferredExit.calls).to.eql([]);
    });

    it('forgets a held app-exit once the new app prints something, so a long healthy run is not failed', () => {
        const onDeferredExit = spy();
        const guard = new AppExitGuard({ graceMs: 1000, timers: clock.timers, onDeferredExit: onDeferredExit });
        guard.deployed();
        clock.tick(100);
        guard.onAppExit();
        clock.tick(100);
        guard.onOutput('some test output');
        clock.tick(5000);
        expect(onDeferredExit.calls).to.eql([]);
    });

    it('forgets an app-exit that arrived before deploy finished once the new app prints something', () => {
        const onDeferredExit = spy();
        const guard = new AppExitGuard({ graceMs: 1000, timers: clock.timers, onDeferredExit: onDeferredExit });
        //the previous channel closes while the package is still being uploaded
        guard.onOutput('previous channel output');
        expect(guard.onAppExit()).to.eql({ exit: false });
        guard.onOutput('more previous channel output');
        guard.deployed();
        guard.onOutput('[Rooibos] new app starting');
        clock.tick(5000);
        expect(onDeferredExit.calls).to.eql([]);
    });

    it('still fails when the only output came before the held app-exit and nothing followed it', () => {
        const onDeferredExit = spy();
        const guard = new AppExitGuard({ graceMs: 1000, timers: clock.timers, onDeferredExit: onDeferredExit });
        guard.deployed();
        guard.onOutput('new app output');
        guard.onAppExit();
        clock.tick(1000);
        expect(onDeferredExit.calls).to.eql([[APP_EXIT_FAILURE]]);
    });

    it('fails an app-exit after the window when it follows a discarded one without a result', () => {
        const guard = new AppExitGuard({ graceMs: 1000, timers: clock.timers });
        guard.deployed();
        guard.onAppExit();
        guard.onOutput('new app output');
        clock.tick(1000);
        expect(guard.onAppExit()).to.eql({ exit: true, failure: APP_EXIT_FAILURE });
    });
});

describe('validateAppExitGraceOption', () => {
    it('accepts an absent option and normal values', () => {
        expect(validateAppExitGraceOption({})).to.be.undefined;
        expect(validateAppExitGraceOption({ 'app-exit-grace': 0 })).to.be.undefined;
        expect(validateAppExitGraceOption({ 'app-exit-grace': 3000 })).to.be.undefined;
        expect(validateAppExitGraceOption({ 'app-exit-grace': 2147483647 })).to.be.undefined;
    });

    it('rejects a bare flag with no value', () => {
        expect(validateAppExitGraceOption({ 'app-exit-grace': undefined })).to.include('--app-exit-grace needs');
    });

    it('rejects values that are not a number of milliseconds', () => {
        for (const value of [NaN, -1, 'abc']) {
            expect(validateAppExitGraceOption({ 'app-exit-grace': value }), String(value)).to.include('--app-exit-grace needs');
        }
    });

    it('rejects a value that would overflow a timer', () => {
        expect(validateAppExitGraceOption({ 'app-exit-grace': 2147483648 })).to.include('too large');
    });
});
