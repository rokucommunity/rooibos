import type { BrsFile, CallExpression, ClassStatement, CommentStatement, ExpressionStatement, FunctionStatement, MethodStatement } from 'brighterscript';
import { CallfuncExpression, DiagnosticSeverity, DottedGetExpression, Position, Program, ProgramBuilder, util, standardizePath as s, PrintStatement, isMethodStatement, isFunctionStatement, isReturnStatement, isAALiteralExpression, isCommentStatement, isDottedGetExpression } from 'brighterscript';
import { DiagnosticMessages } from 'brighterscript/dist/DiagnosticMessages';
import { expect } from 'chai';
import { RooibosPlugin } from './plugin';
import * as fsExtra from 'fs-extra';
import undent from 'undent';
import { SourceMapConsumer } from 'source-map';
import type { TestCase } from './lib/rooibos/TestCase';
import { expectFunctionContents, expectDiagnostics, expectZeroDiagnostics, expectTestCaseFunctionName, getTestFunctionContents, TestCaseMD5Sum, getAstFromFileContents, expectFunctionContentsContains, expectTestFunctionContents, getContents, normalizeGeneratedMockFunctionNames, getFunctionContents } from './testHelpers.spec';
let tmpPath = s`${process.cwd()}/.tmp`;
let _rootDir = s`${tmpPath}/rootDir`;
let _stagingFolderPath = s`${tmpPath}/staging`;
const version = fsExtra.readJsonSync(__dirname + '/../package.json').version;

describe('RooibosPlugin', () => {
    let program: Program;
    let builder: ProgramBuilder;
    let plugin: RooibosPlugin;

    function setupProgram(options) {
        fsExtra.ensureDirSync(_stagingFolderPath);
        fsExtra.ensureDirSync(_rootDir);

        plugin = new RooibosPlugin();
        builder = new ProgramBuilder();
        builder.options = util.normalizeAndResolveConfig(options);
        builder.program = new Program(builder.options);
        program = builder.program;
        program.plugins.add(plugin);
        program.createSourceScope(); //ensure source scope is created
        plugin.beforeProgramCreate(builder);
        plugin.afterProgramCreate(program);
    }

    function destroyProgram() {
        builder.dispose();
        program.dispose();
        fsExtra.removeSync(tmpPath);
    }

    beforeEach(() => {
        setupProgram({
            rootDir: _rootDir,
            stagingFolderPath: _stagingFolderPath,
            stagingDir: _stagingFolderPath,
            rooibos: {
                isGlobalMethodMockingEnabled: true
            }
        });
    });

    afterEach(() => {
        destroyProgram();
    });

    describe('basic tests', () => {
        it('does not find tests with no annotations', () => {
            program.setFile('source/test.spec.bs', `
                class notATest
                end class
            `);
            program.validate();
            expect(program.getDiagnostics()).to.be.empty;
            expect(plugin.session.sessionInfo.testSuitesToRun).to.be.empty;
        });

        it('finds a basic suite', () => {
            program.setFile('source/test.spec.bs', `
                @suite
                class ATest
                    @describe("groupA")

                    @it("is test1")
                    function Test()
                    end function

                end class
            `);
            program.validate();
            expect(program.getDiagnostics()).to.be.empty;
            expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
        });

        it('finds a suite name, only', () => {
            program.setFile('source/test.spec.bs', `
                @only
                @suite("named")
                class ATest
                    @describe("groupA")

                    @it("is test1")
                    function Test()
                    end function

                end class
            `);
            program.validate();
            expect(program.getDiagnostics()).to.be.empty;
            expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
            let suite = plugin.session.sessionInfo.testSuitesToRun[0];
            expect(suite.name).to.equal('named');
            expect(suite.isSolo).to.be.true;
        });

        it('finds and combines onlys', () => {
            program.setFile('source/test.spec.bs', `
                @only
                @suite("named1")
                class ATest
                    @describe("groupA")

                    @it("is testA1")
                    function Test()
                    end function

                    @it("is testA2")
                    function Test()
                    end function

                    @describe("groupAA")

                    @it("is testA1")
                    function Test()
                    end function

                    @it("is testA2")
                    function Test()
                    end function

                end class

                @suite("named2")
                class BTest
                    @only
                    @describe("groupB")

                    @it("is testB1")
                    function Test()
                    end function

                    @it("is testB2")
                    function Test()
                    end function

                    @describe("groupBB")

                    @it("is testBB1")
                    function Test()
                    end function

                    @it("is testBB2")
                    function Test()
                    end function

                end class

                @suite("named3")
                class CTest
                    @describe("groupC")

                    @it("is testC1")
                    function Test()
                    end function

                    @only
                    @it("is testC2")
                    function Test()
                    end function

                    @describe("groupCC")

                    @it("is testCC1")
                    function Test()
                    end function

                    @it("is testCC2")
                    function Test()
                    end function

                end class

                @suite("named4")
                class DTest
                    @only
                    @describe("groupD")

                    @it("is testD1")
                    function Test()
                    end function

                    @only
                    @it("is testD2")
                    function Test()
                    end function

                    @only
                    @describe("groupDD")

                    @it("is testDD1")
                    function Test()
                    end function

                    @it("is testDD2")
                    function Test()
                    end function

                end class

                @only
                @suite("named5")
                class ETest
                    @only
                    @describe("groupE")

                    @it("is testE1")
                    function Test()
                    end function

                    @only
                    @it("is testE2")
                    function Test()
                    end function

                end class

                @ignore
                @suite("named6")
                class FTest
                    @describe("groupF")

                    @it("is testF1")
                    function Test()
                    end function

                    @it("is testF2")
                    function Test()
                    end function

                end class
            `);
            program.validate();
            expect(program.getDiagnostics()).to.be.empty;
            expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
            expect(plugin.session.sessionInfo.testSuitesToRun).to.be.length(5);

            const testSuitesToRun = plugin.session.sessionInfo.testSuitesToRun;

            let suiteOne = testSuitesToRun[0];
            let suiteOneGroups = [...suiteOne.testGroups.values()];
            let suiteOneTests = [];
            for (let group of suiteOneGroups) {
                suiteOneTests.push(...group.testCases);
            }
            expect(suiteOne.name).to.equal('named1');
            expect(suiteOneGroups).to.be.length(2);
            expect(suiteOneTests).to.be.length(4);
            expect(suiteOneGroups.map(group => group.name)).to.eql(['groupA', 'groupAA']);
            expect(suiteOneTests.map(test => test.name)).to.eql(['is testA1', 'is testA2', 'is testA1', 'is testA2']);
            expect(suiteOne.isSolo).to.be.true;
            expect(suiteOne.hasSoloGroups).to.be.false;
            expect(suiteOne.hasSoloTests).to.be.false;

            let suiteTwo = testSuitesToRun[1];
            let suiteTwoGroups = [...suiteTwo.testGroups.values()];
            let suiteTwoTests = [];
            for (let group of suiteTwoGroups) {
                suiteTwoTests.push(...group.testCases);
            }
            expect(suiteTwo.name).to.equal('named2');
            expect(suiteTwoGroups).to.be.length(2);
            expect(suiteTwoTests).to.be.length(4);
            expect(suiteTwoGroups.filter(group => group.isIncluded).map(group => group.name)).to.eql(['groupB']);
            expect(suiteTwoTests.filter(test => test.isIncluded).map(test => test.name)).to.eql(['is testB1', 'is testB2']);
            expect(suiteTwo.isSolo).to.be.false;
            expect(suiteTwo.hasSoloGroups).to.be.true;
            expect(suiteTwo.hasSoloTests).to.be.false;

            let suiteThree = testSuitesToRun[2];
            let suiteThreeGroups = [...suiteThree.testGroups.values()];
            let suiteThreeTests = [];
            for (let group of suiteThreeGroups) {
                suiteThreeTests.push(...group.testCases);
            }
            expect(suiteThree.name).to.equal('named3');
            expect(suiteThreeGroups).to.be.length(2);
            expect(suiteThreeTests).to.be.length(4);
            expect(suiteThreeGroups.filter(group => group.isIncluded).map(group => group.name)).to.eql(['groupC']);
            expect(suiteThreeTests.filter(test => test.isIncluded).map(test => test.name)).to.eql(['is testC2']);
            expect(suiteThree.isSolo).to.be.false;
            expect(suiteThree.hasSoloGroups).to.be.false;
            expect(suiteThree.hasSoloTests).to.be.true;

            let suiteFour = testSuitesToRun[3];
            let suiteFourGroups = [...suiteFour.testGroups.values()];
            let suiteFourTests = [];
            for (let group of suiteFourGroups) {
                suiteFourTests.push(...group.testCases);
            }
            expect(suiteFour.name).to.equal('named4');
            expect(suiteFourGroups).to.be.length(2);
            expect(suiteFourTests).to.be.length(4);
            expect(suiteFourGroups.filter(group => group.isIncluded).map(group => group.name)).to.eql(['groupD', 'groupDD']);
            expect(suiteFourTests.filter(test => test.isIncluded).map(test => test.name)).to.eql(['is testD2', 'is testDD1', 'is testDD2']);
            expect(suiteFour.isSolo).to.be.false;
            expect(suiteFour.hasSoloGroups).to.be.true;
            expect(suiteFour.hasSoloTests).to.be.true;

            let suiteFive = testSuitesToRun[4];
            let suiteFiveGroups = [...suiteFive.testGroups.values()];
            let suiteFiveTests = [];
            for (let group of suiteFiveGroups) {
                suiteFiveTests.push(...group.testCases);
            }
            expect(suiteFive.name).to.equal('named5');
            expect(suiteFiveGroups).to.be.length(1);
            expect(suiteFiveTests).to.be.length(2);
            expect(suiteFiveGroups.filter(group => group.isIncluded).map(group => group.name)).to.eql(['groupE']);
            expect(suiteFiveTests.filter(test => test.isIncluded).map(test => test.name)).to.eql(['is testE2']);
            expect(suiteFive.isSolo).to.be.true;
            expect(suiteFive.hasSoloGroups).to.be.true;
            expect(suiteFive.hasSoloTests).to.be.true;
        });

        it('finds a @async', () => {
            program.setFile('source/test.spec.bs', `
                @async
                @suite()
                class ATest
                    @describe("groupA")

                    @async
                    @it("is test1")
                    function Test()
                    end function

                end class
            `);
            program.validate();
            expect(program.getDiagnostics()).to.be.empty;
            expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
            let suite = plugin.session.sessionInfo.testSuitesToRun[0];
            expect(suite.name).to.equal('ATest');
            expect(suite.isAsync).to.be.true;
            expect(suite.asyncTimeout).to.equal(60000);
            let test = suite.testGroups.get('groupA').testCases[0];
            expect(test.isAsync).to.be.true;
            expect(test.asyncTimeout).to.equal(2000);
        });

        it('finds a @async and applies timeout override', () => {
            program.setFile('source/test.spec.bs', `
                @async(1)
                @suite("named")
                class ATest
                @describe("groupA")

                    @async(2)
                    @it("is test1")
                    function Test()
                    end function

                end class
            `);
            program.validate();
            expect(program.getDiagnostics()).to.be.empty;
            expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
            let suite = plugin.session.sessionInfo.testSuitesToRun[0];
            expect(suite.name).to.equal('named');
            expect(suite.isAsync).to.be.true;
            expect(suite.asyncTimeout).to.equal(1);
            let test = suite.testGroups.get('groupA').testCases[0];
            expect(test.isAsync).to.be.true;
            expect(test.asyncTimeout).to.equal(2);
        });

        it('ignores a suite', () => {
            program.setFile('source/test.spec.bs', `
                @ignore
                @suite
                class ATest
                    @describe("groupA")

                    @it("is test1")
                    function Test()
                    end function

                end class
            `);
            program.validate();
            expect(program.getDiagnostics()).to.be.empty;
            expect(plugin.session.sessionInfo.testSuitesToRun.length).to.be.equal(1);
            expect(plugin.session.sessionInfo.groupsCount).to.equal(1);
            expect(plugin.session.sessionInfo.testsCount).to.equal(1);
            const testSuite = plugin.session.sessionInfo.testSuites.get('ATest');
            expect(testSuite.isIgnored).to.equal(true);
            for (let group of testSuite.testGroups.values()) {
                expect(group.isIgnored).to.equal(true);
                for (let test of group.testCases) {
                    expect(test.isIgnored).to.equal(true);
                }
            }
        });

        it('ignores a group', () => {
            program.setFile('source/test.spec.bs', `
                @suite
                class ATest
                    @ignore
                    @describe("groupA")

                    @it("is test1")
                    function Test()
                    end function

                end class
            `);
            program.validate();
            expect(program.getDiagnostics()).to.be.empty;
            expect(plugin.session.sessionInfo.testSuitesToRun.length).to.be.equal(1);
            expect(plugin.session.sessionInfo.groupsCount).to.equal(1);
            expect(plugin.session.sessionInfo.testsCount).to.equal(1);
            const testSuite = plugin.session.sessionInfo.testSuites.get('ATest');
            const testGroup = testSuite.testGroups.get('groupA');
            expect(testGroup.isIgnored).to.equal(true);
        });

        it('ignores a test', () => {
            program.setFile('source/test.spec.bs', `
                @suite
                class ATest
                    @describe("groupA")

                    @ignore
                    @it("is test1")
                    function Test()
                    end function

                end class
            `);

            program.validate();
            expect(program.getDiagnostics()).to.be.empty;
            expect(plugin.session.sessionInfo.testSuitesToRun.length).to.be.equal(1);
            expect(plugin.session.sessionInfo.groupsCount).to.equal(1);
            expect(plugin.session.sessionInfo.testsCount).to.equal(1);
            const testSuite = plugin.session.sessionInfo.testSuites.get('ATest');
            const testGroup = testSuite.testGroups.get('groupA');
            expect(testGroup.testCases[0].name).to.equal('is test1');
            expect(testGroup.testCases[0].isIgnored).to.equal(true);
        });

        it('multiple groups', () => {
            program.setFile('source/test.spec.bs', `
                @suite
                class ATest
                    @describe("groupA")

                    @it("is test1")
                    function Test_1()
                    end function

                    @describe("groupB")

                    @it("is test1")
                    function Test_2()
                    end function

                    @it("is test2")
                    function Test_3()
                    end function

                end class
            `);
            program.validate();
            expect(program.getDiagnostics()).to.be.empty;
            expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
            let suite = plugin.session.sessionInfo.testSuitesToRun[0];
            expect(suite.getTestGroups()[0].testCases).to.have.length(1);
        });

        it('duplicate test name', () => {
            program.setFile('source/test.spec.bs', `
                @suite
                class ATest
                    @describe("groupA")

                    @it("is test1")
                    function Test_1()
                    end function

                    @describe("groupB")

                    @it("is test1")
                    function Test_2()
                    end function

                    @it("is test1")
                    function Test_3()
                    end function

                end class
            `);
            program.validate();

            expect(program.getDiagnostics()).to.be.empty;
            const testSuite = plugin.session.sessionInfo.testSuites.get('ATest');


            const allTestCases: TestCase[] = [].concat(...testSuite.getTestGroups().map(group => group.testCases));

            expect(allTestCases).to.be.length(3);

            // each has different function name
            expectTestCaseFunctionName(allTestCases[0], 0);
            expectTestCaseFunctionName(allTestCases[1], 1);
            expectTestCaseFunctionName(allTestCases[2], 2);

            // all have same test name
            for (let testCase of allTestCases) {
                expect(testCase.name).to.equal('is test1');
            }

            expect(plugin.session.sessionInfo.testSuitesToRun).to.be.length(1);
        });

        it('empty test group', () => {
            program.setFile('source/test.spec.bs', `
                @suite
                class ATest
                    @describe("groupA")
                end class
            `);
            program.validate();
            expect(program.getDiagnostics()).to.not.be.empty;
            expect(plugin.session.sessionInfo.testSuitesToRun).to.be.empty;
        });

        it('multiple test group annotations - same name', () => {
            program.setFile('source/test.spec.bs', `
                @suite
                class ATest
                    @describe("groupA")
                    @describe("groupA")
                    @it("is test1")
                    function Test_3()
                    end function
                end class
            `);
            program.validate();
            expect(program.getDiagnostics()).to.not.be.empty;
            expect(plugin.session.sessionInfo.testSuitesToRun).to.be.empty;
        });

        it('params test with negative numbers', () => {
            program.setFile('source/test.spec.bs', `
                @suite
                class ATest
                    @describe("groupA")
                    @it("is test1")
                    @params(100,100)
                    @params(100,-100)
                    @params(-100,100)
                    @params(-100,-100)
                    function Test_3(a, b)
                    end function
                end class
            `);
            program.validate();
            expect(program.getDiagnostics()).to.be.empty;
            expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
            const testGroup = plugin.session.sessionInfo.testSuites.get('ATest').testGroups.get('groupA');
            expect(testGroup.testCases).to.be.length(4);
        });

        it('updates test name to match name of annotation', () => {
            program.setFile('source/test.spec.bs', `
                @suite
                class ATest
                    @describe("groupA")
                    @it("is test1")
                    function test()
                    end function
                    @it("is test2")
                    function test()
                    end function
                end class
            `);
            program.validate();
            expect(program.getDiagnostics()).to.be.empty;
            expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
            const testGroup = plugin.session.sessionInfo.testSuites.get('ATest').testGroups.get('groupA');
            expect(testGroup.testCases[0].name).to.equal('is test1');
            expect(testGroup.testCases[1].name).to.equal('is test2');
        });

        it('updates test name to match name of annotation - with params', () => {
            program.setFile('source/test.spec.bs', `
                @suite
                class ATest
                    @describe("groupA")
                    @it("is test1")
                    function test()
                    end function
                    @it("is test2")
                    @params(1)
                    @params(2)
                    function test(arg)
                    end function
                end class
            `);
            program.validate();
            expect(program.getDiagnostics()).to.be.empty;
            expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
            const testGroup = plugin.session.sessionInfo.testSuites.get('ATest').testGroups.get('groupA');
            expect(testGroup.testCases[0].name).to.equal('is test1');
            expect(testGroup.testCases[1].name).to.equal('is test2');
        });

        it('multiple test group annotations - different name', () => {
            program.setFile('source/test.spec.bs', `
                @suite
                class ATest
                    @describe("groupA")
                    @describe("groupB")
                    @it("is test1")
                    function Test_3()
                    end function
                end class
            `);
            program.validate();
            expect(program.getDiagnostics()).to.not.be.empty;
            expectDiagnostics(program, [
                { code: 'RBS2218' },
                { code: 'RBS2218' }
            ]);
            expect(plugin.session.sessionInfo.testSuitesToRun).to.be.empty;
        });

        it('sanity check for sourcemaps', async () => {
            await testSourcemapLocations(`
                sub main()
                    print "hello"
                end sub
            `, `
                sub main()
                    Rooibos_init("RooibosScene")
                    print "hello"
                end sub
                '//# sourceMappingURL=./test.spec.brs.map
            `, [
                // print "h|ello" => print |"hello"
                { dest: [2, 12], src: [2, 26] }
            ]);
        });

        it('produces proper sourcemaps', async () => {
            await testSourcemapLocations(`
                @suite
                class ATest
                    @describe("groupA")
                    @describe("groupB")
                    @it("is test1")
                    function Test_3()
                        number = 123
                        m.assertEqual("123", \`alpha-\${number}-beta\`)
                        m.assertEqual(123, 123)
                    end function
                end class
            `, `
                sub __ATest_method_new()
                end sub
                function __ATest_method_rooiboos_test_case_${TestCaseMD5Sum}_0()
                    number = 123
                    m.assertEqual("123", ("alpha-" + bslib_toString(number) + "-beta"))
                    m.assertEqual(123, 123)
                end function
                function __ATest_builder()
                    instance = {}
                    instance.new = __ATest_method_new
                    instance.rooiboos_test_case_${TestCaseMD5Sum}_0 = __ATest_method_rooiboos_test_case_${TestCaseMD5Sum}_0
                    return instance
                end function
                function ATest()
                    instance = __ATest_builder()
                    instance.new()
                    return instance
                end function
                '//# sourceMappingURL=./test.spec.brs.map
            `, [
                // m.assert|Equal("123", ("alpha-" + bslib_toString(number) + "-beta"))    =>    m.|assertEqual("123", `alpha-${number}-beta`)
                { dest: [4, 16], src: [8, 26] },
                // m.assert|Equal(123, 123) => m.|assertEqual(123, 123)
                { dest: [5, 16], src: [9, 26] }

            ]);
        });

        it('test full transpile', async () => {
            plugin.afterProgramCreate(program);
            // program.validate();
            const file = program.setFile<BrsFile>('source/test.spec.bs', `
                @suite
                class ATest extends rooibos.BaseTestSuite
                    @describe("groupA")
                    @it("is test1")
                    @slow(1000)
                    function Test_3()
                        m.assertEqual(1, 1)
                        if 1 = 1
                            m.assertEqual(2, 2)
                            if 2 = 2
                                m.assertTrue(false)
                            end if
                        end if
                    end function
                    @it("is test2")
                    sub Test_4()
                        m.assertEqual(1, 1)
                        if 1 = 1
                            m.assertEqual(2, 2)
                            if 2 = 2
                                m.assertTrue(false)
                            end if
                        end if
                    end sub
                end class
            `);
            program.validate();
            await builder.transpile();
            expectDiagnostics(program, [
                { code: 'RBS2213', severity: DiagnosticSeverity.Warning } // no main function
            ]);
            expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
            expect(plugin.session.sessionInfo.suitesCount).to.equal(1);
            expect(plugin.session.sessionInfo.groupsCount).to.equal(1);
            expect(plugin.session.sessionInfo.testsCount).to.equal(2);

            expect(
                getContents('rooibosMain.brs')
            ).to.eql(undent`
                function main()
                    Rooibos_init("RooibosScene")
                end function
            `);

            const testFileContents = getContents('test.spec.brs');
            const ast = getAstFromFileContents(testFileContents);
            const functions = ast.statements.filter(isFunctionStatement);
            const functionNames = functions.map(func => func.name.text);
            expect(functionNames).to.include(`__ATest_method_rooiboos_test_case_${TestCaseMD5Sum}_0`);
            expect(functionNames).to.include(`__ATest_method_rooiboos_test_case_${TestCaseMD5Sum}_1`);
            expect(functionNames).to.include(`__ATest_method_getTestSuiteData`);

            const testSuiteDataFunc = functions.find(func => func.name.text === `__ATest_method_getTestSuiteData`);
            const testSuiteDataFuncReturnStmt = testSuiteDataFunc.func.body.statements.filter(isReturnStatement)[0];

            expect(isAALiteralExpression(testSuiteDataFuncReturnStmt.value)).to.be.true;

            expectFunctionContents(testFileContents, `__ATest_method_getTestSuiteData`, `
                return {
                    name: "ATest"
                    isSolo: false
                    noCatch: false
                    isIgnored: false
                    isAsync: false
                    pkgPath: "${s`source/test.spec.bs`}"
                    filePath: "${s`${tmpPath}/rootDir/source/test.spec.bs`}"
                    lineNumber: 3
                    valid: true
                    hasFailures: false
                    hasSoloTests: false
                    hasIgnoredTests: false
                    hasSoloGroups: false
                    setupFunctionName: ""
                    tearDownFunctionName: ""
                    beforeEachFunctionName: ""
                    afterEachFunctionName: ""
                    isNodeTest: false
                    isAsync: false
                    asyncTimeout: 60000
                    nodeName: ""
                    generatedNodeName: "ATest"
                    testGroups: [
                        {
                            name: "groupA"
                            isSolo: false
                            isIgnored: false
                            isAsync: false
                            filename: "${s`source/test.spec.bs`}"
                            lineNumber: "4"
                            setupFunctionName: ""
                            tearDownFunctionName: ""
                            beforeEachFunctionName: ""
                            afterEachFunctionName: ""
                            testCases: [
                                {
                                    isSolo: false
                                    noCatch: false
                                    funcName: "rooiboos_test_case_${TestCaseMD5Sum}_0"
                                    isIgnored: false
                                    isAsync: false
                                    asyncTimeout: 2000
                                    slow: 1000
                                    isParamTest: false
                                    name: "is test1"
                                    lineNumber: 7
                                    paramLineNumber: 0
                                    assertIndex: 0
                                    rawParams: invalid
                                    paramTestIndex: 0
                                    expectedNumberOfParams: 0
                                    isParamsValid: true
                                }
                                {
                                    isSolo: false
                                    noCatch: false
                                    funcName: "rooiboos_test_case_${TestCaseMD5Sum}_1"
                                    isIgnored: false
                                    isAsync: false
                                    asyncTimeout: 2000
                                    slow: 75
                                    isParamTest: false
                                    name: "is test2"
                                    lineNumber: 17
                                    paramLineNumber: 0
                                    assertIndex: 0
                                    rawParams: invalid
                                    paramTestIndex: 0
                                    expectedNumberOfParams: 0
                                    isParamsValid: true
                                }
                            ]
                        }
                    ]
                }
            `);
            //verify the AST was restored after transpile
            const cls = file.ast.statements[0] as ClassStatement;
            expect(cls.body.find((x) => {
                return isMethodStatement(x) && x.name?.text.toLowerCase() === 'getTestSuiteData'.toLowerCase();
            })).not.to.exist;
        });

        it('does not inject assertion tracking for namespace function calls with assertion-like names', async () => {
            // Regression test: some.space.assertEqual(...) inside a test method should NOT have
            // currentAssertLineNumber injected with `some.space` as the target object.
            // The call is a namespaced function, not a method call on an object.
            program.setFile<BrsFile>('source/someSpace.bs', `
                namespace some.space
                    function assertEqual(a, b)
                    end function
                end namespace
            `);
            plugin.afterProgramCreate(program);
            program.setFile<BrsFile>('source/test.spec.bs', `
                @suite
                class ATest extends rooibos.BaseTestSuite
                    @describe("groupA")
                    @it("is test1")
                    function Test_1()
                        some.space.assertEqual(1, 1)
                        m.assertEqual(2, 2)
                    end function
                end class
            `);
            program.validate();
            await builder.transpile();
            const contents = getContents('test.spec.brs');
            // The namespace function call must NOT produce some_space.currentAssertLineNumber
            expect(contents).not.to.include('some_space.currentAssertLineNumber');
            // The m.assertEqual assertion MUST still get currentAssertLineNumber injected
            expect(contents).to.include('m.currentAssertLineNumber');
            // The namespace call must be transpiled correctly as underscored function
            expect(contents).to.include('some_space_assertEqual(1, 1)');
        });

        describe('multiple suites in one file', () => {
            function getSuiteMethodContents(className: string, methodName: string) {
                return getFunctionContents(getContents('test.spec.brs'), `__${className}_method_${methodName}`);
            }

            function expectSuiteProcessed(className: string) {
                expect(getContents('test.spec.brs'), `${className} has no test suite data`).to.include(`function __${className}_method_getTestSuiteData()`);
                expect(getTestFunctionContents({ className: className }), `${className} assertions were not rewritten`).to.include('m.currentAssertLineNumber');
            }

            it('adds test suite data and rewrites assertions in every suite', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite("first suite")
                    class FirstTest extends rooibos.BaseTestSuite
                        @describe("groupA")
                        @it("is test1")
                        function _()
                            m.assertEqual(1, 1)
                        end function
                    end class

                    @suite("second suite")
                    class SecondTest extends rooibos.BaseTestSuite
                        @describe("groupB")
                        @it("is test2")
                        function _()
                            m.assertEqual(2, 2)
                        end function
                    end class

                    @suite("third suite")
                    class ThirdTest extends rooibos.BaseTestSuite
                        @describe("groupC")
                        @it("is test3")
                        function _()
                            m.assertEqual(3, 3)
                        end function
                    end class
                `);
                program.validate();
                expectZeroDiagnostics(program);
                await builder.transpile();
                expectSuiteProcessed('FirstTest');
                expectSuiteProcessed('SecondTest');
                expectSuiteProcessed('ThirdTest');
            });

            it('rewrites hook assertions in every suite', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite("first suite")
                    class FirstTest extends rooibos.BaseTestSuite
                        @describe("groupA")

                        @beforeEach
                        function groupBeforeEach()
                            m.assertTrue(true)
                        end function

                        @it("is test1")
                        function _()
                        end function
                    end class

                    @suite("second suite")
                    class SecondTest extends rooibos.BaseTestSuite
                        @describe("groupB")

                        @beforeEach
                        function groupBeforeEach()
                            m.assertTrue(true)
                        end function

                        @it("is test2")
                        function _()
                        end function
                    end class
                `);
                program.validate();
                expectZeroDiagnostics(program);
                await builder.transpile();
                expect(getSuiteMethodContents('FirstTest', 'groupBeforeEach')).to.include('m.currentAssertLineNumber');
                expect(getSuiteMethodContents('SecondTest', 'groupBeforeEach')).to.include('m.currentAssertLineNumber');
            });

            it('rewrites expectCalled in every suite', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite("first suite")
                    class FirstTest extends rooibos.BaseTestSuite
                        @describe("groupA")
                        @it("is test1")
                        function _()
                            obj = {}
                            m.expectCalled(obj.foo())
                        end function
                    end class

                    @suite("second suite")
                    class SecondTest extends rooibos.BaseTestSuite
                        @describe("groupB")
                        @it("is test2")
                        function _()
                            obj = {}
                            m.expectCalled(obj.foo())
                        end function
                    end class
                `);
                program.validate();
                expectZeroDiagnostics(program);
                await builder.transpile();
                expect(getTestFunctionContents({ className: 'FirstTest' })).to.include('m._expectCalled(');
                expect(getTestFunctionContents({ className: 'SecondTest' })).to.include('m._expectCalled(');
            });

            it('keeps suites with identical group and test names separate', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite("first suite")
                    class FirstTest extends rooibos.BaseTestSuite
                        @describe("group")
                        @it("is a test")
                        function _()
                            m.assertEqual(1, 1)
                        end function
                    end class

                    @suite("second suite")
                    class SecondTest extends rooibos.BaseTestSuite
                        @describe("group")
                        @it("is a test")
                        function _()
                            m.assertEqual(1, 1)
                        end function
                    end class
                `);
                program.validate();
                expectZeroDiagnostics(program);
                await builder.transpile();
                expectSuiteProcessed('FirstTest');
                expectSuiteProcessed('SecondTest');
                //each assertion is rewritten exactly once
                expect(getTestFunctionContents({ className: 'FirstTest' }).match(/m\.currentAssertLineNumber/g)).to.have.lengthOf(1);
                expect(getTestFunctionContents({ className: 'SecondTest' }).match(/m\.currentAssertLineNumber/g)).to.have.lengthOf(1);
            });

            it('supports several node suites for the same component', async () => {
                program.setFile('source/test.spec.bs', `
                    @SGNode("Group")
                    @suite("first node suite")
                    class FirstTest extends rooibos.BaseTestSuite
                        @describe("groupA")
                        @it("is test1")
                        function _()
                            m.assertEqual(1, 1)
                        end function
                    end class

                    @SGNode("Group")
                    @suite("second node suite - with special characters")
                    class SecondTest extends rooibos.BaseTestSuite
                        @describe("groupB")
                        @it("is test2")
                        function _()
                            m.assertEqual(2, 2)
                        end function
                    end class
                `);
                program.validate();
                expectZeroDiagnostics(program);
                await builder.transpile();
                expectSuiteProcessed('FirstTest');
                expectSuiteProcessed('SecondTest');
                const firstXml = getContents('components/rooibos/generated/first_node_suite.xml');
                const secondXml = getContents('components/rooibos/generated/second_node_suite___with_special_characters.xml');
                expect(firstXml).to.include('<component name="first_node_suite" extends="Group">');
                expect(secondXml).to.include('<component name="second_node_suite___with_special_characters" extends="Group">');
                expect(firstXml).to.include('uri="pkg:/source/test.spec.brs"');
                expect(secondXml).to.include('uri="pkg:/source/test.spec.brs"');
            });

            it('supports mixing node and non-node suites', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite("plain suite")
                    class FirstTest extends rooibos.BaseTestSuite
                        @describe("groupA")
                        @it("is test1")
                        function _()
                            m.assertEqual(1, 1)
                        end function
                    end class

                    @SGNode("Group")
                    @suite("node suite")
                    class SecondTest extends rooibos.BaseTestSuite
                        @describe("groupB")
                        @it("is test2")
                        function _()
                            m.assertEqual(2, 2)
                        end function
                    end class
                `);
                program.validate();
                expectZeroDiagnostics(program);
                await builder.transpile();
                expectSuiteProcessed('FirstTest');
                expectSuiteProcessed('SecondTest');
            });

            it('only processes the @only suite when another suite in the file is not included', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite("first suite")
                    class FirstTest extends rooibos.BaseTestSuite
                        @describe("groupA")
                        @it("is test1")
                        function _()
                            m.assertEqual(1, 1)
                        end function
                    end class

                    @only
                    @suite("second suite")
                    class SecondTest extends rooibos.BaseTestSuite
                        @describe("groupB")
                        @it("is test2")
                        function _()
                            m.assertEqual(2, 2)
                        end function
                    end class
                `);
                program.validate();
                await builder.transpile();
                expect(plugin.session.sessionInfo.testSuitesToRun.map(x => x.name)).to.eql(['second suite']);
                expect(getContents('test.spec.brs')).not.to.include('function __FirstTest_method_getTestSuiteData()');
                expect(getTestFunctionContents({ className: 'FirstTest' })).not.to.include('m.currentAssertLineNumber');
                expectSuiteProcessed('SecondTest');
            });

            it('still processes later suites when an earlier suite in the file is ignored', async () => {
                program.setFile('source/test.spec.bs', `
                    @ignore
                    @suite("first suite")
                    class FirstTest extends rooibos.BaseTestSuite
                        @describe("groupA")
                        @it("is test1")
                        function _()
                            m.assertEqual(1, 1)
                        end function
                    end class

                    @suite("second suite")
                    class SecondTest extends rooibos.BaseTestSuite
                        @describe("groupB")
                        @it("is test2")
                        function _()
                            m.assertEqual(2, 2)
                        end function
                    end class
                `);
                program.validate();
                expectZeroDiagnostics(program);
                await builder.transpile();
                expectSuiteProcessed('SecondTest');
            });
        });

        it('handles groups that start with numbers', async () => {
            plugin.afterProgramCreate(program);
            // program.validate();
            const file = program.setFile<BrsFile>('source/test.spec.bs', `
                @suite
                class ATest extends rooibos.BaseTestSuite
                    @describe("1groupA")
                    @it("is test1")
                    @slow(1000)
                    function Test_3()
                    end function
                end class
            `);
            program.validate();
            await builder.transpile();
            expectDiagnostics(builder, [
                { code: 'RBS2213', severity: DiagnosticSeverity.Warning } // no main function
            ]);
            expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
            expect(plugin.session.sessionInfo.suitesCount).to.equal(1);
            expect(plugin.session.sessionInfo.groupsCount).to.equal(1);
            expect(plugin.session.sessionInfo.testsCount).to.equal(1);
            expect(plugin.session.sessionInfo.testSuites.get('ATest').testGroups.get('1groupA')).to.exist;

            expect(
                getContents('rooibosMain.brs')
            ).to.eql(undent`
                function main()
                    Rooibos_init("RooibosScene")
                end function
            `);
            const testFileContents = getContents('test.spec.brs');
            expectFunctionContents(testFileContents, `__ATest_method_getTestSuiteData`, `
                return {
                    name: "ATest"
                    isSolo: false
                    noCatch: false
                    isIgnored: false
                    isAsync: false
                    pkgPath: "${s`source/test.spec.bs`}"
                    filePath: "${s`${tmpPath}/rootDir/source/test.spec.bs`}"
                    lineNumber: 3
                    valid: true
                    hasFailures: false
                    hasSoloTests: false
                    hasIgnoredTests: false
                    hasSoloGroups: false
                    setupFunctionName: ""
                    tearDownFunctionName: ""
                    beforeEachFunctionName: ""
                    afterEachFunctionName: ""
                    isNodeTest: false
                    isAsync: false
                    asyncTimeout: 60000
                    nodeName: ""
                    generatedNodeName: "ATest"
                    testGroups: [
                        {
                            name: "1groupA"
                            isSolo: false
                            isIgnored: false
                            isAsync: false
                            filename: "${s`source/test.spec.bs`}"
                            lineNumber: "4"
                            setupFunctionName: ""
                            tearDownFunctionName: ""
                            beforeEachFunctionName: ""
                            afterEachFunctionName: ""
                            testCases: [
                                {
                                    isSolo: false
                                    noCatch: false
                                    funcName: "rooiboos_test_case_${TestCaseMD5Sum}_0"
                                    isIgnored: false
                                    isAsync: false
                                    asyncTimeout: 2000
                                    slow: 1000
                                    isParamTest: false
                                    name: "is test1"
                                    lineNumber: 7
                                    paramLineNumber: 0
                                    assertIndex: 0
                                    rawParams: invalid
                                    paramTestIndex: 0
                                    expectedNumberOfParams: 0
                                    isParamsValid: true
                                }
                            ]
                        }
                    ]
                }
            `);

            //verify the AST was restored after transpile
            const cls = file.ast.statements[0] as ClassStatement;
            expect(cls.body.find((x) => {
                return isMethodStatement(x) && x.name?.text.toLowerCase() === 'getTestSuiteData'.toLowerCase();
            })).not.to.exist;
        });

        it('test full transpile with complex params', async () => {
            plugin.afterProgramCreate(program);
            // program.validate();
            program.setFile('source/test.spec.bs', `
                @suite
                class ATest extends rooibos.BaseTestSuite
                    @describe("groupA")
                    @it("is test1")
                    @params({"unknown_value": "color"})
                    function Test_3(arg)
                    end function
                end class
            `);
            program.validate();
            await builder.transpile();
            expectDiagnostics(builder, [
                { code: 'RBS2213', severity: DiagnosticSeverity.Warning } // no main function
            ]);
            expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
            expect(plugin.session.sessionInfo.suitesCount).to.equal(1);
            expect(plugin.session.sessionInfo.groupsCount).to.equal(1);
            expect(plugin.session.sessionInfo.testsCount).to.equal(1);

            const testFileContents = getContents('test.spec.brs');
            expectFunctionContentsContains(testFileContents, `__ATest_method_getTestSuiteData`, `
                rawParams: [
                    {
                       "unknown_value": "color"
                    }
                ]
            `);
        });

        it('adds launch hook to existing main function', async () => {
            plugin.afterProgramCreate(program);
            // program.validate();
            const file = program.setFile<BrsFile>('source/main.bs', `
                sub main()
                    print "main"
                end sub
            `);
            program.validate();
            await builder.transpile();

            expect(
                getContents('main.brs')
            ).to.eql(undent`
                sub main()
                    Rooibos_init("RooibosScene")
                    print "main"
                end sub
            `);
            //the AST should not have been permanently modified
            const statements = (file.parser.statements[0] as FunctionStatement).func.body.statements;
            expect(statements).to.be.lengthOf(1);
            expect(statements[0]).to.be.instanceof(PrintStatement);
        });


        it('adds launch hook with custom scene', async () => {
            setupProgram({
                rootDir: _rootDir,
                stagingFolderPath: _stagingFolderPath,
                stagingDir: _stagingFolderPath,
                rooibos: {
                    testSceneName: 'CustomRooibosScene'
                }
            });

            const file = program.setFile<BrsFile>('source/main.bs', `
                sub main()
                    print "main"
                end sub
            `);
            program.validate();
            await builder.transpile();

            expect(
                getContents('main.brs')
            ).to.eql(undent`
                sub main()
                    Rooibos_init("CustomRooibosScene")
                    print "main"
                end sub
            `);
            //the AST should not have been permanently modified
            const statements = (file.parser.statements[0] as FunctionStatement).func.body.statements;
            expect(statements).to.be.lengthOf(1);
            expect(statements[0]).to.be.instanceof(PrintStatement);
        });

        describe('expectCalled transpilation', () => {
            it('correctly transpiles call funcs', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test1")
                        function _()
                            m.expectCalled(m.thing@.getFunction())
                            m.expectCalled(m.thing@.getFunction(), "return")
                            m.expectCalled(m.thing@.getFunction("a", "b"))
                            m.expectCalled(m.thing@.getFunction("a", "b"), "return")
                        end function
                    end class
                `);
                program.validate();
                expect(program.getDiagnostics()).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                await builder.transpile();
                expectTestFunctionContents(`
                    m.currentAssertLineNumber = 7
                    m._expectCalled(m.thing, "callFunc", m, "m.thing", [
                        "getFunction"
                    ])
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 8
                    m._expectCalled(m.thing, "callFunc", m, "m.thing", [
                        "getFunction"
                    ], "return")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 9
                    m._expectCalled(m.thing, "callFunc", m, "m.thing", [
                        "getFunction"
                        "a"
                        "b"
                    ])
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 10
                    m._expectCalled(m.thing, "callFunc", m, "m.thing", [
                        "getFunction"
                        "a"
                        "b"
                    ], "return")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                `);
            });

            it('correctly transpiles func pointers', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test1")
                        function _()
                            m.expectCalled(m.thing.getFunctionField)
                            m.expectCalled(m.thing.getFunctionField, "return")
                        end function
                    end class
                `);
                program.validate();
                expect(program.getDiagnostics()).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                await builder.transpile();
                expect(
                    getTestFunctionContents()
                ).to.eql(undent`
                    m.currentAssertLineNumber = 7
                    m._expectCalled(m.thing, "getFunctionField", m, "m.thing", invalid)
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 8
                    m._expectCalled(m.thing, "getFunctionField", m, "m.thing", invalid, "return")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                `);
            });

            it('correctly transpiles function invocations', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test1")
                        function _()
                            m.expectCalled(m.thing.getFunction())
                            m.expectCalled(m.thing.getFunction(), "return")
                            m.expectCalled(m.thing.getFunction("arg1", "arg2"))
                            m.expectCalled(m.thing.getFunction("arg1", "arg2"), "return")
                        end function
                    end class
                `);
                program.validate();
                await builder.transpile();
                expect(program.getDiagnostics().filter((d) => d.code !== 'RBS2213')).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                expectTestFunctionContents(`
                    m.currentAssertLineNumber = 7
                    m._expectCalled(m.thing, "getFunction", m, "m.thing", [])
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 8
                    m._expectCalled(m.thing, "getFunction", m, "m.thing", [], "return")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 9
                    m._expectCalled(m.thing, "getFunction", m, "m.thing", [
                        "arg1"
                        "arg2"
                    ])
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 10
                    m._expectCalled(m.thing, "getFunction", m, "m.thing", [
                        "arg1"
                        "arg2"
                    ], "return")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                `);
            });
            it('does not produce crashing code for subs', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test1")
                        sub _()
                            m.expectCalled(m.thing.getFunction())
                            m.expectCalled(m.thing.getFunction(), "return")
                            m.expectCalled(m.thing.getFunction("arg1", "arg2"))
                            m.expectCalled(m.thing.getFunction("arg1", "arg2"), "return")
                        end sub
                    end class
                `);
                program.validate();
                await builder.transpile();
                expect(program.getDiagnostics().filter((d) => d.code !== 'RBS2213')).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                expectTestFunctionContents(`
                    m.currentAssertLineNumber = 7
                    m._expectCalled(m.thing, "getFunction", m, "m.thing", [])
                    if m.currentResult?.isFail = true then
                        m.done()
                        return
                    end if
                    m.currentAssertLineNumber = 8
                    m._expectCalled(m.thing, "getFunction", m, "m.thing", [], "return")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return
                    end if
                    m.currentAssertLineNumber = 9
                    m._expectCalled(m.thing, "getFunction", m, "m.thing", [
                        "arg1"
                        "arg2"
                    ])
                    if m.currentResult?.isFail = true then
                        m.done()
                        return
                    end if
                    m.currentAssertLineNumber = 10
                    m._expectCalled(m.thing, "getFunction", m, "m.thing", [
                        "arg1"
                        "arg2"
                    ], "return")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return
                    end if
                `);
            });

            it('does not break when validating again after a transpile', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test1")
                        function _()
                            m.expectCalled(m.thing.getFunction())
                            m.expectCalled(m.thing.getFunction(), "return")
                            m.expectCalled(m.thing.getFunction("arg1", "arg2"))
                            m.expectCalled(m.thing.getFunction("arg1", "arg2"), "return")
                        end function
                    end class
                `);
                program.validate();
                await builder.transpile();
                program.validate();
                expect(program.getDiagnostics().filter((d) => d.code !== 'RBS2213')).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                const testContents = getTestFunctionContents();
                expect(
                    testContents
                ).to.eql(undent`
                    m.currentAssertLineNumber = 7
                    m._expectCalled(m.thing, "getFunction", m, "m.thing", [])
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 8
                    m._expectCalled(m.thing, "getFunction", m, "m.thing", [], "return")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 9
                    m._expectCalled(m.thing, "getFunction", m, "m.thing", [
                        "arg1"
                        "arg2"
                    ])
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 10
                    m._expectCalled(m.thing, "getFunction", m, "m.thing", [
                        "arg1"
                        "arg2"
                    ], "return")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                `);
            });

            it('correctly transpiles enums in assertions', async () => {
                program.setFile('source/test.spec.bs', `
                    namespace lib
                        enum myEnum
                            value = "value"
                        end enum
                    end namespace
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test1")
                        function _()
                            b = { someValue: lib.myEnum.value}
                            m.assertEqual(b, { someValue: lib.myEnum.value})
                        end function
                    end class
                `);
                program.validate();
                expectZeroDiagnostics(program);
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                await builder.transpile();
                expectTestFunctionContents(`
                    b = {
                        someValue: "value"
                    }
                    m.currentAssertLineNumber = 13
                    m.assertEqual(b, {
                        someValue: "value"
                    })
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                `);
            });

            it('correctly transpiles async asserts', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test1")
                        function _()
                            callback = sub()
                                b = { someValue: "value"}
                                m.testSuite.assertEqual(b, { someValue: "value"})
                            end sub
                        end function
                    end class
                `);
                program.validate();
                expect(program.getDiagnostics()).to.be.empty;
                // expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                await builder.transpile();
                const testContents = getTestFunctionContents();
                expect(
                    testContents
                ).to.eql(undent`
                    callback = sub()
                        b = {
                            someValue: "value"
                        }
                        m.testSuite.currentAssertLineNumber = 9
                        m.testSuite.assertEqual(b, {
                            someValue: "value"
                        })
                        if m.testSuite.currentResult?.isFail = true then
                            m.testSuite.done()
                            return
                        end if
                    end sub
                `);
            });

            it('correctly transpiles function invocations - simple object', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test1")
                        function _()
                            item = {id: "item"}
                            m.expectCalled(item.getFunction())
                            m.expectCalled(item.getFunction(), "return")
                            m.expectCalled(item.getFunction("arg1", "arg2"))
                            m.expectCalled(item.getFunction("arg1", "arg2"), "return")
                        end function
                    end class
                `);
                program.validate();
                expect(program.getDiagnostics()).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                await builder.transpile();
                const testContents = getTestFunctionContents();
                expect(
                    testContents
                ).to.eql(undent`
                    item = {
                        id: "item"
                    }
                    m.currentAssertLineNumber = 8
                    m._expectCalled(item, "getFunction", item, "item", [])
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 9
                    m._expectCalled(item, "getFunction", item, "item", [], "return")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 10
                    m._expectCalled(item, "getFunction", item, "item", [
                        "arg1"
                        "arg2"
                    ])
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 11
                    m._expectCalled(item, "getFunction", item, "item", [
                        "arg1"
                        "arg2"
                    ], "return")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                `);
            });

            it('adds mocksByFunctionName lookup function', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test1")
                        function _()
                            m.expectCalled(sayHello("arg1", "arg2"), "return")
                        end function
                    end class
                `);
                program.setFile('source/code.bs', `
                    function sayHello(firstName = "" as string, lastName = "" as string)
                        print firstName + " " + lastName
                    end function
                `);
                program.validate();
                expect(program.getDiagnostics()).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                await builder.transpile();
                let codeText = normalizeGeneratedMockFunctionNames(getContents('code.brs'));
                let ast = getAstFromFileContents(codeText);
                expect(ast.statements.find(s => isFunctionStatement(s) && s.name.text === 'RBS_SM_getMocksByFunctionName')).to.exist;

                expectFunctionContents(codeText, 'RBS_SM_getMocksByFunctionName', `
                    if m._rMocksByFunctionName = invalid
                        m._rMocksByFunctionName = {}
                    end if
                    return m._rMocksByFunctionName
                `);
            });

            it('correctly transpiles global function calls', async () => {

                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test1")
                        function _()
                            item = {id: "item"}
                            m.expectCalled(sayHello("arg1", "arg2"), "return")
                            m.expectCalled(sayHello())
                            m.expectCalled(sayHello(), "return")
                            m.expectCalled(sayHello("arg1", "arg2"))
                        end function
                    end class
                `);
                program.setFile('source/code.bs', `
                    function sayHello(firstName = "" as string, lastName = "" as string)
                        print firstName + " " + lastName
                    end function
                `);
                program.validate();
                expect(program.getDiagnostics()).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                await builder.transpile();
                const testText = getTestFunctionContents();
                expect(
                    testText
                ).to.eql(undent`
                    item = {
                        id: "item"
                    }
                    m.currentAssertLineNumber = 8
                    m._expectCalled(sayHello, "sayHello", invalid, invalid, [
                        "arg1"
                        "arg2"
                    ], "return")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 9
                    m._expectCalled(sayHello, "sayHello", invalid, invalid, [])
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 10
                    m._expectCalled(sayHello, "sayHello", invalid, invalid, [], "return")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 11
                    m._expectCalled(sayHello, "sayHello", invalid, invalid, [
                        "arg1"
                        "arg2"
                    ])
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                `);

                let codeText = normalizeGeneratedMockFunctionNames(getContents('code.brs'));
                expect(codeText).to.equal(undent`
                    function sayHello(firstName = "", lastName = "")
                        __stubs_globalAa = getGlobalAa()
                        if RBS_SM_getMocksByFunctionName()["sayhello"] <> invalid
                            __stubOrMockResult = RBS_SM_getMocksByFunctionName()["sayhello"].callback(firstName, lastName)
                            return __stubOrMockResult
                        else if type(__stubs_globalAa?.__globalStubs?.sayhello).endsWith("Function")
                            __stubFunction = __stubs_globalAa.__globalStubs.sayhello
                            __stubOrMockResult = __stubFunction(firstName, lastName)
                            return __stubOrMockResult
                        else if __stubs_globalAa?.__globalStubs <> invalid and __stubs_globalAa.__globalStubs.doesExist("sayhello")
                            value = __stubs_globalAa.__globalStubs.sayhello
                            return value
                        end if
                        print firstName + " " + lastName
                    end function

                    function RBS_SM_getMocksByFunctionName()
                        if m._rMocksByFunctionName = invalid
                            m._rMocksByFunctionName = {}
                        end if
                        return m._rMocksByFunctionName
                    end function
                `);
            });

            it('correctly transpiles namespaced function calls', async () => {
                plugin.config.isGlobalMethodMockingEnabled = true;
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test1")
                        function _()
                            item = {id: "item"}
                            m.expectCalled(utils.sayHello("arg1", "arg2"), "return")
                            m.expectCalled(utils.sayHello())
                            m.expectCalled(utils.sayHello(), "return")
                            m.expectCalled(utils.sayHello("arg1", "arg2"))
                        end function
                    end class
                `);
                program.setFile('source/code.bs', `
                    namespace utils
                        function sayHello(firstName = "" as string, lastName = "" as string)
                            print firstName + " " + lastName
                        end function
                    end namespace
                `);
                program.validate();
                expect(program.getDiagnostics()).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                await builder.transpile();
                const testText = getTestFunctionContents();
                expect(
                    testText
                ).to.eql(undent`
                    item = {
                        id: "item"
                    }
                    m.currentAssertLineNumber = 8
                    m._expectCalled(utils_sayhello, "utils_sayhello", invalid, invalid, [
                        "arg1"
                        "arg2"
                    ], "return")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 9
                    m._expectCalled(utils_sayhello, "utils_sayhello", invalid, invalid, [])
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 10
                    m._expectCalled(utils_sayhello, "utils_sayhello", invalid, invalid, [], "return")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 11
                    m._expectCalled(utils_sayhello, "utils_sayhello", invalid, invalid, [
                        "arg1"
                        "arg2"
                    ])
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                `);

                let codeText = normalizeGeneratedMockFunctionNames(getContents('code.brs'));
                expectFunctionContents(codeText, 'utils_sayHello', `
                    __stubs_globalAa = getGlobalAa()
                    if RBS_SM_getMocksByFunctionName()["utils_sayhello"] <> invalid
                        __stubOrMockResult = RBS_SM_getMocksByFunctionName()["utils_sayhello"].callback(firstName, lastName)
                        return __stubOrMockResult
                    else if type(__stubs_globalAa?.__globalStubs?.utils_sayhello).endsWith("Function")
                        __stubFunction = __stubs_globalAa.__globalStubs.utils_sayhello
                        __stubOrMockResult = __stubFunction(firstName, lastName)
                        return __stubOrMockResult
                    else if __stubs_globalAa?.__globalStubs <> invalid and __stubs_globalAa.__globalStubs.doesExist("utils_sayhello")
                        value = __stubs_globalAa.__globalStubs.utils_sayhello
                        return value
                    end if
                    print firstName + " " + lastName
                `);
            });
        });

        describe('stubCall transpilation', () => {
            it('correctly transpiles call funcs', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test1")
                        function _()
                            m.stubCall(m.thing@.getFunction())
                            m.stubCall(m.thing@.getFunction(), "return")
                            m.stubCall(m.thing@.getFunction("a", "b"))
                            m.stubCall(m.thing@.getFunction("a", "b"), "return")
                        end function
                    end class
                `);
                program.validate();
                expect(program.getDiagnostics()).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                await builder.transpile();
                expect(
                    getTestFunctionContents()
                ).to.eql(undent`
                    m._stubCall(m.thing, "callFunc", m, "m.thing")
                    m._stubCall(m.thing, "callFunc", m, "m.thing", "return")
                    m._stubCall(m.thing, "callFunc", m, "m.thing")
                    m._stubCall(m.thing, "callFunc", m, "m.thing", "return")
                `);
            });

            it('correctly transpiles func pointers', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test1")
                        function _()
                            m.stubCall(m.thing.getFunctionField)
                            m.stubCall(m.thing.getFunctionField, "return")
                        end function
                    end class
                `);
                program.validate();
                expect(program.getDiagnostics()).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                await builder.transpile();
                expect(
                    getTestFunctionContents()
                ).to.eql(undent`
                    m._stubCall(m.thing, "getFunctionField", m, "m.thing")
                    m._stubCall(m.thing, "getFunctionField", m, "m.thing", "return")
                `);
            });

            it('correctly transpiles func pointers - simple', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test1")
                        function _()
                            item = {id:"item"}
                            m.stubCall(item.getFunctionField)
                            m.stubCall(item.getFunctionField, "return")
                        end function
                    end class
                `);
                program.validate();
                expect(program.getDiagnostics()).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                await builder.transpile();
                expect(
                    getTestFunctionContents()
                ).to.eql(undent`
                    item = {
                        id: "item"
                    }
                    m._stubCall(item, "getFunctionField", item, "item")
                    m._stubCall(item, "getFunctionField", item, "item", "return")
                `);
            });

            it('correctly transpiles function invocations', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test1")
                        function _()
                            m.stubCall(m.thing.getFunction())
                            m.stubCall(m.thing.getFunction(), "return")
                            m.stubCall(m.thing.getFunction("arg1", "arg2"))
                            m.stubCall(m.thing.getFunction("arg1", "arg2"), "return")
                        end function
                    end class
                `);
                program.validate();
                expect(program.getDiagnostics()).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                await builder.transpile();
                expect(
                    getTestFunctionContents()
                ).to.eql(undent`
                    m._stubCall(m.thing, "getFunction", m, "m.thing")
                    m._stubCall(m.thing, "getFunction", m, "m.thing", "return")
                    m._stubCall(m.thing, "getFunction", m, "m.thing")
                    m._stubCall(m.thing, "getFunction", m, "m.thing", "return")
                `);
            });

            it('correctly transpiles function invocations - simple object', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test1")
                        function _()
                            item = {id: "item"}
                            m.stubCall(item.getFunction())
                            m.stubCall(item.getFunction(), "return")
                            m.stubCall(item.getFunction("arg1", "arg2"))
                            m.stubCall(item.getFunction("arg1", "arg2"), "return")
                        end function
                    end class
                `);
                program.validate();
                expect(program.getDiagnostics()).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                await builder.transpile();
                expect(
                    getTestFunctionContents()
                ).to.eql(undent`
                    item = {
                        id: "item"
                    }
                    m._stubCall(item, "getFunction", item, "item")
                    m._stubCall(item, "getFunction", item, "item", "return")
                    m._stubCall(item, "getFunction", item, "item")
                    m._stubCall(item, "getFunction", item, "item", "return")
                `);
            });

            it('correctly transpiles global function and inline anon function param', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("stubs global with inline anon with return value")
                        function _()
                          getGlobalAA().wasCalled = false
                          m.stubCall(globalFunctionWithReturn, function()
                            m.wasCalled = true
                            return true
                          end function)

                          m.assertTrue(globalFunctionWithReturn())
                          m.assertTrue(getGlobalAA().wasCalled)
                          m.assertRunningTestIsPassed()
                        end function
                    end class

                    function globalFunctionWithReturn() as dynamic
                        m.wasCalled = false
                        return false
                    end function
                `);
                program.validate();
                expect(program.getDiagnostics()).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                await builder.transpile();
                const result = getTestFunctionContents();
                expect(
                    result
                ).to.eql(undent`
                    getGlobalAA().wasCalled = false
                    m.stubCall(globalFunctionWithReturn, function()
                        m.wasCalled = true
                        return true
                    end function)
                    m.currentAssertLineNumber = 13
                    m.assertTrue(globalFunctionWithReturn())
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 14
                    m.assertTrue(getGlobalAA().wasCalled)
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 15
                    m.assertRunningTestIsPassed()
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                `);
            });

            it('correctly transpiles namespace function and inline anon function param', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("stubs global with inline anon with return value")
                        function _()
                          getGlobalAA().wasCalled = false
                          m.stubCall(testNamespace.functionWithReturn, function()
                            m.wasCalled = true
                            return true
                          end function)

                          m.assertTrue(testNamespace.functionWithReturn())
                          m.assertTrue(getGlobalAA().wasCalled)
                          m.assertRunningTestIsPassed()
                        end function
                    end class

                    namespace testNamespace
                        function functionWithReturn() as dynamic
                            m.wasCalled = false
                            return false
                        end function
                    end namespace
                `);
                program.validate();
                expect(program.getDiagnostics()).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                await builder.transpile();
                const result = getTestFunctionContents();
                expect(
                    result
                ).to.eql(undent`
                    getGlobalAA().wasCalled = false
                    m.stubCall(testNamespace_functionWithReturn, function()
                        m.wasCalled = true
                        return true
                    end function)
                    m.currentAssertLineNumber = 13
                    m.assertTrue(testNamespace_functionWithReturn())
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 14
                    m.assertTrue(getGlobalAA().wasCalled)
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 15
                    m.assertRunningTestIsPassed()
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                `);
            });

            it('correctly transpiles namespace function and variable anon function param', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("stubs global with anon from variable with return value")
                        function _()
                          getGlobalAA().wasCalled = false
                          stub = function()
                            m.wasCalled = true
                            return true
                          end function
                          m.stubCall(testNamespace.functionWithReturn, stub)

                          m.assertTrue(testNamespace.functionWithReturn())
                          m.assertTrue(getGlobalAA().wasCalled)
                          m.assertRunningTestIsPassed()
                        end function
                    end class

                    namespace testNamespace
                        function functionWithReturn() as dynamic
                            m.wasCalled = false
                            return false
                        end function
                    end namespace
                `);
                program.validate();
                expect(program.getDiagnostics()).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                await builder.transpile();
                const result = getTestFunctionContents();
                expect(
                    result
                ).to.eql(undent`
                    getGlobalAA().wasCalled = false
                    stub = function()
                        m.wasCalled = true
                        return true
                    end function
                    m.stubCall(testNamespace_functionWithReturn, stub)
                    m.currentAssertLineNumber = 14
                    m.assertTrue(testNamespace_functionWithReturn())
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 15
                    m.assertTrue(getGlobalAA().wasCalled)
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 16
                    m.assertRunningTestIsPassed()
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                `);
            });

            it('correctly transpiles namespace function by brightscript name and inline anon function param', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("stubs global with inline anon with return value")
                        function _()
                          getGlobalAA().wasCalled = false
                          m.stubCall(testNamespace_functionWithReturn, function()
                            m.wasCalled = true
                            return true
                          end function)

                          m.assertTrue(testNamespace_functionWithReturn())
                          m.assertTrue(getGlobalAA().wasCalled)
                          m.assertRunningTestIsPassed()
                        end function
                    end class

                    namespace testNamespace
                        function functionWithReturn() as dynamic
                            m.wasCalled = false
                            return false
                        end function
                    end namespace
                `);
                program.validate();
                expect(program.getDiagnostics()).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                await builder.transpile();
                const result = getTestFunctionContents();
                expect(
                    result
                ).to.eql(undent`
                    getGlobalAA().wasCalled = false
                    m.stubCall(testNamespace_functionWithReturn, function()
                        m.wasCalled = true
                        return true
                    end function)
                    m.currentAssertLineNumber = 13
                    m.assertTrue(testNamespace_functionWithReturn())
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 14
                    m.assertTrue(getGlobalAA().wasCalled)
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 15
                    m.assertRunningTestIsPassed()
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                `);
            });

            it('correctly transpiles namespace function by brightscript name and variable anon function param', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("stubs global with anon from variable with return value")
                        function _()
                          getGlobalAA().wasCalled = false
                          stub = function()
                            m.wasCalled = true
                            return true
                          end function
                          m.stubCall(testNamespace_functionWithReturn, stub)

                          m.assertTrue(testNamespace_functionWithReturn())
                          m.assertTrue(getGlobalAA().wasCalled)
                          m.assertRunningTestIsPassed()
                        end function
                    end class

                    namespace testNamespace
                        function functionWithReturn() as dynamic
                            m.wasCalled = false
                            return false
                        end function
                    end namespace
                `);
                program.validate();
                expect(program.getDiagnostics()).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                await builder.transpile();
                const result = getTestFunctionContents();
                expect(
                    result
                ).to.eql(undent`
                    getGlobalAA().wasCalled = false
                    stub = function()
                        m.wasCalled = true
                        return true
                    end function
                    m.stubCall(testNamespace_functionWithReturn, stub)
                    m.currentAssertLineNumber = 14
                    m.assertTrue(testNamespace_functionWithReturn())
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 15
                    m.assertTrue(getGlobalAA().wasCalled)
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 16
                    m.assertRunningTestIsPassed()
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                `);
            });
        });

        describe('currentAssertLineNumber transpilation', () => {
            it('correctly transpiles currentAssertLineNumber with out duplications', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        '+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
                        @describe("tests AssertArrayContainsOnlyValuesOfType")
                        '+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++

                        @it("pass")
                        @params(["one", "two", "three"], "String")
                        @params([1, 2, 3], "Integer")
                        @params([true, true, false], "Boolean")
                        @params([[true, true], [false, false]], "Array")
                        @params([{ "test": 1 }, { "test": 1 }], "AssociativeArray")
                        function _(values, typeName)

                            m.assertArrayContainsOnlyValuesOfType(values, typeName)
                            isFail = m.currentResult.isFail

                            m.currentResult.Reset()

                            m.assertFalse(isFail)

                        end function
                    end class
                `);
                program.validate();
                expect(program.getDiagnostics()).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                await builder.transpile();
                expect(
                    getTestFunctionContents()
                ).to.eql(undent`
                    m.currentAssertLineNumber = 16
                    m.assertArrayContainsOnlyValuesOfType(values, typeName)
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    isFail = m.currentResult.isFail
                    m.currentResult.Reset()
                    m.currentAssertLineNumber = 21
                    m.assertFalse(isFail)
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                `);
            });

            it('does not crash on false assertion match ', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        '+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
                        @describe("tests")
                        '+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++

                        @it("pass")
                        function _()
                            m.test.SUT[getChannelMethod]("expectedStringValue").onFail(m.test, "handler")
                        end function
                    end class
                `);
                program.validate();
                await builder.transpile();
                expect(
                    getTestFunctionContents()
                ).to.eql(undent`
                    m.test.SUT[getChannelMethod]("expectedStringValue").onFail(m.test, "handler")
                `);
            });
        });

        describe('expectNotCalled transpilation', () => {
            it('correctly transpiles call funcs', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test1")
                        function _()
                        m.expectNotCalled(m.thing@.getFunction())
                        m.expectNotCalled(m.thing@.getFunction(), "return")
                        m.expectNotCalled(m.thing@.getFunction())
                        m.expectNotCalled(m.thing@.getFunction(), "return")
                        end function
                    end class
                `);
                program.validate();
                expect(program.getDiagnostics()).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                await builder.transpile();
                expect(
                    getTestFunctionContents()
                ).to.eql(undent`
                    m.currentAssertLineNumber = 7
                    m._expectNotCalled(m.thing, "callFunc", m, "m.thing")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 8
                    m._expectNotCalled(m.thing, "callFunc", m, "m.thing", "return")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 9
                    m._expectNotCalled(m.thing, "callFunc", m, "m.thing")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 10
                    m._expectNotCalled(m.thing, "callFunc", m, "m.thing", "return")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                `);
            });

            it('correctly transpiles callfuncs on simple objects', async () => {
                const file = program.setFile<BrsFile>('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test1")
                        function _()
                            thing = {}
                            m.expectNotCalled(thing@.getFunction())
                            m.expectNotCalled(thing@.getFunction("arg1", "arg2"))
                        end function
                    end class
                `);
                program.validate();
                expect(program.getDiagnostics()).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                await builder.transpile();
                expect(
                    getTestFunctionContents()
                ).to.eql(undent`
                    thing = {}
                    m.currentAssertLineNumber = 8
                    m._expectNotCalled(thing, "callFunc", thing, "thing")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 9
                    m._expectNotCalled(thing, "callFunc", thing, "thing")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                `);
                //verify original code does not remain modified after the transpile cycle
                const testMethod = ((file.ast.statements[0] as ClassStatement).memberMap['_'] as MethodStatement);

                const call1 = (testMethod.func.body.statements[1] as ExpressionStatement).expression as CallExpression;
                expect(call1.args).to.be.lengthOf(1);
                expect(call1.args[0]).to.be.instanceof(CallfuncExpression);
                expect((call1.args[0] as CallfuncExpression).methodName.text).to.eql('getFunction');

                const call2 = (testMethod.func.body.statements[2] as ExpressionStatement).expression as CallExpression;
                expect(call2.args).to.be.lengthOf(1);
                expect(call2.args[0]).to.be.instanceof(CallfuncExpression);
                expect((call2.args[0] as CallfuncExpression).methodName.text).to.eql('getFunction');

            });

            it('correctly transpiles func pointers', async () => {
                const file = program.setFile<BrsFile>('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test1")
                        function _()
                            m.expectNotCalled(m.thing.getFunctionField)
                        end function
                    end class
                `);
                program.validate();
                expect(program.getDiagnostics()).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                await builder.transpile();
                expect(
                    getTestFunctionContents()
                ).to.eql(undent`
                    m.currentAssertLineNumber = 7
                    m._expectNotCalled(m.thing, "getFunctionField", m, "m.thing")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                `);
                //verify original code does not remain modified after the transpile cycle
                const testMethod = ((file.ast.statements[0] as ClassStatement).memberMap['_'] as MethodStatement);
                const call = (testMethod.func.body.statements[0] as ExpressionStatement).expression as CallExpression;
                const arg0 = call.args[0] as DottedGetExpression;
                expect(call.args).to.be.lengthOf(1);
                expect(arg0).to.be.instanceof(DottedGetExpression);
                expect(arg0.name.text).to.eql('getFunctionField');
            });

            it('correctly transpiles function invocations', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test1")
                        function _()
                        m.expectNotCalled(m.thing.getFunction())
                        m.expectNotCalled(m.thing.getFunction(), "return")
                        m.expectNotCalled(m.thing.getFunction())
                        m.expectNotCalled(m.thing.getFunction(), "return")
                        end function
                    end class
                `);
                program.validate();
                expect(program.getDiagnostics()).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                await builder.transpile();
                expectTestFunctionContents(`
                    m.currentAssertLineNumber = 7
                    m._expectNotCalled(m.thing, "getFunction", m, "m.thing")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 8
                    m._expectNotCalled(m.thing, "getFunction", m, "m.thing", "return")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 9
                    m._expectNotCalled(m.thing, "getFunction", m, "m.thing")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 10
                    m._expectNotCalled(m.thing, "getFunction", m, "m.thing", "return")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                `);
            });

            it('correctly transpiles function invocations - simple object', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test1")
                        function _()
                        item = {id: "item"}
                        m.expectNotCalled(item.getFunction())
                        m.expectNotCalled(item.getFunction())
                        end function
                    end class
                `);
                program.validate();
                expect(program.getDiagnostics()).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                await builder.transpile();
                expectTestFunctionContents(`
                    item = {
                        id: "item"
                    }
                    m.currentAssertLineNumber = 8
                    m._expectNotCalled(item, "getFunction", item, "item")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                    m.currentAssertLineNumber = 9
                    m._expectNotCalled(item, "getFunction", item, "item")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                `);
            });
        });

        describe('transpilation in setup hooks', () => {
            it('transpiles stubCall inside beforeEach', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")

                        @beforeEach
                        function _be()
                            m.stubCall(m.thing.getFunction(), "return")
                        end function

                        @it("test1")
                        function _()
                            m.assertTrue(true)
                        end function
                    end class
                `);
                program.validate();
                expect(program.getDiagnostics()).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                await builder.transpile();
                const fileContents = getContents('test.spec.brs');
                expectFunctionContents(fileContents, '__ATest_method__be', `
                    m._stubCall(m.thing, "getFunction", m, "m.thing", "return")
                `);
            });

            it('transpiles expectCalled inside beforeEach with early-exit guard', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")

                        @beforeEach
                        function _be()
                            m.expectCalled(m.thing.getFunction("arg1"), "return")
                        end function

                        @it("test1")
                        function _()
                            m.assertTrue(true)
                        end function
                    end class
                `);
                program.validate();
                expect(program.getDiagnostics()).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                await builder.transpile();
                const fileContents = getContents('test.spec.brs');
                expectFunctionContents(fileContents, '__ATest_method__be', `
                    m.currentAssertLineNumber = 8
                    m._expectCalled(m.thing, "getFunction", m, "m.thing", [
                        "arg1"
                    ], "return")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                `);
            });

            it('emits a bare return in as-void and sub hooks (return invalid fails device compile)', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")

                        @beforeEach
                        function _be() as void
                            m.assertTrue(true)
                        end function

                        @afterEach
                        sub _ae()
                            m.assertTrue(true)
                        end sub

                        @it("test1")
                        function _()
                            m.assertTrue(true)
                        end function
                    end class
                `);
                program.validate();
                expect(program.getDiagnostics()).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                await builder.transpile();
                const fileContents = getContents('test.spec.brs');
                expectFunctionContents(fileContents, '__ATest_method__be', `
                    m.currentAssertLineNumber = 8
                    m.assertTrue(true)
                    if m.currentResult?.isFail = true then
                        m.done()
                        return
                    end if
                `);
                expectFunctionContents(fileContents, '__ATest_method__ae', `
                    m.currentAssertLineNumber = 13
                    m.assertTrue(true)
                    if m.currentResult?.isFail = true then
                        m.done()
                        return
                    end if
                `);
            });

            it('transpiles expectNotCalled inside afterEach', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")

                        @afterEach
                        function _ae()
                            m.expectNotCalled(m.thing.getFunction())
                        end function

                        @it("test1")
                        function _()
                            m.assertTrue(true)
                        end function
                    end class
                `);
                program.validate();
                expect(program.getDiagnostics()).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                await builder.transpile();
                const fileContents = getContents('test.spec.brs');
                expectFunctionContents(fileContents, '__ATest_method__ae', `
                    m.currentAssertLineNumber = 8
                    m._expectNotCalled(m.thing, "getFunction", m, "m.thing")
                    if m.currentResult?.isFail = true then
                        m.done()
                        return invalid
                    end if
                `);
            });

            it('transpiles stubCall inside setup and tearDown', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")

                        @setup
                        function _su()
                            m.stubCall(m.thing.suFn(), "su-return")
                        end function

                        @tearDown
                        function _td()
                            m.stubCall(m.thing.tdFn(), "td-return")
                        end function

                        @it("test1")
                        function _()
                            m.assertTrue(true)
                        end function
                    end class
                `);
                program.validate();
                expect(program.getDiagnostics()).to.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                await builder.transpile();
                const fileContents = getContents('test.spec.brs');
                expectFunctionContents(fileContents, '__ATest_method__su', `
                    m._stubCall(m.thing, "suFn", m, "m.thing", "su-return")
                `);
                expectFunctionContents(fileContents, '__ATest_method__td', `
                    m._stubCall(m.thing, "tdFn", m, "m.thing", "td-return")
                `);
            });

            it('registers global stub functions referenced only from a beforeEach', async () => {
                destroyProgram();
                setupProgram({
                    rootDir: _rootDir,
                    stagingFolderPath: _stagingFolderPath,
                    stagingDir: _stagingFolderPath,
                    rooibos: {
                        isGlobalMethodMockingEnabled: true,
                        isGlobalMethodMockingEfficientMode: true
                    }
                });

                program.setFile('source/code.bs', `
                    function globalFn()
                        return "real"
                    end function
                `);
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")

                        @beforeEach
                        function _be()
                            m.stubCall(globalFn, function()
                                return "stubbed"
                            end function)
                        end function

                        @it("test1")
                        function _()
                            m.assertEqual(globalFn(), "stubbed")
                        end function
                    end class
                `);
                program.validate();
                expect(program.getDiagnostics().filter((d) => d.code !== 'RBS2213')).to.be.empty;
                await builder.transpile();
                expect(plugin.session.globalStubbedMethods.has('globalfn')).to.be.true;
            });

            it('walks each hook method at most once even when reused across groups', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")

                        @beforeEach
                        function _be()
                            m.stubCall(m.thing.getFunction(), "return")
                        end function

                        @it("test1")
                        function _()
                            m.assertTrue(true)
                        end function

                        @describe("groupB")

                        @beforeEach
                        function _be2()
                            m.stubCall(m.thing.getFunction(), "return")
                        end function

                        @it("test2")
                        function _()
                            m.assertTrue(true)
                        end function
                    end class
                `);
                program.validate();
                expect(program.getDiagnostics()).to.be.empty;
                await builder.transpile();
                const fileContents = getContents('test.spec.brs');
                // Each beforeEach should have been transpiled exactly once — if it were
                // walked twice we'd see two m._stubCall(...) lines for the same call.
                expectFunctionContents(fileContents, '__ATest_method__be', `
                    m._stubCall(m.thing, "getFunction", m, "m.thing", "return")
                `);
                expectFunctionContents(fileContents, '__ATest_method__be2', `
                    m._stubCall(m.thing, "getFunction", m, "m.thing", "return")
                `);
            });
        });

        describe('honours tags - simple tests', () => {
            let testSource = `
                @tags("one", "two", "exclude")
                @suite("a")
                class ATest extends rooibos.BaseTestSuite
                    @describe("groupA")
                    @it("is test1")
                    function t1()
                    end function
                end class
                @tags("one", "three")
                @suite("b")
                class BTest extends rooibos.BaseTestSuite
                    @describe("groupB")
                    @it("is test2")
                    function t2()
                    end function
                end class
            `;

            beforeEach(() => {
                setupProgram({
                    rootDir: _rootDir,
                    stagingFolderPath: _stagingFolderPath
                });
            });

            afterEach(() => {
                destroyProgram();
            });

            it('tag one', async () => {
                plugin.session.sessionInfo.includeTags = ['one'];
                program.setFile('source/test.spec.bs', testSource);
                program.validate();
                await builder.transpile();
                expectDiagnostics(program, [
                    { code: 'RBS2213', severity: DiagnosticSeverity.Warning } // no main function
                ]);
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun[0].name).to.equal('a');
                expect(plugin.session.sessionInfo.testSuitesToRun[1].name).to.equal('b');
            });

            it('tag two', async () => {
                plugin.session.sessionInfo.includeTags = ['two'];
                program.setFile('source/test.spec.bs', testSource);
                program.validate();
                await builder.transpile();
                expectDiagnostics(program, [
                    { code: 'RBS2213', severity: DiagnosticSeverity.Warning } // no main function
                ]);
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun[0].name).to.equal('a');
            });

            it('tag three', async () => {
                plugin.session.sessionInfo.includeTags = ['three'];
                program.setFile('source/test.spec.bs', testSource);
                program.validate();
                await builder.transpile();
                expectDiagnostics(program, [
                    { code: 'RBS2213', severity: DiagnosticSeverity.Warning } // no main function
                ]);
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun[0].name).to.equal('b');
            });

            it('tag exclude', async () => {
                plugin.session.sessionInfo.excludeTags = ['exclude'];
                program.setFile('source/test.spec.bs', testSource);
                program.validate();
                await builder.transpile();
                expectDiagnostics(program, [
                    { code: 'RBS2213', severity: DiagnosticSeverity.Warning } // no main function
                ]);
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun[0].name).to.equal('b');
            });

            it('include and exclude tags', async () => {
                plugin.session.sessionInfo.includeTags = ['one', 'two'];
                plugin.session.sessionInfo.excludeTags = ['exclude'];
                program.setFile('source/test.spec.bs', testSource);
                program.validate();
                await builder.transpile();
                expectDiagnostics(program, [
                    { code: 'RBS2213', severity: DiagnosticSeverity.Warning } // no main function
                ]);
                expect(plugin.session.sessionInfo.testSuitesToRun).to.be.empty;
            });

            it('Need all tags', async () => {
                plugin.session.sessionInfo.includeTags = ['one', 'two'];
                program.setFile('source/test.spec.bs', testSource);
                program.validate();
                await builder.transpile();
                expectDiagnostics(program, [
                    { code: 'RBS2213', severity: DiagnosticSeverity.Warning } // no main function
                ]);
                expect(plugin.session.sessionInfo.testSuitesToRun).to.not.be.empty;
                expect(plugin.session.sessionInfo.testSuitesToRun[0].name).to.equal('a');
            });
        });
    });

    describe('@params', () => {
        /**
         * Strips insignificant whitespace (outside of string literals) so generated code can be compared regardless of formatting.
         * Newline-separated array/AA elements are converted to comma-separated ones.
         */
        function normalize(text: string) {
            return text.trim().split(/("(?:[^"]|"")*")/).map((part, i) => {
                if (i % 2 === 1) {
                    return part;
                }
                return part
                    .replace(/\s*\n\s*/g, ',')
                    .replace(/\s+/g, '')
                    .replace(/,+/g, ',')
                    .replace(/([[{:]),/g, '$1')
                    .replace(/,([\]}])/g, '$1');
            }).join('');
        }

        /**
         * Transpile the program and return the normalized `rawParams` value for every test case in `source/test.spec.brs`
         */
        async function getTranspiledRawParams(filename = 'test.spec.brs') {
            program.validate();
            await builder.transpile();
            const contents = getContents(filename);
            const result: string[] = [];
            const regex = /rawParams:([\s\S]*?)\n\s*paramTestIndex:/g;
            let match: RegExpExecArray;
            while ((match = regex.exec(contents))) {
                result.push(normalize(match[1]));
            }
            return result;
        }

        function getTestCases(suiteName = 'ATest', groupName = 'groupA') {
            return plugin.session.sessionInfo.testSuites.get(suiteName).testGroups.get(groupName).testCases;
        }

        function getNonMainDiagnostics() {
            //ignore the "no main function" warning
            return program.getDiagnostics().filter(x => x.code !== 'RBS2213');
        }

        describe('literal values', () => {
            it('supports strings', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params("hello", "world")
                        @params("", "with spaces in it")
                        @params("http://some.url?a=1&b=2", "!@#$%^&*()")
                        function _(a, b)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '["hello","world"]',
                    '["","with spaces in it"]',
                    '["http://some.url?a=1&b=2","!@#$%^&*()"]'
                ]);
                expect(getNonMainDiagnostics()).to.be.empty;
            });

            it('supports integers, including negatives', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(0, 1)
                        @params(-1, 100)
                        @params(-100, -2147483648)
                        function _(a, b)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '[0,1]',
                    '[-1,100]',
                    '[-100,-2147483648]'
                ]);
            });

            it('supports floats', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(1.5, -2.25)
                        @params(0.1, 3.0)
                        function _(a, b)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '[1.5,-2.25]',
                    '[0.1,3.0]'
                ]);
            });

            it('supports hex integers', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(&hFF, -&h10)
                        function _(a, b)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '[&hFF,-&h10]'
                ]);
            });

            it('does not mangle strings that contain the word null', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params("null", "nullable", { "isNull": "not null" })
                        function _(a, b, c)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '["null","nullable",{"isNull":"not null"}]'
                ]);
            });

            it('supports booleans in any case', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(true, false)
                        @params(TRUE, False)
                        function _(a, b)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '[true,false]',
                    '[TRUE,False]'
                ]);
            });

            it('supports invalid', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(invalid, "a")
                        @params("b", invalid)
                        function _(a, b)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '[invalid,"a"]',
                    '["b",invalid]'
                ]);
            });

            it('supports simple template strings', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(\`hello\`)
                        function _(a)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '["hello"]'
                ]);
            });

            it('supports arrays', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(["one", "two", "three"], "String")
                        @params([1, 2, 3], "Integer")
                        @params([true, false], "Boolean")
                        @params([], "Empty")
                        @params([1, "two", true, invalid, -5], "Mixed")
                        function _(a, b)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '[["one","two","three"],"String"]',
                    '[[1,2,3],"Integer"]',
                    '[[true,false],"Boolean"]',
                    '[[],"Empty"]',
                    '[[1,"two",true,invalid,-5],"Mixed"]'
                ]);
            });

            it('supports nested arrays', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params([[true, true], [false, [1, 2]]])
                        function _(a)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '[[[true,true],[false,[1,2]]]]'
                ]);
            });

            it('supports associative arrays with quoted and unquoted keys', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params({ "quoted": "a", unquoted: 1 })
                        @params({})
                        function _(a)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '[{"quoted":"a",unquoted:1}]',
                    '[{}]'
                ]);
            });

            it('supports nested associative arrays and arrays', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params({ "a": { "b": [1, { "c": true }] }, "d": invalid }, [{ "e": -1.5 }])
                        function _(a, b)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '[{"a":{"b":[1,{"c":true}]},"d":invalid},[{"e":-1.5}]]'
                ]);
            });

            it('supports multi-line params', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params([
                            1,
                            2
                        ], {
                            "a": "b"
                        })
                        function _(a, b)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '[[1,2],{"a":"b"}]'
                ]);
            });

            it('flags unresolvable identifiers', () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(someUnknownVariable, Some.Unknown.Thing)
                        @params([notAThing], { "a": alsoNotAThing })
                        function _(a, b)
                        end function
                    end class
                `);
                program.validate();
                expect(getNonMainDiagnostics().map(x => x.message)).to.eql([
                    DiagnosticMessages.cannotFindName('someUnknownVariable').message,
                    DiagnosticMessages.cannotFindName('Some').message,
                    DiagnosticMessages.cannotFindName('notAThing').message,
                    DiagnosticMessages.cannotFindName('alsoNotAThing').message
                ]);
            });

            it('transpiles expressions as-is', async () => {
                program.setFile('source/test.spec.bs', `
                    function getValue()
                        return 1
                    end function

                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(1 + 2, getValue(), "a" + "b")
                        function _(a, b, c)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '[1+2,getValue(),"a"+"b"]'
                ]);
                expect(getNonMainDiagnostics()).to.be.empty;
            });
        });

        describe('test case generation', () => {
            it('creates one test case per @params annotation with the correct metadata', async () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(1)
                        @params(2)
                        @params(3)
                        function _(a)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql(['[1]', '[2]', '[3]']);
                const testCases = getTestCases();
                expect(testCases.map(x => x.paramTestIndex)).to.eql([0, 1, 2]);
                expect(testCases.map(x => x.isParamTest)).to.eql([true, true, true]);
                expect(testCases.map(x => x.expectedNumberOfParams)).to.eql([1, 1, 1]);
                expect(testCases.map(x => x.paramLineNumber)).to.eql([5, 6, 7]);
            });

            it('marks @onlyparams test cases as solo', () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(1)
                        @onlyparams(2)
                        function _(a)
                        end function
                    end class
                `);
                program.validate();
                expect(getTestCases().map(x => x.isSolo)).to.eql([false, true]);
            });

            it('marks @ignoreparams test cases as ignored', () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(1)
                        @ignoreparams(2)
                        function _(a)
                        end function
                    end class
                `);
                program.validate();
                expect(getTestCases().map(x => x.isIgnored)).to.eql([false, true]);
            });

            it('flags params whose count does not match the function signature', () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(1, 2)
                        function _(a)
                        end function
                    end class
                `);
                program.validate();
                expect(getNonMainDiagnostics().map(x => x.code)).to.eql(['RBS2206']);
            });
        });

        describe('enums', () => {
            it('supports string enum members (from the issue)', async () => {
                program.setFile('source/test.spec.bs', `
                    enum Types
                        TYPE_1 = "type1"
                        TYPE_2 = "type2"
                    end enum

                    @suite
                    class ATest
                        @describe("groupA")
                        @it("Testing some function")
                        @params(Types.TYPE_1)
                        @params(Types.TYPE_2)
                        sub _(typeStr as string)
                        end sub
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '["type1"]',
                    '["type2"]'
                ]);
                expect(getNonMainDiagnostics()).to.be.empty;
            });

            it('supports implicit and explicit integer enum members', async () => {
                program.setFile('source/test.spec.bs', `
                    enum Direction
                        up
                        down
                        left = 10
                        right
                        back = -5
                    end enum

                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(Direction.up, Direction.down, Direction.left, Direction.right, Direction.back)
                        function _(a, b, c, d, e)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '[0,1,10,11,-5]'
                ]);
            });

            it('supports float enum members', async () => {
                program.setFile('source/test.spec.bs', `
                    enum Ratio
                        half = 0.5
                        negative = -1.25
                    end enum

                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(Ratio.half, Ratio.negative)
                        function _(a, b)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '[0.5,-1.25]'
                ]);
            });

            it('supports hex integer enum members', async () => {
                program.setFile('source/test.spec.bs', `
                    enum Color
                        red = &hFF0000
                        next
                    end enum

                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(Color.red, Color.next)
                        function _(a, b)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    `[&hFF0000,${0xFF0001}]`
                ]);
            });

            it('resolves enum names case-insensitively', async () => {
                program.setFile('source/test.spec.bs', `
                    enum Types
                        TYPE_1 = "type1"
                    end enum

                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(types.type_1)
                        @params(TYPES.Type_1)
                        function _(a)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '["type1"]',
                    '["type1"]'
                ]);
            });

            it('supports enums declared in another file', async () => {
                program.setFile('source/enums.bs', `
                    enum Types
                        TYPE_1 = "type1"
                    end enum
                `);
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(Types.TYPE_1)
                        function _(a)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '["type1"]'
                ]);
                expect(getNonMainDiagnostics()).to.be.empty;
            });

            it('supports fully-qualified namespaced enums', async () => {
                program.setFile('source/enums.bs', `
                    namespace Alpha.Beta
                        enum Types
                            TYPE_1 = "type1"
                        end enum
                    end namespace
                `);
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(Alpha.Beta.Types.TYPE_1)
                        function _(a)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '["type1"]'
                ]);
            });

            it('supports enums referenced relative to the suite namespace', async () => {
                program.setFile('source/test.spec.bs', `
                    namespace Alpha
                        enum Types
                            TYPE_1 = "type1"
                        end enum

                        @suite
                        class ATest
                            @describe("groupA")
                            @it("test")
                            @params(Types.TYPE_1)
                            @params(Alpha.Types.TYPE_1)
                            function _(a)
                            end function
                        end class
                    end namespace
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '["type1"]',
                    '["type1"]'
                ]);
            });

            it('supports enums nested inside arrays and associative arrays', async () => {
                program.setFile('source/test.spec.bs', `
                    enum Types
                        TYPE_1 = "type1"
                        TYPE_2 = "type2"
                    end enum

                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params([Types.TYPE_1, Types.TYPE_2], { "type": Types.TYPE_1, nested: { list: [Types.TYPE_2] } })
                        function _(a, b)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '[["type1","type2"],{"type":"type1",nested:{list:["type2"]}}]'
                ]);
            });

            it('supports mixing enums with literal values', async () => {
                program.setFile('source/test.spec.bs', `
                    enum Types
                        TYPE_1 = "type1"
                    end enum

                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(Types.TYPE_1, "expected", 1, true, invalid)
                        function _(a, b, c, d, e)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '["type1","expected",1,true,invalid]'
                ]);
            });

            it('flags unknown enum members', async () => {
                program.setFile('source/test.spec.bs', `
                    enum Types
                        TYPE_1 = "type1"
                    end enum

                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(Types.NOT_A_MEMBER)
                        function _(a)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '[Types.NOT_A_MEMBER]'
                ]);
                expect(getNonMainDiagnostics().map(x => x.message)).to.eql([
                    DiagnosticMessages.unknownEnumValue('NOT_A_MEMBER', 'Types').message
                ]);
            });

            it('does not flag enum references in params as unknown names', () => {
                program.setFile('source/test.spec.bs', `
                    namespace Alpha
                        enum Types
                            TYPE_1 = "type1"
                        end enum
                    end namespace

                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(Alpha.Types.TYPE_1)
                        @onlyparams(Alpha.Types.TYPE_1)
                        @ignoreparams(Alpha.Types.TYPE_1)
                        function _(a)
                        end function
                    end class
                `);
                program.validate();
                expect(getNonMainDiagnostics()).to.be.empty;
            });

            it('still flags unknown names in params', () => {
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(NotAThing.TYPE_1)
                        function _(a)
                        end function
                    end class
                `);
                program.validate();
                expect(getNonMainDiagnostics().map(x => x.message)).to.eql([
                    DiagnosticMessages.cannotFindName('NotAThing').message
                ]);
            });

            it('still validates the param count when using enums', () => {
                program.setFile('source/test.spec.bs', `
                    enum Types
                        TYPE_1 = "type1"
                    end enum

                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(Types.TYPE_1, Types.TYPE_1)
                        function _(a)
                        end function
                    end class
                `);
                program.validate();
                expect(getNonMainDiagnostics().map(x => x.code)).to.eql(['RBS2206']);
            });

            it('supports enums in node tests', async () => {
                program.setFile('source/test.spec.bs', `
                    enum Types
                        TYPE_1 = "type1"
                    end enum

                    @suite
                    @SGNode("Group")
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(Types.TYPE_1)
                        function _(a)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '["type1"]'
                ]);
            });

            it('does not permanently modify the annotation AST', async () => {
                const file = program.setFile<BrsFile>('source/test.spec.bs', `
                    enum Types
                        TYPE_1 = "type1"
                    end enum

                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(Types.TYPE_1)
                        function _(a)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql(['["type1"]']);
                const cls = file.ast.statements.find(x => x.constructor.name === 'ClassStatement') as ClassStatement;
                const method = cls.body.find(x => isMethodStatement(x)) as MethodStatement;
                const paramsAnnotation = method.annotations.find(x => x.name.toLowerCase() === 'params');
                expect(paramsAnnotation.getArguments()).to.eql([null]);
                expect(isDottedGetExpression(paramsAnnotation.call.args[0])).to.be.true;
            });
        });

        describe('constants', () => {
            it('supports string, number, and boolean constants', async () => {
                program.setFile('source/test.spec.bs', `
                    const NAME = "bob"
                    const AGE = 42
                    const HEIGHT = 1.8
                    const NEGATIVE = -7
                    const IS_ADMIN = true

                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(NAME, AGE, HEIGHT, NEGATIVE, IS_ADMIN)
                        function _(a, b, c, d, e)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '["bob",42,1.8,(-7),true]'
                ]);
                expect(getNonMainDiagnostics()).to.be.empty;
            });

            it('supports invalid constants', async () => {
                program.setFile('source/test.spec.bs', `
                    const NOTHING = invalid

                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(NOTHING)
                        function _(a)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '[invalid]'
                ]);
            });

            it('supports array and associative array constants', async () => {
                program.setFile('source/test.spec.bs', `
                    const LIST = [1, "two", true]
                    const MAP = { "a": 1, b: [2, 3] }

                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(LIST, MAP)
                        function _(a, b)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '[([1,"two",true]),({"a":1,b:[2,3]})]'
                ]);
            });

            it('supports constants declared in another file', async () => {
                program.setFile('source/constants.bs', `
                    const NAME = "bob"
                `);
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(NAME)
                        function _(a)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '["bob"]'
                ]);
            });

            it('supports fully-qualified namespaced constants', async () => {
                program.setFile('source/constants.bs', `
                    namespace Alpha.Beta
                        const NAME = "bob"
                    end namespace
                `);
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(Alpha.Beta.NAME)
                        function _(a)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '["bob"]'
                ]);
            });

            it('supports constants referenced relative to the suite namespace', async () => {
                program.setFile('source/test.spec.bs', `
                    namespace Alpha
                        const NAME = "bob"

                        @suite
                        class ATest
                            @describe("groupA")
                            @it("test")
                            @params(NAME)
                            @params(Alpha.NAME)
                            function _(a)
                            end function
                        end class
                    end namespace
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '["bob"]',
                    '["bob"]'
                ]);
            });

            it('supports constants whose values reference other constants and enums', async () => {
                program.setFile('source/constants.bs', `
                    namespace Alpha
                        enum Types
                            TYPE_1 = "type1"
                        end enum
                        const BASE = "base"
                        const ALIAS = Alpha.BASE
                        const FROM_ENUM = Alpha.Types.TYPE_1
                        const COMPOSITE = [ALIAS, { "type": FROM_ENUM }]
                    end namespace
                `);
                program.setFile('source/test.spec.bs', `
                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(Alpha.ALIAS, Alpha.FROM_ENUM, Alpha.COMPOSITE)
                        function _(a, b, c)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '["base","type1",(["base",{"type":"type1"}])]'
                ]);
            });

            it('does not hang on circular constant references', async () => {
                program.setFile('source/test.spec.bs', `
                    const A = B
                    const B = A

                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(A)
                        function _(a)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '[A]'
                ]);
            });

            it('supports constants with expression values', async () => {
                program.setFile('source/test.spec.bs', `
                    const SUM = 1 + 2

                    @suite
                    class ATest
                        @describe("groupA")
                        @it("test")
                        @params(SUM)
                        function _(a)
                        end function
                    end class
                `);
                expect(await getTranspiledRawParams()).to.eql([
                    '[(1+2)]'
                ]);
            });
        });
    });

    describe('does not prevent component scope validation of node tests', () => {
        it('does not prevent valid scope based diagnostics for node tests', () => {
            program.setFile('components/customComponent.xml', `
                <component name="CustomComponent" extends="Group" />
            `);
            program.setFile('source/baseTestClass.spec.bs', `
                class BaseTestClass extends rooibos.BaseTestSuite
                    public function customHelperFunction() as boolean
                        return true
                    end function
                end class
            `);
            program.setFile('components/test2.spec.bs', `
                @suite
                @SGNode("CustomComponent")
                class ATest2 extends BaseTestClass
                    @describe("groupA")
                    @it("test1")
                    function _()
                        item = {id: "item"}
                        m.expectNotCalled(item.getFunction())
                        m.expectNotCalled(item.getFunction())
                    end function
                end class
            `);
            program.validate();
            expect(program.getDiagnostics().map(x => x.message)).to.eql([`Cannot find name 'BaseTestClass'`]);
        });
    });

    describe('addTestRunnerMetadata', () => {
        it('does not permanently modify the AST', async () => {
            program.setFile('source/test.spec.bs', `
                @suite
                class ATest1
                    @describe("groupA")
                    @it("test1")
                    function _()
                        item = {id: "item"}
                        m.expectNotCalled(item.getFunction())
                        m.expectNotCalled(item.getFunction())
                    end function
                end class
            `);
            program.setFile('source/test2.spec.bs', `
                @suite
                class ATest2
                    @describe("groupA")
                    @it("test1")
                    function _()
                        item = {id: "item"}
                        m.expectNotCalled(item.getFunction())
                        m.expectNotCalled(item.getFunction())
                    end function
                end class
            `);
            program.validate();
            expect(program.getDiagnostics()).to.be.empty;

            function findMethod(methodName: string) {
                const file = program.getFile<BrsFile>('source/rooibos/RuntimeConfig.bs');
                let classStatement = file.parser.references.classStatementLookup.get('rooibos.runtimeconfig');
                const method = classStatement.methods.find(x => x.name.text.toLowerCase() === methodName.toLowerCase());
                return method;
            }

            //the methods should be empty by default
            expect(findMethod('getVersionText').func.body.statements).to.be.empty;
            expect(findMethod('getRuntimeConfig').func.body.statements).to.be.empty;
            expect(findMethod('getTestSuiteClassMap').func.body.statements).to.be.empty;
            expect(findMethod('getIgnoredTestInfo').func.body.statements).to.be.empty;

            await builder.transpile();

            expect(
                getTestFunctionContents({ className: 'ATest1' })
            ).to.eql(undent`
                item = {
                    id: "item"
                }
                m.currentAssertLineNumber = 8
                m._expectNotCalled(item, "getFunction", item, "item")
                if m.currentResult?.isFail = true then
                    m.done()
                    return invalid
                end if
                m.currentAssertLineNumber = 9
                m._expectNotCalled(item, "getFunction", item, "item")
                if m.currentResult?.isFail = true then
                    m.done()
                    return invalid
                end if
            `);

            const runtimeConfigContents = getContents('source/rooibos/RuntimeConfig.brs');

            const runtimeConfigAst = getAstFromFileContents(runtimeConfigContents);

            const commentedImports: CommentStatement[] = runtimeConfigAst.statements.filter(x => isCommentStatement(x) && x.text.startsWith(`'import`)) as CommentStatement[];
            expect(commentedImports.length).to.greaterThan(0);
            expect(commentedImports[0].text).to.include('pkg:/source/rooibos/JUnitTestReporter.bs');
            expect(commentedImports[0].text).to.include('pkg:/source/rooibos/ConsoleTestReporter.bs');
            expect(commentedImports[0].text).to.include('pkg:/source/rooibos/MochaTestReporter.bs');

            expectFunctionContents(runtimeConfigContents, '__rooibos_RuntimeConfig_method_getVersionText', `
                return "${version}"
            `);

            expectFunctionContents(runtimeConfigContents, '__rooibos_RuntimeConfig_method_getRuntimeConfig', `
                return {
                    "reporters": [
                        rooibos_ConsoleTestReporter
                    ]
                    "failFast": true
                    "sendHomeOnFinish": true
                    "logLevel": 0
                    "showOnlyFailures": true
                    "printTestTimes": true
                    "lineWidth": 60
                    "printLcov": false
                    "port": "invalid"
                    "catchCrashes": true
                    "colorizeOutput": false
                    "throwOnFailedAssertion": false
                    "keepAppOpen": true
                    "shutdownDelay": 400
                    "codeCoverage": false
                }
            `);

            expectFunctionContents(runtimeConfigContents, '__rooibos_RuntimeConfig_method_getTestSuiteClassMap', `
                return {
                    "ATest1": ATest1
                    "ATest2": ATest2
                }
            `);

            //the methods should be empty again after transpile has finished
            expect(findMethod('getVersionText').func.body.statements).to.be.empty;
            expect(findMethod('getRuntimeConfig').func.body.statements).to.be.empty;
            expect(findMethod('getTestSuiteClassMap').func.body.statements).to.be.empty;
            expect(findMethod('getIgnoredTestInfo').func.body.statements).to.be.empty;
        });

        const params: [string[], string[]][] = [
            [[], ['rooibos_ConsoleTestReporter']],
            [['CONSOLE'], ['rooibos_ConsoleTestReporter']],
            [['MyCustomReporter'], ['MyCustomReporter']],
            [['mocha'], ['rooibos_MochaTestReporter']],
            [['JUnit', 'MyCustomReporter'], ['rooibos_JUnitTestReporter', 'MyCustomReporter']]
        ];
        it('adds custom test reporters', async function test() {
            this.timeout(10_000);
            for (const [reporters, expected] of params) {
                setupProgram({
                    rootDir: _rootDir,
                    stagingFolderPath: _stagingFolderPath,
                    stagingDir: _stagingFolderPath,
                    rooibos: {
                        reporters: reporters
                    }
                });

                program.validate();
                expect(program.getDiagnostics()).to.be.empty;

                await builder.transpile();

                const fullExpected = undent`
                    return {
                        "reporters": [
                            ${expected.join('\n                            ')}
                        ]
                        "failFast": true
                        "sendHomeOnFinish": true
                        "logLevel": 0
                        "showOnlyFailures": true
                        "printTestTimes": true
                        "lineWidth": 60
                        "printLcov": false
                        "port": "invalid"
                        "catchCrashes": true
                        "colorizeOutput": false
                        "throwOnFailedAssertion": false
                        "keepAppOpen": true
                        "shutdownDelay": 400
                        "codeCoverage": false
                    }
                `;

                const runtimeConfigContents = getFunctionContents(
                    getContents('source/rooibos/RuntimeConfig.brs'),
                    /^__rooibos_RuntimeConfig_method_getRuntimeConfig$/
                );

                expect(runtimeConfigContents).to.eql(fullExpected);

                destroyProgram();
            }
        });

        it('supports a custom shutdownDelay', async () => {
            setupProgram({
                rootDir: _rootDir,
                stagingFolderPath: _stagingFolderPath,
                stagingDir: _stagingFolderPath,
                rooibos: {
                    shutdownDelay: 1500
                }
            });

            program.validate();
            expect(program.getDiagnostics()).to.be.empty;

            await builder.transpile();

            const runtimeConfigContents = getFunctionContents(
                getContents('source/rooibos/RuntimeConfig.brs'),
                /^__rooibos_RuntimeConfig_method_getRuntimeConfig$/
            );

            expect(runtimeConfigContents).to.include(`"shutdownDelay": 1500`);

            destroyProgram();
        });

        describe('globalFields', () => {
            function setupWithGlobalFields(globalFields?: string) {
                setupProgram({
                    rootDir: _rootDir,
                    stagingFolderPath: _stagingFolderPath,
                    stagingDir: _stagingFolderPath,
                    cwd: _rootDir,
                    rooibos: globalFields ? { globalFields: globalFields } : {}
                });
            }

            function getRuntimeConfigFunction() {
                return getFunctionContents(
                    getContents('source/rooibos/RuntimeConfig.brs'),
                    /^__rooibos_RuntimeConfig_method_getRuntimeConfig$/
                );
            }

            it('does not add the option or a file when globalFields is not set', async () => {
                setupWithGlobalFields();
                program.validate();
                await builder.transpile();

                expect(getRuntimeConfigFunction()).not.to.include('globalFields');
                expect(fsExtra.pathExistsSync(s`${_stagingFolderPath}/rooibos_global_fields.json`)).to.be.false;
                destroyProgram();
            });

            it('copies the file into the staging dir and points the runtime config at it', async () => {
                fsExtra.outputFileSync(s`${_rootDir}/globals.json`, JSON.stringify({
                    '*': { isDebug: false },
                    'MyWidget': { user: { name: 'test' } }
                }, undefined, 4));
                setupWithGlobalFields('globals.json');
                program.validate();
                await builder.transpile();

                expect(getRuntimeConfigFunction()).to.include(`"globalFields": "pkg:/rooibos_global_fields.json"`);
                expect(fsExtra.readJsonSync(s`${_stagingFolderPath}/rooibos_global_fields.json`)).to.eql({
                    '*': { isDebug: false },
                    'MyWidget': { user: { name: 'test' } }
                });
                destroyProgram();
            });

            it('resolves the path against cwd when there is no bsconfig, not rootDir', async () => {
                fsExtra.outputFileSync(s`${tmpPath}/config/globals.json`, '{"*": {"a": 1}}');
                setupProgram({
                    rootDir: _rootDir,
                    stagingFolderPath: _stagingFolderPath,
                    stagingDir: _stagingFolderPath,
                    cwd: tmpPath,
                    rooibos: { globalFields: 'config/globals.json' }
                });
                program.validate();
                await builder.transpile();

                expect(fsExtra.readJsonSync(s`${_stagingFolderPath}/rooibos_global_fields.json`)).to.eql({ '*': { a: 1 } });
                destroyProgram();
            });

            it('resolves the path against the folder of the bsconfig when there is one', async () => {
                fsExtra.outputFileSync(s`${tmpPath}/proj/bsconfig.json`, '{}');
                fsExtra.outputFileSync(s`${tmpPath}/proj/globals.json`, '{"*": {"b": 2}}');
                setupProgram({
                    project: s`${tmpPath}/proj/bsconfig.json`,
                    rootDir: _rootDir,
                    stagingFolderPath: _stagingFolderPath,
                    stagingDir: _stagingFolderPath,
                    cwd: _rootDir,
                    rooibos: { globalFields: 'globals.json' }
                });
                program.validate();
                await builder.transpile();

                expect(fsExtra.readJsonSync(s`${_stagingFolderPath}/rooibos_global_fields.json`)).to.eql({ '*': { b: 2 } });
                destroyProgram();
            });

            it('fails with a clear message when globalFields is not a string', () => {
                setupProgram({
                    rootDir: _rootDir,
                    stagingFolderPath: _stagingFolderPath,
                    stagingDir: _stagingFolderPath,
                    rooibos: { globalFields: { a: 1 } }
                });
                program.validate();
                expect(() => plugin.session.addGlobalFieldsFile(program)).to.throw('globalFields option must be a path');
                destroyProgram();
            });

            it('fails with a clear message when the file is missing', () => {
                setupWithGlobalFields('missing.json');
                program.validate();
                expect(() => plugin.session.addGlobalFieldsFile(program)).to.throw('could not read the globalFields file');
                destroyProgram();
            });

            it('fails when the file is not a JSON object', () => {
                fsExtra.outputFileSync(s`${_rootDir}/globals.json`, '[1, 2]');
                setupWithGlobalFields('globals.json');
                program.validate();
                expect(() => plugin.session.addGlobalFieldsFile(program)).to.throw('must contain a JSON object');
                destroyProgram();
            });
        });
    });

    describe.skip('run a local project', () => {
        it('sanity checks on parsing - only run this outside of ci', () => {
            let programBuilder = new ProgramBuilder();
            let swv = {
                'stagingFolderPath': 'build',
                'rootDir': '/home/george/hope/open-source/rooibos/tests',
                'files': ['manifest', 'source/**/*.*', 'components/**/*.*'],
                'autoImportComponentScript': true,
                'createPackage': false,
                'diagnosticFilters': [
                    {
                        'src': '**/roku_modules/**/*.*',
                        'codes': [1107, 1009]
                    }
                ],
                'rooibos': {
                    'showOnlyFailures': true,
                    'catchCrashes': true,
                    'colorizeOutput': false,
                    'throwOnFailedAssertion': false,
                    'lineWidth': 70,
                    'failFast': false,
                    'sendHomeOnFinish': false,
                    'keepAppOpen': true
                },
                'maestro': {
                    'nodeFileDelay': 0,
                    'excludeFilters': [
                        '**/roku_modules/**/*',
                        '**/*BaseTestSuite*.bs'
                    ]
                },
                'sourceMap': true,
                'extends': 'bsconfig.json',
                'plugins': [
                    '/home/george/hope/open-source/maestro/maestro-roku-bsc-plugin/dist/plugin.js',
                    '/home/george/hope/open-source/rooibos/bsc-plugin/dist/plugin.js'
                ],
                'exclude': {
                    'id': '/home/george/hope/open-source/maestro/roku-log-bsc-plugin/dist/plugin.js'
                },
                'rokuLog': {
                    'strip': false,
                    'insertPkgPath': true
                }
            };

            programBuilder.run(
                // swv
                {
                    project: '/home/george/hope/open-source/rooibos/tests/bsconfig.json'
                    // project: '/home/george/hope/open-source/maestro/swerve-app/bsconfig-test.json'
                }
            ).catch(e => {
                console.error(e, !swv);
            });
        });
    });


    /**
     * Test that the sourcemaps are generated properly and map each token back to their original location.
     *
     * Keep in mind, the expectedText is trimmed, so as you're calculating the dest positions, brighterscript will probably omit the leading newline when transpiled,
     * so your dest lines might need to be 1 line smaller. Also, brighterscript does not honor source indentation, so your column numbers are probably going to be
     * based on the standard brighterscript formatting.
     * @param text the text to parse
     * @param expectedText the expected output text
     * @param expectedLocations an array of zero-based line and column arrays
     */
    async function testSourcemapLocations(text: string, expectedText: string, expectedLocations: Array<{ src: [number, number]; dest: [number, number] }>) {
        program.options.sourceMap = true;
        builder.options.sourceMap = true;
        fsExtra.outputFileSync(`${_rootDir}/source/test.spec.bs`, text);
        //set the file
        program.setFile('source/test.spec.bs', text);

        program.validate();
        //build the project
        await builder.transpile();

        const actualContents = getContents('test.spec.brs');
        expect(actualContents).to.eql(undent`${expectedText}`);

        const map = fsExtra.readFileSync(s`${_stagingFolderPath}/source/test.spec.brs.map`).toString();

        //load the source map
        await SourceMapConsumer.with(map, null, (consumer) => {
            const mappedExpectedPositions = expectedLocations.map((x) => {
                let originalPosition = consumer.originalPositionFor({
                    //convert 0-based line to source-map 1-based line for the lookup
                    line: x.dest[0] + 1,
                    column: x.dest[1],
                    bias: SourceMapConsumer.GREATEST_LOWER_BOUND
                });
                return Position.create(
                    //convert 1-based source-map line to 0-based for the test
                    originalPosition.line - 1,
                    originalPosition.column
                );
            });
            expect(
                mappedExpectedPositions
            ).to.eql(
                expectedLocations.map(
                    x => Position.create(x.src[0], x.src[1])
                )
            );
        });
    }
});


