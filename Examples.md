# Examples

Comprehensive examples using Timonel with modern type-safe helpers and environment variable systems.

## Table of Contents

- [Type-Safe Helm Helpers](#type-safe-helm-helpers)
  - [Using valuesRef for Type-Safe Values](#using-valuesref-for-type-safe-values)
  - [Using v.if for Conditional Configuration](#using-vif-for-conditional-configuration)
  - [Using v.with for Field-Level Scoping](#using-vwith-for-field-level-scoping)
  - [Using v.range for Iteration](#using-vrange-for-iteration)
- [Environment Variables](#environment-variables)
  - [Loading from External Configuration](#loading-from-external-configuration)
  - [Vault Integration](#vault-integration)
- [Basic Examples](#basic-examples)
  - [Simple Web Application](#simple-web-application)
  - [API Service with Database](#api-service-with-database)
- [Advanced Examples](#advanced-examples)
  - [Umbrella Chart](#umbrella-chart)
  - [Multi-Environment Setup](#multi-environment-setup)

## Type-Safe Helm Helpers

### Using valuesRef for Type-Safe Values

The modern approach using `valuesRef()` for 100% type-safe value references:

```typescript
import { Rutter, valuesRef } from 'timonel';

const chart = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' },
  defaultValues: {
    replicas: 3,
    image: {
      repository: 'myapp',
      tag: 'latest'
    },
    production: false
  }
});

chart.addManifest({
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  metadata: { name: 'my-app' },
  spec: {
    replicas: valuesRef('replicas'),
    template: {
      spec: {
        containers: [{
          name: 'app',
          image: valuesRef('image.repository', 'image.tag', (repo, tag) => `${repo}:${tag}`)
        }]
      }
    }
  }
}, 'deployment');
```

### Using v.if for Conditional Configuration

Type-safe conditionals with `v.if()`:

```typescript
import { Rutter, v } from 'timonel';

chart.addManifest({
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  spec: {
    replicas: v.if('production', 5, 1),
    template: {
      spec: {
        containers: [{
          resources: v.if('production',
            { memory: '2Gi', cpu: '1000m' },
            { memory: '512Mi', cpu: '200m' }
          )
        }]
      }
    }
  }
}, 'deployment');
```

### Using v.with for Field-Level Scoping

Scope field-level operations with `v.with()`:

```typescript
import { Rutter, v } from 'timonel';

chart.addManifest({
  apiVersion: 'v1',
  kind: 'Pod',
  spec: {
    containers: [
      v.with('container', {
        name: 'app',
        image: 'myapp:latest',
        env: [
          { name: 'ENV', value: 'production' }
        ]
      })
    ]
  }
}, 'pod');
```

### Using v.range for Iteration

Iterate over collections with `v.range()`:

```typescript
import { Rutter, v } from 'timonel';

chart.addManifest({
  apiVersion: 'v1',
  kind: 'ConfigMap',
  data: v.range('envVars', (item) => ({
    [item.name]: item.value
  }))
}, 'config');
```

## Environment Variables

### Loading from External Configuration

Use `loadAndGenerateEnvVars()` for flexible environment variable management:

```typescript
import { Rutter, loadAndGenerateEnvVars } from 'timonel';

const chart = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' },
  defaultValues: {
    global: {
      env: {
        VERSION: '1.0.0',
        LOG_LEVEL: 'info'
      }
    }
  }
});

// Generate environment variables from config
const envVars = loadAndGenerateEnvVars(
  chart.defaultValues,
  'global.env'
);

chart.addManifest({
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  spec: {
    template: {
      spec: {
        containers: [{
          name: 'app',
          env: envVars
        }]
      }
    }
  }
}, 'deployment');
```

### Vault Integration

Load environment variables from Vault during CI/CD:

```bash
# In your CI/CD pipeline
vault kv get -format=json secret/app/env | jq '.data.data' > env-config.json
pnpm run synth
```

Then in your chart:

```typescript
import { Rutter, loadAndGenerateEnvVars } from 'timonel';
import * as fs from 'fs';

const envConfig = JSON.parse(fs.readFileSync('env-config.json', 'utf-8'));

const chart = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' },
  defaultValues: {
    global: { env: envConfig }
  }
});

const envVars = loadAndGenerateEnvVars(
  chart.defaultValues,
  'global.env'
);
```

## Basic Examples

### Simple Web Application

A complete example of a simple web application with deployment and service:

```typescript
import { Rutter, valuesRef, v } from 'timonel';

const chart = new Rutter({
  meta: {
    name: 'web-app',
    version: '1.0.0',
    description: 'Simple web application'
  },
  defaultValues: {
    replicas: 3,
    image: {
      repository: 'nginx',
      tag: 'latest'
    },
    service: {
      type: 'ClusterIP',
      port: 80
    }
  }
});

// Deployment
chart.addManifest({
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  metadata: {
    name: 'web-app',
    labels: { app: 'web-app' }
  },
  spec: {
    replicas: valuesRef('replicas'),
    selector: { matchLabels: { app: 'web-app' } },
    template: {
      metadata: { labels: { app: 'web-app' } },
      spec: {
        containers: [{
          name: 'web',
          image: valuesRef('image.repository', 'image.tag', (repo, tag) => `${repo}:${tag}`),
          ports: [{ containerPort: 80, name: 'http' }]
        }]
      }
    }
  }
}, 'deployment');

// Service
chart.addManifest({
  apiVersion: 'v1',
  kind: 'Service',
  metadata: {
    name: 'web-app',
    labels: { app: 'web-app' }
  },
  spec: {
    type: valuesRef('service.type'),
    ports: [{
      port: valuesRef('service.port'),
      targetPort: 'http'
    }],
    selector: { app: 'web-app' }
  }
}, 'service');

chart.write('./dist');
```

### API Service with Database

Example with API service and database integration:

```typescript
import { Rutter, valuesRef, v } from 'timonel';

const chart = new Rutter({
  meta: {
    name: 'api-service',
    version: '1.0.0'
  },
  defaultValues: {
    api: {
      replicas: 2,
      image: 'api:latest',
      port: 8080
    },
    database: {
      host: 'postgres',
      port: 5432,
      name: 'appdb'
    }
  }
});

// API Deployment
chart.addManifest({
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  metadata: { name: 'api' },
  spec: {
    replicas: valuesRef('api.replicas'),
    template: {
      spec: {
        containers: [{
          name: 'api',
          image: valuesRef('api.image'),
          env: [
            { name: 'DB_HOST', value: valuesRef('database.host') },
            { name: 'DB_PORT', value: valuesRef('database.port') },
            { name: 'DB_NAME', value: valuesRef('database.name') }
          ]
        }]
      }
    }
  }
}, 'api-deployment');

chart.write('./dist');
```

## Advanced Examples

### Umbrella Chart

Managing multiple services with an umbrella chart:

```typescript
import { UmbrellaRutter } from 'timonel';

const umbrella = new UmbrellaRutter({
  meta: {
    name: 'my-platform',
    version: '1.0.0'
  },
  subcharts: [
    {
      name: 'frontend',
      chart: () => import('./charts/frontend/chart.ts')
    },
    {
      name: 'backend',
      chart: () => import('./charts/backend/chart.ts')
    },
    {
      name: 'database',
      chart: () => import('./charts/database/chart.ts')
    }
  ]
});

umbrella.write('./dist');
```

### Multi-Environment Setup

Different configurations for different environments:

```typescript
import { Rutter, valuesRef, v } from 'timonel';

const chart = new Rutter({
  meta: { name: 'multi-env-app', version: '1.0.0' },
  defaultValues: {
    environment: 'development',
    replicas: 1,
    image: { tag: 'dev' }
  }
});

chart.addManifest({
  spec: {
    replicas: v.if('environment', 'production', 5, 1),
    template: {
      spec: {
        containers: [{
          image: valuesRef('image.repository', 'image.tag', (repo, tag) => `${repo}:${tag}`),
          resources: v.if('environment', 'production',
            { memory: '2Gi', cpu: '1000m' },
            { memory: '512Mi', cpu: '200m' }
          )
        }]
      }
    }
  }
}, 'deployment');

chart.write('./dist');
```
