# Kubernetes Resources

Core Kubernetes resources available in Timonel for all cloud providers.

## Basic Workloads

### Deployments
```typescript
rutter.addDeployment({
  name: 'my-app',
  image: 'nginx:1.27',
  replicas: 3,
  containerPort: 80,
  resources: {
    requests: { cpu: '100m', memory: '128Mi' },
    limits: { cpu: '500m', memory: '512Mi' },
  },
});
```

### ReplicaSets ⭐ **New in v2.4.0**
Maintains a stable set of replica pods running at any given time. Usually managed by Deployments, but can be used directly for specific use cases.

```typescript
rutter.addReplicaSet({
  name: 'web-replica',
  image: 'nginx:1.27',
  replicas: 3,
  containerPort: 80,
  matchLabels: {
    'app': 'web-app',
    'version': 'v1'
  },
  resources: {
    requests: { cpu: '100m', memory: '128Mi' },
    limits: { cpu: '200m', memory: '256Mi' },
  },
});
```

### Pods ⭐ **New in v2.4.0**
Creates individual pod resources. Useful for debugging, testing, or one-off tasks.

```typescript
rutter.addPod({
  name: 'debug-pod',
  image: 'busybox:1.35',
  restartPolicy: 'Never',
  env: [
    { name: 'DEBUG', value: 'true' }
  ],
  resources: {
    requests: { cpu: '50m', memory: '64Mi' },
    limits: { cpu: '100m', memory: '128Mi' },
  },
});
```

### StatefulSets
```typescript
rutter.addStatefulSet({
  name: 'database',
  image: 'postgres:13',
  replicas: 3,
  serviceName: 'database-headless',
  containerPort: 5432,
  volumeClaimTemplates: [
    {
      metadata: { name: 'data' },
      spec: {
        accessModes: ['ReadWriteOnce'],
        resources: { requests: { storage: '10Gi' } }
      }
    }
  ]
});
```

### DaemonSets
```typescript
rutter.addDaemonSet({
  name: 'log-collector',
  image: 'fluentd:v1.14',
  containerPort: 24224,
  hostNetwork: true,
  tolerations: [
    {
      key: 'node-role.kubernetes.io/master',
      operator: 'Exists',
      effect: 'NoSchedule'
    }
  ]
});
```

### Services
```typescript
// ClusterIP Service
rutter.addService({
  name: 'my-app',
  ports: [{ port: 80, targetPort: 80 }],
  selector: { app: 'my-app' },
});

// LoadBalancer Service
rutter.addService({
  name: 'my-app-lb',
  type: 'LoadBalancer',
  ports: [{ port: 80, targetPort: 8080 }],
  selector: { app: 'my-app' },
});
```

### ConfigMaps and Secrets
```typescript
// ConfigMap
rutter.addConfigMap({
  name: 'app-config',
  data: {
    'database.url': 'postgresql://localhost:5432/mydb',
    'cache.ttl': '3600',
  },
});

// Secret
rutter.addSecret({
  name: 'app-secrets',
  type: 'Opaque',
  data: {
    username: 'YWRtaW4=', // base64 encoded
    password: 'MWYyZDFlMmU2N2Rm',
  },
});
```

## Batch Workloads

### Jobs
```typescript
// One-time Job
rutter.addJob({
  name: 'db-migration',
  image: 'migrate:latest',
  command: ['migrate', 'up'],
  restartPolicy: 'OnFailure',
  backoffLimit: 3,
  activeDeadlineSeconds: 600,
  ttlSecondsAfterFinished: 86400,
});
```

### CronJobs ⭐ **Enhanced in v2.4.0**
Creates jobs on a repeating schedule using cron syntax. Perfect for backups, cleanup tasks, and periodic processing.

```typescript
// Scheduled CronJob
rutter.addCronJob({
  name: 'backup-job',
  schedule: '0 2 * * *', // Daily at 2 AM
  image: 'backup:latest',
  command: ['backup.sh'],
  args: ['--full', '--compress'],
  restartPolicy: 'OnFailure',
  concurrencyPolicy: 'Forbid',
  successfulJobsHistoryLimit: 3,
  failedJobsHistoryLimit: 1,
  startingDeadlineSeconds: 300,
  backoffLimit: 3,
  activeDeadlineSeconds: 3600,
  env: [
    { name: 'BACKUP_TYPE', value: 'full' },
    { name: 'S3_BUCKET', value: 'my-backups' }
  ],
  resources: {
    requests: { cpu: '100m', memory: '256Mi' },
    limits: { cpu: '500m', memory: '1Gi' },
  },
});
```

**Common CronJob Schedule Examples:**
- `'0 2 * * *'` - Daily at 2:00 AM
- `'*/15 * * * *'` - Every 15 minutes
- `'0 9-17 * * 1-5'` - Every hour from 9 AM to 5 PM, Monday to Friday
- `'0 0 1 * *'` - First day of every month at midnight
- `'@daily'` - Once a day at midnight
- `'@weekly'` - Once a week at midnight on Sunday
- `'@monthly'` - Once a month at midnight on the first day

**CronJob Concurrency Policies:**
- `'Allow'` - Allow concurrent jobs (default)
- `'Forbid'` - Skip new job if previous is still running
- `'Replace'` - Cancel previous job and start new one

## Auto-scaling

### Horizontal Pod Autoscaler (HPA)
```typescript
rutter.addHorizontalPodAutoscaler({
  name: 'my-app-hpa',
  scaleTargetRef: {
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    name: 'my-app',
  },
  minReplicas: 2,
  maxReplicas: 10,
  targetCPUUtilizationPercentage: 70,
});
```

### Vertical Pod Autoscaler (VPA)
```typescript
rutter.addVerticalPodAutoscaler({
  name: 'my-app-vpa',
  targetRef: {
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    name: 'my-app',
  },
  updatePolicy: { updateMode: 'Auto' },
});
```

### Pod Disruption Budget (PDB)
```typescript
rutter.addPodDisruptionBudget({
  name: 'my-app-pdb',
  minAvailable: 1,
  selector: { matchLabels: { app: 'my-app' } },
});
```

## Storage

### Persistent Volume Claims
```typescript
rutter.addPersistentVolumeClaim({
  name: 'data-pvc',
  accessModes: ['ReadWriteOnce'],
  resources: { requests: { storage: '10Gi' } },
  storageClassName: 'fast-ssd',
});
```

## Service Accounts

### Basic ServiceAccount
```typescript
rutter.addServiceAccount({
  name: 'my-app-sa',
  automountServiceAccountToken: true,
});
```

## Ingress

### Basic Ingress
```typescript
rutter.addIngress({
  name: 'my-app-ingress',
  ingressClassName: 'nginx',
  rules: [{
    host: 'app.example.com',
    paths: [{
      path: '/',
      pathType: 'Prefix',
      backend: {
        service: { name: 'my-app', port: { number: 80 } },
      },
    }],
  }],
});
```

## Next Steps

- **[Multi-Cloud Support](Multi-Cloud-Support)** - Cloud-specific resources
- **[Network Security](Network-Security)** - NetworkPolicies and security
- **[Auto-scaling](Auto-scaling)** - Advanced scaling patterns

## Resource Selection Guide

### When to Use Each Workload Type

| Resource | Use Case | Examples |
|----------|----------|----------|
| **Deployment** | Stateless applications with rolling updates | Web servers, APIs, microservices |
| **ReplicaSet** | Direct replica management (rare) | Custom controllers, specific scaling needs |
| **Pod** | Debugging, testing, one-off tasks | Debug containers, manual testing |
| **StatefulSet** | Stateful applications with persistent storage | Databases, message queues, distributed systems |
| **DaemonSet** | Node-level services | Log collectors, monitoring agents, network plugins |
| **Job** | One-time batch processing | Database migrations, data processing, backups |
| **CronJob** | Scheduled recurring tasks | Periodic backups, cleanup jobs, reports |

### Best Practices

#### Resource Management
```typescript
// Always set resource requests and limits
rutter.addDeployment({
  name: 'my-app',
  image: 'myapp:latest',
  resources: {
    requests: { cpu: '100m', memory: '128Mi' }, // Guaranteed resources
    limits: { cpu: '500m', memory: '512Mi' },   // Maximum resources
  },
});
```

#### Security Context
```typescript
// Use non-root security contexts
rutter.addDeployment({
  name: 'secure-app',
  image: 'myapp:latest',
  securityContext: {
    runAsNonRoot: true,
    runAsUser: 1000,
    fsGroup: 2000,
    capabilities: {
      drop: ['ALL'],
      add: ['NET_BIND_SERVICE']
    }
  },
});
```

#### Health Checks
```typescript
// Add liveness and readiness probes
rutter.addDeployment({
  name: 'web-app',
  image: 'nginx:1.27',
  livenessProbe: {
    httpGet: { path: '/health', port: 8080 },
    initialDelaySeconds: 30,
    periodSeconds: 10
  },
  readinessProbe: {
    httpGet: { path: '/ready', port: 8080 },
    initialDelaySeconds: 5,
    periodSeconds: 5
  },
});
```