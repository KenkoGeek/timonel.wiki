# Quick Start

Get up and running with Timonel CLI in 5 minutes.

## 🚀 The Modern Way: Using CLI

### 1. Install Timonel CLI

```bash
# Install globally for CLI access
npm install -g timonel

# Verify installation
tl --version
```

### 2. Create Your First Chart

```bash
# Scaffold a new chart with working example
tl init my-app

# This creates: charts/my-app/chart.ts
```

### 3. Generate Helm Chart

```bash
# Generate complete Helm chart
tl synth charts/my-app charts/my-app-dist

# Validate the chart
tl validate charts/my-app

# Test with Helm
helm template my-app charts/my-app-dist
```

### 4. Deploy

```bash
# Deploy to Kubernetes
helm install my-app charts/my-app-dist

# Or use CLI deploy (generates + deploys)
tl deploy charts/my-app my-app
```

### 5. Multi-Environment Support

```bash
# Generate for production (3 replicas)
tl synth charts/my-app charts/my-app-prod --env prod

# Deploy with custom values
tl deploy charts/my-app my-app --env prod --set replicas=5
```

## 📦 Alternative: Library Installation

If you prefer to use Timonel as a library:

```bash
# Install Timonel in your project (works with npm, yarn, or pnpm)
pnpm add timonel

# Install TypeScript dependencies
pnpm add -D typescript @types/node

# Install cdk8s dependencies
pnpm add cdk8s constructs
```

## Setup package.json

```json
{
  "name": "my-helm-charts",
  "version": "1.0.0",
  "description": "Helm charts generated with Timonel",
  "scripts": {
    "build": "pnpm run build:charts",
    "build:charts": "pnpm run build:my-app",
    "build:my-app": "tsx chart.ts",
    "dev": "tsx watch chart.ts"
  },
  "dependencies": {
    "timonel": "^2.7.2",
    "cdk8s": "^2.68.0",
    "constructs": "^10.3.0"
  },
  "devDependencies": {
    "typescript": "^5.3.0",
    "@types/node": "^20.10.0",
    "tsx": "^4.6.0"
  }
}
```

## Create Chart Manually

```typescript
// chart.ts
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: {
    name: 'my-app',
    version: '1.0.0',
    description: 'My first Timonel chart'
  },
  defaultValues: {
    image: { repository: 'nginx', tag: '1.27' },
    replicas: 3,
    service: { port: 80 }
  }
});

// Add a Deployment
rutter.addDeployment({
  name: 'web-app',
  image: 'nginx:1.27',
  replicas: 3,
  containerPort: 80
});

// Add a Service
rutter.addService({
  name: 'web-service',
  port: 80,
  targetPort: 80,
  selector: { app: 'web-app' }
});

// Write the chart
rutter.write('./charts/my-app');
```

## Generate Chart Manually

```bash
# Run your TypeScript file
pnpm run build:my-app

# Or run directly
pnpm exec tsx chart.ts

# Output structure:
# charts/my-app/
# ├── Chart.yaml
# ├── values.yaml
# └── templates/
#     ├── deployment-web-app.yaml
#     └── service-web-service.yaml
```

## Deploy Manually

```bash
# Install the chart
helm install my-app ./charts/my-app

# Check deployment
kubectl get pods
kubectl get services
```

## ⚡ CLI vs Manual Comparison

| Task | CLI Command | Manual Approach |
|------|-------------|-----------------|
| **Create Chart** | `tl init my-app` | Write TypeScript + package.json |
| **Generate** | `tl synth charts/my-app dist` | `pnpm run build:my-app` |
| **Validate** | `tl validate charts/my-app` | `helm lint ./dist` |
| **Deploy** | `tl deploy charts/my-app my-app` | `helm install my-app ./dist` |
| **Multi-env** | `tl synth --env prod` | Edit values files manually |

**💡 Recommendation: Use the CLI for faster development and better DX!**

## Key Features

### Values Integration

Use Helm values in your resources:

```typescript
rutter.addDeployment({
  name: 'app',
  image: '{{ .Values.image.repository }}:{{ .Values.image.tag }}',
  replicas: '{{ .Values.replicas }}',
  containerPort: 80
});
```

### Environment-Specific Values

Define different configurations per environment:

```typescript
const rutter = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' },
  defaultValues: { replicas: 1 },
  envValues: {
    dev: { replicas: 1 },
    prod: { replicas: 5 }
  }
});
```

### Type Safety

Full TypeScript support with IntelliSense:

```typescript
rutter.addDeployment({
  name: 'api',
  image: 'nginx:1.27',
  replicas: 3,
  resources: {
    requests: { cpu: '100m', memory: '128Mi' },
    limits: { cpu: '500m', memory: '512Mi' }
  }
});
```

## Next Steps

- **[CLI Commands](CLI-Commands)** - Master all `tl` commands
- **[Basic Examples](Basic-Examples)** - More deployment patterns
- **[Chart Configuration](Chart-Configuration)** - Advanced chart setup
