import { expect } from 'chai';
import { CliRunner, FakeRoku } from './e2e/FakeRoku';

const RUNTIME_ERROR_LINE = 'Invalid value for left-hand side (runtime error &h02) in pkg:/source/main.brs(5)\n';
const BACKTRACE = 'Backtrace:\n#0  Function main() As Void\n   file/line: pkg:/source/main.brs(5)\n';
const FLAG_MESSAGE = '--continue-on-runtime-error';

/**
 * End-to-end: the built CLI (dist/cli.js, so `npm run build` first) against a fake device on localhost.
 */
describe('cli --continue-on-runtime-error (end to end)', function() {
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

    /** The app starts and crashes: the error and the backtrace come in one go, ending at the debugger prompt */
    function crashingRun() {
        fake.onInstalled = () => {
            fake.print('------ Running dev \'app\' main ------\n');
            fake.later(200, () => {
                fake.print(RUNTIME_ERROR_LINE + BACKTRACE);
                fake.prompt();
            });
        };
    }

    it('without the flag, a runtime error ends the run at once with exit code 1 and no continue is sent (stock behaviour)', async () => {
        crashingRun();
        const result = await runner.run([], 15000);
        expect(result.timedOut).to.be.false;
        expect(result.code).to.equal(1);
        expect(result.output).to.include('Runtime Error: &h02');
        expect(result.output).not.to.include(FLAG_MESSAGE);
        expect(fake.consoleCommands).not.to.include('c');
    });

    it('with the flag and a device that resumes, a continue is sent and the run goes on; it still exits 1', async () => {
        crashingRun();
        fake.onCommand = (command) => {
            if (command === 'c') {
                fake.print('[Rooibos Result]: FAIL\n[Rooibos Shutdown]\n');
                fake.prompt();
            }
        };
        const result = await runner.run(['--continue-on-runtime-error'], 15000);
        expect(result.timedOut).to.be.false;
        expect(fake.consoleCommands).to.include('c');
        expect(result.output).to.include('[Rooibos Result]: FAIL');
        expect(result.output).not.to.include(FLAG_MESSAGE);
        expect(result.code).to.equal(1);
    });

    it('with the flag and a device that cannot continue, the run fails at once with a message', async () => {
        crashingRun();
        fake.onCommand = (command) => {
            if (command === 'c') {
                fake.print('Can\'t continue\n');
                fake.prompt();
            }
        };
        const result = await runner.run(['--continue-on-runtime-error'], 15000);
        expect(result.timedOut).to.be.false;
        expect(result.code).to.equal(1);
        expect(result.output).to.include(`${FLAG_MESSAGE}: the debugger cannot continue after the runtime error - failing the run`);
    });

    it('with the flag and a device that stays at the prompt, the run fails after the bound with a message', async () => {
        crashingRun();
        const result = await runner.run(['--continue-on-runtime-error'], 15000);
        expect(result.timedOut).to.be.false;
        expect(result.code).to.equal(1);
        expect(fake.consoleCommands).to.include('c');
        expect(result.output).to.include(`${FLAG_MESSAGE}: the app did not continue after the runtime error - failing the run`);
    });

    it('with the flag, the rest of the crash dump arriving before the prompt does not hide a refusal to continue', async () => {
        fake.onInstalled = () => {
            fake.print('------ Running dev \'app\' main ------\n');
            //the dump arrives in pieces; the prompt, where the continue can be sent, comes last
            fake.later(200, () => fake.print(RUNTIME_ERROR_LINE));
            fake.later(300, () => fake.print(BACKTRACE));
            fake.later(400, () => fake.print('Local Variables:\n'));
            fake.later(500, () => fake.prompt());
        };
        fake.onCommand = (command) => {
            if (command === 'c') {
                fake.print('Can\'t continue\n');
                fake.prompt();
            }
        };
        const result = await runner.run(['--continue-on-runtime-error'], 15000);
        expect(result.timedOut).to.be.false;
        expect(result.code).to.equal(1);
        expect(result.output).to.include(`${FLAG_MESSAGE}: the debugger cannot continue after the runtime error - failing the run`);
    });
});
