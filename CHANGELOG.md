# Changelog
All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).



## [6.0.0-alpha.59](https://github.com/rokucommunity/rooibos/compare/6.0.0-alpha.58...v6.0.0-alpha.59) - 2026-12-09
### Changed
 - Updated to BSc and bslint v1.0.0-alpha.59 ([#488](https://github.com/rokucommunity/rooibos/pull/488))
 - Merge master into v6 ([#487](https://github.com/rokucommunity/rooibos/pull/487))
 - Security enhancements ([#467](https://github.com/rokucommunity/rooibos/pull/467), [#473](https://github.com/rokucommunity/rooibos/pull/473), [#480](https://github.com/rokucommunity/rooibos/pull/480))
 - upgrade to [brighterscript@1.0.0-alpha.59](https://github.com/rokucommunity/brighterscript/blob/v1.0.0-alpha.59/CHANGELOG.md#100-alpha59---2026-12-09). Notable changes since 1.0.0-alpha.58:
     - Update doc examples for v1 ([#2026](https://github.com/rokucommunity/brighterscript/pull/2026))
     - Merge master into v1 ([#2025](https://github.com/rokucommunity/brighterscript/pull/2025))
     - Walk interface method params so their types resolve ([#2024](https://github.com/rokucommunity/brighterscript/pull/2024))
     - Support `typecast m.top as <type>` ([#2008](https://github.com/rokucommunity/brighterscript/pull/2008))
     - Security enhancements ([#2012](https://github.com/rokucommunity/brighterscript/pull/2012))
     - Allow calling locals typed as a resolved dynamic reference ([#2005](https://github.com/rokucommunity/brighterscript/pull/2005))
     - Allow calling methods directly on integer literals (`12.toStr()`) ([#2002](https://github.com/rokucommunity/brighterscript/pull/2002))
     - Keep .d.bs extension on imports in emitted typedefs ([#2004](https://github.com/rokucommunity/brighterscript/pull/2004))
     - Scrape doc tables with bold headers, so AnimatedImage gets its fields ([#2000](https://github.com/rokucommunity/brighterscript/pull/2000))
     - Keep pocket table indexes in step with AST edits made after validation ([#1998](https://github.com/rokucommunity/brighterscript/pull/1998))
     - Merge master into v1: the docs website ([#1996](https://github.com/rokucommunity/brighterscript/pull/1996))
     - Fix cross-scope callfunc args with custom types nested in unions and arrays ([#2023](https://github.com/rokucommunity/brighterscript/pull/2023))
     - Fix v1 bsconfig.md deprecated options and links ([#2013](https://github.com/rokucommunity/brighterscript/pull/2013))
 - upgrade to [@rokucommunity/bslint@1.0.0-alpha.59](https://github.com/rokucommunity/bslint/blob/v1.0.0-alpha.59/CHANGELOG.md#100-alpha59---2026-12-09). Notable changes since 1.0.0-alpha.58:
     - Add prefer-dot-access rule ([#246](https://github.com/rokucommunity/bslint/pull/246))
     - Upgrade to brighterscript@1.0.0-alpha.59 and merge master ([#252](https://github.com/rokucommunity/bslint/pull/252))
     - Don't flag names declared with an alias statement ([#249](https://github.com/rokucommunity/bslint/pull/249))
     - Security enhancements ([#243](https://github.com/rokucommunity/bslint/pull/243), [#248](https://github.com/rokucommunity/bslint/pull/248))
     - fix(unused-variable): don't flag a reset in a loop branch that is read on a later pass ([#244](https://github.com/rokucommunity/bslint/pull/244))
### Fixed
 - Fix @SGNode suite nodes never being freed ([#469](https://github.com/rokucommunity/rooibos/pull/469))



## [6.0.0-alpha.58](https://github.com/rokucommunity/rooibos/compare/6.0.0-alpha.57...v6.0.0-alpha.58) - 2026-11-16
### Changed
 - Use the BrighterScript v1 position api instead of the deprecated location getters ([#464](https://github.com/rokucommunity/rooibos/pull/464))
 - Upgrade to brighterscript@1.0.0-alpha.58 ([#463](https://github.com/rokucommunity/rooibos/pull/463))
 - Security enhancements ([#459](https://github.com/rokucommunity/rooibos/pull/459), [#461](https://github.com/rokucommunity/rooibos/pull/461))
 - upgrade to [roku-deploy@4.0.0-alpha.10](https://github.com/rokucommunity/roku-deploy/blob/v4.0.0-alpha.10/CHANGELOG.md#400-alpha10---2026-10-20). Notable changes since 4.0.0-alpha.9:
     - Add RceManagementApiError with the server's error code and message ([#454](https://github.com/rokucommunity/roku-deploy/pull/454))
 - upgrade to [brighterscript@1.0.0-alpha.58](https://github.com/rokucommunity/brighterscript/blob/v1.0.0-alpha.58/CHANGELOG.md#100-alpha58---2026-11-16). Notable changes since 1.0.0-alpha.57:
     - Support optional chaining on callfunc ([#1920](https://github.com/rokucommunity/brighterscript/pull/1920))
     - Support severity-based diagnostic filtering ([#1930](https://github.com/rokucommunity/brighterscript/pull/1930))
     - Add diagnostic for files over the device literal limit ([#1862](https://github.com/rokucommunity/brighterscript/pull/1862))
     - Add diagnostic for functions over the device goto label limit ([#1861](https://github.com/rokucommunity/brighterscript/pull/1861))
     - Warn when assigning to a member of an AA read from a node field ([#1975](https://github.com/rokucommunity/brighterscript/pull/1975))
     - Flag missing observer callbacks ([#1919](https://github.com/rokucommunity/brighterscript/pull/1919))
     - Flag parameters whose type designator conflicts with their `as` type ([#1921](https://github.com/rokucommunity/brighterscript/pull/1921))
     - Validate regex literals ([#1915](https://github.com/rokucommunity/brighterscript/pull/1915))
     - Refactor Location tracking to be an offset-based Locatable model ([#1845](https://github.com/rokucommunity/brighterscript/pull/1845))
     - Run BscPlugin's work in after* hooks so plugins always run first ([#1946](https://github.com/rokucommunity/brighterscript/pull/1946))
     - Link BrsFile symbols in validateFile, validate in afterValidateFile ([#1947](https://github.com/rokucommunity/brighterscript/pull/1947))
     - Transpile statement-level `??` to if statements ([#1914](https://github.com/rokucommunity/brighterscript/pull/1914))
     - Let type designators win over conflicting parameter `as` types ([#1965](https://github.com/rokucommunity/brighterscript/pull/1965))
     - Short-circuit indexed and xml attribute gets in `??` and ternary ([#1984](https://github.com/rokucommunity/brighterscript/pull/1984))
     - Allow same-line annotations inside function bodies ([#1916](https://github.com/rokucommunity/brighterscript/pull/1916))
     - Allow a colon before a single-line `if` ([#1925](https://github.com/rokucommunity/brighterscript/pull/1925))
     - Allow regex literals in return statements ([#1922](https://github.com/rokucommunity/brighterscript/pull/1922))
     - Don't capture namespace names in ternary and `??` inline functions ([#1917](https://github.com/rokucommunity/brighterscript/pull/1917))
     - Keep trailing comments on their line when lowering statement-level `??` ([#1987](https://github.com/rokucommunity/brighterscript/pull/1987))
     - Keep comments above a statement-level `??` ahead of its temp statements ([#1989](https://github.com/rokucommunity/brighterscript/pull/1989))
     - Fix false "cannot find name" caused by a field's type chain ([#1971](https://github.com/rokucommunity/brighterscript/pull/1971))
     - Fix lost cross-scope diagnostics after editing a file shared by multiple scopes ([#1932](https://github.com/rokucommunity/brighterscript/pull/1932))
     - Remove lint-style redundant-import, missing-extends, and unnecessary-codebehind diagnostics ([#1964](https://github.com/rokucommunity/brighterscript/pull/1964))



## [6.0.0-alpha.57](https://github.com/rokucommunity/rooibos/compare/6.0.0-alpha.56...v6.0.0-alpha.57) - 2026-10-14
### Changed
 - Updated to BSc and bslint v1.alpha-57 ([#454](https://github.com/rokucommunity/rooibos/pull/454))
 - Merge master (5.17.0) into v6, porting coverage to bsc v1 ([#449](https://github.com/rokucommunity/rooibos/pull/449))
 - Security enhancements ([#440](https://github.com/rokucommunity/rooibos/pull/440), [#445](https://github.com/rokucommunity/rooibos/pull/445), [#452](https://github.com/rokucommunity/rooibos/pull/452))



## [6.0.0-alpha.56](https://github.com/rokucommunity/rooibos/compare/6.0.0-alpha.55...v6.0.0-alpha.56) - 2026-09-27
### Changed
 - Upgrade brighterscript and bslint to alpha.56 ([#436](https://github.com/rokucommunity/rooibos/pull/436))



## [6.0.0-alpha.55](https://github.com/rokucommunity/rooibos/compare/6.0.0-alpha.54...v6.0.0-alpha.55) - 2026-09-18
### Changed
 - Upgrade brighterscript and bslint to alpha.55 ([#433](https://github.com/rokucommunity/rooibos/pull/433))
 - Use brighterscript lifecycle hooks for generated files ([#425](https://github.com/rokucommunity/rooibos/pull/425))
 - upgrade to [roku-debug@0.24.4](https://github.com/rokucommunity/roku-debug/blob/master/CHANGELOG.md#0244---2026-09-18). Notable changes since 0.24.3:
     - Route perfetto tracing through roku-deploy's ECP websocket ([#423](https://github.com/rokucommunity/roku-debug/pull/423))
     - chore: Fix mocha ts-node shim on Node 22+ ([#420](https://github.com/rokucommunity/roku-debug/pull/420))
     - chore: Replace three single-use deps with internal helpers ([#422](https://github.com/rokucommunity/roku-debug/pull/422))
     - chore: Remove unused eol dependency ([#421](https://github.com/rokucommunity/roku-debug/pull/421))
     - Security enhancements ([#419](https://github.com/rokucommunity/roku-debug/pull/419))
 - upgrade to [roku-deploy@4.0.0-alpha.8](https://github.com/rokucommunity/roku-deploy/blob/master/CHANGELOG.md#400-alpha8---2026-09-18). Notable changes since 4.0.0-alpha.6:
     - Restore public API exports needed by downstream consumers ([#424](https://github.com/rokucommunity/roku-deploy/pull/424))
     - Security enhancements ([#422](https://github.com/rokucommunity/roku-deploy/pull/422))
     - Add ECP websocket support and perfetto tracing wrappers ([#419](https://github.com/rokucommunity/roku-deploy/pull/419))
     - Add sectioned rokudeploy.json config support ([#392](https://github.com/rokucommunity/roku-deploy/pull/392))
     - Reduce Public Api Surface ([#360](https://github.com/rokucommunity/roku-deploy/pull/360))
     - Remove dead RokuDeployOptions fields stagingDir and autoLaunch ([#412](https://github.com/rokucommunity/roku-deploy/pull/412))
     - sendEcpRequest: take a single options object ([#413](https://github.com/rokucommunity/roku-deploy/pull/413))
     - Delete dead v3 type GetInstalledPackagesOptions ([#411](https://github.com/rokucommunity/roku-deploy/pull/411))
     - chore: Fix device tests by increasing timeouts and detecting device reboots ([#400](https://github.com/rokucommunity/roku-deploy/pull/400))



## [6.0.0-alpha.54](https://github.com/rokucommunity/rooibos/compare/6.0.0-alpha.53...v6.0.0-alpha.54) - 2026-09-11
### Changed
 - Merge master into v6, upgrade brighterscript to alpha.54 ([#431](https://github.com/rokucommunity/rooibos/pull/431))



## [6.0.0-alpha.53](https://github.com/rokucommunity/rooibos/compare/6.0.0-alpha.52...v6.0.0-alpha.53) - 2026-09-10
### Changed
 - Upgrade/brighterscriptv1.0.0 alpha.53 ([#427](https://github.com/rokucommunity/rooibos/pull/427))
 - Merge master into v6 ([#424](https://github.com/rokucommunity/rooibos/pull/424))
 - Security enhancements ([#413](https://github.com/rokucommunity/rooibos/pull/413))
 - upgrade to [roku-deploy@4.0.0-alpha.6](https://github.com/rokucommunity/roku-deploy/blob/master/CHANGELOG.md#400-alpha6---2026-09-08). Notable changes since 4.0.0-alpha.2:
     - Migrate RCE routes to /api/v0/input and the 8060 port proxy ([#396](https://github.com/rokucommunity/roku-deploy/pull/396))
     - Support top-level patterns to external dirs using globstar ([#394](https://github.com/rokucommunity/roku-deploy/pull/394))
     - Rename getFilePaths to resolveFilesArray ([#393](https://github.com/rokucommunity/roku-deploy/pull/393))
     - Add rce startDevice/stopDevice CLI commands ([#372](https://github.com/rokucommunity/roku-deploy/pull/372))
     - Replace postman-request shims and fetch ([#390](https://github.com/rokucommunity/roku-deploy/pull/390))
     - Align on camelCase convention ([#369](https://github.com/rokucommunity/roku-deploy/pull/369))
     - Validate device configs specify exactly one targeting identifier ([#388](https://github.com/rokucommunity/roku-deploy/pull/388))
     - Remove all @deprecated items ([#389](https://github.com/rokucommunity/roku-deploy/pull/389))
     - Refine comments ([#371](https://github.com/rokucommunity/roku-deploy/pull/371))
     - Rename query* ECP methods to get* ([#385](https://github.com/rokucommunity/roku-deploy/pull/385))
     - Add format property to CaptureScreenshotResult ([#386](https://github.com/rokucommunity/roku-deploy/pull/386))
     - Fix pkg download corruption on RCE devices ([#382](https://github.com/rokucommunity/roku-deploy/pull/382))
     - Tag RCE 502 upgrade rejections as ECONNREFUSED ([#376](https://github.com/rokucommunity/roku-deploy/pull/376))
     - Encode remote keys when building ECP URLs ([#375](https://github.com/rokucommunity/roku-deploy/pull/375))
     - Include response headers in EcpResult ([#373](https://github.com/rokucommunity/roku-deploy/pull/373))
     - Support a raw POST body on sendEcpRequest ([#368](https://github.com/rokucommunity/roku-deploy/pull/368))
     - Stop returning json from sendEcpRequest ([#367](https://github.com/rokucommunity/roku-deploy/pull/367))
     - RokuDeploy method ordering ([#358](https://github.com/rokucommunity/roku-deploy/pull/358))
     - Move constructor to the top of all classes ([83fc8f3](https://github.com/rokucommunity/roku-deploy/commit/83fc8f3))
     - Merge master into v4 ([#283](https://github.com/rokucommunity/roku-deploy/pull/283), [#317](https://github.com/rokucommunity/roku-deploy/pull/317), [#355](https://github.com/rokucommunity/roku-deploy/pull/355))
     - Roku Cloud Emulator support ([#331](https://github.com/rokucommunity/roku-deploy/pull/331))
     - Fix getDestPath dropping absolute src entries ([#347](https://github.com/rokucommunity/roku-deploy/pull/347))
     - Add 1s breathing room between device tests ([#348](https://github.com/rokucommunity/roku-deploy/pull/348))
     - Close code coverage gaps to hit 100% ([#343](https://github.com/rokucommunity/roku-deploy/pull/343))
     - chore: Fix brace-expansion high-severity DoS advisory ([#344](https://github.com/rokucommunity/roku-deploy/pull/344))
     - Fix mocha/ts-node breaking on Node 22+ ([#341](https://github.com/rokucommunity/roku-deploy/pull/341))
     - Full test coverage ([#325](https://github.com/rokucommunity/roku-deploy/pull/325))
     - Add cause to all thrown errors ([#329](https://github.com/rokucommunity/roku-deploy/pull/329))
     - Unified device option ([#323](https://github.com/rokucommunity/roku-deploy/pull/323))
     - Security enhancements ([#322](https://github.com/rokucommunity/roku-deploy/pull/322))
     - Merge master into v4 (2026-07-16) ([#321](https://github.com/rokucommunity/roku-deploy/pull/321))
     - Error handling rewrite ([#302](https://github.com/rokucommunity/roku-deploy/pull/302))
     - Add named options for all functions ([#314](https://github.com/rokucommunity/roku-deploy/pull/314))
     - Add validation helper functions and validate all parameters for commands ([#320](https://github.com/rokucommunity/roku-deploy/pull/320))
     - Ensure all functions return objects ([#316](https://github.com/rokucommunity/roku-deploy/pull/316))
     - Allow setting options when creating the Roku-Deploy object ([#291](https://github.com/rokucommunity/roku-deploy/pull/291))
     - Add option to get screenshot as a buffer ([#304](https://github.com/rokucommunity/roku-deploy/pull/304))
     - Return the out path when zipping ([#296](https://github.com/rokucommunity/roku-deploy/pull/296))
     - Add a files option to the zip command ([#290](https://github.com/rokucommunity/roku-deploy/pull/290))
     - Fix sercurity audit issues ([#289](https://github.com/rokucommunity/roku-deploy/pull/289))
     - Remove getOptions ([#284](https://github.com/rokucommunity/roku-deploy/pull/284))
     - Standardize Parameter Names Between Node API and CLI ([#233](https://github.com/rokucommunity/roku-deploy/pull/233))
     - Download actual signed package from device on newer firmware ([#244](https://github.com/rokucommunity/roku-deploy/pull/244))
     - Merge master 2 ([#231](https://github.com/rokucommunity/roku-deploy/pull/231))
     - V4 merge master ([#228](https://github.com/rokucommunity/roku-deploy/pull/228))
     - New args for commands ([#202](https://github.com/rokucommunity/roku-deploy/pull/202))
     - master into v4 - merge 3 ([#199](https://github.com/rokucommunity/roku-deploy/pull/199))
 - upgrade to [@rokucommunity/bslint@1.0.0-alpha.53](https://github.com/rokucommunity/bslint/blob/master/CHANGELOG.md#100-alpha53---2026-09-09). Notable changes since 1.0.0-alpha.52:
     - Upgraded to Brighterscript v1.0.0-alpha.53 ([#207](https://github.com/rokucommunity/bslint/pull/207))
     - Merge/master to v1 sep 2026 ([#205](https://github.com/rokucommunity/bslint/pull/205))
     - Security enhancements ([#200](https://github.com/rokucommunity/bslint/pull/200))
     - Changes Diagnostics to use human-readable codes ([#194](https://github.com/rokucommunity/bslint/pull/194))
### Fixed
 - Fix duplicate node-test file instances corrupting build output ([#408](https://github.com/rokucommunity/rooibos/pull/408))



## [6.0.0-alpha.52](https://github.com/rokucommunity/rooibos/compare/6.0.0-alpha.51...v6.0.0-alpha.52) - 2026-06-02
### Changed
 - Updated to Brighterscript-v1.0.0a-alpha.52 ([#401](https://github.com/rokucommunity/rooibos/pull/401))
 - upgrade to [brighterscript@1.0.0-alpha.52](https://github.com/rokucommunity/brighterscript/blob/master/CHANGELOG.md#100-alpha52---2026-06-01). Notable changes since 1.0.0-alpha.51:
     - Guard transpileComments against undefined trivia tokens ([#1725](https://github.com/rokucommunity/brighterscript/pull/1725))
     - Merge master into v1 ([#1726](https://github.com/rokucommunity/brighterscript/pull/1726))
 - upgrade to [@rokucommunity/bslint@1.0.0-alpha.52](https://github.com/rokucommunity/bslint/blob/master/CHANGELOG.md#100-alpha52---2026-06-01). Notable changes since 1.0.0-alpha.51:
     - Updated to Brighterscript-v1.0.0.alpha-52 ([#192](https://github.com/rokucommunity/bslint/pull/192))
 - upgrade to [ropm@0.11.8](https://github.com/rokucommunity/ropm/blob/master/CHANGELOG.md#0118---2026-05-30). Notable changes since 0.11.7:
     - Add --rootDir flag support to copy/install/clean commands ([#143](https://github.com/rokucommunity/ropm/pull/143))
     - Update minimum audit threshold ([#142](https://github.com/rokucommunity/ropm/pull/142))
     - Accept GHSA-w5hq-g745-h8pq (uuid <11.1.1) advisory ([#141](https://github.com/rokucommunity/ropm/pull/141))
     - Add security-audit-required job to security-audit workflow ([#140](https://github.com/rokucommunity/ropm/pull/140))



## [6.0.0-alpha.51](https://github.com/rokucommunity/rooibos/compare/6.0.0-alpha.50...v6.0.0-alpha.51) - 2026-05-29
### Changed
 - Merge master v6 again ([#398](https://github.com/rokucommunity/rooibos/pull/398))
 - Merge Latest from Master into v6 Branch ([#394](https://github.com/rokucommunity/rooibos/pull/394))
 - upgrade to [brighterscript@1.0.0-alpha.51](https://github.com/rokucommunity/brighterscript/blob/master/CHANGELOG.md#100-alpha51---2026-05-20). Notable changes since 1.0.0-alpha.50:
     - Merges latest v0.72.2 into v1 ([#1717](https://github.com/rokucommunity/brighterscript/pull/1717))
     - Token leadingTrivia handling and reduce memory retention in long-lived compiler/LSP caches ([#1705](https://github.com/rokucommunity/brighterscript/pull/1705))
     - Merge/master 0.72.0 ([#1702](https://github.com/rokucommunity/brighterscript/pull/1702))
     - Fix for each validation error ([#1646](https://github.com/rokucommunity/brighterscript/pull/1646))
     - Allow typed functions in type expressions ([#1620](https://github.com/rokucommunity/brighterscript/pull/1620))
     - Fixes issue with forEach iterating over a union of iterables ([#1629](https://github.com/rokucommunity/brighterscript/pull/1629))
     - Allow typecast statement on all variables ([#1622](https://github.com/rokucommunity/brighterscript/pull/1622))
     - Documentation updates ([#1616](https://github.com/rokucommunity/brighterscript/pull/1616))
 - upgrade to [roku-debug@0.23.10](https://github.com/rokucommunity/roku-debug/blob/master/CHANGELOG.md#02310---2026-05-28).
 - upgrade to [@rokucommunity/bslint@1.0.0-alpha.51](https://github.com/rokucommunity/bslint/blob/master/CHANGELOG.md#100-alpha51---2026-05-20). Notable changes since 1.0.0-alpha.50:
     - Make sure scope-based diagnostics are cleared when needed ([#183](https://github.com/rokucommunity/bslint/pull/183))
 - upgrade to [ropm@0.11.7](https://github.com/rokucommunity/ropm/blob/master/CHANGELOG.md#0117---2026-05-20). 



## [6.0.0-alpha.50](https://github.com/rokucommunity/rooibos/compare/6.0.0-alpha.49...v6.0.0-alpha.50) - 2026-01-29
### Changed
 - upgrade to brighterscript v1.0.0-alpha.50 ([#365](https://github.com/rokucommunity/rooibos/pull/365))
 - upgrade to [brighterscript@1.0.0-alpha.50](https://github.com/rokucommunity/brighterscript/blob/master/CHANGELOG.md#100-alpha50---2026-01-28). Notable changes since 1.0.0-alpha.49:
     - Adds ability to declare type on "For Each" loop item ([#1614](https://github.com/rokucommunity/brighterscript/pull/1614))
     - Intersection Type ([#1603](https://github.com/rokucommunity/brighterscript/pull/1603))
     - Align event names ([#1557](https://github.com/rokucommunity/brighterscript/pull/1557))
     - Fix bug with `stagingDir` fallback not working ([#1606](https://github.com/rokucommunity/brighterscript/pull/1606))
     - Fix bug with normalizing `virtual:/` path scheme ([#1607](https://github.com/rokucommunity/brighterscript/pull/1607))
     - Fixes getting types from pocket tables in Try/Catch ([#1602](https://github.com/rokucommunity/brighterscript/pull/1602))
 - upgrade to [@rokucommunity/bslint@1.0.0-alpha.50](https://github.com/rokucommunity/bslint/blob/master/CHANGELOG.md#100-alpha50---2026-01-28). Notable changes since 1.0.0-alpha.49:
 - upgrade to [ropm@0.11.4](https://github.com/rokucommunity/ropm/blob/master/CHANGELOG.md#0114---2026-01-26). Notable changes since 0.11.2:



## [6.0.0-alpha.49](https://github.com/rokucommunity/rooibos/compare/6.0.0-alpha.48...v6.0.0-alpha.49) - 2025-12-11
### Changed
 - upgrade to [brighterscript@1.0.0-alpha.49](https://github.com/rokucommunity/brighterscript/blob/master/CHANGELOG.md#100-alpha49---2025-12-10). Notable changes since 1.0.0-alpha.48:
     - Adds TypeStatement for declaring new types ([#1597](https://github.com/rokucommunity/brighterscript/pull/1597))
     - Adds Inline interfaces ([#1591](https://github.com/rokucommunity/brighterscript/pull/1591))
     - Make Invalid compatible with typed arrays ([#1596](https://github.com/rokucommunity/brighterscript/pull/1596))
     - Merge branch 'master' into 'v1' ([#1590](https://github.com/rokucommunity/brighterscript/pull/1590))
     - Limit scope Validation ([#1586](https://github.com/rokucommunity/brighterscript/pull/1586))
     - Interface extending node includes callfuncs ([#1585](https://github.com/rokucommunity/brighterscript/pull/1585))
     - Fix validation exception when calling roFunction ([#1588](https://github.com/rokucommunity/brighterscript/pull/1588))
     - Remove unused util functions ([#1565](https://github.com/rokucommunity/brighterscript/pull/1565))
     - #1555 Remove zip and sideload ([#1562](https://github.com/rokucommunity/brighterscript/pull/1562))
     - Fix `MaskGroup.maskUri` type ([#1559](https://github.com/rokucommunity/brighterscript/pull/1559))
 - upgrade to [roku-debug@0.22.5](https://github.com/rokucommunity/roku-debug/blob/master/CHANGELOG.md#0225---2025-12-01). Notable changes since 0.21.37:
     - Support packageTask, packagePath, packageUploadOverrides for complibs ([#282](https://github.com/rokucommunity/roku-debug/pull/282))
     - Add ability to install component libraries on device ([#279](https://github.com/rokucommunity/roku-debug/pull/279))
     - chore: suppport OIDC for publishing ([#277](https://github.com/rokucommunity/roku-debug/pull/277))
     - Change ecp logging to `trace` to make lower level logs more useful ([#276](https://github.com/rokucommunity/roku-debug/pull/276))
     - Bump brace-expansion from 1.1.11 to 1.1.12 ([#272](https://github.com/rokucommunity/roku-debug/pull/272))
     - Better handling when the telnet debugger freezes ([#268](https://github.com/rokucommunity/roku-debug/pull/268))
     - Add more logs to track how long each step takes while sideloading ([#270](https://github.com/rokucommunity/roku-debug/pull/270))
     - chore: Support dispatch workflows ([#266](https://github.com/rokucommunity/roku-debug/pull/266))
 - upgrade to [@rokucommunity/bslint@1.0.0-alpha.49](https://github.com/rokucommunity/bslint/blob/master/CHANGELOG.md#100-alpha49---2025-12-11). Notable changes since 1.0.0-alpha.48:
     - Update for v49 ([#169](https://github.com/rokucommunity/bslint/pull/169))
 - upgrade to [ropm@0.11.2](https://github.com/rokucommunity/ropm/blob/master/CHANGELOG.md#0112---2025-10-31). Notable changes since 0.10.35:
     - chore: use OIDC for publishing ([#123](https://github.com/rokucommunity/ropm/pull/123))
     - Bump brace-expansion from 1.1.11 to 1.1.12 ([#120](https://github.com/rokucommunity/ropm/pull/120))
     - Fix Issues with npm-ls ([#118](https://github.com/rokucommunity/ropm/pull/118))
     - Fix packageRootDir crash when directory doesn't exist ([#110](https://github.com/rokucommunity/ropm/pull/110))
     - Add support for the `create-package` label ([#111](https://github.com/rokucommunity/ropm/pull/111))
     - chore: Support dispatch workflows ([#107](https://github.com/rokucommunity/ropm/pull/107))



## [6.0.0-alpha.48](https://github.com/rokucommunity/rooibos/compare/6.0.0-alpha.47...v6.0.0-alpha.48) - 2025-07-17
### Changed
 - upgrade to [brighterscript@1.0.0-alpha.48](https://github.com/rokucommunity/brighterscript/blob/master/CHANGELOG.md#100-alpha48---2025-07-16). Notable changes since 1.0.0-alpha.47:
     - Union Return type consistency ([#1508](https://github.com/rokucommunity/rooibos/pull/1508))
     - Fix issues with undefined/null trivia items ([#1531](https://github.com/rokucommunity/rooibos/pull/1531))
     - Fix ForEach variable typing issues ([#1498](https://github.com/rokucommunity/rooibos/pull/1498))
     - `Dynamic` and `Function` do not need semantic tokens in Type expressions ([#1500](https://github.com/rokucommunity/rooibos/pull/1500))
 - upgrade to [roku-debug@0.21.37](https://github.com/rokucommunity/roku-debug/blob/master/CHANGELOG.md#02137---2025-07-03). Notable changes since 0.21.36:
 - upgrade to [@rokucommunity/bslint@1.0.0-alpha.48](https://github.com/rokucommunity/bslint/blob/master/CHANGELOG.md#100-alpha48---2025-07-16). Notable changes since 1.0.0-alpha.47:
 - upgrade to [ropm@0.10.35](https://github.com/rokucommunity/ropm/blob/master/CHANGELOG.md#01035---2025-07-03). Notable changes since 0.10.34:



## [6.0.0-alpha.47](https://github.com/rokucommunity/rooibos/compare/6.0.0-alpha.46...v6.0.0-alpha.47) - 2025-06-04
### Added
 - added [@rokucommunity/bslint@1.0.0-alpha.46](https://github.com/rokucommunity/bslint)
 - added [ropm@0.10.30](https://github.com/rokucommunity/ropm)
### Changed
 - Task/update with master ([#346](https://github.com/rokucommunity/rooibos/pull/346))
 - Update v6 with master ([#344](https://github.com/rokucommunity/rooibos/pull/344))



## [6.0.0-alpha.46](https://github.com/rokucommunity/rooibos/compare/6.0.0-alpha.45...v6.0.0-alpha.46) - 2025-04-24
### Changed
 - Upgrade to brighterscript and bslint v1.0.0-alpha.46 ([3b75efa](https://github.com/rokucommunity/rooibos/commit/3b75efa))
 - Merge branch 'master' of https://github.com/rokucommunity/rooibos into release-6.0.0 ([7177ebb](https://github.com/rokucommunity/rooibos/commit/7177ebb))
 - Fix package-lock for #330 ([10d445d](https://github.com/rokucommunity/rooibos/commit/10d445d))
 - Make sure the correct version of roku-debug is included for the CLI ([#330](https://github.com/rokucommunity/rooibos/pull/330))



## [5.17.0](https://github.com/rokucommunity/rooibos/compare/5.16.6...v5.17.0) - 2026-10-06
### Added
 - Add Roku Cloud Emulator (RCE) support via CLI ([#447](https://github.com/rokucommunity/rooibos/pull/447))
### Changed
 - Istanbul HTML code coverage reports and improved coverage accuracy ([#275](https://github.com/rokucommunity/rooibos/pull/275))
 - Security enhancements ([#444](https://github.com/rokucommunity/rooibos/pull/444), [#446](https://github.com/rokucommunity/rooibos/pull/446))



## [5.16.6](https://github.com/rokucommunity/rooibos/compare/5.16.5...v5.16.6) - 2026-10-01
### Changed
 - Process every test suite in a file, not just the first ([#441](https://github.com/rokucommunity/rooibos/pull/441))
 - Support enums and constants in @params annotations ([#438](https://github.com/rokucommunity/rooibos/pull/438))
 - Security enhancements ([#426](https://github.com/rokucommunity/rooibos/pull/426), [#429](https://github.com/rokucommunity/rooibos/pull/429), [#439](https://github.com/rokucommunity/rooibos/pull/439))
 - upgrade to [brighterscript@0.73.5](https://github.com/rokucommunity/brighterscript/blob/v0.73.5/CHANGELOG.md#0735---2026-09-15). Notable changes since 0.73.3:
     - Fix crash stripping sourceMappingURL comment from non-transpiled files ([#1821](https://github.com/rokucommunity/brighterscript/pull/1821))
     - Tolerate older BrsTranspileState in continue back-transpile ([#1812](https://github.com/rokucommunity/brighterscript/pull/1812))
     - Security enhancements ([#1804](https://github.com/rokucommunity/brighterscript/pull/1804), [#1805](https://github.com/rokucommunity/brighterscript/pull/1805))
     - Locate the super() call when injecting field initializers ([#1803](https://github.com/rokucommunity/brighterscript/pull/1803))
 - upgrade to [roku-debug@0.24.6](https://github.com/rokucommunity/roku-debug/blob/v0.24.6/CHANGELOG.md#0246---2026-10-01). Notable changes since 0.24.3:
     - Security enhancements ([#419](https://github.com/rokucommunity/roku-debug/pull/419), [#427](https://github.com/rokucommunity/roku-debug/pull/427))
 - upgrade to [roku-deploy@4.0.0-alpha.9](https://github.com/rokucommunity/roku-deploy/blob/v4.0.0-alpha.9/CHANGELOG.md#400-alpha9---2026-09-28). Notable changes since 4.0.0-alpha.5:
     - Security enhancements ([#422](https://github.com/rokucommunity/roku-deploy/pull/422))
     - upgrade to [@rokucommunity/logger@0.4.2](https://github.com/rokucommunity/logger/blob/master/CHANGELOG.md#042---2026-09-02). Notable changes since 0.4.1:
         - Security enhancements ([#38](https://github.com/rokucommunity/logger/pull/38), [#39](https://github.com/rokucommunity/logger/pull/39))
### Fixed
 - Fixed ignored tests count reporting in the summary output ([#435](https://github.com/rokucommunity/rooibos/pull/435))



## [5.16.5](https://github.com/rokucommunity/rooibos/compare/5.16.4...v5.16.5) - 2026-09-09
### Changed
 - Security enhancements ([#405](https://github.com/rokucommunity/rooibos/pull/405), [#406](https://github.com/rokucommunity/rooibos/pull/406), [#407](https://github.com/rokucommunity/rooibos/pull/407), [#409](https://github.com/rokucommunity/rooibos/pull/409), [#410](https://github.com/rokucommunity/rooibos/pull/410), [#411](https://github.com/rokucommunity/rooibos/pull/411), [#412](https://github.com/rokucommunity/rooibos/pull/412), [#414](https://github.com/rokucommunity/rooibos/pull/414), [#421](https://github.com/rokucommunity/rooibos/pull/421))
 - Make before-exit sleep duration configurable ([#418](https://github.com/rokucommunity/rooibos/pull/418))
 - Run stubCall/expectCalled/expectNotCalled rewrites in setUp/tearDown/beforeEach/afterEach hooks ([#403](https://github.com/rokucommunity/rooibos/pull/403))
 - upgrade to [brighterscript@0.73.3](https://github.com/rokucommunity/brighterscript/blob/master/CHANGELOG.md#0733---2026-09-09). Notable changes since 0.72.5:
     - Security enhancements ([#1733](https://github.com/rokucommunity/brighterscript/pull/1733), [#1763](https://github.com/rokucommunity/brighterscript/pull/1763), [#1764](https://github.com/rokucommunity/brighterscript/pull/1764), [#1766](https://github.com/rokucommunity/brighterscript/pull/1766), [#1773](https://github.com/rokucommunity/brighterscript/pull/1773), [#1774](https://github.com/rokucommunity/brighterscript/pull/1774), [#1775](https://github.com/rokucommunity/brighterscript/pull/1775), [#1782](https://github.com/rokucommunity/brighterscript/pull/1782), [#1796](https://github.com/rokucommunity/brighterscript/pull/1796))
 - upgrade to [roku-debug@0.24.3](https://github.com/rokucommunity/roku-debug/blob/master/CHANGELOG.md#0243---2026-09-09). Notable changes since 0.23.11:
     - Security enhancements ([#369](https://github.com/rokucommunity/roku-debug/pull/369), [#372](https://github.com/rokucommunity/roku-debug/pull/372), [#387](https://github.com/rokucommunity/roku-debug/pull/387), [#402](https://github.com/rokucommunity/roku-debug/pull/402), [#403](https://github.com/rokucommunity/roku-debug/pull/403), [#407](https://github.com/rokucommunity/roku-debug/pull/407), [#412](https://github.com/rokucommunity/roku-debug/pull/412), [#414](https://github.com/rokucommunity/roku-debug/pull/414), [#417](https://github.com/rokucommunity/roku-debug/pull/417))
 - upgrade to [roku-deploy@3.18.4](https://github.com/rokucommunity/roku-deploy/blob/master/CHANGELOG.md#3184---2026-09-02). Notable changes since 3.17.6:
     - Security enhancements ([#293](https://github.com/rokucommunity/roku-deploy/pull/293), [#345](https://github.com/rokucommunity/roku-deploy/pull/345))
 - upgrade to [@rokucommunity/bslint@0.8.46](https://github.com/rokucommunity/bslint/blob/master/CHANGELOG.md#0846---2026-09-09). Notable changes since 0.8.43:
     - Security enhancements ([#186](https://github.com/rokucommunity/bslint/pull/186), [#196](https://github.com/rokucommunity/bslint/pull/196), [#198](https://github.com/rokucommunity/bslint/pull/198), [#203](https://github.com/rokucommunity/bslint/pull/203))
 - upgrade to [ropm@0.11.11](https://github.com/rokucommunity/ropm/blob/master/CHANGELOG.md#01111---2026-09-09). Notable changes since 0.11.8:
     - Security enhancements ([#147](https://github.com/rokucommunity/ropm/pull/147), [#152](https://github.com/rokucommunity/ropm/pull/152), [#154](https://github.com/rokucommunity/ropm/pull/154), [#156](https://github.com/rokucommunity/ropm/pull/156), [#159](https://github.com/rokucommunity/ropm/pull/159))
### Fixed
 - Fix coverage instrumentation changing constructor execution order ([#355](https://github.com/rokucommunity/rooibos/pull/355))
 - fix: skip assertion tracking injection for namespace function calls ([#385](https://github.com/rokucommunity/rooibos/pull/385))



## [5.16.4](https://github.com/rokucommunity/rooibos/compare/5.16.3...v5.16.4) - 2026-06-10
### Changed
 - Make tests less brittle - removes full transpile string checks ([#396](https://github.com/rokucommunity/rooibos/pull/396))
 - Security enhancements
 - upgrade to [brighterscript@0.72.5](https://github.com/rokucommunity/brighterscript/blob/master/CHANGELOG.md#0725---2026-06-10). Notable changes since 0.72.2:
   - Security enhancements
 - upgrade to [roku-debug@0.23.11](https://github.com/rokucommunity/roku-debug/blob/master/CHANGELOG.md#02311---2026-06-04). Notable changes since 0.23.8:
     - Fix pressHomeButton crash in disconnectRequest ([#358](https://github.com/rokucommunity/roku-debug/pull/358))
     - Security enhancements
 - upgrade to [roku-deploy@3.17.6](https://github.com/rokucommunity/roku-deploy/blob/master/CHANGELOG.md#3176---2026-06-04). Notable changes since 3.17.4:
     - Fix case-insensitive matching for absolute `files.src` glob patterns on case-insensitive file systems ([#279](https://github.com/rokucommunity/roku-deploy/pull/279))
     - Preserve `!` glob-negation prefix in standardizePath ([#277](https://github.com/rokucommunity/roku-deploy/pull/277))
     - Security enhancements
 - upgrade to [ropm@0.11.8](https://github.com/rokucommunity/ropm/blob/master/CHANGELOG.md#0118---2026-05-30). Notable changes since 0.11.7:
     - Security enhancements



## [5.16.3](https://github.com/rokucommunity/rooibos/compare/5.16.2...v5.16.3) - 2026-05-20
### Changed
 - Update ropm to 0.11.7 and remove lodash override ([#391](https://github.com/rokucommunity/rooibos/pull/391))
 - Security enhancements ([#390](https://github.com/rokucommunity/rooibos/pull/390))
 - upgrade to [brighterscript@0.72.2](https://github.com/rokucommunity/brighterscript/blob/master/CHANGELOG.md#0722---2026-05-19). Notable changes since 0.72.1:
     - Security enhancements ([#1714](https://github.com/rokucommunity/brighterscript/pull/1714))
 - upgrade to [roku-debug@0.23.8](https://github.com/rokucommunity/roku-debug/blob/master/CHANGELOG.md#0238---2026-05-19). Notable changes since 0.23.6:
     - Security enhancements ([#350](https://github.com/rokucommunity/roku-debug/pull/350))
     - Fix deferred capability handling for exception breakpoints ([#342](https://github.com/rokucommunity/roku-debug/pull/342))
     - Fix sourcemap race in preprocessStagingFiles ([#339](https://github.com/rokucommunity/roku-debug/pull/339))
 - upgrade to [roku-deploy@3.17.4](https://github.com/rokucommunity/roku-deploy/blob/master/CHANGELOG.md#3174---2026-05-19). Notable changes since 3.17.2:
     - Security enhancements ([#263](https://github.com/rokucommunity/roku-deploy/pull/263))
 - upgrade to [@rokucommunity/bslint@0.8.43](https://github.com/rokucommunity/bslint/blob/master/CHANGELOG.md#0843---2026-05-12).
 - upgrade to [ropm@0.11.7](https://github.com/rokucommunity/ropm/blob/master/CHANGELOG.md#0117---2026-05-20). Notable changes since 0.11.5:
     - Replace @xml-tools/ast with in-repo shim ([#138](https://github.com/rokucommunity/ropm/pull/138))
     - Security enhancements ([#137](https://github.com/rokucommunity/ropm/pull/137))



## [5.16.2](https://github.com/rokucommunity/rooibos/compare/5.16.1...v5.16.2) - 2026-05-11
### Changed
 - upgrade to [brighterscript@0.72.1](https://github.com/rokucommunity/brighterscript/blob/master/CHANGELOG.md#0721---2026-05-11). Notable changes since 0.72.0:
     - Diagnose reserved BrightScript builtins used as values ([#1697](https://github.com/rokucommunity/brighterscript/pull/1697))
     - Add bs:disable / bs:enable block directives and diagnostic suppression quick fixes ([#1699](https://github.com/rokucommunity/brighterscript/pull/1699))
     - feat: allow line continuation in .brs files when minFirmwareVersion >= 15.3 ([#1693](https://github.com/rokucommunity/brighterscript/pull/1693))



## [5.16.1](https://github.com/rokucommunity/rooibos/compare/5.16.0...v5.16.1) - 2026-05-06
### Changed
 - upgrade to [roku-deploy@3.17.2](https://github.com/rokucommunity/roku-deploy/blob/master/CHANGELOG.md#3172---2026-05-05). Notable changes since 3.17.1:
     - Expanded the default files array to include the locale folder ([#237](https://github.com/rokucommunity/roku-deploy/pull/237))
 - upgrade to [@rokucommunity/bslint@0.8.42](https://github.com/rokucommunity/bslint/blob/master/CHANGELOG.md#0842---2026-05-01). Notable changes since 0.8.41:
### Fixed
 - fix: expectCalled/expectNotCalled broken for node tests since v5.15 ([#384](https://github.com/rokucommunity/rooibos/pull/384))



## [5.16.0](https://github.com/rokucommunity/rooibos/compare/5.15.7...v5.16.0) - 2026-05-01
### Changed
 - upgade to [brighterscript@0.72.0](https://github.com/rokucommunity/brighterscript/blob/master/CHANGELOG.md#0720---2026-04-30). This finally fixes the blocking bug, allowing devs to upgrade to latest bsc again
 - chore: add and implement linting rules ([#338](https://github.com/rokucommunity/rooibos/pull/338))
 - chore: stricter linting for TypeScript ([#343](https://github.com/rokucommunity/rooibos/pull/343))
 - chore: shared CI Support Prerelease ([#341](https://github.com/rokucommunity/rooibos/pull/341), [#339](https://github.com/rokucommunity/rooibos/pull/339))
 - upgrade to [roku-debug@0.23.6](https://github.com/rokucommunity/roku-debug/blob/master/CHANGELOG.md#0236---2026-04-30).
 - upgrade to [roku-deploy@3.17.1](https://github.com/rokucommunity/roku-deploy/blob/master/CHANGELOG.md#3171---2026-04-27)
 - upgrade to [@rokucommunity/bslint@0.8.41](https://github.com/rokucommunity/bslint/blob/master/CHANGELOG.md#0841---2026-03-25)
 - upgrade to [ropm@0.11.5](https://github.com/rokucommunity/ropm/blob/master/CHANGELOG.md#0115---2026-03-24)
### Fixed
 - Fix bug where genreated nodes were not always being created on the render thread ([#367](https://github.com/rokucommunity/rooibos/pull/367))
 - Fix missing floating point precision and incorrect failure states ([#352](https://github.com/rokucommunity/rooibos/pull/352))
 - Fix method creation bug when bsc version is newer than version from rooibos ([#358](https://github.com/rokucommunity/rooibos/pull/358))
 - Fixed a crash when searching for assertions to rewrite ([#347](https://github.com/rokucommunity/rooibos/pull/347))
 - Fixed a runtime crash in the mocha reporting when generating diffs ([#345](https://github.com/rokucommunity/rooibos/pull/345))



## [5.15.7](https://github.com/rokucommunity/rooibos/compare/v5.15.6...v5.15.7) - 2025-04-16
### Changed
 - (chore) adopt keepachangelog format for this changelog fle moving forward
 - (chore) Migrate to Shared CI ([#327](https://github.com/rokucommunity/rooibos/pull/327))
 - (chore) Docs restructuring ([#331](https://github.com/rokucommunity/rooibos/pull/331))
 - (chore) Project restructure ([#332](https://github.com/rokucommunity/rooibos/pull/332))
### Fixed
 - bug with indentation during mocha diff comparison ([#334](https://github.com/rokucommunity/rooibos/pull/334))



#### [v5.15.6](https://github.com/rokucommunity/rooibos/compare/v6.0.0-alpha.44...v5.15.6)

- playing with creating stack traces for reporters on failed assertions [`#324`](https://github.com/rokucommunity/rooibos/pull/324)
- Bugfix/wrong line number for async tests [`#323`](https://github.com/rokucommunity/rooibos/pull/323)
- Fixed a bug where crashes in node tests would stall rooibos [`#322`](https://github.com/rokucommunity/rooibos/pull/322)
- Fixed a bunch of potential crashes due to prop name conflicts with native functions [`#319`](https://github.com/rokucommunity/rooibos/pull/319)
- Added the ability to have duplicate test names [`#317`](https://github.com/rokucommunity/rooibos/pull/317)
- Clean up test files [`#318`](https://github.com/rokucommunity/rooibos/pull/318)
- chore(deps): bump serialize-javascript and mocha in /bsc-plugin [`#316`](https://github.com/rokucommunity/rooibos/pull/316)
- Fix nested assertions causing compilation error when using `sub _` [`#314`](https://github.com/rokucommunity/rooibos/pull/314)
- Remove the ropm step, devs just need to do this manually [`#310`](https://github.com/rokucommunity/rooibos/pull/310)
- Bugfix/only annotation not always applied correctly [`#308`](https://github.com/rokucommunity/rooibos/pull/308)
- promises support in tests [`#307`](https://github.com/rokucommunity/rooibos/pull/307)
- Feature/mocha test reporter [`#305`](https://github.com/rokucommunity/rooibos/pull/305)
- Task/update framework folder to match structure on device [`#306`](https://github.com/rokucommunity/rooibos/pull/306)
- Cleaned up formatting [`852cd15`](https://github.com/rokucommunity/rooibos/commit/852cd15ea0d99cf7fafc6ff2531290c87ca3371b)
- more indentation clean up [`973d6f2`](https://github.com/rokucommunity/rooibos/commit/973d6f23c7304163fe35dc031cb64624217510d0)
- Fixed a bunch of potental crashes due to prop name conflicts with native functions [`0b23f1f`](https://github.com/rokucommunity/rooibos/commit/0b23f1f33a2c76254abdf67cd062374c4bd63d58)

#### [v6.0.0-alpha.44](https://github.com/rokucommunity/rooibos/compare/v6.0.0-alpha.41...v6.0.0-alpha.44)

> 7 February 2025

- Upgraded to BSCv1.0.0-alpha.44 and fixed issues [`#312`](https://github.com/rokucommunity/rooibos/pull/312)
- Alllll places need to not use local... double duh [`e54c95d`](https://github.com/rokucommunity/rooibos/commit/e54c95d93cabb8c5617c1443ae9b4d36794c43b8)
- Dont use local brighterscript, duh [`765fe82`](https://github.com/rokucommunity/rooibos/commit/765fe82b99931180909e1033a1adc826cc52c503)
- JSON formatting change [`92566db`](https://github.com/rokucommunity/rooibos/commit/92566db9826e0f710d8a9e5106b51e13e15a5a19)

#### [v6.0.0-alpha.41](https://github.com/rokucommunity/rooibos/compare/v6.0.0-alpha.40...v6.0.0-alpha.41)

> 20 October 2024

- update changelog for v6.0.0-alpha.41 [`48ba632`](https://github.com/rokucommunity/rooibos/commit/48ba632c3a9e6e2939d38c25de966724904cfc5d)
- Upgrade to bsc@1.0.0-alpha.41 [`77c002d`](https://github.com/rokucommunity/rooibos/commit/77c002d0834260d125fede0b2ac61114c9f58b3f)

#### [v6.0.0-alpha.40](https://github.com/rokucommunity/rooibos/compare/v6.0.0-alpha.39...v6.0.0-alpha.40)

> 20 October 2024

- Sets default types for `m.top` and `m.node` in BaseTestSuite [`#301`](https://github.com/rokucommunity/rooibos/pull/301)
- upgade to bsc@1.0.0-alpha.40 [`f318f70`](https://github.com/rokucommunity/rooibos/commit/f318f703db384b7813ef2d6cfbaa72f2151f58e8)
- update changelog for v6.0.0-alpha.40 [`92bb27b`](https://github.com/rokucommunity/rooibos/commit/92bb27be87bff56f665ddf34a75be09d4191e7f0)

#### [v6.0.0-alpha.39](https://github.com/rokucommunity/rooibos/compare/v6.0.0-alpha.38...v6.0.0-alpha.39)

> 3 October 2024

- Adds a CLI to Rooibos! [`#294`](https://github.com/rokucommunity/rooibos/pull/294)
- Adds a CLI to Rooibos (current version) [`#295`](https://github.com/rokucommunity/rooibos/pull/295)
- chore: release v5.14.0 [`e2d2a57`](https://github.com/rokucommunity/rooibos/commit/e2d2a574c78f2fa22f47427016437ee087653aaf)
- Update changelog for v6.0.0-alpha.39 [`38e3cbe`](https://github.com/rokucommunity/rooibos/commit/38e3cbe3309666ce5daac248def66f3d256ff29c)

#### [v6.0.0-alpha.38](https://github.com/rokucommunity/rooibos/compare/v5.15.5...v6.0.0-alpha.38)

> 1 October 2024

- Upgade to brighterscript@1.0.0-alpha.38 [`#299`](https://github.com/rokucommunity/rooibos/pull/299)
- Allow 5000ms for code coverage test [`#293`](https://github.com/rokucommunity/rooibos/pull/293)
- A few updates to simplify config [`#292`](https://github.com/rokucommunity/rooibos/pull/292)
- Upgrading to Brighterscript v1 [`#289`](https://github.com/rokucommunity/rooibos/pull/289)
- upgrade changelog for v6.0.0-alpha.38 [`9ac4db8`](https://github.com/rokucommunity/rooibos/commit/9ac4db87dea8db8821d0e91249e1cbd1786c15f7)

#### [v5.15.5](https://github.com/rokucommunity/rooibos/compare/v5.15.4...v5.15.5)

> 4 March 2025

- Fixed a bug where crashes in node tests would stall rooibos [`#322`](https://github.com/rokucommunity/rooibos/pull/322)
- chore: release v5.15.5 [`30e5ec4`](https://github.com/rokucommunity/rooibos/commit/30e5ec402229a0abdb6f7daa118656907c680bcd)

#### [v5.15.4](https://github.com/rokucommunity/rooibos/compare/v5.15.3...v5.15.4)

> 26 February 2025

- Fixed a bunch of potential crashes due to prop name conflicts with native functions [`#319`](https://github.com/rokucommunity/rooibos/pull/319)
- Fixed a bunch of potental crashes due to prop name conflicts with native functions [`0b23f1f`](https://github.com/rokucommunity/rooibos/commit/0b23f1f33a2c76254abdf67cd062374c4bd63d58)
- chore: release v5.15.4 [`023a363`](https://github.com/rokucommunity/rooibos/commit/023a36363a2dfc734d8eb0e922f270a68d698fd7)

#### [v5.15.3](https://github.com/rokucommunity/rooibos/compare/v5.15.2...v5.15.3)

> 24 February 2025

- Added the ability to have duplicate test names [`#317`](https://github.com/rokucommunity/rooibos/pull/317)
- Clean up test files [`#318`](https://github.com/rokucommunity/rooibos/pull/318)
- chore(deps): bump serialize-javascript and mocha in /bsc-plugin [`#316`](https://github.com/rokucommunity/rooibos/pull/316)
- Cleaned up formatting [`852cd15`](https://github.com/rokucommunity/rooibos/commit/852cd15ea0d99cf7fafc6ff2531290c87ca3371b)
- more indentation clean up [`973d6f2`](https://github.com/rokucommunity/rooibos/commit/973d6f23c7304163fe35dc031cb64624217510d0)
- File path standardization for test hashing [`e239045`](https://github.com/rokucommunity/rooibos/commit/e239045c69b2e0423e5c3bb7c24110d300d4521b)

#### [v5.15.2](https://github.com/rokucommunity/rooibos/compare/v5.15.1...v5.15.2)

> 17 February 2025

- Fix nested assertions causing compilation error when using `sub _` [`#314`](https://github.com/rokucommunity/rooibos/pull/314)
- Update unit test to account for this [`8c4d819`](https://github.com/rokucommunity/rooibos/commit/8c4d8194692cd72e22da6c0e9de7f42cd23ebed9)
- chore: release v5.15.2 [`6de914b`](https://github.com/rokucommunity/rooibos/commit/6de914bd51c970d05a53e0e6a21a4ea5018b204b)
- Fix lint error [`d55d1ee`](https://github.com/rokucommunity/rooibos/commit/d55d1ee4c0c18368082aa48f70c82773aecd5d51)

#### [v5.15.1](https://github.com/rokucommunity/rooibos/compare/v5.15.0...v5.15.1)

> 31 January 2025

- Remove the ropm step, devs just need to do this manually [`#310`](https://github.com/rokucommunity/rooibos/pull/310)
- chore: release v5.15.1 [`1655c55`](https://github.com/rokucommunity/rooibos/commit/1655c559aacbf17397049f47c461f55a2081846c)

#### [v5.15.0](https://github.com/rokucommunity/rooibos/compare/v5.14.0...v5.15.0)

> 28 January 2025

- Bugfix/only annotation not always applied correctly [`#308`](https://github.com/rokucommunity/rooibos/pull/308)
- promises support in tests [`#307`](https://github.com/rokucommunity/rooibos/pull/307)
- Feature/mocha test reporter [`#305`](https://github.com/rokucommunity/rooibos/pull/305)
- Task/update framework folder to match structure on device [`#306`](https://github.com/rokucommunity/rooibos/pull/306)
- chore: release v5.15.0 [`397403f`](https://github.com/rokucommunity/rooibos/commit/397403f77496dc41d84fe48a4c3fdb8d53fbd93f)

#### [v5.14.0](https://github.com/rokucommunity/rooibos/compare/v5.13.0...v5.14.0)

> 3 October 2024

- Adds a CLI to Rooibos (current version) [`#295`](https://github.com/rokucommunity/rooibos/pull/295)
- chore: release v5.14.0 [`e2d2a57`](https://github.com/rokucommunity/rooibos/commit/e2d2a574c78f2fa22f47427016437ee087653aaf)

#### [v5.13.0](https://github.com/rokucommunity/rooibos/compare/5.12.0...v5.13.0)

> 12 September 2024

- chore(deps): bump luxon from 1.28.0 to 1.28.1 [`#210`](https://github.com/rokucommunity/rooibos/pull/210)
- Fixed a bug where scope validations where incomplete for node tests [`#280`](https://github.com/rokucommunity/rooibos/pull/280)
- Changes for the migration of this repo to RokuCommunity org [`#286`](https://github.com/rokucommunity/rooibos/pull/286)
- Use an AA to index test suites [`#287`](https://github.com/rokucommunity/rooibos/pull/287)
- Bugfix/general fixes [`#284`](https://github.com/rokucommunity/rooibos/pull/284)
- addresses regression that prevents stubCall allowing non-function return values [`#283`](https://github.com/rokucommunity/rooibos/pull/283)
- Updated to node 16.20.2 [`#285`](https://github.com/rokucommunity/rooibos/pull/285)
- Allow custom test reporter [`#265`](https://github.com/rokucommunity/rooibos/pull/265)
- Fixed logs sometimes getting cut off at the end of running tests [`#279`](https://github.com/rokucommunity/rooibos/pull/279)
- Adjust implementation to fit with new proposal [`599e6ce`](https://github.com/rokucommunity/rooibos/commit/599e6ce0e02bd16f5ca6bc06ab16bb2a7ec8d1e2)
- chore: release v5.13.0 [`6c56e29`](https://github.com/rokucommunity/rooibos/commit/6c56e290073e0b707f174a978c1d7757e834ecb8)
- Switch reporter API to conform to new spec proposal, add `onBegin` and `onEnd` [`54aa936`](https://github.com/rokucommunity/rooibos/commit/54aa936382786b35823406b7d14e9d7a47f8f227)

#### [5.12.0](https://github.com/rokucommunity/rooibos/compare/5.11.0...5.12.0)

> 10 March 2024

- Fixed assertAsyncField params [`#278`](https://github.com/rokucommunity/rooibos/pull/278)
- Fixed async tests sometimes waiting the full timeout even though the … [`#276`](https://github.com/rokucommunity/rooibos/pull/276)
- Lcov fixes [`#274`](https://github.com/rokucommunity/rooibos/pull/274)
- Fix SGNode test generation [`#270`](https://github.com/rokucommunity/rooibos/pull/270)
- Fixed duplicate cur line injections [`#267`](https://github.com/rokucommunity/rooibos/pull/267)
- chore: release v5.12.0 [`b47c88e`](https://github.com/rokucommunity/rooibos/commit/b47c88e5af6b5d141a4784847933e59439aaedeb)
- Merge pull request #273 from georgejecook/faster-applcation-closing [`9471f48`](https://github.com/rokucommunity/rooibos/commit/9471f484b267545865671cb79d624e6b2abb4d6c)
- Fixed failed tests and upgraded brighterscript [`ffdc3ca`](https://github.com/rokucommunity/rooibos/commit/ffdc3ca5662af46c6586ff3f072ba2ac05080325)

#### [5.11.0](https://github.com/rokucommunity/rooibos/compare/5.10.0...5.11.0)

> 1 February 2024

- Code cov perf and bug fix in if statements [`#264`](https://github.com/rokucommunity/rooibos/pull/264)
- Added an api to fail tests with an exception [`#263`](https://github.com/rokucommunity/rooibos/pull/263)
- Reduce raw code statements [`#260`](https://github.com/rokucommunity/rooibos/pull/260)
- Updated annotations to be order agnostic [`#262`](https://github.com/rokucommunity/rooibos/pull/262)
- Feature/runtime global function mocking [`#259`](https://github.com/rokucommunity/rooibos/pull/259)
- Small formatter pass and code change to be formatter frendly [`#252`](https://github.com/rokucommunity/rooibos/pull/252)
- Updated default global excluded files [`#251`](https://github.com/rokucommunity/rooibos/pull/251)
- Updated annotations to be order agnositic [`3d24579`](https://github.com/rokucommunity/rooibos/commit/3d2457955f1ccfac3bea6a63ea342cc60750b2bc)
- chore: release v5.11.0 [`a360bd8`](https://github.com/rokucommunity/rooibos/commit/a360bd8de99bdc0221680251d74e496f8869b440)

#### [5.10.0](https://github.com/rokucommunity/rooibos/compare/5.9.1...5.10.0)

> 7 January 2024

- Fix Rooibos_init injection causing duplicate calls [`#247`](https://github.com/rokucommunity/rooibos/pull/247)
- Fix some sourcemap transpile issues [`#249`](https://github.com/rokucommunity/rooibos/pull/249)
- Added a config value to crash when a assert fails [`#248`](https://github.com/rokucommunity/rooibos/pull/248)
- chore: release v5.10.0 [`cfad0f5`](https://github.com/rokucommunity/rooibos/commit/cfad0f503e0b72fa371334d7398f71f07012e8d5)

#### [5.9.1](https://github.com/rokucommunity/rooibos/compare/5.9.0...5.9.1)

> 5 January 2024

- Update FileFactory.ts to move status labels down for better visibility [`#245`](https://github.com/rokucommunity/rooibos/pull/245)
- chore: release v5.9.1 [`f322b9a`](https://github.com/rokucommunity/rooibos/commit/f322b9a80110388b49c9e4a38084cf869e2f2dcf)

#### [5.9.0](https://github.com/rokucommunity/rooibos/compare/5.8.0...5.9.0)

> 4 January 2024

- fixes failing test [`#246`](https://github.com/rokucommunity/rooibos/pull/246)
- Junit test reporter [`#243`](https://github.com/rokucommunity/rooibos/pull/243)
- Chore/doc update [`#244`](https://github.com/rokucommunity/rooibos/pull/244)
- chore: release v5.9.0 [`a9711c7`](https://github.com/rokucommunity/rooibos/commit/a9711c7121f3a8824ac59804d210c4e6c6fd0353)
- Update index.md [`f8c7de2`](https://github.com/rokucommunity/rooibos/commit/f8c7de257340a9f2758486a7745585eaa0840726)
- Update index.md [`8c9e55a`](https://github.com/rokucommunity/rooibos/commit/8c9e55ad724f6683f93f434bdd0905a6e70985e6)

#### [5.8.0](https://github.com/rokucommunity/rooibos/compare/5.7.0...5.8.0)

> 25 October 2023

- WIP: adds support for expecting on global functions and namespace functions [`#241`](https://github.com/rokucommunity/rooibos/pull/241)
- added docs about rendezvous tracking config flag [`#242`](https://github.com/rokucommunity/rooibos/pull/242)
- fix spelling [`#239`](https://github.com/rokucommunity/rooibos/pull/239)
- fixes docs issue [`#238`](https://github.com/rokucommunity/rooibos/pull/238)
- fixes error that prevented namespaces being correctly resolved [`9dcfa58`](https://github.com/rokucommunity/rooibos/commit/9dcfa589168a36baf8e24c180d4120981d6e23cc)
- chore: release v5.8.0 [`e74d87f`](https://github.com/rokucommunity/rooibos/commit/e74d87f1e4c1350ded074181c9484692fffa0931)

#### [5.7.0](https://github.com/rokucommunity/rooibos/compare/5.6.2...5.7.0)

> 23 July 2023

- feat(core): add support for declaring tests as functions. Resolves #235 [`#236`](https://github.com/rokucommunity/rooibos/pull/236)
- Proposed fix for anonymous callback crash [`#234`](https://github.com/rokucommunity/rooibos/pull/234)
- feat(core): add support for declaring tests as functions. Resolves #235 (#236) [`#235`](https://github.com/rokucommunity/rooibos/issues/235)
- chore: release v5.7.0 [`be83282`](https://github.com/rokucommunity/rooibos/commit/be83282a18dd770dc60265af9d94a7499a1fda69)

#### [5.6.2](https://github.com/rokucommunity/rooibos/compare/5.6.1...5.6.2)

> 22 June 2023

- fix: fixes crash when merging groups in a node test [`#233`](https://github.com/rokucommunity/rooibos/pull/233)
- chore: release v5.6.2 [`c7d900d`](https://github.com/rokucommunity/rooibos/commit/c7d900deed69d109c9bf6a82ff15c190c22fb81c)

#### [5.6.1](https://github.com/rokucommunity/rooibos/compare/5.6.0...5.6.1)

> 7 June 2023

- Fix coverage files import [`#232`](https://github.com/rokucommunity/rooibos/pull/232)
- chore: release v5.6.1 [`58cef81`](https://github.com/rokucommunity/rooibos/commit/58cef81b1c8e679b78f50310e13c65fdb5936ffa)

#### [5.6.0](https://github.com/rokucommunity/rooibos/compare/5.5.3...5.6.0)

> 1 June 2023

- Adds release-it-stuff [`#231`](https://github.com/rokucommunity/rooibos/pull/231)
- docs: adds documentation for code coverage [`#230`](https://github.com/rokucommunity/rooibos/pull/230)
- Fix code coverage [`#209`](https://github.com/rokucommunity/rooibos/pull/209)
- chore: release v5.6.0 [`64ccfcb`](https://github.com/rokucommunity/rooibos/commit/64ccfcbd3f87bc9dd49b9752c7caab488f39422a)

#### [5.5.3](https://github.com/rokucommunity/rooibos/compare/5.5.2...5.5.3)

> 30 May 2023

- fix(runner): addresses crash on tests-scene [`#229`](https://github.com/rokucommunity/rooibos/pull/229)
- Release 5.5.3 [`7afe7bf`](https://github.com/rokucommunity/rooibos/commit/7afe7bf227ad20601535fce50955402adb8f4139)

#### [5.5.2](https://github.com/rokucommunity/rooibos/compare/5.5.1...5.5.2)

> 12 May 2023

- Feat/custom test scene [`#225`](https://github.com/rokucommunity/rooibos/pull/225)
- bump [`1f6a108`](https://github.com/rokucommunity/rooibos/commit/1f6a108fed26308f082cc6f1650e06c19ce0e03e)
- bump [`d366831`](https://github.com/rokucommunity/rooibos/commit/d366831cf587fe87faccb999ba3310be19f61eb3)

#### [5.5.1](https://github.com/rokucommunity/rooibos/compare/5.5.0...5.5.1)

> 11 May 2023

- Fix/compiler issues [`#224`](https://github.com/rokucommunity/rooibos/pull/224)
- bump [`d68258c`](https://github.com/rokucommunity/rooibos/commit/d68258c9e658cd2b03e49482e143b599cb0c34cc)

#### [5.5.0](https://github.com/rokucommunity/rooibos/compare/5.4.2...5.5.0)

> 6 May 2023

- Feat/async testing [`#223`](https://github.com/rokucommunity/rooibos/pull/223)
- [FLAG] Adds keepAppOpen flag [`#212`](https://github.com/rokucommunity/rooibos/pull/212)
- Fix build badge and fix readme formatting [`#218`](https://github.com/rokucommunity/rooibos/pull/218)
- Fix CI by NOT excluding package-lock [`#219`](https://github.com/rokucommunity/rooibos/pull/219)
- Fix formatting [`b8bd259`](https://github.com/rokucommunity/rooibos/commit/b8bd2593160256cdabfbc73cd5e84fd6b0dcb29a)
- bump [`5d92599`](https://github.com/rokucommunity/rooibos/commit/5d92599c98ffefea051538f2f3d875d686b74b65)
- Remove brackets from bare links [`52337f1`](https://github.com/rokucommunity/rooibos/commit/52337f126560dcb4c0f9715199fe9bb734e995e9)

#### [5.4.2](https://github.com/rokucommunity/rooibos/compare/5.4.1...5.4.2)

> 21 February 2023

- Fix/dont iteate m or top, dont loop too many times [`#216`](https://github.com/rokucommunity/rooibos/pull/216)

#### [5.4.1](https://github.com/rokucommunity/rooibos/compare/5.4.0...5.4.1)

> 21 February 2023

- bump [`4889580`](https://github.com/rokucommunity/rooibos/commit/48895803ea3c503b9fc7d139ade3269f061767e0)

#### [5.4.0](https://github.com/rokucommunity/rooibos/compare/5.3.6...5.4.0)

> 21 February 2023

- Fix/crash stagingdir [`#215`](https://github.com/rokucommunity/rooibos/pull/215)
- bump [`ddb57d4`](https://github.com/rokucommunity/rooibos/commit/ddb57d40c256e002dfb2e442a1c69dfec2222693)

#### [5.3.6](https://github.com/rokucommunity/rooibos/compare/5.3.5...5.3.6)

> 26 January 2023

- Renames global timer var for uniqueness [`#211`](https://github.com/rokucommunity/rooibos/pull/211)
- bump [`445521b`](https://github.com/rokucommunity/rooibos/commit/445521ba8801731fd628f3aab922cf74116ee509)

#### [5.3.5](https://github.com/rokucommunity/rooibos/compare/5.3.4...5.3.5)

> 23 December 2022

- Fix/add mc node support [`#208`](https://github.com/rokucommunity/rooibos/pull/208)

#### [5.3.4](https://github.com/rokucommunity/rooibos/compare/5.3.3...5.3.4)

> 22 December 2022

- fixes issue with creating main.brs file that would cause the entire project to go south [`#207`](https://github.com/rokucommunity/rooibos/pull/207)
- bump [`567940c`](https://github.com/rokucommunity/rooibos/commit/567940c5d17319bf792b61682a0cccf333cf20f0)
- bump to bsc 0.61.2 [`f0af100`](https://github.com/rokucommunity/rooibos/commit/f0af1004ff265e4c0bbaf39dd35914a551f73d69)

#### [5.3.3](https://github.com/rokucommunity/rooibos/compare/5.3.2...5.3.3)

> 21 December 2022

#### [5.3.2](https://github.com/rokucommunity/rooibos/compare/5.3.1...5.3.2)

> 21 December 2022

- support otherFake with expectedInvocations&gt;1 [`#199`](https://github.com/rokucommunity/rooibos/pull/199)
- Fix windows builds [`#205`](https://github.com/rokucommunity/rooibos/pull/205)
- bump [`058cb6f`](https://github.com/rokucommunity/rooibos/commit/058cb6fe6f48280991e2deda7fe92304b12dbec3)
- bump node version and CI OS versions [`13eb19b`](https://github.com/rokucommunity/rooibos/commit/13eb19bf2d1a9e653d9b38825c994a9e64e7741b)

#### [5.3.1](https://github.com/rokucommunity/rooibos/compare/5.3.0...5.3.1)

> 8 November 2022

- Fix - Remove "createNodefile" call duplicate [`#194`](https://github.com/rokucommunity/rooibos/pull/194)
- bump [`f2ae810`](https://github.com/rokucommunity/rooibos/commit/f2ae810cd9f9f3ea1ace19ada6d16bd87e70d556)
- bump [`b993d40`](https://github.com/rokucommunity/rooibos/commit/b993d400a8e8746e38f0fc56b3278e6ea0e9ddc8)

#### [5.3.0](https://github.com/rokucommunity/rooibos/compare/5.2.3...5.3.0)

> 4 November 2022

- Fix/update to bsc 0.59.0 [`#192`](https://github.com/rokucommunity/rooibos/pull/192)
- bump [`f47052f`](https://github.com/rokucommunity/rooibos/commit/f47052f5844c588c58194505e94614507b7d89d3)
- readme update [`eef1a37`](https://github.com/rokucommunity/rooibos/commit/eef1a3700f72e89ba851206deda0c44a7fbe9d15)

#### [5.2.3](https://github.com/rokucommunity/rooibos/compare/5.2.2...5.2.3)

> 26 September 2022

- Make "undent" a prod dependency [`#186`](https://github.com/rokucommunity/rooibos/pull/186)

#### [5.2.2](https://github.com/rokucommunity/rooibos/compare/5.2.1...5.2.2)

> 15 June 2022

- fix(asserts): fixes logic error in assertclass [`#179`](https://github.com/rokucommunity/rooibos/pull/179)
- bump [`f47052f`](https://github.com/rokucommunity/rooibos/commit/f47052f5844c588c58194505e94614507b7d89d3)

#### [5.2.1](https://github.com/rokucommunity/rooibos/compare/5.2.0...5.2.1)

> 13 June 2022

- Feat/allow pointers for assert class [`#178`](https://github.com/rokucommunity/rooibos/pull/178)
- bump [`5252308`](https://github.com/rokucommunity/rooibos/commit/52523081ce33b3c5e2ac016d07fc1a3c2415b65c)
- bump [`9784ac4`](https://github.com/rokucommunity/rooibos/commit/9784ac43142be2f96f9374003cdcab687b9475dd)
- bump [`ac34aca`](https://github.com/rokucommunity/rooibos/commit/ac34aca4061d58d779c97f2f0f52c5dc39cf6f0c)

#### [5.2.0](https://github.com/rokucommunity/rooibos/compare/5.1.1...5.2.0)

> 8 June 2022

#### [5.1.1](https://github.com/rokucommunity/rooibos/compare/5.1.0...5.1.1)

> 8 June 2022

- fix(stubs): do not update non-mockable objects, needlessly [`#177`](https://github.com/rokucommunity/rooibos/pull/177)
- bump [`e297fc9`](https://github.com/rokucommunity/rooibos/commit/e297fc9aa209545d10426ef85c7e38f67797c2ee)

#### [5.1.0](https://github.com/rokucommunity/rooibos/compare/5.0.3...5.1.0)

> 7 June 2022

- feature(stubs): rooibos will now automtically convert any object that requires stubbing into a stubbable object [`#176`](https://github.com/rokucommunity/rooibos/pull/176)

#### [5.0.3](https://github.com/rokucommunity/rooibos/compare/5.0.2...5.0.3)

> 25 May 2022

- fix(core): uses lifecycle hooks correctly, so as to not transpile files before enums and other bsc plugin tasks have occurred [`#175`](https://github.com/rokucommunity/rooibos/pull/175)
- bump [`3e23360`](https://github.com/rokucommunity/rooibos/commit/3e23360a2539ce31190589be096df1141c0733dc)
- bump [`1d3b0a8`](https://github.com/rokucommunity/rooibos/commit/1d3b0a87dcc36d1a541bec39032440c666ca501d)

#### [5.0.2](https://github.com/rokucommunity/rooibos/compare/5.0.1...5.0.2)

> 24 May 2022

- Fix/fix incorrect empty message [`#173`](https://github.com/rokucommunity/rooibos/pull/173)
- bump [`0ef4322`](https://github.com/rokucommunity/rooibos/commit/0ef43227f2a4dc3489e418ac1035b738577e8924)

#### [5.0.1](https://github.com/rokucommunity/rooibos/compare/5.0.0...5.0.1)

> 24 May 2022

- fix(core): fixes incorrect class name equality checks [`#172`](https://github.com/rokucommunity/rooibos/pull/172)

### [5.0.0](https://github.com/rokucommunity/rooibos/compare/4.8.2...5.0.0)

> 23 May 2022

- fix(asserts): improves like,and imrpoves output for types, across the board [`#171`](https://github.com/rokucommunity/rooibos/pull/171)
- Use AstEditor for all transpile modifications [`#159`](https://github.com/rokucommunity/rooibos/pull/159)
- bump [`2384504`](https://github.com/rokucommunity/rooibos/commit/23845045f2ca7ee75f7968103ddeb8782dd43ca5)
- bump [`0707ec8`](https://github.com/rokucommunity/rooibos/commit/0707ec8d79cba8ffc7f6ab1cc62e527283f3a21a)
- bump [`6367ded`](https://github.com/rokucommunity/rooibos/commit/6367ded9bdd4e1d4d3356140b7963972a343f4a3)

#### [4.8.2](https://github.com/rokucommunity/rooibos/compare/4.8.1...4.8.2)

> 9 May 2022

#### [4.8.1](https://github.com/rokucommunity/rooibos/compare/4.8.0...4.8.1)

> 9 May 2022

- Feat/update to bsc 0.49.0 [`#167`](https://github.com/rokucommunity/rooibos/pull/167)

#### [4.8.0](https://github.com/rokucommunity/rooibos/compare/4.7.0...4.8.0)

> 9 May 2022

- adds expectLastCallToThrowError so we can throw errors from fakes [`#166`](https://github.com/rokucommunity/rooibos/pull/166)
- Quality of life fixes [`#162`](https://github.com/rokucommunity/rooibos/pull/162)
- bump [`b04ee37`](https://github.com/rokucommunity/rooibos/commit/b04ee37e6f3eb2a0d5929200b8ffb47755564eb0)

#### [4.7.0](https://github.com/rokucommunity/rooibos/compare/4.6.1...4.7.0)

> 2 April 2022

- Feature/accept expect once with function param [`#157`](https://github.com/rokucommunity/rooibos/pull/157)
- adds callfunc once method [`#156`](https://github.com/rokucommunity/rooibos/pull/156)
- Update slack link [`#155`](https://github.com/rokucommunity/rooibos/pull/155)

#### [4.6.1](https://github.com/rokucommunity/rooibos/compare/4.6.0...4.6.1)

> 26 February 2022

- bump [`41bef28`](https://github.com/rokucommunity/rooibos/commit/41bef28ccde505873ef93e767432f2e30a429c38)

#### [4.6.0](https://github.com/rokucommunity/rooibos/compare/4.5.4...4.6.0)

> 26 February 2022

- chore: update to bsc 0.45.3 [`#152`](https://github.com/rokucommunity/rooibos/pull/152)
- fix(node-tests): fixes node tests not running [`#147`](https://github.com/rokucommunity/rooibos/pull/147)
- bump [`0c69f53`](https://github.com/rokucommunity/rooibos/commit/0c69f53d8fa97df6f70d263eb913e31158f26548)
- bump [`3b54696`](https://github.com/rokucommunity/rooibos/commit/3b54696a0be2dfa4997babeec3fc33490bdea9fa)

#### [4.5.4](https://github.com/rokucommunity/rooibos/compare/4.5.3...4.5.4)

> 12 January 2022

#### [4.5.3](https://github.com/rokucommunity/rooibos/compare/4.5.2...4.5.3)

> 12 January 2022

- fix: fixes equals failures [`#144`](https://github.com/rokucommunity/rooibos/pull/144)
- bump [`2864c66`](https://github.com/rokucommunity/rooibos/commit/2864c66adac94e3c2fa7fa1d565493617dcac08d)

#### [4.5.2](https://github.com/rokucommunity/rooibos/compare/4.5.1...4.5.2)

> 6 January 2022

- improves stringand float comparisons and assert not invalid message [`#142`](https://github.com/rokucommunity/rooibos/pull/142)

#### [4.5.1](https://github.com/rokucommunity/rooibos/compare/4.5.0...4.5.1)

> 5 January 2022

- Feat/add home press flag [`#140`](https://github.com/rokucommunity/rooibos/pull/140)
- bump [`ef9d022`](https://github.com/rokucommunity/rooibos/commit/ef9d022bb628217275486a08de170b609b2374c1)

#### [4.5.0](https://github.com/rokucommunity/rooibos/compare/4.4.2...4.5.0)

> 5 January 2022

- Fix/doc improvements [`#139`](https://github.com/rokucommunity/rooibos/pull/139)
- Fix/doc improvements [`#138`](https://github.com/rokucommunity/rooibos/pull/138)
- bump [`59155f1`](https://github.com/rokucommunity/rooibos/commit/59155f1f48cd8f27bd35b5f89e564ba08c509eac)

#### [4.4.2](https://github.com/rokucommunity/rooibos/compare/4.4.1...4.4.2)

> 17 September 2021

- fix: removes erroneous file [`920770a`](https://github.com/rokucommunity/rooibos/commit/920770aefa981062455f25d11181fbb51d5764ae)
- bump [`261900c`](https://github.com/rokucommunity/rooibos/commit/261900c430d44850cc564661b111ae18468a160b)
- bump [`44bc98d`](https://github.com/rokucommunity/rooibos/commit/44bc98d0dc994d2e200051503b97636f2538bacc)

#### [4.4.1](https://github.com/rokucommunity/rooibos/compare/4.3.2...4.4.1)

> 30 August 2021

- Feat/adds flag to allow skipping some fields on iterative equals [`#135`](https://github.com/rokucommunity/rooibos/pull/135)
- Clutch of fixes [`#134`](https://github.com/rokucommunity/rooibos/pull/134)
- version bump [`865cccf`](https://github.com/rokucommunity/rooibos/commit/865cccf83f56f8445b76a6588c76633bbdc6ffd5)
- version bump [`894cdf0`](https://github.com/rokucommunity/rooibos/commit/894cdf0b63783301d517380eeb23532935606624)

#### [4.3.2](https://github.com/rokucommunity/rooibos/compare/4.3.1...4.3.2)

> 19 May 2021

- chore: fix docs [`#132`](https://github.com/rokucommunity/rooibos/pull/132)
- remove travis [`#130`](https://github.com/rokucommunity/rooibos/pull/130)

#### [4.3.1](https://github.com/rokucommunity/rooibos/compare/4.2.1...4.3.1)

> 19 May 2021

- chore: update docs [`#131`](https://github.com/rokucommunity/rooibos/pull/131)
- Beta [`#121`](https://github.com/rokucommunity/rooibos/pull/121)
- add workflow [`4b235e9`](https://github.com/rokucommunity/rooibos/commit/4b235e93175fb52763687c3c8f128672565b89d5)
- version bump [`a064344`](https://github.com/rokucommunity/rooibos/commit/a06434458cf3f25fd84d2c06af677addf1efcfae)
- version bump [`e048ebf`](https://github.com/rokucommunity/rooibos/commit/e048ebff7a2be252abe18b0e816b1d3474cee5ed)

#### [4.2.1](https://github.com/rokucommunity/rooibos/compare/4.1.1...4.2.1)

> 22 April 2021

- fix(framework): Fixes framework tests [`7008e9d`](https://github.com/rokucommunity/rooibos/commit/7008e9de1f21c78948a58eafdf3c7a799f0b454c)
- version bump [`a5dc306`](https://github.com/rokucommunity/rooibos/commit/a5dc30636e911744c57912619603fc641c33ea90)
- doc improvements [`58d3c7a`](https://github.com/rokucommunity/rooibos/commit/58d3c7a1d957a82788fb9ea09202ba6a7765464c)

#### [4.1.1](https://github.com/rokucommunity/rooibos/compare/4.1.0...4.1.1)

> 1 March 2021

- adds scripts for easy remote/local npm switching [`c033761`](https://github.com/rokucommunity/rooibos/commit/c033761afcf5958228b16fe62cfd6cbc05e3b1a5)
- compile against latest bsc [`7d2c187`](https://github.com/rokucommunity/rooibos/commit/7d2c187b61fec2da6fc4618018c570cbc1a29f93)

#### [4.1.0](https://github.com/rokucommunity/rooibos/compare/4.0.6...4.1.0)

> 23 February 2021

- feat: improves handling of errors in assertions [`f80d19b`](https://github.com/rokucommunity/rooibos/commit/f80d19b405477f7fc46005b42eb49969818c6087)
- bump to 4.1.1 [`f349941`](https://github.com/rokucommunity/rooibos/commit/f349941c4934f9f430670ccb65990e0bfa2b09de)
- bunch of fixes [`d95a506`](https://github.com/rokucommunity/rooibos/commit/d95a50601520a33286123d1c837fe8102e9dcbb1)

#### [4.0.6](https://github.com/rokucommunity/rooibos/compare/4.0.0...4.0.6)

> 11 February 2021

- feat(framework-tests): Improve framework tests by making it a bsc compiled app, so that it servers of an example of how to use rooibos with bsc [`#114`](https://github.com/rokucommunity/rooibos/pull/114)
- first stab at moving over to ropm [`81b9e8f`](https://github.com/rokucommunity/rooibos/commit/81b9e8f18c5005405ee7e303890e12735b3c05b7)
- refactoring to reflect new plugin-driven pattenr [`32faa19`](https://github.com/rokucommunity/rooibos/commit/32faa192158081b8c2f325236dfc9592b377c610)
- adds linting and testing setup. Thanks Bronley Plumb [`cab1266`](https://github.com/rokucommunity/rooibos/commit/cab12663620fabddf11c6e84632d0afb400e9ff8)

### [4.0.0](https://github.com/rokucommunity/rooibos/compare/3.6.1...4.0.0)

> 12 June 2020

- Chore/move to new bs compiler [`#106`](https://github.com/rokucommunity/rooibos/pull/106)
- bump to 4.0.0 [`a8eb8ac`](https://github.com/rokucommunity/rooibos/commit/a8eb8acaede9a40d1a97733e73666bfd176bbbd7)
- chore(docs): adds missing logo [`2101474`](https://github.com/rokucommunity/rooibos/commit/2101474ebc5106bd0c74be3bcfac2110e75c4d71)
- Update logos [`ea3200f`](https://github.com/rokucommunity/rooibos/commit/ea3200f78b9d8bd1c7ceed01588e47111bbfa48c)

#### [3.6.1](https://github.com/rokucommunity/rooibos/compare/3.6.0...3.6.1)

> 21 May 2020

- chore(tests): Adds node test to framework suite, and also improves the file structure to include placeholder files, so as to better conform with brighterscript compiler [`f23b81d`](https://github.com/rokucommunity/rooibos/commit/f23b81d8e34a6e0e86af84dc2441d0755bb5eba2)
- chore(core): bump to 3.6.1 [`167fab1`](https://github.com/rokucommunity/rooibos/commit/167fab1bca39a381201664ffb4ca3d6132bfc4b3)
- fix(TestRunner): Adds more logoutput when a node test does not complete [`c4277d6`](https://github.com/rokucommunity/rooibos/commit/c4277d66779b7b6c9f77cbc71c74d60e7668dfb1)

#### [3.6.0](https://github.com/rokucommunity/rooibos/compare/3.5.1...3.6.0)

> 21 May 2020

- feat(assertions): adds support for async fields [`28f3275`](https://github.com/rokucommunity/rooibos/commit/28f32754daee7d4adef7a4e18baa0d6af07653f9)
- chore(docs): add async assert docs [`6261e55`](https://github.com/rokucommunity/rooibos/commit/6261e551f1e6a3ad92eef07d2236c203141fa0ec)
- chore(core): bump to 3.6.0 [`660926b`](https://github.com/rokucommunity/rooibos/commit/660926bb0d72997916863877d51c3e5b61da44c5)

#### [3.5.1](https://github.com/rokucommunity/rooibos/compare/3.5.0...3.5.1)

> 20 May 2020

- fix(TestRunner): Addresses issue that prevented node tests from correctly running [`c6aec59`](https://github.com/rokucommunity/rooibos/commit/c6aec599edd1e61cf90634a5bf718af1f02560d1)
- bump to 3.5.1 [`a08fff6`](https://github.com/rokucommunity/rooibos/commit/a08fff6d25cc1d4a783dce15eac4d7f402adf676)

#### [3.5.0](https://github.com/rokucommunity/rooibos/compare/3.4.3...3.5.0)

> 20 May 2020

- feat(runner): adds ability to wait on scene.isReadyToStartTests, if present before starting the tests [`c1b71a9`](https://github.com/rokucommunity/rooibos/commit/c1b71a9a6f7b8e4e974ecf33d4928d3b249b2532)
- fix(mocks): Better handling for mock creation failures [`df74e3b`](https://github.com/rokucommunity/rooibos/commit/df74e3b52caf42ae9f8439a92694c7c36a7a827c)
- bump to 3.5.0 [`6246d42`](https://github.com/rokucommunity/rooibos/commit/6246d420a0fa0a8e67f0e826487cb047bc99316d)

#### [3.4.3](https://github.com/rokucommunity/rooibos/compare/3.4.2...3.4.3)

> 10 May 2020

- bound to 3.4.3 [`c217996`](https://github.com/rokucommunity/rooibos/commit/c2179965364b0d85e5ba0af97c7d88d891656abe)
- hotfix for wln error [`b30d44e`](https://github.com/rokucommunity/rooibos/commit/b30d44e55e0b18e5842747562af06a584f0cb8af)
- fix(mocks): Fixes crash on multi expect [`e02f96c`](https://github.com/rokucommunity/rooibos/commit/e02f96cab091fc6a0d622f85b7302d7c48480aca)

#### [3.4.2](https://github.com/rokucommunity/rooibos/compare/3.4.1...3.4.2)

> 7 May 2020

- feat(mocks):adds shadow methods to facilitate mock failure line number reporting [`d1e652c`](https://github.com/rokucommunity/rooibos/commit/d1e652cc9a622b7c3ee7bd86937d5b826ea08dc3)
- chore: bounce to 3.4.2 [`cc2c559`](https://github.com/rokucommunity/rooibos/commit/cc2c5598ab88def1d2dd93f35b8459b542959329)

#### [3.4.1](https://github.com/rokucommunity/rooibos/compare/3.4.0...3.4.1)

> 5 May 2020

- bounce to 3.4.1 [`f9c4935`](https://github.com/rokucommunity/rooibos/commit/f9c4935b4337b41d3fb69a666c95f6be40e1735c)
- updates version.txt [`ae130f3`](https://github.com/rokucommunity/rooibos/commit/ae130f393a9df1014b8683c233f5f20603ff0e6f)
- fix(core): minor logger fix [`61ee811`](https://github.com/rokucommunity/rooibos/commit/61ee81136a609586c96e553ea49ab7828c7424fa)

#### [3.4.0](https://github.com/rokucommunity/rooibos/compare/3.3.0...3.4.0)

> 4 May 2020

- Feature/option to remove test times [`#82`](https://github.com/rokucommunity/rooibos/pull/82)
- add option to not print test times [`#80`](https://github.com/rokucommunity/rooibos/pull/80)
- Regenerates package-lock.json [`bf210cd`](https://github.com/rokucommunity/rooibos/commit/bf210cd60062f04e807735dc8f2f772f786273ce)
- feat(core): Adds lcov report, and moves test files to brighterscript [`99b8d50`](https://github.com/rokucommunity/rooibos/commit/99b8d50a7c0668c0bca29eedfdc190ebe10ff7e7)
- feat: lcov support [`0cfb918`](https://github.com/rokucommunity/rooibos/commit/0cfb91813587fb26a7be1e3f64ad798be2e86b83)

#### [3.3.0](https://github.com/rokucommunity/rooibos/compare/3.2.2...3.3.0)

> 26 September 2019

- feat: Increase mocks limit to 25 - it is now possible to create up to 25 mocks for a given test suite. [`#73`](https://github.com/rokucommunity/rooibos/pull/73)
- chore:adds changelog generator to dependencies [`22a2530`](https://github.com/rokucommunity/rooibos/commit/22a25308cd4d448c4cdd01087dc43cda74ca82d5)
- fix: fixes incorrect reporting of version numbers during test run [`e820831`](https://github.com/rokucommunity/rooibos/commit/e820831823993e33a6581926701d8263f7826fc4)
- bounc to 3.3.0 [`7652747`](https://github.com/rokucommunity/rooibos/commit/7652747a5f3ec52b5126c18f3b8f96271ec3d3f2)

#### [3.2.2](https://github.com/rokucommunity/rooibos/compare/3.2.1...3.2.2)

> 22 September 2019

- version bounce, remove file that should not be scm [`0e60d54`](https://github.com/rokucommunity/rooibos/commit/0e60d549504dda61ed53b3cb55aa005c20b123ca)
- fix: fixes incorrect reporting of version numbers during test run [`e3f8810`](https://github.com/rokucommunity/rooibos/commit/e3f88108f3b09d21f487b04a9afcd53861a21219)
- ignore generated dist file in sample project [`ff2a592`](https://github.com/rokucommunity/rooibos/commit/ff2a59230d77a447f1c9083004eda1c57f7ea9c2)

#### [3.2.1](https://github.com/rokucommunity/rooibos/compare/3.2.0...3.2.1)

> 22 September 2019

- fix: fixes regression in node tests [`7b63c69`](https://github.com/rokucommunity/rooibos/commit/7b63c69ecacdd26d6d9b067b46eb56908ae869e7)
- bounce to 3.2.1 [`07067e4`](https://github.com/rokucommunity/rooibos/commit/07067e4ea3f3ddc74afe72fa46c89231f2521154)
- chore: add bash task to run gulp, coz vscode ide keeps opening a gulp tab [`c7a45ad`](https://github.com/rokucommunity/rooibos/commit/c7a45ad2160fd3c7c31a7ccf692440ad7ec7391b)

#### [3.2.0](https://github.com/rokucommunity/rooibos/compare/3.1.1...3.2.0)

> 22 September 2019

- feat: migrate to using brighterscript, via maestro project's compiler [`391b902`](https://github.com/rokucommunity/rooibos/commit/391b902c82b63a261a73f452879fbde72eb57ae0)
- chore: adds documentation for matchers [`ef79171`](https://github.com/rokucommunity/rooibos/commit/ef791711abe87a02ee5c935aa5ac34f178cdf6e3)
- feat: adds matchers for mocks, you can now use built in anyXXXMatchers, or roll your own as function pointers, or inline functions [`f87609e`](https://github.com/rokucommunity/rooibos/commit/f87609e5c1e0dc0b532333be4d6971755d3af229)

#### [3.1.1](https://github.com/rokucommunity/rooibos/compare/3.1.0...3.1.1)

> 10 August 2019

- fixes compatability issues with rooibos cli [`#68`](https://github.com/rokucommunity/rooibos/pull/68)
- adds version task to gulp file and fixes docs [`815a61f`](https://github.com/rokucommunity/rooibos/commit/815a61f39033d85b33d55fbba4b986008a30c7f4)
- updates version to 3.1.1 [`0a11e3d`](https://github.com/rokucommunity/rooibos/commit/0a11e3dbd4339983763a40ced892afc6bd1d92a5)
- updates docs [`f2d9a1a`](https://github.com/rokucommunity/rooibos/commit/f2d9a1ab112e6aa0f54758d880b3125b224b0c9b)

#### [3.1.0](https://github.com/rokucommunity/rooibos/compare/3.0.4...3.1.0)

> 18 July 2019

- Feature/check version [`#66`](https://github.com/rokucommunity/rooibos/pull/66)
- adds legacy support [`#61`](https://github.com/rokucommunity/rooibos/pull/61)
- adds checks for version [`17b9d83`](https://github.com/rokucommunity/rooibos/commit/17b9d83ba717911672ba8adc6ae83c58f01d6c60)
- some format fixes [`745af9c`](https://github.com/rokucommunity/rooibos/commit/745af9c9ae0170d1db5f15f79ae78e7f451b907a)
- some format fixes [`dba439c`](https://github.com/rokucommunity/rooibos/commit/dba439c7fc26721d434322aea4f2e19abb460cf2)

#### [3.0.4](https://github.com/rokucommunity/rooibos/compare/3.0.3...3.0.4)

> 23 June 2019

- adds legacy support documentation [`a1fc451`](https://github.com/rokucommunity/rooibos/commit/a1fc4515d7abc542f834d53f4260903c69b2ff74)
- fix borked formatting on rooibosC args table in the docs [`464b9cf`](https://github.com/rokucommunity/rooibos/commit/464b9cf71da4915d62b821f16d9f6d325dc204fc)

#### [3.0.3](https://github.com/rokucommunity/rooibos/compare/3.0.2-beta...3.0.3)

> 4 June 2019

- Feature/move json config [`#54`](https://github.com/rokucommunity/rooibos/pull/54)
- bounce to 3.0.3 [`3c81064`](https://github.com/rokucommunity/rooibos/commit/3c8106406baaff619ad216ff8a062e8407256709)
- runtime config is now provided by rooibosC [`774ade1`](https://github.com/rokucommunity/rooibos/commit/774ade1ec8740fbb15d4025cd607674224bebab6)
- fix for box crash on asString when used on an aa with mock methods [`8367146`](https://github.com/rokucommunity/rooibos/commit/8367146f8f6a13e1183fb23aa6da92cc8253a14b)

#### [3.0.2-beta](https://github.com/rokucommunity/rooibos/compare/3.0.1-beta...3.0.2-beta)

> 28 May 2019

- adds path to test suite output [`73f0d17`](https://github.com/rokucommunity/rooibos/commit/73f0d17a673d0ebd9f28e9e8ffb5be7721b6d4e7)

#### [3.0.1-beta](https://github.com/rokucommunity/rooibos/compare/3.0.0-beta...3.0.1-beta)

> 27 May 2019

- improves docs for code coverage [`f388804`](https://github.com/rokucommunity/rooibos/commit/f388804f410b069b7a99d9fd6d7ee3a9fec07a55)

#### [3.0.0-beta](https://github.com/rokucommunity/rooibos/compare/2.3.0...3.0.0-beta)

> 25 May 2019

- Feature/code coverage [`#46`](https://github.com/rokucommunity/rooibos/pull/46)
- fix #45 [`#45`](https://github.com/rokucommunity/rooibos/issues/45)
- Revert "remove files that should not be checked in" [`9c2ece6`](https://github.com/rokucommunity/rooibos/commit/9c2ece66a88976cee6e4abbd908f6755083cad89)
- remove files that should not be checked in [`3e4ecdb`](https://github.com/rokucommunity/rooibos/commit/3e4ecdb7127c487a949b268dedb1a0bf7b53c431)
- remove folder which should not be added [`ba257a5`](https://github.com/rokucommunity/rooibos/commit/ba257a588a369592e360df58b8a4dbb1bf399c16)

#### [2.3.0](https://github.com/rokucommunity/rooibos/compare/2.2.0...2.3.0)

> 27 April 2019

- doc update [`e9d7a40`](https://github.com/rokucommunity/rooibos/commit/e9d7a40aaf9ab21d9eef42de77100ccd60774ea2)
- 2.3.0 - adds ms time for each test in the test output [`f960e52`](https://github.com/rokucommunity/rooibos/commit/f960e521b39d07543d987dd7e247a4b6e45638a6)

#### [2.2.0](https://github.com/rokucommunity/rooibos/compare/2.1.4...2.2.0)

> 26 April 2019

- 2.2.0 - adds ability to pass node scope into the test runner, for non-node tests so node-scoped functions/vars can be accessed [`67527eb`](https://github.com/rokucommunity/rooibos/commit/67527eb009feeff109979146c81d177ea7ce8b14)

#### [2.1.4](https://github.com/rokucommunity/rooibos/compare/2.1.3...2.1.4)

> 26 April 2019

- 2.1.4 adds paramter directive to allow creation of nodes [`189b1be`](https://github.com/rokucommunity/rooibos/commit/189b1be7425455b6d55afe09e81dd267102f0f12)
- minor doc update [`b22363d`](https://github.com/rokucommunity/rooibos/commit/b22363d93e08eb1aa4e951c835138543650340c7)

#### [2.1.3](https://github.com/rokucommunity/rooibos/compare/2.1.2...2.1.3)

> 25 April 2019

- Feature/update to use latest rooibos c [`#41`](https://github.com/rokucommunity/rooibos/pull/41)
- improved docs for updated rooibos preprocessor [`fd48ffe`](https://github.com/rokucommunity/rooibos/commit/fd48ffee19c67c0519157e994d88b0e891959217)
- fix typo [`0fc3fc0`](https://github.com/rokucommunity/rooibos/commit/0fc3fc0265bd041bcba96bd3fea6aedb75f7fe9b)
- update changelog [`1e9f8f4`](https://github.com/rokucommunity/rooibos/commit/1e9f8f4d03a24fcb40c26b7ad75928065e20fb90)

#### [2.1.2](https://github.com/rokucommunity/rooibos/compare/2.1.1...2.1.2)

> 21 March 2019

- Bugfix/overloaded expects collide on same method name on different objects [`#39`](https://github.com/rokucommunity/rooibos/pull/39)
- formats base test suite, and addresses issue of overriding mocks colliding on method name across different objects [`297fcfa`](https://github.com/rokucommunity/rooibos/commit/297fcfa6ebb586be784fa045e14cee8d9d9cdfc5)
- doc update [`01e4df0`](https://github.com/rokucommunity/rooibos/commit/01e4df04d154d7eec7d62ad474be61f7550066fa)
- adds additinoaly testing to ensure that there were no regressions on non-overloaded expects mixed with overloaded ones [`9d0015c`](https://github.com/rokucommunity/rooibos/commit/9d0015c85facf0381341b0c75329bc9ac519b92a)

#### [2.1.1](https://github.com/rokucommunity/rooibos/compare/2.1.0...2.1.1)

> 21 March 2019

- Bugfix/minor issues [`#35`](https://github.com/rokucommunity/rooibos/pull/35)
- adds dist to repo to make life easier [`c5c364b`](https://github.com/rokucommunity/rooibos/commit/c5c364bc0d2ecd18d499509c8fb7bdbacd973a48)
- fix incorrect docs on stub method [`18581b8`](https://github.com/rokucommunity/rooibos/commit/18581b8f99f92893ccce4184d5d242e11f3f44e0)
- doc updates [`3b4e06e`](https://github.com/rokucommunity/rooibos/commit/3b4e06e8e8016f4fee5dd0e283ba8f4afd660f42)

#### [2.1.0](https://github.com/rokucommunity/rooibos/compare/2.0.0...2.1.0)

> 21 March 2019

- Feature/multi expect [`#34`](https://github.com/rokucommunity/rooibos/pull/34)
- Bugfix/documentation samples restructuring [`#32`](https://github.com/rokucommunity/rooibos/pull/32)
- Add multi overloads for expectOnce [`fac8adc`](https://github.com/rokucommunity/rooibos/commit/fac8adc6831e992751d58509baa0269181d0d9d4)
- Bounce to 2.1.0 [`ee85712`](https://github.com/rokucommunity/rooibos/commit/ee85712ba3b9534d1b1c12f35021fde1aa3cffac)
- updates travis ci and readme [`e849134`](https://github.com/rokucommunity/rooibos/commit/e849134ddc7b492a1ff7f011edfc1a064adc518c)

### [2.0.0](https://github.com/rokucommunity/rooibos/compare/0.4.3...2.0.0)

> 18 February 2019

#### [0.4.3](https://github.com/rokucommunity/rooibos/compare/0.4.1...0.4.3)

> 18 May 2021

- Beta [`#121`](https://github.com/rokucommunity/rooibos/pull/121)
- add workflow [`4b235e9`](https://github.com/rokucommunity/rooibos/commit/4b235e93175fb52763687c3c8f128672565b89d5)
- version bump [`a064344`](https://github.com/rokucommunity/rooibos/commit/a06434458cf3f25fd84d2c06af677addf1efcfae)
- Update build.yml [`8833bc5`](https://github.com/rokucommunity/rooibos/commit/8833bc54afffe9ddb737ec39d943c8321c0b911c)

#### [0.4.1](https://github.com/rokucommunity/rooibos/compare/v0.2...0.4.1)

> 9 February 2021

- feat(framework-tests): Improve framework tests by making it a bsc compiled app, so that it servers of an example of how to use rooibos with bsc [`#114`](https://github.com/rokucommunity/rooibos/pull/114)
- Chore/move to new bs compiler [`#106`](https://github.com/rokucommunity/rooibos/pull/106)
- Feature/option to remove test times [`#82`](https://github.com/rokucommunity/rooibos/pull/82)
- add option to not print test times [`#80`](https://github.com/rokucommunity/rooibos/pull/80)
- feat: Increase mocks limit to 25 - it is now possible to create up to 25 mocks for a given test suite. [`#73`](https://github.com/rokucommunity/rooibos/pull/73)
- fixes compatability issues with rooibos cli [`#68`](https://github.com/rokucommunity/rooibos/pull/68)
- Feature/check version [`#66`](https://github.com/rokucommunity/rooibos/pull/66)
- adds legacy support [`#61`](https://github.com/rokucommunity/rooibos/pull/61)
- Feature/move json config [`#54`](https://github.com/rokucommunity/rooibos/pull/54)
- Feature/code coverage [`#46`](https://github.com/rokucommunity/rooibos/pull/46)
- Feature/update to use latest rooibos c [`#41`](https://github.com/rokucommunity/rooibos/pull/41)
- Bugfix/overloaded expects collide on same method name on different objects [`#39`](https://github.com/rokucommunity/rooibos/pull/39)
- Bugfix/minor issues [`#35`](https://github.com/rokucommunity/rooibos/pull/35)
- Feature/multi expect [`#34`](https://github.com/rokucommunity/rooibos/pull/34)
- Bugfix/documentation samples restructuring [`#32`](https://github.com/rokucommunity/rooibos/pull/32)
- Rooibos 2.0.0 [`#26`](https://github.com/rokucommunity/rooibos/pull/26)
- fix #45 [`#45`](https://github.com/rokucommunity/rooibos/issues/45)
- doc update [`2a562ce`](https://github.com/rokucommunity/rooibos/commit/2a562cea0e965b54f492c5dff09d10554e88a745)
- removes rooibosPreprocessor - it now is in it's own repo [`1477b1e`](https://github.com/rokucommunity/rooibos/commit/1477b1e3ee9ae8ec3a9ec9de9167a51308b945b0)
- bunch of fixes for solo test and solo param filtering, introduces more stub test data to work with (mainly just looking at output right now - needs more asserts) and also better handling of params (deals with bright scripts loose json parser and invalid type, by having direct control of the suite, group and test via asText, as opposed to simply doing asJson and stringily) [`26e1f09`](https://github.com/rokucommunity/rooibos/commit/26e1f092b2c4c6050fe3d329af424597b643e35c)

### [v0.2](https://github.com/rokucommunity/rooibos/compare/v0.0.0-packages...v0.2)

> 1 October 2018

#### v0.0.0-packages

> 12 June 2024

- Updated to node 16.20.2 [`#285`](https://github.com/rokucommunity/rooibos/pull/285)
- Allow custom test reporter [`#265`](https://github.com/rokucommunity/rooibos/pull/265)
- Fixed logs sometimes getting cut off at the end of running tests [`#279`](https://github.com/rokucommunity/rooibos/pull/279)
- Fixed assertAsyncField params [`#278`](https://github.com/rokucommunity/rooibos/pull/278)
- Fixed async tests sometimes waiting the full timeout even though the … [`#276`](https://github.com/rokucommunity/rooibos/pull/276)
- Lcov fixes [`#274`](https://github.com/rokucommunity/rooibos/pull/274)
- Fix SGNode test generation [`#270`](https://github.com/rokucommunity/rooibos/pull/270)
- Fixed duplicate cur line injections [`#267`](https://github.com/rokucommunity/rooibos/pull/267)
- Code cov perf and bug fix in if statements [`#264`](https://github.com/rokucommunity/rooibos/pull/264)
- Added an api to fail tests with an exception [`#263`](https://github.com/rokucommunity/rooibos/pull/263)
- Reduce raw code statements [`#260`](https://github.com/rokucommunity/rooibos/pull/260)
- Updated annotations to be order agnostic [`#262`](https://github.com/rokucommunity/rooibos/pull/262)
- Feature/runtime global function mocking [`#259`](https://github.com/rokucommunity/rooibos/pull/259)
- Small formatter pass and code change to be formatter frendly [`#252`](https://github.com/rokucommunity/rooibos/pull/252)
- Updated default global excluded files [`#251`](https://github.com/rokucommunity/rooibos/pull/251)
- Fix Rooibos_init injection causing duplicate calls [`#247`](https://github.com/rokucommunity/rooibos/pull/247)
- Fix some sourcemap transpile issues [`#249`](https://github.com/rokucommunity/rooibos/pull/249)
- Added a config value to crash when a assert fails [`#248`](https://github.com/rokucommunity/rooibos/pull/248)
- Update FileFactory.ts to move status labels down for better visibility [`#245`](https://github.com/rokucommunity/rooibos/pull/245)
- fixes failing test [`#246`](https://github.com/rokucommunity/rooibos/pull/246)
- Junit test reporter [`#243`](https://github.com/rokucommunity/rooibos/pull/243)
- Chore/doc update [`#244`](https://github.com/rokucommunity/rooibos/pull/244)
- WIP: adds support for expecting on global functions and namespace functions [`#241`](https://github.com/rokucommunity/rooibos/pull/241)
- added docs about rendezvous tracking config flag [`#242`](https://github.com/rokucommunity/rooibos/pull/242)
- fix spelling [`#239`](https://github.com/rokucommunity/rooibos/pull/239)
- fixes docs issue [`#238`](https://github.com/rokucommunity/rooibos/pull/238)
- feat(core): add support for declaring tests as functions. Resolves #235 [`#236`](https://github.com/rokucommunity/rooibos/pull/236)
- Proposed fix for anonymous callback crash [`#234`](https://github.com/rokucommunity/rooibos/pull/234)
- fix: fixes crash when merging groups in a node test [`#233`](https://github.com/rokucommunity/rooibos/pull/233)
- Fix coverage files import [`#232`](https://github.com/rokucommunity/rooibos/pull/232)
- Adds release-it-stuff [`#231`](https://github.com/rokucommunity/rooibos/pull/231)
- docs: adds documentation for code coverage [`#230`](https://github.com/rokucommunity/rooibos/pull/230)
- Fix code coverage [`#209`](https://github.com/rokucommunity/rooibos/pull/209)
- fix(runner): addresses crash on tests-scene [`#229`](https://github.com/rokucommunity/rooibos/pull/229)
- Feat/custom test scene [`#225`](https://github.com/rokucommunity/rooibos/pull/225)
- Fix/compiler issues [`#224`](https://github.com/rokucommunity/rooibos/pull/224)
- Feat/async testing [`#223`](https://github.com/rokucommunity/rooibos/pull/223)
- [FLAG] Adds keepAppOpen flag [`#212`](https://github.com/rokucommunity/rooibos/pull/212)
- Fix build badge and fix readme formatting [`#218`](https://github.com/rokucommunity/rooibos/pull/218)
- Fix CI by NOT excluding package-lock [`#219`](https://github.com/rokucommunity/rooibos/pull/219)
- Fix/dont iteate m or top, dont loop too many times [`#216`](https://github.com/rokucommunity/rooibos/pull/216)
- Fix/crash stagingdir [`#215`](https://github.com/rokucommunity/rooibos/pull/215)
- Renames global timer var for uniqueness [`#211`](https://github.com/rokucommunity/rooibos/pull/211)
- Fix/add mc node support [`#208`](https://github.com/rokucommunity/rooibos/pull/208)
- fixes issue with creating main.brs file that would cause the entire project to go south [`#207`](https://github.com/rokucommunity/rooibos/pull/207)
- support otherFake with expectedInvocations&gt;1 [`#199`](https://github.com/rokucommunity/rooibos/pull/199)
- Fix windows builds [`#205`](https://github.com/rokucommunity/rooibos/pull/205)
- Fix - Remove "createNodefile" call duplicate [`#194`](https://github.com/rokucommunity/rooibos/pull/194)
- Fix/update to bsc 0.59.0 [`#192`](https://github.com/rokucommunity/rooibos/pull/192)
- Make "undent" a prod dependency [`#186`](https://github.com/rokucommunity/rooibos/pull/186)
- fix(asserts): fixes logic error in assertclass [`#179`](https://github.com/rokucommunity/rooibos/pull/179)
- Feat/allow pointers for assert class [`#178`](https://github.com/rokucommunity/rooibos/pull/178)
- fix(stubs): do not update non-mockable objects, needlessly [`#177`](https://github.com/rokucommunity/rooibos/pull/177)
- feature(stubs): rooibos will now automtically convert any object that requires stubbing into a stubbable object [`#176`](https://github.com/rokucommunity/rooibos/pull/176)
- fix(core): uses lifecycle hooks correctly, so as to not transpile files before enums and other bsc plugin tasks have occurred [`#175`](https://github.com/rokucommunity/rooibos/pull/175)
- Fix/fix incorrect empty message [`#173`](https://github.com/rokucommunity/rooibos/pull/173)
- fix(core): fixes incorrect class name equality checks [`#172`](https://github.com/rokucommunity/rooibos/pull/172)
- fix(asserts): improves like,and imrpoves output for types, across the board [`#171`](https://github.com/rokucommunity/rooibos/pull/171)
- Use AstEditor for all transpile modifications [`#159`](https://github.com/rokucommunity/rooibos/pull/159)
- Feat/update to bsc 0.49.0 [`#167`](https://github.com/rokucommunity/rooibos/pull/167)
- adds expectLastCallToThrowError so we can throw errors from fakes [`#166`](https://github.com/rokucommunity/rooibos/pull/166)
- Quality of life fixes [`#162`](https://github.com/rokucommunity/rooibos/pull/162)
- Feature/accept expect once with function param [`#157`](https://github.com/rokucommunity/rooibos/pull/157)
- adds callfunc once method [`#156`](https://github.com/rokucommunity/rooibos/pull/156)
- Update slack link [`#155`](https://github.com/rokucommunity/rooibos/pull/155)
- chore: update to bsc 0.45.3 [`#152`](https://github.com/rokucommunity/rooibos/pull/152)
- fix(node-tests): fixes node tests not running [`#147`](https://github.com/rokucommunity/rooibos/pull/147)
- fix: fixes equals failures [`#144`](https://github.com/rokucommunity/rooibos/pull/144)
- improves stringand float comparisons and assert not invalid message [`#142`](https://github.com/rokucommunity/rooibos/pull/142)
- Feat/add home press flag [`#140`](https://github.com/rokucommunity/rooibos/pull/140)
- Fix/doc improvements [`#139`](https://github.com/rokucommunity/rooibos/pull/139)
- Fix/doc improvements [`#138`](https://github.com/rokucommunity/rooibos/pull/138)
- Feat/adds flag to allow skipping some fields on iterative equals [`#135`](https://github.com/rokucommunity/rooibos/pull/135)
- Clutch of fixes [`#134`](https://github.com/rokucommunity/rooibos/pull/134)
- chore: fix docs [`#132`](https://github.com/rokucommunity/rooibos/pull/132)
- remove travis [`#130`](https://github.com/rokucommunity/rooibos/pull/130)
- chore: update docs [`#131`](https://github.com/rokucommunity/rooibos/pull/131)
- Beta [`#121`](https://github.com/rokucommunity/rooibos/pull/121)
- feat(framework-tests): Improve framework tests by making it a bsc compiled app, so that it servers of an example of how to use rooibos with bsc [`#114`](https://github.com/rokucommunity/rooibos/pull/114)
- Chore/move to new bs compiler [`#106`](https://github.com/rokucommunity/rooibos/pull/106)
- Feature/option to remove test times [`#82`](https://github.com/rokucommunity/rooibos/pull/82)
- add option to not print test times [`#80`](https://github.com/rokucommunity/rooibos/pull/80)
- feat: Increase mocks limit to 25 - it is now possible to create up to 25 mocks for a given test suite. [`#73`](https://github.com/rokucommunity/rooibos/pull/73)
- fixes compatability issues with rooibos cli [`#68`](https://github.com/rokucommunity/rooibos/pull/68)
- Feature/check version [`#66`](https://github.com/rokucommunity/rooibos/pull/66)
- adds legacy support [`#61`](https://github.com/rokucommunity/rooibos/pull/61)
- Feature/move json config [`#54`](https://github.com/rokucommunity/rooibos/pull/54)
- Feature/code coverage [`#46`](https://github.com/rokucommunity/rooibos/pull/46)
- Feature/update to use latest rooibos c [`#41`](https://github.com/rokucommunity/rooibos/pull/41)
- Bugfix/overloaded expects collide on same method name on different objects [`#39`](https://github.com/rokucommunity/rooibos/pull/39)
- Bugfix/minor issues [`#35`](https://github.com/rokucommunity/rooibos/pull/35)
- Feature/multi expect [`#34`](https://github.com/rokucommunity/rooibos/pull/34)
- Bugfix/documentation samples restructuring [`#32`](https://github.com/rokucommunity/rooibos/pull/32)
- Rooibos 2.0.0 [`#26`](https://github.com/rokucommunity/rooibos/pull/26)
- feat(core): add support for declaring tests as functions. Resolves #235 (#236) [`#235`](https://github.com/rokucommunity/rooibos/issues/235)
- fix #45 [`#45`](https://github.com/rokucommunity/rooibos/issues/45)
- fixes #5 checking for test naming collisions needs improvements with Params tests - can lead to vague error messages for params [`#5`](https://github.com/rokucommunity/rooibos/issues/5)
- fixes #13 aftereach not running [`#13`](https://github.com/rokucommunity/rooibos/issues/13)
- fixes #15 [`#15`](https://github.com/rokucommunity/rooibos/issues/15)
- fixes #8 Accept whitespace (carriage return) between annotations and test functions [`#8`](https://github.com/rokucommunity/rooibos/issues/8)
- - fixes #7 - all annotations are now case insensitive [`#7`](https://github.com/rokucommunity/rooibos/issues/7)
- fixes #9 Typo [`#9`](https://github.com/rokucommunity/rooibos/issues/9)
- -remove unused api docs folder [`6af014d`](https://github.com/rokucommunity/rooibos/commit/6af014d8d9352158739d36232e874ca26100b04d)
- Adjust implementation to fit with new proposal [`599e6ce`](https://github.com/rokucommunity/rooibos/commit/599e6ce0e02bd16f5ca6bc06ab16bb2a7ec8d1e2)
- Fixed failed tests and upgraded brighterscript [`ffdc3ca`](https://github.com/rokucommunity/rooibos/commit/ffdc3ca5662af46c6586ff3f072ba2ac05080325)
