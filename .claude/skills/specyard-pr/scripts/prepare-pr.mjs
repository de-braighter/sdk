#!/usr/bin/env node
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const TITLE_PATTERNS = {
  brief: /^docs\(brief\): \S.+$/,
  blueprint: /^docs\((blueprint|yard|yardmaster)\): \S.+$/,
  implementation: /^(feat|fix|refactor|test|ci|chore)(\([a-z0-9-]+\))?: \S.+$/,
};

const EXACT_TOKENS_REGEX =
  /^(unavailable|\d+(?:\s+\(in=\d+,cache=\d+,out=\d+\))?)$/;

export function isCompiledOutput(relPath) {
  const p = relPath.replace(/\\/g, "/");
  return (
    p === "AGENTS.md" ||
    p === "CLAUDE.md" ||
    p === ".mcp.json" ||
    p === ".codex/config.toml" ||
    p.startsWith(".agents/plugins/") ||
    p.startsWith(".agents/skills/") ||
    p.startsWith(".claude/skills/") ||
    p.startsWith(".specyard/schemas/") ||
    (p.endsWith("/AGENTS.md") && !p.startsWith("yard/"))
  );
}

export function classifyDiffPhase(changedPaths) {
  const files = [
    ...new Set(changedPaths.map((p) => p.replace(/\\/g, "/").trim()).filter(Boolean)),
  ].sort();
  const buckets = { brief: [], blueprint: [], implementation: [] };
  for (const file of files) {
    if (isCompiledOutput(file)) continue;
    if (file.startsWith("briefs/")) {
      buckets.brief.push(file);
    } else if (
      file.startsWith("blueprints/") ||
      file.startsWith("yard/") ||
      file.startsWith("yardmaster/") ||
      file === "specyard.yaml"
    ) {
      buckets.blueprint.push(file);
    } else {
      buckets.implementation.push(file);
    }
  }
  const active = Object.keys(buckets).filter((k) => buckets[k].length > 0);
  if (active.length > 1) {
    throw new Error(
      `yardmaster-phase-isolation: PR mixes phases (${active
        .map((k) => `${k}=[${buckets[k].join(", ")}]`)
        .join("; ")}).`,
    );
  }
  return { phase: active[0] ?? "implementation", changedFiles: files };
}

export function sumTranscriptTokens(rawJsonl, sinceStep = 0) {
  let input = 0;
  let cache = 0;
  let output = 0;
  let detectedModel = "";
  let counted = 0;
  for (const line of rawJsonl.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const entry = JSON.parse(trimmed);
    const stepIdx = typeof entry.step_index === "number" ? entry.step_index : 0;
    if (stepIdx < sinceStep) continue;
    if (
      typeof entry.input_tokens === "number" ||
      typeof entry.output_tokens === "number"
    ) {
      if (entry.type === "CHECKPOINT") continue;
      input += entry.input_tokens ?? 0;
      cache += entry.cache_read_tokens ?? 0;
      output += entry.output_tokens ?? 0;
      if (entry.model) detectedModel = entry.model;
      counted++;
    }
  }
  if (counted === 0) {
    return { formatted: "unavailable", detectedModel: "" };
  }
  const total = input + cache + output;
  return {
    formatted: `${total} (in=${input},cache=${cache},out=${output})`,
    detectedModel,
  };
}

export function buildGovernedPrBody(options) {
  const why = (options.why ?? "").trim();
  const changes = (options.changes ?? "").trim();
  const heading =
    options.phase === "brief"
      ? "### Key Requirements"
      : options.phase === "blueprint"
        ? "### Key Decisions"
        : "### Key Changes";

  const sections = [`### Why`, ``, why, ``, heading, ``, changes, ``];
  if (options.human) {
    sections.push(`AI-Agent: none`);
  } else {
    const tokens = (options.tokens ?? "unavailable").trim();
    if (!EXACT_TOKENS_REGEX.test(tokens)) {
      throw new Error(
        `pr-ai-tokens-exact: AI-Tokens "${tokens}" must be exact integer count or "unavailable".`,
      );
    }
    if (!options.agent || !options.model || !options.effort) {
      throw new Error(
        "pr-ai-provenance-trailers: AI-Agent, AI-Model, and AI-Effort are required unless --human is set.",
      );
    }
    sections.push(
      `AI-Agent: ${options.agent}`,
      `AI-Model: ${options.model}`,
      `AI-Effort: ${options.effort}`,
      `AI-Tokens: ${tokens}`,
    );
  }
  const body = `${sections.join("\n")}\n`;
  if (/^\s*[-*]\s+\[[ xX]\]/m.test(body)) {
    throw new Error(
      "pr-no-checkbox-noise: PR body must not contain - [ ] / - [x] checkboxes.",
    );
  }
  if (`${why} ${changes}`.replace(/\s+/g, " ").trim().length < 40) {
    throw new Error(
      "pr-clean-rationale-body: Why + Key Changes rationale must be >= 40 characters.",
    );
  }
  return body;
}

export function validateTitleForPhase(phase, title) {
  const pattern = TITLE_PATTERNS[phase];
  if (!pattern || !pattern.test(title.trim())) {
    throw new Error(
      `pr-conventional-title: Title "${title}" does not match phase "${phase}" (${pattern}).`,
    );
  }
}

function parseCliArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    if (["dry-run", "human", "create", "push"].includes(key)) {
      args[key] = true;
    } else {
      args[key] = argv[++i] ?? "";
    }
  }
  return args;
}

export async function runPreparePrCli(argv, cwd = process.cwd()) {
  const args = parseCliArgs(argv);
  const baseRef = args.base ?? "origin/main";
  const { stdout: diffOut } = await execFileAsync(
    "git",
    ["diff", "--name-only", `${baseRef}...HEAD`],
    { cwd },
  );
  const { phase, changedFiles } = classifyDiffPhase(diffOut.split(/\r?\n/));
  const title = (args.title ?? "").trim();
  validateTitleForPhase(phase, title);

  let tokens = args.tokens ?? "unavailable";
  let model = args.model ?? "";
  if (args.transcript && !args.human) {
    const rawJsonl = await fs.readFile(args.transcript, "utf8");
    const measured = sumTranscriptTokens(
      rawJsonl,
      Number(args["since-step"] ?? "0"),
    );
    tokens = measured.formatted;
    if (!model && measured.detectedModel) {
      model = measured.detectedModel;
    }
  }

  const changes = args["changes-file"]
    ? await fs.readFile(args["changes-file"], "utf8")
    : args.changes ?? "";
  const why = args["why-file"]
    ? await fs.readFile(args["why-file"], "utf8")
    : args.why ?? "";

  const body = buildGovernedPrBody({
    phase,
    why,
    changes,
    human: Boolean(args.human),
    agent: args.agent,
    model,
    effort: args.effort,
    tokens,
  });

  const report = { phase, baseRef, title, changedFiles, tokens, body };
  if (args["dry-run"] || (!args.create && !args.edit)) {
    return { ...report, mode: "dry-run" };
  }

  const cleanEnv = { ...process.env };
  delete cleanEnv.GITHUB_TOKEN;
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "specyard-pr-"));
  const bodyFile = path.join(tempDir, "pr-body.md");
  try {
    await fs.writeFile(bodyFile, body, "utf8");
    const { stdout: branchOut } = await execFileAsync(
      "git",
      ["branch", "--show-current"],
      { cwd },
    );
    const branch = branchOut.trim();
    if (!branch || branch === "main") {
      throw new Error("Refusing to push or open PR directly from main.");
    }
    if (args.push || args.create) {
      await execFileAsync("git", ["push", "-u", "origin", branch], { cwd });
    }
    if (args.edit) {
      await execFileAsync(
        "gh",
        ["pr", "edit", String(args.edit), "--title", title, "--body-file", bodyFile],
        { cwd, env: cleanEnv },
      );
      return { ...report, mode: "edited", pr: String(args.edit) };
    }
    const baseBranch = baseRef.replace(/^origin\//, "");
    const { stdout: prUrl } = await execFileAsync(
      "gh",
      [
        "pr",
        "create",
        "--base",
        baseBranch,
        "--head",
        branch,
        "--title",
        title,
        "--body-file",
        bodyFile,
      ],
      { cwd, env: cleanEnv },
    );
    return { ...report, mode: "created", url: prUrl.trim() };
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runPreparePrCli(process.argv)
    .then((res) => console.log(JSON.stringify(res, null, 2)))
    .catch((err) => {
      console.error(`[specyard-pr ERROR] ${err instanceof Error ? err.message : String(err)}`);
      process.exitCode = 1;
    });
}
