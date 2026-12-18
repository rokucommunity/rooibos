import { expect } from 'chai';
import { SessionInfo } from './RooibosSessionInfo';
import { cliTestFilters, resolveCliRooibosConfig } from './RooibosConfig';

describe('SessionInfo filters', () => {
    it('splits tags into include and exclude lists', () => {
        const sessionInfo = new SessionInfo({ tags: ['one', '!two', 'three'] });
        expect(sessionInfo.includeTags).to.eql(['one', 'three']);
        expect(sessionInfo.excludeTags).to.eql(['two']);
    });

    it('compiles title patterns as case-insensitive regexes', () => {
        const sessionInfo = new SessionInfo({ onlyTests: ['^suite group', 'Login'], excludeTests: ['Flaky'] });
        expect(sessionInfo.onlyTestPatterns.map((pattern) => pattern.test('SUITE GROUP test'))).to.eql([true, false]);
        expect(sessionInfo.onlyTestPatterns[1].test('the login test')).to.be.true;
        expect(sessionInfo.excludeTestPatterns[0].test('a flaky test')).to.be.true;
    });
});

describe('cliTestFilters', () => {
    it('leaves everything undefined when no flags are passed', () => {
        expect(cliTestFilters({})).to.eql({ onlyTests: undefined, excludeTests: undefined, tags: undefined });
    });

    it('turns tag flags into a tags list with ! for excluded tags', () => {
        expect(cliTestFilters({ onlyTags: ['a', 'b'], excludeTags: ['c'] }).tags).to.eql(['a', 'b', '!c']);
        expect(cliTestFilters({ excludeTags: ['c'] }).tags).to.eql(['!c']);
    });

    it('overrides the bsconfig values only for flags that were passed', () => {
        const config = resolveCliRooibosConfig(
            { tags: ['a'], onlyTests: ['x'], excludeTests: ['z'] },
            cliTestFilters({ excludeTags: ['b'], only: ['y'] })
        );
        expect(config.tags).to.eql(['!b']);
        expect(config.onlyTests).to.eql(['y']);
        expect(config.excludeTests).to.eql(['z']);
    });
});
