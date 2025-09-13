# VerticalPodAutoscaler Example

Create Kubernetes VerticalPodAutoscaler (VPA) for automatic resource optimization.

## addVerticalPodAutoscaler

Creates a VPA resource for automatic CPU/memory resource adjustment.

```typescript
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel/lib/helm';

const rutter = new Rutter({
  meta: { name: 'vpa-example', version: '1.0.0' },
  defaultValues: {
    app: { name: 'web-app' }
  }
});

// Basic VPA with auto updates
rutter.addVerticalPodAutoscaler({
  name: `${valuesRef('app.name')}-vpa`,
  targetRef: {
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    name: valuesRef('app.name')
  },
  updatePolicy: {
    updateMode: 'Auto'
  }
});

// Advanced VPA with resource policies
rutter.addVerticalPodAutoscaler({
  name: 'advanced-vpa',
  targetRef: {
    apiVersion: 'apps/v1',
    kind: 'StatefulSet',
    name: 'database'
  },
  updatePolicy: {
    updateMode: 'Recreation'
  },
  resourcePolicy: {
    containerPolicies: [
      {
        containerName: 'database',
        mode: 'Auto',
        minAllowed: {
          cpu: '100m',
          memory: '128Mi'
        },
        maxAllowed: {
          cpu: '4',
          memory: '8Gi'
        },
        controlledResources: ['cpu', 'memory'],
        controlledValues: 'RequestsAndLimits'
      },
      {
        containerName: 'sidecar',
        mode: 'Off',  // Don't scale sidecar
        minAllowed: {
          cpu: '50m',
          memory: '64Mi'
        },
        maxAllowed: {
          cpu: '200m',
          memory: '256Mi'
        }
      }
    ]
  }
});

// VPA for recommendations only
rutter.addVerticalPodAutoscaler({
  name: 'recommendation-vpa',
  targetRef: {
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    name: 'api-server'
  },
  updatePolicy: {
    updateMode: 'Off'  // Only provide recommendations
  },
  resourcePolicy: {
    containerPolicies: [
      {
        containerName: 'api-server',
        minAllowed: {
          cpu: '50m',
          memory: '64Mi'
        },
        maxAllowed: {
          cpu: '2',
          memory: '4Gi'
        },
        controlledResources: ['cpu', 'memory']
      }
    ]
  }
});
```

## Generated YAML

```yaml
apiVersion: autoscaling.k8s.io/v1
kind: VerticalPodAutoscaler
metadata:
  name: "{{ .Values.app.name }}-vpa"
spec:
  targetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: "{{ .Values.app.name }}"
  updatePolicy:
    updateMode: Auto
```

## Update Modes

### Auto

- Automatically applies recommendations
- Recreates pods with new resource requests
- Best for stateless applications

### Recreation

- Applies recommendations by recreating pods
- Suitable for workloads that can handle restarts
- More disruptive than Auto mode

### Initial

- Only applies recommendations to new pods
- Existing pods keep current resources
- Good for testing VPA recommendations

### Off

- Only provides recommendations
- No automatic updates applied
- Use for analysis and manual optimization

## Resource Policies

```typescript
resourcePolicy: {
  containerPolicies: [
    {
      containerName: 'app-container',
      mode: 'Auto',                    // Auto, Off
      minAllowed: {
        cpu: '100m',
        memory: '128Mi'
      },
      maxAllowed: {
        cpu: '2',
        memory: '4Gi'
      },
      controlledResources: [           // Which resources to control
        'cpu',
        'memory'
      ],
      controlledValues: 'RequestsAndLimits'  // RequestsAndLimits, RequestsOnly
    }
  ]
}
```

## Controlled Values

- **RequestsAndLimits**: VPA controls both requests and limits
- **RequestsOnly**: VPA only controls requests, leaves limits unchanged

## Parameters

- `name`: VPA name
- `targetRef`: Target resource to optimize
- `updatePolicy`: Update mode configuration (optional)
- `resourcePolicy`: Resource constraints and policies (optional)
- `labels`: Resource labels (optional)
- `annotations`: Resource annotations (optional)

## Prerequisites

1. VPA operator installed in cluster
2. Metrics Server for resource usage data
3. Target workload with initial resource requests

## Installation

```bash
# Install VPA operator
git clone https://github.com/kubernetes/autoscaler.git
cd autoscaler/vertical-pod-autoscaler/
./hack/vpa-install.sh
```

## Monitoring VPA

```bash
# Check VPA status
kubectl get vpa

# Get VPA recommendations
kubectl describe vpa my-app-vpa

# View VPA events
kubectl get events --field-selector involvedObject.kind=VerticalPodAutoscaler
```

## Best Practices

1. Start with `updateMode: Off` to analyze recommendations
2. Set reasonable min/max resource bounds
3. Don't use VPA with HPA on same metrics
4. Monitor application performance after VPA changes
5. Use `Initial` mode for critical production workloads
6. Consider pod disruption budgets with Recreation mode
7. Test VPA behavior in non-production first

## VPA vs HPA

| Aspect | VPA | HPA |
|--------|-----|-----|
| **Scaling** | Vertical (resources) | Horizontal (replicas) |
| **Pod Impact** | Recreates pods | Adds/removes pods |
| **Use Case** | Resource optimization | Load handling |
| **Compatibility** | Don't use together on same metrics | Can complement VPA |

## Common Use Cases

- Right-sizing container resources
- Cost optimization through efficient resource usage
- Handling memory leaks in applications
- Optimizing batch job resource allocation
- Learning resource patterns for new applications
