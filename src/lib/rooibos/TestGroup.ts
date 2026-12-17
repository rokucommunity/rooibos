import type { Editor, CallExpression, DottedGetExpression, Expression, FunctionExpression, NamespaceContainer, Program, Scope } from 'brighterscript';
import { isDottedGetExpression, TokenKind, isFunctionExpression, Parser, ParseMode, util, createVisitor, isCallExpression, WalkMode, isCallfuncExpression, isVariableExpression, SymbolTypeFlag } from 'brighterscript';
import { diagnosticErrorProcessingFile } from '../utils/Diagnostics';
import type { RooibosAnnotation } from './Annotation';
import type { TestCase } from './TestCase';
import { TestBlock } from './TestSuite';
import type { TestSuite } from './TestSuite';
import { getAllDottedGetParts, getRootObjectFromDottedGet, getStringPathFromDottedGet, sanitizeBsJsonString } from './Utils';

export class TestGroup extends TestBlock {
    private brs: Program['factory']['ast']['brs'];

    constructor(testSuite: TestSuite, annotation: RooibosAnnotation) {
        super(annotation);
        this.testSuite = testSuite;
        this.setupFunctionName ??= this.testSuite.setupFunctionName;
        this.tearDownFunctionName ??= this.testSuite.tearDownFunctionName;
        this.beforeEachFunctionName ??= this.testSuite.beforeEachFunctionName;
        this.afterEachFunctionName ??= this.testSuite.afterEachFunctionName;
    }

    public testSuite: TestSuite;
    public testCases: Array<TestCase> = [];

    public addTestCase(testCase: TestCase) {
        this.testCases.push(testCase);
        this.hasIgnoredTests ||= testCase.isIgnored;
        this.hasSoloTests ||= testCase.isSolo;
        this.hasAsyncTests ||= testCase.isAsync;
    }

    public modifyAssertions(program: Program, testCase: TestCase, noEarlyExit: boolean, editor: Editor, namespaceLookup: Map<string, NamespaceContainer>, scope: Scope) {
        this.brs = program.factory.ast.brs;
        let func = this.testSuite.classStatement.methods.find((m) => m.tokens.name.text.toLowerCase() === testCase.funcName.toLowerCase());
        this.modifyAssertionsInFunction(func, noEarlyExit, editor, namespaceLookup, scope);
    }

    public modifyAssertionsForHook(program: Program, hookFuncName: string, noEarlyExit: boolean, editor: Editor, namespaceLookup: Map<string, NamespaceContainer>, scope: Scope) {
        this.brs = program.factory.ast.brs;
        if (!hookFuncName) {
            return;
        }
        let func = this.testSuite.classStatement.methods.find((m) => m.tokens.name.text.toLowerCase() === hookFuncName.toLowerCase());
        if (!func) {
            return;
        }
        this.modifyAssertionsInFunction(func, noEarlyExit, editor, namespaceLookup, scope);
    }

    private modifyAssertionsInFunction(func: any, noEarlyExit: boolean, editor: Editor, namespaceLookup: Map<string, NamespaceContainer>, scope: Scope) {
        //for each method
        //if assertion
        //wrap with if is not fail
        //add line number as last param
        try {
            func.walk(createVisitor({
                ExpressionStatement: (expressionStatement, parent, owner, key) => {
                    let callExpression = expressionStatement.expression as CallExpression;
                    if (isCallExpression(callExpression) && isDottedGetExpression(callExpression.callee)) {
                        let dge = callExpression.callee;
                        let enclosingFunc = callExpression.findAncestor<FunctionExpression>(isFunctionExpression);
                        // void returners need a bare return - the device compiler rejects
                        // `return invalid` in subs and `function ... as void` alike. An
                        // explicit return type trumps the keyword (`sub x() as string` is
                        // legal and must return a value).
                        let returnTypeText = enclosingFunc?.returnTypeExpression?.getName()?.toLowerCase();
                        let isVoidReturn = returnTypeText ? returnTypeText === 'void' : enclosingFunc?.tokens.functionType?.kind === TokenKind.Sub;
                        let assertRegex = /(?:fail|assert(?:[a-z0-9]*)|expect(?:[a-z0-9]*)|stubCall)/i;
                        if (dge && assertRegex.test(dge.tokens.name.text)) {
                            // get the path to the call expression
                            // `m`.assert*(...)
                            // `m.testSuite`.assert*(...)
                            // `someMagicVar`.assert*(...)
                            const callPath = util.getAllDottedGetParts(callExpression.callee.obj)?.map((part) => part.text).join('.');

                            if (callPath) {
                                // Skip if callPath starts with a namespace name — this is a namespace
                                // function call (e.g. some.space.assertEqual()), not a method call on
                                // an object like m. Injecting assertion tracking on a namespace prefix
                                // produces invalid output (e.g. some_space.currentAssertLineNumber).
                                const callPathFirstPart = callPath.split('.')[0].toLowerCase();
                                if (namespaceLookup.has(callPathFirstPart) || scope?.namespaceLookup?.has(callPathFirstPart)) {
                                    return;
                                }

                                if (dge.tokens.name.text === 'stubCall') {
                                    this.modifyModernRooibosExpectCallExpression(callExpression, editor, namespaceLookup, scope);
                                    return expressionStatement;

                                } else {

                                    if (dge.tokens.name.text === 'expectCalled' || dge.tokens.name.text === 'expectNotCalled') {
                                        this.modifyModernRooibosExpectCallExpression(callExpression, editor, namespaceLookup, scope);
                                    }

                                    if (!noEarlyExit) {
                                        const trailingLine = Parser.parse(`if ${callPath}.currentResult?.isFail = true then ${callPath}.done() : return ${isVoidReturn ? '' : 'invalid'}`).ast.statements[0];
                                        editor.arraySplice(owner, key + 1, 0, trailingLine);
                                    }
                                    const leadingLine = Parser.parse(`${callPath}.currentAssertLineNumber = ${util.getStartPosition(callExpression)?.line + 1}`).ast.statements[0];
                                    editor.arraySplice(owner, key, 0, leadingLine);
                                }
                            }
                        }
                    }
                }
            }), {
                walkMode: WalkMode.visitStatementsRecursive
            });
        } catch (e) {
            //console.error(e);
            // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
            diagnosticErrorProcessingFile(this.testSuite.file, (e as Error).message);
        }
    }

    private modifyModernRooibosExpectCallExpression(callExpression: CallExpression, editor: Editor, namespaceLookup: Map<string, NamespaceContainer>, scope: Scope) {
        let isNotCalled = false;
        let isStubCall = false;

        //modify args
        let arg0 = callExpression.args[0];
        if (isDottedGetExpression(callExpression.callee)) {
            const nameText = callExpression.callee.tokens.name.text;
            isNotCalled = nameText === 'expectNotCalled';
            isStubCall = nameText === 'stubCall';

            if (isStubCall && this.shouldNotModifyStubCall(arg0, namespaceLookup, scope)) {
                return;
            }
            editor.setProperty(callExpression.callee.tokens.name, 'text', `_${nameText}`);
        }

        if (isCallExpression(arg0) && isDottedGetExpression(arg0.callee)) {

            //is it a namespace?
            let dg = arg0.callee;
            let nameParts = getAllDottedGetParts(dg);
            let name = nameParts.pop();

            if (name) {
                //is a namespace?
                if (nameParts[0] && namespaceLookup.has(nameParts[0].toLowerCase())) {
                    //then this must be a namespace method
                    let fullPathName = nameParts.join('.').toLowerCase();
                    let ns = namespaceLookup.get(fullPathName);
                    if (!ns) {
                        //TODO this is an error condition!
                    }
                    nameParts.push(name);
                    let functionName = nameParts.join('_').toLowerCase();
                    editor.removeFromArray(callExpression.args, 0);
                    if (!isNotCalled && !isStubCall) {
                        const expectedArgs = this.brs.createArrayLiteralExpression({
                            elements: arg0.args,
                            open: this.brs.createToken(TokenKind.LeftSquareBracket),
                            close: this.brs.createToken(TokenKind.RightSquareBracket)
                        });
                        editor.addToArray(callExpression.args, 0, expectedArgs);
                    }
                    editor.addToArray(callExpression.args, 0, this.brs.createInvalidLiteral());
                    editor.addToArray(callExpression.args, 0, this.brs.createInvalidLiteral());
                    editor.addToArray(callExpression.args, 0, this.brs.createStringLiteral(functionName));
                    editor.addToArray(callExpression.args, 0, this.brs.createVariableExpression({ name: functionName }));
                    this.testSuite.session.globalStubbedMethods.add(functionName);
                } else {
                    let functionName = arg0.callee.tokens.name.text;
                    let fullPath = getStringPathFromDottedGet(this.brs, arg0.callee.obj as DottedGetExpression);
                    editor.removeFromArray(callExpression.args, 0);
                    if (!isNotCalled && !isStubCall) {
                        const expectedArgs = this.brs.createArrayLiteralExpression({
                            elements: arg0.args,
                            open: this.brs.createToken(TokenKind.LeftSquareBracket),
                            close: this.brs.createToken(TokenKind.RightSquareBracket)
                        });
                        editor.addToArray(callExpression.args, 0, expectedArgs);
                    }
                    editor.addToArray(callExpression.args, 0, fullPath ?? this.brs.createInvalidLiteral());
                    editor.addToArray(callExpression.args, 0, getRootObjectFromDottedGet(arg0.callee));
                    editor.addToArray(callExpression.args, 0, this.brs.createStringLiteral(functionName));
                    editor.addToArray(callExpression.args, 0, arg0.callee.obj);
                }
            }
        } else if (isDottedGetExpression(arg0)) {
            let functionName = arg0.tokens.name.text;
            let fullPath = getStringPathFromDottedGet(this.brs, arg0.obj as DottedGetExpression);
            arg0 = callExpression.args[0] as DottedGetExpression;
            editor.removeFromArray(callExpression.args, 0);
            if (!isNotCalled && !isStubCall) {
                editor.addToArray(callExpression.args, 0, this.brs.createInvalidLiteral());
            }
            editor.addToArray(callExpression.args, 0, fullPath ?? this.brs.createInvalidLiteral());
            editor.addToArray(callExpression.args, 0, getRootObjectFromDottedGet(arg0 as DottedGetExpression));
            editor.addToArray(callExpression.args, 0, this.brs.createStringLiteral(functionName));
            editor.addToArray(callExpression.args, 0, (arg0 as DottedGetExpression).obj);
        } else if (isCallfuncExpression(arg0)) {
            let functionName = arg0.tokens.methodName.text;
            editor.removeFromArray(callExpression.args, 0);
            if (isNotCalled || isStubCall) {
                //TODO in future we can improve is notCalled to know which callFunc function it is
            } else {
                const expectedArgs = this.brs.createArrayLiteralExpression({
                    elements: [this.brs.createStringLiteral(functionName), ...arg0.args],
                    open: this.brs.createToken(TokenKind.LeftSquareBracket),
                    close: this.brs.createToken(TokenKind.RightSquareBracket)
                });
                editor.addToArray(callExpression.args, 0, expectedArgs);
            }
            let fullPath = getStringPathFromDottedGet(this.brs, arg0.callee as DottedGetExpression);
            editor.addToArray(callExpression.args, 0, fullPath ?? this.brs.createInvalidLiteral());
            editor.addToArray(callExpression.args, 0, getRootObjectFromDottedGet(arg0.callee as DottedGetExpression));
            editor.addToArray(callExpression.args, 0, this.brs.createStringLiteral('callFunc'));
            editor.addToArray(callExpression.args, 0, arg0.callee);
        } else if (isCallExpression(arg0) && isVariableExpression(arg0.callee)) {
            let functionName = arg0.callee.getName(ParseMode.BrightScript);
            editor.removeFromArray(callExpression.args, 0);
            if (!isNotCalled && !isStubCall) {
                const expectedArgs = this.brs.createArrayLiteralExpression({
                    elements: arg0.args,
                    open: this.brs.createToken(TokenKind.LeftSquareBracket),
                    close: this.brs.createToken(TokenKind.RightSquareBracket)
                });
                editor.addToArray(callExpression.args, 0, expectedArgs);
            }
            editor.addToArray(callExpression.args, 0, this.brs.createInvalidLiteral());
            editor.addToArray(callExpression.args, 0, this.brs.createInvalidLiteral());
            editor.addToArray(callExpression.args, 0, this.brs.createStringLiteral(functionName));
            editor.addToArray(callExpression.args, 0, this.brs.createVariableExpression({ name: functionName }));
            this.testSuite.session.globalStubbedMethods.add(functionName);
        }
    }

    private shouldNotModifyStubCall(arg0: Expression, namespaceLookup: Map<string, NamespaceContainer>, scope: Scope) {
        if (isDottedGetExpression(arg0)) {
            let nameParts = getAllDottedGetParts(arg0);
            let functionName = nameParts.join('.');
            return scope.getCallableByName(functionName);
        } else if (isVariableExpression(arg0)) {
            return (
                scope.symbolTable.hasSymbol(arg0.getName(ParseMode.BrightScript), SymbolTypeFlag.runtime) ||
                scope.getCallableByName(arg0.getName(ParseMode.BrighterScript))
            );
        }
        return false;
    }

    public asText(): string {
        let testCaseText = [...this.testCases].filter((tc) => tc.isIncluded).map((tc) => tc.asText());

        return `
            {
                name: ${sanitizeBsJsonString(this.name)}
                isSolo: ${this.isSolo}
                isIgnored: ${this.isIgnored}
                isAsync: ${this.isAsync}
                filename: "${this.pkgPath}"
                lineNumber: ${util.getStartPosition(this.annotation.annotation).line + 1}
                setupFunctionName: "${this.setupFunctionName || ''}"
                tearDownFunctionName: "${this.tearDownFunctionName || ''}"
                beforeEachFunctionName: "${this.beforeEachFunctionName || ''}"
                afterEachFunctionName: "${this.afterEachFunctionName || ''}"
                testCases: [${testCaseText.join(',\n')}]
            }`;
    }
}
