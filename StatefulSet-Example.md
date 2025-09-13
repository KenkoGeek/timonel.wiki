# addStatefulSet() Example

Creates Kubernetes StatefulSets for stateful applications requiring ordered deployment and persistent storage.

## Basic Usage

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'database-cluster', version: '1.0.0' }
});

// StatefulSet for PostgreSQL cluster
rutter.addStatefulSet({
  name: 'database',
  image: 'postgres:15',
  replicas: 3,
  serviceName: 'database-headless',
  containerPort: 5432,
  env: [
    { name: 'POSTGRES_DB', value: 'testdb' },
    { name: 'POSTGRES_USER', value: 'testuser' },
    { name: 'POSTGRES_PASSWORD', value: 'testpass' }
  ],
  resources: {
    requests: { cpu: '100m', memory: '256Mi' },
    limits: { cpu: '500m', memory: '512Mi' }
  }
});

// Headless service for StatefulSet
rutter.addService({
  name: 'database-headless',
  port: 5432,
  targetPort: 5432,
  clusterIP: 'None', // Headless service
  selector: { 'app.kubernetes.io/name': '{{ include "chart.name" . }}' }
});
```

## Generated YAML

```yaml
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: database
spec:
  replicas: 3
  selector:
    matchLabels:
      app.kubernetes.io/name: '{{ include "chart.name" . }}'
  serviceName: database-headless
  template:
    metadata:
      labels:
        app.kubernetes.io/name: '{{ include "chart.name" . }}'
    spec:
      containers:
        - name: database
          image: postgres:15
          ports:
            - containerPort: 5432
          env:
            - name: POSTGRES_DB
              value: testdb
            - name: POSTGRES_USER
              value: testuser
            - name: POSTGRES_PASSWORD
              value: testpass
          resources:
            limits:
              cpu: 500m
              memory: 512Mi
            requests:
              cpu: 100m
              memory: 256Mi
```

## Test Results ✅

**Deployed successfully on kind cluster:**

```bash
kubectl get statefulset database
# NAME       READY   AGE
# database   3/3     5s

kubectl get pods -l app.kubernetes.io/name=test-all-helpers
# NAME         READY   STATUS    RESTARTS   AGE
# database-0   1/1     Running   0          4s
# database-1   1/1     Running   0          3s  
# database-2   1/1     Running   0          2s
```

## Key Features

- **Ordered Deployment**: Pods created sequentially (database-0, database-1, database-2)
- **Stable Network Identity**: Each pod gets predictable hostname
- **Headless Service**: Required for StatefulSet networking
- **Automatic Labels**: Consistent selector matching

## Interface Simplification

Timonel's StatefulSet interface is simplified but effective:

```typescript
// Timonel interface (simplified)
{
  name: string;
  image: string;
  replicas?: number;
  serviceName: string;
  containerPort?: number;
  env?: Array<{name: string, value: string}>;
  resources?: ResourceRequirements;
}
```

**Note**: For advanced features like `volumeClaimTemplates`, use raw Kubernetes YAML or contribute to Timonel.

## Common Patterns

### Database Cluster with Persistent Storage

```typescript
// Note: Current interface doesn't support volumeClaimTemplates
// Use this pattern for simple stateful apps
rutter.addStatefulSet({
  name: 'redis-cluster',
  image: 'redis:7-alpine',
  replicas: 3,
  serviceName: 'redis-headless',
  containerPort: 6379,
  env: [
    { name: 'REDIS_CLUSTER_ENABLED', value: 'yes' }
  ]
});
```

### Message Queue

```typescript
rutter.addStatefulSet({
  name: 'rabbitmq',
  image: 'rabbitmq:3-management',
  replicas: 3,
  serviceName: 'rabbitmq-headless',
  containerPort: 5672,
  env: [
    { name: 'RABBITMQ_DEFAULT_USER', value: 'admin' },
    { name: 'RABBITMQ_DEFAULT_PASS', value: 'password' }
  ]
});
```

## Best Practices

1. **Always create headless service** - Required for StatefulSet
2. **Use stable storage** - Consider volumeClaimTemplates for production
3. **Plan for scaling** - StatefulSets scale sequentially
4. **Monitor startup order** - Pods start one by one
5. **Use init containers** - For setup tasks before main container

## Limitations

- **No volumeClaimTemplates support** - Current interface limitation
- **Simplified configuration** - Advanced features need raw YAML
- **Single container only** - No multi-container support in interface

## Related Examples

- [Service Example](Service-Example) - Headless service setup
- [PVC Example](PersistentVolumeClaim-Example) - Persistent storage
- [Secret Example](Secret-Example) - Database credentials
