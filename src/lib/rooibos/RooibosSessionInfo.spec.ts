import { expect } from 'chai';
import { SessionInfo } from './RooibosSessionInfo';
import { resolveCliRooibosConfig } from './RooibosConfig';

describe('SessionInfo filters', () => {
    it('splits tags into include and exclude lists', () => {
        const sessionInfo = new SessionInfo({ tags: ['one', '!two', 'three'] });
        expect(sessionInfo.includeTags).to.eql(['one', 'three']);
        expect(sessionInfo.excludeTags).to.eql(['two']);
    });

    it('compiles grep patterns as case-insensitive regexes', () => {
        const sessionInfo = new SessionInfo({ grep: ['^suite group', 'Login'] });
        expect(sessionInfo.grepPatterns.map((pattern) => pattern.test('SUITE GROUP test'))).to.eql([true, false]);
        expect(sessionInfo.grepPatterns[1].test('the login test')).to.be.true;
    });

    it('takes CLI tags and grep over the bsconfig values', () => {
        const config = resolveCliRooibosConfig({ tags: ['a'], grep: ['x'] }, { tags: ['!b'], grep: ['y'] });
        expect(config.tags).to.eql(['!b']);
        expect(config.grep).to.eql(['y']);
    });
});
