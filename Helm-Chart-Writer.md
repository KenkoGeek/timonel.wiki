# Helm Chart Writer (`helmChartWriter.ts`)

The `HelmChartWriter` class is a utility for generating a complete Helm chart structure from a set of inputs. It handles the creation of directories, `Chart.yaml`, `values.yaml` files (including environment-specific ones), Kubernetes manifests, and other standard Helm chart files.

## `HelmChartWriter.write(opts)`

This is the main static method that orchestrates the entire chart writing process.

- `opts`: An object of type `HelmChartWriteOptions` that contains all the necessary information to generate the chart.

### `HelmChartWriteOptions` Interface

- `outDir`: The output directory where the chart will be created.
- `meta`: An object of type `HelmChartMeta` for generating `Chart.yaml`.
- `defaultValues`: The default `values.yaml` content.
- `envValues`: Environment-specific values (e.g., `values-dev.yaml`).
- `assets`: An array of `SynthAsset` objects representing Kubernetes manifests.
- `helpersTpl`: Content for the `_helpers.tpl` file.
- `notesTpl`: Content for the `NOTES.txt` file.
- `valuesSchema`: A JSON schema for `values.yaml` validation.

### `HelmChartMeta` Interface

This interface defines the metadata for the `Chart.yaml` file, including:

- `name`
- `version`
- `description`
- `appVersion`
- `dependencies`
- And other standard Helm chart metadata fields.

### `SynthAsset` Interface

Represents a Kubernetes manifest to be written to the chart.

- `id`: The filename for the manifest.
- `yaml`: The YAML content of the manifest.
- `target`: The destination directory (`templates` or `crds`).

## Workflow

1. **Validate Paths**: Ensures the output directory is safe.
2. **Create Directories**: Creates the `templates` and `crds` directories.
3. **Write Files**: Writes all the necessary chart files:
    - `Chart.yaml`
    - `values.yaml`
    - `values-{env}.yaml` for each environment.
    - Kubernetes manifests in the `templates` or `crds` directory.
    - `templates/_helpers.tpl`
    - `templates/NOTES.txt`
    - `values.schema.json`
    - `.helmignore`

## Security

The writer includes security measures, such as path validation and sanitization of environment names and asset IDs, to prevent path traversal and other vulnerabilities.
