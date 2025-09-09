# Basic Examples

This page provides practical examples of using Timonel to create Helm charts for common deployment scenarios.

## AWS 2048 Game

A production-ready example demonstrating AWS EKS deployment with Application Load Balancer.

### Features

- **Deployment**: 5 replicas with resource requests
- **AWS ALB Ingress**: Internet-facing load balancer with health checks
- **HorizontalPodAutoscaler**: CPU-based auto-scaling (70% utilization)
- **PodDisruptionBudget**: High availability during updates
- **Custom Manifest Naming**: Descriptive file organization

### Quick Start

```bash
# Generate chart
tl synth examples/aws-game-2048 dist/game-2048

# Deploy to EKS
helm install game-2048 dist/game-2048 -f dist/game-2048/values-prod.yaml

# Access the game
kubectl get ingress ingress-2048
```

### Code Structure

```typescript
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'game-2048', version: '0.1.0' },
  manifestName: 'game-2048',
  singleManifestFile: false,
  defaultValues: {
    image: { repository: 'public.ecr.aws/l6m2t8p7/docker-2048', tag: 'latest' },
    replicas: 5,
    service: { port: 80 },
    ingress: { enabled: true },
  },
  envValues: {
    dev: { replicas: 2 },
    staging: { replicas: 3 },
    prod: { replicas: 5 },
  },
});

// Add Kubernetes resources
rutter.addDeployment({
  name: 'app-2048',
  image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`,
  replicas: Number(valuesRef('replicas')),
  containerPort: 80,
  resources: {
    requests: { cpu: '500m', memory: '512Mi' },
  },
});

rutter.addService({
  name: 'service-2048',
  ports: [{ port: Number(valuesRef('service.port')), targetPort: 80 }],
  selector: { app: 'app-2048' },
});

rutter.addAWSALBIngress({
  name: 'ingress-2048',
  serviceName: 'service-2048',
  servicePort: 80,
  scheme: 'internet-facing',
  targetType: 'ip',
});

rutter.addHorizontalPodAutoscaler({
  name: 'hpa-2048',
  targetRef: { name: 'app-2048', kind: 'Deployment' },
  minReplicas: 2,
  maxReplicas: 10,
  metrics: [
    { type: 'Resource', resource: { name: 'cpu', target: { type: 'Utilization', averageUtilization: 70 } } },
  ],
});

rutter.addPodDisruptionBudget({
  name: 'pdb-2048',
  selector: { app: 'app-2048' },
  minAvailable: '50%',
});
```

**[View complete example →](https://github.com/KenkoGeek/timonel/tree/main/examples/aws-game-2048)**

## WordPress with MySQL

A complete web application stack with database and persistent storage.

### Features

- **WordPress 6.4**: With Apache web server
- **MySQL 8.0**: Database with persistent storage
- **Secrets Management**: Database credentials
- **Multi-environment**: Different replica counts and storage sizes
- **Custom Manifest Naming**: Single file organization

### Quick Start

```bash
# Generate chart
tl synth examples/wordpress wordpress-chart

# Deploy to production
helm install wordpress wordpress-chart -f wordpress-chart/values-prod.yaml

# Access WordPress
kubectl get services wordpress-service
```

### Code Structure

```typescript
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'wordpress', version: '0.1.0' },
  manifestName: 'wordpress-app',
  singleManifestFile: true,
  defaultValues: {
    wordpress: {
      image: { repository: 'wordpress', tag: '6.4.0-apache' },
      replicas: 1,
    },
    mysql: {
      image: { repository: 'mysql', tag: '8.0' },
      rootPassword: 'rootpassword123',
      database: 'wordpress',
      user: 'wpuser',
      password: 'wppassword123',
      storage: '10Gi',
    },
    service: { type: 'LoadBalancer', port: 80 },
  },
  envValues: {
    dev: { wordpress: { replicas: 1 }, mysql: { storage: '5Gi' } },
    staging: { wordpress: { replicas: 2 }, mysql: { storage: '8Gi' } },
    prod: { wordpress: { replicas: 3 }, mysql: { storage: '20Gi' } },
  },
});

// MySQL Database
rutter.addSecret({
  name: 'mysql-secret',
  data: {
    'mysql-root-password': valuesRef('mysql.rootPassword'),
    'mysql-password': valuesRef('mysql.password'),
  },
});

rutter.addPersistentVolumeClaim({
  name: 'mysql-pvc',
  accessModes: ['ReadWriteOnce'],
  resources: { requests: { storage: valuesRef('mysql.storage') } },
});

rutter.addDeployment({
  name: 'mysql-db',
  image: `${valuesRef('mysql.image.repository')}:${valuesRef('mysql.image.tag')}`,
  replicas: 1,
  containerPort: 3306,
  env: [
    { name: 'MYSQL_ROOT_PASSWORD', valueFrom: { secretKeyRef: { name: 'mysql-secret', key: 'mysql-root-password' } } },
    { name: 'MYSQL_DATABASE', value: valuesRef('mysql.database') },
    { name: 'MYSQL_USER', value: valuesRef('mysql.user') },
    { name: 'MYSQL_PASSWORD', valueFrom: { secretKeyRef: { name: 'mysql-secret', key: 'mysql-password' } } },
  ],
  volumeMounts: [{ name: 'mysql-storage', mountPath: '/var/lib/mysql' }],
  volumes: [{ name: 'mysql-storage', persistentVolumeClaim: { claimName: 'mysql-pvc' } }],
});

// WordPress Application
rutter.addDeployment({
  name: 'wordpress-app',
  image: `${valuesRef('wordpress.image.repository')}:${valuesRef('wordpress.image.tag')}`,
  replicas: Number(valuesRef('wordpress.replicas')),
  containerPort: 80,
  env: [
    { name: 'WORDPRESS_DB_HOST', value: 'mysql-db:3306' },
    { name: 'WORDPRESS_DB_NAME', value: valuesRef('mysql.database') },
    { name: 'WORDPRESS_DB_USER', value: valuesRef('mysql.user') },
    { name: 'WORDPRESS_DB_PASSWORD', valueFrom: { secretKeyRef: { name: 'mysql-secret', key: 'mysql-password' } } },
  ],
});

rutter.addService({
  name: 'wordpress-service',
  type: valuesRef('service.type'),
  ports: [{ port: Number(valuesRef('service.port')), targetPort: 80 }],
  selector: { app: 'wordpress-app' },
});
```

**[View complete example →](https://github.com/KenkoGeek/timonel/tree/main/examples/wordpress)**

## Key Concepts Demonstrated

### Values References
Use `valuesRef()` to create Helm template placeholders:

```typescript
// Becomes: {{ .Values.image.repository }}:{{ .Values.image.tag }}
image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`
```

### Multi-Environment Configuration
Define environment-specific overrides:

```typescript
envValues: {
  dev: { replicas: 1, resources: { requests: { memory: '128Mi' } } },
  prod: { replicas: 5, resources: { requests: { memory: '512Mi' } } },
}
```

### Custom Manifest Naming
Control how Kubernetes manifests are organized:

```typescript
// Single file: all resources in one YAML file
const rutter = new Rutter({
  manifestName: 'my-app',
  singleManifestFile: true,
  // ...
});

// Separate files: each resource in its own file
const rutter = new Rutter({
  manifestName: 'my-app',
  singleManifestFile: false,
  // ...
});
```

### Resource Management
Add comprehensive resource definitions:

```typescript
rutter.addDeployment({
  name: 'api',
  image: 'nginx:1.27',
  replicas: 3,
  resources: {
    requests: { cpu: '100m', memory: '128Mi' },
    limits: { cpu: '500m', memory: '512Mi' },
  },
  env: [
    { name: 'NODE_ENV', value: 'production' },
    { name: 'PORT', value: '3000' },
  ],
});
```

## Next Steps

- **[Umbrella Examples](Umbrella-Examples)** - Multi-chart deployments
- **[Chart Configuration](Chart-Configuration)** - Advanced chart setup
- **[Kubernetes Resources](Kubernetes-Resources)** - All available resources
- **[Multi-Cloud Support](Multi-Cloud-Support)** - AWS, Azure, GCP integrations