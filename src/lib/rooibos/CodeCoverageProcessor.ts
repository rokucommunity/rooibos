/* eslint-disable @typescript-eslint/no-var-requires */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { Parser, WalkMode, InternalWalkMode, createVisitor, isConditionalCompileStatement, isBlock, walkArray, isLiteralExpression, isNamespaceStatement, TokenKind, isForStatement, isFunctionExpression, ParseMode, isFunctionStatement, isMethodStatement, isCallExpression, isVariableExpression, isIfStatement, isWhileStatement, isBinaryExpression, isGroupingExpression, isUnaryExpression, isDottedGetExpression, isIndexedGetExpression, isCallfuncExpression, isTernaryExpression, isNullCoalescingExpression, isArrayLiteralExpression, isAALiteralExpression, isAAMemberExpression, isStatement, isExpressionStatement, util } from 'brighterscript';
import type { AssignmentStatement, AstNode, BinaryExpression, Block, BrsFile, CallExpression, ConditionalCompileConstStatement, Editor, Expression, ExpressionStatement, FunctionExpression, FunctionStatement, IfStatement, Locatable, NamespaceStatement, Program, ProgramBuilder, Statement } from 'brighterscript';
import type { RooibosConfig } from './RooibosConfig';
import type { FileFactory } from './FileFactory';
import * as fs from 'fs';
import * as path from 'path';

export enum CodeCoverageLineType {
    noCode = 0,
    code = 1,
    condition = 2,
    branch = 3,
    function = 4
}

export class CodeCoverageProcessor {

    private coverageBrsTemplate = `
        function RBS_CC_#ID#_reportLine(lineNumber)
            _rbs_ccn = m._rbs_ccn
            if _rbs_ccn <> invalid
                _rbs_ccn.entry = { "f": #ID#, "l": lineNumber, "r": ${CodeCoverageLineType.code} }
                return true
            end if

            _rbs_ccn = m?.global?._rbs_ccn
            if _rbs_ccn <> invalid
            _rbs_ccn.entry = { "f": #ID#, "l": lineNumber, "r": ${CodeCoverageLineType.code} }
                m._rbs_ccn = _rbs_ccn
                return true
            end if
            return true
        end function

        function RBS_CC_#ID#_reportBranch(blockId, branchId)
            _rbs_ccn = m._rbs_ccn
            if _rbs_ccn <> invalid
                _rbs_ccn.entry = { "f": #ID#, "bl": blockId, "br": branchId, "r": ${CodeCoverageLineType.branch} }
                return true
            end if

            _rbs_ccn = m?.global?._rbs_ccn
            if _rbs_ccn <> invalid
                _rbs_ccn.entry = { "f": #ID#, "bl": blockId, "br": branchId, "r": ${CodeCoverageLineType.branch} }
                m._rbs_ccn = _rbs_ccn
                return true
            end if
            return true
        end function

        function RBS_CC_#ID#_reportFunction(functionId)
            _rbs_ccn = m._rbs_ccn
            if _rbs_ccn <> invalid
                _rbs_ccn.entry = { "f": #ID#, "fn": functionId, "r": ${CodeCoverageLineType.function} }
                return true
            end if

            _rbs_ccn = m?.global?._rbs_ccn
            if _rbs_ccn <> invalid
                _rbs_ccn.entry = { "f": #ID#, "fn": functionId, "r": ${CodeCoverageLineType.function} }
                m._rbs_ccn = _rbs_ccn
                return true
            end if
            return true
        end function

        function RBS_CC_#ID#_branchValue(blockId, branchId, value)
            _rbs_ccn = m._rbs_ccn
            if _rbs_ccn <> invalid
                _rbs_ccn.entry = { "f": #ID#, "bl": blockId, "br": branchId, "r": ${CodeCoverageLineType.branch} }
                return value
            end if

            _rbs_ccn = m?.global?._rbs_ccn
            if _rbs_ccn <> invalid
                _rbs_ccn.entry = { "f": #ID#, "bl": blockId, "br": branchId, "r": ${CodeCoverageLineType.branch} }
                m._rbs_ccn = _rbs_ccn
                return value
            end if
            return value
        end function
    `;

    constructor(builder: ProgramBuilder, fileFactory: FileFactory) {
        this.config = (builder.options as any).rooibos as RooibosConfig || {};
        this.fileId = 0;
        this.fileFactory = fileFactory;
        this.processedFunctions = new Set<FunctionExpression>();
        if (builder.program) {
            this.projectRoot = this.resolveProjectRoot(builder.program);
        }
        this.baseCoverageReport = {
            files: [],
            sourceRoot: this.projectRoot
        };
    }

    /**
     * Default projected-complexity budget for one expression. The real device cap is ~29
     * "units"; the default leaves roughly 2x headroom for costs the estimator can't see
     * (operand complexity, wrap nesting introduced by enclosing instrumentation).
     */
    private static readonly DEFAULT_EXPRESSION_BUDGET = 16;
    /**
     * If/elseif chains longer than this get restructured (`else if` -> `else` + nested
     * `if`) every N arms so no single chain approaches the ~260-arm instrumented cap.
     */
    private static readonly DEFAULT_MAX_CHAIN_ARMS = 150;
    /** Compiled .brs files must stay under 2MiB (&hb9 at exactly 2048KB). */
    private static readonly DEFAULT_MAX_FILE_BYTES = 1900000;
    /**
     * Rough source-size multiplier applied when projecting a file's post-instrumentation
     * size (one reportLine call per executable statement roughly doubles a dense file).
     */
    private static readonly INSTRUMENTATION_BYTE_MULTIPLIER = 2.4;
    /** Bail out of helper extraction if the generated ladder would exceed this many lines. */
    private static readonly MAX_HELPER_LINES = 400;
    /** Max locals we're willing to pass into an extracted condition helper. */
    private static readonly MAX_HELPER_PARAMS = 16;

    private baseCoverageReport: CoverageMap;
    /** Absolute project root every `FileCoverage.sourcePath` is recorded relative to. Resolved once per program. */
    private projectRoot: string;
    private config: RooibosConfig;
    private fileId: number;
    private blockId: number;
    private executableLines: Map<number, Statement>;
    private fileFactory: FileFactory;
    private processedStatements: Set<Statement>;
    private processedFunctions: Set<FunctionExpression>;
    private addedStatements: Set<Statement>;
    private astEditor: Editor;
    private brs: Program['factory']['ast']['brs'];

    private foundLines: Array<LineCoverage>;
    private foundFunctions: Array<FunctionCoverage>;
    private foundBlocks: Array<BranchCoverage>;
    private pendingFunctionReports: Array<{ func: FunctionExpression; callText: string }>;
    /** Per enclosing function (undefined for top level), the 0-indexed lines already reported by an `if`. */
    private ifReportedLines: Map<FunctionExpression | undefined, Set<number>>;
    /**
     * Queued reportLine insertions, applied after the walk completes. Inserting mid-visit via
     * arraySplice on the owner array breaks brighterscript's walker - after a splice it
     * re-reads owner[key] and finds the inserted node, then marks the original as processed
     * without descending into its children. Deferring lets the walker descend into expressions
     * (e.g. a ternary inside a return statement) before any structural mutation happens.
     */
    private pendingLineReports: Array<{ owner: any; statement: Statement; callText: string }>;
    /** Tracks the block.id and anchor line reserved for an IfStatement so its then/else branches share both. */
    private allocatedIfBlocks: Map<IfStatement, { blockId: number; line: number }>;
    /** Tracks expressions we've already wrapped (e.g. ternary arms) so we don't double-wrap on re-visits. */
    private processedExpressions: Set<Expression>;
    /** IfStatements that are the elseBranch of another IfStatement (i.e. `else if` arms). */
    private elseIfChildren: Set<IfStatement>;
    /** Condition helper functions generated this file, appended to the AST after the walk. */
    private pendingHelpers: Array<{ helper: FunctionStatement; namespace: NamespaceStatement | undefined }>;
    private helperCounter: number;
    /** The statement currently being extracted; used to clamp foreign-grafted expression positions. */
    private ladderStatement: Statement | undefined;
    /** Human-readable notes about instrumentation that was reshaped or skipped, printed per file. */
    private coverageWarnings: string[];
    /**
     * 'full' instruments lines, branches and functions. 'functionOnly' is the fallback for
     * files whose projected post-instrumentation size would break Roku's 2MiB file cap.
     */
    private fileMode: 'full' | 'functionOnly';
    /** The conditional compile blocks the device compiles for the file being processed (see findLiveConditionalCompileBlocks). */
    private liveConditionalCompileBlocks: Set<Block>;
    /** Whether the file being processed has any conditional compile statements at all. */
    private hasConditionalCompile: boolean;
    /**
     * Internal instrumentation thresholds. These are deliberately not part of the public
     * rooibos config surface - the instrumentation reshapes itself automatically against
     * Roku's limits, and these exist so tests can force the reshaping paths.
     */
    private limits = {
        expressionBudget: CodeCoverageProcessor.DEFAULT_EXPRESSION_BUDGET,
        maxChainArms: CodeCoverageProcessor.DEFAULT_MAX_CHAIN_ARMS,
        maxFileBytes: CodeCoverageProcessor.DEFAULT_MAX_FILE_BYTES
    };

    private get expressionBudget(): number {
        return this.limits.expressionBudget;
    }

    private get maxChainArms(): number {
        return this.limits.maxChainArms;
    }

    private get maxFileBytes(): number {
        return this.limits.maxFileBytes;
    }

    public generateMetadata(isUsingCoverage: boolean, program: Program) {
        // coverage-off builds ship no coverage model JSON, and Rooibos.bs skips creating
        // the task node - the component definition itself still ships so bsc can
        // validate the createObject call against it
        if (!isUsingCoverage) {
            return [];
        }
        return this.fileFactory.createCoverageComponent(program, this.baseCoverageReport);
    }

    /**
     * Resets every cross-file accumulator. bsc can build the same program more than
     * once (watch mode, retries, staged builds), and file ids are build-order
     * counters: carrying state across passes bakes DIFFERENT ids into the second pass's
     * output while the model keeps entries from every pass, so runtime entries resolve
     * against the wrong file's model entry (e.g. a branch entry for a file whose model
     * has no blocks - a device crash).
     */
    public onBeforeBuildProgram(program: Program) {
        this.fileId = 0;
        this.processedFunctions = new Set<FunctionExpression>();
        this.projectRoot = this.resolveProjectRoot(program);
        this.baseCoverageReport = {
            files: [],
            sourceRoot: this.projectRoot
        };
    }

    public addCodeCoverage(program: Program, file: BrsFile, astEditor: Editor) {
        if (this.config.codeCoverage) {
            this.brs = program.factory.ast.brs;
            this.blockId = 0;
            this._processFile(file, astEditor);
            this.fileId++;
        }
    }

    public _processFile(file: BrsFile, astEditor: Editor) {
        this.foundLines = [];
        this.foundFunctions = [];
        this.foundBlocks = [];

        this.executableLines = new Map<number, Statement>();
        this.processedStatements = new Set<Statement>();
        this.addedStatements = new Set<Statement>();
        this.pendingFunctionReports = [];
        this.pendingLineReports = [];
        this.ifReportedLines = new Map();
        this.allocatedIfBlocks = new Map();
        this.processedExpressions = new Set();
        this.elseIfChildren = new Set();
        this.pendingHelpers = [];
        this.helperCounter = 0;
        this.coverageWarnings = [];
        this.astEditor = astEditor;

        // Roku refuses to load .brs files of 2MiB or more. Line/branch instrumentation
        // roughly doubles a dense file, so very large sources fall back to function-level
        // coverage rather than producing a package the device cannot sideload.
        const sourceBytes = file.fileContents?.length ?? 0;
        const projectedBytes = sourceBytes * CodeCoverageProcessor.INSTRUMENTATION_BYTE_MULTIPLIER;
        this.fileMode = projectedBytes > this.maxFileBytes ? 'functionOnly' : 'full';
        if (this.fileMode === 'functionOnly') {
            this.coverageWarnings.push(`source is ${sourceBytes} bytes and would exceed Roku's 2MiB compiled-file limit once instrumented; recording function coverage only for this file`);
        }

        // Function-entry tracking applies in every mode.
        const trackFunction = (statement: FunctionStatement) => {
            this.ensureFunctionTracked(statement, ParseMode.BrighterScript);
        };
        // functionOnly mode registers ONLY the function trackers - no line/branch
        // handler exists to fire, which replaces a mode guard in every handler below.
        // (class methods dispatch as MethodStatement, not FunctionStatement - without
        // that key a class-heavy file records no functions at all)
        const functionOnlyVisitor = createVisitor({
            FunctionStatement: trackFunction,
            MethodStatement: trackFunction
        });
        // One shared body for every simple statement kind: register the line (with its
        // span) and queue a reportLine insert before the statement. Creator-built
        // statements grafted in by other plugins have no range - nothing to anchor a
        // line entry to, so they transpile untouched.
        const simpleStatement = (ds: Statement, parent?: Statement, owner?: any, key?: any) => {
            if (!ds.sourceInfo) {
                return;
            }
            this.addStatement(ds, util.getStartPosition(ds).line, true);
            // An inline clause (`if c then return 1`) shares its line with an if whose own
            // report already fired; a second report would double the line's hit count.
            if (this.isLineReportedByIf(ds)) {
                this.ensureFunctionTracked(ds, ParseMode.BrighterScript);
                return;
            }
            this.convertStatementToCoverageStatement(ds, owner, key);
        };
        const fullVisitor = createVisitor({
            FunctionStatement: trackFunction,
            MethodStatement: trackFunction,
            Block: (statement, parent, owner, key) => {
                if (isFunctionExpression(parent)) {
                    return;
                }
                // Only if/else arms are branch-tracked, matching istanbul's TS instrumenter
                // (branches are: if, cond-expr, binary-expr, switch, default-arg). Loop bodies
                // and try/catch arms are NOT branches in istanbul - a never-entered body shows
                // up through statement coverage of its lines, exactly as it does in TS.
                if (!isIfStatement(parent) || !this.allocatedIfBlocks.has(parent)) {
                    return;
                }

                // Pair then/else blocks of an IfStatement under the same block.id so consumers
                // (genhtml, istanbul-reports) can render them as one branching decision with
                // multiple outcomes (the I/E badges in nyc-style HTML reports).
                const reserved = this.allocatedIfBlocks.get(parent)!;
                const blockId = reserved.blockId;
                const blockEntry = this.foundBlocks.find(b => b.id === blockId)!;
                const branchId = blockEntry.branches.length;
                // Inline arms (`if cond then <statement>`) get their clause's column range
                // recorded so host tooling can synthesize an Istanbul STATEMENT for the
                // clause - line-granular tracking can't see it (the if line itself ran),
                // but the arm's branch hit count is exactly the clause's execution count.
                // nyc paints the TS equivalent (`if (x) return y;`) red this way.
                const armRange = util.getLocation(statement)?.range;
                const isInlineArm = armRange?.start.line === armRange?.end.line &&
                    armRange?.start.line + 1 === reserved.line;
                // Both arms anchor to the if-statement's line so the I/E badge appears
                // next to the `if` keyword in the rendered HTML, matching nyc's TS output.
                blockEntry.branches.push({
                    id: branchId,
                    line: reserved.line,
                    totalHit: 0,
                    ...(isInlineArm ? {
                        sc: armRange.start.character,
                        ec: armRange.end.character - 1
                    } : {})
                });

                const parsed = Parser.parse(this.getReportBranchHitFuncCallText(blockId, branchId, statement)).ast.statements[0] as ExpressionStatement;
                this.astEditor.addToArray(statement.statements, 0, parsed);
            },
            ForStatement: (ds, parent, owner, key) => {
                if (!ds.sourceInfo) {
                    return;
                }
                this.addStatement(ds, util.getStartPosition(ds).line);
                // token-text mutation must go through the editor so bsc's post-transpile
                // rollback restores the source AST - a later transpile of the same program
                // re-instruments from pristine tokens (same for while/for-each/try below)
                this.prefixKeywordWithLineReport(ds, ds.tokens.for, 'for');
            },
            TryCatchStatement: (tryCatch, parent, owner, key) => {
                if (!tryCatch.sourceInfo) {
                    return;
                }
                this.addStatement(tryCatch, util.getStartPosition(tryCatch).line);
                // Prefix the `try` token with a reportLine call so the try line gets counted
                // at runtime. Done via token-text mutation (same pattern as ForStatement /
                // WhileStatement / ForEachStatement) rather than arraySplice; splicing the
                // owner array mid-visit causes the walker to re-read owner[key] and skip
                // the try-statement's children.
                this.prefixKeywordWithLineReport(tryCatch, tryCatch.tokens.try, 'try');
                // try/catch arms are deliberately NOT branch-tracked - istanbul's TS
                // instrumenter doesn't treat them as branches either; an unexercised catch
                // shows up through statement coverage of its body lines.
            },
            IfStatement: (ifStatement, parent, owner, key) => {
                if (!ifStatement.sourceInfo) {
                    return;
                }
                const ifLine = util.getStartPosition(ifStatement).line;
                // Restructure over-long elseif ladders before the walker descends into them.
                // The compiler's &hae if-table is per-chain (~270 arms plain / ~260 once the
                // arm bodies carry instrumentation), so `else if` becomes `else` + nested `if`
                // every maxChainArms arms, which starts a fresh chain with identical semantics.
                if (!this.elseIfChildren.has(ifStatement)) {
                    this.splitLongIfChain(ifStatement);
                }
                if (isIfStatement(ifStatement.elseBranch)) {
                    this.elseIfChildren.add(ifStatement.elseBranch);
                }

                // Reserve a block.id for this if-statement; its then-branch and (optional)
                // else-branch will share it via the Block handler above. We also record the
                // if-statement's own line so paired branches anchor the I/E badge to the
                // `if` keyword rather than the first line of each branch's body.
                const reservedId = this.blockId++;
                this.allocatedIfBlocks.set(ifStatement, {
                    blockId: reservedId,
                    line: ifLine + 1
                });
                this.foundBlocks.push({
                    id: reservedId,
                    isIfArm: true,
                    branches: []
                });

                // The if-line hit is normally reported by rewriting the condition to
                // `RBS_CC_X_reportLine(N) and (<condition>)`. That adds one operator and one
                // call to the condition's expression, so budget-check it against the &hae
                // expression-complexity cap first.
                const stats = this.analyzeExpression(ifStatement.condition);
                const flatWrapsFit = this.instrumentedComplexity(stats, { leafWraps: true, condWrap: false }) <= this.expressionBudget;
                // A nested or else-if `if` on a line its function already reported must not
                // report again. Its arms are still branch-tracked; only the line hit is skipped.
                const lineAlreadyReported = this.isLineReportedByIf(ifStatement);
                const extractionPossible = !lineAlreadyReported && !flatWrapsFit && !stats.hasFunctionExpression;
                const condWrapCost = this.instrumentedComplexity(stats, { leafWraps: flatWrapsFit, condWrap: true });
                let wrapFits = condWrapCost <= this.expressionBudget;
                if (!wrapFits && extractionPossible) {
                    // The wrap only fits if helper extraction first shrinks the condition
                    // to a single call, so extract NOW rather than betting on the walker's
                    // descent doing it - an applied wrap has no rollback path, and shipping
                    // it after a failed extraction would exceed the &hae cap the budget
                    // exists to guard. Hop through parens/not the same way isInBooleanContext
                    // does to find the logical root.
                    let extractionRoot: Expression = ifStatement.condition;
                    while (isGroupingExpression(extractionRoot) || (isUnaryExpression(extractionRoot) && extractionRoot.tokens.operator.kind === TokenKind.Not)) {
                        extractionRoot = isGroupingExpression(extractionRoot) ? extractionRoot.expression : extractionRoot.right;
                    }
                    if (isBinaryExpression(extractionRoot) && this.isLogicalBinary(extractionRoot)) {
                        wrapFits = this.tryExtractBooleanExpression(extractionRoot);
                    }
                }
                if (lineAlreadyReported) {
                    this.addStatement(ifStatement, ifLine);
                } else if (wrapFits) {
                    this.addStatement(ifStatement, ifLine);
                    this.markLineReportedByIf(ifStatement);
                    const conditionWrap = this.brs.createBinaryExpression({
                        // Anchor to the if-statement's own range, NOT the condition's: other
                        // plugins (e.g. an is.* inliner) can graft replacement expressions into
                        // the condition that still carry ranges from a different source file,
                        // which would make this report a bogus line number.
                        left: this.createReportLineCallExpression(ifLine, ifStatement),
                        operator: this.brs.createToken(TokenKind.And),
                        right: this.brs.createGroupingExpression({
                            leftParen: this.brs.createToken(TokenKind.LeftParen),
                            rightParen: this.brs.createToken(TokenKind.RightParen),
                            expression: ifStatement.condition
                        })
                    });
                    // Mark our synthetic AND as processed so the BinaryExpression visitor doesn't
                    // try to wrap its operands - this And exists purely to fire reportLine before
                    // the user's condition runs, not as a real branch decision.
                    this.processedExpressions.add(conditionWrap);
                    // through the editor: a direct assignment would survive bsc's rollback
                    // and a second transpile would wrap the wrap, keeping a stale call to
                    // helpers that no longer exist in the new output
                    this.astEditor.setProperty(ifStatement as any, 'condition', conditionWrap);
                } else if (Array.isArray(owner)) {
                    // The condition is too hot to touch but this `if` sits in a statement list,
                    // so report its line with a plain statement inserted just before it.
                    this.addStatement(ifStatement, ifLine);
                    this.markLineReportedByIf(ifStatement);
                    this.convertStatementToCoverageStatement(ifStatement, owner, key);
                } else {
                    // An `else if` arm has no statement slot to fall back to; leave its line
                    // out of the report rather than risking an &hae on the device.
                    this.coverageWarnings.push(`line ${ifLine + 1}: else-if condition too complex to instrument; line hit not tracked`);
                }
            },
            GotoStatement: simpleStatement,
            ReturnStatement: simpleStatement,
            ExitStatement: simpleStatement,
            ContinueStatement: simpleStatement,
            ThrowStatement: simpleStatement,
            PrintStatement: simpleStatement,
            DottedSetStatement: simpleStatement,
            IndexedSetStatement: simpleStatement,
            IncrementStatement: simpleStatement,
            AugmentedAssignmentStatement: simpleStatement,
            WhileStatement: (ds) => {
                if (!ds.sourceInfo) {
                    return;
                }
                this.addStatement(ds, util.getStartPosition(ds).line);
                this.prefixKeywordWithLineReport(ds, ds.tokens.while, 'while');
            },
            ForEachStatement: (ds) => {
                if (!ds.sourceInfo) {
                    return;
                }
                this.addStatement(ds, util.getStartPosition(ds).line);
                this.prefixKeywordWithLineReport(ds, ds.tokens.forEach, 'for each');
            },
            AssignmentStatement: (ds, parent, owner, key) => {
                // a for-loop's init assignment belongs to the for line, not its own
                if (!isForStatement(parent)) {
                    simpleStatement(ds, parent, owner, key);
                }
            },
            ExpressionStatement: (ds, parent, owner, key) => {
                // never instrument our own injected RBS_CC_ calls
                if (isCallExpression(ds.expression) && isVariableExpression(ds.expression.callee) && ds.expression.callee.tokens.name.text.startsWith('RBS_CC_')) {
                    return;
                }
                simpleStatement(ds, parent, owner, key);
            },
            BinaryExpression: (expr, parent, owner, key) => {
                // Only instrument logical-style and/or operators. BS uses these tokens for both
                // bitwise (integer) and logical (boolean) cases - the branchValue wrap is
                // semantically inert for bitwise (just records hits and returns the value), and
                // for logical it captures short-circuit because BS won't evaluate the wrapped
                // right side when the left short-circuits.
                if (!this.isLogicalBinary(expr)) {
                    return;
                }
                if (this.processedExpressions.has(expr)) {
                    return;
                }
                // The walker visits outer expressions first, so an unprocessed logical binary
                // here is the root of a logical tree (inner same-op nodes get consumed below).
                const stats = this.analyzeExpression(expr);
                if (this.instrumentedComplexity(stats, { leafWraps: true, condWrap: false }) <= this.expressionBudget) {
                    this.applyFlatLeafWraps(expr);
                    return;
                }
                // Too complex to wrap in place without risking &hae on-device. When the value
                // feeds a boolean context (if/while condition) the whole tree can be extracted
                // into a generated helper that lowers it to a short-circuit ladder of simple
                // statements - full branch fidelity with no expression-size ceiling.
                if (process.env.RBS_CC_DEBUG) {
                    console.log(`[rbs-cc-debug] line ${(util.getStartPosition(expr)?.line ?? 0) + 1}: hasFn=${stats.hasFunctionExpression} boolCtx=${this.isInBooleanContext(expr)}`);
                }
                if (!stats.hasFunctionExpression && this.isInBooleanContext(expr) && this.tryExtractBooleanExpression(expr)) {
                    return;
                }
                this.markLogicalSubtreeProcessed(expr);
                this.coverageWarnings.push(`line ${(util.getStartPosition(expr)?.line ?? 0) + 1}: expression too complex to instrument for branch coverage; branch hits in it are not tracked`);
            },
            NullCoalescingExpression: (expr) => {
                if (this.processedExpressions.has(expr)) {
                    return;
                }
                this.processedExpressions.add(expr);
                if (this.isForeignExpression(expr.consequent) || this.isForeignExpression(expr.alternate)) {
                    return;
                }

                // Same model as ternary: branch 0 = consequent (left side / `??`'s primary),
                // branch 1 = alternate (right side, only runs when consequent was nullish).
                // Wrapping both arms with branchValue: branch 0 fires every evaluation since
                // BS always evaluates the consequent to null-check it; branch 1 fires only
                // when alternate runs. The renderer flags the missed alternate in yellow,
                // which is the case worth catching.
                const blockId = this.blockId++;
                this.foundBlocks.push({
                    id: blockId,
                    isIfArm: false,
                    branches: [
                        {
                            id: 0,
                            ...this.branchAnchor(expr.consequent),
                            totalHit: 0
                        },
                        {
                            id: 1,
                            ...this.branchAnchor(expr.alternate),
                            totalHit: 0
                        }
                    ]
                });

                const wrappedConsequent = this.wrapBranchValue(blockId, 0, expr.consequent);
                const wrappedAlternate = this.wrapBranchValue(blockId, 1, expr.alternate);
                this.astEditor.setProperty(expr, 'consequent', wrappedConsequent);
                this.astEditor.setProperty(expr, 'alternate', wrappedAlternate);
            },
            TernaryExpression: (ternary) => {
                if (this.processedExpressions.has(ternary)) {
                    return;
                }
                this.processedExpressions.add(ternary);
                if (this.isForeignExpression(ternary.consequent) || this.isForeignExpression(ternary.alternate)) {
                    return;
                }

                // Reserve a 2-arm block: branch 0 = consequent (truthy), branch 1 = alternate (falsy).
                // Anchor each arm to its own start line and column so the I/E badge lands right
                // before the missed arm in the rendered HTML, rather than at the start of the line.
                const blockId = this.blockId++;
                // Columns are 0-indexed (LSP convention) - matches what Istanbul's annotator
                // expects, no further conversion needed in the renderer. End columns are stored
                // inclusive (last character index) since Istanbul's annotator does `endCol + 1`
                // when computing the wrap range.
                this.foundBlocks.push({
                    id: blockId,
                    isIfArm: false,
                    branches: [
                        {
                            id: 0,
                            ...this.branchAnchor(ternary.consequent),
                            totalHit: 0
                        },
                        {
                            id: 1,
                            ...this.branchAnchor(ternary.alternate),
                            totalHit: 0
                        }
                    ]
                });

                // Wrap each arm with a branchValue helper call. The original sub-expressions are
                // grafted in as the third argument so the walker can still descend into them
                // (catches nested ternaries/expressions).
                const wrappedConsequent = this.wrapBranchValue(blockId, 0, ternary.consequent);
                const wrappedAlternate = this.wrapBranchValue(blockId, 1, ternary.alternate);
                this.astEditor.setProperty(ternary, 'consequent', wrappedConsequent);
                this.astEditor.setProperty(ternary, 'alternate', wrappedAlternate);
            }
        });
        // Only the conditional compile branches the device compiles are instrumented (and
        // counted), matching how code excluded by `#if` never reaches the device at all.
        this.liveConditionalCompileBlocks = this.findLiveConditionalCompileBlocks(file);
        file.ast.walk(this.onlyLiveCode(this.fileMode === 'functionOnly' ? functionOnlyVisitor : fullVisitor), { walkMode: this.withAllConditionalCompileBlocks(WalkMode.visitAllRecursive) });

        // Apply queued reportFunction insertions now that the walk is finished. Doing this
        // during the walk would shift the function body's first statement and prevent the
        // walker from descending into that statement's children. See pendingFunctionReports above.
        for (const { func, callText } of this.pendingFunctionReports) {
            const parsed = Parser.parse(callText).ast.statements[0] as ExpressionStatement;
            // A child-class constructor's super() call must remain the FIRST statement:
            // brighterscript's class transpiler splices field initializers at index 1
            // whenever the class has a parent, assuming statement 0 is the super call.
            // Inserting ahead of it would run the field initializers before super.
            const index = this.isSuperCallStatement(func.body.statements[0]) ? 1 : 0;
            this.astEditor.addToArray(func.body.statements, index, parsed);
        }

        // Apply queued reportLine inserts. Look up each statement's current position in its
        // parent array because other queued inserts may have shifted it.
        for (const { owner, statement, callText } of this.pendingLineReports) {
            const idx = Array.isArray(owner) ? owner.indexOf(statement) : -1;
            if (idx < 0) {
                continue;
            }
            const parsed = Parser.parse(callText).ast.statements[0] as ExpressionStatement;
            // The super() call must stay at index 0 (see above), so its own line report
            // goes after it instead of before.
            const insertAt = idx === 0 && this.isSuperCallStatement(statement) ? 1 : idx;
            this.astEditor.arraySplice(owner, insertAt, 0, parsed);
            this.addedStatements.add(parsed);
        }

        // Append any condition-helper functions generated by tryExtractBooleanExpression.
        for (const { helper, namespace } of this.pendingHelpers) {
            const body = namespace ? namespace.body : file.ast;
            this.astEditor.arrayPush(body.statements, helper);
            //link the helper (and the expressions grafted into it) into the AST
            walkArray(body.statements, () => { }, { walkMode: WalkMode.visitAllRecursive }, body, (statement) => statement === helper);
            this.addedStatements.add(helper);
        }

        this.addBrsAPIText(file, astEditor);

        this.baseCoverageReport.files[this.fileId] = {
            sourceFile: file.destPath.replace('pkg:', '.').replace(/\\/g, '/'),
            sourcePath: this.repoRelativeSourcePath(file.srcPath),
            lines: this.foundLines.sort((a, b) => a.lineNumber - b.lineNumber),
            lineTotalFound: this.foundLines.length,
            lineTotalHit: 0,
            functions: this.foundFunctions.sort((a, b) => a.startLine - b.startLine),
            functionTotalFound: this.foundFunctions.length,
            functionTotalHit: 0,
            blocks: this.foundBlocks,
            branchTotalFound: this.foundBlocks.reduce((currentCount, block) => currentCount + block.branches.length, 0),
            branchTotalHit: 0
        };

        for (const message of this.coverageWarnings) {
            console.log(`[rooibos coverage] ${file.pkgPath}: ${message}`);
        }
    }

    /**
     * Finds the `#if`/`#else` blocks the device compiles - the single source of truth for
     * conditional compile liveness in every walk over this file. The device evaluates the file
     * in source order, starting from the manifest's bs_const values: each `#const` takes effect
     * only when it sits in a compiled branch, and each `#if` sees only the constants declared
     * before it (a name never declared in a compiled branch is false). bsc's walker evaluates
     * each `#if` against the map it is given at the moment it reaches it, so declaring constants
     * into that map as the walk passes them replays exactly that.
     */
    private findLiveConditionalCompileBlocks(file: BrsFile): Set<Block> {
        const bsConsts = this.createSeededConditionalCompileConstants(file);
        const liveBlocks = new Set<Block>();
        this.hasConditionalCompile = false;
        file.ast.walk(createVisitor({
            // every outermost `#if` is in compiled code, so this sees at least one if the file has any
            ConditionalCompileStatement: () => {
                this.hasConditionalCompile = true;
            },
            ConditionalCompileConstStatement: (statement) => {
                this.declareConditionalCompileConstant(statement, bsConsts);
            },
            Block: (block, parent) => {
                if (isConditionalCompileStatement(parent)) {
                    liveBlocks.add(block);
                }
            }
        }), { walkMode: WalkMode.visitStatementsRecursive, bsConsts: bsConsts });
        return liveBlocks;
    }

    /**
     * Every walk visits all conditional compile blocks and leaves the liveness decision to
     * `onlyLiveCode`, rather than letting bsc's walker evaluate `#if`s on its own.
     */
    private withAllConditionalCompileBlocks(walkMode: number): number {
        // eslint-disable-next-line no-bitwise
        return walkMode | InternalWalkMode.visitFalseConditionalCompilationBlocks;
    }

    /** Wraps a visitor so it never sees code in a conditional compile block the device doesn't compile. */
    private onlyLiveCode<T extends (node: AstNode, parent?: AstNode, owner?: any, key?: any) => any>(visitor: T): T {
        return ((node: AstNode, parent?: AstNode, owner?: any, key?: any) => {
            return this.isInLiveCode(node) ? visitor(node, parent, owner, key) : undefined;
        }) as T;
    }

    private isInLiveCode(node: AstNode): boolean {
        if (!this.hasConditionalCompile) {
            return true;
        }
        let child = node;
        let ancestor = node.parent;
        while (ancestor) {
            if (isConditionalCompileStatement(ancestor) && isBlock(child) && !this.liveConditionalCompileBlocks.has(child)) {
                return false;
            }
            child = ancestor;
            ancestor = ancestor.parent;
        }
        return true;
    }

    /** The manifest's bs_const values, plus the `true`/`false` literals bsc looks up by their (lower-cased) text. */
    private createSeededConditionalCompileConstants(file: BrsFile): Map<string, boolean> {
        const bsConsts = new Map<string, boolean>(file.ast.getBsConsts() ?? []);
        bsConsts.set('true', true);
        bsConsts.set('false', false);
        return bsConsts;
    }

    private declareConditionalCompileConstant(statement: ConditionalCompileConstStatement, bsConsts: Map<string, boolean>) {
        const value = statement.assignment.value;
        let isTrue = false;
        if (isLiteralExpression(value)) {
            isTrue = value.tokens.value.text.toLowerCase() === 'true';
        } else if (isVariableExpression(value)) {
            isTrue = bsConsts.get(value.tokens.name.text.toLowerCase()) === true;
        }
        bsConsts.set(statement.assignment.tokens.name.text.toLowerCase(), isTrue);
    }

    /**
     * Resolves the single project root every `FileCoverage.sourcePath` is recorded relative
     * to: the git root above the program's `rootDir`, or `rootDir` itself when there is no
     * git checkout. Called once per program rather than per file - build and test run are
     * now expected to happen on the same machine, so this root is recorded into the model
     * for the CLI to read back instead of being re-derived (or guessed) at report time.
     */
    private resolveProjectRoot(program: Program): string {
        const rootDir = path.resolve(program.options.rootDir ?? process.cwd());
        return this.findGitRoot(rootDir) ?? rootDir;
    }

    /**
     * Path of the original source file relative to `this.projectRoot` (posix separators),
     * recorded so host-side tooling can map pkg paths back to real repository paths
     * (Coveralls SF rewriting, HTML source resolution). Files outside the project root
     * resolve to a `../`-prefixed path, which still resolves correctly on disk. Undefined
     * only when `srcPath` itself is undefined.
     */
    private repoRelativeSourcePath(srcPath: string | undefined): string | undefined {
        if (!srcPath) {
            return undefined;
        }
        return path.relative(this.projectRoot, path.resolve(srcPath)).replace(/\\/g, '/');
    }

    private findGitRoot(startDir: string): string | undefined {
        let dir = startDir;
        while (true) {
            if (fs.existsSync(path.join(dir, '.git'))) {
                return dir;
            }
            const parent = path.dirname(dir);
            if (parent === dir) {
                return undefined;
            }
            dir = parent;
        }
    }

    private isLogicalBinary(node: any): node is BinaryExpression {
        return isBinaryExpression(node) && (node.tokens.operator.kind === TokenKind.And || node.tokens.operator.kind === TokenKind.Or);
    }

    /**
     * Line/column anchor for a branch entry. Other plugins (e.g. an expression inliner) can
     * graft replacement expressions into a statement that still carry positions from a
     * DIFFERENT source file; using those verbatim would put branch badges on nonsense
     * lines and could collide with real lines elsewhere in this file. When an expression
     * doesn't sit inside its containing statement, anchor to the statement's start line
     * and drop the column wrap.
     */
    private branchAnchor(expr: Expression): { line: number; column?: number; endColumn?: number } {
        const statement = expr.findAncestor<Statement>(isStatement);
        if (statement && this.isOutside(expr, statement)) {
            return { line: (util.getStartPosition(statement)?.line ?? 0) + 1 };
        }
        // Column ranges are only meaningful for single-line expressions: a multi-line
        // arm's end column belongs to a different line, and pinning it to the start line
        // would hand Istanbul an inverted (end-before-start) span that garbles the HTML
        // highlight. Multi-line arms anchor by line/indent instead, like if-arm blocks.
        const range = util.getLocation(expr)?.range;
        if (range?.start.line !== range?.end.line) {
            return { line: range?.start.line + 1 };
        }
        return {
            line: range?.start.line + 1,
            column: range?.start.character,
            endColumn: range?.end.character - 1
        };
    }

    /**
     * True when this expression doesn't sit inside its containing statement - the
     * fingerprint of code grafted in by another plugin (e.g. an expression inliner), whose
     * positions point into a different source file. Branch entries for such code would render
     * as misplaced badges for logic the user cannot see in this file (nyc on TS reports
     * nothing for build-time-inlined helpers either), so branch instrumentation skips it.
     */
    private isForeignExpression(expr: Expression): boolean {
        const statement = expr.findAncestor<Statement>(isStatement);
        return !!statement && this.isOutside(expr, statement);
    }

    /**
     * True when `node` doesn't start inside `container` in the same source.
     * Creator-built nodes have no source at all, so they count as outside
     */
    private isOutside(node: Locatable | undefined, container: Locatable | undefined): boolean {
        if (!node?.sourceInfo || !container?.sourceInfo) {
            return true;
        }
        return node.sourceInfo !== container.sourceInfo ||
            node.startPosition < container.startPosition ||
            node.startPosition > container.endPosition;
    }

    /**
     * Collects the complexity facts the &hae budget formula needs from one expression
     * subtree. Anonymous function bodies are NOT entered - they compile as separate
     * functions with their own limits.
     */
    private analyzeExpression(root: Expression): ExpressionStats {
        const stats: ExpressionStats = {
            logicalOps: 0,
            calls: 0,
            runs: 0,
            logicalOpsInCalls: 0,
            hasFunctionExpression: false
        };
        const visit = (node: any, callDepth: number, parentLogicalOp: TokenKind | null) => {
            if (!node || typeof node !== 'object') {
                return;
            }
            if (isFunctionExpression(node)) {
                stats.hasFunctionExpression = true;
                return;
            }
            if (this.isLogicalBinary(node)) {
                stats.logicalOps++;
                stats.logicalOpsInCalls += callDepth;
                if (parentLogicalOp !== node.tokens.operator.kind) {
                    stats.runs++;
                }
                visit(node.left, callDepth, node.tokens.operator.kind);
                visit(node.right, callDepth, node.tokens.operator.kind);
                return;
            }
            if (isCallExpression(node) || isCallfuncExpression(node)) {
                stats.calls++;
                visit(node.callee, callDepth, null);
                for (const arg of node.args ?? []) {
                    visit(arg, callDepth + 1, null);
                }
                return;
            }
            if (isGroupingExpression(node)) {
                // parens are transparent for complexity, but they do end a same-op run
                visit(node.expression, callDepth, null);
                return;
            }
            if (isBinaryExpression(node)) {
                visit(node.left, callDepth, null);
                visit(node.right, callDepth, null);
                return;
            }
            if (isUnaryExpression(node)) {
                visit(node.right, callDepth, null);
                return;
            }
            if (isDottedGetExpression(node)) {
                visit(node.obj, callDepth, null);
                return;
            }
            if (isIndexedGetExpression(node)) {
                visit(node.obj, callDepth, null);
                for (const index of node.indexes ?? []) {
                    visit(index, callDepth, null);
                }
                return;
            }
            if (isTernaryExpression(node)) {
                visit(node.test, callDepth, null);
                visit(node.consequent, callDepth, null);
                visit(node.alternate, callDepth, null);
                return;
            }
            if (isNullCoalescingExpression(node)) {
                visit(node.consequent, callDepth, null);
                visit(node.alternate, callDepth, null);
                return;
            }
            if (isArrayLiteralExpression(node)) {
                for (const element of node.elements) {
                    visit(element, callDepth, null);
                }
                return;
            }
            if (isAALiteralExpression(node)) {
                for (const element of node.elements) {
                    visit(element, callDepth, null);
                }
                return;
            }
            if (isAAMemberExpression(node)) {
                visit((node as any).value, callDepth, null);
            }
            // literals / variable refs / everything else: no complexity contribution
        };
        visit(root, 0, null);
        return stats;
    }

    /**
     * Projects the &hae complexity of an expression after instrumentation. Calibrated
     * against on-device measurements: plain operator chains die at ~29 units, so operators
     * cost 1, calls cost 0.3, and every operator nested inside a call argument costs an
     * extra 0.5 (nesting is what made the old recursive wrap die at 8 terms).
     */
    private instrumentedComplexity(stats: ExpressionStats, options: { leafWraps: boolean; condWrap: boolean }): number {
        const leaves = stats.logicalOps + stats.runs;
        const logicalOps = stats.logicalOps + (options.condWrap ? 1 : 0);
        const calls = stats.calls + (options.leafWraps ? leaves : 0) + (options.condWrap ? 1 : 0);
        const nestingPenalty = stats.logicalOpsInCalls + (options.leafWraps ? Math.max(0, stats.runs - 1) : 0);
        return logicalOps + (0.3 * calls) + (0.5 * nestingPenalty);
    }

    /**
     * Istanbul-style binary-expr instrumentation: collect the maximal run of same-operator
     * operands and wrap each LEAF in a branchValue call sharing one block id -
     * `bv(g,0,a) or bv(g,1,b) or bv(g,2,c)`. Wrap depth stays constant no matter how long
     * the chain is; the old recursive scheme nested each wrap inside the next one's
     * argument and hit the &hae expression cap at just 8 terms.
     */
    private applyFlatLeafWraps(root: BinaryExpression) {
        const opKind = root.tokens.operator.kind;
        const leaves: Array<{ holder: BinaryExpression; side: 'left' | 'right'; node: Expression }> = [];
        const collect = (bin: BinaryExpression) => {
            this.processedExpressions.add(bin);
            for (const side of ['left', 'right'] as const) {
                const child = bin[side];
                if (isBinaryExpression(child) && child.tokens.operator.kind === opKind) {
                    collect(child);
                } else {
                    leaves.push({ holder: bin, side: side, node: child });
                }
            }
        };
        collect(root);

        // Skip branch instrumentation when the run contains inliner-grafted operands - see
        // isForeignExpression. The run's binaries are already marked processed by collect(),
        // and line coverage (statement-anchored) is unaffected.
        if (leaves.some(leaf => this.isForeignExpression(leaf.node))) {
            return;
        }

        const blockId = this.blockId++;
        this.foundBlocks.push({
            id: blockId,
            isIfArm: false,
            branches: leaves.map((leaf, index) => ({
                id: index,
                ...this.branchAnchor(leaf.node),
                totalHit: 0
            }))
        });
        leaves.forEach((leaf, index) => {
            this.astEditor.setProperty(leaf.holder as any, leaf.side, this.wrapBranchValue(blockId, index, leaf.node));
        });
    }

    /** Marks every logical/ternary/?? node in the subtree processed so no visitor touches it. */
    private markLogicalSubtreeProcessed(root: Expression) {
        this.processedExpressions.add(root);
        root.walk(createVisitor({
            BinaryExpression: (e) => {
                if (this.isLogicalBinary(e)) {
                    this.processedExpressions.add(e);
                }
            },
            TernaryExpression: (e) => {
                this.processedExpressions.add(e);
            },
            NullCoalescingExpression: (e) => {
                this.processedExpressions.add(e);
            }
        }), { walkMode: WalkMode.visitExpressionsRecursive });
    }

    /**
     * True when the expression's value flows directly into an if/while condition (possibly
     * through parens, `not`, or our own synthetic reportLine and-wrap). Extraction is
     * limited to that context to keep the rewrite surface small and auditable. Note that
     * integer operands are legal here - `if 1 and 2` compiles and takes the FALSE branch
     * (bitwise and/or, measured on-device) - which is why the generated ladder folds each
     * operand with the native operator instead of relying on truthiness (see
     * emitBooleanLadderRoot).
     */
    private isInBooleanContext(node: Expression): boolean {
        let child: any = node;
        let ancestor: any = child.parent;
        while (ancestor) {
            if (isGroupingExpression(ancestor) && ancestor.expression === child) {
                child = ancestor;
                ancestor = ancestor.parent;
                continue;
            }
            if (isUnaryExpression(ancestor) && ancestor.tokens.operator.kind === TokenKind.Not && ancestor.right === child) {
                child = ancestor;
                ancestor = ancestor.parent;
                continue;
            }
            // our synthetic `reportLine(n) and (cond)` wrap is transparent
            if (this.isLogicalBinary(ancestor) && this.processedExpressions.has(ancestor) && ancestor.right === child) {
                child = ancestor;
                ancestor = ancestor.parent;
                continue;
            }
            if (isIfStatement(ancestor)) {
                return ancestor.condition === child;
            }
            if (isWhileStatement(ancestor)) {
                return ancestor.condition === child;
            }
            return false;
        }
        return false;
    }

    /**
     * Full-fidelity fallback for conditions too complex to wrap in place: move the logical
     * tree into a generated helper function where it is lowered to a ladder of trivial
     * single-leaf if-statements (statements are effectively unlimited on-device). The
     * original expression is replaced with a plain call to the helper. The ladder is
     * semantics-exact for boolean AND integer/float (bitwise/numeric) operands: values are
     * identical and every leaf is evaluated exactly when the device would evaluate it in
     * the original expression (see emitBooleanLadderRoot for the measured short-circuit
     * rule). Locals referenced by the expression are passed as parameters; `m` flows
     * through automatically because plain function calls keep the caller's `m` (the same
     * mechanism every injected RBS_CC_* helper already relies on).
     */
    private tryExtractBooleanExpression(root: BinaryExpression): boolean {
        const debug = process.env.RBS_CC_DEBUG ? (msg: string) => console.log(`[rbs-cc-debug] extract: ${msg}`) : undefined;
        const func = root.findAncestor<FunctionExpression>(isFunctionExpression);
        if (!func) {
            debug?.('no ancestor function');
            return false;
        }
        const localNames = this.collectLocalNames(func);
        const freeVars = this.collectFreeVariables(root, localNames);
        if (freeVars.length > CodeCoverageProcessor.MAX_HELPER_PARAMS) {
            debug?.(`too many free vars (${freeVars.length})`);
            return false;
        }
        const tree = this.normalizeLogicalTree(root);
        if (tree.op === undefined) {
            debug?.('tree normalized to a leaf');
            return false;
        }
        this.ladderStatement = root.findAncestor<Statement>(isStatement);

        // Generate the ladder body (records block/branch entries as it goes, so count the
        // rollback point first in case we bail on size).
        const foundBlocksMark = this.foundBlocks.length;
        const blockIdMark = this.blockId;
        const leafExpressions: Expression[] = [];
        const lines: string[] = [];
        this.emitBooleanLadderRoot(tree, leafExpressions, lines);
        if (lines.length > CodeCoverageProcessor.MAX_HELPER_LINES) {
            debug?.(`ladder too long (${lines.length} lines)`);
            this.foundBlocks.length = foundBlocksMark;
            this.blockId = blockIdMark;
            return false;
        }

        const helperName = `RBS_CC_${this.fileId}_cx${this.helperCounter++}`;
        // The helper is declared in the same namespace as the function it was extracted from:
        // bsc resolves namespace-relative references (`isReady()` for `ns.isReady()`) through the
        // node's ancestors when it transpiles, so the grafted leaves must stay inside that
        // namespace. The call site then uses the helper's full transpiled name.
        const namespace = func.findAncestor<NamespaceStatement>(isNamespaceStatement);
        const helperCallName = namespace ? `${namespace.getName(ParseMode.BrightScript)}_${helperName}` : helperName;
        const paramList = freeVars.join(', ');
        const helperSource = `function ${helperName}(${paramList})\n${lines.join('\n')}\nend function`;
        const parsed = Parser.parse(helperSource, { mode: ParseMode.BrighterScript }).ast.statements[0] as FunctionStatement;
        if (!parsed) {
            debug?.('helper failed to parse');
            this.foundBlocks.length = foundBlocksMark;
            this.blockId = blockIdMark;
            return false;
        }

        // Graft the original leaf expressions into the placeholder slots so they transpile
        // with all their original semantics (same technique as wrapBranchValue). Placeholders
        // appear either as a branchValue argument or as a bare assignment value (block-less
        // runs), so match the placeholder variable itself and replace it in its owner. Repeat
        // slots receive clones - they share the leaf's block/branch ids, which keeps reported
        // hits correct no matter which copy executes.
        const graftedIndexes = new Set<number>();
        parsed.walk(createVisitor({
            VariableExpression: (variable, parent, owner, key) => {
                if (!variable.tokens.name.text.startsWith('__rbs_ph_') || owner === undefined || key === undefined) {
                    return;
                }
                const index = parseInt(variable.tokens.name.text.slice('__rbs_ph_'.length), 10);
                const original = leafExpressions[index];
                owner[key] = graftedIndexes.has(index) ? (original as any).clone() : original;
                graftedIndexes.add(index);
            }
        }), { walkMode: WalkMode.visitAllRecursive });
        if (graftedIndexes.size !== leafExpressions.length) {
            debug?.(`graft mismatch (${graftedIndexes.size} of ${leafExpressions.length})`);
            this.foundBlocks.length = foundBlocksMark;
            this.blockId = blockIdMark;
            return false;
        }

        // Swap the original expression for `helperName(args...)`.
        const template = Parser.parse(`__rbs_extracted__ = ${helperCallName}(${paramList})`).ast.statements[0] as AssignmentStatement;
        if (!this.replaceExpression(root, template.value)) {
            debug?.('could not replace expression in parent');
            this.foundBlocks.length = foundBlocksMark;
            this.blockId = blockIdMark;
            return false;
        }

        this.pendingHelpers.push({ helper: parsed, namespace: namespace });
        this.markLogicalSubtreeProcessed(root);
        return true;
    }

    /** Every local name in scope in the given function: parameters plus all assignment targets. */
    private collectLocalNames(func: FunctionExpression): Set<string> {
        const names = new Set<string>();
        for (const param of func.parameters ?? []) {
            names.add(param.tokens.name.text.toLowerCase());
        }
        func.body.walk(this.onlyLiveCode(createVisitor({
            AssignmentStatement: (s) => {
                names.add(s.tokens.name.text.toLowerCase());
            },
            ForEachStatement: (s) => {
                const item = s.tokens.item?.text;
                if (item) {
                    names.add(item.toLowerCase());
                }
            },
            CatchStatement: (s) => {
                if (isVariableExpression(s.exceptionVariableExpression)) {
                    names.add(s.exceptionVariableExpression.tokens.name.text.toLowerCase());
                }
            },
            IncrementStatement: (s) => {
                if (isVariableExpression(s.value)) {
                    names.add(s.value.tokens.name.text.toLowerCase());
                }
            }
        })), { walkMode: this.withAllConditionalCompileBlocks(WalkMode.visitStatementsRecursive) });
        return names;
    }

    /**
     * Variables the expression reads that are locals of the enclosing function (these must
     * be passed into the extraction helper). Non-local names - global functions, enums,
     * consts, namespaces - resolve identically inside the helper because it lives in the
     * same file. `m` is excluded: plain calls keep the caller's `m`.
     */
    private collectFreeVariables(root: Expression, localNames: Set<string>): string[] {
        const names: string[] = [];
        const seen = new Set<string>();
        root.walk(createVisitor({
            VariableExpression: (variable) => {
                const text = variable.tokens.name.text;
                const lower = text.toLowerCase();
                if (lower === 'm' || !localNames.has(lower) || seen.has(lower)) {
                    return;
                }
                seen.add(lower);
                names.push(text);
            }
        }), { walkMode: WalkMode.visitExpressionsRecursive });
        return names;
    }

    /**
     * Flattens a logical expression into op-runs. Parens around a same-op subchain are
     * flattened too (safe: short-circuit evaluation order is unchanged for associative
     * same-op grouping); different-op subtrees become child nodes.
     */
    private normalizeLogicalTree(expr: Expression): LogicalTreeNode {
        let node: Expression = expr;
        while (isGroupingExpression(node)) {
            node = node.expression;
        }
        if (this.isLogicalBinary(node)) {
            const binary = node;
            const op = binary.tokens.operator.kind === TokenKind.And ? 'and' : 'or';
            const children: LogicalTreeNode[] = [];
            const gather = (candidate: Expression) => {
                let inner: Expression = candidate;
                while (isGroupingExpression(inner)) {
                    inner = inner.expression;
                }
                if (this.isLogicalBinary(inner) && ((inner.tokens.operator.kind === TokenKind.And ? 'and' : 'or') === op)) {
                    gather(inner.left);
                    gather(inner.right);
                } else {
                    children.push(this.normalizeLogicalTree(inner));
                }
            };
            gather(binary.left);
            gather(binary.right);
            return { op: op, children: children, node: binary };
        }
        return { leaf: node, node: node };
    }

    /**
     * Emits the helper's body: the logical tree is evaluated into a single reused result
     * variable, one leaf per statement. Each step folds the operand in with the NATIVE
     * operator (`__rbs_r = __rbs_r and <leaf>`), never a bare reassignment, so the value of
     * __rbs_r is exact for booleans (logical) AND integers/floats (bitwise/numeric:
     * `1 and 2` must stay 0, not the truthiness of the last operand). The guard ifs between
     * operands replicate the device's own short-circuit rule, which is decided purely by
     * the LEFT operand's type (measured on-device 2026-08-10): a boolean false/true -
     * intrinsic Boolean or boxed roBoolean alike - short-circuits an and/or-run and the
     * right operand is never evaluated regardless of its type, while an integer or float
     * left operand ALWAYS evaluates the right operand, even when the result is already
     * determined (`0 and f()` still calls f). Hence the guard
     * `(type(__rbs_r) <> "Boolean" and type(__rbs_r) <> "roBoolean") or [not] __rbs_r`:
     * non-boolean accumulators never skip, boolean ones skip exactly when the runtime would.
     */
    private emitBooleanLadderRoot(tree: LogicalTreeNode, leafExpressions: Expression[], lines: string[]) {
        this.emitEval(tree, null, leafExpressions, lines, '    ', 0);
        lines.push('    return __rbs_r');
    }

    /**
     * Emits statements that leave `node`'s value in __rbs_r. `entryMark` is the (block,
     * branch) slot recording that evaluation reached this operand of the parent run - for
     * leaves the branchValue wrap itself records it, for sub-runs a bare reportBranch does.
     * `depth` names the per-nesting-level temp (`__rbs_t<depth>`) that holds the parent
     * run's accumulated value across a sub-run's evaluation.
     */
    private emitEval(node: LogicalTreeNode, entryMark: { blockId: number; branchId: number } | null, leafExpressions: Expression[], lines: string[], indent: string, depth: number) {
        if (node.op === undefined) {
            const valueText = entryMark
                ? this.ladderLeafCall(entryMark.blockId, entryMark.branchId, node.leaf, leafExpressions)
                : this.ladderPlainLeaf(node.leaf, leafExpressions);
            lines.push(`${indent}__rbs_r = ${valueText}`);
            return;
        }
        if (entryMark) {
            lines.push(`${indent}RBS_CC_${this.fileId}_reportBranch(${entryMark.blockId}, ${entryMark.branchId})`);
        }
        const children = node.children;
        // Runs containing inliner-grafted operands get no block - branch entries for code
        // the user cannot see in this file would render as misplaced badges.
        const blockEligible = !children.some(child => this.isForeignLadderNode(child));
        const blockId = blockEligible ? this.allocateLadderBlock(children) : -1;
        const markFor = (index: number) => (blockEligible ? { blockId: blockId, branchId: index } : null);
        this.emitEval(children[0], markFor(0), leafExpressions, lines, indent, depth);
        for (let i = 1; i < children.length; i++) {
            lines.push(node.op === 'and'
                ? `${indent}if (type(__rbs_r) <> "Boolean" and type(__rbs_r) <> "roBoolean") or __rbs_r`
                : `${indent}if (type(__rbs_r) <> "Boolean" and type(__rbs_r) <> "roBoolean") or not __rbs_r`);
            const innerIndent = `${indent}    `;
            const child = children[i];
            if (child.op === undefined) {
                const mark = markFor(i);
                const valueText = mark
                    ? this.ladderLeafCall(mark.blockId, mark.branchId, child.leaf, leafExpressions)
                    : this.ladderPlainLeaf(child.leaf, leafExpressions);
                lines.push(`${innerIndent}__rbs_r = __rbs_r ${node.op} ${valueText}`);
            } else {
                // Sub-run: park the accumulated value, evaluate the sub-run into __rbs_r,
                // then fold with the native operator (temp is consumed before any sibling
                // at this depth saves into it again, so per-depth naming is collision-free).
                lines.push(`${innerIndent}__rbs_t${depth} = __rbs_r`);
                this.emitEval(child, markFor(i), leafExpressions, lines, innerIndent, depth + 1);
                lines.push(`${innerIndent}__rbs_r = __rbs_t${depth} ${node.op} __rbs_r`);
            }
        }
        for (let i = 1; i < children.length; i++) {
            lines.push(`${indent}end if`);
        }
    }

    /** One coverage block per op-run, one branch per operand - same shape flat wraps produce. */
    private allocateLadderBlock(children: LogicalTreeNode[]): number {
        const blockId = this.blockId++;
        this.foundBlocks.push({
            id: blockId,
            isIfArm: false,
            branches: children.map((child, index) => {
                if (child.leaf) {
                    return { id: index, ...this.branchAnchor(child.leaf), totalHit: 0 };
                }
                // op-run child: clamp its (possibly inliner-grafted) position to the statement
                // being extracted, same rule as branchAnchor
                const statement = this.ladderStatement;
                if (statement?.sourceInfo && this.isOutside(child.node, statement)) {
                    return { id: index, line: util.getStartPosition(statement).line + 1, totalHit: 0 };
                }
                const childRange = util.getLocation(child.node).range;
                // multi-line runs get no column range, same rule as branchAnchor
                if (childRange.start.line !== childRange.end.line) {
                    return { id: index, line: childRange.start.line + 1, totalHit: 0 };
                }
                return {
                    id: index,
                    line: childRange.start.line + 1,
                    column: childRange.start.character,
                    endColumn: childRange.end.character - 1,
                    totalHit: 0
                };
            })
        });
        return blockId;
    }

    private ladderLeafCall(blockId: number, branchId: number, leaf: Expression, leafExpressions: Expression[]): string {
        const index = leafExpressions.length;
        leafExpressions.push(leaf);
        return `RBS_CC_${this.fileId}_branchValue(${blockId}, ${branchId}, __rbs_ph_${index}__)`;
    }

    /** Placeholder without a branchValue wrap - used for leaves whose run has no block. */
    private ladderPlainLeaf(leaf: Expression, leafExpressions: Expression[]): string {
        const index = leafExpressions.length;
        leafExpressions.push(leaf);
        return `__rbs_ph_${index}__`;
    }

    /** True when a ladder node (leaf or sub-run) carries an inliner-grafted foreign position. */
    private isForeignLadderNode(node: LogicalTreeNode): boolean {
        if (node.leaf) {
            return this.isForeignExpression(node.leaf);
        }
        if (!node.node?.sourceInfo) {
            return true;
        }
        if (!this.ladderStatement?.sourceInfo) {
            return false;
        }
        return this.isOutside(node.node, this.ladderStatement);
    }


    /** Replaces `target` with `replacement` in target's parent, wherever it is referenced. */
    private replaceExpression(target: Expression, replacement: Expression): boolean {
        const parent: any = target.parent;
        if (!parent) {
            return false;
        }
        for (const key of ['expression', 'condition', 'left', 'right', 'value', 'obj', 'index', 'test', 'consequent', 'alternate']) {
            if (parent[key] === target) {
                this.astEditor.setProperty(parent, key, replacement);
                return true;
            }
        }
        if (Array.isArray(parent.args)) {
            const index = parent.args.indexOf(target);
            if (index >= 0) {
                this.astEditor.setProperty(parent.args, index, replacement);
                return true;
            }
        }
        return false;
    }

    /**
     * The &hae if-table is per contiguous elseif chain (~270 arms plain, ~260 instrumented,
     * measured on-device). Long generated ladders get restructured every maxChainArms arms:
     * `else if c` becomes `else : if c`, which is semantically identical but starts a new
     * chain. The walker hasn't descended into the elseBranch yet when the chain root is
     * visited, so the restructure is safe mid-walk; the nested if is later visited as a
     * fresh chain root and re-splits if the remainder is still too long.
     */
    private splitLongIfChain(chainRoot: IfStatement) {
        let arms = 1;
        let current: IfStatement = chainRoot;
        while (isIfStatement(current.elseBranch)) {
            arms++;
            if (arms > this.maxChainArms) {
                const rest = current.elseBranch;
                this.astEditor.setProperty(current as any, 'elseBranch', this.brs.createBlock({ statements: [rest] }));
                return;
            }
            current = current.elseBranch;
        }
    }

    /**
     * Builds a CallExpression of the form `RBS_CC_<fileId>_branchValue(blockId, branchId, original)`
     * where `original` is the user-written expression preserved as a sub-AST node. Done by
     * parsing a template assignment with a placeholder arg and swapping the placeholder for
     * the original expression - this keeps the original's AST intact so the walker descends
     * into it (e.g. nested ternaries get instrumented too).
     */
    private wrapBranchValue(blockId: number, branchId: number, original: Expression): Expression {
        const callText = `RBS_CC_${this.fileId}_branchValue(${blockId}, ${branchId}, __rbs_placeholder__)`;
        const stmt = Parser.parse(`__rbs_wrapped__ = ${callText}`).ast.statements[0] as AssignmentStatement;
        const call = stmt.value as CallExpression;
        call.args[2] = original;
        return call;
    }

    /**
     * True for a `super(...)` constructor-call statement. brighterscript's class transpiler
     * assumes this is statement 0 of a child-class constructor when it splices in field
     * initializers, so nothing may be inserted ahead of it.
     *
     * This deliberately mirrors the predicate bsc itself uses in `ensureSuperConstructorCall`
     * (brighterscript/dist/parser/Statement.js) to decide whether a body already contains a
     * super call: `findBeginningVariableExpression` walks down a dotted-get chain, so the
     * `super.someMethod()` form counts too. Keeping the two predicates identical means we can
     * never disagree with bsc about which statement it is protecting at index 0.
     */
    private isSuperCallStatement(statement: Statement | undefined): boolean {
        return isExpressionStatement(statement) && isCallExpression(statement.expression) &&
            util.findBeginningVariableExpression(statement.expression.callee as any)?.tokens?.name?.text?.toLowerCase() === 'super';
    }

    /**
     * Prefixes a loop/try keyword token with a reportLine call, unless an enclosing inline
     * `if` already reported this line in the same function.
     */
    private prefixKeywordWithLineReport(statement: Statement, keywordToken: { text: string }, keyword: string) {
        if (this.isLineReportedByIf(statement)) {
            this.ensureFunctionTracked(statement, ParseMode.BrighterScript);
            return;
        }
        this.astEditor.setProperty(keywordToken, 'text', `${this.getReportLineHitFuncCallText(util.getStartPosition(statement)?.line, statement)}: ${keyword}`);
    }

    private isLineReportedByIf(statement: Statement): boolean {
        const func = statement.findAncestor<FunctionExpression>(isFunctionExpression);
        return this.ifReportedLines.get(func)?.has(util.getStartPosition(statement)?.line) ?? false;
    }

    private markLineReportedByIf(statement: Statement) {
        const func = statement.findAncestor<FunctionExpression>(isFunctionExpression);
        if (!this.ifReportedLines.has(func)) {
            this.ifReportedLines.set(func, new Set());
        }
        this.ifReportedLines.get(func).add(util.getStartPosition(statement)?.line);
    }

    private convertStatementToCoverageStatement(statement: Statement, owner: any, key: any) {
        if (this.processedStatements.has(statement) || this.addedStatements.has(statement)) {
            return;
        }

        const lineNumber = util.getStartPosition(statement)?.line;
        const callText = this.getReportLineHitFuncCallText(lineNumber, statement);
        // Queue the splice; flushed after the walk so we don't disrupt the visitor descending
        // into this statement's children. owner is captured by reference; the statement's index
        // is recomputed at flush time since other deferred inserts may shift things.
        this.pendingLineReports.push({ owner: owner, statement: statement, callText: callText });
        // store the statement in a set to avoid handling again after inserting statement above
        this.processedStatements.add(statement);
    }

    public addBrsAPIText(file: BrsFile, astEditor: Editor) {
        const astCodeToInject = Parser.parse(this.coverageBrsTemplate.replace(/\#ID\#/g, this.fileId.toString().trim())).ast.statements;
        astEditor.arrayPush(file.ast.statements, ...astCodeToInject);
        for (let statement of astCodeToInject) {
            this.addedStatements.add(statement);
        }
    }

    /**
     * Registers an executable line. When `includeSpan` is set and the statement continues
     * onto later lines (multi-line call args, AA literals...), the entry carries the end
     * line so the HTML report can paint the whole statement, matching how nyc paints
     * multi-line TS statements. Only simple statements opt in - compound statements
     * (if/for/while/try) span their bodies, whose lines have entries of their own.
     */
    private addStatement(statement: Statement, lineNumber: number, includeSpan = false) {
        // BrighterScript ranges are 0-indexed; LCOV / Istanbul HTML renderers expect 1-indexed lines.
        const oneIndexed = lineNumber + 1;
        if (!this.executableLines.has(oneIndexed)) {
            this.executableLines.set(oneIndexed, statement);

            const entry: LineCoverage = {
                lineNumber: oneIndexed,
                totalHit: 0
            };
            const endLine = util.getLocation(statement)?.range.end.line + 1;
            if (includeSpan && endLine > oneIndexed) {
                entry.el = endLine;
            }
            this.foundLines.push(entry);
        }
    }

    private getReportLineHitFuncCallText(lineNumber: number, statement: Statement) {
        // Side effect: registers the containing function so its reportFunction call gets
        // queued for insertion after the walk.
        this.ensureFunctionTracked(statement, ParseMode.BrighterScript);
        return `RBS_CC_${this.fileId}_reportLine(${lineNumber + 1})`;
    }

    private createReportLineCallExpression(lineNumber: number, statement: Statement) {
        this.ensureFunctionTracked(statement, ParseMode.BrighterScript);
        return this.brs.createCallExpression({
            callee: this.brs.createVariableExpression({ name: `RBS_CC_${this.fileId}_reportLine` }),
            args: [this.brs.createIntegerLiteral(String(lineNumber + 1))]
        });
    }

    private getReportBranchHitFuncCallText(blockId: number, branchId: number, statement: Statement) {
        this.ensureFunctionTracked(statement, ParseMode.BrighterScript);
        return `RBS_CC_${this.fileId}_reportBranch(${blockId}, ${branchId})`;
    }

    private getReportFunctionHitFuncCallText(functionId: number, statement: Statement) {
        return `RBS_CC_${this.fileId}_reportFunction(${functionId})`;
    }

    /**
     * Idempotently registers the FunctionExpression that contains this statement so its
     * reportFunction insertion gets queued for after the walk. Builds a stable name for
     * the function (using parent-function indices for nested anonymous expressions) so
     * each function is registered exactly once even when reached via multiple call sites.
     */
    /**
     * The anonymous functions declared directly inside `func` (not inside one of its own
     * nested functions), in source order.
     */
    private getChildFunctionExpressions(func: FunctionExpression): FunctionExpression[] {
        const children: FunctionExpression[] = [];
        func.body.walk(this.onlyLiveCode(createVisitor({
            FunctionExpression: (child) => {
                if (child.findAncestor<FunctionExpression>(isFunctionExpression) === func) {
                    children.push(child);
                }
            }
        })), { walkMode: this.withAllConditionalCompileBlocks(WalkMode.visitAllRecursive) });
        return children;
    }

    private ensureFunctionTracked(statement: Statement, parseMode: ParseMode) {
        let originalFunc: FunctionExpression;
        if (isFunctionStatement(statement) || isMethodStatement(statement)) {
            originalFunc = statement.func;
        } else {
            originalFunc = statement.findAncestor(isFunctionExpression);
        }
        if (this.processedFunctions.has(originalFunc)) {
            return;
        }
        // Creator-built functions grafted in by other plugins have no range (and often no
        // functionStatement) - nothing to anchor an FN entry to, so they aren't tracked.
        // Reported from the field as a per-file "reading 'start'" transpile error.
        if (!originalFunc?.sourceInfo) {
            this.processedFunctions.add(originalFunc);
            return;
        }
        let func: FunctionExpression = originalFunc;

        let nameParts = [];
        let parentFunc = func.findAncestor<FunctionExpression>(isFunctionExpression);
        while (parentFunc) {
            let index = this.getChildFunctionExpressions(parentFunc).indexOf(func);
            nameParts.unshift(`anon${index}`);
            func = parentFunc;
            parentFunc = func.findAncestor<FunctionExpression>(isFunctionExpression);
        }
        const functionStatement = func.parent;
        nameParts.unshift(isFunctionStatement(functionStatement) || isMethodStatement(functionStatement) ? functionStatement.getName(parseMode) : `anonymous`);
        const name = nameParts.join('$');

        this.processedFunctions.add(originalFunc);
        // Defer the reportFunction insertion until after the walk completes.
        // brighterscript's walker re-reads owner[key] after the visitor returns; mutating
        // the function body's index 0 mid-visit makes it walk the inserted node and skip
        // the original child's subtree (e.g. if-statement's thenBranch/elseBranch).
        this.pendingFunctionReports.push({
            func: originalFunc,
            callText: this.getReportFunctionHitFuncCallText(this.foundFunctions.length, statement)
        });
        const funcRange = util.getLocation(originalFunc).range;
        this.foundFunctions.push({
            name: name,
            startLine: funcRange.start.line + 1,
            endLine: funcRange.end.line + 1,
            totalHit: 0
        });
    }
}


export interface CoverageMap {
    files: Array<FileCoverage>;
    /**
     * Absolute path of the project root every `FileCoverage.sourcePath` is relative to:
     * the git root above the bsconfig `rootDir`, or `rootDir` itself when there is no git
     * checkout. Recorded at build time so the CLI can read source files for the HTML
     * report without guessing - build and test run are expected on the same machine.
     */
    sourceRoot?: string;
}

export interface FileCoverage {
    sourceFile: string;
    /**
     * Path of the original source file (posix separators) relative to `CoverageMap.sourceRoot`,
     * e.g. `core/src/components/Foo.bs`. Written at build time so host-side tooling can rewrite
     * pkg paths to real repository paths (Coveralls needs SF paths that match git).
     */
    sourcePath?: string;
    lineTotalFound: number;
    lineTotalHit: number;
    lines: Array<LineCoverage>;
    functionTotalFound: number;
    functionTotalHit: number;
    functions: Array<FunctionCoverage>;
    branchTotalFound: number;
    branchTotalHit: number;
    blocks: Array<BranchCoverage>;
}

interface BranchCoverage {
    id: number;
    /**
     * True when this block was reserved by an IfStatement (rather than a loop body or else
     * standalone block). Used at lcov-write time in the BS runtime to synthesize an implicit
     * else arm for single-arm ifs, so the report can flag never-taken falsy paths.
     */
    isIfArm: boolean;
    branches: Array<{
        id: number;
        totalHit: number;
        line: number;
        /**
         * Start/end column of the arm (0-indexed, inclusive end). Set for expression-level
         * branches (ternary arms) where the renderer wraps the arm in a yellow `cbranch-no`
         * span when the arm's hit count is zero. Undefined for block-level branches where
         * the I/E badge alone is enough.
         */
        column?: number;
        endColumn?: number;
        /**
         * Column range (0-indexed, inclusive end) of an INLINE if/else arm's clause - e.g.
         * `return x` in `if cond then return x`. Host tooling synthesizes an Istanbul
         * statement from this range with the arm's branch hit count, so a never-taken
         * inline clause paints red exactly like nyc paints the TS equivalent. Compact
         * names: the model rides close to Roku's 2MiB per-file boundary.
         */
        sc?: number;
        ec?: number;
    }>;
}
interface FunctionCoverage {
    name: string;
    totalHit: number;
    startLine: number;
    endLine: number;
}

interface LineCoverage {
    lineNumber: number;
    totalHit: number;
    /**
     * End line (1-indexed, inclusive) for multi-line simple statements. Flows to host
     * tooling through the static model + condensed-counts channel so the HTML renderer
     * paints the whole statement.
     */
    el?: number;
}

/**
 * Empirically measured device limits (Roku Ultra, OS 15.3.5, confirmed by binary-search
 * sideload probing - see docs). The relevant compile error is &hae "Internal limit size
 * exceeded", which is raised PER EXPRESSION when one statement's expression holds too much
 * logical-operator/call complexity:
 *  - a plain `a or b or ...` chain compiles up to 29 operators
 *  - a flat or-chain of calls `f() or g() or ...` compiles up to ~22 terms
 *  - recursively NESTED wrapper calls (the old rooibos branch wrap) die at 8 terms
 * Statements-per-function, literals-per-function and call-nesting depth showed no limit
 * (50k+ / 100+ deep all compile), so statement-level insertions are effectively free.
 */
interface ExpressionStats {
    /** number of and/or operators in the subtree */
    logicalOps: number;
    /** number of call expressions in the subtree */
    calls: number;
    /** number of maximal same-operator runs (a `binary-expr` group in Istanbul terms) */
    runs: number;
    /** sum, over every and/or operator, of how many call-argument boundaries enclose it */
    logicalOpsInCalls: number;
    /** true when the subtree contains an anonymous function - blocks helper extraction */
    hasFunctionExpression: boolean;
}

/** Normalized logical tree used for helper-function extraction. Leaf nodes have no `op`. */
interface LogicalTreeNode {
    op?: 'and' | 'or';
    children?: LogicalTreeNode[];
    leaf?: Expression;
    /** The expression this tree node was built from (the binary for an op run, the leaf itself otherwise) */
    node: Expression;
}
