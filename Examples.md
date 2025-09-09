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
- Custom manifest naming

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

#### AKS with AGIC
```typescript
const rutter = new Rutter({
  meta: { name: 'azure-app', version: '0.1.0' },
  defaultValues: {
    azure: {
      agic: {
        enabled: true,
        backendProtocol: 'http',
        sslRedirect: true
      }
    }
  }
});

rutter.addDeployment({
  name: 'azure-app',
  image: 'my-app:latest',
  replicas: 3,
  containerPort: 8080
});

if (valuesRef('azure.agic.enabled') === 'true') {
  rutter.addAzureAGICIngress({
    name: 'azure-app-agic',
    serviceName: 'azure-app',
    servicePort: 8080,
    backendProtocol: valuesRef('azure.agic.backendProtocol'),
    sslRedirect: Boolean(valuesRef('azure.agic.sslRedirect'))
  });
}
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
- **[Multi-Cloud Support](Multi-Cloud-Support)** - Cloud-specific features
- **[Best Practices](Best-Practices)** - Production deployment guidelines