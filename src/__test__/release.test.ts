/*! Copyright (c) 2026, XAPP AI */
import { expect } from "chai";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

// Pins what a merge to main releases: the version each commit type earns, the notes, the
// CHANGELOG.md entry, and the release commit and tag that reach the remote. It runs the real
// semantic-release with the repo's own .releaserc.json against a local bare repository. Only
// the parts that would reach a registry or the GitHub API are switched off.

const ROOT = resolve(__dirname, "../..");
const REPOSITORY = "https://github.com/xapp-ai/contact-capture-handler";

type PluginEntry = string | [string, Record<string, unknown>];

const nameOf = (entry: PluginEntry): string => (Array.isArray(entry) ? entry[0] : entry);

// semantic-release 26 refuses to start below this. CI runs on 20 and 22, publish.yml on 26.
const [major, minor] = process.versions.node.split(".").map(Number);
const canRelease = major > 26 || (major === 26 && minor >= 13);

describe("release", function () {
    this.timeout(60000);

    let dir: string;
    let work: string;
    let remote: string;
    let env: NodeJS.ProcessEnv;

    const git = (cwd: string, ...args: string[]): string =>
        execFileSync("git", args, { cwd, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

    const commit = (file: string, message: string): string => {
        writeFileSync(join(work, file), message);
        git(work, "add", file);
        git(work, "commit", "-m", message);
        return git(work, "rev-parse", "HEAD");
    };

    const release = (): string => {
        git(work, "push", REPOSITORY, "HEAD:main");
        const cli = join(ROOT, "node_modules/semantic-release/bin/semantic-release.js");
        return execFileSync(process.execPath, [cli, "--no-ci"], { cwd: work, env, encoding: "utf8", stdio: "pipe" });
    };

    before(function () {
        if (!canRelease) {
            this.skip();
        }
    });

    beforeEach(() => {
        dir = mkdtempSync(join(tmpdir(), "release-"));
        work = join(dir, "work");
        remote = join(dir, "remote.git");
        mkdirSync(work);

        // A clean environment: no CI variables or tokens from the job running this test, and
        // every request git makes for the GitHub URL goes to the local bare repository.
        env = {
            PATH: process.env.PATH,
            HOME: dir,
            GIT_CONFIG_NOSYSTEM: "1",
            GIT_TERMINAL_PROMPT: "0",
        };
        git(dir, "config", "--global", `url.${remote}.insteadOf`, REPOSITORY);
        git(dir, "config", "--global", "user.name", "releaser");
        git(dir, "config", "--global", "user.email", "releaser@example.com");

        git(dir, "init", "--bare", remote);
        git(remote, "symbolic-ref", "HEAD", "refs/heads/main");
        git(work, "init");
        git(work, "checkout", "-b", "main");

        const config = JSON.parse(readFileSync(join(ROOT, ".releaserc.json"), "utf8"));
        config.plugins = (config.plugins as PluginEntry[])
            .filter((entry) => nameOf(entry) !== "@semantic-release/github")
            .map((entry) => {
                if (nameOf(entry).startsWith(".")) {
                    cpSync(join(ROOT, nameOf(entry)), join(work, nameOf(entry)), { recursive: true });
                }
                return nameOf(entry) === "@semantic-release/npm" ? [nameOf(entry), { npmPublish: false }] : entry;
            });
        writeFileSync(join(work, ".releaserc.json"), JSON.stringify(config));
        writeFileSync(
            join(work, "package.json"),
            JSON.stringify({ name: "@xapp/release-test", version: "1.0.0", repository: { type: "git", url: REPOSITORY } }, null, 2)
        );
        writeFileSync(join(work, "CHANGELOG.md"), "# 1.0.0 (2026-01-01)\n\n* the first release\n");
        writeFileSync(join(work, ".gitignore"), "node_modules\n");
        symlinkSync(join(ROOT, "node_modules"), join(work, "node_modules"));

        git(work, "add", ".");
        git(work, "commit", "-m", "chore: start");
        git(work, "tag", "v1.0.0");
        git(work, "push", REPOSITORY, "HEAD:main", "--tags");
    });

    afterEach(() => {
        if (dir) {
            rmSync(dir, { recursive: true, force: true });
        }
    });

    it("pushes the changelog and version bump as one tagged release commit", () => {
        const fix = commit("a.txt", "fix: stop dropping the $& <%= name %> field (#12)");
        const feat = commit("b.txt", "feat: ask for a zip code (#13)");
        commit("c.txt", "chore(deps): update something (#14)");
        writeFileSync(join(work, "untracked.txt"), "build output that must stay out of the release");

        release();

        const today = new Date().toISOString().slice(0, 10);
        const link = (n: number): string => `([#${n}](${REPOSITORY}/issues/${n}))`;
        const sha = (hash: string): string => `([${hash.slice(0, 7)}](${REPOSITORY}/commit/${hash}))`;
        const notes = [
            `# [1.1.0](${REPOSITORY}/compare/v1.0.0...v1.1.0) (${today})`,
            "",
            "",
            "### Bug Fixes",
            "",
            `* stop dropping the $& <%= name %> field ${link(12)} ${sha(fix)}`,
            "",
            "",
            "### Features",
            "",
            `* ask for a zip code ${link(13)} ${sha(feat)}`,
        ].join("\n");

        expect(git(remote, "show", "main:CHANGELOG.md")).to.equal(`${notes}\n\n# 1.0.0 (2026-01-01)\n\n* the first release`);
        expect(JSON.parse(git(remote, "show", "main:package.json")).version).to.equal("1.1.0");

        // [skip ci] is what stops the release commit from starting another release.
        const [subject, ...body] = git(remote, "log", "-1", "--format=%B", "main").split("\n");
        expect(subject).to.equal("chore(release): 1.1.0 [skip ci]");
        expect(body.join("\n").replace(/\n+/g, "\n").trim()).to.equal(notes.replace(/\n+/g, "\n"));

        expect(git(remote, "show", "--name-only", "--format=", "main").split("\n")).to.have.members(["CHANGELOG.md", "package.json"]);
        expect(git(remote, "rev-parse", "v1.1.0^{commit}")).to.equal(git(remote, "rev-parse", "main"));
        expect(git(remote, "rev-parse", "main~1")).to.equal(git(work, "rev-parse", "HEAD~1"));
    });

    const RELEASES: Array<[string, string]> = [
        ["fix: one thing", "1.0.1"],
        ["perf: one thing", "1.0.1"],
        ["feat(form): one thing", "1.1.0"],
        ["fix: one thing\n\nBREAKING CHANGE: Node 18 is gone", "2.0.0"],
    ];
    RELEASES.forEach(([message, version]) => {
        it(`releases ${version} for ${JSON.stringify(message)}`, () => {
            commit("a.txt", message);
            release();
            expect(JSON.parse(git(remote, "show", "main:package.json")).version).to.equal(version);
            expect(git(remote, "tag", "--list")).to.contain(`v${version}`);
        });
    });

    it("releases nothing for commits that change nothing for a consumer", () => {
        const head = commit("a.txt", "chore(deps): update something");
        commit("b.txt", "docs: explain something");
        const last = commit("c.txt", "refactor: move something");

        expect(release()).to.contain("no new version is released");

        expect(head).to.not.equal(last);
        expect(git(remote, "rev-parse", "main")).to.equal(last);
        expect(git(remote, "tag", "--list")).to.equal("v1.0.0");
    });
});
