/*! Copyright (c) 2026, XAPP AI */
import { expect } from "chai";
import { execFile, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { promisify } from "node:util";
import { gunzipSync } from "node:zlib";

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
            "### Bug Fixes",
            "",
            `* stop dropping the $& <%= name %> field ${link(12)} ${sha(fix)}`,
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

    // The upload is the one thing Node does in publish.yml that a consumer receives: npm packs,
    // compresses, hashes and sends the tarball on the Node version pinned there.
    it("uploads an intact tarball of the new version to the registry", async () => {
        const uploads: Array<{ url: string; auth: string; body: string }> = [];
        const registry = createServer((req, res) => {
            const chunks: Buffer[] = [];
            req.on("data", (chunk) => chunks.push(chunk));
            req.on("end", () => {
                if (req.method === "PUT") {
                    uploads.push({ url: req.url, auth: req.headers.authorization, body: Buffer.concat(chunks).toString("utf8") });
                }
                res.writeHead(req.method === "PUT" ? 201 : 404, { "Content-Type": "application/json" });
                res.end("{}");
            });
        });
        await new Promise<void>((done) => registry.listen(0, "127.0.0.1", done));

        try {
            const url = `http://127.0.0.1:${(registry.address() as AddressInfo).port}/`;
            const config = JSON.parse(readFileSync(join(work, ".releaserc.json"), "utf8"));
            config.plugins = (config.plugins as PluginEntry[]).map((entry) =>
                nameOf(entry) === "@semantic-release/npm" ? nameOf(entry) : entry
            );
            writeFileSync(join(work, ".releaserc.json"), JSON.stringify(config));
            const pkg = JSON.parse(readFileSync(join(work, "package.json"), "utf8"));
            writeFileSync(
                join(work, "package.json"),
                JSON.stringify({ ...pkg, files: ["lib"], publishConfig: { access: "public", registry: url } }, null, 2)
            );
            git(work, "add", ".");
            git(work, "commit", "-m", "chore: publish to the local registry");
            // Not committed, as in publish.yml, and larger than one stream chunk.
            const built = "// Café 灯笼 😀\n".repeat(20000);
            mkdirSync(join(work, "lib"));
            writeFileSync(join(work, "lib/index.js"), built);
            commit("a.txt", "fix: one thing");
            git(work, "push", REPOSITORY, "HEAD:main");

            // Not execFileSync: the registry answers from this process.
            const cli = join(ROOT, "node_modules/semantic-release/bin/semantic-release.js");
            await promisify(execFile)(process.execPath, [cli, "--no-ci"], { cwd: work, env: { ...env, NPM_TOKEN: "test-token" } });

            expect(uploads).to.have.length(1);
            expect(uploads[0].url).to.equal("/@xapp%2frelease-test");
            expect(uploads[0].auth).to.equal("Bearer test-token");

            const body = JSON.parse(uploads[0].body);
            expect(body["dist-tags"]).to.deep.equal({ latest: "1.0.1" });
            const attachment = body._attachments["@xapp/release-test-1.0.1.tgz"];
            const tarball = Buffer.from(attachment.data, "base64");
            expect(tarball).to.have.length(attachment.length);
            expect(body.versions["1.0.1"].dist.integrity).to.equal(`sha512-${createHash("sha512").update(tarball).digest("base64")}`);

            const tar = gunzipSync(tarball);
            expect(tar.includes(built)).to.equal(true);
            expect(tar.includes("package/package.json")).to.equal(true);
            expect(tar.includes("package/a.txt")).to.equal(false);
        } finally {
            await new Promise<void>((done) => registry.close(() => done()));
        }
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
