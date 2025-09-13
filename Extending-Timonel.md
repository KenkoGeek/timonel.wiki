# Extending Timonel

## What if Timonel doesn't have a helper, class, or resource I need?

**The beauty of Timonel is its extensibility!** 🚀 

While Timonel provides comprehensive coverage for common Kubernetes resources and cloud integrations, it's designed to be infinitely extensible. You're never blocked when you need something that isn't built-in.

Timonel offers multiple powerful approaches to handle any missing functionality, from simple one-off resources to complex custom providers. The library's modular architecture ensures you can extend it seamlessly while maintaining type safety and consistency.

## Extension Strategies

### 1. addCrd() - For Any Kubernetes Resource

The `addCrd()` method is your Swiss Army knife for any Kubernetes resource that doesn't have a dedicated method. It accepts any valid Kubernetes manifest and integrates seamlessly with Timonel's chart generation.

### 2. Custom Resource Providers

For repetitive functionality, create custom resource providers that extend `BaseResourceProvider`. This gives you all the validation, naming, and security features while adding your specific resources.

### 3. Custom Helm Helpers

Extend Timonel's Helm templating capabilities with custom helper functions for complex logic and reusable patterns.

### 4. Extended Rutter Classes

For comprehensive extensions, create custom Rutter classes that inherit all existing functionality while adding your specific needs.

## Real-World Examples

### Example 1: Istio Service Mesh

Istio resources aren't built into Timonel, but you can easily add them:

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'istio-app', version: '1.0.0' },
  defaultValues: {
    istio: {
      gateway: 'my-gateway',
      host: 'app.example.com'
    }
  }
});

// Add standard Kubernetes resources
rutter.addDeployment({
  name: 'web-app',
  image: 'nginx:1.27',
  replicas: 3,
  containerPort: 80
});

rutter.addService({
  name: 'web-service',
  port: 80,
  targetPort: 80
});

// Add Istio VirtualService using addCrd()
rutter.addCrd({
  apiVersion: 'networking.istio.io/v1beta1',
  kind: 'VirtualService',
  metadata: {
    name: 'web-app-vs',
    namespace: 'default'
  },
  spec: {
    hosts: ['{{ .Values.istio.host }}'],
    gateways: ['{{ .Values.istio.gateway }}'],
    http: [{
      match: [{ uri: { prefix: '/' } }],
      route: [{
        destination: {
          host: 'web-service',
          port: { number: 80 }
        }
      }],
      timeout: '30s',
      retries: {
        attempts: 3,
        perTryTimeout: '10s'
      }
    }]
  }
}, 'virtualservice-web-app');

// Add Istio DestinationRule
rutter.addCrd({
  apiVersion: 'networking.istio.io/v1beta1',
  kind: 'DestinationRule',
  metadata: {
    name: 'web-app-dr'
  },
  spec: {
    host: 'web-service',
    trafficPolicy: {
      loadBalancer: {
        simple: 'LEAST_CONN'
      },
      connectionPool: {
        tcp: {
          maxConnections: 100
        },
        http: {
          http1MaxPendingRequests: 50,
          maxRequestsPerConnection: 10
        }
      }
    }
  }
}, 'destinationrule-web-app');

rutter.write('./charts/istio-app');
```

### Example 2: Prometheus Monitoring Stack

Create a custom monitoring provider for Prometheus resources:

```typescript
import { BaseResourceProvider } from 'timonel';
import { Chart } from 'cdk8s';
import { KubernetesObjectApi } from 'cdk8s-plus-30';

class PrometheusResources extends BaseResourceProvider {
  constructor(chart: Chart) {
    super(chart);
  }

  addServiceMonitor(spec: {
    name: string;
    selector: any;
    endpoints: any[];
    namespace?: string;
  }) {
    this.validateName(spec.name);
    
    return new KubernetesObjectApi(this.chart, `servicemonitor-${spec.name}`, {
      apiVersion: 'monitoring.coreos.com/v1',
      kind: 'ServiceMonitor',
      metadata: {
        name: spec.name,
        namespace: spec.namespace,
        labels: this.getStandardLabels(spec.name)
      },
      spec: {
        selector: spec.selector,
        endpoints: spec.endpoints
      }
    });
  }

  addPrometheusRule(spec: {
    name: string;
    groups: any[];
    namespace?: string;
  }) {
    this.validateName(spec.name);
    
    return new KubernetesObjectApi(this.chart, `prometheusrule-${spec.name}`, {
      apiVersion: 'monitoring.coreos.com/v1',
      kind: 'PrometheusRule',
      metadata: {
        name: spec.name,
        namespace: spec.namespace,
        labels: this.getStandardLabels(spec.name)
      },
      spec: {
        groups: spec.groups
      }
    });
  }

  addAlertmanager(spec: {
    name: string;
    replicas?: number;
    storage?: any;
    config?: any;
  }) {
    this.validateName(spec.name);
    
    return new KubernetesObjectApi(this.chart, `alertmanager-${spec.name}`, {
      apiVersion: 'monitoring.coreos.com/v1',
      kind: 'Alertmanager',
      metadata: {
        name: spec.name,
        labels: this.getStandardLabels(spec.name)
      },
      spec: {
        replicas: spec.replicas || 1,
        storage: spec.storage,
        configSecret: spec.config?.secretName
      }
    });
  }
}

// Extended Rutter with Prometheus capabilities
class MonitoringRutter extends Rutter {
  private prometheusResources: PrometheusResources;

  constructor(props: any) {
    super(props);
    this.prometheusResources = new PrometheusResources(this.chart);
  }

  addServiceMonitor(spec: any) {
    return this.prometheusResources.addServiceMonitor(spec);
  }

  addPrometheusRule(spec: any) {
    return this.prometheusResources.addPrometheusRule(spec);
  }

  addAlertmanager(spec: any) {
    return this.prometheusResources.addAlertmanager(spec);
  }
}

// Usage
const rutter = new MonitoringRutter({
  meta: { name: 'monitoring-stack', version: '1.0.0' },
  defaultValues: {
    monitoring: {
      namespace: 'monitoring',
      retention: '30d'
    }
  }
});

// Add application
rutter.addDeployment({
  name: 'web-app',
  image: 'nginx:1.27',
  replicas: 3,
  containerPort: 80,
  annotations: {
    'prometheus.io/scrape': 'true',
    'prometheus.io/port': '9090',
    'prometheus.io/path': '/metrics'
  }
});

rutter.addService({
  name: 'web-service',
  port: 80,
  targetPort: 80,
  labels: {
    'app.kubernetes.io/name': 'web-app'
  }
});

// Add monitoring resources using custom methods
rutter.addServiceMonitor({
  name: 'web-app-monitor',
  namespace: 'monitoring',
  selector: {
    matchLabels: {
      'app.kubernetes.io/name': 'web-app'
    }
  },
  endpoints: [{
    port: 'metrics',
    path: '/metrics',
    interval: '30s',
    scrapeTimeout: '10s'
  }]
});

rutter.addPrometheusRule({
  name: 'web-app-alerts',
  namespace: 'monitoring',
  groups: [{
    name: 'web-app.rules',
    rules: [
      {
        alert: 'WebAppDown',
        expr: 'up{job="web-app"} == 0',
        for: '5m',
        labels: {
          severity: 'critical'
        },
        annotations: {
          summary: 'Web application is down',
          description: 'Web application has been down for more than 5 minutes'
        }
      },
      {
        alert: 'WebAppHighLatency',
        expr: 'http_request_duration_seconds{job="web-app",quantile="0.95"} > 0.5',
        for: '10m',
        labels: {
          severity: 'warning'
        },
        annotations: {
          summary: 'Web application high latency',
          description: '95th percentile latency is above 500ms for 10 minutes'
        }
      }
    ]
  }]
});

rutter.write('./charts/monitoring-stack');
```

### Example 3: Karpenter Node Provisioning

Add AWS Karpenter resources for intelligent node provisioning:

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'karpenter-app', version: '1.0.0' },
  defaultValues: {
    karpenter: {
      nodeClass: 'default',
      instanceTypes: ['m5.large', 'm5.xlarge', 'm5.2xlarge'],
      capacityTypes: ['spot', 'on-demand'],
      amiFamily: 'AL2'
    }
  }
});

// Add application workload
rutter.addDeployment({
  name: 'compute-app',
  image: 'compute-intensive:latest',
  replicas: 5,
  resources: {
    requests: { cpu: '1000m', memory: '2Gi' },
    limits: { cpu: '2000m', memory: '4Gi' }
  },
  nodeSelector: {
    'node-type': 'compute-optimized'
  }
});

// Add Karpenter EC2NodeClass
rutter.addCrd({
  apiVersion: 'karpenter.k8s.aws/v1beta1',
  kind: 'EC2NodeClass',
  metadata: {
    name: '{{ .Values.karpenter.nodeClass }}'
  },
  spec: {
    amiFamily: '{{ .Values.karpenter.amiFamily }}',
    subnetSelectorTerms: [{
      tags: {
        'karpenter.sh/discovery': '{{ .Release.Name }}'
      }
    }],
    securityGroupSelectorTerms: [{
      tags: {
        'karpenter.sh/discovery': '{{ .Release.Name }}'
      }
    }],
    instanceStorePolicy: 'RAID0',
    userData: `#!/bin/bash
/etc/eks/bootstrap.sh {{ .Release.Name }}
echo 'net.core.somaxconn = 65535' >> /etc/sysctl.conf
sysctl -p`
  }
}, 'ec2nodeclass-default');

// Add Karpenter NodePool
rutter.addCrd({
  apiVersion: 'karpenter.sh/v1beta1',
  kind: 'NodePool',
  metadata: {
    name: 'compute-nodepool'
  },
  spec: {
    template: {
      metadata: {
        labels: {
          'node-type': 'compute-optimized'
        },
        annotations: {
          'cluster-autoscaler.kubernetes.io/safe-to-evict': 'true'
        }
      },
      spec: {
        requirements: [
          {
            key: 'kubernetes.io/arch',
            operator: 'In',
            values: ['amd64']
          },
          {
            key: 'karpenter.sh/capacity-type',
            operator: 'In',
            values: '{{ .Values.karpenter.capacityTypes | toJson }}'
          },
          {
            key: 'node.kubernetes.io/instance-type',
            operator: 'In',
            values: '{{ .Values.karpenter.instanceTypes | toJson }}'
          }
        ],
        nodeClassRef: {
          apiVersion: 'karpenter.k8s.aws/v1beta1',
          kind: 'EC2NodeClass',
          name: '{{ .Values.karpenter.nodeClass }}'
        },
        taints: [{
          key: 'compute-optimized',
          value: 'true',
          effect: 'NoSchedule'
        }]
      }
    },
    disruption: {
      consolidationPolicy: 'WhenUnderutilized',
      consolidateAfter: '30s',
      expireAfter: '30m'
    },
    limits: {
      cpu: '1000',
      memory: '1000Gi'
    }
  }
}, 'nodepool-compute');

// Add toleration to deployment for the tainted nodes
rutter.addDeployment({
  name: 'compute-app-tolerant',
  image: 'compute-intensive:latest',
  replicas: 3,
  tolerations: [{
    key: 'compute-optimized',
    operator: 'Equal',
    value: 'true',
    effect: 'NoSchedule'
  }],
  nodeSelector: {
    'node-type': 'compute-optimized'
  }
});

rutter.write('./charts/karpenter-app');
```

## Custom Helm Helpers

For complex templating logic, add custom helpers:

```typescript
import { formatHelpers, STANDARD_HELPERS } from 'timonel';

const customHelpers = [
  ...STANDARD_HELPERS,
  {
    name: 'istio.virtualServiceName',
    description: 'Generate Istio VirtualService name',
    template: '{{- printf "%s-vs" (include "app.name" .) }}'
  },
  {
    name: 'monitoring.serviceMonitorName',
    description: 'Generate ServiceMonitor name',
    template: '{{- printf "%s-monitor" (include "app.name" .) }}'
  },
  {
    name: 'karpenter.nodePoolName',
    description: 'Generate Karpenter NodePool name',
    template: '{{- printf "%s-nodepool" .Values.karpenter.workloadType }}'
  },
  {
    name: 'app.resourceName',
    description: 'Generate resource name with suffix',
    template: '{{- $name := include "app.name" . -}}{{- if .suffix -}}{{- printf "%s-%s" $name .suffix -}}{{- else -}}{{- $name -}}{{- end -}}'
  }
];

const rutter = new Rutter({
  meta: { name: 'extended-app', version: '1.0.0' },
  helpersTpl: formatHelpers(customHelpers)
});
```

## Best Practices for Extensions

### 1. Follow Timonel Patterns

```typescript
// Good: Use consistent naming and validation
class CustomResources extends BaseResourceProvider {
  addCustomResource(spec: { name: string; [key: string]: any }) {
    this.validateName(spec.name); // Use built-in validation
    
    return new KubernetesObjectApi(this.chart, `custom-${spec.name}`, {
      // Use standard labels
      metadata: {
        name: spec.name,
        labels: this.getStandardLabels(spec.name)
      }
    });
  }
}
```

### 2. Leverage TypeScript Types

```typescript
interface ServiceMonitorSpec {
  name: string;
  selector: {
    matchLabels: Record<string, string>;
  };
  endpoints: Array<{
    port: string;
    path?: string;
    interval?: string;
  }>;
  namespace?: string;
}

class PrometheusResources extends BaseResourceProvider {
  addServiceMonitor(spec: ServiceMonitorSpec) {
    // Type-safe implementation
  }
}
```

### 3. Provide Good Defaults

```typescript
addServiceMonitor(spec: ServiceMonitorSpec) {
  const defaults = {
    path: '/metrics',
    interval: '30s',
    scrapeTimeout: '10s'
  };
  
  const endpoints = spec.endpoints.map(endpoint => ({
    ...defaults,
    ...endpoint
  }));
  
  // Implementation with defaults applied
}
```

### 4. Document Your Extensions

```typescript
/**
 * Adds a Prometheus ServiceMonitor for application metrics collection
 * @param spec ServiceMonitor specification
 * @returns Kubernetes ServiceMonitor resource
 * 
 * @example
 * ```typescript
 * rutter.addServiceMonitor({
 *   name: 'my-app-monitor',
 *   selector: { matchLabels: { 'app.kubernetes.io/name': 'my-app' } },
 *   endpoints: [{ port: 'metrics', path: '/metrics' }]
 * });
 * ```
 */
addServiceMonitor(spec: ServiceMonitorSpec) {
  // Implementation
}
```

## When to Use Each Approach

| Approach | Use Case | Examples |
|----------|----------|----------|
| **addCrd()** | One-off resources, quick prototyping | Istio VirtualService, Custom CRDs |
| **Custom Provider** | Repetitive resources, team standards | Monitoring stack, Security policies |
| **Extended Rutter** | Comprehensive extensions, new domains | Multi-cloud providers, Specialized platforms |
| **Custom Helpers** | Complex templating, reusable logic | Naming conventions, Configuration generation |

## Conclusion

**Timonel's extensibility is its superpower!** 💪

Whether you need a simple custom resource or a comprehensive extension for an entire platform, Timonel provides the tools and patterns to implement it cleanly and maintainably. The modular architecture ensures your extensions integrate seamlessly with existing functionality while maintaining type safety and consistency.

You're never blocked by missing functionality - Timonel grows with your needs while keeping your charts clean, maintainable, and production-ready.

## Next Steps

- **[API Reference](API-Reference)** - Complete reference for extending base classes
- **[Resource Providers](Resource-Providers)** - Understanding the modular architecture
- **[Helm Helpers](Helm-Helpers)** - Creating custom template functions
- **[Best Practices](Best-Practices)** - Patterns for maintainable extensions
