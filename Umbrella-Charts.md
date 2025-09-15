# Umbrella Charts (`umbrella.ts` & `umbrellaRutter.ts`)

Timonel provides a powerful mechanism for creating and managing Helm umbrella charts
through the `UmbrellaRutter` class and the `createUmbrella` factory function. An
umbrella chart is a single Helm chart that bundles multiple subcharts, allowing you
to manage a complex application with many components as a single unit.

## Key Concepts

- **Umbrella Chart**: A parent Helm chart that lists other charts as dependencies.
- **Subchart**: A component chart managed by a `Rutter` instance.
- **`UmbrellaRutter`**: A class that orchestrates the creation of the entire umbrella chart structure, including the parent chart and all subchart directories.

## `createUmbrella` Function

File: `src/lib/umbrella.ts`

This is the primary factory function for creating an `UmbrellaRutter` instance.

```typescript
import { createUmbrella } from './umbrella.js';

const umbrella = createUmbrella({
  meta: { name: 'my-umbrella', version: '1.0.0' },
  subcharts: [
    // ... subchart definitions
  ]
});
```

## `UmbrellaRutter` Class

File: `src/lib/umbrellaRutter.ts`

This class contains the core logic for assembling and writing the umbrella chart.

### `UmbrellaRutterProps` Interface

This interface defines the configuration required to create an umbrella chart:

```typescript
interface UmbrellaRutterProps {
  meta: HelmChartMeta; // Metadata for the parent chart (name, version, etc.)
  subcharts: SubchartSpec[]; // An array of subchart definitions
  defaultValues?: Record<string, unknown>; // Default values for the parent values.yaml
  envValues?: Record<string, Record<string, unknown>>; // Environment-specific values
}
```

### `SubchartSpec` Interface

Each subchart in the `subcharts` array must conform to this interface:

```typescript
interface SubchartSpec {
  name: string; // The name of the subchart directory
  rutter: Rutter; // The Rutter instance that generates this subchart
  version?: string; // The version of the subchart (defaults to 0.1.0)
  condition?: string; // A Helm condition to enable/disable the subchart (e.g., 'my-subchart.enabled')
  tags?: string[]; // Helm tags for grouping
  repository?: string; // The repository URL (defaults to `file://./charts/<name>`)
}
```

### `write(outDir: string)` Method

This is the main method that generates the complete umbrella chart.

**Example**:

```typescript
umbrella.write('./dist/my-app');
```

When called, it performs the following actions:

1. **Validates Paths**: Ensures the output directory is safe.
2. **Creates Directories**: Creates the `outDir` and a `charts/` subdirectory inside it.
3. **Writes Subcharts**: Iterates through each `SubchartSpec` and calls the `write()` method of the associated `Rutter` instance, placing each subchart into the `charts/` directory.
4. **Writes Parent `Chart.yaml`**: Generates the main `Chart.yaml` file, automatically populating the `dependencies` section based on the `subcharts` array.
5. **Writes Parent `values.yaml`**: Creates the main `values.yaml` file, including any `defaultValues` and creating a placeholder for each subchart.
6. **Writes Environment Values**: If `envValues` are provided, it generates `values-<env>.yaml` files for each environment, merging them with the base values.
7. **Writes `NOTES.txt`**: Creates a default `templates/NOTES.txt` file with helpful information about the subcharts.

## Full Example

```typescript
import { Rutter } from './rutter.js';
import { createUmbrella } from './umbrella.js';

// 1. Create Rutter instances for each subchart
const frontend = new Rutter({ chart: new Chart(new App(), 'frontend') });
// ... add resources to frontend chart

const backend = new Rutter({ chart: new Chart(new App(), 'backend') });
// ... add resources to backend chart

// 2. Define the umbrella chart
const umbrella = createUmbrella({
  meta: {
    name: 'my-complex-app',
    version: '1.2.3',
    appVersion: '2.0.0',
  },
  subcharts: [
    {
      name: 'frontend-app',
      rutter: frontend,
      condition: 'frontend-app.enabled',
      tags: ['ui'],
    },
    {
      name: 'backend-api',
      rutter: backend,
      condition: 'backend-api.enabled',
      tags: ['api'],
    },
  ],
  defaultValues: {
    global: {
      domain: 'example.com',
    },
  },
  envValues: {
    production: {
      global: {
        domain: 'prod.example.com',
      },
      'backend-api': {
        replicaCount: 3,
      },
    },
  },
});

// 3. Write the umbrella chart to the filesystem
umbrella.write('./dist/my-complex-app');
```

This would generate a directory structure like:

```
./dist/my-complex-app/
├── Chart.yaml
├── values.yaml
├── values-production.yaml
├── charts/
│   ├── frontend-app/
│   │   └── ... (contents of the frontend chart)
│   └── backend-api/
│       └── ... (contents of the backend chart)
└── templates/
    └── NOTES.txt
```

## CLI Usage Example

Timonel provides a CLI interface for creating and managing umbrella charts. Here's a step-by-step example of how to create an umbrella chart from scratch using the CLI:

### 1. Initialize a New Umbrella Project

```bash
npx tsx src/cli.ts umbrella init my-umbrella-project
```

This command creates a new umbrella chart project with the following structure:

```
my-umbrella-project/
├── umbrella.ts          # Main umbrella configuration file
├── umbrella.config.json # Subchart registry
└── charts/              # Directory for subcharts
```

### 2. Add Subcharts to the Umbrella

```bash
cd my-umbrella-project
npx tsx ../src/cli.ts umbrella add frontend
npx tsx ../src/cli.ts umbrella add backend
```

Each `add` command:
- Creates a new subchart directory in `charts/`
- Generates a `chart.ts` file for the subchart
- Updates `umbrella.config.json` with the new subchart registration
- Creates necessary support files (`lib/helm.js`)

### 3. Configure the Umbrella Chart

Edit the `umbrella.ts` file to import and configure your subcharts:

```typescript
import { createUmbrella } from '../src/index';

// Import subcharts (these will be created with 'tl umbrella add')
import { rutter as frontend } from './charts/frontend/chart';
import { rutter as backend } from './charts/backend/chart';

const subcharts = [
  { name: 'frontend', rutter: frontend },
  { name: 'backend', rutter: backend },
];

const umbrella = createUmbrella({
  meta: {
    name: 'my-umbrella-project',
    version: '0.1.0',
  },
  subcharts,
});

export const run = () => {
  const outputDir = './dist';
  umbrella.write(outputDir);
  console.log(`Umbrella chart written to ${outputDir}`);
};
```

### 4. Synthesize the Umbrella Chart

```bash
npx tsx ../src/cli.ts umbrella synth
```

This command:
- Executes the `run()` function from `umbrella.ts`
- Generates the complete Helm chart structure in the `dist/` directory
- Creates all necessary Kubernetes manifests for each subchart

### 5. Verify the Generated Structure

After synthesis, you'll have a complete Helm umbrella chart:

```
dist/
├── Chart.yaml                    # Main chart metadata with dependencies
├── values.yaml                   # Default values
├── values-dev.yaml              # Development environment values
├── values-prod.yaml             # Production environment values
├── charts/
│   ├── frontend/
│   │   ├── Chart.yaml
│   │   ├── values.yaml
│   │   ├── .helmignore
│   │   └── templates/
│   │       ├── _helpers.tpl
│   │       ├── deployment.yaml
│   │       └── service.yaml
│   └── backend/
│       ├── Chart.yaml
│       ├── values.yaml
│       ├── .helmignore
│       └── templates/
│           ├── _helpers.tpl
│           ├── deployment.yaml
│           └── service.yaml
└── templates/
    └── NOTES.txt
```

### Key Features of CLI-Generated Umbrella Charts

- **Automatic Dependency Management**: The `Chart.yaml` file automatically includes all subcharts as dependencies
- **Environment-Specific Values**: Separate values files for different environments (dev, prod)
- **Complete Kubernetes Manifests**: Each subchart includes deployment, service, and helper templates
- **Helm Best Practices**: Generated charts follow Helm conventions and best practices

### Example Generated Chart.yaml

```yaml
apiVersion: v2
name: my-umbrella-project
description: my-umbrella-project umbrella chart
type: application
version: 0.1.0
appVersion: 1.0.0
keywords: []
dependencies:
  - name: frontend
    version: 0.1.0
    repository: file://./charts/frontend
  - name: backend
    version: 0.1.0
    repository: file://./charts/backend
```

This CLI workflow provides a streamlined way to create, manage, and deploy complex multi-service applications using Helm umbrella charts with Timonel.
