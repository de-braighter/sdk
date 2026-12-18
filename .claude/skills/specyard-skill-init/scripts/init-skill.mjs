#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SKILL_NAME_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const FIRST_OR_SECOND_PERSON_REGEX = /^(?:I|You|We)\s/i;

function resolveContainedBoxPath(workspaceRoot, candidateBoxPath) {
  if (!candidateBoxPath || candidateBoxPath.includes("\0")) {
    throw new Error("Missing or invalid --box-dir argument.");
  }
  const resolvedRoot = path.resolve(workspaceRoot);
  const resolvedCandidate = path.resolve(resolvedRoot, candidateBoxPath);
  const relativeTrail = path.relative(resolvedRoot, resolvedCandidate);
  if (relativeTrail.startsWith("..") || path.isAbsolute(relativeTrail)) {
    throw new Error(
      `--box-dir "${candidateBoxPath}" escapes workspace boundary "${resolvedRoot}".`,
    );
  }
  return resolvedCandidate;
}

export function parseInitSkillArgs(argv) {
  const tokens = argv.slice(2);
  let boxDir = "";
  let skillName = "";
  let description = "";
  let mutatesState = true;
  let isDryRun = false;
  let isConfirmed = false;

  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index];
    if (token === "--box-dir" && tokens[index + 1]) {
      boxDir = tokens[++index];
    } else if (token === "--skill" && tokens[index + 1]) {
      skillName = tokens[++index];
    } else if (token === "--description" && tokens[index + 1]) {
      description = tokens[++index];
    } else if (token === "--read-only") {
      mutatesState = false;
    } else if (token === "--mutates-state") {
      mutatesState = true;
    } else if (token === "--dry-run") {
      isDryRun = true;
    } else if (token === "--confirm") {
      isConfirmed = true;
    }
  }

  if (isDryRun === isConfirmed) {
    throw new Error("Pass exactly one execution mode: --dry-run or --confirm.");
  }
  if (!SKILL_NAME_REGEX.test(skillName) || skillName.length < 3 || skillName.length > 64) {
    throw new Error(
      `--skill "${skillName}" MUST be lowercase kebab-case between 3 and 64 characters.`,
    );
  }
  const trimmedDescription = description.trim();
  if (trimmedDescription.length < 20 || trimmedDescription.length > 300) {
    throw new Error("--description MUST be between 20 and 300 characters.");
  }
  if (FIRST_OR_SECOND_PERSON_REGEX.test(trimmedDescription)) {
    throw new Error(
      "--description MUST be written in third person (do not start with I, You, or We).",
    );
  }

  return {
    boxDir,
    skillName,
    description: trimmedDescription,
    mutatesState,
    mode: isDryRun ? "dry-run" : "confirm",
  };
}

export function buildSkillPackageFiles(options) {
  const { skillName, description, mutatesState } = options;
  const scriptName = `run-${skillName}.mjs`;
  const confirmationSection = mutatesState
    ? [
        "",
        "## Confirmation Gate",
        "",
        `- Run \`--dry-run\` first and obtain explicit confirmation before passing \`--confirm\` to \`${scriptName}\`.`,
      ].join("\n")
    : "";

  const skillMarkdown = [
    "---",
    `name: ${skillName}`,
    `description: ${JSON.stringify(description)}`,
    "---",
    "",
    `# ${skillName}`,
    "",
    description,
    "",
    "## Prerequisites",
    "",
    "- Node.js `>= 22.18` runtime and clean workspace state.",
    "",
    "## Steps",
    "",
    `1. Execute [${scriptName}](./scripts/${scriptName}) with \`--dry-run\` to inspect the planned operation:`,
    "   ```bash",
    `   node ./scripts/${scriptName} --dry-run`,
    "   ```",
    `2. Execute [${scriptName}](./scripts/${scriptName}) with \`--confirm\` once verified.`,
    confirmationSection,
    "",
    "## Verification",
    "",
    "- Confirm JSON output reports `\"ok\": true` with zero errors.",
    "",
  ].join("\n");

  const readmeMarkdown = [
    "---",
    `description: ${JSON.stringify(`Human operator, permissions, and blast-radius manual for the ${skillName} skill.`)}`,
    "---",
    "",
    `# \`${skillName}\` — Human Operator and Audit Manual`,
    "",
    description,
    "",
    "## Table of Contents",
    "",
    "- [Platform Invocation](#platform-invocation)",
    "- [Prerequisites and Permissions](#prerequisites-and-permissions)",
    "- [Blast Radius and Safety Gates](#blast-radius-and-safety-gates)",
    "- [Usage Examples](#usage-examples)",
    "- [Verification Coverage](#verification-coverage)",
    "",
    "## Platform Invocation",
    "",
    `| Platform | Compiled Path |`,
    `| :--- | :--- |`,
    `| **Claude Code** | \`.claude/skills/${skillName}/SKILL.md\` |`,
    `| **Antigravity / Codex** | \`.agents/skills/${skillName}/SKILL.md\` |`,
    "",
    "## Prerequisites and Permissions",
    "",
    "- Node.js `>= 22.18` with local workspace read/write permissions as scoped.",
    "",
    "## Blast Radius and Safety Gates",
    "",
    "- `--dry-run` performs non-mutating preflight validation; `--confirm` executes the operation.",
    "",
    "## Usage Examples",
    "",
    "```bash",
    `node .agents/skills/${skillName}/scripts/${scriptName} --dry-run`,
    "```",
    "",
    "## Verification Coverage",
    "",
    `- Verified across Tiers 1–4 under \`evals/${skillName}.test.mjs\`, \`evals/triggers.yaml\`, and \`evals/scenarios/${skillName}.scenario.mjs\`.`,
    "",
  ].join("\n");

  const helperScript = [
    "#!/usr/bin/env node",
    'import path from "node:path";',
    'import { fileURLToPath } from "node:url";',
    "",
    "export async function executeSkillAction(argv) {",
    '  const isDryRun = argv.includes("--dry-run");',
    '  const isConfirmed = argv.includes("--confirm");',
    "  if (isDryRun === isConfirmed) {",
    '    throw new Error("Pass either --dry-run or --confirm.");',
    "  }",
    '  return { ok: true, mode: isDryRun ? "dry-run" : "confirmed" };',
    "}",
    "",
    "if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {",
    "  executeSkillAction(process.argv).then(",
    "    (outcome) => console.log(JSON.stringify(outcome, null, 2)),",
    "    (failure) => {",
    "      console.error(failure instanceof Error ? failure.message : String(failure));",
    "      process.exit(1);",
    "    },",
    "  );",
    "}",
    "",
  ].join("\n");

  const tier1Test = [
    'import assert from "node:assert/strict";',
    'import test from "node:test";',
    `import { executeSkillAction } from "../scripts/${scriptName}";`,
    "",
    `test("${skillName} supports --dry-run and rejects ambiguous flags", async () => {`,
    '  const dryOutcome = await executeSkillAction(["node", "script", "--dry-run"]);',
    '  assert.equal(dryOutcome.mode, "dry-run");',
    '  await assert.rejects(() => executeSkillAction(["node", "script"]));',
    "});",
    "",
  ].join("\n");

  const triggersYaml = [
    `mutates_state: ${mutatesState ? "true" : "false"}`,
    "should_trigger:",
    `  - "run ${skillName} in dry-run mode on this workspace"`,
    `  - "execute the ${skillName} workflow for this repository"`,
    `  - "use ${skillName} to inspect and apply changes"`,
    "should_not_trigger:",
    '  - "squash merge the open GitHub pull request onto main"',
    '  - "compare specialist shop items in the MCP catalog"',
    '  - "format Markdown tables in the architecture brief"',
    "",
  ].join("\n");

  const tier4Scenario = [
    'import assert from "node:assert/strict";',
    `import { executeSkillAction } from "../../scripts/${scriptName}";`,
    "",
    "export async function runScenario() {",
    '  await assert.rejects(() => executeSkillAction(["node", "script"]));',
    '  const outcome = await executeSkillAction(["node", "script", "--dry-run"]);',
    "  assert.equal(outcome.ok, true);",
    "}",
    "",
  ].join("\n");

  return [
    { relativePath: "SKILL.md", content: skillMarkdown },
    { relativePath: "README.md", content: readmeMarkdown },
    { relativePath: `scripts/${scriptName}`, content: helperScript },
    { relativePath: `evals/${skillName}.test.mjs`, content: tier1Test },
    { relativePath: "evals/triggers.yaml", content: triggersYaml },
    {
      relativePath: `evals/scenarios/${skillName}.scenario.mjs`,
      content: tier4Scenario,
    },
  ];
}

export async function runInitSkillCli(argv, runtimeOptions = {}) {
  const workspaceRoot = path.resolve(runtimeOptions.cwd ?? process.cwd());
  const parsed = parseInitSkillArgs(argv);
  const resolvedBoxDir = resolveContainedBoxPath(workspaceRoot, parsed.boxDir);

  try {
    await fs.access(path.join(resolvedBoxDir, "datasheet.md"));
  } catch {
    throw new Error(
      `Target --box-dir "${parsed.boxDir}" does not contain datasheet.md.`,
    );
  }

  const targetSkillDirectory = path.join(
    resolvedBoxDir,
    "skills",
    parsed.skillName,
  );
  const relativeSkillDirectory = path
    .relative(workspaceRoot, targetSkillDirectory)
    .replace(/\\/g, "/");
  const files = buildSkillPackageFiles(parsed);
  const plannedFiles = files.map(
    (entry) => `${relativeSkillDirectory}/${entry.relativePath}`,
  );

  if (parsed.mode === "dry-run") {
    return {
      mode: "dry-run",
      skillName: parsed.skillName,
      mutatesState: parsed.mutatesState,
      targetSkillDirectory: relativeSkillDirectory,
      plannedFiles,
    };
  }

  try {
    await fs.access(targetSkillDirectory);
    throw new Error(
      `Target skill directory "${relativeSkillDirectory}" already exists; refusing to overwrite.`,
    );
  } catch (accessFailure) {
    if (
      accessFailure instanceof Error &&
      accessFailure.message.includes("already exists")
    ) {
      throw accessFailure;
    }
  }

  for (const entry of files) {
    const destinationPath = path.join(targetSkillDirectory, entry.relativePath);
    await fs.mkdir(path.dirname(destinationPath), { recursive: true });
    await fs.writeFile(destinationPath, entry.content, "utf8");
  }

  return {
    mode: "created",
    skillName: parsed.skillName,
    mutatesState: parsed.mutatesState,
    targetSkillDirectory: relativeSkillDirectory,
    createdFiles: plannedFiles,
  };
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  runInitSkillCli(process.argv).then(
    (outcome) => console.log(JSON.stringify(outcome, null, 2)),
    (failure) => {
      console.error(
        failure instanceof Error ? failure.message : String(failure),
      );
      process.exit(1);
    },
  );
}
