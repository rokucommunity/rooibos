import { expect } from 'chai';
import { formatCompileDiagnostics, isCompileFailureOutput } from './CompileFailure';

describe('CompileFailure', () => {
    describe('isCompileFailureOutput', () => {
        it('detects the device compile failure output', () => {
            // captured from a real device
            const output = [
                '------ Compiling dev \'Rooibos tests\' ------',
                '*** ERROR compiling pkg:/source/CompileError.brs:',
                'Return must return a value. (compile error &ha9) in pkg:/source/CompileError.brs(6)',
                '',
                '-------> Compilation Failed.',
                'pkg:/source/CompileError.brs',
                '12-18 18:47:19.479 app  [scrpt.ctx.run.exit] UI: Exiting \'Rooibos tests\', id \'dev\', EXIT_APP_ERROR, thrd 24044'
            ].join('\r\n');
            expect(isCompileFailureOutput(output)).to.be.true;
        });

        it('detects the bare form without the arrow', () => {
            expect(isCompileFailureOutput('Compilation Failed.')).to.be.true;
        });

        it('ignores normal output and mentions inside other lines', () => {
            expect(isCompileFailureOutput('------ Running dev \'Rooibos tests\' main ------')).to.be.false;
            expect(isCompileFailureOutput('print "Compilation Failed. is just a string here"')).to.be.false;
            expect(isCompileFailureOutput(undefined)).to.be.false;
        });
    });

    describe('formatCompileDiagnostics', () => {
        it('formats path, 1-based line, message and code', () => {
            expect(formatCompileDiagnostics([{
                path: 'pkg:/source/CompileError.brs',
                message: 'Return must return a value',
                code: '&ha9',
                range: { start: { line: 3 } }
            }])).to.eql(['pkg:/source/CompileError.brs(4): Return must return a value (&ha9)']);
        });

        it('tolerates missing fields', () => {
            expect(formatCompileDiagnostics([{}])).to.eql(['unknown file: compile error']);
            expect(formatCompileDiagnostics(undefined)).to.eql([]);
        });
    });
});
