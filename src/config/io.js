import { CONFIG_FILENAME } from "../core/constants.js";
import { CliError } from "../core/errors.js";
import { readJson, writeJson } from "../utils/fs.js";
import { locateConfig } from "../core/project.js";
import { publicConfig, withLegacyPaths } from "./defaults.js";
import { normalizeConfig } from "./normalize.js";
import { assertValidConfig } from "./schema.js";

export async function loadConfig(projectDir) {
  const { file, exists, legacy } = await locateConfig(projectDir);
  if (!exists) {
    throw new CliError(
      `No se encontró ${CONFIG_FILENAME} en ${projectDir}. Ejecuta \`ai-methodology install\` primero.`
    );
  }

  let parsed;
  try {
    parsed = await readJson(file);
  } catch (error) {
    throw new CliError(`No se pudo leer ${file}: ${error.message}`);
  }

  const config = assertValidConfig(parsed);
  return normalizeConfig(legacy ? withLegacyPaths(config) : config);
}

export async function saveConfig(projectDir, config) {
  const valid = assertValidConfig(normalizeConfig(config));
  const { file } = await locateConfig(projectDir);
  await writeJson(file, publicConfig(valid));
  return valid;
}
