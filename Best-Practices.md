# Best Practices

Production-ready guidelines for security, performance, and maintainability when using Timonel.

## Security Best Practices

### 1. Resource Limits and Requests

Always define resource limits to prevent resource exhaustion:

```typescript
// ✅ Good: Define resource limits
rutter.addDeployment({
  name: 'api',
  image: 'my-app:latest',
  replicas: 3,
  resources: {
    requests: { cpu: '100m', memory: '128Mi' },
    limits: { cpu: '500m', memory: '512Mi' }
  }
});

// ❌ Bad: No resource limits
rutter.addDeployment({
  name: 'api',
  image: 'my-app:latest',
  replicas: 3
  // Missing resources
});
```

### 2. Security Context

Run containers with non-root users and read-only filesystems:

```typescript
// ✅ Good: Secure security context
rutter.addDeployment({
  name: 'api',
  image: 'my-app:latest',
  replicas: 3,
  securityContext: {
    runAsNonRoot: true,
    runAsUser: 1000,
    runAsGroup: 3000,
    fsGroup: 2000,
    readOnlyRootFilesystem: true,
    allowPrivilegeEscalation: false,
    capabilities: {
      drop: ['ALL']
    }
  }
});

// ❌ Bad: Default security context (runs as root)
rutter.addDeployment({
  name: 'api',
  image: 'my-app:latest',
  replicas: 3
  // Missing securityContext
});
```

### 3. Secrets Management

Never hardcode secrets in values files:

```typescript
// ✅ Good: Use Kubernetes secrets
rutter.addSecret({
  name: 'api-secrets',
  data: {
    'database-password': valuesRef('database.password'),
    'api-key': valuesRef('external.apiKey')
  }
});

rutter.addDeployment({
  name: 'api',
  image: 'my-app:latest',
  env: [
    { 
      name: 'DATABASE_PASSWORD', 
      valueFrom: { 
        secretKeyRef: { name: 'api-secrets', key: 'database-password' } 
      } 
    }
  ]
});

// ❌ Bad: Hardcoded secrets
rutter.addDeployment({
  name: 'api',
  image: 'my-app:latest',
  env: [
    { name: 'DATABASE_PASSWORD', value: 'hardcoded-password' } // Never do this!
  ]
});
```

### 4. Network Policies

Implement Zero Trust networking with NetworkPolicies:

```typescript
// ✅ Good: Implement network segmentation
// Deny all traffic by default
rutter.addDenyAllNetworkPolicy('default-deny');

// Allow specific traffic
rutter.addAllowFromPodsNetworkPolicy({
  name: 'allow-frontend-to-api',
  targetPodSelector: { app: 'api' },
  sourcePodSelector: { app: 'frontend' },
  ports: [{ port: 8080, protocol: 'TCP' }]
});

rutter.addAllowFromNamespaceNetworkPolicy({
  name: 'allow-monitoring',
  targetPodSelector: { app: 'api' },
  sourceNamespaceSelector: { name: 'monitoring' },
  ports: [{ port: 9090, protocol: 'TCP' }]
});

// ❌ Bad: No network policies (allows all traffic)
// Missing network policies = security risk
```

### 5. Image Security

Use specific image tags and trusted registries:

```typescript
// ✅ Good: Specific tags and security scanning
const rutter = new Rutter({
  defaultValues: {
    image: {
      repository: 'my-registry.com/my-app',
      tag: 'v1.2.3', // Specific version
      pullPolicy: 'IfNotPresent'
    },
    imagePullSecrets: ['registry-secret'] // For private registries
  }
});

// ❌ Bad: Latest tag and unknown registry
const rutter = new Rutter({
  defaultValues: {
    image: {
      repository: 'unknown-registry/my-app',
      tag: 'latest' // Unpredictable
    }
  }
});
```

## Performance Best Practices

### 1. Resource Optimization

Right-size your resources based on actual usage:

```typescript
// ✅ Good: Environment-specific resource allocation
const rutter = new Rutter({
  envValues: {
    dev: {
      replicas: 1,
      resources: {
        requests: { cpu: '50m', memory: '64Mi' },
        limits: { cpu: '200m', memory: '256Mi' }
      }
    },
    staging: {
      replicas: 2,
      resources: {
        requests: { cpu: '100m', memory: '128Mi' },
        limits: { cpu: '500m', memory: '512Mi' }
      }
    },
    prod: {
      replicas: 5,
      resources: {
        requests: { cpu: '200m', memory: '256Mi' },
        limits: { cpu: '1000m', memory: '1Gi' }
      }
    }
  }
});

// ❌ Bad: Same resources everywhere
const rutter = new Rutter({
  defaultValues: {
    replicas: 10, // Wasteful in dev
    resources: {
      requests: { cpu: '2000m', memory: '4Gi' }, // Overkill
      limits: { cpu: '4000m', memory: '8Gi' }
    }
  }
});
```

### 2. Auto-scaling Configuration

Configure HPA with appropriate metrics and behavior:

```typescript
// ✅ Good: Intelligent auto-scaling
rutter.addHorizontalPodAutoscaler({
  name: 'api-hpa',
  targetRef: { kind: 'Deployment', name: 'api' },
  minReplicas: 3, // Minimum for availability
  maxReplicas: 50, // Reasonable maximum
  metrics: [
    {
      type: 'Resource',
      resource: {
        name: 'cpu',
        target: { type: 'Utilization', averageUtilization: 70 } // Conservative target
      }
    },
    {
      type: 'Resource',
      resource: {
        name: 'memory',
        target: { type: 'Utilization', averageUtilization: 80 }
      }
    }
  ],
  behavior: {
    scaleUp: {
      stabilizationWindowSeconds: 60, // Prevent flapping
      policies: [{ type: 'Percent', value: 50, periodSeconds: 60 }]
    },
    scaleDown: {
      stabilizationWindowSeconds: 300, // Slow scale down
      policies: [{ type: 'Percent', value: 10, periodSeconds: 60 }]
    }
  }
});

// ❌ Bad: Aggressive scaling without stabilization
rutter.addHorizontalPodAutoscaler({
  name: 'api-hpa',
  targetRef: { kind: 'Deployment', name: 'api' },
  minReplicas: 1,
  maxReplicas: 1000, // Too high
  metrics: [
    {
      type: 'Resource',
      resource: {
        name: 'cpu',
        target: { type: 'Utilization', averageUtilization: 95 } // Too aggressive
      }
    }
  ]
  // Missing behavior configuration
});
```

### 3. Persistent Storage

Use appropriate storage classes and access modes:

```typescript
// ✅ Good: Appropriate storage configuration
rutter.addPersistentVolumeClaim({
  name: 'database-pvc',
  storageClassName: 'gp3', // Fast SSD for database
  accessModes: ['ReadWriteOnce'], // Single writer
  resources: { requests: { storage: valuesRef('database.storage.size') } }
});

rutter.addPersistentVolumeClaim({
  name: 'shared-files-pvc',
  storageClassName: 'efs', // Shared filesystem
  accessModes: ['ReadWriteMany'], // Multiple readers/writers
  resources: { requests: { storage: '100Gi' } }
});

// ❌ Bad: Wrong storage class and access mode
rutter.addPersistentVolumeClaim({
  name: 'database-pvc',
  storageClassName: 'standard', // Slow storage for database
  accessModes: ['ReadWriteMany'], // Unnecessary for single-writer database
  resources: { requests: { storage: '1Ti' } } // Oversized
});
```

## Maintainability Best Practices

### 1. Consistent Naming Conventions

Use consistent and descriptive names:

```typescript
// ✅ Good: Consistent naming pattern
const rutter = new Rutter({
  meta: { name: 'user-service', version: '0.1.0' }
});

rutter.addDeployment({ name: 'user-service' });
rutter.addService({ name: 'user-service' });
rutter.addConfigMap({ name: 'user-service-config' });
rutter.addSecret({ name: 'user-service-secrets' });
rutter.addIngress({ name: 'user-service-ingress' });

// ❌ Bad: Inconsistent naming
rutter.addDeployment({ name: 'users' });
rutter.addService({ name: 'svc' });
rutter.addConfigMap({ name: 'config' });
rutter.addSecret({ name: 'secrets' });
rutter.addIngress({ name: 'web-ingress' });
```

### 2. Environment Configuration

Separate environment-specific configuration clearly:

```typescript
// ✅ Good: Clear environment separation
const rutter = new Rutter({
  meta: { name: 'api', version: '0.1.0' },
  defaultValues: {
    // Common defaults
    image: { repository: 'my-app/api', pullPolicy: 'IfNotPresent' },
    service: { port: 8080 },
    resources: {
      requests: { cpu: '100m', memory: '128Mi' },
      limits: { cpu: '500m', memory: '512Mi' }
    }
  },
  envValues: {
    dev: {
      image: { tag: 'dev' },
      replicas: 1,
      ingress: { host: 'api-dev.company.com' },
      database: { host: 'dev-db.company.com' }
    },
    staging: {
      image: { tag: 'staging' },
      replicas: 2,
      ingress: { host: 'api-staging.company.com' },
      database: { host: 'staging-db.company.com' }
    },
    prod: {
      image: { tag: 'v1.0.0' },
      replicas: 5,
      ingress: { host: 'api.company.com' },
      database: { host: 'prod-db.company.com' },
      autoscaling: { enabled: true }
    }
  }
});

// ❌ Bad: Mixed environment logic
const rutter = new Rutter({
  defaultValues: {
    // Mixing dev and prod settings
    replicas: 1, // Dev setting
    database: { host: 'prod-db.company.com' }, // Prod setting
    debug: true // Dev setting in default
  }
});
```

### 3. Documentation and Comments

Document your charts thoroughly:

```typescript
// ✅ Good: Well-documented chart
/**
 * User Service Helm Chart
 * 
 * Deploys the user management microservice with:
 * - PostgreSQL database connection
 * - Redis cache for sessions
 * - JWT authentication
 * - Auto-scaling based on CPU usage
 */
const rutter = new Rutter({
  meta: {
    name: 'user-service',
    version: '0.1.0',
    description: 'User management microservice with authentication and caching',
    keywords: ['microservice', 'authentication', 'users'],
    maintainers: [
      { name: 'Platform Team', email: 'platform@company.com' }
    ]
  },
  defaultValues: {
    // Application configuration
    app: {
      logLevel: 'info',
      jwtSecret: 'change-me-in-production',
      sessionTimeout: '24h'
    },
    // Database configuration
    database: {
      host: 'postgres',
      port: 5432,
      name: 'users',
      ssl: false
    },
    // Cache configuration
    redis: {
      host: 'redis',
      port: 6379,
      ttl: '1h'
    }
  }
});

// Add PostgreSQL connection
rutter.addDeployment({
  name: 'user-service',
  image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`,
  replicas: Number(valuesRef('replicas')),
  env: [
    // Database connection
    { name: 'DB_HOST', value: valuesRef('database.host') },
    { name: 'DB_PORT', value: valuesRef('database.port') },
    { name: 'DB_NAME', value: valuesRef('database.name') },
    // Redis connection
    { name: 'REDIS_HOST', value: valuesRef('redis.host') },
    { name: 'REDIS_PORT', value: valuesRef('redis.port') },
    // Application settings
    { name: 'LOG_LEVEL', value: valuesRef('app.logLevel') },
    { name: 'SESSION_TIMEOUT', value: valuesRef('app.sessionTimeout') }
  ]
});

// ❌ Bad: No documentation
const rutter = new Rutter({
  meta: { name: 'svc', version: '0.1.0' },
  defaultValues: { x: 'y' }
});
```

### 4. Values Schema Validation

Define schemas to validate configuration:

```typescript
// ✅ Good: Comprehensive values schema
const rutter = new Rutter({
  meta: { name: 'api', version: '0.1.0' },
  valuesSchema: {
    type: 'object',
    properties: {
      replicas: {
        type: 'integer',
        minimum: 1,
        maximum: 100,
        description: 'Number of pod replicas'
      },
      image: {
        type: 'object',
        properties: {
          repository: {
            type: 'string',
            pattern: '^[a-z0-9.-]+/[a-z0-9.-]+$',
            description: 'Container image repository'
          },
          tag: {
            type: 'string',
            pattern: '^[a-zA-Z0-9.-]+$',
            description: 'Container image tag'
          },
          pullPolicy: {
            type: 'string',
            enum: ['Always', 'IfNotPresent', 'Never'],
            description: 'Image pull policy'
          }
        },
        required: ['repository', 'tag']
      },
      resources: {
        type: 'object',
        properties: {
          requests: {
            type: 'object',
            properties: {
              cpu: { type: 'string', pattern: '^[0-9]+m?$' },
              memory: { type: 'string', pattern: '^[0-9]+[KMGT]i$' }
            }
          },
          limits: {
            type: 'object',
            properties: {
              cpu: { type: 'string', pattern: '^[0-9]+m?$' },
              memory: { type: 'string', pattern: '^[0-9]+[KMGT]i$' }
            }
          }
        }
      }
    },
    required: ['replicas', 'image']
  }
});

// ❌ Bad: No validation
const rutter = new Rutter({
  meta: { name: 'api', version: '0.1.0' }
  // Missing valuesSchema
});
```

## Deployment Best Practices

### 1. Health Checks

Always configure readiness and liveness probes:

```typescript
// ✅ Good: Comprehensive health checks
rutter.addDeployment({
  name: 'api',
  image: 'my-app:latest',
  replicas: 3,
  containerPort: 8080,
  livenessProbe: {
    httpGet: { path: '/health', port: 8080 },
    initialDelaySeconds: 30,
    periodSeconds: 10,
    timeoutSeconds: 5,
    failureThreshold: 3
  },
  readinessProbe: {
    httpGet: { path: '/ready', port: 8080 },
    initialDelaySeconds: 5,
    periodSeconds: 5,
    timeoutSeconds: 3,
    failureThreshold: 3
  },
  startupProbe: {
    httpGet: { path: '/startup', port: 8080 },
    initialDelaySeconds: 10,
    periodSeconds: 10,
    timeoutSeconds: 5,
    failureThreshold: 30 // Allow 5 minutes for startup
  }
});

// ❌ Bad: No health checks
rutter.addDeployment({
  name: 'api',
  image: 'my-app:latest',
  replicas: 3
  // Missing health checks
});
```

### 2. Rolling Updates

Configure deployment strategy for zero-downtime updates:

```typescript
// ✅ Good: Safe rolling update strategy
rutter.addDeployment({
  name: 'api',
  image: 'my-app:latest',
  replicas: 5,
  strategy: {
    type: 'RollingUpdate',
    rollingUpdate: {
      maxUnavailable: '25%', // Keep 75% available
      maxSurge: '25%' // Don't exceed 125% of desired replicas
    }
  },
  minReadySeconds: 10, // Wait before considering pod ready
  progressDeadlineSeconds: 600 // 10 minute timeout
});

// Add PodDisruptionBudget for additional safety
rutter.addPodDisruptionBudget({
  name: 'api-pdb',
  selector: { matchLabels: { app: 'api' } },
  minAvailable: '60%' // Ensure minimum availability during disruptions
});

// ❌ Bad: Unsafe deployment strategy
rutter.addDeployment({
  name: 'api',
  image: 'my-app:latest',
  replicas: 5,
  strategy: {
    type: 'RollingUpdate',
    rollingUpdate: {
      maxUnavailable: '100%', // Dangerous: all pods can be down
      maxSurge: '0%'
    }
  }
});
```

### 3. Monitoring and Observability

Include monitoring configuration:

```typescript
// ✅ Good: Comprehensive monitoring
rutter.addDeployment({
  name: 'api',
  image: 'my-app:latest',
  replicas: 3,
  annotations: {
    'prometheus.io/scrape': 'true',
    'prometheus.io/port': '9090',
    'prometheus.io/path': '/metrics'
  },
  env: [
    { name: 'METRICS_ENABLED', value: 'true' },
    { name: 'METRICS_PORT', value: '9090' },
    { name: 'LOG_LEVEL', value: valuesRef('logging.level') },
    { name: 'TRACE_ENABLED', value: valuesRef('tracing.enabled') }
  ]
});

// Add ServiceMonitor for Prometheus
rutter.addServiceMonitor({
  name: 'api-metrics',
  selector: { matchLabels: { app: 'api' } },
  endpoints: [{
    port: 'metrics',
    path: '/metrics',
    interval: '30s'
  }]
});

// ❌ Bad: No monitoring configuration
rutter.addDeployment({
  name: 'api',
  image: 'my-app:latest',
  replicas: 3
  // Missing monitoring setup
});
```

## Testing Best Practices

### 1. Chart Validation

Always validate charts before deployment:

```bash
# ✅ Good: Comprehensive validation pipeline
# 1. Validate chart structure
tl validate .

# 2. Generate charts
tl synth . ./dist

# 3. Helm lint
helm lint ./dist

# 4. Template validation
helm template test ./dist --debug

# 5. Dry run deployment
helm install test ./dist --dry-run --debug

# 6. Security scanning
helm plugin install https://github.com/stackrox/kube-linter
kube-linter lint ./dist/templates/

# ❌ Bad: No validation
helm install prod ./chart # Direct production deployment
```

### 2. Environment Testing

Test charts in staging before production:

```bash
# ✅ Good: Progressive deployment
# 1. Deploy to development
helm install myapp-dev ./dist -f ./dist/values-dev.yaml

# 2. Run integration tests
kubectl run test --image=test-runner --rm -it -- /run-tests.sh

# 3. Deploy to staging
helm install myapp-staging ./dist -f ./dist/values-staging.yaml

# 4. Run load tests
kubectl run load-test --image=load-tester --rm -it -- /load-test.sh

# 5. Deploy to production
helm install myapp-prod ./dist -f ./dist/values-prod.yaml

# ❌ Bad: Direct production deployment
helm install myapp-prod ./dist -f ./dist/values-prod.yaml # No testing
```

## Next Steps

- **[Security](Network-Security)** - Implement NetworkPolicies and Zero Trust
- **[Multi-Cloud Support](Multi-Cloud-Support)** - Cloud-specific best practices
- **[Auto-scaling](Auto-scaling)** - Performance optimization patterns
- **[Examples](Examples)** - See best practices in action