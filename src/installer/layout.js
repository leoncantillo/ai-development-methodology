import path from "node:path";
import { mkdir } from "node:fs/promises";
import { getAgentPath, getMethodologyPath } from "../config/defaults.js";
import { METHODOLOGY_ROOT } from "../core/constants.js";
import { resolveFromProject } from "../core/project.js";
import { pathExists, writeText } from "../utils/fs.js";

const GITIGNORE_CONTENT = `# Archivos de ai-methodology: no se versionan con el proyecto.
# Para versionar una parte, añade excepciones debajo, por ejemplo:
#   !/config.json
*
`;

/** Si el archivo ya existe se respeta, para que el equipo pueda ajustar qué versiona. */
export async function ensureGitignore(projectDir) {
  const file = path.join(projectDir, METHODOLOGY_ROOT, ".gitignore");
  if (!(await pathExists(file))) {
    await writeText(file, GITIGNORE_CONTENT);
  }
}

export async function ensureConfiguredLayout(projectDir, config) {
  const knowledgeRoot = resolveFromProject(projectDir, config.knowledge.source.path);
  const currentTask = resolveFromProject(projectDir, config.workflow.current_task.path);

  await ensureGitignore(projectDir);
  await mkdir(knowledgeRoot, { recursive: true });
  await mkdir(path.join(knowledgeRoot, config.planning.epics.path), { recursive: true });
  await mkdir(path.dirname(path.join(knowledgeRoot, config.planning.roadmap.path)), {
    recursive: true,
  });
  await mkdir(path.dirname(currentTask), { recursive: true });
  await mkdir(resolveFromProject(projectDir, getAgentPath(config)), { recursive: true });
  await mkdir(resolveFromProject(projectDir, getMethodologyPath(config)), { recursive: true });
}
