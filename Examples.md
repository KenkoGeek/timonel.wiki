# Examples

Production-ready examples demonstrating real-world deployment patterns with Timonel.

## Available Examples

### 1. AWS 2048 Game
**Location:** `examples/aws-game-2048/`

A production-ready AWS EKS deployment showcasing:
- Application Load Balancer (ALB) integration
- HorizontalPodAutoscaler for CPU-based scaling
- PodDisruptionBudget for high availability
- Multi-environment configuration
- **NEW v2.4.0+**: Descriptive file names (`deployment-game-2048.yaml`)
- **NEW v2.4.0+**: Auto-generated Helm helpers

**Quick Start:**
```bash
tl synth examples/aws-game-2048 dist/game-2048
helm install game-2048 dist/game-2048 -f dist/game-2048/values-prod.yaml
```

**[View Complete Example →](Basic-Examples#aws-2048-game)**

### 2. WordPress with MySQL
**Location:** `examples/wordpress/`

Complete web application stack featuring:
- WordPress 6.4 with Apache
- MySQL 8.0 database
- Persistent storage for both services
- Secrets management for credentials
- Multi-environment scaling
- **NEW v2.4.0+**: Individual template files with descriptive names
- **NEW v2.4.0+**: Auto-generated `_helpers.tpl` with standard Helm helpers

**Quick Start:**
```bash
tl synth examples/wordpress wordpress-chart
helm install wordpress wordpress-chart -f wordpress-chart/values-prod.yaml
```

**[View Complete Example →](Basic-Examples#wordpress-with-mysql)**

### 3. WordPress Umbrella Chart
**Location:** `examples/wordpress-umbrella/`

Umbrella chart architecture demonstrating:
- MySQL and WordPress as separate subcharts
- Dependency management between services
- Custom manifest naming strategies
- Environment-specific configurations
- Shared global values

**Quick Start:**
```bash
tl synth examples/wordpress-umbrella ./dist
helm install wordpress-umbrella ./dist -f ./dist/values-prod.yaml
```

**[View Complete Example →](Umbrella-Examples#wordpress-umbrella-chart)**

## Example Categories

### Web Applications

#### Simple Web App
```typescript
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'web-app', version: '0.1.0' },
  defaultValues: {
    image: { repository: 'nginx', tag: '1.27' },
    replicas: 2,
    service: { type: 'ClusterIP', port: 80 },
    ingress: { enabled: true, host: 'app.example.com' }
  }
});

rutter.addDeployment({
  name: 'web',
  image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`,
  replicas: Number(valuesRef('replicas')),
  containerPort: 80
});

rutter.addService({
  name: 'web',
  ports: [{ port: Number(valuesRef('service.port')), targetPort: 80 }],
  selector: { app: 'web' }
});

if (valuesRef('ingress.enabled') === 'true') {
  rutter.addIngress({
    name: 'web',
    rules: [{
      host: valuesRef('ingress.host'),
      paths: [{ path: '/', service: 'web', port: 80 }]
    }]
  });
}
```

#### React Frontend with API Backend
```typescript
const rutter = new Rutter({
  meta: { name: 'fullstack-app', version: '0.1.0' },
  defaultValues: {
    frontend: {
      image: { repository: 'my-app/frontend', tag: 'latest' },
      replicas: 2
    },
    backend: {
      image: { repository: 'my-app/backend', tag: 'latest' },
      replicas: 3
    }
  }
});

// Frontend deployment
rutter.addDeployment({
  name: 'frontend',
  image: `${valuesRef('frontend.image.repository')}:${valuesRef('frontend.image.tag')}`,
  replicas: Number(valuesRef('frontend.replicas')),
  containerPort: 3000,
  env: [
    { name: 'REACT_APP_API_URL', value: 'http://backend:8080' }
  ]
});

// Backend deployment
rutter.addDeployment({
  name: 'backend',
  image: `${valuesRef('backend.image.repository')}:${valuesRef('backend.image.tag')}`,
  replicas: Number(valuesRef('backend.replicas')),
  containerPort: 8080,
  env: [
    { name: 'NODE_ENV', value: 'production' },
    { name: 'PORT', value: '8080' }
  ]
});

// Services
rutter.addService({
  name: 'frontend',
  ports: [{ port: 80, targetPort: 3000 }],
  selector: { app: 'frontend' }
});

rutter.addService({
  name: 'backend',
  ports: [{ port: 8080, targetPort: 8080 }],
  selector: { app: 'backend' }
});
```

### Microservices

#### API Gateway Pattern
```typescript
const rutter = new Rutter({
  meta: { name: 'api-gateway', version: '0.1.0' },
  defaultValues: {
    gateway: {
      image: { repository: 'nginx', tag: '1.27' },
      replicas: 2
    },
    services: {
      user: { host: 'user-service', port: 8080 },
      order: { host: 'order-service', port: 8080 },
      payment: { host: 'payment-service', port: 8080 }
    }
  }
});

// API Gateway with custom nginx config
rutter.addConfigMap({
  name: 'gateway-config',
  data: {
    'nginx.conf': `
events { worker_connections 1024; }
http {
  upstream user-service {
    server ${valuesRef('services.user.host')}:${valuesRef('services.user.port')};
  }
  upstream order-service {
    server ${valuesRef('services.order.host')}:${valuesRef('services.order.port')};
  }
  upstream payment-service {
    server ${valuesRef('services.payment.host')}:${valuesRef('services.payment.port')};
  }
  
  server {
    listen 80;
    location /api/users { proxy_pass http://user-service; }
    location /api/orders { proxy_pass http://order-service; }
    location /api/payments { proxy_pass http://payment-service; }
  }
}
    `
  }
});

rutter.addDeployment({
  name: 'gateway',
  image: `${valuesRef('gateway.image.repository')}:${valuesRef('gateway.image.tag')}`,
  replicas: Number(valuesRef('gateway.replicas')),
  containerPort: 80,
  volumeMounts: [{ name: 'config', mountPath: '/etc/nginx/nginx.conf', subPath: 'nginx.conf' }],
  volumes: [{ name: 'config', configMap: { name: 'gateway-config' } }]
});
```

### Databases

#### PostgreSQL with Backup
```typescript
const rutter = new Rutter({
  meta: { name: 'postgres-db', version: '0.1.0' },
  defaultValues: {
    postgres: {
      image: { repository: 'postgres', tag: '15' },
      database: 'myapp',
      username: 'user',
      password: 'password123'
    },
    persistence: { size: '20Gi' },
    backup: {
      enabled: true,
      schedule: '0 2 * * *', // Daily at 2 AM
      retention: '7d'
    }
  }
});

// PostgreSQL secret
rutter.addSecret({
  name: 'postgres-secret',
  data: {
    'postgres-password': valuesRef('postgres.password'),
    'postgres-user': valuesRef('postgres.username'),
    'postgres-db': valuesRef('postgres.database')
  }
});

// PostgreSQL PVC
rutter.addPersistentVolumeClaim({
  name: 'postgres-pvc',
  accessModes: ['ReadWriteOnce'],
  resources: { requests: { storage: valuesRef('persistence.size') } }
});

// PostgreSQL deployment
rutter.addDeployment({
  name: 'postgres',
  image: `${valuesRef('postgres.image.repository')}:${valuesRef('postgres.image.tag')}`,
  replicas: 1,
  containerPort: 5432,
  env: [
    { name: 'POSTGRES_DB', valueFrom: { secretKeyRef: { name: 'postgres-secret', key: 'postgres-db' } } },
    { name: 'POSTGRES_USER', valueFrom: { secretKeyRef: { name: 'postgres-secret', key: 'postgres-user' } } },
    { name: 'POSTGRES_PASSWORD', valueFrom: { secretKeyRef: { name: 'postgres-secret', key: 'postgres-password' } } }
  ],
  volumeMounts: [{ name: 'data', mountPath: '/var/lib/postgresql/data' }],
  volumes: [{ name: 'data', persistentVolumeClaim: { claimName: 'postgres-pvc' } }]
});

// Backup CronJob
if (valuesRef('backup.enabled') === 'true') {
  rutter.addCronJob({
    name: 'postgres-backup',
    schedule: valuesRef('backup.schedule'),
    image: 'postgres:15',
    command: ['sh', '-c'],
    args: [`
      pg_dump -h postgres -U $POSTGRES_USER $POSTGRES_DB > /backup/backup-$(date +%Y%m%d-%H%M%S).sql &&
      find /backup -name "*.sql" -mtime +${valuesRef('backup.retention')} -delete
    `],
    env: [
      { name: 'POSTGRES_USER', valueFrom: { secretKeyRef: { name: 'postgres-secret', key: 'postgres-user' } } },
      { name: 'POSTGRES_DB', valueFrom: { secretKeyRef: { name: 'postgres-secret', key: 'postgres-db' } } },
      { name: 'PGPASSWORD', valueFrom: { secretKeyRef: { name: 'postgres-secret', key: 'postgres-password' } } }
    ],
    volumeMounts: [{ name: 'backup', mountPath: '/backup' }],
    volumes: [{ name: 'backup', persistentVolumeClaim: { claimName: 'backup-pvc' } }]
  });
}
```

### Workers and Jobs

#### Background Worker
```typescript
const rutter = new Rutter({
  meta: { name: 'worker', version: '0.1.0' },
  defaultValues: {
    worker: {
      image: { repository: 'my-app/worker', tag: 'latest' },
      replicas: 3
    },
    redis: {
      host: 'redis',
      port: 6379
    },
    queue: {
      name: 'default',
      concurrency: 5
    }
  }
});

rutter.addDeployment({
  name: 'worker',
  image: `${valuesRef('worker.image.repository')}:${valuesRef('worker.image.tag')}`,
  replicas: Number(valuesRef('worker.replicas')),
  env: [
    { name: 'REDIS_URL', value: `redis://${valuesRef('redis.host')}:${valuesRef('redis.port')}` },
    { name: 'QUEUE_NAME', value: valuesRef('queue.name') },
    { name: 'CONCURRENCY', value: valuesRef('queue.concurrency') }
  ],
  resources: {
    requests: { cpu: '100m', memory: '256Mi' },
    limits: { cpu: '500m', memory: '512Mi' }
  }
});

// HPA for worker scaling based on queue length
rutter.addHorizontalPodAutoscaler({
  name: 'worker-hpa',
  targetRef: { kind: 'Deployment', name: 'worker' },
  minReplicas: 1,
  maxReplicas: 20,
  metrics: [
    {
      type: 'External',
      external: {
        metric: {
          name: 'redis_queue_length',
          selector: { matchLabels: { queue: valuesRef('queue.name') } }
        },
        target: { type: 'Value', value: '10' }
      }
    }
  ]
});
```

#### Batch Job
```typescript
const rutter = new Rutter({
  meta: { name: 'data-processor', version: '0.1.0' },
  defaultValues: {
    job: {
      image: { repository: 'my-app/processor', tag: 'latest' },
      parallelism: 3,
      completions: 10,
      backoffLimit: 3
    },
    input: {
      bucket: 'data-input',
      prefix: 'raw/'
    },
    output: {
      bucket: 'data-output',
      prefix: 'processed/'
    }
  }
});

rutter.addJob({
  name: 'data-processor',
  image: `${valuesRef('job.image.repository')}:${valuesRef('job.image.tag')}`,
  parallelism: Number(valuesRef('job.parallelism')),
  completions: Number(valuesRef('job.completions')),
  backoffLimit: Number(valuesRef('job.backoffLimit')),
  env: [
    { name: 'INPUT_BUCKET', value: valuesRef('input.bucket') },
    { name: 'INPUT_PREFIX', value: valuesRef('input.prefix') },
    { name: 'OUTPUT_BUCKET', value: valuesRef('output.bucket') },
    { name: 'OUTPUT_PREFIX', value: valuesRef('output.prefix') }
  ],
  resources: {
    requests: { cpu: '500m', memory: '1Gi' },
    limits: { cpu: '2000m', memory: '4Gi' }
  }
});
```

## Container Registry Examples

### Multi-Cloud Container Registry Access
**Location:** `examples/container-registries-example/`

Demonstrates secure, credential-free access to container registries across all major cloud providers:
- AWS ECR with IAM Roles for Service Accounts (IRSA)
- Azure ACR with Workload Identity
- GCP Artifact Registry with Workload Identity
- Multi-cloud deployment patterns
- Security best practices and token management

**Quick Start:**
```bash
tl synth examples/container-registries-example container-registries-chart
helm install container-registries container-registries-chart
```

**[View Complete Examples →](Container-Registry-Examples)**

---

## Cloud-Specific Examples

### AWS Examples

#### EKS with ALB and IRSA
```typescript
const rutter = new Rutter({
  meta: { name: 'aws-app', version: '0.1.0' },
  defaultValues: {
    aws: {
      region: 'us-west-2',
      irsa: {
        roleArn: 'arn:aws:iam::123456789012:role/MyAppRole'
      }
    }
  }
});

// IRSA ServiceAccount
rutter.addAWSIRSAServiceAccount({
  name: 'aws-app-irsa',
  roleArn: valuesRef('aws.irsa.roleArn'),
  awsRegion: valuesRef('aws.region')
});

// Application with AWS SDK access
rutter.addDeployment({
  name: 'aws-app',
  image: 'my-app:latest',
  replicas: 3,
  serviceAccountName: 'aws-app-irsa',
  env: [
    { name: 'AWS_REGION', value: valuesRef('aws.region') }
  ]
});

// ALB Ingress
rutter.addAWSALBIngress({
  name: 'aws-app-alb',
  serviceName: 'aws-app',
  servicePort: 80,
  scheme: 'internet-facing',
  targetType: 'ip',
  healthCheck: {
    path: '/health',
    intervalSeconds: 30,
    timeoutSeconds: 5
  }
});
```

### Azure Examples

#### AKS with Workload Identity and Key Vault
```typescript
const rutter = new Rutter({
  meta: { name: 'azure-secure-app', version: '0.1.0' },
  defaultValues: {
    azure: {
      workloadIdentity: {
        clientId: '12345678-1234-1234-1234-123456789012',
        tenantId: '87654321-4321-4321-4321-210987654321'
      },
      keyVault: {
        name: 'my-app-keyvault'
      }
    }
  }
});

// Workload Identity ServiceAccount
rutter.addAzureWorkloadIdentityServiceAccount({
  name: 'app-identity',
  clientId: valuesRef('azure.workloadIdentity.clientId'),
  tenantId: valuesRef('azure.workloadIdentity.tenantId'),
  tokenExpiration: 3600
});

// Key Vault secrets
rutter.addAzureKeyVaultSecretProviderClass({
  name: 'app-secrets',
  keyVaultName: valuesRef('azure.keyVault.name'),
  tenantId: valuesRef('azure.workloadIdentity.tenantId'),
  objects: [
    { objectName: 'database-connection', objectType: 'secret', objectAlias: 'DB_CONNECTION' },
    { objectName: 'api-key', objectType: 'secret', objectAlias: 'API_KEY' }
  ],
  userAssignedIdentityID: valuesRef('azure.workloadIdentity.clientId')
});

// Application deployment
rutter.addDeployment({
  name: 'secure-app',
  image: 'myregistry.azurecr.io/secure-app:latest',
  replicas: 3,
  containerPort: 8080,
  serviceAccountName: 'app-identity',
  
  // Mount Key Vault secrets
  volumes: [{
    name: 'secrets-store',
    csi: {
      driver: 'secrets-store.csi.k8s.io',
      readOnly: true,
      volumeAttributes: {
        secretProviderClass: 'app-secrets'
      }
    }
  }],
  volumeMounts: [{
    name: 'secrets-store',
    mountPath: '/mnt/secrets-store',
    readOnly: true
  }],
  
  // Environment variables from mounted secrets
  env: [
    { name: 'DB_CONNECTION', valueFrom: { secretKeyRef: { name: 'app-secrets', key: 'DB_CONNECTION' } } },
    { name: 'API_KEY', valueFrom: { secretKeyRef: { name: 'app-secrets', key: 'API_KEY' } } }
  ]
});
```

#### AKS with AGIC and Azure Files
```typescript
const rutter = new Rutter({
  meta: { name: 'azure-web-app', version: '0.1.0' },
  defaultValues: {
    azure: {
      agic: {
        enabled: true,
        backendProtocol: 'https',
        sslRedirect: true,
        healthProbePath: '/health'
      },
      storage: {
        files: {
          enabled: true,
          skuName: 'Premium_LRS',
          size: '100Gi'
        }
      }
    }
  }
});

// Azure Files StorageClass
rutter.addAzureFilesStorageClass({
  name: 'azure-files-premium',
  skuName: valuesRef('azure.storage.files.skuName'),
  protocol: 'smb',
  allowSharedAccess: true,
  networkEndpointType: 'privateEndpoint'
});

// Shared storage PVC
rutter.addAzureFilesPersistentVolumeClaim({
  name: 'shared-storage',
  storageClassName: 'azure-files-premium',
  size: valuesRef('azure.storage.files.size'),
  accessModes: ['ReadWriteMany']
});

// Web application with shared storage
rutter.addDeployment({
  name: 'web-app',
  image: 'nginx:1.27',
  replicas: 3,
  containerPort: 80,
  volumeMounts: [{
    name: 'shared-content',
    mountPath: '/usr/share/nginx/html/uploads'
  }],
  volumes: [{
    name: 'shared-content',
    persistentVolumeClaim: 'shared-storage'
  }]
});

// Service
rutter.addService({
  name: 'web-app',
  ports: [{ port: 80, targetPort: 80 }],
  selector: { 'app.kubernetes.io/name': 'web-app' }
});

// AGIC Ingress
if (valuesRef('azure.agic.enabled') === 'true') {
  rutter.addAzureAGICIngress({
    name: 'web-app-ingress',
    rules: [{
      host: 'app.example.com',
      paths: [{
        path: '/*',
        pathType: 'Prefix',
        backend: { service: { name: 'web-app', port: { number: 80 } } }
      }]
    }],
    backendProtocol: valuesRef('azure.agic.backendProtocol'),
    sslRedirect: Boolean(valuesRef('azure.agic.sslRedirect')),
    healthProbePath: valuesRef('azure.agic.healthProbePath'),
    cookieBasedAffinity: true,
    requestTimeout: 30
  });
}
```

#### Azure Disk Storage with High Performance
```typescript
const rutter = new Rutter({
  meta: { name: 'azure-database', version: '0.1.0' },
  defaultValues: {
    database: {
      image: { repository: 'postgres', tag: '15' },
      storage: {
        size: '100Gi',
        iops: 3000,
        throughput: 200
      }
    }
  }
});

// High-performance Azure Disk StorageClass
rutter.addAzureDiskStorageClass({
  name: 'azure-premium-zrs',
  skuName: 'Premium_ZRS',
  fsType: 'ext4',
  cachingMode: 'ReadWrite',
  diskIOPSReadWrite: Number(valuesRef('database.storage.iops')),
  diskMBpsReadWrite: Number(valuesRef('database.storage.throughput')),
  allowVolumeExpansion: true,
  volumeBindingMode: 'WaitForFirstConsumer',
  networkAccessPolicy: 'AllowPrivate',
  tags: {
    Environment: 'production',
    Application: 'database'
  }
});

// Database PVC
rutter.addPersistentVolumeClaim({
  name: 'postgres-data',
  storageClassName: 'azure-premium-zrs',
  accessModes: ['ReadWriteOnce'],
  resources: {
    requests: { storage: valuesRef('database.storage.size') }
  }
});

// PostgreSQL deployment
rutter.addDeployment({
  name: 'postgres',
  image: `${valuesRef('database.image.repository')}:${valuesRef('database.image.tag')}`,
  replicas: 1,
  containerPort: 5432,
  env: [
    { name: 'POSTGRES_DB', value: 'myapp' },
    { name: 'POSTGRES_USER', value: 'postgres' },
    { name: 'POSTGRES_PASSWORD', valueFrom: { secretKeyRef: { name: 'postgres-secret', key: 'password' } } }
  ],
  volumeMounts: [{
    name: 'data',
    mountPath: '/var/lib/postgresql/data'
  }],
  volumes: [{
    name: 'data',
    persistentVolumeClaim: 'postgres-data'
  }],
  resources: {
    requests: { cpu: '500m', memory: '1Gi' },
    limits: { cpu: '2000m', memory: '4Gi' }
  }
});
```

## Testing Examples

### Local Development
```bash
# Test with Kind cluster
kind create cluster --name timonel-test

# Generate and install chart
tl synth examples/wordpress wordpress-test
helm install wordpress wordpress-test \
  -f wordpress-test/values-dev.yaml \
  --set service.type=NodePort

# Port forward to access
kubectl port-forward svc/wordpress-service 8080:80
```

### CI/CD Pipeline
```bash
# Validate charts
tl validate examples/aws-game-2048
tl validate examples/wordpress
tl validate examples/wordpress-umbrella

# Generate charts
tl synth examples/aws-game-2048 dist/game-2048
tl synth examples/wordpress dist/wordpress
tl synth examples/wordpress-umbrella dist/wordpress-umbrella

# Helm lint
helm lint dist/game-2048
helm lint dist/wordpress
helm lint dist/wordpress-umbrella

# Template validation
helm template test dist/game-2048 --debug
helm template test dist/wordpress --debug
helm template test dist/wordpress-umbrella --debug
```

## Example Repository Structure

```text
examples/
├── aws-game-2048/          # AWS EKS example
│   ├── chart.ts
│   ├── README.md
│   └── package.json
├── wordpress/              # Single chart example
│   ├── chart.ts
│   ├── README.md
│   └── package.json
├── wordpress-umbrella/     # Umbrella chart example
│   ├── umbrella.ts
│   ├── charts/
│   │   ├── mysql/
│   │   │   └── chart.ts
│   │   └── wordpress/
│   │       └── chart.ts
│   ├── README.md
│   └── package.json
└── README.md              # Examples overview
```

## Next Steps

- **[Basic Examples](Basic-Examples)** - Detailed walkthrough of core examples
- **[Umbrella Examples](Umbrella-Examples)** - Complex multi-chart patterns
- **[Azure Integration](Azure-Integration)** - Complete Azure/AKS deployment guide
- **[Multi-Cloud Support](Multi-Cloud-Support)** - Cloud-specific features
- **[Best Practices](Best-Practices)** - Production deployment guidelines