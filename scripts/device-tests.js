/**
 * Runs the test-project on a Roku device three times and checks the results:
 *  1. without tests tagged "expected-failure": everything must pass
 *  2. only tests tagged "expected-failure": everything must fail
 *  3. all tests: the pass/fail counts must add up to runs 1 and 2
 * Needs ROKU_HOST and ROKU_PASSWORD (environment or .env), and `npm run build` first.
 */
const { spawn } = require('child_process');
const path = require('path');

const TAG = 'expected-failure';

function runCli(label, extraArgs) {
    console.log(`\n========== ${label} ==========\n`);
    return new Promise((resolve, reject) => {
        const child = spawn(process.execPath, [
            path.join(__dirname, '../dist/cli.js'),
            '--project', 'test-project/bsconfig.device.json',
            ...extraArgs
        ], { cwd: path.join(__dirname, '..') });
        let output = '';
        for (const stream of [child.stdout, child.stderr]) {
            stream.on('data', (data) => {
                output += data;
                process.stdout.write(data);
            });
        }
        child.on('error', reject);
        child.on('close', (exitCode) => {
            const match = /\[Rooibos Stats\]: (\{.*\})/.exec(output);
            if (!match) {
                reject(new Error(`${label}: no [Rooibos Stats] line in the output (exit code ${exitCode})`));
                return;
            }
            const stats = JSON.parse(match[1]);
            stats.failed += stats.crashed;
            console.log(`\n[device-tests] ${label}: exit code ${exitCode}, passed ${stats.passed}, failed ${stats.failed} (${stats.crashed} crashed), ignored ${stats.ignored}`);
            resolve({ exitCode: exitCode, ...stats });
        });
    });
}

async function main() {
    const errors = [];
    function check(condition, message) {
        if (!condition) {
            errors.push(message);
        }
    }

    const passing = await runCli('expected to pass', ['--exclude-tags', TAG]);
    check(passing.exitCode === 0, `expected-to-pass run exited with ${passing.exitCode}`);
    check(passing.passed > 0, 'expected-to-pass run passed no tests');
    check(passing.failed === 0, `expected-to-pass run had ${passing.failed} failing tests`);

    const failing = await runCli('expected to fail', ['--only-tags', TAG]);
    check(failing.exitCode !== 0, 'expected-to-fail run exited with 0');
    check(failing.failed > 0, 'expected-to-fail run failed no tests');
    check(failing.passed === 0, `expected-to-fail run had ${failing.passed} passing tests`);

    const all = await runCli('all tests', []);
    check(all.exitCode !== 0, 'all-tests run exited with 0');
    check(all.passed === passing.passed, `all-tests run passed ${all.passed} tests, expected ${passing.passed}`);
    check(all.failed === failing.failed, `all-tests run failed ${all.failed} tests, expected ${failing.failed}`);

    if (errors.length > 0) {
        console.error(`\n[device-tests] FAILED:\n  - ${errors.join('\n  - ')}`);
        process.exit(1);
    }
    console.log(`\n[device-tests] OK: ${passing.passed} tests pass and ${failing.failed} tests fail as expected`);
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});
