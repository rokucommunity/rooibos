import { expect } from 'chai';
import { CliRunner, FakeRoku } from './e2e/FakeRoku';

const IDLE_MESSAGE = 'no device output for 1 seconds - the run is stalled, failing the run';

/**
 * End-to-end: the built CLI (dist/cli.js, so `npm run build` first) against a fake device on localhost.
 */
describe('cli --idle-timeout (end to end)', function() {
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

    /** The app starts and then goes quiet for good */
    function stalledRun() {
        fake.onInstalled = () => {
            fake.print('------ Running dev \'app\' main ------\n');
        };
    }

    /** The app prints a line every 300 ms for about 2.4 s, then finishes */
    function chattyRun() {
        fake.onInstalled = () => {
            fake.print('------ Running dev \'app\' main ------\n');
            const device = fake;
            for (let i = 1; i <= 8; i++) {
                device.later(i * 300, () => device.print(`test ${i}\n`));
            }
            fake.later(2700, () => fake.print('[Rooibos Result]: PASS\n[Rooibos Shutdown]\n'));
            fake.later(2750, () => fake.prompt());
        };
    }

    it('without the flag, a run that goes silent is left waiting (stock behaviour)', async () => {
        stalledRun();
        const result = await runner.run([], 4000);
        expect(result.timedOut, 'the CLI was still waiting when it was killed').to.be.true;
        expect(result.output).not.to.include('no device output');
    });

    it('with the flag, a run that goes silent fails with a message and exit code 1', async () => {
        stalledRun();
        const result = await runner.run(['--idle-timeout', '1'], 15000);
        expect(result.timedOut).to.be.false;
        expect(result.code).to.equal(1);
        expect(result.output).to.include(IDLE_MESSAGE);
    });

    it('with the flag, a run that keeps printing is not cut short, even when it lasts longer than the timeout', async () => {
        chattyRun();
        const result = await runner.run(['--idle-timeout', '1'], 15000);
        expect(result.timedOut).to.be.false;
        expect(result.code).to.equal(0);
        expect(result.output).not.to.include('no device output');
    });

    it('rejects a bare flag, zero, a negative value and a value too large for a timer', async () => {
        for (const args of [['--idle-timeout'], ['--idle-timeout', '0'], ['--idle-timeout', '-3'], ['--idle-timeout', '2147484']]) {
            const result = await runner.run(args, 15000);
            expect(result.code, args.join(' ')).to.equal(1);
            expect(result.output, args.join(' ')).to.include('--idle-timeout');
        }
        expect(fake.requests).to.eql([]);
    });
});
