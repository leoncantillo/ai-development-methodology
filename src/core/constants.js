// Los archivos propios de la metodología viven en esta carpeta, separados del proyecto.
export const METHODOLOGY_ROOT = ".ai-methodology";
export const CONFIG_FILENAME = `${METHODOLOGY_ROOT}/config.json`;
export const MANIFEST_FILENAME = "manifest.json";
export const SCHEMA_VERSION = 1;

export const ONBOARDING_DIR = `${METHODOLOGY_ROOT}/onboarding`;
export const ONBOARDING_PROGRESS_FILENAME = "progress.json";
export const ONBOARDING_RESPONSES_FILENAME = "responses.json";

export const DEFAULT_PATHS = {
  agents: `${METHODOLOGY_ROOT}/agents`,
  methodology: `${METHODOLOGY_ROOT}/docs`,
  // El conocimiento pertenece al proyecto: queda fuera de la carpeta y se versiona.
  knowledge: "docs/knowledge",
  currentTask: `${METHODOLOGY_ROOT}/current-task.md`,
};

// Ubicaciones de las versiones <= 0.2.0, cuando los archivos se repartían por el proyecto.
export const LEGACY_CONFIG_FILENAME = "ai-methodology.config.json";
export const LEGACY_PATHS = {
  agents: ".agents/workflow",
  methodology: "docs/ai-development-methodology",
  currentTask: "current-task.md",
};

export const DEFAULT_FILENAMES = {
  currentTask: "current-task.md",
  roadmap: "roadmap.md",
};

export const DEFAULT_CONFIG = {
  version: SCHEMA_VERSION,
  project: {
    name: "",
  },
  knowledge: {
    source: {
      type: "local",
      path: DEFAULT_PATHS.knowledge,
    },
    graph: {
      provider: "graphify",
      enabled: false,
    },
  },
  planning: {
    unit: "epic",
    epics: {
      path: "planning/epics",
    },
    roadmap: {
      path: "planning/roadmap.md",
    },
  },
  workflow: {
    current_task: {
      path: DEFAULT_PATHS.currentTask,
    },
  },
};

export const METHODOLOGY_DOCUMENTS = [
  "README.md",
  "development-workflow.md",
  "git-workflow.md",
  "planning-user-stories.md",
  "project-foundation.md",
];

export const AGENT_FILES = [
  { template: "agents/workflow/designer.md", name: "designer.md" },
  { template: "agents/workflow/executor.md", name: "executor.md" },
  { template: "agents/workflow/pka.md", name: "pka.md" },
];

export const SETTABLE_PATHS = new Set([
  "project.name",
  "project.description",
  "knowledge.source.type",
  "knowledge.source.path",
  "knowledge.graph.provider",
  "knowledge.graph.enabled",
  "planning.unit",
  "planning.epics.path",
  "planning.roadmap.path",
  "workflow.current_task.path",
  "paths.agents",
  "paths.methodology",
]);
