# Installation

## Requirements

- **Node.js 18+** 
- **npm**, **yarn**, or **pnpm**
- **TypeScript** (for development)

## Install Timonel

### Project Installation (Recommended)
```bash
# Using pnpm (recommended)
pnpm add timonel

# Using npm
npm install timonel

# Using yarn
yarn add timonel
```

### TypeScript Setup
```bash
# Install TypeScript if not already installed
pnpm add -D typescript @types/node

# Install cdk8s dependencies
pnpm add cdk8s constructs
```

## Verify Installation

Create a simple test file:

```typescript
// test-chart.ts
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'test-app', version: '1.0.0' }
});

rutter.addDeployment({
  name: 'nginx',
  image: 'nginx:1.27',
  replicas: 1,
  containerPort: 80
});

rutter.write('./charts/test-app');
console.log('Chart generated successfully!');
```

Run the test:
```bash
pnpm exec tsx test-chart.ts
```

You should see:
- `charts/test-app/` directory created
- `Chart.yaml` and `values.yaml` files
- `templates/` directory with Kubernetes manifests

## Optional: Install Helm

Helm is useful for:
- Deploying generated charts
- Validating chart structure
- Packaging for distribution

### Install Helm
```bash
# macOS
brew install helm

# Windows
choco install kubernetes-helm

# Linux
curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash
```

## Development Setup

For contributing to Timonel:

```bash
git clone https://github.com/KenkoGeek/timonel.git
cd timonel
pnpm install
pnpm run build
pnpm test
```

## Troubleshooting

### Common Issues

**TypeScript errors**: Ensure you have TypeScript installed and configured
```bash
pnpm add -D typescript
pnpm exec tsc --init
```

**Module not found**: Verify Timonel is installed in your project
```bash
pnpm list timonel
```

**cdk8s errors**: Install required cdk8s dependencies
```bash
pnpm add cdk8s constructs
```

## Next Steps

- **[Quick Start](Quick-Start)** - Create your first chart
- **[Basic Examples](Basic-Examples)** - See example patterns
- **[Chart Configuration](Chart-Configuration)** - Learn chart setup