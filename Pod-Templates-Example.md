# Pod Templates Example

Creates secure, production-ready pod templates with built-in security contexts, health checks, and workload optimizations using Timonel's pod template utilities.

## Basic Usage

```typescript
import { Rutter, createSecurePodTemplate, createHealthyPodTemplate } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'secure-app', version: '1.0.0' }
});

// Secure pod template with restricted security profile
const secureTemplate = createSecurePodTemplate({
  containers: [{
    name: 'nginx',
    image: 'nginx:1.25'
  }]
}, 'restricted');
    image: 'nginx:latest',
    port: 80,
    resources: {
      requests: { cpu: '100m', memory: '128Mi' },
      limits: { cpu: '500m', memory: '512Mi' }
    }
  }]
}, 'restricted');
```

## Generated Template ✅

```json
{
  "metadata": {
    "name": "secure-nginx",
    "labels": {
      "app.kubernetes.io/name": "secure-nginx"
    }
  },
  "spec": {
    "containers": [{
      "name": "nginx",
      "image": "nginx:latest",
      "ports": [{ "containerPort": 80 }],
      "securityContext": {
        "allowPrivilegeEscalation": false,
        "readOnlyRootFilesystem": true,
        "runAsNonRoot": true,
        "capabilities": { "drop": ["ALL"] },
        "seccompProfile": { "type": "RuntimeDefault" }
      }
    }],
    "restartPolicy": "Always",
    "securityContext": {
      "runAsNonRoot": true,
      "runAsUser": 65534,
      "runAsGroup": 65534,
      "fsGroup": 65534,
      "seccompProfile": { "type": "RuntimeDefault" }
    }
  }
}
```

## Test Results ✅

**Successfully tested all pod template helpers:**

```bash
# All helpers executed successfully
Testing createSecurePodTemplate...
Testing createWorkloadPodTemplate...
Testing createSidecarPodTemplate...
Testing createHealthyPodTemplate...
✅ All PodTemplate helpers executed successfully

# Chart generated and deployed
NAME: test-podtemplates
STATUS: deployed
REVISION: 1

# Pod running with security contexts applied
pod/test-deployment-695bdb8648-6hfdg   1/1     Running   0   4s
```

## Available Helpers

### 1. `createSecurePodTemplate()`

Creates pods with security profiles based on Kubernetes Pod Security Standards.

```typescript
import { createSecurePodTemplate } from 'timonel';

// Restricted profile (most secure)
const restrictedTemplate = createSecurePodTemplate({
  name: 'secure-app',
  containers: [{
    name: 'app',
    image: 'myapp:latest',
    port: 8080
  }]
}, 'restricted');

// Baseline profile (default)
const baselineTemplate = createSecurePodTemplate({
  name: 'standard-app',
  containers: [{
    name: 'app',
    image: 'myapp:latest',
    port: 8080
  }]
}, 'baseline');

// Privileged profile (system workloads only)
const privilegedTemplate = createSecurePodTemplate({
  name: 'system-app',
  containers: [{
    name: 'system',
    image: 'system:latest'
  }]
}, 'privileged');
```

### 2. `createWorkloadPodTemplate()`

Creates workload-optimized templates for specific application types.

```typescript
import { createWorkloadPodTemplate } from 'timonel';

// API server template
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

// Database template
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

// Web frontend template
const webTemplate = createWorkloadPodTemplate({
  name: 'frontend',
  containers: [{
    name: 'nginx',
    image: 'nginx:latest',
    port: 80
  }]
}, 'web');
```

**Supported Workload Types:**

- `web` - Frontend applications
- `api` - Backend API services  
- `worker` - Background job processors
- `database` - Database systems
- `cache` - Caching layers (Redis, Memcached)
- `batch` - Batch processing jobs

### 3. `createSidecarPodTemplate()`

Creates multi-container pods with sidecar patterns.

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
    }
  }, {
    name: 'log-collector',
    image: 'fluentd:latest',
    resources: {
      requests: { cpu: '25m', memory: '32Mi' }
    }
  }],
  // Pod options
  {
    name: 'app-with-sidecars',
    labels: {
      'app.kubernetes.io/component': 'backend',
      'sidecar.istio.io/inject': 'false'
    }
  }
);
```

### 4. `createHealthyPodTemplate()`

Creates pods with automatic health check configuration.

```typescript
import { createHealthyPodTemplate } from 'timonel';

const healthyTemplate = createHealthyPodTemplate({
  name: 'health-app',
  containers: [{
    name: 'app',
    image: 'myapp:latest',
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

**Generated Health Checks:**

```json
{
  "livenessProbe": {
    "httpGet": { "path": "/health", "port": 8080 },
    "initialDelaySeconds": 30,
    "periodSeconds": 10,
    "timeoutSeconds": 5,
    "failureThreshold": 3
  },
  "readinessProbe": {
    "httpGet": { "path": "/health", "port": 8080 },
    "initialDelaySeconds": 5,
    "periodSeconds": 5,
    "timeoutSeconds": 3,
    "failureThreshold": 3
  }
}
```

## Security Profiles

### Restricted Profile (Recommended)

Most secure profile following Pod Security Standards:

```json
{
  "securityContext": {
    "allowPrivilegeEscalation": false,
    "readOnlyRootFilesystem": true,
    "runAsNonRoot": true,
    "capabilities": { "drop": ["ALL"] },
    "seccompProfile": { "type": "RuntimeDefault" }
  }
}
```

**Pod-level security:**

- `runAsUser: 65534` (nobody user)
- `runAsGroup: 65534`
- `fsGroup: 65534`
- `runAsNonRoot: true`

### Baseline Profile (Default)

Balanced security preventing privilege escalation:

```json
{
  "securityContext": {
    "allowPrivilegeEscalation": false,
    "runAsNonRoot": true,
    "capabilities": { "drop": ["ALL"] }
  }
}
```

**Pod-level security:**

- `runAsUser: 1000`
- `runAsGroup: 1000`
- `fsGroup: 1000`

### Privileged Profile

No security restrictions (system workloads only):

- No security context applied
- Full host access capabilities
- Use only for trusted system components

## Complete Example

```typescript
import { Rutter, createSecurePodTemplate, createHealthyPodTemplate, createSidecarPodTemplate } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'production-app', version: '1.0.0' },
  defaultValues: {
    image: { repository: 'myapp', tag: 'v1.0.0' },
    replicas: 3,
    resources: {
      requests: { cpu: '200m', memory: '256Mi' },
      limits: { cpu: '1000m', memory: '1Gi' }
    }
  }
});

// Secure API server with health checks
const apiTemplate = createHealthyPodTemplate({
  name: 'api-server',
  containers: [{
    name: 'api',
    image: '{{ .Values.image.repository }}:{{ .Values.image.tag }}',
    port: 8080,
    env: [
      { name: 'NODE_ENV', value: 'production' },
      { name: 'PORT', value: '8080' }
    ],
    resources: '{{ .Values.resources | toYaml | nindent 12 }}'
  }]
}, {
  httpPath: '/health',
  port: 8080,
  initialDelaySeconds: 15,
  periodSeconds: 10
});

// Application with Envoy sidecar
const sidecarTemplate = createSidecarPodTemplate(
  {
    name: 'app',
    image: '{{ .Values.image.repository }}:{{ .Values.image.tag }}',
    port: 8080
  },
  [{
    name: 'envoy',
    image: 'envoyproxy/envoy:v1.28.0',
    port: 9901,
    resources: {
      requests: { cpu: '50m', memory: '64Mi' },
      limits: { cpu: '200m', memory: '256Mi' }
    }
  }],
  {
    name: 'app-with-proxy',
    labels: { 'proxy': 'envoy' }
  }
);

// Use regular Rutter helpers for deployment
rutter.addDeployment({
  name: 'api-deployment',
  image: '{{ .Values.image.repository }}:{{ .Values.image.tag }}',
  replicas: Number('{{ .Values.replicas }}'),
  containerPort: 8080,
  resources: '{{ .Values.resources | toYaml | nindent 12 }}'
});

rutter.addService({
  name: 'api-service',
  port: 80,
  targetPort: 8080,
  selector: { 'app.kubernetes.io/name': '{{ include "chart.name" . }}' }
});

export default function run(outDir: string) {
  rutter.write(outDir);
}
```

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
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
}
```

### Security and Workload Types

```typescript
type SecurityProfile = 'baseline' | 'restricted' | 'privileged';
type WorkloadType = 'web' | 'api' | 'worker' | 'database' | 'cache' | 'batch';
```

## Integration with Rutter

Pod templates are utility functions that generate pod specifications. They don't directly integrate with Rutter's `addDeployment()` but provide standardized, secure pod configurations:

```typescript
// Generate secure template
const template = createSecurePodTemplate(spec, 'restricted');

// Use Rutter for actual chart generation
rutter.addDeployment({
  name: 'my-app',
  image: 'myapp:latest',
  replicas: 3,
  containerPort: 8080
  // Rutter applies its own pod template structure
});

// Templates are useful for:
// 1. Understanding security best practices
// 2. Generating standalone pod specs
// 3. Reference for manual YAML creation
// 4. Custom resource definitions
```

## Best Practices

### Security

- **Always use `restricted` profile** for production workloads
- **Use `baseline` profile** for development and testing
- **Reserve `privileged` profile** for system components only
- **Implement proper resource limits** and requests
- **Use read-only root filesystems** when possible

### Health Checks

- **Always include liveness and readiness probes** for production
- **Use startup probes** for slow-starting applications
- **Configure appropriate timeouts** and failure thresholds
- **Test health endpoints** before deployment

### Performance

- **Set appropriate resource requests and limits**
- **Use init containers** for setup tasks
- **Consider node affinity** and anti-affinity rules
- **Monitor resource usage** and adjust accordingly

### Sidecar Patterns

- **Keep sidecar containers lightweight**
- **Share volumes** between main and sidecar containers
- **Use proper resource allocation** for sidecars
- **Consider sidecar lifecycle** management

## Common Use Cases

### Secure Web Application

```typescript
const webTemplate = createSecurePodTemplate({
  name: 'secure-web',
  containers: [{
    name: 'nginx',
    image: 'nginx:latest',
    port: 80,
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
```

### API with Health Monitoring

```typescript
const apiTemplate = createHealthyPodTemplate({
  name: 'monitored-api',
  containers: [{
    name: 'api',
    image: 'myapi:latest',
    port: 8080,
    env: [
      { name: 'HEALTH_CHECK_PATH', value: '/health' }
    ]
  }]
}, {
  httpPath: '/health',
  port: 8080,
  initialDelaySeconds: 20,
  periodSeconds: 15
});
```

### Service Mesh Integration

```typescript
const meshTemplate = createSidecarPodTemplate(
  {
    name: 'app',
    image: 'myapp:latest',
    port: 8080
  },
  [{
    name: 'istio-proxy',
    image: 'istio/proxyv2:latest',
    resources: {
      requests: { cpu: '10m', memory: '40Mi' },
      limits: { cpu: '100m', memory: '128Mi' }
    }
  }],
  {
    name: 'app-with-istio',
    labels: { 'sidecar.istio.io/inject': 'false' },
    annotations: { 'sidecar.istio.io/proxyCPU': '10m' }
  }
);
```

## Related Examples

- [Deployment Example](Deployment-Example) - Standard deployment patterns
- [Security Example](Security-Example) - RBAC and security contexts
- [Service Example](Service-Example) - Service connectivity
- [ConfigMap Example](ConfigMap-Example) - Configuration management
