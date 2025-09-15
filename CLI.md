# Timonel CLI

The `timonel` or `tl` command-line interface (CLI) is the primary way to interact with Timonel projects. It provides a set of commands for initializing, validating, synthesizing, and deploying Helm charts.

## Commands

### `init <name>`

Initializes a new Timonel project.

- `name`: The name of the project to create.

This command creates a new directory with the specified name and scaffolds a basic Timonel project, including a `chart.ts` file and a `timonel.json` configuration file.

### `validate <projectDir>`

Validates a Timonel project.

- `projectDir`: The directory of the project to validate.

This command checks the project for common errors, such as invalid Kubernetes names and labels.

### `synth <projectDir> [outDir]`

Synthesizes a Helm chart from a Timonel project.

- `projectDir`: The directory of the project to synthesize.
- `outDir` (optional): The directory to output the synthesized chart to. Defaults to `dist`.

This command executes the `chart.ts` file and generates a Helm chart in the specified output directory.

### `diff <chartDir> <tempDir>`

Compares a synthesized chart with an existing one.

- `chartDir`: The directory of the existing chart.
- `tempDir`: The directory of the synthesized chart to compare against.

This command is useful for seeing the differences between a newly generated chart and a previously deployed version.

### `deploy <projectDir> <release>`

Deploys a synthesized chart to a Kubernetes cluster.

- `projectDir`: The directory of the project to deploy.
- `release`: The name of the release.

This command first synthesizes the chart and then uses Helm to deploy it to the currently configured Kubernetes cluster.

### `package <chartDir> [out]`

Packages a Helm chart.

- `chartDir`: The directory of the chart to package.
- `out` (optional): The directory to output the packaged chart to.

This command uses Helm to package the chart into a `.tgz` file.

### `umbrella`

Manages umbrella charts.

#### `umbrella init <name>`

Initializes a new umbrella chart.

- `name`: The name of the umbrella chart.

#### `umbrella add <subchart-name>`

Adds a subchart to an umbrella chart.

- `subchart-name`: The name of the subchart to add.

#### `umbrella synth [outDir]`

Synthesizes an umbrella chart.

- `outDir` (optional): The directory to output the synthesized chart to. Defaults to `dist`.

## Flags

- `--dry-run`: Perform a dry run without making any actual changes.
- `--silent`: Suppress all output.
- `--env <env>`: Specify an environment to use for environment-specific values.
- `--version-bump <version>`: Set a specific version for the chart.
- `--set <key=value>`: Set a value in the chart's `values.yaml` file.
- `--version`, `-v`: Show the current version of the Timonel CLI.
- `--help`, `-h`: Show the help message.
