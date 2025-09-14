# Helm Chart Writer (`helmChartWriter.ts`)

The `HelmChartWriter` class provides static methods for generating a complete Helm chart structure, including `Chart.yaml`, `values.yaml`, Kubernetes manifests, and auxiliary files. It ensures that the generated charts adhere to Helm chart specifications and best practices.

## Key Features

- **Complete Chart Generation**: Creates all necessary files and directories for a valid Helm chart.
- **Metadata Handling**: Manages `Chart.yaml` content based on provided metadata.
- **Value Management**: Supports default values and environment-specific value overrides.
- **Asset Placement**: Organizes Kubernetes manifests into `templates/` or `crds/` directories.
- **Helper and Notes Files**: Integrates Helm helper templates (`_helpers.tpl`) and release notes (`NOTES.txt`).
- **Schema Validation**: Supports `values.schema.json` for value validation.
- **Security**: Utilizes `SecurityUtils` for path validation to prevent directory traversal vulnerabilities.

## Interfaces

### `HelmChartMeta`

Defines the metadata for a Helm chart, used to generate the `Chart.yaml` file.

```typescript
export interface HelmChartMeta {
  name: string;
  version: string;
  description?: string;
  appVersion?: string;
  type?: 'application' | 'library';
  kubeVersion?: string;
  keywords?: string[];
  home?: string;
  sources?: string[];
  maintainers?: { name: string; email?: string; url?: string }[];
  icon?: string;
  dependencies?: Array<{
    name: string;
    version: string;
    repository: string;
    alias?: string;
    condition?: string | string[];
    tags?: string[];
    importValues?: unknown;
  }>;
}
```

### `EnvValuesMap`

Represents a mapping of environment names to their respective value overrides.

```typescript
export interface EnvValuesMap {
  [env: string]: Record<string, unknown>;
}
```

### `SynthAsset`

Describes a synthesized Kubernetes manifest that will be included in the Helm chart.

```typescript
export interface SynthAsset {
  id: string;
  yaml: string;
  target?: 'templates' | 'crds';
  singleFile?: boolean;
}
```

### `HelmChartWriteOptions`

Specifies the options for writing a complete Helm chart.

```typescript
export interface HelmChartWriteOptions {
  outDir: string;
  meta: HelmChartMeta;
  defaultValues?: Record<string, unknown> | undefined;
  envValues?: EnvValuesMap | undefined;
  assets: SynthAsset[];
  helpersTpl?: string | HelperDefinition[];
  notesTpl?: string;
  valuesSchema?: Record<string, unknown>;
}
```

### `HelperDefinition`

Defines a Helm template helper.

```typescript
export interface HelperDefinition {
  name: string;
  body: string;
}
```

## `HelmChartWriter` Class

### Static Method: `write(opts: HelmChartWriteOptions): void`

Writes a complete Helm chart to the specified output directory. This method creates the necessary directory structure and all required files for a valid Helm chart.

**Parameters**:

- `opts`: An object of type `HelmChartWriteOptions` containing all configurations for the chart.

**Example**:

```typescript
import { HelmChartWriter } from '@timonel/core';

HelmChartWriter.write({
  outDir: './dist/my-chart',
  meta: {
    name: 'my-app',
    version: '1.0.0',
    description: 'My application Helm chart',
  },
  defaultValues: { replicas: 3 },
  assets: [
    { id: 'deployment', yaml: 'apiVersion: apps/v1\nkind: Deployment\n...\n' },
  ],
  helpersTpl: `{{ define "my-app.labels" }}{{ end }}`, // Example helper
  notesTpl: 'Thank you for installing my-app!',
});
```

## Internal Methods

The `HelmChartWriter` class uses several private static methods to manage the chart writing process:

- `createDirectories(outDir: string): void`: Creates the basic directory structure (`templates/`, `crds/`).
- `writeChartYaml(outDir: string, meta: HelmChartMeta): void`: Writes the `Chart.yaml` file.
- `writeValuesFiles(outDir: string, defaultValues: Record<string, unknown>, envValues: EnvValuesMap): void`: Writes `values.yaml` and environment-specific `values-ENV.yaml` files.
- `writeAssets(outDir: string, assets: SynthAsset[]): void`: Writes Kubernetes manifests to the `templates/` or `crds/` directories.
- `writeHelpers(outDir: string, helpersTpl?: string | HelperDefinition[]): void`: Writes the `_helpers.tpl` file.
- `writeNotes(outDir: string, notesTpl?: string): void`: Writes the `NOTES.txt` file.
- `writeSchema(outDir: string, valuesSchema?: Record<string, unknown>): void`: Writes the `values.schema.json` file.
- `writeHelmIgnore(outDir: string): void`: Writes the `.helmignore` file.

## Security Considerations

The `HelmChartWriter` uses `SecurityUtils.validatePath` to ensure that output directory paths are safe and do not lead to directory traversal vulnerabilities. This is crucial for maintaining the integrity and security of the file system when generating Helm charts.
