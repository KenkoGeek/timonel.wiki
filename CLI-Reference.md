# CLI Reference

The `tl` command is Timonel's convenience layer for scaffolding, synthesis, Helm validation, and
Helm deployment. The library API remains the primary product surface.

For reproducible project usage, prefer the local binary:

```bash
pnpm exec tl --help
```

## Commands

### `tl init <chart-name>`

Creates a chart directory containing `chart.ts`.

```bash
pnpm exec tl init orders
```

Chart names must be lowercase, start with a letter, contain only letters, numbers, and dashes, and
fit Timonel's Helm name validation.

The generated file is a scaffold. It currently contains compatibility-oriented object manifests and
lower-level Helm helpers. For maintained application code, prefer refactoring new resources to
native cdk8s-plus constructs as described in [CLI Simple Chart](Cli-Simple-Chart).

### `tl synth [chartDir] [outDir]`

Executes a chart definition and writes a Helm chart.

Typical usage:

```bash
pnpm exec tl synth orders orders/dist
```

If the first positional path contains `chart.ts`, Timonel treats it as the chart directory.
Otherwise, for backward compatibility, the first positional argument can be interpreted as the
output directory.

When no output directory is supplied, the chart's `dist` directory is used.

### `tl validate`

Runs `helm lint .` in the current chart directory.

```bash
cd orders/dist
pnpm exec tl validate
```

With environment-specific values:

```bash
pnpm exec tl validate --env production
```

This selects `values-production.yaml`.

With Helm value overrides:

```bash
pnpm exec tl validate \
  --set image.tag=1.2.3 \
  --set replicas=3
```

### `tl deploy <release> [namespace]`

Runs Helm's upgrade/install flow for the current chart.

```bash
cd orders/dist
pnpm exec tl deploy orders orders
```

The command is equivalent in intent to:

```text
helm upgrade --install <release> . [--namespace <namespace>]
```

Release names and namespaces are validated before invocation.

Environment values and overrides are supported:

```bash
pnpm exec tl deploy orders orders \
  --env production \
  --set image.tag=1.2.3
```

The CLI does not create a namespace automatically unless your chart or Helm invocation behavior does
so separately.

### `tl templates`

Lists the built-in scaffold categories.

```bash
pnpm exec tl templates
```

In silent mode, the command emits JSON:

```bash
pnpm exec tl templates --silent
```

### `tl umbrella init <name>`

Creates an umbrella project containing:

```text
<name>/
├── umbrella.ts
├── umbrella.config.json
└── charts/
```

```bash
pnpm exec tl umbrella init commerce
```

### `tl umbrella add <subchart>`

Run this inside an umbrella project:

```bash
cd commerce
pnpm exec tl umbrella add catalog
pnpm exec tl umbrella add orders
```

The command creates `charts/<subchart>/chart.ts`, updates `umbrella.config.json`, and updates the
umbrella TypeScript source with the new subchart import/entry.

Nested subchart paths are validated to stay under the umbrella's `charts/` directory.

### `tl umbrella synth [outDir]`

Generates the umbrella chart.

```bash
pnpm exec tl umbrella synth dist
```

The default mode is `dependencies`:

```bash
pnpm exec tl umbrella synth dist --mode dependencies
```

Inline mode copies subchart templates under the parent templates tree instead of retaining local
Helm dependencies:

```bash
pnpm exec tl umbrella synth dist --mode inline
```

For programmatic applications, `UmbrellaRutter` is usually simpler and more explicit than the CLI
scaffold. See [Umbrella Chart Examples](Examples-Umbrella-Charts).

### `tl help`

Prints command usage:

```bash
pnpm exec tl help
```

`--help` and `-h` are also accepted.

## Flags

### `--dry-run`

Requests a no-write/no-deploy preview for command paths that support dry-run behavior.

```bash
pnpm exec tl synth --dry-run
```

Do not assume `--dry-run` validates the final Helm chart; still run `helm lint` and
`helm template` for rendered-output validation.

### `--silent`

Suppresses normal CLI logging where supported. Useful in automation.

```bash
pnpm exec tl synth --silent
```

### `--env <environment>`

Selects `values-<environment>.yaml` for Helm validation/deployment operations.

Environment names are sanitized and limited to alphanumeric characters, hyphens, and underscores.

### `--set <key=value>`

May be repeated:

```bash
pnpm exec tl deploy orders orders \
  --set image.tag=1.2.3 \
  --set autoscaling.enabled=true
```

Timonel validates the basic `key=value` shape before passing the value to Helm.

### `--mode <dependencies|inline>`

Controls umbrella synthesis only.

## A complete CLI workflow

```bash
# Scaffold
pnpm exec tl init orders

# Edit orders/chart.ts

# Generate
pnpm exec tl synth orders orders/dist

# Validate the final Helm output
helm lint orders/dist
helm template orders orders/dist

# Deploy only after review
cd orders/dist
pnpm exec tl deploy orders orders
```

## Security behavior

The CLI includes validation around:

- chart names;
- release names;
- Kubernetes namespaces;
- `--set` syntax;
- output paths;
- umbrella subchart paths;
- environment filenames.

These checks reduce command/path injection risk, but they do not replace normal Kubernetes RBAC,
Helm review, admission policies, or supply-chain controls.

## Troubleshooting

### `chart.ts not found`

Run synthesis from the project or pass the chart directory explicitly:

```bash
pnpm exec tl synth ./orders ./orders/dist
```

### `helm` not found

`tl validate` and `tl deploy` call your local Helm binary. Install Helm and make sure it is on
`PATH`.

### Generated scaffold is using lower-level helpers

That is expected for the current CLI generator. The scaffold remains compatible, but the preferred
architecture for new resources is `Rutter.getChart()` plus cdk8s-plus constructs.

### Need more control than the CLI exposes

Use the library API directly. See [Quick Start](Quick-Start) and [API Reference](API-Reference).
