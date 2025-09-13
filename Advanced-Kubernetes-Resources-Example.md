# Advanced Kubernetes Resources Example

This comprehensive example demonstrates the new advanced Kubernetes resources added in Timonel v2.7.0, showcasing modern Kubernetes deployment patterns including node management, network security, autoscaling, and cloud integrations.

## Overview

The advanced resources example includes:

- **Karpenter Resources**: AWS EKS node management with NodePool, NodeClaim, and EC2NodeClass
- **Network Security**: NetworkPolicy implementations for zero-trust networking
- **Ingress**: Standard Kubernetes ingress for external access
- **Autoscaling**: HPA, VPA, and CronJob for workload management
- **Cloud Integration**: AWS ECR and GCP Artifact Registry service accounts

## New Resources (13 total)

### Karpenter Resources (AWS EKS Node Management)

#### addKarpenterNodePool
Manages node provisioning with requirements and disruption policies.

```typescript
rutter.addKarpenterNodePool({
  name: 'default-nodepool',
  template: {
    metadata: {
      labels: { 'node-type': 'general-purpose' }
    },
    spec: {
      nodeClassRef: {
        apiVersion: 'karpenter.k8s.aws/v1beta1',
        kind: 'EC2NodeClass',
        name: 'default-nodeclass'
      },
      requirements: [
        {
          key: 'kubernetes.io/arch',
          operator: 'In',
          values: ['amd64']
        },
        {
          key: 'karpenter.sh/capacity-type',
          operator: 'In',
          values: ['spot', 'on-demand']
        }
      ],
      taints: [
        {
          key: 'example.com/special-workload',
          value: 'true',
          effect: 'NoSchedule'
        }
      ]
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
});
```

#### addKarpenterNodeClaim
Creates specific node claims for workloads.

```typescript
rutter.addKarpenterNodeClaim({
  name: 'high-memory-node',
  nodeClassRef: {
    apiVersion: 'karpenter.k8s.aws/v1beta1',
    kind: 'EC2NodeClass',
    name: 'default-nodeclass'
  },
  requirements: [
    {
      key: 'node.kubernetes.io/instance-type',
      operator: 'In',
      values: ['r5.large', 'r5.xlarge']
    }
  ],
  taints: [
    {
      key: 'workload-type',
      value: 'memory-intensive',
      effect: 'NoSchedule'
    }
  ]
});
```

#### addKarpenterEC2NodeClass
Configures EC2 instance specifications and AMI selection.

```typescript
rutter.addKarpenterEC2NodeClass({
  name: 'default-nodeclass',
  amiFamily: 'AL2',
  subnetSelectorTerms: [
    {
      tags: {
        'karpenter.sh/discovery': valuesRef('cluster.name')
      }
    }
  ],
  securityGroupSelectorTerms: [
    {
      tags: {
        'karpenter.sh/discovery': valuesRef('cluster.name')
      }
    }
  ],
  instanceProfile: `KarpenterNodeInstanceProfile-${valuesRef('cluster.name')}`,
  blockDeviceMappings: [
    {
      deviceName: '/dev/xvda',
      ebs: {
        volumeSize: '20Gi',
        volumeType: 'gp3',
        encrypted: true,
        deleteOnTermination: true
      }
    }
  ],
  metadataOptions: {
    httpEndpoint: 'enabled',
    httpProtocolIPv6: 'disabled',
    httpPutResponseHopLimit: 2,
    httpTokens: 'required'
  }
});
```

### Network Security

#### addNetworkPolicy
General network policy creation with ingress/egress rules.

```typescript
rutter.addNetworkPolicy({
  name: 'custom-policy',
  podSelector: { matchLabels: { app: 'web' } },
  policyTypes: ['Ingress', 'Egress'],
  ingress: [
    {
      ports: [{ port: 80, protocol: 'TCP' }],
      podSelector: { matchLabels: { tier: 'frontend' } }
    }
  ],
  egress: [
    {
      ports: [{ port: 5432, protocol: 'TCP' }],
      podSelector: { matchLabels: { app: 'database' } }
    }
  ]
});
```

#### addDenyAllNetworkPolicy
Quick deny-all policy for zero-trust networking.

```typescript
rutter.addDenyAllNetworkPolicy(
  'deny-all-default',
  { matchLabels: { app: valuesRef('app.name') } },
  { 'network-policy': 'deny-all' }
);
```

#### addAllowFromPodsNetworkPolicy
Allow traffic from specific pods.

```typescript
rutter.addAllowFromPodsNetworkPolicy(
  'allow-from-frontend',
  { matchLabels: { app: 'backend' } },
  { matchLabels: { tier: 'frontend' } },
  [{ port: 8080, protocol: 'TCP' }]
);
```

#### addAllowFromNamespaceNetworkPolicy
Allow traffic from specific namespaces.

```typescript
rutter.addAllowFromNamespaceNetworkPolicy(
  'allow-from-monitoring',
  { matchLabels: { app: 'web' } },
  { matchLabels: { name: 'monitoring' } },
  [{ port: 9090, protocol: 'TCP' }]
);
```

#### addIngress
Standard Kubernetes ingress for external access.

```typescript
rutter.addIngress({
  name: 'web-ingress',
  ingressClassName: 'nginx',
  rules: [
    {
      host: 'example.com',
      http: {
        paths: [
          {
            path: '/',
            pathType: 'Prefix',
            backend: {
              service: {
                name: 'web-service',
                port: { number: 80 }
              }
            }
          }
        ]
      }
    }
  ],
  tls: [
    {
      hosts: ['example.com'],
      secretName: 'example-tls'
    }
  ]
});
```

### Autoscaling & Scheduling

#### addHorizontalPodAutoscaler
CPU/memory-based horizontal scaling.

```typescript
rutter.addHorizontalPodAutoscaler({
  name: 'web-hpa',
  scaleTargetRef: {
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    name: 'web-app'
  },
  minReplicas: 2,
  maxReplicas: 10,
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
    }
  ]
});
```

#### addVerticalPodAutoscaler
Automatic resource request/limit adjustment.

```typescript
rutter.addVerticalPodAutoscaler({
  name: 'web-vpa',
  targetRef: {
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    name: 'web-app'
  },
  updatePolicy: {
    updateMode: 'Auto'
  },
  resourcePolicy: {
    containerPolicies: [
      {
        containerName: 'web-app',
        mode: 'Auto',
        minAllowed: {
          cpu: '100m',
          memory: '128Mi'
        },
        maxAllowed: {
          cpu: '2',
          memory: '2Gi'
        }
      }
    ]
  }
});
```

#### addCronJob
Scheduled batch workloads.

```typescript
rutter.addCronJob({
  name: 'maintenance-job',
  schedule: '0 2 * * *', // Daily at 2 AM
  jobTemplate: {
    spec: {
      template: {
        metadata: {
          labels: { app: 'maintenance' }
        },
        spec: {
          containers: [
            {
              name: 'maintenance',
              image: 'alpine:latest',
              command: ['/bin/sh'],
              args: ['-c', 'echo "Running maintenance"; sleep 30'],
              resources: {
                requests: { cpu: '100m', memory: '128Mi' },
                limits: { cpu: '200m', memory: '256Mi' }
              }
            }
          ],
          restartPolicy: 'OnFailure'
        }
      },
      backoffLimit: 3,
      ttlSecondsAfterFinished: 86400
    }
  },
  concurrencyPolicy: 'Forbid',
  successfulJobsHistoryLimit: 3,
  failedJobsHistoryLimit: 1
});
```

### Cloud Integration

#### addAWSECRServiceAccount
AWS ECR access with IRSA.

```typescript
rutter.addAWSECRServiceAccount({
  name: 'ecr-service-account',
  roleArn: `arn:aws:iam::${valuesRef('aws.accountId')}:role/ECRAccessRole`,
  automountServiceAccountToken: true
});
```

#### addGCPArtifactRegistryServiceAccount
GCP Artifact Registry access with Workload Identity.

```typescript
rutter.addGCPArtifactRegistryServiceAccount({
  name: 'artifact-registry-sa',
  googleServiceAccount: valuesRef('gcp.serviceAccount'),
  automountServiceAccountToken: true
});
```

## Complete Example

Here's the complete example demonstrating all new resources:

```typescript
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel/lib/helm';

const rutter = new Rutter({
  meta: {
    name: 'advanced-k8s-resources',
    version: '1.0.0',
    description: 'Example showcasing advanced Kubernetes resources'
  },
  defaultValues: {
    app: {
      name: 'web-app',
      image: 'nginx:1.27',
      replicas: 3
    },
    cluster: { name: 'my-cluster' },
    aws: {
      region: 'us-west-2',
      accountId: '123456789012'
    },
    gcp: {
      project: 'my-project',
      serviceAccount: 'my-gsa@my-project.iam.gserviceaccount.com'
    }
  },
  envValues: {
    dev: { app: { replicas: 1 } },
    prod: { app: { replicas: 5 } }
  }
});

// Core application
rutter.addDeployment({
  name: valuesRef('app.name'),
  image: valuesRef('app.image'),
  replicas: Number(valuesRef('app.replicas')),
  containerPort: 80,
  labels: { app: valuesRef('app.name'), version: 'v1' }
});

rutter.addService({
  name: `${valuesRef('app.name')}-service`,
  selector: { app: valuesRef('app.name') },
  port: 80,
  targetPort: 80
});

// Network security
rutter.addDenyAllNetworkPolicy(
  'deny-all-default',
  { matchLabels: { app: valuesRef('app.name') } }
);

rutter.addAllowFromPodsNetworkPolicy(
  'allow-from-frontend',
  { matchLabels: { app: valuesRef('app.name') } },
  { matchLabels: { tier: 'frontend' } },
  [{ port: 80, protocol: 'TCP' }]
);

// External access
rutter.addIngress({
  name: `${valuesRef('app.name')}-ingress`,
  ingressClassName: 'nginx',
  rules: [
    {
      host: 'example.com',
      http: {
        paths: [
          {
            path: '/',
            pathType: 'Prefix',
            backend: {
              service: {
                name: `${valuesRef('app.name')}-service`,
                port: { number: 80 }
              }
            }
          }
        ]
      }
    }
  ],
  tls: [{ hosts: ['example.com'], secretName: 'example-tls' }]
});

// Autoscaling
rutter.addHorizontalPodAutoscaler({
  name: `${valuesRef('app.name')}-hpa`,
  scaleTargetRef: {
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    name: valuesRef('app.name')
  },
  minReplicas: 2,
  maxReplicas: 10,
  metrics: [
    {
      type: 'Resource',
      resource: {
        name: 'cpu',
        target: { type: 'Utilization', averageUtilization: 70 }
      }
    }
  ]
});

// Scheduled jobs
rutter.addCronJob({
  name: 'maintenance-job',
  schedule: '0 2 * * *',
  jobTemplate: {
    spec: {
      template: {
        spec: {
          containers: [
            {
              name: 'maintenance',
              image: 'alpine:latest',
              command: ['/bin/sh'],
              args: ['-c', 'echo "Maintenance complete"']
            }
          ],
          restartPolicy: 'OnFailure'
        }
      }
    }
  }
});

// Cloud integrations
rutter.addAWSECRServiceAccount({
  name: 'ecr-service-account',
  roleArn: `arn:aws:iam::${valuesRef('aws.accountId')}:role/ECRAccessRole`
});

// Karpenter node management
rutter.addKarpenterEC2NodeClass({
  name: 'default-nodeclass',
  amiFamily: 'AL2',
  subnetSelectorTerms: [
    { tags: { 'karpenter.sh/discovery': valuesRef('cluster.name') } }
  ],
  securityGroupSelectorTerms: [
    { tags: { 'karpenter.sh/discovery': valuesRef('cluster.name') } }
  ]
});

rutter.addKarpenterNodePool({
  name: 'default-nodepool',
  template: {
    spec: {
      nodeClassRef: {
        apiVersion: 'karpenter.k8s.aws/v1beta1',
        kind: 'EC2NodeClass',
        name: 'default-nodeclass'
      },
      requirements: [
        {
          key: 'node.kubernetes.io/instance-type',
          operator: 'In',
          values: ['t3.medium', 't3.large', 't3.xlarge']
        }
      ]
    }
  },
  disruption: {
    consolidationPolicy: 'WhenUnderutilized',
    expireAfter: '30m'
  }
});

export default function run(outDir: string) {
  rutter.write(outDir);
}
```

## Generated Resources

This example generates a complete Helm chart with:

- **Chart.yaml**: Metadata and dependencies
- **values.yaml**: Default configuration values
- **values-dev.yaml**: Development environment overrides
- **values-prod.yaml**: Production environment overrides
- **templates/**: 15+ Kubernetes manifests including:
  - Deployment and Service for the web application
  - NetworkPolicies for zero-trust security
  - Ingress for external access with TLS
  - HPA and VPA for autoscaling
  - CronJob for maintenance tasks
  - ServiceAccounts for cloud access
  - Karpenter resources for node management

## Best Practices Demonstrated

1. **Security First**: Deny-all NetworkPolicies with explicit allow rules
2. **Cloud Native**: Karpenter for efficient node management
3. **Scalability**: Both horizontal and vertical autoscaling
4. **Observability**: Proper labeling and resource organization
5. **Multi-Environment**: Environment-specific configurations
6. **TLS Security**: HTTPS termination with certificate management
7. **Resource Management**: Proper resource requests and limits
8. **Batch Processing**: Scheduled maintenance with CronJobs

## Prerequisites

- Kubernetes 1.31+
- Karpenter v0.37+ (for Karpenter resources)
- VPA operator (for VerticalPodAutoscaler)
- Ingress controller (nginx, ALB, etc.)
- Cert-manager (for TLS certificates)

## Deployment

```bash
# Generate the chart
tl synth examples/advanced-k8s-resources charts/advanced-k8s-resources

# Deploy to development
helm install my-app charts/advanced-k8s-resources -f charts/advanced-k8s-resources/values-dev.yaml

# Deploy to production
helm install my-app charts/advanced-k8s-resources -f charts/advanced-k8s-resources/values-prod.yaml
```

This example showcases the power of Timonel v2.7.0 for creating comprehensive, production-ready Kubernetes deployments with modern cloud-native patterns.
