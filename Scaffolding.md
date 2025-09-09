# Scaffolding

Timonel provides powerful scaffolding capabilities to quickly generate chart structures, umbrella charts, and project templates.

## Basic Chart Scaffolding

### Initialize New Chart

```bash
# Create a new chart with default structure
tl init my-app

# This creates:
# charts/my-app/
# └── chart.ts
```

**Generated chart.ts:**

```typescript
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel';

const rutter = new Rutter({
  meta: {
    name: 'my-app',
    version: '0.1.0',
    description: 'Example Helm chart generated with timonel + cdk8s',
    appVersion: '1.0.0',
  },
  defaultValues: {
    image: { repository: 'nginx', tag: '1.27' },
    replicas: 1,
    service: { port: 80 },
  },
  envValues: {
    dev: { replicas: 1 },
    prod: { replicas: 3 },
  },
});

// Add Kubernetes resources
rutter.addDeployment({
  name: 'my-app',
  image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`,
  replicas: Number(valuesRef('replicas')),
  containerPort: 80,
});

rutter.addService({
  name: 'my-app',
  ports: [{ port: Number(valuesRef('service.port')), targetPort: 80 }],
  selector: { app: 'my-app' },
});

export default function run(outDir: string) {
  rutter.write(outDir);
}
```

### Custom Chart Templates

```bash
# Initialize with specific template
tl init my-api --template=api
tl init my-web --template=web
tl init my-worker --template=worker
```

## Umbrella Chart Scaffolding

### Initialize Umbrella Chart

```bash
# Create umbrella chart structure
tl umbrella init my-stack

# This creates:
# my-stack/
# ├── umbrella.ts
# ├── charts/
# └── README.md
```

**Generated umbrella.ts:**

```typescript
import { createUmbrella } from 'timonel';

const umbrella = createUmbrella({
  meta: {
    name: 'my-stack',
    version: '0.1.0',
    description: 'Umbrella chart for my-stack',
  },
  subcharts: [
    // Add subcharts here
  ],
  globalValues: {
    storageClass: 'gp2',
    namespace: 'default',
  },
  envValues: {
    dev: {
      // Development overrides
    },
    prod: {
      // Production overrides
    },
  },
});

export default function run(outDir: string) {
  umbrella.write(outDir);
}
```

### Add Subcharts to Umbrella

```bash
# Add individual subcharts
cd my-stack
tl umbrella add database
tl umbrella add api
tl umbrella add frontend
tl umbrella add redis

# This creates:
# charts/
# ├── database/
# │   └── chart.ts
# ├── api/
# │   └── chart.ts
# ├── frontend/
# │   └── chart.ts
# └── redis/
#     └── chart.ts
```

**Generated subchart (database/chart.ts):**

```typescript
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel';

export const rutter = new Rutter({
  meta: { name: 'database', version: '0.1.0' },
  defaultValues: {
    image: { repository: 'postgres', tag: '15' },
    auth: {
      database: 'myapp',
      username: 'user',
      password: 'password123',
    },
    persistence: { size: '10Gi' },
  },
});

// Add database resources
rutter.addSecret({
  name: 'database-secret',
  data: {
    'postgres-password': valuesRef('auth.password'),
  },
});

rutter.addPersistentVolumeClaim({
  name: 'database-pvc',
  accessModes: ['ReadWriteOnce'],
  resources: { requests: { storage: valuesRef('persistence.size') } },
});

rutter.addDeployment({
  name: 'database',
  image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`,
  replicas: 1,
  containerPort: 5432,
  env: [
    { name: 'POSTGRES_DB', value: valuesRef('auth.database') },
    { name: 'POSTGRES_USER', value: valuesRef('auth.username') },
    { name: 'POSTGRES_PASSWORD', valueFrom: { secretKeyRef: { name: 'database-secret', key: 'postgres-password' } } },
  ],
  volumeMounts: [{ name: 'data', mountPath: '/var/lib/postgresql/data' }],
  volumes: [{ name: 'data', persistentVolumeClaim: { claimName: 'database-pvc' } }],
});

rutter.addService({
  name: 'database',
  ports: [{ port: 5432, targetPort: 5432 }],
  selector: { app: 'database' },
});
```

## Advanced Scaffolding Patterns

### Multi-Service Application

```bash
# Create complete microservices stack
tl umbrella init ecommerce-platform
cd ecommerce-platform

# Add all services
tl umbrella add database      # PostgreSQL
tl umbrella add redis         # Cache
tl umbrella add api-gateway   # API Gateway
tl umbrella add user-service  # User management
tl umbrella add order-service # Order processing
tl umbrella add payment-service # Payment processing
tl umbrella add frontend      # React frontend
```

**Updated umbrella.ts:**

```typescript
import { createUmbrella } from 'timonel';
import { rutter as database } from './charts/database/chart';
import { rutter as redis } from './charts/redis/chart';
import { rutter as apiGateway } from './charts/api-gateway/chart';
import { rutter as userService } from './charts/user-service/chart';
import { rutter as orderService } from './charts/order-service/chart';
import { rutter as paymentService } from './charts/payment-service/chart';
import { rutter as frontend } from './charts/frontend/chart';

const umbrella = createUmbrella({
  meta: {
    name: 'ecommerce-platform',
    version: '0.1.0',
    description: 'Complete e-commerce platform',
  },
  subcharts: [
    { name: 'database', rutter: database },
    { name: 'redis', rutter: redis },
    { name: 'api-gateway', rutter: apiGateway },
    { name: 'user-service', rutter: userService },
    { name: 'order-service', rutter: orderService },
    { name: 'payment-service', rutter: paymentService },
    { name: 'frontend', rutter: frontend },
  ],
  globalValues: {
    storageClass: 'gp2',
    imageRegistry: 'my-registry.com',
    environment: 'production',
  },
  envValues: {
    dev: {
      database: { persistence: { size: '5Gi' } },
      redis: { persistence: { enabled: false } },
      'user-service': { replicas: 1 },
      'order-service': { replicas: 1 },
      'payment-service': { replicas: 1 },
      frontend: { replicas: 1 },
    },
    prod: {
      database: { persistence: { size: '100Gi' } },
      redis: { persistence: { enabled: true, size: '20Gi' } },
      'user-service': { replicas: 3, autoscaling: { enabled: true } },
      'order-service': { replicas: 3, autoscaling: { enabled: true } },
      'payment-service': { replicas: 5, autoscaling: { enabled: true } },
      frontend: { replicas: 3, autoscaling: { enabled: true } },
    },
  },
});

export default function run(outDir: string) {
  umbrella.write(outDir);
}
```

### Cloud-Specific Templates

```bash
# AWS-specific scaffolding
tl init my-aws-app --template=aws
# Includes: ALB Ingress, EBS StorageClass, IRSA ServiceAccount

# Azure-specific scaffolding  
tl init my-azure-app --template=azure
# Includes: AGIC Ingress, Azure Disk StorageClass, Workload Identity

# GCP-specific scaffolding
tl init my-gcp-app --template=gcp
# Includes: GCE Ingress, GCP Persistent Disk, Workload Identity
```

**AWS Template Example:**

```typescript
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'my-aws-app', version: '0.1.0' },
  defaultValues: {
    image: { repository: 'nginx', tag: '1.27' },
    replicas: 3,
    aws: {
      region: 'us-west-2',
      irsa: {
        enabled: true,
        roleArn: 'arn:aws:iam::123456789012:role/MyAppRole',
      },
      alb: {
        enabled: true,
        scheme: 'internet-facing',
        targetType: 'ip',
      },
      storage: {
        class: 'gp3',
        size: '20Gi',
      },
    },
  },
});

// AWS IRSA ServiceAccount
if (valuesRef('aws.irsa.enabled') === 'true') {
  rutter.addAWSIRSAServiceAccount({
    name: 'my-aws-app-irsa',
    roleArn: valuesRef('aws.irsa.roleArn'),
    awsRegion: valuesRef('aws.region'),
  });
}

// EBS StorageClass
rutter.addAWSEBSStorageClass({
  name: 'my-aws-app-storage',
  volumeType: 'gp3',
  encrypted: true,
  allowVolumeExpansion: true,
});

// Application Deployment
rutter.addDeployment({
  name: 'my-aws-app',
  image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`,
  replicas: Number(valuesRef('replicas')),
  serviceAccountName: valuesRef('aws.irsa.enabled') === 'true' ? 'my-aws-app-irsa' : undefined,
});

// ALB Ingress
if (valuesRef('aws.alb.enabled') === 'true') {
  rutter.addAWSALBIngress({
    name: 'my-aws-app-alb',
    serviceName: 'my-aws-app',
    servicePort: 80,
    scheme: valuesRef('aws.alb.scheme'),
    targetType: valuesRef('aws.alb.targetType'),
  });
}
```

## Custom Templates

### Create Custom Template

```bash
# Create template directory
mkdir -p ~/.timonel/templates/my-template

# Create template files
cat > ~/.timonel/templates/my-template/chart.ts << 'EOF'
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel';

const rutter = new Rutter({
  meta: {
    name: '{{CHART_NAME}}',
    version: '0.1.0',
    description: '{{DESCRIPTION}}',
  },
  defaultValues: {
    // Custom default values
    {{DEFAULT_VALUES}}
  },
});

// Custom resources
{{RESOURCES}}

export default function run(outDir: string) {
  rutter.write(outDir);
}
EOF

# Use custom template
tl init my-app --template=my-template
```

### Template Variables

Available template variables:
- `{{CHART_NAME}}` - Chart name from command
- `{{DESCRIPTION}}` - Chart description
- `{{DEFAULT_VALUES}}` - Default values block
- `{{RESOURCES}}` - Kubernetes resources block
- `{{TIMESTAMP}}` - Current timestamp
- `{{USER}}` - Current user

## Project Structure Templates

### Monorepo Structure

```bash
# Create monorepo with multiple charts
tl scaffold monorepo my-platform
```

**Generated structure:**

```text
my-platform/
├── charts/
│   ├── api/
│   │   └── chart.ts
│   ├── frontend/
│   │   └── chart.ts
│   └── worker/
│       └── chart.ts
├── umbrella/
│   └── umbrella.ts
├── environments/
│   ├── dev.yaml
│   ├── staging.yaml
│   └── prod.yaml
├── scripts/
│   ├── deploy.sh
│   └── validate.sh
├── package.json
├── tsconfig.json
└── README.md
```

### GitOps Structure

```bash
# Create GitOps-ready structure
tl scaffold gitops my-app
```

**Generated structure:**

```text
my-app/
├── charts/
│   └── my-app/
│       └── chart.ts
├── environments/
│   ├── dev/
│   │   ├── kustomization.yaml
│   │   └── values.yaml
│   ├── staging/
│   │   ├── kustomization.yaml
│   │   └── values.yaml
│   └── prod/
│       ├── kustomization.yaml
│       └── values.yaml
├── .github/
│   └── workflows/
│       ├── ci.yml
│       └── cd.yml
└── argocd/
    ├── application.yaml
    └── project.yaml
```

## Interactive Scaffolding

### Guided Chart Creation

```bash
# Interactive chart creation
tl init --interactive

# Prompts:
# ? Chart name: my-app
# ? Description: My awesome application
# ? Chart version: 0.1.0
# ? App version: 1.0.0
# ? Include ingress? Yes
# ? Include autoscaling? Yes
# ? Include monitoring? No
# ? Cloud provider: AWS
# ? Include database? PostgreSQL
```

### Wizard Mode

```bash
# Full wizard with recommendations
tl wizard

# Guided questions:
# ? What type of application? [Web API, Frontend, Worker, Database, Full Stack]
# ? Deployment target? [Local, AWS EKS, Azure AKS, GCP GKE]
# ? Expected traffic? [Low, Medium, High]
# ? High availability required? [Yes, No]
# ? Monitoring required? [Basic, Advanced, None]
```

## Best Practices

### 1. Consistent Naming

```typescript
// ✅ Good: Consistent resource naming
rutter.addDeployment({ name: 'my-app' });
rutter.addService({ name: 'my-app' });
rutter.addIngress({ name: 'my-app' });

// ❌ Bad: Inconsistent naming
rutter.addDeployment({ name: 'app' });
rutter.addService({ name: 'service' });
rutter.addIngress({ name: 'web-ingress' });
```

### 2. Environment Configuration

```typescript
// ✅ Good: Clear environment separation
envValues: {
  dev: { replicas: 1, resources: { requests: { memory: '128Mi' } } },
  prod: { replicas: 5, resources: { requests: { memory: '512Mi' } } }
}

// ❌ Bad: No environment differences
envValues: {}
```

### 3. Resource Defaults

```typescript
// ✅ Good: Sensible defaults
defaultValues: {
  image: { repository: 'nginx', tag: '1.27', pullPolicy: 'IfNotPresent' },
  replicas: 1,
  resources: {
    requests: { cpu: '100m', memory: '128Mi' },
    limits: { cpu: '500m', memory: '512Mi' }
  }
}

// ❌ Bad: No defaults
defaultValues: {}
```

### 4. Documentation

```typescript
// ✅ Good: Include descriptions
meta: {
  name: 'my-app',
  version: '0.1.0',
  description: 'Web application with PostgreSQL database',
  keywords: ['web', 'api', 'postgresql'],
  maintainers: [{ name: 'Team', email: 'team@company.com' }]
}

// ❌ Bad: Minimal metadata
meta: { name: 'my-app', version: '0.1.0' }
```

## Next Steps

- **[Chart Configuration](Chart-Configuration)** - Configure generated charts
- **[Basic Examples](Basic-Examples)** - See scaffolded charts in action
- **[Umbrella Examples](Umbrella-Examples)** - Complex umbrella chart patterns
- **[CLI Commands](CLI-Commands)** - Complete CLI reference