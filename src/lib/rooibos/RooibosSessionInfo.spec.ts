import { expect } from 'chai';
import { SessionInfo } from './RooibosSessionInfo';
import { resolveCliRooibosConfig } from './RooibosConfig';

describe('SessionInfo filters', () => {
    it('splits tags into include and exclude lists', () => {
        const sessionInfo = new SessionInfo({ tags: ['one', '!two', 'three'] });
        expect(sessionInfo.includeTags).to.eql(['one', 'three']);
        expect(sessionInfo.excludeTags).to.eql(['two']);
    });

    it('splits grep into case-insensitive include and exclude patterns', () => {
        const sessionInfo = new SessionInfo({ grep: ['^suite group', 'Login', '!Flaky'] });
        expect(sessionInfo.onlyTestPatterns.map((pattern) => pattern.test('SUITE GROUP test'))).to.eql([true, false]);
        expect(sessionInfo.onlyTestPatterns[1].test('the login test')).to.be.true;
        expect(sessionInfo.excludeTestPatterns).to.have.length(1);
        expect(sessionInfo.excludeTestPatterns[0].test('a flaky test')).to.be.true;
    });

    it('takes CLI tags and grep over the bsconfig values', () => {
        const config = resolveCliRooibosConfig({ tags: ['a'], grep: ['x'] }, { tags: ['!b'], grep: ['y'] });
        expect(config.tags).to.eql(['!b']);
        expect(config.grep).to.eql(['y']);
    });

    it('keeps the bsconfig values when the CLI flags are not passed', () => {
        const config = resolveCliRooibosConfig({ tags: ['a'], grep: ['x'] }, { tags: undefined, grep: undefined });
        expect(config.tags).to.eql(['a']);
        expect(config.grep).to.eql(['x']);
    });
});
