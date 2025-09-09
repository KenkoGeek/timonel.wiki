# Installation

## Requirements

- **Node.js 20+** (Corepack enabled)
- **npm**, **yarn**, or **pnpm**
- **Helm** (optional, for packaging and validation)

## Install Timonel

### Using npm
```bash
npm install timonel
```

### Using yarn
```bash
yarn add timonel
```

### Using pnpm
```bash
pnpm add timonel
```

## Development Setup

For contributing or building from source:

```bash
# Clone repository
git clone https://github.com/KenkoGeek/timonel.git
cd timonel

# Enable Corepack and install dependencies
corepack enable
corepack prepare pnpm@latest --activate
pnpm install

# Build the project
pnpm run build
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
npx tl --version

# Create a test project
npx tl init test-chart
cd charts/test-chart

# Generate chart
npx tl synth . ./dist
```

## Next Steps

- **[Quick Start](Quick-Start)** - Create your first chart
- **[CLI Commands](CLI-Commands)** - Learn the CLI
- **[Basic Examples](Basic-Examples)** - See examples