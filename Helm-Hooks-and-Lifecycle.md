# Helm Hooks and Lifecycle Management

This guide covers how to implement Helm hooks and lifecycle management in Timonel using type-safe `addManifest()` methods.

## Table of Contents

- [What are Helm Hooks?](#what-are-helm-hooks)
- [Hook Types](#hook-types)
- [Hook Annotations](#hook-annotations)
- [Type-Safe Hook Examples](#type-safe-hook-examples)
- [Best Practices](#best-practices)

## What are Helm Hooks?

Helm hooks allow you to intervene at specific points in a release lifecycle. They are Kubernetes resources (usually Jobs or Pods) with special annotations that tell Helm when to execute them.

## Hook Types

| Hook | Description | When it runs |
|------|-------------|--------------|
| `pre-install` | Before any resources are installed | Before `helm install` |
| `post-install` | After all resources are installed | After `helm install` |
| `pre-upgrade` | Before any resources are upgraded | Before `helm upgrade` |
| `post-upgrade` | After all resources are upgraded | After `helm upgrade` |
| `pre-delete` | Before any resources are deleted | Before `helm uninstall` |
| `post-delete` | After all resources are deleted | After `helm uninstall` |
| `pre-rollback` | Before rollback operation | Before `helm rollback` |
| `post-rollback` | After rollback operation | After `helm rollback` |
| `test` | When `helm test` is invoked | On demand |

## Hook Annotations

Hooks use three key annotations:

```typescript
{
  'helm.sh/hook': 'pre-install',              // Hook type
  'helm.sh/hook-weight': '0',                 // Execution order (-5 to 5)
  'helm.sh/hook-delete-policy': 'hook-succeeded' // Cleanup policy
}
```

### Hook Delete Policies

- `before-hook-creation`: Delete previous hook before new one (default)
- `hook-succeeded`: Delete hook after successful execution
- `hook-failed`: Delete hook after failed execution

## Type-Safe Hook Examples

### Pre-Install Hook: Database Migration

```typescript
import { Rutter, helmInclude, valuesRef } from 'timonel';

interface AppValues {
  database: {
    host: string;
    name: string;
  };
  migration: {
    image: string;
    tag: string;
  };
}

const v = valuesRef<AppValues>();

const chart = new Rutter({
  meta: {
    name: 'my-app',
    version: '1.0.0',
  },
  defaultValues: {
    database: {
      host: 'postgres',
      name: 'mydb',
    },
    migration: {
      image: 'migrate/migrate',
      tag: 'v4.15.2',
    },
  },
});

// Add pre-install migration job
chart.addManifest(
  {
    apiVersion: 'batch/v1',
    kind: 'Job',
    metadata: {
      name: `{{ include "chart.fullname" . }}-migration`,
      labels: helmInclude('chart.labels', '.', { pipe: 'nindent 4' }),
      annotations: {
        'helm.sh/hook': 'pre-install,pre-upgrade',
        'helm.sh/hook-weight': '-5',
        'helm.sh/hook-delete-policy': 'before-hook-creation',
      },
    },
    spec: {
      backoffLimit: 3,
      template: {
        metadata: {
          name: 'db-migration',
        },
        spec: {
          restartPolicy: 'Never',
          containers: [
            {
              name: 'migrate',
              image: `{{ ${v.migration.image} }}:{{ ${v.migration.tag} }}`,
              command: [
                'migrate',
                '-path',
                '/migrations',
                '-database',
                `postgres://{{ ${v.database.host} }}/{{ ${v.database.name} }}`,
                'up',
              ],
              volumeMounts: [
                {
                  name: 'migrations',
                  mountPath: '/migrations',
                },
              ],
            },
          ],
          volumes: [
            {
              name: 'migrations',
              configMap: {
                name: `{{ include "chart.fullname" . }}-migrations`,
              },
            },
          ],
        },
      },
    },
  },
  'pre-install-migration',
);
```

### Post-Install Hook: Smoke Test

```typescript
import { Rutter, helmInclude, valuesRef } from 'timonel';

interface AppValues {
  service: {
    name: string;
    port: number;
  };
}

const v = valuesRef<AppValues>();

chart.addManifest(
  {
    apiVersion: 'batch/v1',
    kind: 'Job',
    metadata: {
      name: `{{ include "chart.fullname" . }}-smoke-test`,
      labels: helmInclude('chart.labels', '.', { pipe: 'nindent 4' }),
      annotations: {
        'helm.sh/hook': 'post-install,post-upgrade',
        'helm.sh/hook-weight': '0',
        'helm.sh/hook-delete-policy': 'hook-succeeded',
      },
    },
    spec: {
      template: {
        spec: {
          restartPolicy: 'Never',
          containers: [
            {
              name: 'smoke-test',
              image: 'curlimages/curl:latest',
              command: [
                'sh',
                '-c',
                `curl -f http://{{ ${v.service.name} }}:{{ ${v.service.port} }}/health || exit 1`,
              ],
            },
          ],
        },
      },
    },
  },
  'post-install-smoke-test',
);
```

### Pre-Delete Hook: Backup

```typescript
import { Rutter, helmInclude, valuesRef } from 'timonel';

interface AppValues {
  backup: {
    enabled: boolean;
    s3Bucket: string;
  };
}

const v = valuesRef<AppValues>();

chart.addManifest(
  {
    apiVersion: 'batch/v1',
    kind: 'Job',
    metadata: {
      name: `{{ include "chart.fullname" . }}-backup`,
      labels: helmInclude('chart.labels', '.', { pipe: 'nindent 4' }),
      annotations: {
        'helm.sh/hook': 'pre-delete',
        'helm.sh/hook-weight': '-10',
        'helm.sh/hook-delete-policy': 'hook-succeeded',
      },
    },
    spec: {
      template: {
        spec: {
          restartPolicy: 'OnFailure',
          serviceAccountName: `{{ include "chart.fullname" . }}-backup-sa`,
          containers: [
            {
              name: 'backup',
              image: 'amazon/aws-cli:latest',
              command: [
                'sh',
                '-c',
                `aws s3 cp /data s3://{{ ${v.backup.s3Bucket} }}/backup-$(date +%Y%m%d-%H%M%S) --recursive`,
              ],
              volumeMounts: [
                {
                  name: 'data',
                  mountPath: '/data',
                },
              ],
            },
          ],
          volumes: [
            {
              name: 'data',
              persistentVolumeClaim: {
                claimName: `{{ include "chart.fullname" . }}-data`,
              },
            },
          ],
        },
      },
    },
  },
  'pre-delete-backup',
);
```

### Test Hook: Integration Test

```typescript
import { Rutter, helmInclude } from 'timonel';

chart.addManifest(
  {
    apiVersion: 'v1',
    kind: 'Pod',
    metadata: {
      name: `{{ include "chart.fullname" . }}-test-connection`,
      labels: helmInclude('chart.labels', '.', { pipe: 'nindent 4' }),
      annotations: {
        'helm.sh/hook': 'test',
      },
    },
    spec: {
      restartPolicy: 'Never',
      containers: [
        {
          name: 'wget',
          image: 'busybox',
          command: ['wget'],
          args: [`{{ include "chart.fullname" . }}:{{ .Values.service.port }}`],
        },
      ],
    },
  },
  'test-connection',
);
```

### Multiple Hooks with Execution Order

```typescript
import { Rutter, helmInclude } from 'timonel';

// Hook 1: Create database (weight: -10, runs first)
chart.addManifest(
  {
    apiVersion: 'batch/v1',
    kind: 'Job',
    metadata: {
      name: `{{ include "chart.fullname" . }}-create-db`,
      annotations: {
        'helm.sh/hook': 'pre-install',
        'helm.sh/hook-weight': '-10',
        'helm.sh/hook-delete-policy': 'hook-succeeded',
      },
    },
    spec: {
      template: {
        spec: {
          restartPolicy: 'Never',
          containers: [
            {
              name: 'create-db',
              image: 'postgres:15',
              command: ['psql', '-c', 'CREATE DATABASE myapp;'],
            },
          ],
        },
      },
    },
  },
  'pre-install-create-db',
);

// Hook 2: Run migrations (weight: -5, runs second)
chart.addManifest(
  {
    apiVersion: 'batch/v1',
    kind: 'Job',
    metadata: {
      name: `{{ include "chart.fullname" . }}-migrate`,
      annotations: {
        'helm.sh/hook': 'pre-install',
        'helm.sh/hook-weight': '-5',
        'helm.sh/hook-delete-policy': 'hook-succeeded',
      },
    },
    spec: {
      template: {
        spec: {
          restartPolicy: 'Never',
          containers: [
            {
              name: 'migrate',
              image: 'migrate/migrate:v4.15.2',
              command: ['migrate', 'up'],
            },
          ],
        },
      },
    },
  },
  'pre-install-migrate',
);

// Hook 3: Seed data (weight: 0, runs third)
chart.addManifest(
  {
    apiVersion: 'batch/v1',
    kind: 'Job',
    metadata: {
      name: `{{ include "chart.fullname" . }}-seed`,
      annotations: {
        'helm.sh/hook': 'pre-install',
        'helm.sh/hook-weight': '0',
        'helm.sh/hook-delete-policy': 'hook-succeeded',
      },
    },
    spec: {
      template: {
        spec: {
          restartPolicy: 'Never',
          containers: [
            {
              name: 'seed',
              image: 'myapp/seeder:latest',
              command: ['npm', 'run', 'seed'],
            },
          ],
        },
      },
    },
  },
  'pre-install-seed',
);
```

### Conditional Hook Execution

```typescript
import { Rutter, helmInclude, valuesRef } from 'timonel';

interface AppValues {
  backup: {
    enabled: boolean;
  };
}

const v = valuesRef<AppValues>();

// Only create backup hook if enabled
const backupManifest = {
  apiVersion: 'batch/v1',
  kind: 'Job',
  metadata: {
    name: `{{ include "chart.fullname" . }}-backup`,
    annotations: {
      'helm.sh/hook': 'pre-upgrade',
      'helm.sh/hook-weight': '-5',
      'helm.sh/hook-delete-policy': 'hook-succeeded',
    },
  },
  spec: {
    template: {
      spec: {
        restartPolicy: 'Never',
        containers: [
          {
            name: 'backup',
            image: 'backup-tool:latest',
            command: ['backup.sh'],
          },
        ],
      },
    },
  },
};

// Add conditionally
chart.addConditionalManifest(backupManifest, 'backup.enabled', 'pre-upgrade-backup');
```

## Best Practices

### 1. Use Appropriate Hook Weights

```typescript
// Database operations: -10 to -5
'helm.sh/hook-weight': '-10'  // Create database
'helm.sh/hook-weight': '-5'   // Run migrations

// Application setup: -4 to 0
'helm.sh/hook-weight': '-2'   // Seed data
'helm.sh/hook-weight': '0'    // Smoke tests

// Cleanup operations: 1 to 5
'helm.sh/hook-weight': '5'    // Send notifications
```

### 2. Choose Correct Delete Policy

```typescript
// For idempotent operations (migrations, setup)
'helm.sh/hook-delete-policy': 'before-hook-creation'

// For one-time operations (tests, notifications)
'helm.sh/hook-delete-policy': 'hook-succeeded'

// For debugging failed hooks
'helm.sh/hook-delete-policy': 'hook-failed'
```

### 3. Set Appropriate Restart Policies

```typescript
// For Jobs that should retry on failure
restartPolicy: 'OnFailure'

// For Jobs that should not retry
restartPolicy: 'Never'
```

### 4. Add Timeout and Backoff Limits

```typescript
spec: {
  backoffLimit: 3,           // Retry up to 3 times
  activeDeadlineSeconds: 300, // Timeout after 5 minutes
  template: {
    // ...
  }
}
```

### 5. Use ServiceAccounts for RBAC

```typescript
// Create ServiceAccount for hook
chart.addManifest({
  apiVersion: 'v1',
  kind: 'ServiceAccount',
  metadata: {
    name: `{{ include "chart.fullname" . }}-hook-sa`,
  },
}, 'hook-serviceaccount');

// Use in hook Job
spec: {
  template: {
    spec: {
      serviceAccountName: `{{ include "chart.fullname" . }}-hook-sa`,
      // ...
    }
  }
}
```

## Common Hook Patterns

### Database Migration Pattern

```typescript
// 1. Pre-install: Create database
// 2. Pre-install: Run migrations
// 3. Install: Deploy application
// 4. Post-install: Verify database connection
```

### Blue-Green Deployment Pattern

```typescript
// 1. Pre-upgrade: Backup current state
// 2. Upgrade: Deploy new version
// 3. Post-upgrade: Run smoke tests
// 4. Post-upgrade: Switch traffic (if tests pass)
```

### Cleanup Pattern

```typescript
// 1. Pre-delete: Backup data
// 2. Pre-delete: Notify monitoring systems
// 3. Delete: Remove resources
// 4. Post-delete: Clean up external resources
```

## Testing Hooks

```bash
# Test hook execution without installing
helm install my-app ./chart --dry-run --debug

# Install and watch hook execution
helm install my-app ./chart --wait --timeout 10m

# Run test hooks
helm test my-app

# Check hook job status
kubectl get jobs -l app.kubernetes.io/managed-by=Helm

# View hook logs
kubectl logs job/my-app-pre-install-migration
```

## Related Documentation

- [API Reference](API-Reference.md) - Complete API documentation
- [Examples](Examples.md) - More usage examples
- [Best Practices](Best-Practices.md) - Recommended patterns
