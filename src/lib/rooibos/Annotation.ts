import type { AnnotationExpression, BrsFile, Expression, Statement } from 'brighterscript';
import { TypedFunctionType, util, VoidType } from 'brighterscript';
import { diagnosticNoTestNameDefined, diagnosticMultipleDescribeAnnotations, diagnosticMultipleTestOnFunctionDefined, diagnosticSlowAnnotationRequiresNumber } from '../utils/Diagnostics';
import { linkAnnotationToStatement } from './Utils';

export enum AnnotationType {
    None = 'none',
    TestSuite = 'suite',
    Describe = 'describe',
    It = 'it',
    Ignore = 'ignore',
    Solo = 'only',
    NodeTest = 'sgnode',
    Slow = 'slow',
    Setup = 'setup',
    TearDown = 'teardown',
    BeforeEach = 'beforeeach',
    AfterEach = 'aftereach',
    Params = 'params',
    IgnoreParams = 'ignoreparams',
    SoloParams = 'onlyparams',
    Async = 'async',
    Tags = 'tags',
    NoCatch = 'nocatch',
    NoEarlyExit = 'noearlyexit'
}

let annotationLookup = {
    suite: AnnotationType.TestSuite,
    describe: AnnotationType.Describe,
    it: AnnotationType.It,
    ignore: AnnotationType.Ignore,
    only: AnnotationType.Solo,
    sgnode: AnnotationType.NodeTest,
    setup: AnnotationType.Setup,
    slow: AnnotationType.Slow,
    teardown: AnnotationType.TearDown,
    beforeeach: AnnotationType.BeforeEach,
    aftereach: AnnotationType.AfterEach,
    params: AnnotationType.Params,
    ignoreparams: AnnotationType.IgnoreParams,
    onlyparams: AnnotationType.SoloParams,
    async: AnnotationType.Async,
    tags: AnnotationType.Tags,
    nocatch: AnnotationType.NoCatch,
    noearlyexit: AnnotationType.NoEarlyExit
};

//brighterscript function declarations can't express "any number of args"
function variadic(name: string) {
    const type = new TypedFunctionType(VoidType.instance).setName(name);
    type.isVariadic = true;
    return type;
}

/**
 * The annotations rooibos supports. Brighterscript flags any annotation that isn't declared by a plugin
 */
export const annotationDeclarations: Array<{ type: string | TypedFunctionType; description: string; allowNonLiteralArgs?: boolean }> = [{
    type: 'sub suite(name = "" as string)',
    description: 'Marks a class as a test suite. Uses the class name if no name is given'
}, {
    type: 'sub describe(name = "" as string)',
    description: 'Starts a new group of tests'
}, {
    type: 'sub it(name = "" as string)',
    description: 'Marks a function as a test case'
}, {
    type: 'sub ignore(reason = "" as string)',
    description: 'Do not run the suite, group, or test that follows'
}, {
    type: 'sub only()',
    description: 'Only run the suite, group, or test that follows (and any others marked with `@only`)'
}, {
    type: 'sub SGNode(nodeName as string)',
    description: 'Run the suite inside a node that extends the given component'
}, {
    type: 'sub async(timeout = 0 as integer)',
    description: 'Run the suite or test asynchronously. `timeout` is in milliseconds, and defaults to 60000 for suites and 2000 for tests'
}, {
    type: 'sub slow(duration = 75 as integer)',
    description: 'How long a test can take (in milliseconds) before it is reported as slow'
}, {
    type: 'sub setup()',
    description: 'Run this function once, before all of the tests in the suite or group'
}, {
    type: 'sub tearDown()',
    description: 'Run this function once, after all of the tests in the suite or group'
}, {
    type: 'sub beforeEach()',
    description: 'Run this function before each test in the suite or group'
}, {
    type: 'sub afterEach()',
    description: 'Run this function after each test in the suite or group'
}, {
    type: variadic('params'),
    description: 'Run the test with these args. Can be used multiple times, to run the test once for each set of args',
    allowNonLiteralArgs: true
}, {
    type: variadic('onlyParams'),
    description: 'Same as `@params`, but only run the test with these args',
    allowNonLiteralArgs: true
}, {
    type: variadic('ignoreParams'),
    description: 'Same as `@params`, but do not run the test with these args',
    allowNonLiteralArgs: true
}, {
    type: variadic('tags'),
    description: 'Tags for the suite, group, or test. These can be used to filter which tests are run'
}, {
    type: 'sub noCatch()',
    description: 'Do not catch errors in the suite or test, so you can see the line that crashed'
}, {
    type: 'sub noEarlyExit()',
    description: 'Do not exit a test when an assertion fails'
}, {
    type: 'sub disableMocking()',
    description: 'Do not add global mocking support to this function, or to the functions in this namespace'
}];

interface ParsedComment {
    blockAnnotation?: RooibosAnnotation;
    testAnnotation?: RooibosAnnotation;
}

const defaultSlowDuration = 75;

export class AnnotationParams {

    constructor(
        public annotation: AnnotationExpression,
        public lineNumber: number,
        /**
         * The argument expressions of the annotation. These are cloned into the generated test suite data so they get transpiled like any other code
         */
        public params: Expression[],
        public isIgnore = false,
        public isSolo = false,
        public noCatch = false,
        public noEarlyexit = false
    ) {

    }
}
export class RooibosAnnotation {
    isAsync: boolean;
    asyncTimeout: number;

    /**
     * Represents a group of comments which contain tags such as @only, @suite, @describe, @it etc
     */
    constructor(
        public file: BrsFile,
        public annotation: AnnotationExpression,
        public annotationType: AnnotationType,
        public text: string,
        public name: string,
        public isIgnore = false,
        public isSolo = false,
        public params: AnnotationParams[] = [],
        public nodeName?: string,
        rawTags: string[] = [],
        public noCatch = false,
        public noEarlyExit = false,
        public slow = defaultSlowDuration
    ) {
        this.tags = new Set<string>(rawTags);
    }
    public tags;
    public hasSoloParams = false;

    public static getAnnotation(file: BrsFile, statement: Statement): ParsedComment | null {

        //split annotations in case they include an it group..
        let blockAnnotation: RooibosAnnotation;
        let testAnnotation: RooibosAnnotation;
        let isSolo = false;
        let async = false;
        let isIgnore = false;
        let noCatch = false;
        let noEarlyExit = false;
        let nodeName: string;
        let asyncTimeout = -1;
        let tags: string[] = [];
        if (statement.annotations?.length) {
            let describeAnnotations = statement.annotations.filter((a) => getAnnotationType(a.name) === AnnotationType.Describe);
            if (describeAnnotations.length > 1) {
                for (let a of describeAnnotations) {
                    diagnosticMultipleDescribeAnnotations(file, a);
                }
            }

            // Break up the annotations grouped by Describes
            let blocks: AnnotationExpression[][] = [];
            let currentBlock: AnnotationExpression[] = [];
            for (const annotation of statement.annotations) {
                currentBlock.push(annotation);
                if (getAnnotationType(annotation.name) === AnnotationType.Describe) {
                    blocks.push(currentBlock);
                    currentBlock = [];
                }
            }
            // Make sure to push the last block as the last annotation likely wasn't a Describe
            if (blocks[blocks.length - 1] !== currentBlock) {
                blocks.push(currentBlock);
            }

            for (const annotationBlock of blocks) {
                const getAnnotationsOfType = (...names: string[]) => {
                    return annotationBlock.filter(a => names.includes(a.name.toLowerCase()));
                };

                noEarlyExit = getAnnotationsOfType(AnnotationType.NoEarlyExit).length > 0;
                noCatch = getAnnotationsOfType(AnnotationType.NoCatch).length > 0;
                isSolo = getAnnotationsOfType(AnnotationType.Solo).length > 0;
                isIgnore = getAnnotationsOfType(AnnotationType.Ignore).length > 0;

                for (const annotation of getAnnotationsOfType(AnnotationType.NodeTest)) {
                    nodeName = annotation.getArguments()[0] as string;
                }

                for (const annotation of getAnnotationsOfType(AnnotationType.Async)) {
                    async = true;
                    asyncTimeout = annotation.getArguments().length === 1 ? parseInt(annotation.getArguments()[0] as any) : -1;
                    // If the test is async, it must be a node test
                    // Default to `Node` if no node is specified
                    nodeName ??= 'Node';
                }

                for (const annotation of getAnnotationsOfType(AnnotationType.Tags)) {
                    tags = annotation.getArguments().map((a) => a?.toString());
                }


                for (const annotation of getAnnotationsOfType(AnnotationType.BeforeEach, AnnotationType.AfterEach, AnnotationType.Setup, AnnotationType.TearDown)) {
                    testAnnotation = new RooibosAnnotation(file, annotation, getAnnotationType(annotation.name), annotation.name, annotation.name);
                }

                for (const annotation of getAnnotationsOfType(AnnotationType.Describe, AnnotationType.TestSuite)) {
                    const groupName = annotation.getArguments()[0] as string;
                    blockAnnotation = new RooibosAnnotation(file, annotation, getAnnotationType(annotation.name), annotation.name, groupName, isIgnore, isSolo, undefined, nodeName, tags, noCatch, noEarlyExit);
                    blockAnnotation.isAsync = async;
                    blockAnnotation.asyncTimeout = asyncTimeout === -1 ? 60000 : asyncTimeout;
                    nodeName = null;
                    isSolo = false;
                    isIgnore = false;
                    async = false;
                    asyncTimeout = -1;
                }

                for (const annotation of getAnnotationsOfType(AnnotationType.It)) {
                    const testName = annotation.getArguments()[0] as string;
                    if (!testName || testName.trim() === '') {
                        diagnosticNoTestNameDefined(file, annotation);
                    }
                    let newAnnotation = new RooibosAnnotation(file, annotation, getAnnotationType(annotation.name), annotation.name, testName, isIgnore, isSolo, undefined, undefined, tags, noCatch);
                    newAnnotation.isAsync = async;
                    newAnnotation.asyncTimeout = asyncTimeout === -1 ? 2000 : asyncTimeout;
                    if (testAnnotation) {
                        diagnosticMultipleTestOnFunctionDefined(file, newAnnotation.annotation);
                    } else {
                        testAnnotation = newAnnotation;
                    }
                    isSolo = false;
                    isIgnore = false;
                    async = false;
                    asyncTimeout = -1;
                }

                for (const annotation of getAnnotationsOfType(AnnotationType.Params, AnnotationType.SoloParams, AnnotationType.IgnoreParams)) {
                    linkAnnotationToStatement(annotation, statement);
                    if (testAnnotation) {
                        testAnnotation.parseParams(file, annotation, getAnnotationType(annotation.name), noCatch);
                    } else {
                        //error
                    }
                }

                for (const annotation of getAnnotationsOfType(AnnotationType.Slow)) {
                    if (testAnnotation) {
                        let slow = annotation.getArguments().length === 1 ? parseInt(annotation.getArguments()[0] as any) : defaultSlowDuration;
                        if (isNaN(slow)) {
                            diagnosticSlowAnnotationRequiresNumber(file, annotation);
                            testAnnotation.slow = defaultSlowDuration;
                        } else {
                            testAnnotation.slow = slow;
                        }
                    } else {
                        //error
                    }
                }
            }
        }
        return { blockAnnotation: blockAnnotation, testAnnotation: testAnnotation };
    }

    public parseParams(file: BrsFile, annotation: AnnotationExpression, annotationType: AnnotationType, noCatch: boolean) {
        let isSolo = annotationType === AnnotationType.SoloParams;
        let isIgnore = annotationType === AnnotationType.IgnoreParams;
        if (isSolo) {
            this.hasSoloParams = true;
        }
        this.params.push(new AnnotationParams(annotation, util.getStartPosition(annotation)?.line, annotation.call?.args ?? [], isIgnore, isSolo, noCatch));
    }

}

export function getAnnotationType(text: string): AnnotationType {
    return annotationLookup[text.toLowerCase()] || AnnotationType.None;
}
