# Quick Start

Get up and running with Timonel in 5 minutes.

## 1. Create Your First Chart

```bash
# Initialize a new chart
tl init my-app

# This creates: charts/my-app/chart.ts
```

## 2. Examine the Generated Code

```typescript
// charts/my-app/chart.ts
import { Rutter } from 'timonel';
import { valuesRef, helm } from 'timonel';

const rutter = new Rutter({
  meta: {
    name: 'my-app',
    version: '0.1.0',
    description: 'Example Helm chart generated with timonel + cdk8s',
    appVersion: '1.0.0',
  },
  defaultValues: {
    image: { repository: 'nginx', tag: '1.27' },
    replicas: 1,
    service: { port: 80 },
  },
  envValues: {
    dev: { replicas: 1 },
    prod: { replicas: 3 },
  },
  // NEW v2.4.0+: Auto-generate Helm helpers (default)
  // helpersTpl: 'auto', // Optional: custom helpers
  // singleManifestFile: false, // Default: individual files
  // namingStrategy: 'descriptive', // Default: resource-based names
});

// Add Kubernetes resources
rutter.addDeployment({
  name: 'my-app',
  image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`,
  replicas: Number(valuesRef('replicas')),
  containerPort: 80,
});

rutter.addService({
  name: 'my-app',
  ports: [{ port: Number(valuesRef('service.port')), targetPort: 80 }],
  selector: { app: 'my-app' },
});

export default function run(outDir: string) {
  rutter.write(outDir);
}
```

## 3. Generate the Helm Chart

```bash
# Synthesize the chart
tl synth charts/my-app charts/my-app-dist

# Output structure:
# charts/my-app-dist/
# ├── Chart.yaml
# ├── values.yaml
# ├── values-dev.yaml
# ├── values-prod.yaml
# └── templates/
#     ├── _helpers.tpl          # NEW: Auto-generated helpers
#     ├── deployment-my-app.yaml # NEW: Descriptive names
#     └── service-my-app.yaml
```

## 4. Use with Helm

```bash
# Template the chart
helm template my-app charts/my-app-dist

# Install with development values
helm install my-app charts/my-app-dist -f charts/my-app-dist/values-dev.yaml

# Upgrade with production values
helm upgrade my-app charts/my-app-dist -f charts/my-app-dist/values-prod.yaml
```

## 5. Package for Distribution

```bash
# Create .tgz package
tl package charts/my-app-dist ./packages

# Output: packages/my-app-0.1.0.tgz
```

## Key Concepts

### Values References
Use `valuesRef()` to inject Helm template placeholders:

```typescript
// Becomes: {{ .Values.image.repository }}:{{ .Values.image.tag }}
image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`
```

### Multi-Environment Values
Define environment-specific overrides:

```typescript
envValues: {
  dev: { replicas: 1, resources: { requests: { memory: '128Mi' } } },
  prod: { replicas: 5, resources: { requests: { memory: '512Mi' } } },
}
```

### Type Safety
Timonel provides full TypeScript support with cdk8s constructs:

```typescript
// Type-safe resource definitions
rutter.addDeployment({
  name: 'api',
  image: 'nginx:1.27',
  replicas: 3,
  resources: {
    requests: { cpu: '100m', memory: '128Mi' },
    limits: { cpu: '500m', memory: '512Mi' },
  },
});
```

## Next Steps

- **[Basic Examples](Basic-Examples)** - More deployment patterns
- **[Chart Configuration](Chart-Configuration)** - Advanced chart setup
- **[Kubernetes Resources](Kubernetes-Resources)** - All available resources
- **[CLI Commands](CLI-Commands)** - Complete CLI reference