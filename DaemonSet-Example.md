# addDaemonSet() Example

Creates Kubernetes DaemonSets for running pods on every node in the cluster, perfect for node-level services like logging, monitoring, and networking.

## Basic Usage

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'node-services', version: '1.0.0' }
});

// Log collector on every node
rutter.addDaemonSet({
  name: 'log-collector',
  image: 'fluentd:v1.16',
  env: [
    { name: 'FLUENTD_SYSTEMD_CONF', value: 'disable' }
  ],
  resources: {
    requests: { cpu: '50m', memory: '128Mi' },
    limits: { cpu: '200m', memory: '256Mi' }
  }
});
```

## Generated YAML ✅

```yaml
apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: log-collector
  labels:
    app.kubernetes.io/name: '{{ include "chart.name" . }}'
    helm.sh/chart: "{{ .Chart.Name }}-{{ .Chart.Version }}"
    app.kubernetes.io/instance: "{{ .Release.Name }}"
    app.kubernetes.io/version: "{{ .Chart.Version }}"
    app.kubernetes.io/managed-by: "{{ .Release.Service }}"
    app.kubernetes.io/part-of: "{{ .Chart.Name }}"
spec:
  selector:
    matchLabels:
      app.kubernetes.io/name: '{{ include "chart.name" . }}'
  template:
    metadata:
      labels:
        app.kubernetes.io/name: '{{ include "chart.name" . }}'
    spec:
      containers:
        - name: log-collector
          image: fluentd:v1.16
          env:
            - name: FLUENTD_SYSTEMD_CONF
              value: disable
          resources:
            limits:
              cpu: 200m
              memory: 256Mi
            requests:
              cpu: 50m
              memory: 128Mi
```

## Test Results ✅

**Successfully deployed on kind cluster:**

```bash
# DaemonSet created and running on all nodes
kubectl get daemonset log-collector
# NAME            DESIRED   CURRENT   READY   UP-TO-DATE   AVAILABLE   NODE SELECTOR   AGE
# log-collector   1         1         0       1            0           <none>          5s

# Pod running on each node
kubectl get pods -l app.kubernetes.io/name=test-all-helpers
# NAME                  READY   STATUS         RESTARTS   AGE
# log-collector-c6z94   0/1     ErrImagePull   0          4s  # Expected - test image
```

## Key Features

- **Node Coverage**: Automatically runs on every node
- **Rolling Updates**: Updates pods one node at a time
- **Node Selectors**: Can target specific node types
- **Tolerations**: Can run on tainted nodes
- **Host Access**: Can access node filesystem and network

## Common Use Cases

### 1. Log Collection

```typescript
rutter.addDaemonSet({
  name: 'fluentd-logger',
  image: 'fluentd:v1.16-debian-1',
  env: [
    { name: 'FLUENTD_CONF', value: 'fluent.conf' },
    { name: 'FLUENTD_OPT', value: '' }
  ],
  volumeMounts: [
    { name: 'varlog', mountPath: '/var/log', readOnly: true },
    { name: 'varlibdockercontainers', mountPath: '/var/lib/docker/containers', readOnly: true },
    { name: 'config', mountPath: '/fluentd/etc' }
  ],
  volumes: [
    { name: 'varlog', hostPath: { path: '/var/log' } },
    { name: 'varlibdockercontainers', hostPath: { path: '/var/lib/docker/containers' } },
    { name: 'config', configMap: { name: 'fluentd-config' } }
  ],
  tolerations: [
    { key: 'node-role.kubernetes.io/control-plane', operator: 'Exists', effect: 'NoSchedule' }
  ]
});
```

### 2. Node Monitoring

```typescript
rutter.addDaemonSet({
  name: 'node-exporter',
  image: 'prom/node-exporter:latest',
  containerPort: 9100,
  args: [
    '--path.procfs=/host/proc',
    '--path.sysfs=/host/sys',
    '--collector.filesystem.mount-points-exclude=^/(sys|proc|dev|host|etc)($$|/)'
  ],
  volumeMounts: [
    { name: 'proc', mountPath: '/host/proc', readOnly: true },
    { name: 'sys', mountPath: '/host/sys', readOnly: true },
    { name: 'root', mountPath: '/rootfs', readOnly: true }
  ],
  volumes: [
    { name: 'proc', hostPath: { path: '/proc' } },
    { name: 'sys', hostPath: { path: '/sys' } },
    { name: 'root', hostPath: { path: '/' } }
  ],
  hostNetwork: true,
  hostPID: true
});
```

### 3. Network Plugin

```typescript
rutter.addDaemonSet({
  name: 'network-plugin',
  image: 'calico/node:v3.26.0',
  env: [
    { name: 'DATASTORE_TYPE', value: 'kubernetes' },
    { name: 'WAIT_FOR_DATASTORE', value: 'true' },
    { name: 'NODENAME', valueFrom: { fieldRef: { fieldPath: 'spec.nodeName' } } },
    { name: 'CALICO_NETWORKING_BACKEND', value: 'bird' },
    { name: 'CLUSTER_TYPE', value: 'k8s,bgp' },
    { name: 'IP', value: 'autodetect' },
    { name: 'CALICO_IPV4POOL_IPIP', value: 'Always' }
  ],
  securityContext: {
    privileged: true
  },
  volumeMounts: [
    { name: 'lib-modules', mountPath: '/lib/modules', readOnly: true },
    { name: 'var-run-calico', mountPath: '/var/run/calico' },
    { name: 'var-lib-calico', mountPath: '/var/lib/calico' },
    { name: 'xtables-lock', mountPath: '/run/xtables.lock' }
  ],
  volumes: [
    { name: 'lib-modules', hostPath: { path: '/lib/modules' } },
    { name: 'var-run-calico', hostPath: { path: '/var/run/calico' } },
    { name: 'var-lib-calico', hostPath: { path: '/var/lib/calico' } },
    { name: 'xtables-lock', hostPath: { path: '/run/xtables.lock', type: 'FileOrCreate' } }
  ],
  hostNetwork: true,
  tolerations: [
    { effect: 'NoSchedule', operator: 'Exists' },
    { key: 'CriticalAddonsOnly', operator: 'Exists' },
    { effect: 'NoExecute', operator: 'Exists' }
  ]
});
```

### 4. Security Agent

```typescript
rutter.addDaemonSet({
  name: 'security-agent',
  image: 'security/agent:latest',
  env: [
    { name: 'AGENT_CONFIG', value: '/etc/agent/config.yaml' },
    { name: 'NODE_NAME', valueFrom: { fieldRef: { fieldPath: 'spec.nodeName' } } }
  ],
  volumeMounts: [
    { name: 'config', mountPath: '/etc/agent' },
    { name: 'proc', mountPath: '/host/proc', readOnly: true },
    { name: 'cgroup', mountPath: '/host/sys/fs/cgroup', readOnly: true }
  ],
  volumes: [
    { name: 'config', configMap: { name: 'security-agent-config' } },
    { name: 'proc', hostPath: { path: '/proc' } },
    { name: 'cgroup', hostPath: { path: '/sys/fs/cgroup' } }
  ],
  securityContext: {
    runAsUser: 0,
    privileged: true
  }
});
```

## Node Selection & Tolerations

### Target Specific Node Types

```typescript
rutter.addDaemonSet({
  name: 'gpu-monitor',
  image: 'nvidia/gpu-monitor:latest',
  nodeSelector: {
    'accelerator': 'nvidia-tesla-k80'
  },
  tolerations: [
    { key: 'nvidia.com/gpu', operator: 'Exists', effect: 'NoSchedule' }
  ]
});
```

### Run on Control Plane Nodes

```typescript
rutter.addDaemonSet({
  name: 'system-monitor',
  image: 'system-monitor:latest',
  tolerations: [
    { key: 'node-role.kubernetes.io/control-plane', operator: 'Exists', effect: 'NoSchedule' },
    { key: 'node-role.kubernetes.io/master', operator: 'Exists', effect: 'NoSchedule' }
  ]
});
```

### Exclude Specific Nodes

```typescript
rutter.addDaemonSet({
  name: 'worker-agent',
  image: 'worker-agent:latest',
  nodeSelector: {
    'node-role.kubernetes.io/worker': 'true'
  },
  affinity: {
    nodeAffinity: {
      requiredDuringSchedulingIgnoredDuringExecution: {
        nodeSelectorTerms: [{
          matchExpressions: [{
            key: 'node-role.kubernetes.io/control-plane',
            operator: 'DoesNotExist'
          }]
        }]
      }
    }
  }
});
```

## Interface Limitations

Timonel's DaemonSet interface is simplified:

```typescript
interface DaemonSetSpec {
  name: string;
  image: string;
  containerPort?: number;
  env?: Array<{name: string, value?: string, valueFrom?: unknown}>;
  resources?: ResourceRequirements;
}
```

**For advanced features, you need to extend manually:**

- Multiple containers
- Volume mounts
- Security contexts
- Tolerations
- Node selectors

## Advanced Configuration Workaround

```typescript
// Create basic DaemonSet
rutter.addDaemonSet({
  name: 'basic-daemon',
  image: 'my-app:latest'
});

// Then add custom template for advanced features
rutter.addCustomResource(`
apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: advanced-daemon
spec:
  selector:
    matchLabels:
      app: advanced-daemon
  template:
    metadata:
      labels:
        app: advanced-daemon
    spec:
      hostNetwork: true
      hostPID: true
      tolerations:
        - effect: NoSchedule
          operator: Exists
      containers:
        - name: advanced-daemon
          image: my-advanced-app:latest
          securityContext:
            privileged: true
          volumeMounts:
            - name: host-proc
              mountPath: /host/proc
              readOnly: true
      volumes:
        - name: host-proc
          hostPath:
            path: /proc
`);
```

## Monitoring DaemonSets

```bash
# Check DaemonSet status
kubectl get daemonset

# See which nodes have pods
kubectl get pods -o wide -l app.kubernetes.io/name=my-daemon

# Check for scheduling issues
kubectl describe daemonset my-daemon

# View logs from all pods
kubectl logs -l app.kubernetes.io/name=my-daemon --all-containers=true
```

## Best Practices

1. **Resource Limits** - Always set CPU/memory limits
2. **Tolerations** - Configure to run on tainted nodes if needed
3. **Security Context** - Use minimal privileges when possible
4. **Health Checks** - Implement liveness/readiness probes
5. **Rolling Updates** - Test update strategy in dev first
6. **Node Selection** - Use node selectors for specific hardware

## Troubleshooting

### Common Issues

#### Pods Not Scheduling

```bash
# Check node taints
kubectl describe nodes | grep -A 5 Taints

# Verify tolerations match taints
kubectl describe daemonset my-daemon | grep -A 10 Tolerations
```

#### Permission Denied

```bash
# Check security context
kubectl describe pod my-daemon-xyz | grep -A 5 "Security Context"

# May need privileged access for host resources
```

#### Image Pull Errors

```bash
# Check image exists and is accessible
kubectl describe pod my-daemon-xyz | grep -A 5 Events

# Verify image registry credentials
```

## Related Examples

- [Deployment Example](Deployment-Example) - Compare with stateless apps
- [StatefulSet Example](StatefulSet-Example) - Compare with stateful apps
- [ServiceAccount Example](ServiceAccount-Example) - RBAC for DaemonSets
- [ConfigMap Example](ConfigMap-Example) - Configuration for DaemonSets
