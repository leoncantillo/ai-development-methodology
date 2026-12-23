import { mkdir, rename, rm, rmdir } from "node:fs/promises";
import path from "node:path";
import { publicConfig } from "../config/defaults.js";
import { loadConfig } from "../config/io.js";
import {
  AGENT_FILES,
  CONFIG_FILENAME,
  DEFAULT_PATHS,
  LEGACY_PATHS,
  METHODOLOGY_DOCUMENTS,
} from "../core/constants.js";
import { CliError } from "../core/errors.js";
import { loadManifest, saveManifest } from "../core/manifest.js";
import { locateConfig } from "../core/project.js";
import { pathExists, writeJson } from "../utils/fs.js";
import { getByPath, setByPath } from "../utils/object.js";
import { ensureGitignore } from "./layout.js";

// `files` limita el movimiento a archivos de la metodología en carpetas que el
// proyecto puede compartir. La base de conocimiento es del proyecto y no se mueve.
const RELOCATIONS = [
  { key: "agents", setting: "paths.agents", files: AGENT_FILES.map((agent) => agent.name) },
  { key: "methodology", setting: "paths.methodology", files: METHODOLOGY_DOCUMENTS },
  { key: "currentTask", setting: "workflow.current_task.path" },
];

export async function assertCurrentLayout(projectDir) {
  if ((await locateConfig(projectDir)).legacy) {
    throw new CliError(
      "Este proyecto usa la estructura anterior de archivos. Ejecuta `ai-methodology update` primero (`--dry-run` para ver los cambios)."
    );
  }
}

function samePath(left, right) {
  const clean = (value) => path.posix.normalize(value.replaceAll("\\", "/")).replace(/\/+$/, "");
  return clean(left) === clean(right);
}

/** Devuelve null si no hay una instalación antigua que migrar. */
export async function planMigration(projectDir) {
  const { file: legacyConfig, legacy } = await locateConfig(projectDir);
  if (!legacy) {
    return null;
  }

  let config = await loadConfig(projectDir);
  const renames = [];
  const kept = [];

  for (const { key, setting, files } of RELOCATIONS) {
    const current = getByPath(config, setting);
    if (!samePath(current, LEGACY_PATHS[key])) {
      kept.push({ setting, path: current });
      continue;
    }
    config = setByPath(config, setting, DEFAULT_PATHS[key]);
    if (files) {
      for (const name of files) {
        renames.push({ from: `${LEGACY_PATHS[key]}/${name}`, to: `${DEFAULT_PATHS[key]}/${name}` });
      }
    } else {
      renames.push({ from: LEGACY_PATHS[key], to: DEFAULT_PATHS[key] });
    }
  }

  const moves = [];
  const blocked = [];
  for (const item of renames) {
    if (await pathExists(path.join(projectDir, item.from))) {
      moves.push(item);
      if (await pathExists(path.join(projectDir, item.to))) {
        blocked.push(item);
      }
    }
  }

  return { legacyConfig, config, renames, moves, blocked, kept };
}

async function removeEmptyParents(projectDir, relative) {
  let current = path.posix.dirname(relative);
  while (current !== ".") {
    try {
      await rmdir(path.join(projectDir, current));
    } catch {
      return; // Contiene archivos del proyecto: se conserva.
    }
    current = path.posix.dirname(current);
  }
}

export async function applyMigration(projectDir, migration) {
  for (const { from, to } of migration.moves) {
    const destination = path.join(projectDir, to);
    await mkdir(path.dirname(destination), { recursive: true });
    await rename(path.join(projectDir, from), destination);
    await removeEmptyParents(projectDir, from);
  }

  // Conservar los hashes permite que `update` siga detectando cambios locales.
  const manifest = await loadManifest(projectDir);
  if (manifest) {
    const renamed = new Map(migration.renames.map(({ from, to }) => [from, to]));
    manifest.files = Object.fromEntries(
      Object.entries(manifest.files ?? {}).map(([file, entry]) => [renamed.get(file) ?? file, entry])
    );
    await saveManifest(projectDir, manifest);
  }

  // La configuración antigua se borra al final: si algo falla, se puede repetir.
  await writeJson(path.join(projectDir, CONFIG_FILENAME), publicConfig(migration.config));
  await rm(migration.legacyConfig);
  await ensureGitignore(projectDir);
}
