# Examples

Real-world examples demonstrating Timonel's capabilities for generating Helm charts.

## Table of Contents

- [Type-Safe Helm Helpers](#type-safe-helm-helpers)
  - [Using valuesRef for Type-Safe Values](#using-valuesref-for-type-safe-values)
  - [Using v.if for Conditional Configuration](#using-vif-for-conditional-configuration)
- [Complete Application Examples](#complete-application-examples)
  - [Web Application with Database](#web-application-with-database)
  - [Multi-Environment Setup](#multi-environment-setup)

## Type-Safe Helm Helpers

### Using valuesRef for Type-Safe Values

The modern approach using `valuesRef<T>()` for 100% type-safe value references:

```typescript
import { Rutter, valuesRef } from 'timonel';

interface MyValues {
  replicas: number;
  image: {
    repository: string;
    tag: string;
  };
  production: boolean;
}

const chart = new Rutter({
  meta: { name: 'myapp', version: '1.0.0' },
  defaultValues: {
    replicas: 3,
    image: {
      repository: 'myapp',
      tag: 'latest'
    },
    production: false
  }
});

const v = valuesRef<MyValues>();

chart.addManifest({
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  metadata: { name: 'myapp' },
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
```

### Using v.if for Conditional Configuration

Type-safe conditionals with `v.if()`:

```typescript
import { Rutter, valuesRef } from 'timonel';

interface MyValues {
  production: boolean;
  autoscaling: { enabled: boolean };
  replicaCount: number;
  resources: {
    production: { memory: string; cpu: string };
    development: { memory: string; cpu: string };
  };
}

const chart = new Rutter({
  meta: { name: 'myapp', version: '1.0.0' },
  defaultValues: {
    production: false,
    autoscaling: { enabled: false },
    replicaCount: 3,
    resources: {
      production: { memory: '2Gi', cpu: '1000m' },
      development: { memory: '512Mi', cpu: '200m' }
    }
  }
});

const v = valuesRef<MyValues>();

chart.addManifest({
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  spec: {
    // Conditional replicas field
    replicas: v.if(v.autoscaling.enabled.not(), v.replicaCount),
    template: {
      spec: {
        containers: [{
          name: 'app',
          // Conditional resources based on environment
          resources: v.if(
            v.production,
            v.resources.production
          )
        }]
      }
    }
  }
}, 'deployment');
```

## Complete Application Examples

### Web Application with Database

Complete example with Deployment, Service, and ConfigMap:

```typescript
import { Rutter, valuesRef, helmInclude, createHelmExpression as helm } from 'timonel';

interface AppValues {
  replicaCount: number;
  image: { repository: string; tag: string };
  service: { type: string; port: number };
  database: {
    host: string;
    port: number;
    name: string;
  };
  nodeSelector?: Record<string, string>;
}

const chart = new Rutter({
  meta: {
    name: 'webapp',
    version: '1.0.0',
    description: 'Web application with database'
  },
  defaultValues: {
    replicaCount: 3,
    image: {
      repository: 'webapp',
      tag: 'v1.0.0'
    },
    service: {
      type: 'ClusterIP',
      port: 80
    },
    database: {
      host: 'postgres',
      port: 5432,
      name: 'appdb'
    }
  }
});

const v = valuesRef<AppValues>();

// Deployment
chart.addManifest({
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  metadata: {
    name: helmInclude('webapp.fullname', '.'),
    labels: helmInclude('webapp.labels', '.', { pipe: 'nindent 4' })
  },
  spec: {
    replicas: v.replicaCount,
    selector: {
      matchLabels: helmInclude('webapp.selectorLabels', '.', { pipe: 'nindent 6' })
    },
    template: {
      metadata: {
        labels: helmInclude('webapp.selectorLabels', '.', { pipe: 'nindent 8' })
      },
      spec: {
        containers: [{
          name: 'webapp',
          image: helm('{{ .Values.image.repository }}:{{ .Values.image.tag }}'),
          ports: [{ containerPort: 8080 }],
          env: [
            { name: 'DB_HOST', value: v.database.host },
            { name: 'DB_PORT', value: v.database.port },
            { name: 'DB_NAME', value: v.database.name }
          ]
        }],
        // Conditional nodeSelector
        nodeSelector: v.if(v.nodeSelector, v.nodeSelector)
      }
    }
  }
}, 'deployment');

// Service
chart.addManifest({
  apiVersion: 'v1',
  kind: 'Service',
  metadata: {
    name: helmInclude('webapp.fullname', '.'),
    labels: helmInclude('webapp.labels', '.', { pipe: 'nindent 4' })
  },
  spec: {
    type: v.service.type,
    ports: [{
      port: v.service.port,
      targetPort: 8080,
      protocol: 'TCP',
      name: 'http'
    }],
    selector: helmInclude('webapp.selectorLabels', '.', { pipe: 'nindent 4' })
  }
}, 'service');

// Write chart
chart.write('./dist/webapp');
```

### Multi-Environment Setup

Example with environment-specific values:

```typescript
import { Rutter, valuesRef } from 'timonel';

interface EnvValues {
  environment: string;
  replicaCount: number;
  resources: {
    limits: { memory: string; cpu: string };
    requests: { memory: string; cpu: string };
  };
  autoscaling: {
    enabled: boolean;
    minReplicas: number;
    maxReplicas: number;
  };
}

const chart = new Rutter({
  meta: {
    name: 'myapp',
    version: '1.0.0',
    description: 'Multi-environment application'
  },
  defaultValues: {
    environment: 'development',
    replicaCount: 2,
    resources: {
      limits: { memory: '512Mi', cpu: '500m' },
      requests: { memory: '256Mi', cpu: '250m' }
    },
    autoscaling: {
      enabled: false,
      minReplicas: 2,
      maxReplicas: 10
    }
  },
  envValues: {
    production: {
      environment: 'production',
      replicaCount: 5,
      resources: {
        limits: { memory: '2Gi', cpu: '2000m' },
        requests: { memory: '1Gi', cpu: '1000m' }
      },
      autoscaling: {
        enabled: true,
        minReplicas: 3,
        maxReplicas: 20
      }
    },
    staging: {
      environment: 'staging',
      replicaCount: 3,
      resources: {
        limits: { memory: '1Gi', cpu: '1000m' },
        requests: { memory: '512Mi', cpu: '500m' }
      },
      autoscaling: {
        enabled: true,
        minReplicas: 2,
        maxReplicas: 10
      }
    }
  }
});

const v = valuesRef<EnvValues>();

chart.addManifest({
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  spec: {
    // Conditional replicas based on autoscaling
    replicas: v.if(v.autoscaling.enabled.not(), v.replicaCount),
    template: {
      spec: {
        containers: [{
          name: 'app',
          resources: {
            limits: {
              memory: v.resources.limits.memory,
              cpu: v.resources.limits.cpu
            },
            requests: {
              memory: v.resources.requests.memory,
              cpu: v.resources.requests.cpu
            }
          }
        }]
      }
    }
  }
}, 'deployment');

// HorizontalPodAutoscaler (only if autoscaling enabled)
chart.addConditionalManifest({
  apiVersion: 'autoscaling/v2',
  kind: 'HorizontalPodAutoscaler',
  spec: {
    minReplicas: v.autoscaling.minReplicas,
    maxReplicas: v.autoscaling.maxReplicas,
    metrics: [{
      type: 'Resource',
      resource: {
        name: 'cpu',
        target: {
          type: 'Utilization',
          averageUtilization: 80
        }
      }
    }]
  }
}, 'autoscaling.enabled', 'hpa');

chart.write('./dist/myapp');
```

## Related Documentation

- [API Reference](API-Reference) - Complete API documentation
- [Helm Helpers System](Helm-Helpers-System) - Type-safe helper functions
- [Best Practices](Best-Practices) - Recommended patterns
- [Umbrella Charts](Examples-Umbrella-Charts) - Multi-chart examples
