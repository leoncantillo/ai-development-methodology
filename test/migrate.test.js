import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";
import { sha256 } from "../src/core/hash.js";
import { makeTempDir, runCli, validConfig } from "./helpers.js";

const OLD_AGENT = "# designer 0.2.0\n";

async function write(dir, relative, content) {
  await mkdir(path.dirname(path.join(dir, relative)), { recursive: true });
  await writeFile(path.join(dir, relative), content, "utf8");
}

const read = (dir, relative) => readFile(path.join(dir, relative), "utf8");

async function legacyProject({ knowledge = "docs/knowledge" } = {}) {
  const dir = await makeTempDir();
  const config = validConfig();
  config.knowledge.source.path = knowledge;
  await write(dir, "ai-methodology.config.json", JSON.stringify(config));
  await write(dir, ".agents/workflow/designer.md", OLD_AGENT);
  await write(dir, ".agents/workflow/executor.md", "# executor personalizado\n");
  await write(dir, ".agents/workflow/propio.md", "agente del proyecto\n");
  await write(dir, "docs/ai-development-methodology/README.md", "# viejo\n");
  await write(dir, "docs/api.md", "doc del proyecto\n");
  await write(dir, `${knowledge}/domain.md`, "# Dominio\n");
  await write(dir, "current-task.md", "# Tarea en curso\n");
  const entry = (content) => ({ template: "x", sha256: sha256(content) });
  await write(
    dir,
    ".ai-methodology/manifest.json",
    JSON.stringify({
      packageVersion: "0.2.0",
      files: {
        ".agents/workflow/designer.md": entry(OLD_AGENT),
        ".agents/workflow/executor.md": entry("# executor 0.2.0\n"),
        "docs/ai-development-methodology/README.md": entry("# viejo\n"),
      },
    })
  );
  return dir;
}

test("update reúne la instalación antigua y respeta archivos del proyecto y cambios locales", async () => {
  const dir = await legacyProject();
  const result = await runCli(["update", "--cwd", dir]);
  assert.equal(result.code, 1, result.stderr); // executor.md tiene cambios locales
  assert.match(result.stdout, /conflict \.ai-methodology\/agents\/executor\.md/);

  assert.deepEqual((await readdir(dir)).sort(), [".agents", ".ai-methodology", "docs"]);
  assert.deepEqual(await readdir(path.join(dir, "docs")), ["api.md", "knowledge"]);
  assert.deepEqual(await readdir(path.join(dir, ".agents/workflow")), ["propio.md"]);

  assert.match(await read(dir, ".ai-methodology/agents/designer.md"), /\.ai-methodology\/config\.json/);
  assert.equal(await read(dir, ".ai-methodology/agents/executor.md"), "# executor personalizado\n");
  assert.equal(await read(dir, "docs/knowledge/domain.md"), "# Dominio\n");
  assert.equal(await read(dir, ".ai-methodology/current-task.md"), "# Tarea en curso\n");

  const config = JSON.parse(await read(dir, ".ai-methodology/config.json"));
  assert.equal(config.knowledge.source.path, "docs/knowledge");

  const again = await runCli(["update", "--cwd", dir]);
  assert.doesNotMatch(again.stdout, /Estructura anterior/);
});

test("update conserva una base de conocimiento en otra ruta", async () => {
  const dir = await legacyProject({ knowledge: "wiki" });
  await runCli(["update", "--cwd", dir]);
  assert.equal(await read(dir, "wiki/domain.md"), "# Dominio\n");
  const config = JSON.parse(await read(dir, ".ai-methodology/config.json"));
  assert.equal(config.knowledge.source.path, "wiki");
});

test("update no mueve nada con --dry-run ni si un destino ya existe", async () => {
  const dir = await legacyProject();
  assert.equal((await runCli(["update", "--dry-run", "--cwd", dir])).code, 0);
  assert.equal(await read(dir, "current-task.md"), "# Tarea en curso\n");

  await write(dir, ".ai-methodology/current-task.md", "otra\n");
  const blocked = await runCli(["update", "--cwd", dir]);
  assert.equal(blocked.code, 1);
  assert.match(blocked.stderr, /destinos ya existen/);
  assert.equal(await read(dir, ".agents/workflow/designer.md"), OLD_AGENT);
  assert.equal(await read(dir, ".ai-methodology/current-task.md"), "otra\n");
});

test("install pide actualizar; config sigue funcionando en la estructura antigua", async () => {
  const dir = await legacyProject();
  const result = await runCli(["install", "--yes", "--cwd", dir]);
  assert.equal(result.code, 1);
  assert.match(result.stderr, /ai-methodology update/);
  const set = await runCli(["config", "--set", "project.name", "otro", "--cwd", dir]);
  assert.equal(set.code, 0, set.stderr);
  assert.equal(JSON.parse(await read(dir, "ai-methodology.config.json")).project.name, "otro");
  assert.match((await runCli(["validate", "--cwd", dir])).stdout, /estructura anterior/);
});

test("Git solo ve la base de conocimiento y se respeta un .gitignore editado", async () => {
  const dir = await makeTempDir();
  execFileSync("git", ["init", "-q"], { cwd: dir });
  await runCli(["install", "--yes", "--cwd", dir]);
  const status = () => execFileSync("git", ["status", "--porcelain", "-uall"], { cwd: dir, encoding: "utf8" });
  assert.equal(status(), "?? docs/knowledge/planning/roadmap.md\n");

  const ignore = `${await read(dir, ".ai-methodology/.gitignore")}!/config.json\n`;
  await write(dir, ".ai-methodology/.gitignore", ignore);
  await runCli(["install", "--yes", "--cwd", dir]);
  assert.equal(await read(dir, ".ai-methodology/.gitignore"), ignore);
  assert.equal(status(), "?? .ai-methodology/config.json\n?? docs/knowledge/planning/roadmap.md\n");
});
