/**
 * The device prints `-------> Compilation Failed.` once a sideloaded package fails to compile, and
 * the channel exits straight away with EXIT_APP_ERROR. A SceneGraph (sdkl) compile failure can
 * come after the main thread's AppCompileComplete beacon, so that beacon proves nothing.
 */
const compileFailedRegex = /^[\s-]*>?\s*Compilation Failed\.?\s*$/im;

/** Whether a chunk of device console output reports that the package failed to compile. */
export function isCompileFailureOutput(output: string): boolean {
    return compileFailedRegex.test(output ?? '');
}

/** The subset of roku-debug's compile diagnostics the CLI prints. */
export interface CompileDiagnostic {
    path?: string;
    message?: string;
    code?: string | number;
    range?: { start: { line: number } };
}

/** One readable line per compile diagnostic, e.g. `pkg:/source/main.brs(12): Return must return a value (&ha9)`. */
export function formatCompileDiagnostics(diagnostics: CompileDiagnostic[]): string[] {
    return (diagnostics ?? []).map((d) => {
        const line = d.range ? `(${d.range.start.line + 1})` : '';
        const code = d.code ? ` (${d.code})` : '';
        return `${d.path ?? 'unknown file'}${line}: ${d.message ?? 'compile error'}${code}`;
    });
}
