/*! Copyright (c) 2026, XAPP AI */

// The semantic-release step that records a release in the repository: it puts the notes at the
// top of CHANGELOG.md, then commits that with the version @semantic-release/npm wrote to
// package.json and pushes. It must stay after @semantic-release/npm in .releaserc.json.

const { execFileSync } = require("node:child_process");
const { existsSync, readFileSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");

const CHANGELOG = "CHANGELOG.md";
const FILES = ["package.json", CHANGELOG];

function prepare(_, { branch, cwd, env, logger, nextRelease, options }) {
  const git = (args, input) => execFileSync("git", args, { cwd, env, input, encoding: "utf8", stdio: "pipe" });
  const { gitTag, notes, version } = nextRelease;

  if (notes) {
    const path = join(cwd, CHANGELOG);
    const current = existsSync(path) ? readFileSync(path, "utf8").trim() : "";
    writeFileSync(path, `${notes.trim()}\n${current ? `\n${current}\n` : ""}`);
  }

  const changed = FILES.filter((file) => existsSync(join(cwd, file)) && git(["status", "--porcelain", "--", file]));
  if (changed.length === 0) {
    return;
  }

  // [skip ci] keeps this commit from starting another release.
  git(["add", "--", ...changed]);
  git(["commit", "-F", "-"], `chore(release): ${version} [skip ci]\n\n${notes}`);
  git(["push", "--tags", options.repositoryUrl, `HEAD:${branch.name}`]);
  logger.log("Pushed the release commit for %s", gitTag);
}

module.exports = { prepare };
