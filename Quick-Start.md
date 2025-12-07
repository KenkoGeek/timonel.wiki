# Quick Start Guide

Get up and running with Timonel in minutes! This guide will walk you through creating your first Helm chart using Timonel.

## Prerequisites

Before you begin, make sure you have the following installed:

- **Node.js** 20+ and npm
- **Kubernetes cluster** (local or remote)
- **Helm** 3.x
- **kubectl** configured

## Installation

### Option 1: Global Installation (Recommended)

```bash
npm install -g timonel
```

### Option 2: Local Installation

```bash
npm install timonel
```

## Your First Chart

Let's create a simple web application chart step by step.

### Step 1: Initialize a New Chart

```bash
# Create a new chart
tl init my-first-chart

# Navigate to the chart directory
cd my-first-chart
```

This creates a new directory with the following structure:

```
my-first-chart/
├── chart.ts          # Main chart definition
├── package.json      # Dependencies
├── tsconfig.json     # TypeScript configuration
└── README.md         # Chart documentation
```

### Step 2: Define Your Application

Edit `chart.ts` to define your application using type-safe helpers:

```typescript
import { Rutter, valuesRef, helmInclude } from 'timonel';

// Define TypeScript interface for values
interface AppValues {
  replicas: number;
  image: {
    repository: string;
    tag: string;
  };
  service: {
    type: string;
    port: number;
  };
  ingress: {
    enabled: boolean;
    host: string;
  };
  secret: {
    password: string;
  };
}

// Chart metadata
const chartMetadata = {
  name: 'my-first-chart',
  version: '1.0.0',
  description: 'My first Timonel chart'
};

// Default values
const defaultValues: AppValues = {
  replicas: 3,
  image: {
    repository: 'nginx',
    tag: 'latest'
  },
  service: {
    type: 'ClusterIP',
    port: 80
  },
  ingress: {
    enabled: true,
    host: 'myapp.local'
  },
  secret: {
    password: 'changeme'
  }
};

// Create Rutter instance
const rutter = new Rutter({
  meta: chartMetadata,
  defaultValues
});

const v = valuesRef<AppValues>();

// Add Deployment with type-safe values
rutter.addManifest({
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  metadata: {
    name: helmInclude('my-first-chart.fullname', '.'),
    labels: helmInclude('my-first-chart.labels', '.', { pipe: 'nindent 4' })
  },
  spec: {
    replicas: v.replicas,
    selector: {
      matchLabels: helmInclude('my-first-chart.selectorLabels', '.', { pipe: 'nindent 6' })
    },
    template: {
      metadata: {
        labels: helmInclude('my-first-chart.selectorLabels', '.', { pipe: 'nindent 8' })
      },
      spec: {
        containers: [{
          name: 'web',
          image: `{{ .Values.image.repository }}:{{ .Values.image.tag }}`,
          ports: [{
            containerPort: v.service.port,
            name: 'http'
          }],
          resources: {
            requests: {
              memory: '64Mi',
              cpu: '100m'
            },
            limits: {
              memory: '128Mi',
              cpu: '200m'
            }
          }
        }]
      }
    }
  }
}, 'deployment');

// Add Service
rutter.addManifest({
  apiVersion: 'v1',
  kind: 'Service',
  metadata: {
    name: helmInclude('my-first-chart.fullname', '.'),
    labels: helmInclude('my-first-chart.labels', '.', { pipe: 'nindent 4' })
  },
  spec: {
    type: v.service.type,
    ports: [{
      port: v.service.port,
      targetPort: 'http',
      protocol: 'TCP',
      name: 'http'
    }],
    selector: helmInclude('my-first-chart.selectorLabels', '.', { pipe: 'nindent 4' })
  }
}, 'service');

// Add Ingress (conditional)
rutter.addConditionalManifest({
  apiVersion: 'networking.k8s.io/v1',
  kind: 'Ingress',
  metadata: {
    name: helmInclude('my-first-chart.fullname', '.'),
    labels: helmInclude('my-first-chart.labels', '.', { pipe: 'nindent 4' })
  },
  spec: {
    rules: [{
      host: v.ingress.host,
      http: {
        paths: [{
          path: '/',
          pathType: 'Prefix',
          backend: {
            service: {
              name: helmInclude('my-first-chart.fullname', '.'),
              port: { number: v.service.port }
            }
          }
        }]
      }
    }]
  }
}, 'ingress.enabled', 'ingress');

// Add Secret
rutter.addManifest({
  apiVersion: 'v1',
  kind: 'Secret',
  metadata: {
    name: helmInclude('my-first-chart.fullname', '.'),
    labels: helmInclude('my-first-chart.labels', '.', { pipe: 'nindent 4' })
  },
  type: 'Opaque',
  data: {
    'password': v.secret.password
  }
}, 'secret');
              cpu: '200m'
            }
          }
        }]
      }
    }
  }
}, 'web-deployment');

// Add Service
rutter.addManifest({
  apiVersion: 'v1',
  kind: 'Service',
  metadata: {
    name: helmInclude('my-first-chart.fullname', '.'),
    labels: helmInclude('my-first-chart.labels', '.', { pipe: 'nindent 4' })
  },
  spec: {
    type: v.service.type,
    ports: [{
      port: v.service.port,
      targetPort: 'http',
      protocol: 'TCP'
    }],
    selector: helmInclude('my-first-chart.selectorLabels', '.', { pipe: 'nindent 4' })
  }
}, 'web-service');

// Add Ingress (conditional)
rutter.addConditionalManifest({
  apiVersion: 'networking.k8s.io/v1',
  kind: 'Ingress',
  metadata: {
    name: helmInclude('my-first-chart.fullname', '.'),
    labels: helmInclude('my-first-chart.labels', '.', { pipe: 'nindent 4' }),
    annotations: {
      'kubernetes.io/ingress.class': 'nginx'
    }
  },
  spec: {
    rules: [{
      host: v.ingress.host,
      http: {
        paths: [{
          path: '/',
          pathType: 'Prefix',
          backend: {
            service: {
              name: helmInclude('my-first-chart.fullname', '.'),
              port: { number: v.service.port }
            }
          }
        }]
      }]
    }]
  }
}, 'ingress.enabled', 'ingress');
    },
    {}
  )
}, 'web-ingress');

// Generate the chart
rutter.write('./dist');
```

### Step 3: Synthesize the Chart

```bash
# Compile TypeScript and generate Helm chart
tl synth
```

This creates a `dist/` directory with your complete Helm chart:

```
dist/
├── Chart.yaml           # Chart metadata
├── values.yaml          # Default values
├── templates/
│   ├── _helpers.tpl     # Helm template helpers
│   ├── web-deployment.yaml
│   ├── web-service.yaml
│   └── web-ingress.yaml
└── README.md
```

### Step 4: Validate Your Chart

```bash
# Lint the generated chart
helm lint ./dist

# Template the chart (dry run)
helm template my-app ./dist

# Check what would be installed
helm template my-app ./dist --values ./dist/values.yaml
```

### Step 5: Install Your Chart

```bash
# Install the chart
helm install my-app ./dist

# Check the installation
kubectl get all

# Check the status
helm status my-app
```

### Step 6: Access Your Application

```bash
# Get the service URL
kubectl get ingress

# Port forward for local testing
kubectl port-forward service/my-app 8080:80
```

Visit `http://localhost:8080` to see your application!

## Next Steps

### Customize Values

You can override values during installation:

```bash
# Install with custom values
helm install my-app ./dist --set replicas=5 --set image.tag=1.21

# Or use a values file
helm install my-app ./dist --values custom-values.yaml
```

### Add More Resources

Extend your chart with additional Kubernetes resources:

```typescript
import { valuesRef } from 'timonel';

// Add ConfigMap
rutter.addManifest({
  apiVersion: 'v1',
  kind: 'ConfigMap',
  metadata: {
    name: 'my-app-config',
    labels: { app: 'my-app' }
  },
  data: {
    'app.properties': 'key=value\nanother=setting'
  }
}, 'app-config');

// Add Secret
rutter.addManifest({
  apiVersion: 'v1',
  kind: 'Secret',
  metadata: {
    name: helmInclude('my-first-chart.fullname', '.'),
    labels: helmInclude('my-first-chart.labels', '.', { pipe: 'nindent 4' })
  },
  type: 'Opaque',
  stringData: {
    'password': v.secret.password
  }
}, 'app-secret');
```

### Environment-Specific Values

Define different values for different environments:

```typescript
const rutter = new Rutter({
  meta: chartMetadata,
  defaultValues,
  envValues: {
    development: {
      replicas: 1,
      image: { tag: 'dev' }
    },
    production: {
      replicas: 5,
      image: { tag: 'stable' }
    }
  }
});
```

## Troubleshooting

### Common Issues

**1. TypeScript Compilation Errors**
```bash
# Check TypeScript configuration
npx tsc --noEmit

# Install missing dependencies
npm install
```

**2. Helm Template Errors**
```bash
# Validate template syntax
helm template my-app ./dist --debug

# Check for missing values
helm template my-app ./dist --values ./dist/values.yaml --debug
```

**3. Kubernetes Resource Errors**
```bash
# Check resource status
kubectl describe deployment my-app
kubectl logs deployment/my-app

# Check events
kubectl get events --sort-by='.lastTimestamp'
```

### Getting Help

- **Documentation**: Check the [API Reference](API-Reference-Enhanced)
- **Examples**: See [WordPress Example](WP-Complete-Example)
- **Issues**: Report bugs on [GitHub](https://github.com/KenkoGeek/timonel/issues)

## What's Next?

Now that you have a basic understanding of Timonel, explore these advanced topics:

- [**AWS Integration**](AWS-Resources) - Add AWS-specific resources
- [**Umbrella Charts**](Cli-Umbrella-Chart) - Create complex multi-service applications
- [**Best Practices**](Best-Practices) - Learn recommended patterns
- [**Custom Helpers**](Custom-Helpers) - Create your own Helm template helpers

Happy charting! 🚀
