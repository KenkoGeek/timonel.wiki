# Best Practices

This guide covers recommended patterns, practices, and conventions for using Timonel effectively in production environments.

## Table of Contents

- [Type-Safe Helm Template Patterns](#type-safe-helm-template-patterns)
- [Project Structure](#project-structure)
- [Chart Organization](#chart-organization)
- [TypeScript Best Practices](#typescript-best-practices)
- [Helm Template Patterns](#helm-template-patterns)
- [Security Considerations](#security-considerations)
- [Performance Optimization](#performance-optimization)
- [Testing Strategies](#testing-strategies)
- [CI/CD Integration](#cicd-integration)

## Type-Safe Helm Template Patterns

### Using Modern Type-Safe Helpers

Timonel provides modern type-safe helpers with full TypeScript support:

```typescript
import { Rutter, valuesRef, helmInclude } from 'timonel';

interface MyValues {
  replicas: number;
  image: { repository: string; tag: string };
  production: boolean;
  autoscaling: { enabled: boolean };
  nodeSelector?: Record<string, string>;
}

const rutter = new Rutter({
  meta: { name: 'myapp', version: '1.0.0' },
  defaultValues: {
    replicas: 3,
    image: { repository: 'myapp', tag: 'latest' },
    production: false,
    autoscaling: { enabled: false }
  }
});

const v = valuesRef<MyValues>();

// ✅ Good: Type-safe value references
rutter.addManifest({
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  metadata: {
    name: helmInclude('myapp.fullname', '.'),
    labels: helmInclude('myapp.labels', '.', { pipe: 'nindent 4' })
  },
  spec: {
    replicas: v.replicas,
    template: {
      spec: {
        containers: [{
          name: 'app',
          image: `{{ .Values.image.repository }}:{{ .Values.image.tag }}`
        }]
      }
    }
  }
}, 'deployment');

// ✅ Good: Type-safe conditionals with v.if()
rutter.addManifest({
  spec: {
    // Only include replicas if autoscaling is disabled
    replicas: v.if(v.autoscaling.enabled.not(), v.replicas),
    template: {
      spec: {
        // Conditional nodeSelector
        nodeSelector: v.if(v.nodeSelector, v.nodeSelector)
      }
    }
  }
}, 'deployment');

// ✅ Good: Type-safe comparisons
const isProd = v.production.eq(true);
const hasReplicas = v.replicas.gt(1);
```

### Migration Guide

**Before (Raw Strings):**
```typescript
metadata: {
  name: '{{ include "chart.fullname" . }}',
  labels: '{{ include "chart.labels" . | nindent 4 }}'
}
```

**After (Type-Safe with helmInclude):**
```typescript
import { helmInclude } from 'timonel';

metadata: {
  name: helmInclude('myapp.fullname', '.'),
  labels: helmInclude('myapp.labels', '.', { pipe: 'nindent 4' })
}
```

### Best Practices for Type-Safe Helpers

1. **Always define TypeScript interfaces for your values**:
```typescript
interface AppValues {
  replicaCount: number;
  image: { repository: string; tag: string };
  autoscaling: { enabled: boolean; minReplicas: number };
}

const v = valuesRef<AppValues>();
```

2. **Use direct value references for simple fields**:
```typescript
// ✅ Good: Direct reference
replicas: v.replicaCount

// ✅ Good: Nested reference
minReplicas: v.autoscaling.minReplicas
```

3. **Use v.if() for conditional fields**:
```typescript
// ✅ Good: Conditional field inclusion
replicas: v.if(v.autoscaling.enabled.not(), v.replicaCount)

// ✅ Good: With comparison
resources: v.if(v.environment.eq('production'), v.resources.production)
```

4. **Use v.range() for iteration**:
```typescript
// ✅ Good: Type-safe iteration
env: v.env.range((item, index) => ({
  name: item.name,
  value: item.value
}))
```

5. **Use v.with() for context switching**:
```typescript
// ✅ Good: Scoped context
database: v.database.with((db) => ({
  host: db.host,
  port: db.port
}))
```

**Learn more:** See [Type-Safe Helm Helpers Guide](Helm-Helpers-System) for complete documentation.

## Project Structure

### Recommended Directory Layout

```
my-helm-charts/
├── charts/                    # Individual chart definitions
│   ├── web-app/
│   │   ├── chart.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── api-service/
│   │   ├── chart.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   └── database/
│       ├── chart.ts
│       ├── package.json
│       └── tsconfig.json
├── umbrella/                  # Umbrella chart
│   ├── umbrella.ts
│   ├── package.json
│   └── tsconfig.json
├── shared/                    # Shared utilities
│   ├── helpers/
│   ├── types/
│   └── utils/
├── environments/              # Environment-specific values
│   ├── development/
│   ├── staging/
│   └── production/
└── scripts/                   # Build and deployment scripts
    ├── build.sh
    ├── deploy.sh
    └── test.sh
```

### Chart Organization Principles

1. **Single Responsibility**: Each chart should have a clear, single purpose
2. **Modularity**: Break complex applications into smaller, reusable charts
3. **Consistency**: Use consistent naming and structure across all charts
4. **Documentation**: Include comprehensive README files for each chart

## Chart Organization

### Chart Metadata Standards

```typescript
// Standard chart metadata structure
const chartMetadata = {
  name: 'web-application',
  version: '1.2.3',
  description: 'Web application with frontend and API',
  appVersion: '2.1.0',
  home: 'https://github.com/myorg/web-app',
  sources: ['https://github.com/myorg/web-app'],
  maintainers: [{
    name: 'John Doe',
    email: 'john@example.com',
    url: 'https://github.com/johndoe'
  }],
  keywords: ['web', 'api', 'frontend', 'react'],
  annotations: {
    'meta.helm.sh/release-name': 'web-app'
  }
};
```

### Values Structure

```typescript
// Well-organized default values
const defaultValues = {
  // Application configuration
  app: {
    name: 'web-app',
    version: '1.0.0',
    environment: 'production'
  },
  
  // Image configuration
  image: {
    repository: 'myorg/web-app',
    tag: 'latest',
    pullPolicy: 'IfNotPresent',
    pullSecrets: []
  },
  
  // Service configuration
  service: {
    type: 'ClusterIP',
    port: 80,
    targetPort: 8080,
    annotations: {}
  },
  
  // Ingress configuration
  ingress: {
    enabled: false,
    className: 'nginx',
    annotations: {},
    hosts: [{
      host: 'webapp.example.com',
      paths: [{ path: '/', pathType: 'Prefix' }]
    }],
    tls: []
  },
  
  // Resource configuration
  resources: {
    requests: {
      memory: '128Mi',
      cpu: '100m'
    },
    limits: {
      memory: '256Mi',
      cpu: '200m'
    }
  },
  
  // Autoscaling configuration
  autoscaling: {
    enabled: false,
    minReplicas: 1,
    maxReplicas: 10,
    targetCPUUtilizationPercentage: 80
  },
  
  // Security configuration
  security: {
    runAsNonRoot: true,
    runAsUser: 1000,
    fsGroup: 1000,
    seccompProfile: {
      type: 'RuntimeDefault'
    }
  }
};
```

## TypeScript Best Practices

### Type Safety

```typescript
// Define strict interfaces for your values
interface AppValues {
  app: {
    name: string;
    version: string;
    environment: 'development' | 'staging' | 'production';
  };
  image: {
    repository: string;
    tag: string;
    pullPolicy: 'Always' | 'IfNotPresent' | 'Never';
  };
  service: {
    type: 'ClusterIP' | 'NodePort' | 'LoadBalancer';
    port: number;
    targetPort: number;
  };
}

// Use the interface in your Rutter configuration
const rutter = new Rutter({
  meta: chartMetadata,
  defaultValues: defaultValues as AppValues
});
```

### ChartProps Configuration

The enhanced `ChartProps` interface provides maximum flexibility for both simple and umbrella charts. Use it effectively:

```typescript
// Simple chart with basic configuration
const simpleChartProps: ChartProps = {
  name: 'my-app',
  version: '1.0.0',
  description: 'My application',
  namespace: 'production',
  labels: {
    'app.kubernetes.io/name': 'my-app',
    'app.kubernetes.io/version': '1.0.0',
    'app.kubernetes.io/managed-by': 'timonel'
  },
  services: [
    { name: 'web', port: 80, targetPort: 8080 }
  ]
};

// Umbrella chart with subcharts
const umbrellaChartProps: ChartProps = {
  name: 'fullstack-app',
  version: '1.0.0',
  description: 'Full-stack application',
  namespace: 'production',
  labels: {
    'app.kubernetes.io/name': 'fullstack-app',
    'app.kubernetes.io/managed-by': 'timonel'
  },
  annotations: {
    'helm.sh/hook': 'pre-install',
    'helm.sh/hook-weight': '-5'
  },
  subcharts: [
    {
      name: 'frontend',
      chart: (scope: Chart, id: string) => new FrontendChart(scope, id),
      version: '1.0.0',
      enabled: true
    },
    {
      name: 'backend',
      chart: (scope: Chart, id: string) => new BackendChart(scope, id),
      version: '1.0.0',
      enabled: true
    }
  ],
  // Custom properties for flexibility
  customConfig: {
    monitoring: { enabled: true },
    logging: { level: 'info' }
  }
};
```

**Best Practices for ChartProps:**
- Always include `namespace` for production charts
- Use consistent labeling with `app.kubernetes.io/*` labels
- Leverage `[key: string]: unknown` for custom configuration
- Keep subchart functions simple and focused
- Use TypeScript interfaces to extend ChartProps when needed

### Error Handling

```typescript
// Validate required values
function validateValues(values: AppValues): void {
  if (!values.app.name) {
    throw new Error('app.name is required');
  }
  if (!values.image.repository) {
    throw new Error('image.repository is required');
  }
  if (values.service.port < 1 || values.service.port > 65535) {
    throw new Error('service.port must be between 1 and 65535');
  }
}

// Use validation before creating the chart
validateValues(defaultValues as AppValues);
const rutter = new Rutter({
  meta: chartMetadata,
  defaultValues
});
```

### Code Organization

```typescript
// Separate concerns into different functions
function createDeployment(values: AppValues) {
  return {
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    metadata: {
      name: '{{ include "chart.fullname" . }}',
      labels: '{{ include "chart.labels" . }}'
    },
    spec: {
      replicas: '{{ .Values.replicas }}',
      selector: {
        matchLabels: '{{ include "chart.selectorLabels" . }}'
      },
      template: {
        metadata: {
          labels: '{{ include "chart.selectorLabels" . }}'
        },
        spec: {
          containers: [createContainer(values)]
        }
      }
    }
  };
}

function createContainer(values: AppValues) {
  return {
    name: 'app',
    image: '{{ .Values.image.repository }}:{{ .Values.image.tag }}',
    ports: [{
      containerPort: '{{ .Values.service.targetPort }}',
      name: 'http'
    }],
    resources: {
      requests: {
        memory: '{{ .Values.resources.requests.memory }}',
        cpu: '{{ .Values.resources.requests.cpu }}'
      },
      limits: {
        memory: '{{ .Values.resources.limits.memory }}',
        cpu: '{{ .Values.resources.limits.cpu }}'
      }
    }
  };
}

// Use the functions
rutter.addManifest('app-deployment', createDeployment(defaultValues as AppValues));
```

## Helm Template Patterns

### Consistent Labeling

```typescript
// Always use Helm template helpers for labels
const labels = {
  'app.kubernetes.io/name': '{{ include "chart.name" . }}',
  'app.kubernetes.io/instance': '{{ .Release.Name }}',
  'app.kubernetes.io/version': '{{ .Chart.Version }}',
  'app.kubernetes.io/managed-by': '{{ .Release.Service }}',
  'app.kubernetes.io/part-of': '{{ .Chart.Name }}'
};

// Apply labels consistently
rutter.addManifest('app-deployment', {
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  metadata: {
    name: '{{ include "chart.fullname" . }}',
    labels: '{{ include "chart.labels" . }}'
  },
  // ... rest of the manifest
});
```

### Conditional Resources

```typescript
// Use conditional manifests for optional features
rutter.addConditionalManifest('monitoring', {
  apiVersion: 'v1',
  kind: 'ServiceMonitor',
  metadata: {
    name: '{{ include "chart.fullname" . }}',
    labels: '{{ include "chart.labels" . }}'
  },
  spec: {
    selector: {
      matchLabels: '{{ include "chart.selectorLabels" . }}'
    },
    endpoints: [{
      port: 'http',
      path: '/metrics'
    }]
  }
}, '.Values.monitoring.enabled');
```

### Value Validation

```typescript
// Add validation to your templates
rutter.addManifest('configmap', {
  apiVersion: 'v1',
  kind: 'ConfigMap',
  metadata: {
    name: '{{ include "chart.fullname" . }}-config',
    labels: '{{ include "chart.labels" . }}'
  },
  data: {
    'app.properties': `# Generated by Timonel
app.name={{ .Values.app.name | required "app.name is required" }}
app.version={{ .Values.app.version | required "app.version is required" }}
environment={{ .Values.app.environment | default "production" }}
`
  }
});
```

## Security Considerations

### Resource Security

```typescript
// Always specify security contexts
rutter.addManifest('secure-deployment', {
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  metadata: {
    name: '{{ include "chart.fullname" . }}',
    labels: '{{ include "chart.labels" . }}'
  },
  spec: {
    template: {
      spec: {
        securityContext: {
          runAsNonRoot: true,
          runAsUser: 1000,
          fsGroup: 1000,
          seccompProfile: {
            type: 'RuntimeDefault'
          }
        },
        containers: [{
          name: 'app',
          securityContext: {
            allowPrivilegeEscalation: false,
            readOnlyRootFilesystem: true,
            runAsNonRoot: true,
            runAsUser: 1000,
            capabilities: {
              drop: ['ALL']
            }
          },
          // ... container spec
        }]
      }
    }
  }
});
```

### Secret Management

```typescript
// Use Kubernetes secrets for sensitive data
rutter.addManifest('app-secret', {
  apiVersion: 'v1',
  kind: 'Secret',
  metadata: {
    name: '{{ include "chart.fullname" . }}-secret',
    labels: '{{ include "chart.labels" . }}'
  },
  type: 'Opaque',
  data: {
    'database-password': '{{ .Values.database.password | b64enc }}',
    'api-key': '{{ .Values.api.key | b64enc }}'
  }
});

// Reference secrets in deployments
rutter.addManifest('app-deployment', {
  // ... deployment spec
  spec: {
    template: {
      spec: {
        containers: [{
          name: 'app',
          env: [{
            name: 'DATABASE_PASSWORD',
            valueFrom: {
              secretKeyRef: {
                name: '{{ include "chart.fullname" . }}-secret',
                key: 'database-password'
              }
            }
          }]
        }]
      }
    }
  }
});
```

### Network Policies

```typescript
// Define network policies for security
rutter.addManifest('network-policy', {
  apiVersion: 'networking.k8s.io/v1',
  kind: 'NetworkPolicy',
  metadata: {
    name: '{{ include "chart.fullname" . }}-netpol',
    labels: '{{ include "chart.labels" . }}'
  },
  spec: {
    podSelector: {
      matchLabels: '{{ include "chart.selectorLabels" . }}'
    },
    policyTypes: ['Ingress', 'Egress'],
    ingress: [{
      from: [{
        podSelector: {
          matchLabels: {
            app: 'nginx-ingress'
          }
        }
      }],
      ports: [{
        protocol: 'TCP',
        port: 8080
      }]
    }],
    egress: [{
      to: [{
        podSelector: {
          matchLabels: {
            app: 'database'
          }
        }
      }],
      ports: [{
        protocol: 'TCP',
        port: 5432
      }]
    }]
  }
});
```

## Performance Optimization

### Resource Limits

```typescript
// Always specify resource requests and limits
const resources = {
  requests: {
    memory: '{{ .Values.resources.requests.memory }}',
    cpu: '{{ .Values.resources.requests.cpu }}'
  },
  limits: {
    memory: '{{ .Values.resources.limits.memory }}',
    cpu: '{{ .Values.resources.limits.cpu }}'
  }
};

rutter.addManifest('app-deployment', {
  // ... deployment spec
  spec: {
    template: {
      spec: {
        containers: [{
          name: 'app',
          resources,
          // ... other container spec
        }]
      }
    }
  }
});
```

### Health Checks

```typescript
// Add comprehensive health checks
rutter.addManifest('app-deployment', {
  // ... deployment spec
  spec: {
    template: {
      spec: {
        containers: [{
          name: 'app',
          livenessProbe: {
            httpGet: {
              path: '/health',
              port: 'http'
            },
            initialDelaySeconds: 30,
            periodSeconds: 10,
            timeoutSeconds: 5,
            failureThreshold: 3
          },
          readinessProbe: {
            httpGet: {
              path: '/ready',
              port: 'http'
            },
            initialDelaySeconds: 5,
            periodSeconds: 5,
            timeoutSeconds: 3,
            failureThreshold: 3
          },
          // ... other container spec
        }]
      }
    }
  }
});
```

### Horizontal Pod Autoscaling

```typescript
// Add HPA for automatic scaling
rutter.addManifest('hpa', {
  apiVersion: 'autoscaling/v2',
  kind: 'HorizontalPodAutoscaler',
  metadata: {
    name: '{{ include "chart.fullname" . }}',
    labels: '{{ include "chart.labels" . }}'
  },
  spec: {
    scaleTargetRef: {
      apiVersion: 'apps/v1',
      kind: 'Deployment',
      name: '{{ include "chart.fullname" . }}'
    },
    minReplicas: '{{ .Values.autoscaling.minReplicas }}',
    maxReplicas: '{{ .Values.autoscaling.maxReplicas }}',
    metrics: [{
      type: 'Resource',
      resource: {
        name: 'cpu',
        target: {
          type: 'Utilization',
          averageUtilization: '{{ .Values.autoscaling.targetCPUUtilizationPercentage }}'
        }
      }
    }]
  }
});
```

## Testing Strategies

### Unit Testing

```typescript
// Test your chart generation
import { Rutter } from 'timonel';

describe('Web App Chart', () => {
  let rutter: Rutter;

  beforeEach(() => {
    rutter = new Rutter({
      meta: {
        name: 'test-app',
        version: '1.0.0',
        description: 'Test application'
      },
      defaultValues: {
        replicas: 3,
        image: { repository: 'nginx', tag: 'latest' }
      }
    });
  });

  it('should create a deployment with correct replicas', () => {
    rutter.addManifest('test-deployment', {
      apiVersion: 'apps/v1',
      kind: 'Deployment',
      metadata: { name: 'test' },
      spec: {
        replicas: '{{ .Values.replicas }}',
        selector: { matchLabels: { app: 'test' } },
        template: {
          metadata: { labels: { app: 'test' } },
          spec: {
            containers: [{
              name: 'app',
              image: '{{ .Values.image.repository }}:{{ .Values.image.tag }}'
            }]
          }
        }
      }
    });

    const chart = rutter.write('./test-dist');
    // Assert chart structure and content
  });
});
```

### Integration Testing

```typescript
// Test chart installation
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

describe('Chart Installation', () => {
  it('should install successfully', async () => {
    const { stdout } = await execAsync('helm install test-app ./dist');
    expect(stdout).toContain('STATUS: deployed');
  });

  it('should validate with helm lint', async () => {
    const { stdout } = await execAsync('helm lint ./dist');
    expect(stdout).toContain('1 chart(s) linted, 0 failure(s)');
  });
});
```

## CI/CD Integration

### GitHub Actions Example

```yaml
name: Build and Deploy Charts

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run tests
        run: npm test
      
      - name: Lint charts
        run: |
          for chart in charts/*/; do
            cd "$chart"
            npm run build
            helm lint ./dist
            cd ../..
          done

  deploy:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Helm
        uses: azure/setup-helm@v3
        with:
          version: '3.12.0'
      
      - name: Deploy to staging
        run: |
          helm upgrade --install my-app-staging ./dist \
            --namespace staging \
            --create-namespace \
            --values environments/staging/values.yaml
```

### Build Scripts

```bash
#!/bin/bash
# scripts/build.sh

set -e

echo "Building all charts..."

for chart in charts/*/; do
  echo "Building $(basename "$chart")..."
  cd "$chart"
  npm run build
  helm lint ./dist
  cd ../..
done

echo "Building umbrella chart..."
cd umbrella
npm run build
helm lint ./dist
cd ..

echo "All charts built successfully!"
```

## Conclusion

Following these best practices will help you create maintainable, secure, and efficient Helm charts with Timonel. Remember to:

- **Start simple** and gradually add complexity
- **Test thoroughly** at each step
- **Document your decisions** and patterns
- **Keep security** as a top priority
- **Monitor and iterate** based on real-world usage

For more advanced patterns and examples, check out the [Examples](Examples) section and [API Reference](API-Reference-Enhanced).
