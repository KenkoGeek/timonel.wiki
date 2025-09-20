# CLI Reference

Complete reference for the Timonel CLI (`tl`) command-line interface.

## Table of Contents

- [Installation](#installation)
- [Command Overview](#command-overview)
- [Commands](#commands)
  - [init](#init)
  - [synth](#synth)
  - [version](#version)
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
npx tl --version
```

### Verify Installation

```bash
tl --version
# Output: Timonel v2.9.2
```

## Command Overview

The Timonel CLI provides the following commands:

| Command | Description | Usage |
|---------|-------------|-------|
| `init` | Initialize a new chart project | `tl init <name> [options]` |
| `synth` | Synthesize TypeScript to Helm chart | `tl synth [options]` |
| `version` | Show version information | `tl --version` or `tl -v` |
| `help` | Show help information | `tl --help` or `tl -h` |

## Commands

### init

Creates a new Timonel chart project with the necessary directory structure and files.

#### Syntax

```bash
tl init <name> [options]
```

#### Arguments

- `<name>` - Name of the chart project (required)

#### Options

| Option | Description | Default |
|--------|-------------|---------|
| `--template <template>` | Template to use for initialization | `basic` |
| `--output <dir>` | Output directory for the project | Current directory |
| `--package-manager <manager>` | Package manager to use (`npm`, `yarn`, `pnpm`) | `npm` |
| `--typescript` | Initialize with TypeScript configuration | `true` |
| `--git` | Initialize with Git repository | `true` |

#### Examples

**Basic initialization:**
```bash
tl init my-web-app
```

**With custom template:**
```bash
tl init my-api --template aws-microservice
```

**With specific package manager:**
```bash
tl init my-chart --package-manager pnpm
```

**Without Git initialization:**
```bash
tl init my-chart --no-git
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
tl synth [options]
```

#### Options

| Option | Short | Description | Default |
|--------|-------|-------------|---------|
| `--output <dir>` | `-o` | Output directory for the chart | `./dist` |
| `--watch` | `-w` | Watch for changes and re-synthesize | `false` |
| `--clean` | `-c` | Clean output directory before synthesis | `false` |
| `--verbose` | `-v` | Enable verbose output | `false` |
| `--config <file>` | `-f` | Path to configuration file | `timonel.config.js` |

#### Examples

**Basic synthesis:**
```bash
tl synth
```

**With custom output directory:**
```bash
tl synth --output ./helm-charts/my-app
```

**Clean and verbose:**
```bash
tl synth --clean --verbose
```

**Watch mode for development:**
```bash
tl synth --watch
```

**With configuration file:**
```bash
tl synth --config ./config/timonel.prod.js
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

### version

Shows version information for Timonel and related tools.

#### Syntax

```bash
tl --version
tl -v
```

#### Examples

```bash
tl --version
# Output: Timonel v2.9.2

tl -v
# Output: Timonel v2.9.2
```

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
| `--version` | `-v` | Show version information |
| `--verbose` | `-V` | Enable verbose output |
| `--quiet` | `-q` | Suppress output except errors |
| `--config <file>` | `-c` | Path to configuration file |

### Configuration File

Timonel supports configuration files for complex setups:

**timonel.config.js:**
```javascript
module.exports = {
  // Chart configuration
  chart: {
    name: 'my-app',
    version: '1.0.0',
    description: 'My application chart'
  },
  
  // Build configuration
  build: {
    outputDir: './dist',
    clean: true,
    watch: false
  },
  
  // TypeScript configuration
  typescript: {
    strict: true,
    target: 'ES2020'
  },
  
  // Helm configuration
  helm: {
    templateDir: 'templates',
    valuesDir: 'values',
    helpers: true
  }
};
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

# 5. Validate the generated chart
helm lint ./dist

# 6. Template the chart (dry run)
helm template my-microservice ./dist

# 7. Install the chart
helm install my-microservice ./dist
```

### Development Workflow

```bash
# Start in watch mode for development
tl synth --watch

# In another terminal, validate changes
helm lint ./dist

# Test with different values
helm template my-app ./dist --values custom-values.yaml
```

### Production Deployment

```bash
# Clean build for production
tl synth --clean --output ./production-charts/my-app

# Package the chart
helm package ./production-charts/my-app

# Push to chart repository
helm push my-app-1.0.0.tgz my-repo
```

### Multi-Environment Setup

```bash
# Development
tl synth --output ./charts/dev/my-app --config dev.config.js

# Staging
tl synth --output ./charts/staging/my-app --config staging.config.js

# Production
tl synth --output ./charts/prod/my-app --config prod.config.js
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
# Validate template syntax
helm template my-app ./dist --debug

# Check for missing values
helm template my-app ./dist --values ./dist/values.yaml --debug

# Lint the chart
helm lint ./dist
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

#### 5. Watch Mode Issues

**Problem:** Watch mode not detecting changes.

**Solution:**
```bash
# Check if watch is supported
tl synth --watch --verbose

# Restart watch mode
# Press Ctrl+C to stop, then restart

# Check file system events
# Some file systems don't support file watching
```

### Debug Mode

Enable verbose output to debug issues:

```bash
# Verbose synthesis
tl synth --verbose

# Debug with Helm
helm template my-app ./dist --debug --dry-run

# Check generated files
ls -la ./dist/templates/
cat ./dist/Chart.yaml
```

### Log Files

Timonel creates log files in the following locations:

- **macOS/Linux:** `~/.timonel/logs/`
- **Windows:** `%APPDATA%/timonel/logs/`

Check log files for detailed error information:

```bash
# View recent logs
tail -f ~/.timonel/logs/timonel.log

# View error logs
grep ERROR ~/.timonel/logs/timonel.log
```

### Getting Help

If you encounter issues not covered here:

1. **Check the logs** for detailed error messages
2. **Search existing issues** on [GitHub](https://github.com/KenkoGeek/timonel/issues)
3. **Create a new issue** with:
   - Timonel version (`tl --version`)
   - Node.js version (`node --version`)
   - Operating system
   - Complete error message
   - Steps to reproduce

### Performance Tips

**Large Charts:**
```bash
# Use clean builds for large charts
tl synth --clean

# Disable watch mode for production
tl synth --no-watch
```

**Memory Issues:**
```bash
# Increase Node.js memory limit
node --max-old-space-size=4096 $(which tl) synth
```

**Slow Synthesis:**
```bash
# Check for unnecessary file watching
tl synth --no-watch

# Use specific output directory
tl synth --output ./target
```

This CLI reference should help you use Timonel effectively. For more examples and advanced usage, check out the [Quick Start Guide](Quick-Start) and [Best Practices](Best-Practices).
