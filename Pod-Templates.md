# Pod Templates

Timonel provides powerful pod template helpers for generating reusable, secure Kubernetes pod specifications. These utilities follow Kubernetes Pod Security Standards and implement industry best practices.

## Overview

Pod templates in Timonel enable you to:

- **Generate secure pod specifications** with built-in security contexts
- **Apply workload-specific optimizations** for different application types
- **Implement sidecar patterns** for service mesh and proxy configurations
- **Add health checks automatically** with configurable probes
- **Follow security best practices** with Pod Security Standards compliance

## Security Profiles

Timonel supports three security profiles based on Kubernetes Pod Security Standards:

### Baseline Profile (Default)
Minimally restrictive policy preventing known privilege escalations:
- Runs as non-root user (UID 1000)
- Disables privilege escalation
- Drops all Linux capabilities
- Sets proper group and filesystem permissions

### Restricted Profile
Heavily restricted policy following current Pod hardening best practices:
- Runs as non-root user (UID 65534)
- Read-only root filesystem
- Runtime default seccomp profile
- Strict security contexts
- Minimal capabilities

### Privileged Profile
Unrestricted policy for system-level workloads:
- No security restrictions applied
- Full host access capabilities
- Use only for trusted system components

## Core Functions

### createSecurePodTemplate()

Creates a secure pod template with the specified security profile.

```typescript
import { createSecurePodTemplate } from 'timonel';

const template = createSecurePodTemplate({
  name: 'web-app',
  containers: [{
    name: 'nginx',
    image: 'nginx:1.27',
    port: 80,
    resources: {
      requests: { cpu: '100m', memory: '128Mi' },
      limits: { cpu: '500m', memory: '512Mi' }
    }
  }],
  volumes: [
    { name: 'tmp', emptyDir: {} },
    { name: 'var-cache', emptyDir: {} }
  ]
}, 'restricted');
```

**Security Features Applied:**
- Non-root user execution
- Read-only root filesystem (restricted profile)
- Dropped Linux capabilities
- Seccomp profile enforcement
- Proper user/group/filesystem permissions

### createWorkloadPodTemplate()

Creates workload-optimized pod templates for specific application types.

```typescript
import { createWorkloadPodTemplate } from 'timonel';

// API Server Template
const apiTemplate = createWorkloadPodTemplate({
  name: 'api-server',
  containers: [{
    name: 'api',
    image: 'myapi:latest',
    port: 8080,
    env: [
      { name: 'NODE_ENV', value: 'production' },
      { name: 'PORT', value: '8080' }
    ]
  }]
}, 'api');

// Database Template
const dbTemplate = createWorkloadPodTemplate({
  name: 'postgres',
  containers: [{
    name: 'postgres',
    image: 'postgres:15',
    port: 5432,
    env: [
      { name: 'POSTGRES_DB', value: 'myapp' }
    ]
  }]
}, 'database');
```

**Supported Workload Types:**
- `web` - Frontend applications
- `api` - Backend API services
- `worker` - Background job processors
- `database` - Database systems
- `cache` - Caching layers (Redis, Memcached)
- `batch` - Batch processing jobs

### createSidecarPodTemplate()

Creates multi-container pods with sidecar patterns for service mesh, proxies, and monitoring.

```typescript
import { createSidecarPodTemplate } from 'timonel';

const sidecarTemplate = createSidecarPodTemplate(
  // Main container
  {
    name: 'app',
    image: 'myapp:latest',
    port: 8080,
    resources: {
      requests: { cpu: '200m', memory: '256Mi' },
      limits: { cpu: '1000m', memory: '1Gi' }
    }
  },
  // Sidecar containers
  [{
    name: 'envoy-proxy',
    image: 'envoyproxy/envoy:v1.28.0',
    port: 9901,
    resources: {
      requests: { cpu: '50m', memory: '64Mi' },
      limits: { cpu: '200m', memory: '256Mi' }
    },
    volumeMounts: [{
      name: 'envoy-config',
      mountPath: '/etc/envoy',
      readOnly: true
    }]
  }],
  // Pod options
  {
    name: 'app-with-proxy',
    volumes: [{
      name: 'envoy-config',
      configMap: { name: 'envoy-config' }
    }],
    labels: {
      'app.kubernetes.io/component': 'backend',
      'sidecar.istio.io/inject': 'false'
    }
  }
);
```

**Common Sidecar Patterns:**
- **Service Mesh**: Istio, Linkerd sidecars
- **Reverse Proxy**: Envoy, nginx sidecars
- **Monitoring**: Prometheus exporters, log collectors
- **Security**: Authentication proxies, TLS terminators

### createHealthyPodTemplate()

Creates pod templates with built-in health checks and monitoring.

```typescript
import { createHealthyPodTemplate } from 'timonel';

const healthyTemplate = createHealthyPodTemplate({
  name: 'health-app',
  containers: [{
    name: 'app',
    image: 'healthapp:latest',
    port: 8080,
    resources: {
      requests: { cpu: '100m', memory: '128Mi' },
      limits: { cpu: '500m', memory: '512Mi' }
    }
  }]
}, {
  httpPath: '/health',
  port: 8080,
  initialDelaySeconds: 10,
  periodSeconds: 5,
  timeoutSeconds: 3,
  failureThreshold: 3
});
```

**Health Check Features:**
- **Liveness Probe**: Detects when to restart containers
- **Readiness Probe**: Determines when containers are ready for traffic
- **Configurable Timing**: Custom delays, periods, and thresholds
- **HTTP Health Endpoints**: Automatic probe configuration

## TypeScript Interfaces

### ContainerSpec
```typescript
interface ContainerSpec {
  name: string;
  image: string;
  port?: number;
  env?: Array<{ name: string; value?: string; valueFrom?: unknown }>;
  resources?: {
    requests?: { cpu?: string; memory?: string };
    limits?: { cpu?: string; memory?: string };
  };
  volumeMounts?: Array<{ name: string; mountPath: string; readOnly?: boolean }>;
  securityContext?: unknown;
  livenessProbe?: unknown;
  readinessProbe?: unknown;
  startupProbe?: unknown;
  command?: string[];
  args?: string[];
}
```

### PodTemplateSpec
```typescript
interface PodTemplateSpec {
  name: string;
  containers: ContainerSpec[];
  initContainers?: ContainerSpec[];
  volumes?: Array<unknown>;
  serviceAccountName?: string;
  restartPolicy?: 'Always' | 'OnFailure' | 'Never';
  nodeSelector?: Record<string, string>;
  tolerations?: Array<unknown>;
  affinity?: unknown;
  securityContext?: unknown;
  dnsPolicy?: string;
  hostNetwork?: boolean;
  priorityClassName?: string;
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
}
```

### Security and Workload Types
```typescript
type SecurityProfile = 'baseline' | 'restricted' | 'privileged';
type WorkloadType = 'web' | 'api' | 'worker' | 'database' | 'cache' | 'batch';
```

## Complete Example

```typescript
import { Rutter } from 'timonel';
import {
  createSecurePodTemplate,
  createWorkloadPodTemplate,
  createSidecarPodTemplate,
  createHealthyPodTemplate
} from 'timonel';

const rutter = new Rutter({
  meta: {
    name: 'pod-templates-demo',
    version: '1.0.0'
  },
  defaultValues: {
    image: { repository: 'nginx', tag: '1.27' },
    replicas: 2
  }
});

// Secure web application
const webTemplate = createSecurePodTemplate({
  name: 'web-app',
  containers: [{
    name: 'nginx',
    image: '{{ .Values.image.repository }}:{{ .Values.image.tag }}',
    port: 80,
    resources: {
      requests: { cpu: '100m', memory: '128Mi' },
      limits: { cpu: '500m', memory: '512Mi' }
    },
    volumeMounts: [
      { name: 'tmp', mountPath: '/tmp' },
      { name: 'var-cache', mountPath: '/var/cache/nginx' }
    ]
  }],
  volumes: [
    { name: 'tmp', emptyDir: {} },
    { name: 'var-cache', emptyDir: {} }
  ]
}, 'restricted');

// API server with health checks
const apiTemplate = createHealthyPodTemplate({
  name: 'api-server',
  containers: [{
    name: 'api',
    image: 'myapi:latest',
    port: 8080,
    env: [
      { name: 'NODE_ENV', value: 'production' }
    ]
  }]
}, {
  httpPath: '/health',
  port: 8080
});

// Application with Envoy sidecar
const sidecarTemplate = createSidecarPodTemplate(
  {
    name: 'app',
    image: 'myapp:latest',
    port: 8080
  },
  [{
    name: 'envoy',
    image: 'envoyproxy/envoy:v1.28.0',
    port: 9901
  }],
  {
    name: 'app-with-proxy',
    labels: { 'proxy': 'envoy' }
  }
);

// Use templates in deployments
rutter.addDeployment({
  name: 'web-app',
  image: '{{ .Values.image.repository }}:{{ .Values.image.tag }}',
  replicas: Number('{{ .Values.replicas }}'),
  containerPort: 80
});

rutter.write('charts/pod-templates-demo');
```

## Best Practices

### Security
- Always use `restricted` profile for production workloads
- Use `baseline` profile for development and testing
- Reserve `privileged` profile for system components only
- Implement proper resource limits and requests
- Use read-only root filesystems when possible

### Performance
- Set appropriate resource requests and limits
- Use init containers for setup tasks
- Implement proper health checks with reasonable timeouts
- Consider node affinity and anti-affinity rules

### Monitoring
- Always include liveness and readiness probes
- Use startup probes for slow-starting applications
- Configure appropriate probe timing and thresholds
- Add monitoring sidecars for observability

### Sidecar Patterns
- Keep sidecar containers lightweight
- Share volumes between main and sidecar containers
- Use proper resource allocation for sidecars
- Consider sidecar lifecycle management

## Integration with Timonel

Pod templates integrate seamlessly with Timonel's chart generation:

```typescript
// Generate pod template
const template = createSecurePodTemplate(spec, 'restricted');

// Use in Rutter for chart generation
rutter.addDeployment({
  name: 'my-app',
  // ... deployment configuration
});

// Templates are automatically applied with security contexts
rutter.write('charts/my-secure-app');
```

## Next Steps

- **[Kubernetes Resources](Kubernetes-Resources)** - Core Kubernetes resource types
- **[Security Utils](Security-Utils)** - Additional security utilities
- **[Multi-Cloud Support](Multi-Cloud-Support)** - Cloud-specific integrations
- **[Examples](Examples)** - Real-world deployment patterns
