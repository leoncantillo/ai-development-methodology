import path from "node:path";
import { CONFIG_FILENAME, LEGACY_CONFIG_FILENAME } from "./constants.js";
import { findGitRoot } from "./git.js";
import { isFile } from "../utils/fs.js";

/**
 * Localiza la configuración. `legacy` indica una instalación anterior con el
 * archivo en la raíz del proyecto; la ubicación nueva siempre tiene prioridad.
 */
export async function locateConfig(projectDir) {
  const file = path.join(projectDir, CONFIG_FILENAME);
  if (await isFile(file)) {
    return { file, exists: true, legacy: false };
  }
  const legacyFile = path.join(projectDir, LEGACY_CONFIG_FILENAME);
  if (await isFile(legacyFile)) {
    return { file: legacyFile, exists: true, legacy: true };
  }
  return { file, exists: false, legacy: false };
}

export async function findConfigRoot(startDir) {
  let current = path.resolve(startDir);
  const { root } = path.parse(current);

  while (true) {
    if ((await locateConfig(current)).exists) {
      return current;
    }
    if (current === root) {
      return null;
    }
    current = path.dirname(current);
  }
}

export async function resolveProjectDir(cwd, { forInstall = false } = {}) {
  const start = path.resolve(cwd);

  if (!forInstall) {
    const configRoot = await findConfigRoot(start);
    if (configRoot) {
      return configRoot;
    }
  }

  const gitRoot = await findGitRoot(start);
  return gitRoot ?? start;
}

export function resolveFromProject(projectDir, targetPath) {
  if (path.isAbsolute(targetPath)) {
    return targetPath;
  }
  return path.resolve(projectDir, targetPath);
}
