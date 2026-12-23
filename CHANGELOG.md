# [3.4.0](https://github.com/xapp-ai/contact-capture-handler/compare/v3.3.0...v3.4.0) (2026-12-23)


### Bug Fixes

* a field's chat question can be read in a browser ([#799](https://github.com/xapp-ai/contact-capture-handler/issues/799)) ([7f1d80c](https://github.com/xapp-ai/contact-capture-handler/commit/7f1d80cb2301d8af439d1b5e18f3666b318463d0))


### Features

* pick one or several choices in chat, with a reply for each ([#798](https://github.com/xapp-ai/contact-capture-handler/issues/798)) ([0b8ec44](https://github.com/xapp-ai/contact-capture-handler/commit/0b8ec44e01d17f27cb4ac88db9aec4b16459c010))
* the form and the chat ask for a field in the business's own words ([#797](https://github.com/xapp-ai/contact-capture-handler/issues/797)) ([eb02baa](https://github.com/xapp-ai/contact-capture-handler/commit/eb02baa40a87f4c34ed3f866fbd9627644ff0190))

# [3.3.0](https://github.com/xapp-ai/contact-capture-handler/compare/v3.2.0...v3.3.0) (2026-12-03)


### Features

* the default booking form names each step in its header ([#786](https://github.com/xapp-ai/contact-capture-handler/issues/786)) ([59a1169](https://github.com/xapp-ai/contact-capture-handler/commit/59a11695a1661d8d67fdb6c76bac2f4faf313e4f))

# [3.2.0](https://github.com/xapp-ai/contact-capture-handler/compare/v3.1.0...v3.2.0) (2026-12-02)


### Features

* the default form carries the refreshed wording and asks for step progress ([#781](https://github.com/xapp-ai/contact-capture-handler/issues/781)) ([0a0a2ac](https://github.com/xapp-ai/contact-capture-handler/commit/0a0a2ac4ff7e4f044179a9b5773f05d3c98c674d))

# [3.1.0](https://github.com/xapp-ai/contact-capture-handler/compare/v3.0.1...v3.1.0) (2026-12-02)


### Features

* tell the form widget when availability comes from the Availability API engine ([#778](https://github.com/xapp-ai/contact-capture-handler/issues/778)) ([edf4f88](https://github.com/xapp-ai/contact-capture-handler/commit/edf4f88fbc91ce9abb05c63f650aa95294e9e6f6)), closes [stentor-api#6961](https://github.com/stentor-api/issues/6961) [#749](https://github.com/xapp-ai/contact-capture-handler/issues/749)

## [3.0.1](https://github.com/xapp-ai/contact-capture-handler/compare/v3.0.0...v3.0.1) (2026-12-02)


### Bug Fixes

* carry the booking page's xaTest flag onto the lead ([#777](https://github.com/xapp-ai/contact-capture-handler/issues/777)) ([7d30d46](https://github.com/xapp-ai/contact-capture-handler/commit/7d30d468f4a3dd4d63d41dc860d5b82e1bdb38ef)), closes [#776](https://github.com/xapp-ai/contact-capture-handler/issues/776)

# [3.0.0](https://github.com/xapp-ai/contact-capture-handler/compare/v2.17.0...v3.0.0) (2026-12-01)


* build!: take sanitize-html 2.18.2 and drop Node 18 ([#773](https://github.com/xapp-ai/contact-capture-handler/issues/773)) ([844fcf1](https://github.com/xapp-ai/contact-capture-handler/commit/844fcf1cf7544f2c12e801dc72c4d2ba44628d64)), closes [#763](https://github.com/xapp-ai/contact-capture-handler/issues/763)


### BREAKING CHANGES

* Node 18 support is dropped. engines.node is now
"^20.19.0 || >=22.12.0".

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

* docs: record the supported Node range and that narrowing it is a major

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

# [2.17.0](https://github.com/xapp-ai/contact-capture-handler/compare/v2.16.0...v2.17.0) (2026-12-01)


### Features

* pass requireSelection through to the ADDRESS form field ([#769](https://github.com/xapp-ai/contact-capture-handler/issues/769)) ([b8c8f05](https://github.com/xapp-ai/contact-capture-handler/commit/b8c8f0517ae4314787fff70db8f88287df669b95)), closes [XappMedia/stentor-api#6496](https://github.com/XappMedia/stentor-api/issues/6496)

# [2.16.0](https://github.com/xapp-ai/contact-capture-handler/compare/v2.15.0...v2.16.0) (2026-11-12)


### Features

* forward gbraid and wbraid click IDs to lead extras ([#758](https://github.com/xapp-ai/contact-capture-handler/issues/758)) ([140b80f](https://github.com/xapp-ai/contact-capture-handler/commit/140b80f2db9ee1c8b63ad77900ee187858969efa)), closes [XappMedia/stentor-api#6645](https://github.com/XappMedia/stentor-api/issues/6645) [#757](https://github.com/xapp-ai/contact-capture-handler/issues/757)

# [2.15.0](https://github.com/xapp-ai/contact-capture-handler/compare/v2.14.0...v2.15.0) (2026-11-10)


### Features

* ask for the job description (MESSAGE) in the default lead capture ([#756](https://github.com/xapp-ai/contact-capture-handler/issues/756)) ([ed75077](https://github.com/xapp-ai/contact-capture-handler/commit/ed75077243c8eab86d76d3433846eb4e4273c2ef)), closes [#755](https://github.com/xapp-ai/contact-capture-handler/issues/755)

# [2.14.0](https://github.com/xapp-ai/contact-capture-handler/compare/v2.13.0...v2.14.0) (2026-11-04)


### Features

* pass the visitor's referrer through to lead extras ([#753](https://github.com/xapp-ai/contact-capture-handler/issues/753)) ([7a1b3cc](https://github.com/xapp-ai/contact-capture-handler/commit/7a1b3ccc68343d99a7de1e1ebbc308438faf0b79)), closes [chat-widget#1827](https://github.com/chat-widget/issues/1827)

# [2.13.0](https://github.com/xapp-ai/contact-capture-handler/compare/v2.12.0...v2.13.0) (2026-11-03)


### Features

* pass the visitor's GA4 ids from chat attributes into lead extras ([#752](https://github.com/xapp-ai/contact-capture-handler/issues/752)) ([b0a3b7e](https://github.com/xapp-ai/contact-capture-handler/commit/b0a3b7e54f34e04c3ff6178bf7fe40369e02cf84))

# [2.12.0](https://github.com/xapp-ai/contact-capture-handler/compare/v2.11.0...v2.12.0) (2026-11-01)


### Features

* hold back the next business day's morning for after-hours leads ([#750](https://github.com/xapp-ai/contact-capture-handler/issues/750)) ([3390642](https://github.com/xapp-ai/contact-capture-handler/commit/3390642902cede02800f292e317bed3cd0d9c264)), closes [#749](https://github.com/xapp-ai/contact-capture-handler/issues/749)

# [2.11.0](https://github.com/xapp-ai/contact-capture-handler/compare/v2.10.0...v2.11.0) (2026-10-21)


### Features

* send live CRM time slots and schedulingDisabled to the form widget ([#742](https://github.com/xapp-ai/contact-capture-handler/issues/742)) ([eb920d8](https://github.com/xapp-ai/contact-capture-handler/commit/eb920d85a19deed046231d701dc3e0ab23c0240e)), closes [#741](https://github.com/xapp-ai/contact-capture-handler/issues/741)

# [2.10.0](https://github.com/xapp-ai/contact-capture-handler/compare/v2.9.0...v2.10.0) (2026-10-01)


### Features

* pass visitor contact to getAvailability and refetch on location ([#728](https://github.com/xapp-ai/contact-capture-handler/issues/728)) ([186f981](https://github.com/xapp-ai/contact-capture-handler/commit/186f98177afb3ab38fbd9bb90db454ff3a4c13ff)), closes [#727](https://github.com/xapp-ai/contact-capture-handler/issues/727)

# [2.9.0](https://github.com/xapp-ai/contact-capture-handler/compare/v2.8.0...v2.9.0) (2026-09-24)


### Features

* land no-match homeowners on a request-received step, and record the posted trade ([#722](https://github.com/xapp-ai/contact-capture-handler/issues/722)) ([dd62c83](https://github.com/xapp-ai/contact-capture-handler/commit/dd62c8356e9e958f81e87af4ba973f2520179b59))

# [2.8.0](https://github.com/xapp-ai/contact-capture-handler/compare/v2.7.3...v2.8.0) (2026-09-23)


### Features

* send CostGuide the canonical trade for the category ([#720](https://github.com/xapp-ai/contact-capture-handler/issues/720)) ([9ecef03](https://github.com/xapp-ai/contact-capture-handler/commit/9ecef03964f8ca92cb024a1ea159639c8fe02b8e))

## [2.7.3](https://github.com/xapp-ai/contact-capture-handler/compare/v2.7.2...v2.7.3) (2026-09-22)


### Bug Fixes

* force CostGuide to show the lead-buyer consent box ([#719](https://github.com/xapp-ai/contact-capture-handler/issues/719)) ([64c2d7b](https://github.com/xapp-ai/contact-capture-handler/commit/64c2d7ba01bbe893a0b3cf87daeb96dac9cac758))

## [2.7.2](https://github.com/xapp-ai/contact-capture-handler/compare/v2.7.1...v2.7.2) (2026-09-20)


### Bug Fixes

* keep the visitor's details in the handoff when no trade resolves ([#715](https://github.com/xapp-ai/contact-capture-handler/issues/715)) ([d5ea053](https://github.com/xapp-ai/contact-capture-handler/commit/d5ea05350655f2db9ca2761b1bb552914274b829))

## [2.7.1](https://github.com/xapp-ai/contact-capture-handler/compare/v2.7.0...v2.7.1) (2026-08-28)


### Bug Fixes

* take the zip from the end of an address, not the first five digits ([#707](https://github.com/xapp-ai/contact-capture-handler/issues/707)) ([e6b26bc](https://github.com/xapp-ai/contact-capture-handler/commit/e6b26bc971277035e837b2e3c9d71130c008d93c))

# [2.7.0](https://github.com/xapp-ai/contact-capture-handler/compare/v2.6.0...v2.7.0) (2026-08-28)


### Features

* omit the handoff when no listed trade fits, instead of defaulting ([#706](https://github.com/xapp-ai/contact-capture-handler/issues/706)) ([d400057](https://github.com/xapp-ai/contact-capture-handler/commit/d400057b50655b2cadb2c1a69910462997debfb0))

# [2.6.0](https://github.com/xapp-ai/contact-capture-handler/compare/v2.5.0...v2.6.0) (2026-08-20)


### Features

* classify the CostGuide trade with an LLM instead of a hand-kept map ([#703](https://github.com/xapp-ai/contact-capture-handler/issues/703)) ([88caba8](https://github.com/xapp-ai/contact-capture-handler/commit/88caba8e85be1a48d60e3c442bd241fd333b2739)), closes [stentor-core#5328](https://github.com/stentor-core/issues/5328) [xapp-ai/contact-capture-handler#695](https://github.com/xapp-ai/contact-capture-handler/issues/695)

# [2.5.0](https://github.com/xapp-ai/contact-capture-handler/compare/v2.4.4...v2.5.0) (2026-08-19)


### Features

* emit DATETIME field when a preferred-time schedule is configured ([#701](https://github.com/xapp-ai/contact-capture-handler/issues/701)) ([7cacd6e](https://github.com/xapp-ai/contact-capture-handler/commit/7cacd6e94e821ede41a3e44095d656212d32dbf3)), closes [#700](https://github.com/xapp-ai/contact-capture-handler/issues/700)

## [2.4.4](https://github.com/xapp-ai/contact-capture-handler/compare/v2.4.3...v2.4.4) (2026-08-06)


### Bug Fixes

* **ci:** pass workflow expressions through env to stop shell injection ([#689](https://github.com/xapp-ai/contact-capture-handler/issues/689)) ([0ca8536](https://github.com/xapp-ai/contact-capture-handler/commit/0ca8536a5a4ed7e76c36de5ece6c8144fc4ed2f6))

## [2.4.3](https://github.com/xapp-ai/contact-capture-handler/compare/v2.4.2...v2.4.3) (2026-08-06)


### Bug Fixes

* carry the form submission's extras through to the lead ([#688](https://github.com/xapp-ai/contact-capture-handler/issues/688)) ([04b64e7](https://github.com/xapp-ai/contact-capture-handler/commit/04b64e77ab2e855430929b86cbfb68e093e757db)), closes [XappMedia/chat-widget#1540](https://github.com/XappMedia/chat-widget/issues/1540) [#5703](https://github.com/xapp-ai/contact-capture-handler/issues/5703) [#5704](https://github.com/xapp-ai/contact-capture-handler/issues/5704) [#687](https://github.com/xapp-ai/contact-capture-handler/issues/687)

## [2.4.2](https://github.com/xapp-ai/contact-capture-handler/compare/v2.4.1...v2.4.2) (2026-08-05)


### Bug Fixes

* **ci:** grant contents:read so auto-pr can check out the repo ([#685](https://github.com/xapp-ai/contact-capture-handler/issues/685)) ([fbba88b](https://github.com/xapp-ai/contact-capture-handler/commit/fbba88b77bbeb5eecfb3439b693ff2d18d2808c0))

## [2.4.1](https://github.com/xapp-ai/contact-capture-handler/compare/v2.4.0...v2.4.1) (2026-08-05)


### Bug Fixes

* **ci:** trigger auto-pr on edited comments, not just created ([#684](https://github.com/xapp-ai/contact-capture-handler/issues/684)) ([f6126f8](https://github.com/xapp-ai/contact-capture-handler/commit/f6126f87a969d9596e1beed7c1c229e01abcbde0))

# [2.4.0](https://github.com/xapp-ai/contact-capture-handler/compare/v2.3.1...v2.4.0) (2026-08-05)


### Features

* always send source "thankyoupage" in the CostGuide handoff config ([#681](https://github.com/xapp-ai/contact-capture-handler/issues/681)) ([a585499](https://github.com/xapp-ai/contact-capture-handler/commit/a585499fd1c51540fe80e3f3102526d725c57279))

## [2.3.1](https://github.com/xapp-ai/contact-capture-handler/compare/v2.3.0...v2.3.1) (2026-08-05)


### Bug Fixes

* **ci:** make autonomous [@claude](https://github.com/claude) workflows parseable and efficient ([#682](https://github.com/xapp-ai/contact-capture-handler/issues/682)) ([68b7d5d](https://github.com/xapp-ai/contact-capture-handler/commit/68b7d5d92d6db10e77ce139684b9bba526ef7994))

# [2.3.0](https://github.com/xapp-ai/contact-capture-handler/compare/v2.2.0...v2.3.0) (2026-08-04)


### Features

* preview the next step in the default form's Next button ([#680](https://github.com/xapp-ai/contact-capture-handler/issues/680)) ([030916a](https://github.com/xapp-ai/contact-capture-handler/commit/030916aeed671da51ad3a1798470b9d244e9e47e)), closes [#679](https://github.com/xapp-ai/contact-capture-handler/issues/679)

# [2.2.0](https://github.com/xapp-ai/contact-capture-handler/compare/v2.1.1...v2.2.0) (2026-08-04)


### Features

* external booking handoff (config, handoff step, CostGuide payload) ([#678](https://github.com/xapp-ai/contact-capture-handler/issues/678)) ([c93fd5d](https://github.com/xapp-ai/contact-capture-handler/commit/c93fd5d90e20491ac330182c4305375051c6fc9f)), closes [#671](https://github.com/xapp-ai/contact-capture-handler/issues/671)

## [2.1.1](https://github.com/xapp-ai/contact-capture-handler/compare/v2.1.0...v2.1.1) (2026-08-03)


### Bug Fixes

* Add Claude autonomous workflows ([#673](https://github.com/xapp-ai/contact-capture-handler/issues/673)) ([8722cde](https://github.com/xapp-ai/contact-capture-handler/commit/8722cdeeefd2044a9f396212da7fd44ef9e5904f))

# [2.1.0](https://github.com/xapp-ai/contact-capture-handler/compare/v2.0.0...v2.1.0) (2026-07-15)


### Features

* **availability:** pass widget availability settings into getJobType; carry forced class on the lead ([#665](https://github.com/xapp-ai/contact-capture-handler/issues/665)) ([ee3d4c6](https://github.com/xapp-ai/contact-capture-handler/commit/ee3d4c653029d4a16f9126bfe7966e779f195ebb)), closes [#663](https://github.com/xapp-ai/contact-capture-handler/issues/663)

# [2.0.0](https://github.com/xapp-ai/contact-capture-handler/compare/v1.22.4...v2.0.0) (2026-06-08)


* feat!: hide First Available Date chip by default, add showFirstAvailableDay alias ([#656](https://github.com/xapp-ai/contact-capture-handler/issues/656)) ([021018a](https://github.com/xapp-ai/contact-capture-handler/commit/021018aa4f833221d6dc3f56dfbe757d692028cc))


### BREAKING CHANGES

* The default behavior of the 'First Available Date' chip
is flipped. Handlers that previously omitted turnOffFirstAvailableDay
relied on the chip being shown; the chip is now hidden by default.
Handlers that need the chip must opt in with either
showFirstAvailableDay: true or turnOffFirstAvailableDay: false.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>

## [1.22.4](https://github.com/xapp-ai/contact-capture-handler/compare/v1.22.3...v1.22.4) (2026-06-01)


### Bug Fixes

* guard form-widget strategy against missing capture/availability ([#654](https://github.com/xapp-ai/contact-capture-handler/issues/654)) ([5a3192e](https://github.com/xapp-ai/contact-capture-handler/commit/5a3192e77ad4ba37bd4f727c864c449309c71e78))

## [1.22.3](https://github.com/xapp-ai/contact-capture-handler/compare/v1.22.2...v1.22.3) (2026-05-28)


### Bug Fixes

* update mapsBaseUrl to api.xapp.ai ([#653](https://github.com/xapp-ai/contact-capture-handler/issues/653)) ([a7e718f](https://github.com/xapp-ai/contact-capture-handler/commit/a7e718fc1584c293719951f6ae246f02e5363f4e))

## [1.22.2](https://github.com/xapp-ai/contact-capture-handler/compare/v1.22.1...v1.22.2) (2026-05-18)


### Bug Fixes

* always show preferred time step when all services require a date ([#650](https://github.com/xapp-ai/contact-capture-handler/issues/650)) ([317d02e](https://github.com/xapp-ai/contact-capture-handler/commit/317d02e4b1ad8cc0768d368f57f9a50209066a57))

## [1.22.1](https://github.com/xapp-ai/contact-capture-handler/compare/v1.22.0...v1.22.1) (2026-05-09)


### Bug Fixes

* Support COMPANY/ORGANIZATION types and type-based matching in form fields ([#647](https://github.com/xapp-ai/contact-capture-handler/issues/647)) ([0ac0b35](https://github.com/xapp-ai/contact-capture-handler/commit/0ac0b3548cfc0b3af23e506e24ed9f9cda96374f))

# [1.22.0](https://github.com/xapp-ai/contact-capture-handler/compare/v1.21.1...v1.22.0) (2026-04-30)


### Features

* pass TrustedForm cert URL through as an extra ([#644](https://github.com/xapp-ai/contact-capture-handler/issues/644)) ([3fcc2e2](https://github.com/xapp-ai/contact-capture-handler/commit/3fcc2e2e33f5e9d25b08714740c71dd8533b270a)), closes [#643](https://github.com/xapp-ai/contact-capture-handler/issues/643)

## [1.21.1](https://github.com/xapp-ai/contact-capture-handler/compare/v1.21.0...v1.21.1) (2026-04-28)


### Bug Fixes

* Apply mandatoryGroup to phone/email from capture.data ([#642](https://github.com/xapp-ai/contact-capture-handler/issues/642)) ([bc4df27](https://github.com/xapp-ai/contact-capture-handler/commit/bc4df27d9b1fba7016ebbb82214ad6d9d238008f))

# [1.21.0](https://github.com/xapp-ai/contact-capture-handler/compare/v1.20.0...v1.21.0) (2026-04-23)


### Features

* Export DEFAULT_PREFERRED_TIME_ITEMS constant ([#640](https://github.com/xapp-ai/contact-capture-handler/issues/640)) ([7cbfe06](https://github.com/xapp-ai/contact-capture-handler/commit/7cbfe06eb88b37d6f8d68e7a681bfa4d28919ee0))

# [1.20.0](https://github.com/xapp-ai/contact-capture-handler/compare/v1.19.1...v1.20.0) (2026-01-20)


### Features

* Add configurable messageMaxLength with 1500 default ([#631](https://github.com/xapp-ai/contact-capture-handler/issues/631)) ([f39d54c](https://github.com/xapp-ai/contact-capture-handler/commit/f39d54ccc7c119df485b9b161c693a9b05315d72))

## [1.19.1](https://github.com/xapp-ai/contact-capture-handler/compare/v1.19.0...v1.19.1) (2026-01-16)


### Bug Fixes

* Exit capture flow on subsequent turns after user refuses contact info ([#629](https://github.com/xapp-ai/contact-capture-handler/issues/629)) ([1a1ac89](https://github.com/xapp-ai/contact-capture-handler/commit/1a1ac89bcbed362deeb1f20c43876a4bee4be5b4))

# [1.19.0](https://github.com/xapp-ai/contact-capture-handler/compare/v1.18.0...v1.19.0) (2026-01-16)


### Features

* Integrate X-NLU CONTACT_VALIDATION for intelligent lead capture ([#628](https://github.com/xapp-ai/contact-capture-handler/issues/628)) ([eecb5cf](https://github.com/xapp-ai/contact-capture-handler/commit/eecb5cfd8643abc91c3d196d92be0bb325e62386))

# [1.18.0](https://github.com/xapp-ai/contact-capture-handler/compare/v1.17.1...v1.18.0) (2026-01-09)


### Features

* Support first_name and last_name fields in form strategy ([#624](https://github.com/xapp-ai/contact-capture-handler/issues/624)) ([3784c17](https://github.com/xapp-ai/contact-capture-handler/commit/3784c1757ef44f4d8b179db8c63b1aaa2f8a44fa))

## [1.17.1](https://github.com/xapp-ai/contact-capture-handler/compare/v1.17.0...v1.17.1) (2025-12-18)


### Bug Fixes

* Add maxLength to dropdown field for freeform input ([#622](https://github.com/xapp-ai/contact-capture-handler/issues/622)) ([c99aab6](https://github.com/xapp-ai/contact-capture-handler/commit/c99aab634745bb505de669d4abbacaba06a64ae2))

# [1.17.0](https://github.com/xapp-ai/contact-capture-handler/compare/v1.16.1...v1.17.0) (2025-12-17)


### Features

* Add changelog and version commit after release ([#620](https://github.com/xapp-ai/contact-capture-handler/issues/620)) ([ac83e4c](https://github.com/xapp-ai/contact-capture-handler/commit/ac83e4c87c1ae13e02a42798226432ad87896479))

## [1.15.7](https://github.com/xapp-ai/contact-capture-handler/compare/v1.15.6...v1.15.7) (2025-12-03)


### Bug Fixes

* Malformed Acceptance/ No Data Array ([#610](https://github.com/xapp-ai/contact-capture-handler/issues/610)) ([c8597f8](https://github.com/xapp-ai/contact-capture-handler/commit/c8597f80388ccf2f7d7ef65c2ed612378668c4fe))

## [1.15.6](https://github.com/xapp-ai/contact-capture-handler/compare/v1.15.5...v1.15.6) (2025-11-17)


### Bug Fixes

* Lack of Active key should be Not Active ([#604](https://github.com/xapp-ai/contact-capture-handler/issues/604)) ([fb26b22](https://github.com/xapp-ai/contact-capture-handler/commit/fb26b22d6183632ef274ece4f302d3503625ef90))

## [1.15.5](https://github.com/xapp-ai/contact-capture-handler/compare/v1.15.4...v1.15.5) (2025-11-14)


### Bug Fixes

* preferred time notification ([#602](https://github.com/xapp-ai/contact-capture-handler/issues/602)) ([75e94e2](https://github.com/xapp-ai/contact-capture-handler/commit/75e94e2cd318ec172b3e183af496f75df856261f))

## [1.15.4](https://github.com/xapp-ai/contact-capture-handler/compare/v1.15.3...v1.15.4) (2025-11-07)


### Bug Fixes

* Update for ZIP CODE Validation ([#597](https://github.com/xapp-ai/contact-capture-handler/issues/597)) ([a352bed](https://github.com/xapp-ai/contact-capture-handler/commit/a352bed6a18cf1e4cbdc614eefe04800f2cd2127))

## [1.15.3](https://github.com/xapp-ai/contact-capture-handler/compare/v1.15.2...v1.15.3) (2025-10-27)


### Bug Fixes

* Reverting Formatting on help_type from previous version ([#592](https://github.com/xapp-ai/contact-capture-handler/issues/592)) ([6417a03](https://github.com/xapp-ai/contact-capture-handler/commit/6417a0344a3be5d9b7b623d8b43590a9e225dcc3))

## [1.15.2](https://github.com/xapp-ai/contact-capture-handler/compare/v1.15.1...v1.15.2) (2025-10-27)


### Bug Fixes

* Typo([#589](https://github.com/xapp-ai/contact-capture-handler/issues/589)) ([ec3b2f3](https://github.com/xapp-ai/contact-capture-handler/commit/ec3b2f3a24df93ad84d73a78fabf63a40dd1523d))

## [1.15.1](https://github.com/xapp-ai/contact-capture-handler/compare/v1.15.0...v1.15.1) (2025-10-23)


### Bug Fixes

* Updating passthrough to extras from attributes ([#585](https://github.com/xapp-ai/contact-capture-handler/issues/585)) ([7171063](https://github.com/xapp-ai/contact-capture-handler/commit/7171063133a4e3d825311a9788e93f28414e7fed))

# [1.15.0](https://github.com/xapp-ai/contact-capture-handler/compare/v1.14.1...v1.15.0) (2025-10-22)


### Features

* Modify First Page of Form ([#584](https://github.com/xapp-ai/contact-capture-handler/issues/584)) ([8781ee7](https://github.com/xapp-ai/contact-capture-handler/commit/8781ee7647d89f753cbc1f69ceeeb5705566bf6e))

## [1.14.1](https://github.com/xapp-ai/contact-capture-handler/compare/v1.14.0...v1.14.1) (2025-10-15)


### Bug Fixes

* Default Updates & Form Settings ([#580](https://github.com/xapp-ai/contact-capture-handler/issues/580)) ([9a047cd](https://github.com/xapp-ai/contact-capture-handler/commit/9a047cd99b22157abbe29637977f25a9519bec03))

# [1.14.0](https://github.com/xapp-ai/contact-capture-handler/compare/v1.13.5...v1.14.0) (2025-09-09)


### Features

* Disclaimer Support on Default Form ([#564](https://github.com/xapp-ai/contact-capture-handler/issues/564)) ([ea78903](https://github.com/xapp-ai/contact-capture-handler/commit/ea78903794a19df5dd8569d333cff051e007c2ae))

## [1.13.5](https://github.com/xapp-ai/contact-capture-handler/compare/v1.13.4...v1.13.5) (2025-08-26)


### Bug Fixes

* Selection Field Type Support in the Form ([#559](https://github.com/xapp-ai/contact-capture-handler/issues/559)) ([f2a95de](https://github.com/xapp-ai/contact-capture-handler/commit/f2a95def8690e6beb7f1ceae657154570f804af3))

## [1.13.4](https://github.com/xapp-ai/contact-capture-handler/compare/v1.13.3...v1.13.4) (2025-06-26)


### Bug Fixes

* Style Tweaks to Outside Service Area Message ([#538](https://github.com/xapp-ai/contact-capture-handler/issues/538)) ([a8c8014](https://github.com/xapp-ai/contact-capture-handler/commit/a8c8014dbafa08defbf227948699daf25e5c8b08))

## [1.13.3](https://github.com/xapp-ai/contact-capture-handler/compare/v1.13.2...v1.13.3) (2025-06-26)


### Bug Fixes

* Support for Service Area Zip Code Whitelisting ([#537](https://github.com/xapp-ai/contact-capture-handler/issues/537)) ([ccb5f73](https://github.com/xapp-ai/contact-capture-handler/commit/ccb5f732c188f596e3331e9001226de0f5bc509a))

## [1.13.2](https://github.com/xapp-ai/contact-capture-handler/compare/v1.13.1...v1.13.2) (2025-05-08)


### Bug Fixes

* Bug when no service options require a date ([#526](https://github.com/xapp-ai/contact-capture-handler/issues/526)) ([4cade78](https://github.com/xapp-ai/contact-capture-handler/commit/4cade780e1d08005666d6200e9c18e0f5c941317))

## [1.13.1](https://github.com/xapp-ai/contact-capture-handler/compare/v1.13.0...v1.13.1) (2025-04-30)


### Bug Fixes

* No More Default Contact Us ([#523](https://github.com/xapp-ai/contact-capture-handler/issues/523)) ([14c2f68](https://github.com/xapp-ai/contact-capture-handler/commit/14c2f687c512af4937978de77e41afda53f985f7))

# [1.13.0](https://github.com/xapp-ai/contact-capture-handler/compare/v1.12.3...v1.13.0) (2025-04-25)


### Features

* Ability to Override Title ([#518](https://github.com/xapp-ai/contact-capture-handler/issues/518)) ([9fd9dca](https://github.com/xapp-ai/contact-capture-handler/commit/9fd9dca3ec5aa8c8a521ea3cffea9e625ad056d8))

## [1.12.3](https://github.com/xapp-ai/contact-capture-handler/compare/v1.12.2...v1.12.3) (2025-04-18)


### Bug Fixes

* Override Title Ability ([#516](https://github.com/xapp-ai/contact-capture-handler/issues/516)) ([234596b](https://github.com/xapp-ai/contact-capture-handler/commit/234596badfc198c34936e558c18caa6f0d4233e0))

## [1.12.2](https://github.com/xapp-ai/contact-capture-handler/compare/v1.12.1...v1.12.2) (2025-03-06)


### Bug Fixes

* Use DefaultBusyDays if Available ([#509](https://github.com/xapp-ai/contact-capture-handler/issues/509)) ([e58bdb7](https://github.com/xapp-ai/contact-capture-handler/commit/e58bdb70f7f5802553bd01f66450216512e0eebe))

## [1.12.1](https://github.com/xapp-ai/contact-capture-handler/compare/v1.12.0...v1.12.1) (2025-01-08)


### Bug Fixes

* Make sure we send expecting_address context ([#492](https://github.com/xapp-ai/contact-capture-handler/issues/492)) ([e736fd8](https://github.com/xapp-ai/contact-capture-handler/commit/e736fd8d72e52706780127410ccd662c08b4cb99))

# [1.12.0](https://github.com/xapp-ai/contact-capture-handler/compare/v1.11.15...v1.12.0) (2024-12-11)


### Features

* Support for Default Responses ([#485](https://github.com/xapp-ai/contact-capture-handler/issues/485)) ([6800f1e](https://github.com/xapp-ai/contact-capture-handler/commit/6800f1e5cad95c1217510103c525daf60a6271ee))

## [1.11.15](https://github.com/xapp-ai/contact-capture-handler/compare/v1.11.14...v1.11.15) (2024-11-21)


### Bug Fixes

* Ensure Required Fields ([#475](https://github.com/xapp-ai/contact-capture-handler/issues/475)) ([8935ed8](https://github.com/xapp-ai/contact-capture-handler/commit/8935ed89a906de2d5e614dfce3581fcd0aaac334))

## [1.11.14](https://github.com/xapp-ai/contact-capture-handler/compare/v1.11.13...v1.11.14) (2024-11-21)


### Bug Fixes

* update dependency @xapp/question-answering-handler to v2.5.16 ([#472](https://github.com/xapp-ai/contact-capture-handler/issues/472)) ([381a602](https://github.com/xapp-ai/contact-capture-handler/commit/381a602c2ced24e0eb3b144bdbb3196259707474))

## [1.11.13](https://github.com/xapp-ai/contact-capture-handler/compare/v1.11.12...v1.11.13) (2024-11-20)


### Bug Fixes

* Attempts to fix an error we see where lead data exists but we get an intent request (not channel action request) ([#469](https://github.com/xapp-ai/contact-capture-handler/issues/469)) ([5424871](https://github.com/xapp-ai/contact-capture-handler/commit/542487146a6a61a65e900a68e869da1d6ff41cf2))

## [1.11.12](https://github.com/xapp-ai/contact-capture-handler/compare/v1.11.11...v1.11.12) (2024-11-15)


### Bug Fixes

* Make sure we always ask for Name ([#467](https://github.com/xapp-ai/contact-capture-handler/issues/467)) ([d58d671](https://github.com/xapp-ai/contact-capture-handler/commit/d58d6719f1f84fdb79f7153bfd371af421ed5fcc))

## [1.11.11](https://github.com/xapp-ai/contact-capture-handler/compare/v1.11.10...v1.11.11) (2024-11-07)


### Bug Fixes

* Update dependencies ([#465](https://github.com/xapp-ai/contact-capture-handler/issues/465)) ([53777eb](https://github.com/xapp-ai/contact-capture-handler/commit/53777ebca1ecaa54a6aa5b7c5369797738f674a2))

## [1.11.10](https://github.com/xapp-ai/contact-capture-handler/compare/v1.11.9...v1.11.10) (2024-11-07)


### Bug Fixes

* Account for undefined suggested job type ([#464](https://github.com/xapp-ai/contact-capture-handler/issues/464)) ([bd93026](https://github.com/xapp-ai/contact-capture-handler/commit/bd93026d90c89dd932dcfd7a43e268546ff17597))

## [1.11.9](https://github.com/xapp-ai/contact-capture-handler/compare/v1.11.8...v1.11.9) (2024-10-04)


### Bug Fixes

* Remove stentor in favor of individual packages([#450](https://github.com/xapp-ai/contact-capture-handler/issues/450)) ([9412c1c](https://github.com/xapp-ai/contact-capture-handler/commit/9412c1c380fe764f6c2a8333bc983e5867fddb4f))

## [1.11.8](https://github.com/xapp-ai/contact-capture-handler/compare/v1.11.7...v1.11.8) (2024-10-03)


### Bug Fixes

* Export Form Fallback Function ([#447](https://github.com/xapp-ai/contact-capture-handler/issues/447)) ([c713e2f](https://github.com/xapp-ai/contact-capture-handler/commit/c713e2f3d38bfbac7ea40a74351fe5cf19ab60e1))

## [1.11.7](https://github.com/xapp-ai/contact-capture-handler/compare/v1.11.6...v1.11.7) (2024-09-18)


### Bug Fixes

* Pass through Busy Days ([#443](https://github.com/xapp-ai/contact-capture-handler/issues/443)) ([fbb5628](https://github.com/xapp-ai/contact-capture-handler/commit/fbb5628950e6d12c85b14b5700dc126b6314234c))

## [1.11.6](https://github.com/xapp-ai/contact-capture-handler/compare/v1.11.5...v1.11.6) (2024-09-10)


### Bug Fixes

* Configuration options on Services & Fields ([#439](https://github.com/xapp-ai/contact-capture-handler/issues/439)) ([404399f](https://github.com/xapp-ai/contact-capture-handler/commit/404399f70638bf6da558df20d82988fd81f9444c))

## [1.11.5](https://github.com/xapp-ai/contact-capture-handler/compare/v1.11.4...v1.11.5) (2024-08-19)


### Bug Fixes

* **deps:** update dependency @xapp/question-answering-handler to v2.5.12 ([#431](https://github.com/xapp-ai/contact-capture-handler/issues/431)) ([ce19a4e](https://github.com/xapp-ai/contact-capture-handler/commit/ce19a4ef8aa2efc986dc38e6b6f689fb2278f871))

## [1.11.4](https://github.com/xapp-ai/contact-capture-handler/compare/v1.11.3...v1.11.4) (2024-08-16)


### Bug Fixes

* Support for enablePreferredTime ([#430](https://github.com/xapp-ai/contact-capture-handler/issues/430)) ([e24a64b](https://github.com/xapp-ai/contact-capture-handler/commit/e24a64b270ea1c466d27b86e5736e08a6a199f72))

## [1.11.3](https://github.com/xapp-ai/contact-capture-handler/compare/v1.11.2...v1.11.3) (2024-08-07)


### Bug Fixes

* return form ([d7b68fe](https://github.com/xapp-ai/contact-capture-handler/commit/d7b68fe5a9b957ac5869836be221450e4402d432))

## [1.11.2](https://github.com/xapp-ai/contact-capture-handler/compare/v1.11.1...v1.11.2) (2024-08-06)


### Bug Fixes

* Flipped logic for enableFormScheduling ([#424](https://github.com/xapp-ai/contact-capture-handler/issues/424)) ([00b1af3](https://github.com/xapp-ai/contact-capture-handler/commit/00b1af3d8c7d15b915c62956efee551c540a3e20))

## [1.11.1](https://github.com/xapp-ai/contact-capture-handler/compare/v1.11.0...v1.11.1) (2024-08-06)


### Bug Fixes

* update dependency chai to v4.5.0 ([#415](https://github.com/xapp-ai/contact-capture-handler/issues/415)) ([2514d9f](https://github.com/xapp-ai/contact-capture-handler/commit/2514d9fe80ebeb70add6203c43f0afe7f308307e))

# [1.11.0](https://github.com/xapp-ai/contact-capture-handler/compare/v1.10.1...v1.11.0) (2024-07-25)


### Features

* Enable Preferred Time on Reserve with Google ([#414](https://github.com/xapp-ai/contact-capture-handler/issues/414)) ([fb6e739](https://github.com/xapp-ai/contact-capture-handler/commit/fb6e73944a2543e57fb01eadb7eaafb0b61cb07c))

## [1.10.1](https://github.com/xapp-ai/contact-capture-handler/compare/v1.10.0...v1.10.1) (2024-07-16)


### Bug Fixes

* Only return default form at first request to allow lead capture to complete ([#407](https://github.com/xapp-ai/contact-capture-handler/issues/407)) ([8673d84](https://github.com/xapp-ai/contact-capture-handler/commit/8673d848fbf8006c714512d29d782124eed95f24))

# [1.10.0](https://github.com/xapp-ai/contact-capture-handler/compare/v1.9.5...v1.10.0) (2024-07-16)


### Features

* Appending Google Action Tracking to Extras ([#406](https://github.com/xapp-ai/contact-capture-handler/issues/406)) ([65183d3](https://github.com/xapp-ai/contact-capture-handler/commit/65183d32bd95a42a965dc359f763eea16d819198))

## [1.9.5](https://github.com/xapp-ai/contact-capture-handler/compare/v1.9.4...v1.9.5) (2024-07-01)


### Bug Fixes

* update dependency mocha to v10.5.2 ([#396](https://github.com/xapp-ai/contact-capture-handler/issues/396)) ([9931c17](https://github.com/xapp-ai/contact-capture-handler/commit/9931c17b011247f8793315eea9a61afdcf4dcf93))

## [1.9.4](https://github.com/xapp-ai/contact-capture-handler/compare/v1.9.3...v1.9.4) (2024-06-26)


### Bug Fixes

* Lower Default Lines to 3 (from 6) on non-scheduling Form ([#394](https://github.com/xapp-ai/contact-capture-handler/issues/394)) ([48b0d74](https://github.com/xapp-ai/contact-capture-handler/commit/48b0d74cdc78aef7325c757f48ff970511e839bb))

## [1.9.3](https://github.com/xapp-ai/contact-capture-handler/compare/v1.9.2...v1.9.3) (2024-06-15)


### Bug Fixes

* Clear off follow up question on aside response ([#385](https://github.com/xapp-ai/contact-capture-handler/issues/385)) ([06df368](https://github.com/xapp-ai/contact-capture-handler/commit/06df368063cfcbc28abe59c7c84854023c763c33))

## [1.9.2](https://github.com/xapp-ai/contact-capture-handler/compare/v1.9.1...v1.9.2) (2024-06-14)


### Bug Fixes

* Support for environment variable on useChatResponse([#383](https://github.com/xapp-ai/contact-capture-handler/issues/383)) ([b247289](https://github.com/xapp-ai/contact-capture-handler/commit/b247289b3c63f305a762e39e8f73e7d116196f15))

## [1.9.1](https://github.com/xapp-ai/contact-capture-handler/compare/v1.9.0...v1.9.1) (2024-06-12)


### Bug Fixes

* Clear aside after use ([#379](https://github.com/xapp-ai/contact-capture-handler/issues/379)) ([26a8941](https://github.com/xapp-ai/contact-capture-handler/commit/26a8941f46ab2fe1a25da21db09f95bec59783ca))

# [1.9.0](https://github.com/xapp-ai/contact-capture-handler/compare/v1.8.1...v1.9.0) (2024-06-11)


### Features

* Support for new XNLU 2.0.2 Features ([#376](https://github.com/xapp-ai/contact-capture-handler/issues/376)) ([5886e69](https://github.com/xapp-ai/contact-capture-handler/commit/5886e69a1ce1e79d688ec7081bd76390d1e95354))

## [1.8.1](https://github.com/xapp-ai/contact-capture-handler/compare/v1.8.0...v1.8.1) (2024-06-03)


### Bug Fixes

* Added class to jobType ([#369](https://github.com/xapp-ai/contact-capture-handler/issues/369)) ([78bf282](https://github.com/xapp-ai/contact-capture-handler/commit/78bf2822af77de3c5d4082774c2b96e0979732c8))

# [1.8.0](https://github.com/xapp-ai/contact-capture-handler/compare/v1.7.0...v1.8.0) (2024-05-28)


### Features

* Availability Support on Form Widget Channel ([#366](https://github.com/xapp-ai/contact-capture-handler/issues/366)) ([f0e761f](https://github.com/xapp-ai/contact-capture-handler/commit/f0e761fe8f07fa9611bab5f10ba1ea667a564091))

# [1.7.0](https://github.com/xapp-ai/contact-capture-handler/compare/v1.6.7...v1.7.0) (2024-05-21)


### Features

* Adds Contact Us Only Fallback when enableFormScheduling is not set to true ([#365](https://github.com/xapp-ai/contact-capture-handler/issues/365)) ([8dc3601](https://github.com/xapp-ai/contact-capture-handler/commit/8dc3601c47b0e16152bef1914bfe766ac657741f))

## [1.6.7](https://github.com/xapp-ai/contact-capture-handler/compare/v1.6.6...v1.6.7) (2024-05-15)


### Bug Fixes

* update stentor to v1.59.48 ([#360](https://github.com/xapp-ai/contact-capture-handler/issues/360)) ([18b14e1](https://github.com/xapp-ai/contact-capture-handler/commit/18b14e17b63977b286047fb43dfda2803ef7b6ac))

## [1.6.6](https://github.com/xapp-ai/contact-capture-handler/compare/v1.6.5...v1.6.6) (2024-05-09)


### Bug Fixes

* update stentor to v1.59.45 ([#354](https://github.com/xapp-ai/contact-capture-handler/issues/354)) ([e890c76](https://github.com/xapp-ai/contact-capture-handler/commit/e890c76e0704a0b8ee5286e7aa4bc0e9b7d44d08))

## [1.6.5](https://github.com/xapp-ai/contact-capture-handler/compare/v1.6.4...v1.6.5) (2024-04-17)


### Bug Fixes

* GenerativeAIStrategy for Testing ([#345](https://github.com/xapp-ai/contact-capture-handler/issues/345)) ([e06661e](https://github.com/xapp-ai/contact-capture-handler/commit/e06661e560720ef094a379d3792904ec1b7b0388))

## [1.6.4](https://github.com/xapp-ai/contact-capture-handler/compare/v1.6.3...v1.6.4) (2024-03-20)


### Bug Fixes

* new lines when concatenating responses ([8aba108](https://github.com/xapp-ai/contact-capture-handler/commit/8aba108746b440d1ae93e0daf0631c7d1cd15467))

## [1.6.3](https://github.com/xapp-ai/contact-capture-handler/compare/v1.6.2...v1.6.3) (2024-03-20)


### Bug Fixes

* New option to useChatResponse in HelpWith Response ([#323](https://github.com/xapp-ai/contact-capture-handler/issues/323)) ([3326d82](https://github.com/xapp-ai/contact-capture-handler/commit/3326d82cb625520e353cc455980b98b456ea5580))

## [1.6.2](https://github.com/xapp-ai/contact-capture-handler/compare/v1.6.1...v1.6.2) (2024-03-13)


### Bug Fixes

* Do not call strategy if the session is closed without usable data (widget killed) ([#316](https://github.com/xapp-ai/contact-capture-handler/issues/316)) ([2a06f38](https://github.com/xapp-ai/contact-capture-handler/commit/2a06f38885efdb0551b24bdb9e9a6342fe5dde47))

## [1.6.1](https://github.com/xapp-ai/contact-capture-handler/compare/v1.6.0...v1.6.1) (2024-03-13)


### Bug Fixes

* lookingForHelp updates ([#314](https://github.com/xapp-ai/contact-capture-handler/issues/314)) ([6654d9c](https://github.com/xapp-ai/contact-capture-handler/commit/6654d9c44a6c993356bf9a6b5326de55222097f8))

# [1.6.0](https://github.com/xapp-ai/contact-capture-handler/compare/v1.5.4...v1.6.0) (2024-03-06)


### Features

* Service titan job vs booking ([#304](https://github.com/xapp-ai/contact-capture-handler/issues/304)) ([0f0e1e3](https://github.com/xapp-ai/contact-capture-handler/commit/0f0e1e3d11f78c469e9554811733f3bf911c9209))

## [1.5.4](https://github.com/xapp-ai/contact-capture-handler/compare/v1.5.3...v1.5.4) (2024-02-21)


### Bug Fixes

* Send incomplete lead  ([#291](https://github.com/xapp-ai/contact-capture-handler/issues/291)) ([1aa7e0b](https://github.com/xapp-ai/contact-capture-handler/commit/1aa7e0b71a32af6e1492de6526c2a6692be31a20))

## [1.5.3](https://github.com/xapp-ai/contact-capture-handler/compare/v1.5.2...v1.5.3) (2024-02-01)


### Bug Fixes

* Indroduced crmSubmit flag for the form widget ([#276](https://github.com/xapp-ai/contact-capture-handler/issues/276)) ([b0bc9de](https://github.com/xapp-ai/contact-capture-handler/commit/b0bc9de8b833152dc00a097b04bf2c9a81204ca3))

## [1.5.2](https://github.com/xapp-ai/contact-capture-handler/compare/v1.5.1...v1.5.2) (2024-01-19)


### Bug Fixes

* update dependency @xapp/question-answering-handler to v2.4.3 ([#268](https://github.com/xapp-ai/contact-capture-handler/issues/268)) ([8252b21](https://github.com/xapp-ai/contact-capture-handler/commit/8252b21a0e0bc0a616d2fcc57369c11ca24cd6c6))

## [1.5.1](https://github.com/xapp-ai/contact-capture-handler/compare/v1.5.0...v1.5.1) (2024-01-19)


### Bug Fixes

* update dependency node to v20 ([#267](https://github.com/xapp-ai/contact-capture-handler/issues/267)) ([9674b02](https://github.com/xapp-ai/contact-capture-handler/commit/9674b02b6fdb56a6389577054d6641e4df85fde0))

# [1.5.0](https://github.com/xapp-ai/contact-capture-handler/compare/v1.4.1...v1.5.0) (2024-01-04)


### Features

* Form widget support with CRM update ([#246](https://github.com/xapp-ai/contact-capture-handler/issues/246)) ([8d7ab44](https://github.com/xapp-ai/contact-capture-handler/commit/8d7ab44ea6cb5f061292f58f5603560fd9f9e75e))

## [1.4.1](https://github.com/xapp-ai/contact-capture-handler/compare/v1.4.0...v1.4.1) (2024-01-03)


### Bug Fixes

* update dependency stentor to v1.58.74 ([#240](https://github.com/xapp-ai/contact-capture-handler/issues/240)) ([04d17a4](https://github.com/xapp-ai/contact-capture-handler/commit/04d17a44a32d282f3ed0504df726cc5b9b26513e))

# [1.4.0](https://github.com/xapp-ai/contact-capture-handler/compare/v1.3.2...v1.4.0) (2023-12-08)


### Features

* Form Widget Support ([#228](https://github.com/xapp-ai/contact-capture-handler/issues/228)) ([f7f95ee](https://github.com/xapp-ai/contact-capture-handler/commit/f7f95ee7458fc68bca4447bc1632df1b2c206c6c))

## [1.3.2](https://github.com/xapp-ai/contact-capture-handler/compare/v1.3.1...v1.3.2) (2023-11-17)


### Bug Fixes

* update dependency aws-sdk to v2.1498.0 ([#208](https://github.com/xapp-ai/contact-capture-handler/issues/208)) ([e9cc1d5](https://github.com/xapp-ai/contact-capture-handler/commit/e9cc1d5ea57adc9adeae3bdfe103bab771abd36c))

## [1.3.1](https://github.com/xapp-ai/contact-capture-handler/compare/v1.3.0...v1.3.1) (2023-10-18)


### Bug Fixes

* Looping when not capturing lead ([#220](https://github.com/xapp-ai/contact-capture-handler/issues/220)) ([923d903](https://github.com/xapp-ai/contact-capture-handler/commit/923d903503fd10be33a1a52e08027d2ee04e1111))

# [1.3.0](https://github.com/xapp-ai/contact-capture-handler/compare/v1.2.0...v1.3.0) (2023-10-03)


### Bug Fixes

* Publish node version  ([#211](https://github.com/xapp-ai/contact-capture-handler/issues/211)) ([6c5b71e](https://github.com/xapp-ai/contact-capture-handler/commit/6c5b71e475bf4336ea0de5b0bac34a331fe780ea))


### Features

* No Capture Mode ([#210](https://github.com/xapp-ai/contact-capture-handler/issues/210)) ([ef0a9e2](https://github.com/xapp-ai/contact-capture-handler/commit/ef0a9e25c463238577f5063df1b574a7e1b081be))

# [1.2.0](https://github.com/xapp-ai/contact-capture-handler/compare/v1.1.2...v1.2.0) (2023-07-19)


### Features

* Handle Component Input ([#190](https://github.com/xapp-ai/contact-capture-handler/issues/190)) ([35f7e4b](https://github.com/xapp-ai/contact-capture-handler/commit/35f7e4bcd2532a5a4f0b5b956c425c6e0de88d4e))

## [1.1.2](https://github.com/xapp-ai/contact-capture-handler/compare/v1.1.1...v1.1.2) (2023-06-22)


### Bug Fixes

* Update to QuestionAnsweringHandler ([#184](https://github.com/xapp-ai/contact-capture-handler/issues/184)) ([e731a56](https://github.com/xapp-ai/contact-capture-handler/commit/e731a5620dd6815e7d4a09b8e684b184520731fb))

## [1.1.1](https://github.com/xapp-ai/contact-capture-handler/compare/v1.1.0...v1.1.1) (2023-05-12)


### Bug Fixes

* Sending Leads is now on By Default ([#166](https://github.com/xapp-ai/contact-capture-handler/issues/166)) ([e76c83a](https://github.com/xapp-ai/contact-capture-handler/commit/e76c83acd43a54208557de28f4ba4acd06fbd5eb))

# [1.1.0](https://github.com/xapp-ai/contact-capture-handler/compare/v1.0.6...v1.1.0) (2023-05-04)


### Features

* Add DateTime collection ([#162](https://github.com/xapp-ai/contact-capture-handler/issues/162)) ([da1c50e](https://github.com/xapp-ai/contact-capture-handler/commit/da1c50e44ddc36b11da28a57ece04e01436e051e))

## [1.0.6](https://github.com/xapp-ai/contact-capture-handler/compare/v1.0.5...v1.0.6) (2023-04-12)


### Bug Fixes

* update dependency stentor to v1.57.109 ([#148](https://github.com/xapp-ai/contact-capture-handler/issues/148)) ([a88aa95](https://github.com/xapp-ai/contact-capture-handler/commit/a88aa959fa6cf16a785cf4e8b358514a2e2a7b83))

## [1.0.5](https://github.com/xapp-ai/contact-capture-handler/compare/v1.0.4...v1.0.5) (2023-02-01)


### Bug Fixes

* Asking Questions in the middle of the flow ([#137](https://github.com/xapp-ai/contact-capture-handler/issues/137)) ([b54c0c4](https://github.com/xapp-ai/contact-capture-handler/commit/b54c0c485a146f92095a9c846018fc292c9a0d04))
* **deps:** update dependency aws-sdk to v2.1306.0 ([#126](https://github.com/xapp-ai/contact-capture-handler/issues/126)) ([ba11a28](https://github.com/xapp-ai/contact-capture-handler/commit/ba11a281bb086390f444ec5a09c34cb89dacb39f))

## [1.0.4](https://github.com/xapp-ai/contact-capture-handler/compare/v1.0.3...v1.0.4) (2022-12-28)


### Bug Fixes

* Create codeql.yml ([#121](https://github.com/xapp-ai/contact-capture-handler/issues/121)) ([e689be7](https://github.com/xapp-ai/contact-capture-handler/commit/e689be72da08bc839cfdcfde779f67882f49e236))

## [1.0.3](https://github.com/xapp-ai/contact-capture-handler/compare/v1.0.2...v1.0.3) (2022-10-14)


### Bug Fixes

* **deps:** update dependency @xapp/question-answering-handler to v2.1.8 ([#12](https://github.com/xapp-ai/contact-capture-handler/issues/12)) ([fa6e4ba](https://github.com/xapp-ai/contact-capture-handler/commit/fa6e4ba696b930d39752e34104160ba5b94498fc))

## [1.0.2](https://github.com/xapp-ai/contact-capture-handler/compare/v1.0.1...v1.0.2) (2022-10-06)


### Bug Fixes

* **deps:** update dependency @xapp/question-answering-handler to v2.1.7 ([#6](https://github.com/xapp-ai/contact-capture-handler/issues/6)) ([ccebe7b](https://github.com/xapp-ai/contact-capture-handler/commit/ccebe7b5a681f977c29b338ca087568addcf7352))

## [1.0.1](https://github.com/xapp-ai/contact-capture-handler/compare/v1.0.0...v1.0.1) (2022-10-06)


### Bug Fixes

* **deps:** Update Node.js to v16.17.1 ([#4](https://github.com/xapp-ai/contact-capture-handler/issues/4)) ([5f6e764](https://github.com/xapp-ai/contact-capture-handler/commit/5f6e7640ab66c711af02bc5aa8107468e2fab65f))

# 1.0.0 (2022-10-06)


### Bug Fixes

* **deps:** Update dependency stentor to v1.56.98 ([#5](https://github.com/xapp-ai/contact-capture-handler/issues/5)) ([bfda209](https://github.com/xapp-ai/contact-capture-handler/commit/bfda209a82730426e864c52e31e016fee5d2b2c2))
