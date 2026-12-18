#!/usr/bin/env node
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const CONVENTIONAL_TITLE_REGEX =
  /^(docs\((brief|blueprint|yard|yardmaster)\)|(feat|fix|refactor|test|ci|chore)(\([a-z0-9-]+\))?): \S.+$/;

const EXACT_TOKENS_REGEX =
  /^(unavailable|\d+(?:\s+\(in=\d+,cache=\d+,out=\d+\))?)$/;

export function evaluateMergePreflight(pr) {
  const violations = [];
  if (pr.state !== "OPEN") {
    violations.push(`PR #${pr.number} state is "${pr.state}" (expected "OPEN").`);
  }
  if (pr.isDraft) {
    violations.push(`PR #${pr.number} is still marked as Draft.`);
  }
  if (pr.mergeStateStatus !== "CLEAN") {
    violations.push(
      `PR #${pr.number} mergeStateStatus is "${pr.mergeStateStatus}" (expected "CLEAN" — ensure branch is up to date with ${pr.baseRefName} and review threads are resolved).`,
    );
  }

  const rollup = Array.isArray(pr.statusCheckRollup) ? pr.statusCheckRollup : [];
  const yardmasterChecks = rollup.filter(
    (c) => (c.name ?? c.context) === "yardmaster",
  );
  if (yardmasterChecks.length === 0) {
    violations.push('Required "yardmaster" status check has not reported yet.');
  }
  for (const check of rollup) {
    const label = check.name ?? check.context ?? "unknown-check";
    const status = check.status ?? "";
    const conclusion = check.conclusion ?? check.state ?? "";
    if (status && status !== "COMPLETED") {
      violations.push(`Check "${label}" is still "${status}".`);
    } else if (
      conclusion !== "SUCCESS" &&
      conclusion !== "NEUTRAL" &&
      conclusion !== "SKIPPED"
    ) {
      violations.push(`Check "${label}" failed with conclusion "${conclusion}".`);
    }
  }

  const title = (pr.title ?? "").trim();
  if (!CONVENTIONAL_TITLE_REGEX.test(title)) {
    violations.push(
      `PR title "${title}" does not match SpecYard Conventional Commit format.`,
    );
  }

  const body = (pr.body ?? "").replace(/\r\n/g, "\n").trim();
  if (/^\s*[-*]\s+\[[ xX]\]/m.test(body)) {
    violations.push(
      "PR body contains Markdown checklist items (- [ ] / - [x]); clean before squash merge.",
    );
  }

  const lines = body.split("\n");
  const trailers = new Map();
  let idx = lines.length - 1;
  while (idx >= 0 && lines[idx].trim() === "") idx--;
  while (idx >= 0) {
    const m = /^([A-Za-z][A-Za-z0-9-]*):\s*(.+)$/.exec(lines[idx].trim());
    if (!m) break;
    trailers.set(m[1], m[2].trim());
    idx--;
  }

  const rationale = lines.slice(0, idx + 1).join("\n").trim();
  if (rationale.replace(/\s+/g, " ").length < 40) {
    violations.push(
      "PR body rationale (excluding trailers) must be at least 40 characters.",
    );
  }

  const aiAgent = trailers.get("AI-Agent");
  if (!aiAgent) {
    violations.push("PR body is missing mandatory AI-Agent trailer.");
  } else if (aiAgent.toLowerCase() === "none") {
    if (
      trailers.has("AI-Model") ||
      trailers.has("AI-Effort") ||
      trailers.has("AI-Tokens")
    ) {
      violations.push(
        'PR declaring "AI-Agent: none" must omit AI-Model, AI-Effort, and AI-Tokens.',
      );
    }
  } else {
    for (const k of ["AI-Model", "AI-Effort", "AI-Tokens"]) {
      if (!trailers.get(k)) {
        violations.push(`PR body is missing mandatory "${k}" trailer.`);
      }
    }
    const tok = trailers.get("AI-Tokens");
    if (tok && !EXACT_TOKENS_REGEX.test(tok)) {
      violations.push(
        `AI-Tokens "${tok}" must be an exact measured integer count or "unavailable".`,
      );
    }
  }

  return {
    readyToMerge: violations.length === 0,
    pr: pr.number,
    title,
    headRefName: pr.headRefName,
    baseRefName: pr.baseRefName,
    mergeStateStatus: pr.mergeStateStatus,
    violations,
  };
}

function parseCliArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    if (["dry-run", "confirm"].includes(key)) {
      args[key] = true;
    } else {
      args[key] = argv[++i] ?? "";
    }
  }
  return args;
}

export async function runSquashMergeCli(argv, options = {}) {
  const cwd = options.cwd ?? process.cwd();
  const ghBin = options.ghBin ?? "gh";
  const gitBin = options.gitBin ?? "git";
  const runGh =
    options.execGh ??
    ((ghArgs, execOpts) => execFileAsync(ghBin, ghArgs, execOpts));
  const args = parseCliArgs(argv);
  const prNumber = String(args.pr ?? "").trim();
  if (!/^\d+$/.test(prNumber)) {
    throw new Error("Provide --pr <number>.");
  }

  const cleanEnv = { ...(options.env ?? process.env) };
  delete cleanEnv.GITHUB_TOKEN;

  const { stdout: viewJson } = await runGh(
    [
      "pr",
      "view",
      prNumber,
      "--json",
      "number,state,isDraft,title,body,mergeStateStatus,headRefName,baseRefName,statusCheckRollup",
    ],
    { cwd, env: cleanEnv },
  );
  const pr = JSON.parse(viewJson);
  const preflight = evaluateMergePreflight(pr);

  if (args["dry-run"] || !args.confirm) {
    return { ...preflight, mode: "dry-run", merged: false };
  }

  if (!preflight.readyToMerge) {
    throw new Error(
      `Preflight failed for PR #${prNumber}:\n- ${preflight.violations.join("\n- ")}`,
    );
  }

  const { stdout: dirtyOut } = await execFileAsync(
    gitBin,
    ["status", "--porcelain"],
    { cwd, env: cleanEnv },
  );
  if (dirtyOut.trim().length > 0) {
    throw new Error(
      "Local working tree has uncommitted changes; commit or stash before merging.",
    );
  }

  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "specyard-merge-"));
  const bodyFile = path.join(tempDir, "squash-body.md");
  try {
    const normalizedBody = `${pr.body.replace(/\r\n/g, "\n").trim()}\n`;
    await fs.writeFile(bodyFile, normalizedBody, "utf8");
    await runGh(
      [
        "pr",
        "merge",
        prNumber,
        "--squash",
        "--delete-branch",
        "--subject",
        pr.title.trim(),
        "--body-file",
        bodyFile,
      ],
      { cwd, env: cleanEnv },
    );
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }

  const baseBranch = pr.baseRefName || "main";
  await execFileAsync(gitBin, ["checkout", baseBranch], { cwd, env: cleanEnv });
  await execFileAsync(gitBin, ["pull", "--ff-only", "origin", baseBranch], {
    cwd,
    env: cleanEnv,
  });
  if (pr.headRefName && pr.headRefName !== baseBranch) {
    try {
      await execFileAsync(gitBin, ["branch", "-D", pr.headRefName], {
        cwd,
        env: cleanEnv,
      });
    } catch {
      // Branch already deleted by gh pr merge --delete-branch
    }
  }
  const { stdout: shaOut } = await execFileAsync(
    gitBin,
    ["rev-parse", "HEAD"],
    { cwd, env: cleanEnv },
  );

  return {
    ...preflight,
    mode: "merged",
    merged: true,
    mainSha: shaOut.trim(),
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runSquashMergeCli(process.argv)
    .then((res) => console.log(JSON.stringify(res, null, 2)))
    .catch((err) => {
      console.error(
        `[specyard-merge ERROR] ${err instanceof Error ? err.message : String(err)}`,
      );
      process.exitCode = 1;
    });
}
