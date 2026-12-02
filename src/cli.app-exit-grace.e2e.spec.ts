import { expect } from 'chai';
import { CliRunner, FakeRoku } from './e2e/FakeRoku';

const APP_EXIT_BEACON = '[beacon.report] |AppExitComplete\n';
const FAILURE_MESSAGE = 'the app exited without a [Rooibos Result] line - failing the run';

/**
 * End-to-end: the built CLI (dist/cli.js, so `npm run build` first) against a fake device on localhost.
 */
describe('cli --app-exit-grace (end to end)', function() {
    this.timeout(20000);

    let fake: FakeRoku;
    let runner: CliRunner;

    before(function() {
        if (!CliRunner.isBuilt()) {
            this.skip();
        }
    });

    beforeEach(async () => {
        fake = new FakeRoku();
        await fake.start();
        runner = new CliRunner(fake);
    });

    afterEach(async () => {
        await runner.dispose();
        await fake.stop();
        expect(runner.alivePids(), 'child processes left running').to.eql([]);
    });

    /** The app starts, then the user presses Home: the app exits without ever printing a result */
    function appExitsWithoutResult() {
        fake.onInstalled = () => {
            fake.print('------ Running dev \'app\' main ------\n');
            fake.later(300, () => fake.print(APP_EXIT_BEACON));
        };
    }

    function passingRun() {
        fake.onInstalled = () => {
            fake.print('------ Running dev \'app\' main ------\n[Rooibos Result]: PASS\n[Rooibos Shutdown]\n');
            fake.prompt();
        };
    }

    it('without the flag, an app that exits before a result still exits 0 (stock behaviour)', async () => {
        appExitsWithoutResult();
        const result = await runner.run([], 15000);
        expect(result.timedOut).to.be.false;
        expect(result.code).to.equal(0);
        expect(result.output).not.to.include(FAILURE_MESSAGE);
    });

    it('without the flag, a passing run exits 0 and a failing run exits 1 (stock behaviour)', async () => {
        passingRun();
        expect((await runner.run([], 15000)).code).to.equal(0);
        fake.onInstalled = () => {
            fake.print('[Rooibos Result]: FAIL\n[Rooibos Shutdown]\n');
            fake.prompt();
        };
        expect((await runner.run([], 15000)).code).to.equal(1);
    });

    it('with the flag, an app that exits before a result fails the run with a message', async () => {
        appExitsWithoutResult();
        const result = await runner.run(['--app-exit-grace', '500'], 15000);
        expect(result.timedOut).to.be.false;
        expect(result.code).to.equal(1);
        expect(result.output).to.include(FAILURE_MESSAGE);
    });

    it('with the flag, a passing run still exits 0', async () => {
        passingRun();
        const result = await runner.run(['--app-exit-grace', '500'], 15000);
        expect(result.code).to.equal(0);
        expect(result.output).not.to.include(FAILURE_MESSAGE);
    });

    it('with the flag, a [Rooibos Shutdown] without a result is not covered and exits 0', async () => {
        fake.onInstalled = () => {
            fake.print('------ Running dev \'app\' main ------\n[Rooibos Shutdown]\n');
            fake.prompt();
        };
        const result = await runner.run(['--app-exit-grace', '500'], 15000);
        expect(result.code).to.equal(0);
        expect(result.output).not.to.include(FAILURE_MESSAGE);
    });

    it('with the flag, the previous channel closing during the upload does not fail a suite that outlasts the window', async () => {
        fake.onUpload = () => {
            fake.later(0, () => fake.print(APP_EXIT_BEACON));
        };
        fake.onInstalled = () => {
            fake.later(100, () => fake.print('------ Running dev \'app\' main ------\n'));
            fake.later(700, () => fake.print('some test output\n'));
            fake.later(1800, () => fake.print('[Rooibos Result]: PASS\n[Rooibos Shutdown]\n'));
            fake.later(1900, () => fake.prompt());
        };
        const result = await runner.run(['--app-exit-grace', '800'], 15000);
        expect(result.timedOut).to.be.false;
        expect(result.code).to.equal(0);
        expect(result.output).not.to.include(FAILURE_MESSAGE);
    });

    it('with the flag, the previous channel closing just after the install does not fail a suite that outlasts the window', async () => {
        fake.onInstalled = () => {
            fake.print(APP_EXIT_BEACON);
            fake.later(500, () => fake.print('------ Running dev \'app\' main ------\n'));
            fake.later(1000, () => fake.print('some test output\n'));
            fake.later(2200, () => fake.print('[Rooibos Result]: PASS\n[Rooibos Shutdown]\n'));
            fake.later(2300, () => fake.prompt());
        };
        const result = await runner.run(['--app-exit-grace', '900'], 15000);
        expect(result.timedOut).to.be.false;
        expect(result.code).to.equal(0);
        expect(result.output).not.to.include(FAILURE_MESSAGE);
    });

    it('with the flag, the new app exiting right after a held exit and printing nothing fails the run', async () => {
        fake.onInstalled = () => {
            fake.print(APP_EXIT_BEACON);
        };
        const result = await runner.run(['--app-exit-grace', '600'], 15000);
        expect(result.timedOut).to.be.false;
        expect(result.code).to.equal(1);
        expect(result.output).to.include(FAILURE_MESSAGE);
    });

    it('rejects a bare flag, a negative value and a value too large for a timer', async () => {
        for (const args of [['--app-exit-grace'], ['--app-exit-grace', '-5'], ['--app-exit-grace', '9999999999']]) {
            const result = await runner.run(args, 15000);
            expect(result.code, args.join(' ')).to.equal(1);
            expect(result.output, args.join(' ')).to.include('--app-exit-grace');
        }
        expect(fake.requests).to.eql([]);
    });
});
