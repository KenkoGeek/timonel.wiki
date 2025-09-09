# Umbrella Examples

Umbrella charts allow you to manage multiple subcharts as a single deployable unit. This is perfect for complex applications that consist of multiple services.

## WordPress Umbrella Chart

A comprehensive example showing how to structure an umbrella chart with MySQL and WordPress as separate subcharts.

### Architecture

```text
wordpress-umbrella/
├── umbrella.ts              # Main umbrella chart definition
├── charts/
│   ├── mysql/
│   │   └── chart.ts         # MySQL subchart
│   └── wordpress/
│       └── chart.ts         # WordPress subchart
└── README.md
```

### Generated Structure

```text
dist/
├── Chart.yaml              # Umbrella chart with dependencies
├── values.yaml             # Combined values for all subcharts
├── values-dev.yaml         # Development environment
├── values-prod.yaml        # Production environment
├── charts/
│   ├── mysql/              # MySQL subchart
│   │   ├── Chart.yaml
│   │   ├── values.yaml
│   │   └── templates/
│   │       └── mysql-database.yaml    # Single file
│   └── wordpress/          # WordPress subchart
│       ├── Chart.yaml
│       ├── values.yaml
│       └── templates/
│           ├── wordpress-app-deployment-wordpress.yaml
│           ├── wordpress-app-service-wordpress-service.yaml
│           └── wordpress-app-persistentvolumeclaim-wordpress-pvc.yaml
└── templates/
    └── NOTES.txt
```

### Quick Start

```bash
# Generate umbrella chart
tl synth examples/wordpress-umbrella ./dist

# Deploy to development
helm install wordpress-dev ./dist -f ./dist/values-dev.yaml

# Deploy to production
helm install wordpress-prod ./dist -f ./dist/values-prod.yaml

# Check deployment
kubectl get pods
kubectl get services
kubectl get pvc
```

### Umbrella Definition

```typescript
// umbrella.ts
import { createUmbrella } from 'timonel';
import { rutter as mysql } from './charts/mysql/chart';
import { rutter as wordpress } from './charts/wordpress/chart';

const umbrella = createUmbrella({
  meta: {
    name: 'wordpress-umbrella',
    version: '0.1.0',
    description: 'WordPress with MySQL umbrella chart',
  },
  subcharts: [
    { name: 'mysql', rutter: mysql },
    { name: 'wordpress', rutter: wordpress },
  ],
  globalValues: {
    storageClass: 'gp2',
    namespace: 'default',
  },
  envValues: {
    dev: {
      mysql: { persistence: { size: '5Gi' } },
      wordpress: { service: { type: 'NodePort' } },
    },
    prod: {
      mysql: { persistence: { size: '20Gi' } },
      wordpress: { 
        service: { type: 'LoadBalancer' },
        persistence: { size: '50Gi' },
      },
    },
  },
});

export default function run(outDir: string) {
  umbrella.write(outDir);
}
```

### MySQL Subchart

```typescript
// charts/mysql/chart.ts
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel';

export const rutter = new Rutter({
  meta: { name: 'mysql', version: '0.1.0' },
  manifestName: 'mysql-database',
  singleManifestFile: true,
  defaultValues: {
    image: { repository: 'mysql', tag: '8.0' },
    auth: {
      rootPassword: 'rootpassword123',
      database: 'wordpress',
      username: 'wpuser',
      password: 'wppassword123',
    },
    persistence: { size: '10Gi' },
  },
});

// Secret for MySQL credentials
rutter.addSecret({
  name: 'mysql-secret',
  data: {
    'mysql-root-password': valuesRef('auth.rootPassword'),
    'mysql-password': valuesRef('auth.password'),
  },
});

// Persistent storage
rutter.addPersistentVolumeClaim({
  name: 'mysql-pvc',
  accessModes: ['ReadWriteOnce'],
  resources: { requests: { storage: valuesRef('persistence.size') } },
});

// MySQL deployment
rutter.addDeployment({
  name: 'mysql',
  image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`,
  replicas: 1,
  containerPort: 3306,
  env: [
    { name: 'MYSQL_ROOT_PASSWORD', valueFrom: { secretKeyRef: { name: 'mysql-secret', key: 'mysql-root-password' } } },
    { name: 'MYSQL_DATABASE', value: valuesRef('auth.database') },
    { name: 'MYSQL_USER', value: valuesRef('auth.username') },
    { name: 'MYSQL_PASSWORD', valueFrom: { secretKeyRef: { name: 'mysql-secret', key: 'mysql-password' } } },
  ],
  volumeMounts: [{ name: 'mysql-storage', mountPath: '/var/lib/mysql' }],
  volumes: [{ name: 'mysql-storage', persistentVolumeClaim: { claimName: 'mysql-pvc' } }],
  resources: {
    requests: { cpu: '250m', memory: '512Mi' },
    limits: { cpu: '500m', memory: '1Gi' },
  },
});

// MySQL service
rutter.addService({
  name: 'mysql',
  ports: [{ port: 3306, targetPort: 3306 }],
  selector: { app: 'mysql' },
});
```

### WordPress Subchart

```typescript
// charts/wordpress/chart.ts
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel';

export const rutter = new Rutter({
  meta: { name: 'wordpress', version: '0.1.0' },
  manifestName: 'wordpress-app',
  singleManifestFile: false,
  defaultValues: {
    image: { repository: 'wordpress', tag: '6.4.0-apache' },
    replicas: 1,
    database: {
      host: 'mysql:3306',
      name: 'wordpress',
      username: 'wpuser',
      password: 'wppassword123',
    },
    service: { type: 'LoadBalancer', port: 80 },
    persistence: { size: '10Gi' },
  },
});

// WordPress PVC for uploads/themes
rutter.addPersistentVolumeClaim({
  name: 'wordpress-pvc',
  accessModes: ['ReadWriteOnce'],
  resources: { requests: { storage: valuesRef('persistence.size') } },
});

// WordPress deployment
rutter.addDeployment({
  name: 'wordpress',
  image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`,
  replicas: Number(valuesRef('replicas')),
  containerPort: 80,
  env: [
    { name: 'WORDPRESS_DB_HOST', value: valuesRef('database.host') },
    { name: 'WORDPRESS_DB_NAME', value: valuesRef('database.name') },
    { name: 'WORDPRESS_DB_USER', value: valuesRef('database.username') },
    { name: 'WORDPRESS_DB_PASSWORD', value: valuesRef('database.password') },
  ],
  volumeMounts: [{ name: 'wordpress-storage', mountPath: '/var/www/html' }],
  volumes: [{ name: 'wordpress-storage', persistentVolumeClaim: { claimName: 'wordpress-pvc' } }],
  resources: {
    requests: { cpu: '250m', memory: '512Mi' },
    limits: { cpu: '500m', memory: '1Gi' },
  },
});

// WordPress service
rutter.addService({
  name: 'wordpress-service',
  type: valuesRef('service.type'),
  ports: [{ port: Number(valuesRef('service.port')), targetPort: 80 }],
  selector: { app: 'wordpress' },
});
```

## CLI Commands for Umbrella Charts

Timonel provides dedicated CLI commands for umbrella chart management:

### Initialize Umbrella Chart

```bash
# Create new umbrella chart structure
tl umbrella init my-stack

# This creates:
# my-stack/
# ├── umbrella.ts
# ├── charts/
# └── README.md
```

### Add Subcharts

```bash
# Add new subchart to existing umbrella
cd my-stack
tl umbrella add database
tl umbrella add frontend
tl umbrella add api

# This creates:
# charts/
# ├── database/
# │   └── chart.ts
# ├── frontend/
# │   └── chart.ts
# └── api/
#     └── chart.ts
```

### Generate Umbrella Chart

```bash
# Synthesize complete umbrella chart
tl umbrella synth ./dist

# Or use regular synth command
tl synth . ./dist
```

## Configuration Patterns

### Global Values

Values shared across all subcharts:

```typescript
globalValues: {
  storageClass: 'gp2',
  namespace: 'production',
  labels: {
    environment: 'prod',
    team: 'platform',
  },
}
```

### Environment-Specific Values

Different configurations per environment:

```typescript
envValues: {
  dev: {
    mysql: { 
      persistence: { size: '5Gi' },
      resources: { requests: { memory: '256Mi' } },
    },
    wordpress: { 
      replicas: 1,
      service: { type: 'NodePort' },
    },
  },
  prod: {
    mysql: { 
      persistence: { size: '100Gi' },
      resources: { requests: { memory: '2Gi' } },
    },
    wordpress: { 
      replicas: 5,
      service: { type: 'LoadBalancer' },
      resources: { requests: { memory: '1Gi' } },
    },
  },
}
```

### Subchart Dependencies

Automatic dependency management in `Chart.yaml`:

```yaml
# Generated Chart.yaml
apiVersion: v2
name: wordpress-umbrella
version: 0.1.0
dependencies:
  - name: mysql
    version: 0.1.0
    repository: file://charts/mysql
  - name: wordpress
    version: 0.1.0
    repository: file://charts/wordpress
```

## Advanced Patterns

### Custom Manifest Naming Strategies

Each subchart can use different naming strategies:

```typescript
// MySQL: Single file approach
const mysql = new Rutter({
  manifestName: 'mysql-database',
  singleManifestFile: true,
  // All MySQL resources in mysql-database.yaml
});

// WordPress: Separate files approach
const wordpress = new Rutter({
  manifestName: 'wordpress-app',
  singleManifestFile: false,
  // Each resource in separate files:
  // wordpress-app-deployment-wordpress.yaml
  // wordpress-app-service-wordpress-service.yaml
  // wordpress-app-persistentvolumeclaim-wordpress-pvc.yaml
});
```

### Cross-Subchart Communication

Configure services to communicate between subcharts:

```typescript
// In WordPress subchart
env: [
  { name: 'WORDPRESS_DB_HOST', value: 'mysql:3306' }, // References MySQL service
  { name: 'REDIS_HOST', value: 'redis:6379' },        // References Redis service
]
```

### Conditional Resources

Use Helm conditionals in umbrella charts:

```typescript
// In umbrella definition
envValues: {
  dev: {
    redis: { enabled: false },      // Disable Redis in dev
    wordpress: { cache: false },
  },
  prod: {
    redis: { enabled: true },       // Enable Redis in prod
    wordpress: { cache: true },
  },
}
```

## Deployment Strategies

### Rolling Updates

```bash
# Update specific subchart
helm upgrade wordpress-prod ./dist \
  --set wordpress.image.tag=6.4.1-apache \
  -f ./dist/values-prod.yaml

# Update with new values
helm upgrade wordpress-prod ./dist \
  --set mysql.persistence.size=50Gi \
  -f ./dist/values-prod.yaml
```

### Blue-Green Deployment

```bash
# Deploy green environment
helm install wordpress-green ./dist \
  -f ./dist/values-prod.yaml \
  --set wordpress.service.selector.version=green

# Switch traffic
kubectl patch service wordpress-service \
  -p '{"spec":{"selector":{"version":"green"}}}'

# Remove blue environment
helm uninstall wordpress-blue
```

## Troubleshooting

### Common Issues

1. **Subchart not found**: Ensure subchart directories exist and contain `chart.ts`
2. **Values not propagating**: Check subchart value namespacing
3. **Service discovery**: Verify service names match between subcharts

### Debugging Commands

```bash
# Validate umbrella structure
tl validate .

# Check generated Chart.yaml
cat ./dist/Chart.yaml

# Template without installing
helm template wordpress ./dist -f ./dist/values-dev.yaml

# Debug specific subchart
helm template wordpress ./dist/charts/mysql
```

**[View complete example →](https://github.com/KenkoGeek/timonel/tree/main/examples/wordpress-umbrella)**

## Next Steps

- **[Chart Configuration](Chart-Configuration)** - Advanced chart setup
- **[CLI Commands](CLI-Commands)** - Complete CLI reference
- **[Multi-Cloud Support](Multi-Cloud-Support)** - Cloud-specific features
- **[Network Security](Network-Security)** - NetworkPolicy patterns