# ai-methodology

CLI para **instalar, configurar, validar y actualizar** una metodología de desarrollo de software con agentes de IA.

La herramienta administra los archivos de la metodología. Los agentes Diseñador y Ejecutor los utilizan para trabajar en cada proyecto. El proceso no está acoplado a un producto concreto.

## Requisitos

- Node.js 20 o superior
- Linux en la primera versión (la arquitectura evita dependencias innecesarias del sistema operativo)

## Instalación

```bash
npm install -g ai-methodology
ai-methodology --help
```

## Uso

Desde la raíz de un repositorio:

```bash
ai-methodology install
ai-methodology validate
ai-methodology config --show
ai-methodology update
```

`install` es idempotente: no duplica archivos ni sobrescribe en silencio personalizaciones locales.

## Qué instala en un proyecto

```text
proyecto/
├── .ai-methodology/            # metodología: ignorada por Git
│   ├── .gitignore
│   ├── config.json
│   ├── manifest.json
│   ├── current-task.md
│   ├── agents/
│   │   ├── designer.md
│   │   ├── executor.md
│   │   └── pka.md
│   └── docs/
│       ├── README.md
│       ├── development-workflow.md
│       ├── git-workflow.md
│       ├── planning-user-stories.md
│       └── project-foundation.md
└── docs/
    └── knowledge/              # conocimiento: parte del proyecto
        └── planning/
            ├── epics/
            └── roadmap.md
```

Los archivos de la metodología quedan dentro de `.ai-methodology/`, y su `.gitignore` interno evita que se versionen, sin tocar el del proyecto. Para versionar alguno, añade excepciones en ese archivo; el instalador no lo sobrescribe.

La base de conocimiento (con épicas y roadmap) pertenece al proyecto y se versiona con él. Su ubicación se registra en `knowledge.source.path`; `update` nunca la mueve.

Las rutas de agentes y documentos pueden personalizarse. El manifiesto registra hashes para que `update` distinga archivos administrados de cambios locales.

## Configuración

Cada proyecto tiene un `.ai-methodology/config.json`. Las rutas son relativas a la raíz del proyecto. Esquema de la primera versión:

```json
{
  "version": 1,
  "project": {
    "name": "mi_proyeto"
  },
  "knowledge": {
    "source": {
      "type": "local",
      "path": "docs/knowledge"
    },
    "graph": {
      "provider": "graphify",
      "enabled": true
    }
  },
  "planning": {
    "unit": "epic",
    "epics": {
      "path": "planning/epics"
    },
    "roadmap": {
      "path": "planning/roadmap.md"
    }
  },
  "workflow": {
    "current_task": {
      "path": ".ai-methodology/current-task.md"
    }
  }
}
```

`planning.epics.path` y `planning.roadmap.path` son relativas a `knowledge.source.path`.

Campos opcionales:

- `project.description`
- `paths.agents` (por defecto `.ai-methodology/agents`)
- `paths.methodology` (por defecto `.ai-methodology/docs`)

```bash
ai-methodology config --show
ai-methodology config --set knowledge.graph.enabled true
```

## Actualizar

```bash
npm install -g ai-methodology@latest
ai-methodology update --dry-run
ai-methodology update
```

Las versiones 0.2.0 y anteriores repartían los archivos entre `.agents/`, `docs/` y la raíz. `update` los detecta, los mueve a `.ai-methodology/` con sus cambios locales y luego actualiza su contenido. Conserva las rutas personalizadas y la base de conocimiento; si un destino ya existe, no mueve nada.

Si los archivos movidos estaban versionados, Git mostrará su borrado en las rutas anteriores. Si `.ai-methodology/` ya tenía archivos versionados, ejecuta `git rm -r --cached .ai-methodology`.

## Comandos

| Comando | Responsabilidad |
| --- | --- |
| `install` | Detecta el proyecto, pregunta lo necesario, escribe archivos y valida |
| `config` | Consulta o modifica la configuración con validación previa al guardado |
| `validate` | Comprueba config, agentes, documentos, rutas y Graphify si está habilitado |
| `update` | Actualiza archivos administrados y su ubicación sin destruir cambios locales |

Códigos de salida de `validate`: `0` válido (con o sin advertencias), `1` inválido. `--strict` trata advertencias como error.

Graphify no es obligatorio. Si `knowledge.graph.enabled` es `false`, su ausencia no es un error.

## Alcance de la primera versión

Incluido: instalación, configuración JSON, validación, actualización segura, plantillas Markdown, planificación por épicas, Graphify opcional.

Fuera de alcance: GUI, servidor, base de datos, ejecución automática de agentes, proveedor de IA concreto, Notion, plugins externos.

## Desarrollo

Si deseas contribuir al proyecto o probar cambios en el código fuente, clona el repositorio e instala el paquete localmente:

```bash
npm link
```

Para ejecutar las pruebas:

```bash
npm test
```

También puedes ejecutar la CLI directamente desde el repositorio:

```bash
node bin/ai-methodology.js --help
```

Las plantillas de la metodología se encuentran en `templates/` y el código de la CLI en `src/`.

Las contribuciones deben mantener separadas las reglas de la metodología y la lógica del instalador.