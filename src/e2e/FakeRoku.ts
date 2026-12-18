import * as http from 'http';
import * as net from 'net';
import * as fsExtra from 'fs-extra';
import * as path from 'path';
import * as os from 'os';
import type { AddressInfo } from 'net';
import { spawn } from 'child_process';
import type { ChildProcess } from 'child_process';

/**
 * A stand-in for a Roku device on localhost, just enough for the CLI to deploy a package and read the
 * BrightScript console: the installer and ECP HTTP endpoints (one server) and the console (a TCP server).
 * Tests script what the "device" prints, and when, through the hooks below.
 */
export class FakeRoku {
    public httpPort: number;
    public consolePort: number;
    /** Every HTTP request received, as "METHOD path" */
    public requests: string[] = [];
    /** Every line the CLI wrote to the console, for example "c" */
    public consoleCommands: string[] = [];
    /** Runs when the package upload arrives (after the digest handshake), before the install is acknowledged */
    public onUpload: () => void = () => { };
    /** Runs once the install was acknowledged: start "running" the app here */
    public onInstalled: () => void = () => { };
    /** Runs when the CLI writes a console command */
    public onCommand: (command: string) => void = () => { };
    /** Runs when a client connects to the console */
    public onConsoleConnect: () => void = () => { };

    private httpServer: http.Server;
    private consoleServer: net.Server;
    private sockets = new Set<net.Socket>();
    private timers = new Set<NodeJS.Timeout>();

    public async start() {
        this.httpServer = http.createServer((req, res) => this.handleHttp(req, res));
        this.consoleServer = net.createServer((socket) => this.handleConsole(socket));
        await Promise.all([
            new Promise<void>((resolve) => {
                this.httpServer.listen(0, '127.0.0.1', resolve);
            }),
            new Promise<void>((resolve) => {
                this.consoleServer.listen(0, '127.0.0.1', resolve);
            })
        ]);
        this.httpPort = (this.httpServer.address() as AddressInfo).port;
        this.consolePort = (this.consoleServer.address() as AddressInfo).port;
    }

    /** Print text on every connected console */
    public print(text: string) {
        for (const socket of this.sockets) {
            socket.write(text.replace(/\r?\n/g, '\r\n'));
        }
    }

    /** Print a debugger prompt, as the device does when the app is suspended */
    public prompt() {
        this.print('\nBrightscript Debugger> ');
    }

    /** Run a callback later; cleared on stop */
    public later(ms: number, callback: () => void) {
        const timer = setTimeout(() => {
            this.timers.delete(timer);
            callback();
        }, ms);
        this.timers.add(timer);
    }

    public async stop() {
        for (const timer of this.timers) {
            clearTimeout(timer);
        }
        for (const socket of this.sockets) {
            socket.destroy();
        }
        await Promise.all([
            new Promise((resolve) => {
                this.httpServer.close(resolve);
            }),
            new Promise((resolve) => {
                this.consoleServer.close(resolve);
            })
        ]);
    }

    private handleConsole(socket: net.Socket) {
        this.sockets.add(socket);
        socket.on('close', () => this.sockets.delete(socket));
        socket.on('error', () => { });
        let pending = '';
        socket.on('data', (data) => {
            pending += data.toString();
            let index: number;
            while ((index = pending.indexOf('\n')) !== -1) {
                const command = pending.slice(0, index).trim();
                pending = pending.slice(index + 1);
                this.consoleCommands.push(command);
                this.onCommand(command);
            }
        });
        this.onConsoleConnect();
    }

    private handleHttp(req: http.IncomingMessage, res: http.ServerResponse) {
        const url = (req.url ?? '').split('?')[0];
        this.requests.push(`${req.method} ${url}`);
        const chunks: Buffer[] = [];
        req.on('data', chunk => chunks.push(chunk));
        req.on('end', () => {
            if (url === '/query/device-info') {
                res.setHeader('Content-Type', 'text/xml');
                res.end('<?xml version="1.0" encoding="UTF-8" ?><device-info><software-version>12.5.0</software-version><software-build>4200</software-build><model-name>Fake</model-name><developer-enabled>true</developer-enabled></device-info>');
            } else if (url.startsWith('/keypress/')) {
                res.end('');
            } else if (url === '/plugin_install') {
                //the installer asks for digest authentication, then accepts the upload
                if (!req.headers.authorization) {
                    res.statusCode = 401;
                    res.setHeader('WWW-Authenticate', 'Digest realm="rokudev", nonce="fakenonce", qop="auth", opaque="fakeopaque"');
                    res.end('');
                    return;
                }
                //the CLI first deletes the previous package, then uploads the new one
                const submit = /name="mysubmit"\r?\n\r?\n(\w+)/.exec(Buffer.concat(chunks).toString('latin1'))?.[1];
                const isUpload = submit !== 'Delete';
                if (isUpload) {
                    this.onUpload();
                }
                res.setHeader('Content-Type', 'text/html');
                res.end('<html><body><font color="red">Install Success.</font></body></html>');
                if (isUpload) {
                    this.later(0, () => this.onInstalled());
                }
            } else {
                res.statusCode = 200;
                res.end('');
            }
        });
    }
}

export interface CliResult {
    code: number | null;
    signal: NodeJS.Signals | null;
    output: string;
    timedOut: boolean;
}

/** Spawns the built CLI against a FakeRoku, in a throwaway project directory. */
export class CliRunner {
    private dir: string;
    private children = new Set<ChildProcess>();
    /** Process ids of every child started, to check afterwards that none is left running */
    public pids: number[] = [];

    public static get cliPath() {
        return path.resolve(__dirname, '..', '..', 'dist', 'cli.js');
    }

    public static isBuilt() {
        return fsExtra.existsSync(CliRunner.cliPath);
    }

    constructor(private fake: FakeRoku) { }

    /**
     * Run the CLI with the given extra arguments and wait for it to end.
     * @param extraArgs arguments added after the fixed ones
     * @param timeoutMs the child is killed after this long and `timedOut` is set
     */
    public async run(extraArgs: string[], timeoutMs: number): Promise<CliResult> {
        this.dir ??= await this.createProject();
        const preload = path.join(this.dir, 'preload.js');
        //the CLI addresses the device on its fixed ports (80, 8060, 8085); send those to the fake's ports
        await fsExtra.writeFile(preload, `
const net = require('net');
const map = { 80: ${this.fake.httpPort}, 8060: ${this.fake.httpPort}, 8085: ${this.fake.consolePort} };
const connect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (...args) {
    const first = Array.isArray(args[0]) ? args[0][0] : args[0];
    if (first && typeof first === 'object' && map[first.port]) {
        first.port = map[first.port];
    } else if (typeof first === 'number' && map[first]) {
        args[0] = map[first];
    }
    return connect.apply(this, args);
};
`);
        const args = [
            '-r', preload,
            CliRunner.cliPath,
            '--project', 'bsconfig.json',
            '--host', '127.0.0.1',
            '--password', 'password',
            '--no-build',
            '--staging-dir', 'stage',
            ...extraArgs
        ];
        //a minimal environment: nothing from the real one (no device address or password) leaks in
        const child = spawn(process.execPath, args, {
            cwd: this.dir,
            env: { PATH: process.env.PATH },
            stdio: ['ignore', 'pipe', 'pipe']
        });
        this.children.add(child);
        this.pids.push(child.pid);
        let output = '';
        child.stdout.on('data', (d) => {
            output += d;
        });
        child.stderr.on('data', (d) => {
            output += d;
        });
        let timedOut = false;
        const timer = setTimeout(() => {
            timedOut = true;
            child.kill('SIGKILL');
        }, timeoutMs);
        return new Promise<CliResult>((resolve) => {
            child.on('close', (code, signal) => {
                clearTimeout(timer);
                this.children.delete(child);
                resolve({ code: code, signal: signal, output: output, timedOut: timedOut });
            });
        });
    }

    /** Kill anything still running and remove the project directory */
    public async dispose() {
        for (const child of this.children) {
            child.kill('SIGKILL');
        }
        this.children.clear();
        if (this.dir) {
            await fsExtra.remove(this.dir);
        }
    }

    /** Process ids of started children that are still alive */
    public alivePids() {
        return this.pids.filter((pid) => {
            try {
                process.kill(pid, 0);
                return true;
            } catch {
                return false;
            }
        });
    }

    private async createProject() {
        const dir = await fsExtra.mkdtemp(path.join(os.tmpdir(), 'rooibos-e2e-'));
        await fsExtra.outputFile(path.join(dir, 'bsconfig.json'), JSON.stringify({ rootDir: 'stage', outFile: 'out/app.zip' }));
        await fsExtra.outputFile(path.join(dir, 'stage', 'manifest'), 'title=App\nmajor_version=1\nminor_version=0\nbuild_version=0\n');
        await fsExtra.outputFile(path.join(dir, 'stage', 'source', 'main.brs'), 'sub main()\nend sub\n');
        return dir;
    }
}
