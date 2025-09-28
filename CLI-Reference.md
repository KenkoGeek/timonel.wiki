# CLI Reference

Complete reference for the Timonel CLI (`tl`) command-line interface.

## Table of Contents

- [Installation](#installation)
- [Command Overview](#command-overview)
- [Commands](#commands)
  - [init](#init)
  - [synth](#synth)
  - [help](#help)
- [Options](#options)
- [Examples](#examples)
- [Troubleshooting](#troubleshooting)

## Installation

### Global Installation (Recommended)

```bash
npm install -g timonel
```

### Local Installation

```bash
npm install timonel
npx tl --help
```

### Verify Installation

```bash
tl --help
# Output: Timonel CLI help information
```

## Command Overview

The Timonel CLI provides the following commands:

| Command | Description | Usage |
|---------|-------------|-------|
| `init` | Initialize a new chart project | `tl init <name>` |
| `synth` | Synthesize TypeScript to Helm chart | `tl synth [outDir]` |
| `validate` | Validate generated Helm chart (requires Helm chart in current dir) | `tl validate` |
| `deploy` | Deploy chart to Kubernetes using helm upgrade --install | `tl deploy <release> [namespace]` |
| `templates` | List available chart templates | `tl templates` |
| `umbrella` | Manage umbrella charts | `tl umbrella <subcommand>` |
| `help` | Show help information | `tl --help` or `tl -h` |

## Commands

### init

Creates a new Timonel chart project with the necessary directory structure and files.

#### Syntax

```bash
tl init <name>
```

#### Arguments

- `<name>` - Name of the chart project (required)

#### Examples

**Basic initialization:**
```bash
tl init my-web-app
```

**Create a chart with a specific name:**
```bash
tl init my-api-service
```

#### Generated Structure

```
my-web-app/
├── chart.ts              # Main chart definition
├── package.json          # Dependencies and scripts
├── tsconfig.json         # TypeScript configuration
├── .gitignore           # Git ignore rules
├── README.md            # Project documentation
└── dist/                # Generated Helm chart (after synth)
```

### synth

Compiles TypeScript chart definitions into standard Helm chart YAML files.

#### Syntax

```bash
tl synth [outDir]
```

#### Arguments

- `[outDir]` - Optional output directory for the chart (default: `./dist`)

#### Examples

**Basic synthesis:**
```bash
tl synth
```

**With custom output directory:**
```bash
tl synth ./helm-charts/my-app
```

**Synthesize from a specific chart directory:**
```bash
cd my-chart
tl synth
```

#### Output Structure

```
dist/
├── Chart.yaml           # Chart metadata
├── values.yaml          # Default values
├── templates/           # Kubernetes manifests
│   ├── _helpers.tpl     # Helm template helpers
│   ├── deployment.yaml  # Generated manifests
│   ├── service.yaml
│   └── ingress.yaml
└── README.md           # Generated documentation
```

### validate

Validates the generated Helm chart using `helm lint`. **Important:** This command runs `helm lint` on the current directory, so you must be in a directory containing a Helm chart (like `./dist`).

#### Syntax

```bash
tl validate
```

#### Examples

**Validate current chart (must be in Helm chart directory):**
```bash
cd dist
tl validate
```

**Note:** This command will fail if you're not in a directory containing `Chart.yaml`.

### deploy

Deploys a chart to Kubernetes using `helm upgrade --install`. **Important:** This command runs `helm upgrade --install` on the current directory, so you must be in a directory containing a Helm chart (like `./dist`).

#### Syntax

```bash
tl deploy <release> [namespace]
```

#### Arguments

- `<release>` - Name of the Helm release (required)
- `[namespace]` - Optional Kubernetes namespace

#### Examples

**Deploy to default namespace (must be in Helm chart directory):**
```bash
cd dist
tl deploy my-app
```

**Deploy to specific namespace:**
```bash
cd dist
tl deploy my-app production
```

**Note:** This command will fail if you're not in a directory containing `Chart.yaml`.

### templates

Lists available chart templates that can be used with `tl init`.

#### Syntax

```bash
tl templates
```

#### Examples

**List available templates:**
```bash
tl templates
```

**Output:**
```
Available templates:
  flexible-subchart - Flexible chart template with Rutter and addManifest()
                     Usage: tl init my-app
  umbrella-chart    - Umbrella chart for managing multiple subcharts
                     Usage: tl umbrella init my-app
```

### umbrella

Manages umbrella charts for complex multi-service applications.

#### Syntax

```bash
tl umbrella <subcommand>
```

#### Subcommands

| Subcommand | Description | Usage |
|------------|-------------|-------|
| `init` | Initialize umbrella chart structure | `tl umbrella init <name>` |
| `add` | Add subchart to umbrella | `tl umbrella add <subchart>` |
| `synth` | Synthesize umbrella chart | `tl umbrella synth [outDir] [--mode <dependencies|inline>]` |

#### Examples

**Initialize umbrella chart:**
```bash
tl umbrella init my-platform
```

**Add subchart to umbrella:**
```bash
tl umbrella add frontend-chart
```

**Synthesize umbrella chart (dependencies mode):**
```bash
tl umbrella synth
```

**Inline mode without subchart packages:**
```bash
tl umbrella synth --mode inline
```

#### Synth Modes

- **dependencies** (default): Generates a `charts/` directory and records each subchart as a Helm dependency while merging their values into `values.yaml`.
- **inline**: Flattens subcharts into the parent chart by copying their templates under `templates/<subchart-name>/` and removing Helm dependencies.

Set the mode explicitly with `--mode <dependencies|inline>` or via the `TIMONEL_UMBRELLA_MODE` environment variable.


### help

Shows help information for commands and options.

#### Syntax

```bash
tl --help
tl -h
tl <command> --help
tl <command> -h
```

#### Examples

**General help:**
```bash
tl --help
```

**Command-specific help:**
```bash
tl init --help
tl synth --help
```

## Options

### Global Options

These options can be used with any command:

| Option | Short | Description |
|--------|-------|-------------|
| `--help` | `-h` | Show help information |
| `--silent` | | Suppress output except errors |
| `--dry-run` | | Show what would be done without executing |
| `--env <environment>` | | Use environment-specific values |
| `--set <key=value>` | | Override values (can be used multiple times) |
| `--mode <dependencies|inline>` | | Umbrella synth output style (`dependencies` by default) |

> Note: `--mode` applies to `tl umbrella synth`.

### Examples with Options

**Silent mode for CI/CD:**
```bash
tl synth --silent
```

**Dry run to see what would happen:**
```bash
tl deploy my-app --dry-run
```

**Override values during synthesis:**
```bash
tl synth --set replicas=5 --set image.tag=v2.0.0
```

**Deploy with custom values:**
```bash
tl deploy my-app production --set service.port=8080
```

## Examples

### Complete Workflow

```bash
# 1. Initialize a new chart
tl init my-microservice

# 2. Navigate to the chart directory
cd my-microservice

# 3. Edit chart.ts to define your application
# ... edit chart.ts ...

# 4. Synthesize the chart
tl synth

# 5. Navigate to generated Helm chart directory
cd dist

# 6. Validate the generated chart
tl validate

# 7. Template the chart (dry run)
helm template my-microservice .

# 8. Deploy the chart
tl deploy my-microservice
```

### Development Workflow

```bash
# Start with a new chart
tl init my-app

# Edit your chart definition
# ... edit chart.ts ...

# Generate Helm chart
tl synth

# Navigate to Helm chart directory
cd dist

# Validate the chart
tl validate

# Test with different values
helm template my-app . --values custom-values.yaml
```

### Production Deployment

```bash
# Clean build for production
tl synth ./production-charts/my-app

# Navigate to Helm chart directory
cd production-charts/my-app

# Deploy to production namespace
tl deploy my-app production

# Check deployment status
helm status my-app --namespace production
```

### Umbrella Chart Workflow

```bash
# Initialize umbrella chart
tl umbrella init my-platform

# Add subcharts
tl umbrella add frontend-chart
tl umbrella add backend-chart
tl umbrella add database-chart

# Edit umbrella.ts to configure subcharts
# ... edit umbrella.ts ...

# Synthesize umbrella chart
tl umbrella synth

# Deploy umbrella chart
tl deploy my-platform production
```

## Troubleshooting

### Common Issues

#### 1. TypeScript Compilation Errors

**Problem:** TypeScript compilation fails during synthesis.

**Solution:**
```bash
# Check TypeScript configuration
npx tsc --noEmit

# Install missing dependencies
npm install

# Check for type errors
npx tsc --strict
```

#### 2. Missing Dependencies

**Problem:** Module not found errors.

**Solution:**
```bash
# Install all dependencies
npm install

# Check for missing peer dependencies
npm ls

# Install specific missing packages
npm install <package-name>
```

#### 3. Helm Template Errors

**Problem:** Generated Helm templates have syntax errors.

**Solution:**
```bash
# Navigate to Helm chart directory first
cd dist

# Validate template syntax
tl validate

# Check for missing values
helm template my-app . --debug

# Lint the chart manually
helm lint .
```

#### 4. Permission Errors

**Problem:** Permission denied when writing files.

**Solution:**
```bash
# Check directory permissions
ls -la ./dist

# Fix permissions
chmod 755 ./dist

# Run with appropriate permissions
sudo tl synth
```

#### 5. Chart Not Found Errors

**Problem:** `Chart.yaml` not found when running `tl validate` or `tl deploy`.

**Solution:**
```bash
# Make sure you're in the Helm chart directory (usually ./dist)
pwd
ls -la Chart.yaml

# Navigate to Helm chart directory
cd dist
tl validate
# or
tl deploy my-app
```

### Debug Mode

Enable verbose output to debug issues:

```bash
# Check chart structure
cd dist
ls -la ./templates/
cat Chart.yaml

# Validate with Helm
helm template my-app . --debug --dry-run
```

### Getting Help

If you encounter issues not covered here:

1. **Check the logs** for detailed error messages
2. **Search existing issues** on [GitHub](https://github.com/KenkoGeek/timonel/issues)
3. **Create a new issue** with:
   - Node.js version (`node --version`)
   - Operating system
   - Complete error message
   - Steps to reproduce

### Performance Tips

**Large Charts:**
```bash
# Use specific output directory for large charts
tl synth ./target

# Validate incrementally
tl validate
```

**Memory Issues:**
```bash
# Increase Node.js memory limit
node --max-old-space-size=4096 $(which tl) synth
```

**Slow Synthesis:**
```bash
# Check for unnecessary dependencies
npm ls

# Use specific output directory
tl synth --output ./target
```

This CLI reference should help you use Timonel effectively. For more examples and advanced usage, check out the [Quick Start Guide](Quick-Start) and [Best Practices](Best-Practices).
