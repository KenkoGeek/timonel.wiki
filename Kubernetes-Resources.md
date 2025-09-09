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

### CronJobs
```typescript
// Scheduled CronJob
rutter.addCronJob({
  name: 'backup-job',
  schedule: '0 2 * * *', // Daily at 2 AM
  image: 'backup:latest',
  command: ['backup.sh'],
  restartPolicy: 'OnFailure',
  concurrencyPolicy: 'Forbid',
  successfulJobsHistoryLimit: 3,
  failedJobsHistoryLimit: 1,
});
```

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