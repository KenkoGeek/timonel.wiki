# HorizontalPodAutoscaler Example

Create Kubernetes HorizontalPodAutoscaler (HPA) for automatic horizontal scaling.

## addHorizontalPodAutoscaler

Creates an HPA resource for CPU/memory-based horizontal scaling.

```typescript
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel/lib/helm';

const rutter = new Rutter({
  meta: { name: 'hpa-example', version: '1.0.0' },
  defaultValues: {
    app: { name: 'web-app' },
    scaling: {
      minReplicas: 2,
      maxReplicas: 10,
      cpuThreshold: 70,
      memoryThreshold: 80
    }
  }
});

// Basic CPU-based scaling
rutter.addHorizontalPodAutoscaler({
  name: `${valuesRef('app.name')}-hpa`,
  scaleTargetRef: {
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    name: valuesRef('app.name')
  },
  minReplicas: Number(valuesRef('scaling.minReplicas')),
  maxReplicas: Number(valuesRef('scaling.maxReplicas')),
  metrics: [
    {
      type: 'Resource',
      resource: {
        name: 'cpu',
        target: {
          type: 'Utilization',
          averageUtilization: Number(valuesRef('scaling.cpuThreshold'))
        }
      }
    }
  ]
});

// Advanced multi-metric scaling
rutter.addHorizontalPodAutoscaler({
  name: 'advanced-hpa',
  scaleTargetRef: {
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    name: 'api-server'
  },
  minReplicas: 3,
  maxReplicas: 50,
  metrics: [
    {
      type: 'Resource',
      resource: {
        name: 'cpu',
        target: {
          type: 'Utilization',
          averageUtilization: 70
        }
      }
    },
    {
      type: 'Resource',
      resource: {
        name: 'memory',
        target: {
          type: 'Utilization',
          averageUtilization: 80
        }
      }
    },
    {
      type: 'Pods',
      pods: {
        metric: {
          name: 'http_requests_per_second',
          selector: {
            matchLabels: {
              app: 'api-server'
            }
          }
        },
        target: {
          type: 'AverageValue',
          averageValue: '100'
        }
      }
    }
  ],
  behavior: {
    scaleUp: {
      stabilizationWindowSeconds: 60,
      policies: [
        {
          type: 'Percent',
          value: 100,
          periodSeconds: 60
        },
        {
          type: 'Pods',
          value: 4,
          periodSeconds: 60
        }
      ]
    },
    scaleDown: {
      stabilizationWindowSeconds: 300,
      policies: [
        {
          type: 'Percent',
          value: 10,
          periodSeconds: 60
        }
      ]
    }
  }
});
```

## Generated YAML

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: "{{ .Values.app.name }}-hpa"
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: "{{ .Values.app.name }}"
  minReplicas: {{ .Values.scaling.minReplicas }}
  maxReplicas: {{ .Values.scaling.maxReplicas }}
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: {{ .Values.scaling.cpuThreshold }}
```

## Metric Types

### Resource Metrics

```typescript
{
  type: 'Resource',
  resource: {
    name: 'cpu',  // or 'memory'
    target: {
      type: 'Utilization',        // Percentage
      averageUtilization: 70
    }
  }
}

{
  type: 'Resource',
  resource: {
    name: 'memory',
    target: {
      type: 'AverageValue',       // Absolute value
      averageValue: '100Mi'
    }
  }
}
```

### Pod Metrics

```typescript
{
  type: 'Pods',
  pods: {
    metric: {
      name: 'http_requests_per_second',
      selector: {
        matchLabels: { app: 'web-app' }
      }
    },
    target: {
      type: 'AverageValue',
      averageValue: '100'
    }
  }
}
```

### Object Metrics

```typescript
{
  type: 'Object',
  object: {
    metric: {
      name: 'queue_length'
    },
    target: {
      type: 'Value',
      value: '30'
    },
    describedObject: {
      apiVersion: 'v1',
      kind: 'Service',
      name: 'message-queue'
    }
  }
}
```

### External Metrics

```typescript
{
  type: 'External',
  external: {
    metric: {
      name: 'pubsub.googleapis.com|subscription|num_undelivered_messages',
      selector: {
        matchLabels: {
          'resource.labels.subscription_id': 'my-subscription'
        }
      }
    },
    target: {
      type: 'AverageValue',
      averageValue: '30'
    }
  }
}
```

## Scaling Behavior

```typescript
behavior: {
  scaleUp: {
    stabilizationWindowSeconds: 60,    // Wait before scaling up
    policies: [
      {
        type: 'Percent',               // Scale by percentage
        value: 100,                    // Double pods
        periodSeconds: 60
      },
      {
        type: 'Pods',                  // Scale by pod count
        value: 4,                      // Add 4 pods max
        periodSeconds: 60
      }
    ]
  },
  scaleDown: {
    stabilizationWindowSeconds: 300,   // Wait 5 min before scaling down
    policies: [
      {
        type: 'Percent',
        value: 10,                     // Remove 10% of pods
        periodSeconds: 60
      }
    ]
  }
}
```

## Parameters

- `name`: HPA name
- `scaleTargetRef`: Target resource to scale
- `minReplicas`: Minimum replica count (optional)
- `maxReplicas`: Maximum replica count
- `metrics`: Scaling metrics array (optional)
- `behavior`: Scaling behavior configuration (optional)
- `labels`: Resource labels (optional)
- `annotations`: Resource annotations (optional)

## Prerequisites

1. Metrics Server installed in cluster
2. Target deployment with resource requests
3. Custom metrics adapter (for custom metrics)

## Best Practices

1. Always set resource requests on target pods
2. Start with CPU metrics, add memory carefully
3. Use conservative scaling policies
4. Monitor scaling events and adjust thresholds
5. Set appropriate min/max replica bounds
6. Use stabilization windows to prevent flapping
7. Test scaling behavior under load
