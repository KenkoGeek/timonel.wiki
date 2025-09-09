# Auto-scaling

Timonel provides comprehensive auto-scaling capabilities for Kubernetes workloads including HorizontalPodAutoscaler (HPA), VerticalPodAutoscaler (VPA), and PodDisruptionBudget (PDB).

## HorizontalPodAutoscaler (HPA)

Automatically scale the number of pods based on CPU utilization, memory usage, or custom metrics.

### Basic CPU-based Scaling

```typescript
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'web-app', version: '0.1.0' },
  defaultValues: {
    autoscaling: {
      enabled: true,
      minReplicas: 2,
      maxReplicas: 10,
      targetCPUUtilizationPercentage: 70
    }
  }
});

// Add HPA with CPU metrics
rutter.addHorizontalPodAutoscaler({
  name: 'web-hpa',
  targetRef: {
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    name: 'web-app'
  },
  minReplicas: Number(valuesRef('autoscaling.minReplicas')),
  maxReplicas: Number(valuesRef('autoscaling.maxReplicas')),
  metrics: [
    {
      type: 'Resource',
      resource: {
        name: 'cpu',
        target: {
          type: 'Utilization',
          averageUtilization: Number(valuesRef('autoscaling.targetCPUUtilizationPercentage'))
        }
      }
    }
  ]
});
```

### Advanced Multi-Metric Scaling

```typescript
// HPA with CPU, memory, and custom metrics
rutter.addHorizontalPodAutoscaler({
  name: 'api-hpa',
  targetRef: { kind: 'Deployment', name: 'api' },
  minReplicas: 3,
  maxReplicas: 50,
  metrics: [
    // CPU utilization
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
    // Memory utilization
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
    // Custom metric: requests per second
    {
      type: 'Pods',
      pods: {
        metric: {
          name: 'http_requests_per_second'
        },
        target: {
          type: 'AverageValue',
          averageValue: '100'
        }
      }
    },
    // External metric: SQS queue length
    {
      type: 'External',
      external: {
        metric: {
          name: 'sqs_queue_length',
          selector: {
            matchLabels: {
              queue: 'worker-queue'
            }
          }
        },
        target: {
          type: 'Value',
          value: '10'
        }
      }
    }
  ],
  // Advanced scaling behavior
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
          value: 5,
          periodSeconds: 60
        }
      ],
      selectPolicy: 'Min'
    },
    scaleDown: {
      stabilizationWindowSeconds: 300,
      policies: [
        {
          type: 'Percent',
          value: 10,
          periodSeconds: 60
        }
      ],
      selectPolicy: 'Max'
    }
  }
});
```

### Environment-Specific HPA

```typescript
const rutter = new Rutter({
  meta: { name: 'api', version: '0.1.0' },
  defaultValues: {
    autoscaling: { enabled: false }
  },
  envValues: {
    dev: {
      autoscaling: {
        enabled: false // No autoscaling in dev
      }
    },
    staging: {
      autoscaling: {
        enabled: true,
        minReplicas: 2,
        maxReplicas: 5,
        targetCPUUtilizationPercentage: 80
      }
    },
    prod: {
      autoscaling: {
        enabled: true,
        minReplicas: 5,
        maxReplicas: 100,
        targetCPUUtilizationPercentage: 70,
        targetMemoryUtilizationPercentage: 80
      }
    }
  }
});

// Conditional HPA creation
if (valuesRef('autoscaling.enabled') === 'true') {
  rutter.addHorizontalPodAutoscaler({
    name: 'api-hpa',
    targetRef: { kind: 'Deployment', name: 'api' },
    minReplicas: Number(valuesRef('autoscaling.minReplicas')),
    maxReplicas: Number(valuesRef('autoscaling.maxReplicas')),
    metrics: [
      {
        type: 'Resource',
        resource: {
          name: 'cpu',
          target: {
            type: 'Utilization',
            averageUtilization: Number(valuesRef('autoscaling.targetCPUUtilizationPercentage'))
          }
        }
      }
    ]
  });
}
```

## VerticalPodAutoscaler (VPA)

Automatically adjust CPU and memory requests/limits for containers.

### Basic VPA Configuration

```typescript
// VPA for automatic resource recommendations
rutter.addVerticalPodAutoscaler({
  name: 'web-vpa',
  targetRef: {
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    name: 'web-app'
  },
  updatePolicy: {
    updateMode: 'Auto' // Auto, Recreate, Initial, Off
  },
  resourcePolicy: {
    containerPolicies: [
      {
        containerName: 'web',
        minAllowed: {
          cpu: '100m',
          memory: '128Mi'
        },
        maxAllowed: {
          cpu: '2000m',
          memory: '4Gi'
        },
        controlledResources: ['cpu', 'memory'],
        controlledValues: 'RequestsAndLimits'
      }
    ]
  }
});
```

### VPA Update Modes

```typescript
// Different VPA modes for different environments
const vpaConfigs = {
  dev: {
    updateMode: 'Off', // Only provide recommendations
    minCpu: '50m',
    maxCpu: '500m',
    minMemory: '64Mi',
    maxMemory: '512Mi'
  },
  staging: {
    updateMode: 'Initial', // Set resources on pod creation only
    minCpu: '100m',
    maxCpu: '1000m',
    minMemory: '128Mi',
    maxMemory: '1Gi'
  },
  prod: {
    updateMode: 'Auto', // Automatically update running pods
    minCpu: '200m',
    maxCpu: '4000m',
    minMemory: '256Mi',
    maxMemory: '8Gi'
  }
};

const env = valuesRef('global.environment');
const config = vpaConfigs[env] || vpaConfigs.dev;

rutter.addVerticalPodAutoscaler({
  name: 'api-vpa',
  targetRef: { kind: 'Deployment', name: 'api' },
  updatePolicy: {
    updateMode: config.updateMode
  },
  resourcePolicy: {
    containerPolicies: [
      {
        containerName: 'api',
        minAllowed: {
          cpu: config.minCpu,
          memory: config.minMemory
        },
        maxAllowed: {
          cpu: config.maxCpu,
          memory: config.maxMemory
        },
        controlledResources: ['cpu', 'memory'],
        controlledValues: 'RequestsAndLimits'
      }
    ]
  }
});
```

### Multi-Container VPA

```typescript
// VPA for deployments with multiple containers
rutter.addVerticalPodAutoscaler({
  name: 'multi-container-vpa',
  targetRef: { kind: 'Deployment', name: 'multi-app' },
  updatePolicy: {
    updateMode: 'Auto'
  },
  resourcePolicy: {
    containerPolicies: [
      // Main application container
      {
        containerName: 'app',
        minAllowed: { cpu: '100m', memory: '128Mi' },
        maxAllowed: { cpu: '2000m', memory: '4Gi' },
        controlledResources: ['cpu', 'memory']
      },
      // Sidecar proxy container
      {
        containerName: 'proxy',
        minAllowed: { cpu: '50m', memory: '64Mi' },
        maxAllowed: { cpu: '500m', memory: '512Mi' },
        controlledResources: ['cpu', 'memory']
      },
      // Logging sidecar (memory only)
      {
        containerName: 'logger',
        minAllowed: { memory: '32Mi' },
        maxAllowed: { memory: '256Mi' },
        controlledResources: ['memory']
      }
    ]
  }
});
```

## PodDisruptionBudget (PDB)

Ensure minimum availability during voluntary disruptions like node maintenance or cluster upgrades.

### Basic PDB Configuration

```typescript
// Ensure at least 50% of pods remain available
rutter.addPodDisruptionBudget({
  name: 'web-pdb',
  selector: {
    matchLabels: {
      app: 'web-app'
    }
  },
  minAvailable: '50%'
});

// Alternative: Allow maximum 2 pods to be unavailable
rutter.addPodDisruptionBudget({
  name: 'api-pdb',
  selector: {
    matchLabels: {
      app: 'api'
    }
  },
  maxUnavailable: 2
});
```

### Environment-Specific PDB

```typescript
const rutter = new Rutter({
  meta: { name: 'service', version: '0.1.0' },
  envValues: {
    dev: {
      pdb: { enabled: false } // No PDB in dev
    },
    staging: {
      pdb: {
        enabled: true,
        minAvailable: 1 // At least 1 pod
      }
    },
    prod: {
      pdb: {
        enabled: true,
        minAvailable: '60%' // At least 60% of pods
      }
    }
  }
});

if (valuesRef('pdb.enabled') === 'true') {
  rutter.addPodDisruptionBudget({
    name: 'service-pdb',
    selector: {
      matchLabels: {
        app: 'service'
      }
    },
    minAvailable: valuesRef('pdb.minAvailable')
  });
}
```

### Advanced PDB Patterns

```typescript
// PDB for critical services
rutter.addPodDisruptionBudget({
  name: 'critical-service-pdb',
  selector: {
    matchLabels: {
      app: 'critical-service',
      tier: 'production'
    }
  },
  minAvailable: '80%', // Very high availability requirement
  unhealthyPodEvictionPolicy: 'AlwaysAllow'
});

// PDB for batch jobs
rutter.addPodDisruptionBudget({
  name: 'batch-worker-pdb',
  selector: {
    matchLabels: {
      app: 'batch-worker'
    }
  },
  maxUnavailable: '25%', // Allow up to 25% disruption
  unhealthyPodEvictionPolicy: 'IfHealthyBudget'
});
```

## Complete Auto-scaling Example

```typescript
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'scalable-app', version: '0.1.0' },
  defaultValues: {
    replicas: 3,
    image: { repository: 'nginx', tag: '1.27' },
    resources: {
      requests: { cpu: '100m', memory: '128Mi' },
      limits: { cpu: '500m', memory: '512Mi' }
    },
    autoscaling: {
      hpa: { enabled: true, minReplicas: 3, maxReplicas: 20, targetCPU: 70 },
      vpa: { enabled: true, updateMode: 'Auto' },
      pdb: { enabled: true, minAvailable: '60%' }
    }
  },
  envValues: {
    dev: {
      replicas: 1,
      autoscaling: {
        hpa: { enabled: false },
        vpa: { enabled: true, updateMode: 'Off' },
        pdb: { enabled: false }
      }
    },
    prod: {
      replicas: 5,
      autoscaling: {
        hpa: { enabled: true, minReplicas: 5, maxReplicas: 100, targetCPU: 60 },
        vpa: { enabled: true, updateMode: 'Auto' },
        pdb: { enabled: true, minAvailable: '70%' }
      }
    }
  }
});

// Deployment with resource requests (required for HPA/VPA)
rutter.addDeployment({
  name: 'app',
  image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`,
  replicas: Number(valuesRef('replicas')),
  resources: {
    requests: {
      cpu: valuesRef('resources.requests.cpu'),
      memory: valuesRef('resources.requests.memory')
    },
    limits: {
      cpu: valuesRef('resources.limits.cpu'),
      memory: valuesRef('resources.limits.memory')
    }
  }
});

// HPA for horizontal scaling
if (valuesRef('autoscaling.hpa.enabled') === 'true') {
  rutter.addHorizontalPodAutoscaler({
    name: 'app-hpa',
    targetRef: { kind: 'Deployment', name: 'app' },
    minReplicas: Number(valuesRef('autoscaling.hpa.minReplicas')),
    maxReplicas: Number(valuesRef('autoscaling.hpa.maxReplicas')),
    metrics: [
      {
        type: 'Resource',
        resource: {
          name: 'cpu',
          target: {
            type: 'Utilization',
            averageUtilization: Number(valuesRef('autoscaling.hpa.targetCPU'))
          }
        }
      }
    ],
    behavior: {
      scaleUp: {
        stabilizationWindowSeconds: 60,
        policies: [{ type: 'Percent', value: 50, periodSeconds: 60 }]
      },
      scaleDown: {
        stabilizationWindowSeconds: 300,
        policies: [{ type: 'Percent', value: 10, periodSeconds: 60 }]
      }
    }
  });
}

// VPA for vertical scaling
if (valuesRef('autoscaling.vpa.enabled') === 'true') {
  rutter.addVerticalPodAutoscaler({
    name: 'app-vpa',
    targetRef: { kind: 'Deployment', name: 'app' },
    updatePolicy: {
      updateMode: valuesRef('autoscaling.vpa.updateMode')
    },
    resourcePolicy: {
      containerPolicies: [
        {
          containerName: 'app',
          minAllowed: { cpu: '50m', memory: '64Mi' },
          maxAllowed: { cpu: '4000m', memory: '8Gi' },
          controlledResources: ['cpu', 'memory']
        }
      ]
    }
  });
}

// PDB for availability
if (valuesRef('autoscaling.pdb.enabled') === 'true') {
  rutter.addPodDisruptionBudget({
    name: 'app-pdb',
    selector: { matchLabels: { app: 'app' } },
    minAvailable: valuesRef('autoscaling.pdb.minAvailable')
  });
}
```

## Best Practices

### 1. Resource Requests Required

```typescript
// ✅ Good: Always set resource requests for HPA/VPA
resources: {
  requests: { cpu: '100m', memory: '128Mi' },
  limits: { cpu: '500m', memory: '512Mi' }
}

// ❌ Bad: No resource requests
resources: {}
```

### 2. Reasonable Scaling Limits

```typescript
// ✅ Good: Reasonable scaling bounds
minReplicas: 2,
maxReplicas: 20,
targetCPUUtilizationPercentage: 70

// ❌ Bad: Extreme scaling
minReplicas: 1,
maxReplicas: 1000,
targetCPUUtilizationPercentage: 95
```

### 3. Environment-Appropriate Configuration

```typescript
// ✅ Good: Different configs per environment
envValues: {
  dev: { autoscaling: { enabled: false } },
  prod: { autoscaling: { enabled: true, minReplicas: 5 } }
}

// ❌ Bad: Same config everywhere
defaultValues: { autoscaling: { enabled: true, minReplicas: 100 } }
```

### 4. Stabilization Windows

```typescript
// ✅ Good: Prevent flapping with stabilization
behavior: {
  scaleUp: { stabilizationWindowSeconds: 60 },
  scaleDown: { stabilizationWindowSeconds: 300 }
}

// ❌ Bad: No stabilization (causes flapping)
behavior: {}
```

## Monitoring and Troubleshooting

### Check HPA Status

```bash
# View HPA status
kubectl get hpa

# Describe HPA for details
kubectl describe hpa app-hpa

# View HPA events
kubectl get events --field-selector involvedObject.name=app-hpa
```

### Check VPA Recommendations

```bash
# View VPA status
kubectl get vpa

# Get VPA recommendations
kubectl describe vpa app-vpa

# View VPA events
kubectl get events --field-selector involvedObject.name=app-vpa
```

### Check PDB Status

```bash
# View PDB status
kubectl get pdb

# Check disruption status
kubectl describe pdb app-pdb
```

## Next Steps

- **[Kubernetes Resources](Kubernetes-Resources)** - Learn about all available resources
- **[Multi-Cloud Support](Multi-Cloud-Support)** - Cloud-specific auto-scaling features
- **[Basic Examples](Basic-Examples)** - See auto-scaling in complete examples
- **[Best Practices](Best-Practices)** - Production deployment patterns