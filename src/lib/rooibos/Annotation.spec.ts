import { expect } from 'chai';
import { isTypedFunctionType, Parser, ParseMode, isFunctionStatement } from 'brighterscript';
import { RooibosPlugin } from '../../plugin';
import { AnnotationType } from './Annotation';

describe('annotation declarations', () => {
    /**
     * Get the declarations keyed by lower case annotation name
     */
    function getDeclarations() {
        const result = new Map<string, any>();
        for (const declaration of new RooibosPlugin().annotations) {
            let type: any = declaration.type;
            if (typeof type === 'string') {
                const { ast, diagnostics } = Parser.parse(`${type}\nend sub`, { mode: ParseMode.BrighterScript });
                expect(diagnostics.map(x => x.message), type).to.eql([]);
                type = ast.statements.find(isFunctionStatement).getType({ flags: 2 });
            }
            expect(isTypedFunctionType(type), declaration.description).to.be.true;
            const key = type.name.toLowerCase();
            expect(result.has(key), `${key} is declared twice`).to.be.false;
            result.set(key, { ...declaration, type: type });
        }
        return result;
    }

    it('declares every annotation that rooibos supports', () => {
        const expected = Object.values(AnnotationType).filter(x => x !== AnnotationType.None);
        expect([...getDeclarations().keys()].sort()).to.eql([...expected, 'disablemocking'].sort());
    });

    it('describes every annotation', () => {
        const declarations = [...getDeclarations().values()];
        expect(declarations).not.to.be.empty;
        expect(declarations.filter(x => !x.description)).to.eql([]);
    });

    it('allows any number of args for params and tags', () => {
        const declarations = getDeclarations();
        for (const name of ['params', 'onlyparams', 'ignoreparams', 'tags']) {
            expect(declarations.get(name)?.type.isVariadic, name).to.be.true;
        }
    });

    it('only allows non-literal args for params', () => {
        const names = [...getDeclarations()].filter(([, x]) => x.allowNonLiteralArgs).map(([name]) => name);
        expect(names.sort()).to.eql(['ignoreparams', 'onlyparams', 'params']);
    });
});
