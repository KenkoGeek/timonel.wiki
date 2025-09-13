# Quick Start

Get up and running with Timonel in 5 minutes.

## 1. Installation

```bash
# Install Timonel in your project (works with npm, yarn, or pnpm)
pnpm add timonel

# Install TypeScript dependencies
pnpm add -D typescript @types/node

# Install cdk8s dependencies
pnpm add cdk8s constructs
```

## 2. Setup package.json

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

## 3. Create Your First Chart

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

## 4. Generate the Helm Chart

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

## 5. Deploy with Helm

```bash
# Install the chart
helm install my-app ./charts/my-app

# Check deployment
kubectl get pods
kubectl get services
```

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

- **[Basic Examples](Basic-Examples)** - More deployment patterns
- **[Chart Configuration](Chart-Configuration)** - Advanced chart setup
- **[CLI Commands](CLI-Commands)** - Complete CLI reference