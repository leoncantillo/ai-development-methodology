import { loadConfig } from "../config/io.js";
import { getPackageVersion } from "../core/package.js";
import { resolveProjectDir } from "../core/project.js";
import { applyManagedPlan } from "../installer/apply.js";
import { CONFIG_FILENAME, LEGACY_CONFIG_FILENAME, METHODOLOGY_ROOT } from "../core/constants.js";
import { CliError } from "../core/errors.js";
import { applyMigration, planMigration } from "../installer/migrate.js";
import { planManagedFiles } from "../installer/plan.js";
import { printValidation } from "../cli/output.js";
import { runChecks, summarizeChecks } from "../validator/checks.js";

function printMigration(migration) {
  console.log(`Estructura anterior detectada. Movimientos a ${METHODOLOGY_ROOT}/:`);
  for (const { from, to } of migration.moves) {
    console.log(`  ${from} -> ${to}`);
  }
  console.log(`  ${LEGACY_CONFIG_FILENAME} -> ${CONFIG_FILENAME}`);
  console.log(`\nBase de conocimiento (no se mueve): ${migration.config.knowledge.source.path}`);
  if (migration.kept.length > 0) {
    console.log("Rutas personalizadas que se conservan:");
    for (const item of migration.kept) {
      console.log(`  ${item.setting}: ${item.path}`);
    }
  }
  if (migration.blocked.length > 0) {
    throw new CliError(
      `\nNo se movió nada porque estos destinos ya existen:\n- ${migration.blocked.map((item) => item.to).join("\n- ")}`
    );
  }
}

export async function updateCommand({ cwd, flags }) {
  const projectDir = await resolveProjectDir(cwd);
  const migration = await planMigration(projectDir);
  if (migration) {
    printMigration(migration);
    if (flags["dry-run"]) {
      console.log("\nDespués se actualizará el contenido de los archivos administrados.");
      return 0;
    }
    await applyMigration(projectDir, migration);
    console.log(
      `\nArchivos movidos. ${METHODOLOGY_ROOT}/ queda ignorada por Git.\n` +
        "Si estaban versionados, Git mostrará su borrado en las rutas anteriores.\n" +
        `Si ${METHODOLOGY_ROOT}/ ya tenía archivos versionados: git rm -r --cached ${METHODOLOGY_ROOT}\n`
    );
  }

  const config = await loadConfig(projectDir);
  const version = await getPackageVersion();
  const { plan, manifest } = await planManagedFiles(projectDir, config);

  console.log(`Versión del paquete: ${version}`);
  console.log(`Versión instalada: ${manifest?.packageVersion ?? "desconocida"}`);

  const missing = plan.filter((item) => item.status === "missing");
  const outdated = plan.filter((item) => item.status === "outdated");
  const current = plan.filter((item) => item.status === "current");
  const modified = plan.filter((item) => item.status === "modified");

  console.log(`\nActualizables: ${missing.length + outdated.length}`);
  console.log(`Al día: ${current.length}`);
  console.log(`Modificados localmente: ${modified.length}`);

  for (const item of [...missing, ...outdated]) {
    console.log(`  update  ${item.relative}`);
  }
  for (const item of modified) {
    console.log(`  conflict ${item.relative}`);
  }

  if (flags["dry-run"]) {
    return modified.length > 0 ? 1 : 0;
  }

  const applied = await applyManagedPlan(projectDir, plan, {
    overwriteLocal: Boolean(flags["overwrite-local"]),
  });

  console.log(`\nArchivos actualizados: ${applied.written.length}`);
  if (applied.conflicts.length > 0) {
    console.log("No se sobrescribieron archivos con cambios locales.");
    console.log("Revísalos y vuelve a ejecutar con `--overwrite-local` si corresponde.");
    if (migration) {
      console.log(`Pueden seguir mencionando ${LEGACY_CONFIG_FILENAME} en lugar de ${CONFIG_FILENAME}.`);
    }
  }

  const checks = await runChecks(projectDir);
  const summary = summarizeChecks(checks);
  printValidation(checks, summary);
  return summary.result === "invalid" || applied.conflicts.length > 0 ? 1 : 0;
}
