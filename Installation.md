# Installation

## Requirements

- **Node.js 20+** (Corepack enabled)
- **npm**, **yarn**, or **pnpm**
- **Helm** (optional, for packaging and validation)

## Install Timonel

### Global Installation (Recommended)
```bash
# Install globally for CLI access
npm install -g timonel

# Verify installation
tl --version
```

### Local Installation
```bash
# Using npm
npm install timonel

# Using yarn
yarn add timonel

# Using pnpm
pnpm add timonel
```

## Development Setup

For contributing to Timonel, see the **[Developer Guide](https://github.com/KenkoGeek/timonel/wiki/Developer-Guide)** for complete setup instructions including:

- Development environment setup
- Git hooks configuration
- Quality standards and testing
- Contribution workflow

**Quick development setup:**
```bash
git clone https://github.com/KenkoGeek/timonel.git
cd timonel
corepack enable && corepack prepare pnpm@latest --activate
pnpm install && pnpm dlx husky init
pnpm ci:check  # Verify setup
```

## Optional: Install Helm

Helm is required for:
- Chart packaging (`tl package`)
- Chart validation (`tl validate`)
- Chart deployment (`tl deploy`)

### Install Helm
```bash
# macOS
brew install helm

# Windows
choco install kubernetes-helm

# Linux
curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash
```

### Verify Installation
```bash
helm version
```

## Verify Timonel Installation

```bash
# Check CLI is available
tl --version

# Create a test project
tl init test-chart
cd charts/test-chart

# Generate chart
tl synth . ./dist
```

## Next Steps

- **[Quick Start](Quick-Start)** - Create your first chart
- **[CLI Commands](CLI-Commands)** - Learn the CLI
- **[Basic Examples](Basic-Examples)** - See examples