# Quick Start

Get up and running with Timonel in 5 minutes.

## 1. Installation

```bash
# Install Timonel globally
npm install -g timonel

# Or install locally in your project
npm install timonel
```

## 2. Create Your First Chart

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

## 3. Generate the Helm Chart

```bash
# Run your TypeScript file
npx ts-node chart.ts

# Output structure:
# charts/my-app/
# ├── Chart.yaml
# ├── values.yaml
# └── templates/
#     ├── deployment-web-app.yaml
#     └── service-web-service.yaml
```

## 4. Deploy with Helm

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