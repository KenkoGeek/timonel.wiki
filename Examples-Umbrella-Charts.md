# Examples: Umbrella Charts with Timonel

This page provides practical examples of umbrella charts using Timonel with different approaches and complexity levels.

## Table of Contents

- [Simple Web Application](#simple-web-application)
- [Microservices Architecture](#microservices-architecture)
- [Database with Persistence](#database-with-persistence)
- [Mixed Architecture Example](#mixed-architecture-example)
- [Production-Ready Example](#production-ready-example)

## Simple Web Application

A basic umbrella chart with frontend and backend services.

### Project Structure

```
simple-web-app/
├── charts/
│   ├── frontend/
│   │   └── chart.ts
│   └── backend/
│       └── chart.ts
├── umbrella.ts
└── package.json
```

### Frontend Chart (Rutter + addManifest)

```typescript
import { App } from 'cdk8s';
import { Rutter } from 'timonel';

/**
 * Creates a frontend chart with nginx
 * @returns Rutter instance for Helm chart generation
 * @since 2.11.0
 */
export default function createChart() {
  const app = new App({ outdir: 'dist' });

  const rutter = new Rutter({
    meta: {
      name: 'frontend',
      version: '1.0.0',
      description: 'frontend subchart'
    },
    scope: app,
    defaultValues: {
      appName: 'frontend',
      image: 'nginx:latest',
      port: 80,
      replicas: 2,
    },
  });

  // Frontend Deployment
  rutter.addManifest({
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    metadata: {
      name: 'frontend',
      labels: {
        'app.kubernetes.io/name': 'frontend',
        'app.kubernetes.io/instance': 'frontend'
      }
    },
    spec: {
      replicas: 2,
      selector: {
        matchLabels: {
          'app.kubernetes.io/name': 'frontend',
          'app.kubernetes.io/instance': 'frontend'
        }
      },
      template: {
        metadata: {
          labels: {
            'app.kubernetes.io/name': 'frontend',
            'app.kubernetes.io/instance': 'frontend'
          }
        },
        spec: {
          containers: [{
            name: 'frontend',
            image: 'nginx:latest',
            ports: [{
              containerPort: 80,
              name: 'http'
            }],
            env: [
              { name: 'NGINX_PORT', value: '80' },
              { name: 'APP_NAME', value: 'frontend' }
            ]
          }]
        }
      }
    }
  }, 'deployment');

  // Frontend Service
  rutter.addManifest({
    apiVersion: 'v1',
    kind: 'Service',
    metadata: {
      name: 'frontend',
      labels: {
        'app.kubernetes.io/name': 'frontend',
        'app.kubernetes.io/instance': 'frontend'
      }
    },
    spec: {
      type: 'ClusterIP',
      ports: [{
        port: 80,
        targetPort: 'http',
        protocol: 'TCP'
      }],
      selector: {
        'app.kubernetes.io/name': 'frontend',
        'app.kubernetes.io/instance': 'frontend'
      }
    }
  }, 'service');

  // Frontend Ingress
  rutter.addManifest({
    apiVersion: 'networking.k8s.io/v1',
    kind: 'Ingress',
    metadata: {
      name: 'frontend',
      labels: {
        'app.kubernetes.io/name': 'frontend',
        'app.kubernetes.io/instance': 'frontend'
      }
    },
    spec: {
      rules: [{
        host: 'app.local',
        http: {
          paths: [{
            path: '/',
            pathType: 'Prefix',
            backend: {
              service: {
                name: 'frontend',
                port: { number: 80 }
              }
            }
          }]
        }
      }]
    }
  }, 'ingress');

  return rutter;
}

// Auto-execute when run directly
if (import.meta.url === new URL(import.meta.url).href) {
  const chart = createChart();
  chart.write('dist');
}
```

### Backend Chart (Rutter + addManifest)

```typescript
import { App } from 'cdk8s';
import { Rutter } from 'timonel';

/**
 * Creates a backend chart with nginx
 * @returns Rutter instance for Helm chart generation
 * @since 2.11.0
 */
export default function createChart() {
  const app = new App({ outdir: 'dist' });

  const rutter = new Rutter({
    meta: {
      name: 'backend',
      version: '1.0.0',
      description: 'backend subchart'
    },
    scope: app,
    defaultValues: {
      appName: 'backend',
      image: 'nginx:latest',
      port: 8080,
      replicas: 2,
    },
  });

  // Backend Deployment
  rutter.addManifest({
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    metadata: {
      name: 'backend',
      labels: {
        'app.kubernetes.io/name': 'backend',
        'app.kubernetes.io/instance': 'backend'
      }
    },
    spec: {
      replicas: 2,
      selector: {
        matchLabels: {
          'app.kubernetes.io/name': 'backend',
          'app.kubernetes.io/instance': 'backend'
        }
      },
      template: {
        metadata: {
          labels: {
            'app.kubernetes.io/name': 'backend',
            'app.kubernetes.io/instance': 'backend'
          }
        },
        spec: {
          containers: [{
            name: 'backend',
            image: 'nginx:latest',
            ports: [{
              containerPort: 8080,
              name: 'http'
            }],
            env: [
              { name: 'NGINX_PORT', value: '8080' },
              { name: 'APP_NAME', value: 'backend' }
            ]
          }]
        }
      }
    }
  }, 'deployment');

  // Backend Service
  rutter.addManifest({
    apiVersion: 'v1',
    kind: 'Service',
    metadata: {
      name: 'backend',
      labels: {
        'app.kubernetes.io/name': 'backend',
        'app.kubernetes.io/instance': 'backend'
      }
    },
    spec: {
      type: 'ClusterIP',
      ports: [{
        port: 8080,
        targetPort: 'http',
        protocol: 'TCP'
      }],
      selector: {
        'app.kubernetes.io/name': 'backend',
        'app.kubernetes.io/instance': 'backend'
      }
    }
  }, 'service');

  return rutter;
}

// Auto-execute when run directly
if (import.meta.url === new URL(import.meta.url).href) {
  const chart = createChart();
  chart.write('dist');
}
```

### Package.json

```json
{
  "name": "simple-web-app",
  "version": "1.0.0",
  "description": "Simple web application umbrella chart",
  "type": "module",
  "scripts": {
    "build": "tsc",
    "synth": "npx tsx umbrella.ts",
    "lint": "helm lint dist",
    "dry-run": "helm install test-release dist --dry-run",
    "install": "helm install simple-web-app dist",
    "uninstall": "helm uninstall simple-web-app"
  },
  "dependencies": {
    "cdk8s": "^2.70.15",
    "timonel": "^2.11.0"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "tsx": "^4.0.0",
    "typescript": "^5.0.0"
  }
}
```

### Umbrella Chart

```typescript
import { App } from 'cdk8s';
import { UmbrellaChartTemplate } from 'timonel';
import frontendChart from './charts/frontend/chart';
import backendChart from './charts/backend/chart';

export function synth(outDir: string) {
  const app = new App({
    outdir: outDir,
    outputFileExtension: '.yaml',
    yamlOutputType: 'FILE_PER_RESOURCE'
  });

  const chart = new UmbrellaChartTemplate(app, 'simple-web-app', {
    name: 'simple-web-app',
    version: '1.0.0',
    description: 'Simple web application umbrella chart',
    subcharts: [
      { 
        name: 'frontend', 
        chart: frontendChart,
        version: '1.0.0'
      },
      { 
        name: 'backend', 
        chart: backendChart,
        version: '1.0.0'
      }
    ]
  });

  chart.writeHelmChart(outDir);
  app.synth();
}

if (import.meta.url === new URL(import.meta.url).href) {
  synth(process.argv[2] || 'dist');
}

export default synth;
```

## Microservices Architecture

A more complex example with multiple microservices.

### Project Structure

```
microservices-app/
├── charts/
│   ├── api-gateway/
│   ├── user-service/
│   ├── product-service/
│   ├── order-service/
│   └── notification-service/
├── umbrella.ts
└── package.json
```

### API Gateway (Manifest Object)

```typescript
// charts/api-gateway/chart.ts
export const apiGatewayManifest = {
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  metadata: {
    name: 'api-gateway',
    labels: {
      'app.kubernetes.io/name': 'api-gateway',
      'app.kubernetes.io/component': 'gateway'
    }
  },
  spec: {
    replicas: 2,
    selector: {
      matchLabels: {
        app: 'api-gateway'
      }
    },
    template: {
      metadata: {
        labels: {
          app: 'api-gateway'
        }
      },
      spec: {
        containers: [{
          name: 'nginx',
          image: 'nginx:latest',
          ports: [{
            containerPort: 80,
            name: 'http'
          }],
          env: [{
            name: 'NGINX_PORT',
            value: '80'
          }]
        }]
      }
    }
  }
};
```

### User Service (cdk8s-plus-33)

```typescript
// charts/user-service/chart.ts
import { Chart, ChartProps } from 'cdk8s';
import { Deployment, Service, ConfigMap } from 'cdk8s-plus-33';

export class UserServiceChart extends Chart {
  public readonly service: Service;
  public readonly deployment: Deployment;
  public readonly configMap: ConfigMap;

  constructor(scope: Chart, id: string, props: ChartProps = {}) {
    super(scope, id, props);

    // ConfigMap for user service
    this.configMap = new ConfigMap(this, 'user-config', {
      data: {
        'DATABASE_URL': 'postgresql://user:pass@postgres:5432/users',
        'REDIS_URL': 'redis://redis:6379',
        'JWT_SECRET': 'your-jwt-secret'
      }
    });

    // User Service Deployment
    this.deployment = new Deployment(this, 'user-deployment', {
      replicas: 3,
      containers: [{
        image: 'node:18-alpine',
        port: 3000,
        envVariables: {
          PORT: '3000',
          NODE_ENV: 'production'
        },
        resources: {
          cpu: {
            request: '100m',
            limit: '500m'
          },
          memory: {
            request: '128Mi',
            limit: '512Mi'
          }
        }
      }]
    });

    // User Service
    this.service = new Service(this, 'user-service', {
      selector: this.deployment,
      ports: [{
        port: 3000,
        targetPort: 3000
      }]
    });
  }
}

export default UserServiceChart;
```

### Package.json

```json
{
  "name": "microservices-app",
  "version": "1.0.0",
  "description": "Microservices architecture umbrella chart",
  "type": "module",
  "scripts": {
    "build": "tsc",
    "synth": "npx tsx umbrella.ts",
    "lint": "helm lint dist",
    "dry-run": "helm install test-release dist --dry-run",
    "install": "helm install microservices-app dist",
    "uninstall": "helm uninstall microservices-app"
  },
  "dependencies": {
    "cdk8s": "^2.70.15",
    "timonel": "^2.11.0"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "tsx": "^4.0.0",
    "typescript": "^5.0.0"
  }
}
```

### Umbrella Chart for Microservices

```typescript
import { App } from 'cdk8s';
import { UmbrellaChart } from 'timonel';
import { UserServiceChart } from './charts/user-service/chart';
import { apiGatewayManifest } from './charts/api-gateway/chart';

export function synth(outDir: string) {
  const app = new App({
    outdir: outDir,
    outputFileExtension: '.yaml',
    yamlOutputType: 'FILE_PER_RESOURCE'
  });

  const chart = new UmbrellaChart(app, 'microservices-app', {
    name: 'microservices-app',
    version: '1.0.0',
    description: 'Microservices architecture umbrella chart',
    subcharts: [
      // API Gateway using manifest object
      { 
        name: 'api-gateway', 
        chart: apiGatewayManifest
      },
      
      // User Service using cdk8s-plus-33
      { 
        name: 'user-service', 
        chart: (scope: any, id: string) => new UserServiceChart(scope, id)
      },
      
      // Product Service using manifest object
      { 
        name: 'product-service', 
        chart: {
          apiVersion: 'apps/v1',
          kind: 'Deployment',
          metadata: {
            name: 'product-service',
            labels: {
              'app.kubernetes.io/name': 'product-service',
              'app.kubernetes.io/component': 'service'
            }
          },
          spec: {
            replicas: 2,
            selector: {
              matchLabels: {
                app: 'product-service'
              }
            },
            template: {
              metadata: {
                labels: {
                  app: 'product-service'
                }
              },
              spec: {
                containers: [{
                  name: 'product-service',
                  image: 'node:18-alpine',
                  port: 3001,
                  env: [{
                    name: 'PORT',
                    value: '3001'
                  }]
                }]
              }
            }
          }
        }
      }
    ]
  });

  chart.writeHelmChart(outDir);
  app.synth();
}

if (import.meta.url === new URL(import.meta.url).href) {
  synth(process.argv[2] || 'dist');
}

export default synth;
```

## Database with Persistence

An example with database services and persistent storage.

### Database Chart (cdk8s-plus-33)

```typescript
import { Chart, ChartProps } from 'cdk8s';
import { Deployment, Service, PersistentVolumeClaim, Secret } from 'cdk8s-plus-33';

export class DatabaseChart extends Chart {
  public readonly service: Service;
  public readonly deployment: Deployment;
  public readonly pvc: PersistentVolumeClaim;
  public readonly secret: Secret;

  constructor(scope: Chart, id: string, props: ChartProps = {}) {
    super(scope, id, props);

    // Database Secret
    this.secret = new Secret(this, 'db-secret', {
      stringData: {
        'MYSQL_ROOT_PASSWORD': 'rootpassword',
        'MYSQL_DATABASE': 'myapp',
        'MYSQL_USER': 'appuser',
        'MYSQL_PASSWORD': 'apppassword'
      }
    });

    // Persistent Volume Claim
    this.pvc = new PersistentVolumeClaim(this, 'mysql-pvc', {
      accessModes: ['ReadWriteOnce'],
      storage: '10Gi',
      storageClassName: 'hostpath'
    });

    // MySQL Deployment
    this.deployment = new Deployment(this, 'mysql-deployment', {
      replicas: 1,
      containers: [{
        image: 'mysql:8.0',
        port: 3306,
        envVariables: {
          'MYSQL_ROOT_PASSWORD': 'rootpassword',
          'MYSQL_DATABASE': 'myapp',
          'MYSQL_USER': 'appuser',
          'MYSQL_PASSWORD': 'apppassword'
        },
        volumeMounts: [{
          name: 'mysql-storage',
          mountPath: '/var/lib/mysql'
        }]
      }],
      volumes: [{
        name: 'mysql-storage',
        persistentVolumeClaim: {
          claimName: this.pvc.name
        }
      }]
    });

    // MySQL Service
    this.service = new Service(this, 'mysql-service', {
      selector: this.deployment,
      ports: [{
        port: 3306,
        targetPort: 3306
      }]
    });
  }
}

export default DatabaseChart;
```

## Mixed Architecture Example

Combining different approaches in a single umbrella chart.

### Package.json

```json
{
  "name": "mixed-architecture-app",
  "version": "1.0.0",
  "description": "Mixed architecture umbrella chart",
  "type": "module",
  "scripts": {
    "build": "tsc",
    "synth": "npx tsx umbrella.ts",
    "lint": "helm lint dist",
    "dry-run": "helm install test-release dist --dry-run",
    "install": "helm install mixed-architecture-app dist",
    "uninstall": "helm uninstall mixed-architecture-app"
  },
  "dependencies": {
    "cdk8s": "^2.70.15",
    "timonel": "^2.11.0"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "tsx": "^4.0.0",
    "typescript": "^5.0.0"
  }
}
```

### Umbrella Chart with Mixed Approaches

```typescript
import { App } from 'cdk8s';
import { UmbrellaChart } from 'timonel';
import { FrontendChart } from './charts/frontend/chart';
import { DatabaseChart } from './charts/database/chart';

export function synth(outDir: string) {
  const app = new App({
    outdir: outDir,
    outputFileExtension: '.yaml',
    yamlOutputType: 'FILE_PER_RESOURCE'
  });

  const chart = new UmbrellaChart(app, 'mixed-architecture-app', {
    name: 'mixed-architecture-app',
    version: '1.0.0',
    description: 'Mixed architecture umbrella chart',
    subcharts: [
      // Frontend using cdk8s-plus-33
      { 
        name: 'frontend', 
        chart: (scope: any, id: string) => new FrontendChart(scope, id)
      },
      
      // Backend using manifest object
      { 
        name: 'backend', 
        chart: {
          apiVersion: 'apps/v1',
          kind: 'Deployment',
          metadata: {
            name: 'backend',
            labels: {
              'app.kubernetes.io/name': 'backend',
              'app.kubernetes.io/component': 'backend'
            }
          },
          spec: {
            replicas: 2,
            selector: {
              matchLabels: {
                app: 'backend'
              }
            },
            template: {
              metadata: {
                labels: {
                  app: 'backend'
                }
              },
              spec: {
                containers: [{
                  name: 'backend',
                  image: 'node:18-alpine',
                  port: 8080,
                  env: [{
                    name: 'PORT',
                    value: '8080'
                  }]
                }]
              }
            }
          }
        }
      },
      
      // Database using cdk8s-plus-33
      { 
        name: 'database', 
        chart: (scope: any, id: string) => new DatabaseChart(scope, id)
      },
      
      // Redis using manifest object
      { 
        name: 'redis', 
        chart: {
          apiVersion: 'apps/v1',
          kind: 'Deployment',
          metadata: {
            name: 'redis',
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
                  port: 6379
                }]
              }
            }
          }
        }
      }
    ]
  });

  chart.writeHelmChart(outDir);
  app.synth();
}

if (import.meta.url === new URL(import.meta.url).href) {
  synth(process.argv[2] || 'dist');
}

export default synth;
```

## Production-Ready Example

A comprehensive example with all production considerations.

### Package.json

```json
{
  "name": "production-app",
  "version": "1.0.0",
  "description": "Production-ready umbrella chart",
  "type": "module",
  "scripts": {
    "build": "tsc",
    "synth": "npx tsx umbrella.ts",
    "lint": "helm lint dist",
    "dry-run": "helm install test-release dist --dry-run",
    "install": "helm install production-app dist",
    "uninstall": "helm uninstall production-app",
    "test": "helm test production-app",
    "upgrade": "helm upgrade production-app dist"
  },
  "dependencies": {
    "cdk8s": "^2.70.15",
    "timonel": "^2.11.0"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "tsx": "^4.0.0",
    "typescript": "^5.0.0",
    "helm": "^3.0.0"
  }
}
```

### Production Umbrella Chart

```typescript
import { App } from 'cdk8s';
import { UmbrellaChart } from 'timonel';
import { FrontendChart } from './charts/frontend/chart';
import { BackendChart } from './charts/backend/chart';
import { DatabaseChart } from './charts/database/chart';

export function synth(outDir: string) {
  const app = new App({
    outdir: outDir,
    outputFileExtension: '.yaml',
    yamlOutputType: 'FILE_PER_RESOURCE'
  });

  const chart = new UmbrellaChart(app, 'production-app', {
    name: 'production-app',
    version: '1.0.0',
    description: 'Production-ready umbrella chart',
    subcharts: [
      // Frontend with production configuration
      { 
        name: 'frontend', 
        chart: (scope: any, id: string) => new FrontendChart(scope, id, {
          replicas: 5,
          image: 'nginx:1.25',
          ingressHost: 'app.example.com',
          ingressPath: '/'
        }),
        version: '1.0.0',
        enabled: true,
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
      },
      
      // Backend with production configuration
      { 
        name: 'backend', 
        chart: (scope: any, id: string) => new BackendChart(scope, id, {
          replicas: 3,
          image: 'node:18-alpine',
          port: 8080
        }),
        version: '1.0.0',
        enabled: true,
        resources: {
          requests: {
            memory: '128Mi',
            cpu: '150m'
          },
          limits: {
            memory: '256Mi',
            cpu: '300m'
          }
        }
      },
      
      // Database with production configuration
      { 
        name: 'database', 
        chart: (scope: any, id: string) => new DatabaseChart(scope, id, {
          replicas: 1,
          image: 'mysql:8.0',
          port: 3306,
          persistence: {
            enabled: true,
            size: '50Gi',
            storageClass: 'fast-ssd'
          }
        }),
        version: '1.0.0',
        enabled: true,
        resources: {
          requests: {
            memory: '512Mi',
            cpu: '200m'
          },
          limits: {
            memory: '1Gi',
            cpu: '500m'
          }
        }
      }
    ]
  });

  chart.writeHelmChart(outDir);
  app.synth();
}

if (import.meta.url === new URL(import.meta.url).href) {
  synth(process.argv[2] || 'dist');
}

export default synth;
```

### Production Values

```yaml
# values.yaml
global:
  namespace: production-app
  imageRegistry: registry.example.com
  imageTag: latest

frontend:
  enabled: true
  replicas: 5
  image:
    repository: nginx
    tag: 1.25
  ingress:
    enabled: true
    host: app.example.com
    tls:
      enabled: true
      secretName: app-tls
  resources:
    requests:
      memory: 64Mi
      cpu: 100m
    limits:
      memory: 128Mi
      cpu: 200m

backend:
  enabled: true
  replicas: 3
  image:
    repository: node
    tag: 18-alpine
  resources:
    requests:
      memory: 128Mi
      cpu: 150m
    limits:
      memory: 256Mi
      cpu: 300m

database:
  enabled: true
  replicas: 1
  image:
    repository: mysql
    tag: 8.0
  persistence:
    enabled: true
    size: 50Gi
    storageClass: fast-ssd
  resources:
    requests:
      memory: 512Mi
      cpu: 200m
    limits:
      memory: 1Gi
      cpu: 500m
  auth:
    rootPassword: ${MYSQL_ROOT_PASSWORD}
    database: myapp
    username: appuser
    password: ${MYSQL_PASSWORD}
```

## Commands Reference

### Basic Commands

```bash
# Create umbrella chart
npx tl umbrella init my-app

# Add subcharts
npx tl umbrella add frontend
npx tl umbrella add backend

# Synthesize chart (dependencies mode)
npx tl umbrella synth

# Inline mode (optional)
npx tl umbrella synth --mode inline

# Build and test
pnpm install
pnpm run build
pnpm run synth
```

### Helm Commands

```bash
# Lint charts
helm lint dist/

# Dry-run installation
helm install test-release dist --dry-run

# Install with custom values
helm install my-app dist \
  --set frontend.replicas=5 \
  --set backend.replicas=3

# Upgrade deployment
helm upgrade my-app dist

# Uninstall
helm uninstall my-app
```

### Kubernetes Commands

```bash
# Check deployment status
kubectl get all -l app.kubernetes.io/name=my-app

# Check specific services
kubectl get pods -l app.kubernetes.io/component=frontend
kubectl get pods -l app.kubernetes.io/component=backend

# Port forward for testing
kubectl port-forward service/frontend-service 8080:80
kubectl port-forward service/backend-service 8081:8080

# Check logs
kubectl logs -l app.kubernetes.io/component=frontend
kubectl logs -l app.kubernetes.io/component=backend
```

## Best Practices

1. **Use descriptive names** for subcharts and resources
2. **Implement proper resource limits** for all containers
3. **Use health checks** (liveness and readiness probes)
4. **Configure proper storage classes** for persistent volumes
5. **Implement proper security contexts** and RBAC
6. **Use environment-specific configurations** for different deployments
7. **Test thoroughly** with helm lint and dry-run before deployment
8. **Document all custom properties** and configuration options
9. **Use consistent labeling strategy** across all resources
10. **Implement proper monitoring** and logging

This comprehensive guide provides practical examples for different use cases and complexity levels when working with Timonel umbrella charts.
