/*! Copyright (c) 2026, XAPP AI */
import { expect } from "chai";
import { execFileSync } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

interface ReleasePlugin {
    prepare(config: unknown, context: unknown): void;
}

// release.test.ts covers the whole release but needs Node 26. This covers our own step in it
// on every Node version CI runs.
describe("release/commit-release", () => {
    let plugin: ReleasePlugin;
    let dir: string;
    let work: string;
    let remote: string;
    let env: NodeJS.ProcessEnv;

    const git = (cwd: string, ...args: string[]): string =>
        execFileSync("git", args, { cwd, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

    const write = (file: string, content: string): void => writeFileSync(join(work, file), content);

    const prepare = (notes: string): void =>
        plugin.prepare({}, {
            branch: { name: "main" },
            cwd: work,
            env,
            logger: { log: (): void => undefined },
            nextRelease: { gitTag: "v1.1.0", notes, version: "1.1.0" },
            options: { repositoryUrl: remote },
        });

    before(async () => {
        plugin = await import(resolve(__dirname, "../../release/commit-release.js"));
    });

    beforeEach(() => {
        dir = mkdtempSync(join(tmpdir(), "commit-release-"));
        work = join(dir, "work");
        remote = join(dir, "remote.git");
        env = { PATH: process.env.PATH, HOME: dir, GIT_CONFIG_NOSYSTEM: "1" };
        git(dir, "config", "--global", "user.name", "releaser");
        git(dir, "config", "--global", "user.email", "releaser@example.com");
        git(dir, "init", "--bare", remote);
        git(dir, "init", work);
        git(work, "checkout", "-b", "main");
        write("package.json", "1.0.0");
        write("CHANGELOG.md", "# 1.0.0\n");
        git(work, "add", ".");
        git(work, "commit", "-m", "chore: start");
        git(work, "push", remote, "HEAD:main");
    });

    afterEach(() => rmSync(dir, { recursive: true, force: true }));

    it("puts the notes on top and pushes them with the version bump", () => {
        write("package.json", "1.1.0");
        write("untracked.txt", "build output");

        prepare("# 1.1.0\n\n* a $& `quoted` ${thing} <%= x %>\n\n");

        expect(readFileSync(join(work, "CHANGELOG.md"), "utf8")).to.equal("# 1.1.0\n\n* a $& `quoted` ${thing} <%= x %>\n\n# 1.0.0\n");
        expect(git(remote, "log", "-1", "--format=%B", "main")).to.equal(
            "chore(release): 1.1.0 [skip ci]\n\n# 1.1.0\n\n* a $& `quoted` ${thing} <%= x %>"
        );
        expect(git(remote, "show", "--name-only", "--format=", "main").split("\n")).to.have.members(["CHANGELOG.md", "package.json"]);
    });

    it("starts a changelog when there is none", () => {
        git(work, "rm", "CHANGELOG.md");
        git(work, "commit", "-m", "chore: no changelog");

        prepare("# 1.1.0");

        expect(git(remote, "show", "main:CHANGELOG.md")).to.equal("# 1.1.0");
    });

    it("does not commit when nothing changed", () => {
        const head = git(work, "rev-parse", "HEAD");

        prepare("");

        expect(git(work, "rev-parse", "HEAD")).to.equal(head);
    });

    it("fails the release when the push is refused", () => {
        const hook = join(remote, "hooks", "pre-receive");
        writeFileSync(hook, "#!/bin/sh\necho 'protected branch' >&2\nexit 1\n");
        chmodSync(hook, 0o755);

        expect(() => prepare("# 1.1.0")).to.throw("protected branch");
    });
});
