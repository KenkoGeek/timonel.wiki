# How-to: Umbrella Charts with cdk8s-plus-33

This comprehensive guide demonstrates how to create complex umbrella charts using Timonel with cdk8s-plus-33, showcasing the flexible architecture that supports any type of Kubernetes construct.

## Table of Contents

- [Overview](#overview)
- [Prerequisites](#prerequisites)
- [Project Setup](#project-setup)
- [Creating the Umbrella Chart](#creating-the-umbrella-chart)
- [Implementing Subcharts](#implementing-subcharts)
- [Advanced Configuration](#advanced-configuration)
- [Building and Testing](#building-and-testing)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
- [Best Practices](#best-practices)

## Overview

This guide creates a production-ready umbrella chart that includes:
- **Frontend Service**: nginx with Ingress (port 80)
- **Backend Service**: nginx with custom port (8080)
- **Database Service**: MySQL with persistence
- **Redis Cache**: Redis with custom configuration
- **Mixed Architecture**: Combining cdk8s-plus-33 constructs with manifest objects

## Prerequisites

- Node.js 20+ and pnpm
- Kubernetes cluster (local or remote)
- Helm 3.x
- kubectl configured

## Project Setup

### 1. Initialize the Umbrella Chart

```bash
# Create umbrella chart structure
npx tl umbrella init my-complex-app

# Add subcharts
npx tl umbrella add frontend-service
npx tl umbrella add backend-service
npx tl umbrella add database-service
npx tl umbrella add redis-service
```

### 2. Install Dependencies

```bash
# Install cdk8s-plus-33 for advanced constructs
pnpm add cdk8s-plus-33

# Install additional dependencies if needed
pnpm add @types/node
```

### 3. Project Structure

```
my-complex-app/
├── charts/
│   ├── frontend-service/
│   │   └── chart.ts
│   ├── backend-service/
│   │   └── chart.ts
│   ├── database-service/
│   │   └── chart.ts
│   └── redis-service/
│       └── chart.ts
├── umbrella.config.json
├── umbrella.ts
└── package.json
```

## Creating the Umbrella Chart

### 1. Frontend Service (cdk8s-plus-33)

Create `charts/frontend-service/chart.ts`:

```typescript
import { Chart, ChartProps } from 'cdk8s';
import { Deployment, Service, Ingress, IngressBackend } from 'cdk8s-plus-33';

export interface FrontendChartProps extends ChartProps {
  replicas?: number;
  image?: string;
  port?: number;
  ingressHost?: string;
  ingressPath?: string;
}

export class FrontendChart extends Chart {
  public readonly service: Service;
  public readonly deployment: Deployment;
  public readonly ingress?: Ingress;

  constructor(scope: Chart, id: string, props: FrontendChartProps = {}) {
    super(scope, id, props);

    const {
      replicas = 3,
      image = 'nginx:latest',
      port = 80,
      ingressHost = 'frontend.local',
      ingressPath = '/'
    } = props;

    // Frontend Deployment using cdk8s-plus-33
    this.deployment = new Deployment(this, 'frontend-deployment', {
      replicas,
      containers: [{
        image,
        port,
        envVariables: {
          NGINX_PORT: port.toString()
        },
        resources: {
          cpu: {
            request: '100m',
            limit: '200m'
          },
          memory: {
            request: '64Mi',
            limit: '128Mi'
          }
        },
        liveness: {
          httpGet: {
            path: '/',
            port: port
          },
          initialDelaySeconds: 30,
          periodSeconds: 10
        },
        readiness: {
          httpGet: {
            path: '/',
            port: port
          },
          initialDelaySeconds: 5,
          periodSeconds: 5
        }
      }]
    });

    // Frontend Service
    this.service = new Service(this, 'frontend-service', {
      selector: this.deployment,
      ports: [{
        port: port,
        targetPort: port
      }]
    });

    // Frontend Ingress
    this.ingress = new Ingress(this, 'frontend-ingress', {
      rules: [{
        host: ingressHost,
        path: ingressPath,
        backend: IngressBackend.fromService(this.service, {
          port: port
        })
      }],
      metadata: {
        annotations: {
          'kubernetes.io/ingress.class': 'nginx',
          'nginx.ingress.kubernetes.io/rewrite-target': '/',
          'nginx.ingress.kubernetes.io/ssl-redirect': 'false'
        }
      }
    });
  }
}

export default FrontendChart;
```

### 2. Backend Service (cdk8s-plus-33)

Create `charts/backend-service/chart.ts`:

```typescript
import { Chart, ChartProps } from 'cdk8s';
import { Deployment, Service } from 'cdk8s-plus-33';

export interface BackendChartProps extends ChartProps {
  replicas?: number;
  image?: string;
  port?: number;
}

export class BackendChart extends Chart {
  public readonly service: Service;
  public readonly deployment: Deployment;

  constructor(scope: Chart, id: string, props: BackendChartProps = {}) {
    super(scope, id, props);

    const {
      replicas = 2,
      image = 'nginx:latest',
      port = 8080
    } = props;

    // Backend Deployment
    this.deployment = new Deployment(this, 'backend-deployment', {
      replicas,
      containers: [{
        image,
        port,
        envVariables: {
          NGINX_PORT: port.toString()
        },
        resources: {
          cpu: {
            request: '150m',
            limit: '300m'
          },
          memory: {
            request: '128Mi',
            limit: '256Mi'
          }
        },
        liveness: {
          httpGet: {
            path: '/',
            port: port
          },
          initialDelaySeconds: 30,
          periodSeconds: 10
        },
        readiness: {
          httpGet: {
            path: '/',
            port: port
          },
          initialDelaySeconds: 5,
          periodSeconds: 5
        }
      }]
    });

    // Backend Service
    this.service = new Service(this, 'backend-service', {
      selector: this.deployment,
      ports: [{
        port: port,
        targetPort: port
      }]
    });
  }
}

export default BackendChart;
```

### 3. Database Service (Mixed Approach)

Create `charts/database-service/chart.ts`:

```typescript
import { Chart, ChartProps } from 'cdk8s';
import { PersistentVolumeClaim } from 'cdk8s-plus-33';

export interface DatabaseChartProps extends ChartProps {
  replicas?: number;
  image?: string;
  port?: number;
  persistence?: {
    enabled: boolean;
    size: string;
    storageClass?: string;
  };
}

export class DatabaseChart extends Chart {
  public readonly pvc?: PersistentVolumeClaim;

  constructor(scope: Chart, id: string, props: DatabaseChartProps = {}) {
    super(scope, id, props);

    const {
      replicas = 1,
      image = 'mysql:8.0',
      port = 3306,
      persistence = {
        enabled: true,
        size: '10Gi',
        storageClass: 'hostpath'
      }
    } = props;

    // Create PVC if persistence is enabled
    if (persistence.enabled) {
      this.pvc = new PersistentVolumeClaim(this, 'mysql-pvc', {
        accessModes: ['ReadWriteOnce'],
        storage: persistence.size,
        storageClassName: persistence.storageClass
      });
    }

    // Note: The actual Deployment will be handled by the umbrella chart
    // using manifest objects for maximum flexibility
  }
}

export default DatabaseChart;
```

### 4. Redis Service (Manifest Object)

Create `charts/redis-service/chart.ts`:

```typescript
import { Chart, ChartProps } from 'cdk8s';

export interface RedisChartProps extends ChartProps {
  replicas?: number;
  image?: string;
  port?: number;
  persistence?: boolean;
}

export class RedisChart extends Chart {
  constructor(scope: Chart, id: string, props: RedisChartProps = {}) {
    super(scope, id, props);

    // This chart will be handled by the umbrella chart
    // using manifest objects for maximum flexibility
  }
}

export default RedisChart;
```

## Advanced Configuration

### 1. Umbrella Chart Implementation

Create `umbrella.ts`:

```typescript
import { App } from 'cdk8s';
import { UmbrellaChart } from 'timonel';
import { FrontendChart } from './charts/frontend-service/chart';
import { BackendChart } from './charts/backend-service/chart';
import { DatabaseChart } from './charts/database-service/chart';
import { RedisChart } from './charts/redis-service/chart';

export function synth(outDir: string) {
  const app = new App({
    outdir: outDir,
    outputFileExtension: '.yaml',
    yamlOutputType: 'FILE_PER_RESOURCE'
  });

  const chart = new UmbrellaChart(app, 'my-complex-app', {
    name: 'my-complex-app',
    version: '1.0.0',
    description: 'Complex umbrella chart with cdk8s-plus-33 and mixed constructs',
    services: [],
    subcharts: [
      // Frontend with cdk8s-plus-33
      { 
        name: 'frontend-service', 
        chart: (scope: any, id: string) => new FrontendChart(scope, id, {
          replicas: 3,
          image: 'nginx:latest',
          port: 80,
          ingressHost: 'frontend.local',
          ingressPath: '/'
        })
      },
      
      // Backend with cdk8s-plus-33
      { 
        name: 'backend-service', 
        chart: (scope: any, id: string) => new BackendChart(scope, id, {
          replicas: 2,
          image: 'nginx:latest',
          port: 8080
        })
      },
      
      // Database with mixed approach
      { 
        name: 'database-service', 
        chart: (scope: any, id: string) => new DatabaseChart(scope, id, {
          replicas: 1,
          image: 'mysql:8.0',
          port: 3306,
          persistence: {
            enabled: true,
            size: '10Gi',
            storageClass: 'hostpath'
          }
        }),
        // Additional manifest for the actual MySQL deployment
        manifest: {
          apiVersion: 'apps/v1',
          kind: 'Deployment',
          metadata: {
            name: 'mysql-deployment',
            labels: {
              'app.kubernetes.io/name': 'mysql',
              'app.kubernetes.io/component': 'database'
            }
          },
          spec: {
            replicas: 1,
            selector: {
              matchLabels: {
                app: 'mysql'
              }
            },
            template: {
              metadata: {
                labels: {
                  app: 'mysql'
                }
              },
              spec: {
                containers: [{
                  name: 'mysql',
                  image: 'mysql:8.0',
                  ports: [{
                    containerPort: 3306,
                    name: 'mysql'
                  }],
                  env: [{
                    name: 'MYSQL_ROOT_PASSWORD',
                    value: 'password'
                  }],
                  volumeMounts: [{
                    name: 'mysql-storage',
                    mountPath: '/var/lib/mysql'
                  }]
                }],
                volumes: [{
                  name: 'mysql-storage',
                  persistentVolumeClaim: {
                    claimName: 'mysql-pvc'
                  }
                }]
              }
            }
          }
        }
      },
      
      // Redis with manifest object
      { 
        name: 'redis-service', 
        chart: {
          apiVersion: 'apps/v1',
          kind: 'Deployment',
          metadata: {
            name: 'redis-deployment',
            labels: {
              'app.kubernetes.io/name': 'redis',
              'app.kubernetes.io/component': 'cache'
            }
          },
          spec: {
            replicas: 1,
            selector: {
              matchLabels: {
                app: 'redis'
              }
            },
            template: {
              metadata: {
                labels: {
                  app: 'redis'
                }
              },
              spec: {
                containers: [{
                  name: 'redis',
                  image: 'redis:7-alpine',
                  ports: [{
                    containerPort: 6379,
                    name: 'redis'
                  }],
                  resources: {
                    requests: {
                      memory: '64Mi',
                      cpu: '50m'
                    },
                    limits: {
                      memory: '128Mi',
                      cpu: '100m'
                    }
                  }
                }]
              }
            }
          }
        },
        version: '2.0.0',
        description: 'Redis cache service',
        enabled: true,
        persistence: {
          enabled: false
        }
      }
    ]
  });

  // Generate Helm chart files
  chart.writeHelmChart(outDir);
  
  // Also generate CDK8s YAML files
  app.synth();
}

// Auto-execute when run directly
if (import.meta.url === new URL(import.meta.url).href) {
  synth(process.argv[2] || 'dist');
}

export default synth;
```

### 2. Package.json Configuration

Create `package.json`:

```json
{
  "name": "my-complex-app",
  "version": "1.0.0",
  "description": "Complex umbrella chart with cdk8s-plus-33",
  "type": "module",
  "scripts": {
    "build": "tsc",
    "synth": "npx tsx umbrella.ts",
    "lint": "helm lint dist",
    "dry-run": "helm install test-release dist --dry-run",
    "install": "helm install my-complex-app dist",
    "uninstall": "helm uninstall my-complex-app"
  },
  "dependencies": {
    "cdk8s": "^2.70.15",
    "cdk8s-plus-33": "^2.3.6",
    "timonel": "^2.9.2"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "tsx": "^4.0.0",
    "typescript": "^5.0.0"
  }
}
```

## Building and Testing

### 1. Build the Project

```bash
# Install dependencies
pnpm install

# Build TypeScript
pnpm run build

# Synthesize the umbrella chart
pnpm run synth
```

### 2. Validate with Helm

```bash
# Lint all charts
pnpm run lint

# Dry-run installation
pnpm run dry-run

# Test with custom values
helm install test-release dist \
  --set frontend-service.replicas=5 \
  --set backend-service.replicas=3 \
  --set database-service.persistence.size=20Gi \
  --dry-run
```

### 3. Verify Generated Structure

```bash
# Check umbrella chart structure
tree dist/

# Verify subcharts
ls -la dist/charts/

# Check individual subcharts
helm lint dist/charts/frontend-service/
helm lint dist/charts/backend-service/
helm lint dist/charts/database-service/
helm lint dist/charts/redis-service/
```

## Deployment

### 1. Deploy to Kubernetes

```bash
# Install the umbrella chart
helm install my-complex-app dist

# Check deployment status
kubectl get all -l app.kubernetes.io/name=my-complex-app

# Check specific services
kubectl get pods -l app.kubernetes.io/component=frontend
kubectl get pods -l app.kubernetes.io/component=backend
kubectl get pods -l app.kubernetes.io/component=database
kubectl get pods -l app.kubernetes.io/component=cache
```

### 2. Access the Application

```bash
# Port forward to frontend
kubectl port-forward service/frontend-service 8080:80

# Port forward to backend
kubectl port-forward service/backend-service 8081:8080

# Check ingress
kubectl get ingress
```

## Troubleshooting

### Common Issues

1. **cdk8s-plus-33 Import Errors**
   ```bash
   # Ensure correct version
   pnpm add cdk8s-plus-33@latest
   ```

2. **Helm Lint Failures**
   ```bash
   # Check chart structure
   helm lint dist/ --debug
   ```

3. **Deployment Issues**
   ```bash
   # Check pod logs
   kubectl logs -l app.kubernetes.io/component=frontend
   kubectl describe pod <pod-name>
   ```

4. **Storage Issues**
   ```bash
   # Check PVC status
   kubectl get pvc
   kubectl describe pvc mysql-pvc
   ```

### Debug Commands

```bash
# Check umbrella chart configuration
cat umbrella.config.json

# Verify generated manifests
helm template my-complex-app dist

# Check subchart dependencies
helm dependency list dist/
```

## Best Practices

### 1. Chart Organization

- Use descriptive names for subcharts
- Group related resources together
- Maintain consistent labeling strategy
- Document custom properties

### 2. Resource Management

- Set appropriate resource limits
- Use health checks (liveness/readiness probes)
- Configure proper storage classes
- Implement proper security contexts

### 3. Configuration

- Use values.yaml for customization
- Implement proper templating
- Support environment-specific configurations
- Document all configurable parameters

### 4. Testing

- Always run helm lint before deployment
- Use dry-run for validation
- Test with different value combinations
- Implement proper CI/CD pipelines

## Advanced Features

### 1. Custom Values

```yaml
# values.yaml
global:
  namespace: my-complex-app
  imageRegistry: my-registry.com

frontend-service:
  enabled: true
  replicas: 3
  image:
    repository: nginx
    tag: latest
  ingress:
    enabled: true
    host: frontend.example.com
    tls:
      enabled: true
      secretName: frontend-tls

backend-service:
  enabled: true
  replicas: 2
  image:
    repository: nginx
    tag: latest
  resources:
    requests:
      memory: 128Mi
      cpu: 100m
    limits:
      memory: 256Mi
      cpu: 200m

database-service:
  enabled: true
  replicas: 1
  image:
    repository: mysql
    tag: 8.0
  persistence:
    enabled: true
    size: 10Gi
    storageClass: hostpath
  auth:
    rootPassword: secret-password
    database: myapp
    username: appuser
    password: apppass

redis-service:
  enabled: true
  replicas: 1
  image:
    repository: redis
    tag: 7-alpine
  persistence:
    enabled: false
  resources:
    requests:
      memory: 64Mi
      cpu: 50m
    limits:
      memory: 128Mi
      cpu: 100m
```

### 2. Environment-Specific Deployments

```bash
# Development
helm install my-complex-app-dev dist \
  --set frontend-service.replicas=1 \
  --set backend-service.replicas=1 \
  --set database-service.persistence.size=5Gi

# Production
helm install my-complex-app-prod dist \
  --set frontend-service.replicas=5 \
  --set backend-service.replicas=3 \
  --set database-service.persistence.size=50Gi \
  --set global.imageRegistry=prod-registry.com
```

## Conclusion

This guide demonstrates the power and flexibility of Timonel's umbrella chart functionality when combined with cdk8s-plus-33. The architecture supports:

- **Mixed approaches**: cdk8s-plus-33 constructs + manifest objects
- **Scalable design**: Easy to add new subcharts
- **Production-ready**: Proper resource management and health checks
- **Flexible configuration**: Support for any type of Kubernetes resource
- **Maintainable code**: Clear separation of concerns

The umbrella chart approach allows you to manage complex applications as a single unit while maintaining the flexibility to use the best tool for each component.
