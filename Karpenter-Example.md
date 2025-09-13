# Karpenter Example

Create Karpenter resources for automatic node provisioning and scaling on AWS EKS.

## ✅ Verified Functionality (v2.7.2)

**All Karpenter helpers tested and working:**

```bash
🧪 TESTING ALL KARPENTER HELPERS - Timonel v2.7.2
==================================================
1. Testing addKarpenterNodePool...
   ✅ addKarpenterNodePool - SUCCESS
2. Testing addKarpenterNodePoolWithDisruption...
   ✅ addKarpenterNodePoolWithDisruption - SUCCESS
3. Testing addKarpenterNodePoolWithScheduling...
   ✅ addKarpenterNodePoolWithScheduling - SUCCESS
4. Testing addKarpenterEC2NodeClass...
   ✅ addKarpenterEC2NodeClass - SUCCESS
5. Testing addKarpenterNodeClaim...
   ✅ addKarpenterNodeClaim - SUCCESS

📦 Generating Helm chart...
   ✅ Chart generation - SUCCESS
```

**Helm validation results:**

```bash
==> Linting charts/karpenter-test-v272
[INFO] Chart.yaml: icon is recommended
1 chart(s) linted, 0 chart(s) failed

# Generated 5 Karpenter resources successfully:
# - 3 NodePools (basic, disruption, scheduling)
# - 1 EC2NodeClass  
# - 1 NodeClaim
```

## Version Compatibility (v2.7.1+)

Timonel automatically handles Karpenter API version compatibility:

```typescript
import { KarpenterVersionUtils } from 'timonel';

// Check version compatibility
const isV1Compatible = KarpenterVersionUtils.isKarpenterV1Compatible(); // true
const nodePoolVersion = KarpenterVersionUtils.getNodePoolApiVersion(); // 'karpenter.sh/v1'
const nodeClaimVersion = KarpenterVersionUtils.getNodeClaimApiVersion(); // 'karpenter.sh/v1'
```

## Validation Utilities (v2.7.1+)

New validation functions for Karpenter configurations:

```typescript
import { 
  isValidDisruptionBudget, 
  isValidKubernetesDuration, 
  DEFAULT_TERMINATION_GRACE_PERIOD 
} from 'timonel';

// Validate disruption budget format
const validBudget = isValidDisruptionBudget({ nodes: '20%' }); // true
const invalidBudget = isValidDisruptionBudget({ nodes: 'invalid' }); // false

// Validate Kubernetes duration format
const validDuration = isValidKubernetesDuration('30s'); // true
const validCombined = isValidKubernetesDuration('1h30m45s'); // true
const invalidDuration = isValidKubernetesDuration('invalid'); // false

// Default termination grace period
console.log(DEFAULT_TERMINATION_GRACE_PERIOD); // '30s'
```

## Error Handling and Validation (v2.7.1+)

The new helper methods include comprehensive validation with descriptive error messages:

```typescript
// Automatic validation in scheduling helper
try {
  rutter.addKarpenterNodePoolWithScheduling({
    name: 'gpu-workloads',
    nodeClassRef: {
      apiVersion: 'karpenter.k8s.aws/v1beta1',
      kind: 'EC2NodeClass',
      name: 'gpu-nodeclass'
    },
    terminationGracePeriod: 'invalid-format', // This will throw an error
  });
} catch (error) {
  console.error(error.message); 
  // "Invalid terminationGracePeriod format: "invalid-format". Use Kubernetes duration format (e.g., "30s", "1m30s", "1h")"
}

// Manual validation before configuration
const budget = { nodes: '20%', schedule: '0 9 * * 1-5', duration: '8h' };
if (!isValidDisruptionBudget(budget)) {
  throw new Error(`Invalid disruption budget format: ${JSON.stringify(budget)}`);
}

const gracePeriod = '1h30m';
if (!isValidKubernetesDuration(gracePeriod)) {
  throw new Error(`Invalid duration format: ${gracePeriod}`);
}

// Use validated values
rutter.addKarpenterNodePoolWithScheduling({
  name: 'validated-pool',
  nodeClassRef: {
    apiVersion: 'karpenter.k8s.aws/v1beta1',
    kind: 'EC2NodeClass',
    name: 'default'
  },
  terminationGracePeriod: gracePeriod, // Validated duration
});
```

## addKarpenterNodePool

Creates a Karpenter NodePool for defining node provisioning requirements.

```typescript
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel/lib/helm';

const rutter = new Rutter({
  meta: { name: 'karpenter-example', version: '1.0.0' },
  defaultValues: {
    cluster: { name: 'my-eks-cluster' },
    karpenter: {
      nodePool: {
        name: 'default',
        limits: {
          cpu: '1000',
          memory: '1000Gi'
        }
      }
    }
  }
});

// Basic NodePool
rutter.addKarpenterNodePool({
  name: valuesRef('karpenter.nodePool.name'),
  template: {
    metadata: {
      labels: {
        'node-type': 'general-purpose'
      },
      annotations: {
        'example.com/team': 'platform'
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
          values: ['spot', 'on-demand']
        },
        {
          key: 'node.kubernetes.io/instance-type',
          operator: 'In',
          values: ['m5.large', 'm5.xlarge', 'm5.2xlarge']
        }
      ],
      nodeClassRef: {
        apiVersion: 'karpenter.k8s.aws/v1beta1',
        kind: 'EC2NodeClass',
        name: 'default'
      },
      taints: [
        {
          key: 'example.com/special-workload',
          value: 'true',
          effect: 'NoSchedule'
        }
      ],
      terminationGracePeriod: '30s'
    }
  },
  limits: {
    cpu: valuesRef('karpenter.nodePool.limits.cpu'),
    memory: valuesRef('karpenter.nodePool.limits.memory')
  },
  disruption: {
    consolidationPolicy: 'WhenEmptyOrUnderutilized',
    consolidateAfter: '30s',
    expireAfter: '24h',
    budgets: [
      { nodes: '10%' },
      { nodes: '0', schedule: '0 9 * * 1-5', duration: '8h' }
    ]
  },
  weight: 50
});

// Spot-optimized NodePool
rutter.addKarpenterNodePool({
  name: 'spot-pool',
  template: {
    spec: {
      requirements: [
        {
          key: 'karpenter.sh/capacity-type',
          operator: 'In',
          values: ['spot']
        },
        {
          key: 'node.kubernetes.io/instance-type',
          operator: 'In',
          values: ['m5.large', 'm5.xlarge', 'c5.large', 'c5.xlarge', 'r5.large', 'r5.xlarge']
        }
      ],
      nodeClassRef: {
        apiVersion: 'karpenter.k8s.aws/v1beta1',
        kind: 'EC2NodeClass',
        name: 'spot-optimized'
      }
    }
  },
  limits: {
    cpu: '500',
    memory: '500Gi'
  },
  disruption: {
    consolidationPolicy: 'WhenEmpty',
    consolidateAfter: '10s'
  }
});
```

## Advanced Disruption Management

Examples using addKarpenterNodePool with disruption configurations.

Creates a Karpenter NodePool with optimized disruption settings for cost efficiency.

```typescript
// Cost-optimized NodePool with advanced disruption settings
rutter.addKarpenterNodePool({
  name: 'cost-optimized',
  nodeClassRef: {
    apiVersion: 'karpenter.k8s.aws/v1beta1',
    kind: 'EC2NodeClass',
    name: 'default'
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
  consolidationPolicy: 'WhenEmptyOrUnderutilized',
  consolidateAfter: '30s',
  expireAfter: '24h',
  disruptionBudgets: [
    { nodes: '20%' },                                    // Allow 20% disruption normally
    { nodes: '0', schedule: '0 9 * * 1-5', duration: '8h' }, // Block during business hours
    { nodes: '50%', schedule: '0 2 * * 6', duration: '4h' }  // Allow more on weekends
  ],
  limits: {
    cpu: '1000',
    memory: '1000Gi'
  },
  weight: 50
});

// Production workload with maintenance windows
rutter.addKarpenterNodePool({
  name: 'production-workloads',
  nodeClassRef: {
    apiVersion: 'karpenter.k8s.aws/v1beta1',
    kind: 'EC2NodeClass',
    name: 'production'
  },
  requirements: [
    {
      key: 'karpenter.sh/capacity-type',
      operator: 'In',
      values: ['on-demand']
    }
  ],
  consolidationPolicy: 'WhenEmpty',
  consolidateAfter: '60s',
  expireAfter: '168h', // 1 week
  disruptionBudgets: [
    { nodes: '0', schedule: '0 9 * * 1-5', duration: '8h' }, // No disruption during business hours
    { nodes: '10%' }                                          // Allow 10% disruption otherwise
  ],
  weight: 100
});
```

## Advanced NodePool Examples

Examples using the standard addKarpenterNodePool with advanced configurations.

```typescript
// GPU workloads with specialized scheduling
rutter.addKarpenterNodePool({
  name: 'gpu-workloads',
  nodeClassRef: {
    apiVersion: 'karpenter.k8s.aws/v1beta1',
    kind: 'EC2NodeClass',
    name: 'gpu-nodeclass'
  },
  requirements: [
    {
      key: 'node.kubernetes.io/instance-type',
      operator: 'In',
      values: ['g4dn.xlarge', 'g4dn.2xlarge', 'g4dn.4xlarge']
    },
    {
      key: 'karpenter.sh/capacity-type',
      operator: 'In',
      values: ['on-demand']
    }
  ],
  taints: [
    { key: 'nvidia.com/gpu', effect: 'NoSchedule' },
    { key: 'workload-type', value: 'gpu-intensive', effect: 'NoSchedule' }
  ],
  startupTaints: [
    { key: 'node.kubernetes.io/not-ready', effect: 'NoSchedule' }
  ],
  terminationGracePeriod: '60s',
  weight: 100,
  limits: {
    cpu: '500',
    memory: '500Gi'
  }
});

// Database workloads with memory optimization
rutter.addKarpenterNodePool({
  name: 'database-workloads',
  nodeClassRef: {
    apiVersion: 'karpenter.k8s.aws/v1beta1',
    kind: 'EC2NodeClass',
    name: 'memory-optimized'
  },
  requirements: [
    {
      key: 'karpenter.k8s.aws/instance-category',
      operator: 'In',
      values: ['r', 'x']
    },
    {
      key: 'karpenter.k8s.aws/instance-memory',
      operator: 'Gt',
      values: ['32768'] // > 32GB
    }
  ],
  taints: [
    { key: 'workload-type', value: 'database', effect: 'NoSchedule' }
  ],
  terminationGracePeriod: '120s',
  weight: 80
});

// Batch processing with burstable instances
rutter.addKarpenterNodePool({
  name: 'batch-processing',
  nodeClassRef: {
    apiVersion: 'karpenter.k8s.aws/v1beta1',
    kind: 'EC2NodeClass',
    name: 'batch-optimized'
  },
  requirements: [
    {
      key: 'karpenter.k8s.aws/instance-category',
      operator: 'In',
      values: ['c', 'm']
    },
    {
      key: 'karpenter.sh/capacity-type',
      operator: 'In',
      values: ['spot']
    }
  ],
  taints: [
    { key: 'workload-type', value: 'batch', effect: 'NoSchedule' }
  ],
  terminationGracePeriod: '30s',
  weight: 20
});
```

## addKarpenterNodeClaim

Creates a Karpenter NodeClaim for immediate node provisioning.

```typescript
// Immediate node provisioning
rutter.addKarpenterNodeClaim({
  name: 'urgent-workload-node',
  nodeClassRef: {
    apiVersion: 'karpenter.k8s.aws/v1beta1',
    kind: 'EC2NodeClass',
    name: 'high-performance'
  },
  requirements: [
    {
      key: 'node.kubernetes.io/instance-type',
      operator: 'In',
      values: ['c5.4xlarge', 'c5.9xlarge']
    },
    {
      key: 'karpenter.sh/capacity-type',
      operator: 'In',
      values: ['on-demand']
    }
  ],
  taints: [
    {
      key: 'workload-type',
      value: 'compute-intensive',
      effect: 'NoSchedule'
    }
  ]
});
```

## addKarpenterEC2NodeClass

Creates a Karpenter EC2NodeClass for AWS-specific node configuration.

```typescript
// Basic EC2NodeClass
rutter.addKarpenterEC2NodeClass({
  name: 'default',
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
  instanceStorePolicy: 'RAID0',
  userData: `#!/bin/bash
/etc/eks/bootstrap.sh ${valuesRef('cluster.name')}
echo 'net.core.somaxconn = 65535' >> /etc/sysctl.conf
sysctl -p`
});

// Advanced EC2NodeClass with custom configuration
rutter.addKarpenterEC2NodeClass({
  name: 'high-performance',
  amiFamily: 'AL2',
  amiSelectorTerms: [
    {
      tags: {
        'Name': 'custom-eks-node-*',
        'Environment': 'production'
      }
    }
  ],
  subnetSelectorTerms: [
    {
      tags: {
        'karpenter.sh/discovery': valuesRef('cluster.name'),
        'Type': 'Private'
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
  instanceStorePolicy: 'RAID0',
  userData: `#!/bin/bash
/etc/eks/bootstrap.sh ${valuesRef('cluster.name')} --container-runtime containerd
# Custom optimizations
echo 'vm.max_map_count = 262144' >> /etc/sysctl.conf
echo 'fs.file-max = 2097152' >> /etc/sysctl.conf
sysctl -p
# Install additional tools
yum update -y
yum install -y htop iotop`,
  blockDeviceMappings: [
    {
      deviceName: '/dev/xvda',
      ebs: {
        volumeSize: '100Gi',
        volumeType: 'gp3',
        iops: 3000,
        throughput: 125,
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
  },
  tags: {
    'Team': 'platform',
    'Environment': 'production',
    'ManagedBy': 'karpenter'
  }
});

// Spot-optimized EC2NodeClass
rutter.addKarpenterEC2NodeClass({
  name: 'spot-optimized',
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
  instanceStorePolicy: 'NVME',
  userData: `#!/bin/bash
/etc/eks/bootstrap.sh ${valuesRef('cluster.name')}
# Spot instance optimizations
echo 'Configuring for spot instances...'`,
  blockDeviceMappings: [
    {
      deviceName: '/dev/xvda',
      ebs: {
        volumeSize: '50Gi',
        volumeType: 'gp3',
        encrypted: true,
        deleteOnTermination: true
      }
    }
  ]
});
```

## Generated YAML Examples

### NodePool with Disruption Budgets

```yaml
apiVersion: karpenter.sh/v1
kind: NodePool
metadata:
  name: "{{ .Values.karpenter.nodePool.name }}"
spec:
  template:
    metadata:
      labels:
        node-type: general-purpose
      annotations:
        example.com/team: platform
    spec:
      requirements:
        - key: kubernetes.io/arch
          operator: In
          values: ["amd64"]
        - key: karpenter.sh/capacity-type
          operator: In
          values: ["spot", "on-demand"]
        - key: node.kubernetes.io/instance-type
          operator: In
          values: ["m5.large", "m5.xlarge", "m5.2xlarge"]
      nodeClassRef:
        apiVersion: karpenter.k8s.aws/v1beta1
        kind: EC2NodeClass
        name: default
      taints:
        - key: example.com/special-workload
          value: "true"
          effect: NoSchedule
      terminationGracePeriod: 30s
  limits:
    cpu: "{{ .Values.karpenter.nodePool.limits.cpu }}"
    memory: "{{ .Values.karpenter.nodePool.limits.memory }}"
  disruption:
    consolidationPolicy: WhenEmptyOrUnderutilized
    consolidateAfter: 30s
    expireAfter: 24h
    budgets:
      - nodes: "10%"
      - nodes: "0"
        schedule: "0 9 * * 1-5"
        duration: 8h
  weight: 50
```

### NodePool with Scheduling Constraints

```yaml
apiVersion: karpenter.sh/v1
kind: NodePool
metadata:
  name: gpu-workloads
spec:
  template:
    spec:
      requirements:
        - key: node.kubernetes.io/instance-type
          operator: In
          values: ["g4dn.xlarge", "g4dn.2xlarge", "g4dn.4xlarge"]
        - key: karpenter.sh/capacity-type
          operator: In
          values: ["on-demand"]
      nodeClassRef:
        apiVersion: karpenter.k8s.aws/v1beta1
        kind: EC2NodeClass
        name: gpu-nodeclass
      taints:
        - key: nvidia.com/gpu
          effect: NoSchedule
        - key: workload-type
          value: gpu-intensive
          effect: NoSchedule
      startupTaints:
        - key: node.kubernetes.io/not-ready
          effect: NoSchedule
      terminationGracePeriod: 60s
  limits:
    cpu: "500"
    memory: 500Gi
  weight: 100
```

### EC2NodeClass

```yaml
apiVersion: karpenter.k8s.aws/v1beta1
kind: EC2NodeClass
metadata:
  name: default
spec:
  amiFamily: AL2
  subnetSelectorTerms:
    - tags:
        karpenter.sh/discovery: "{{ .Values.cluster.name }}"
  securityGroupSelectorTerms:
    - tags:
        karpenter.sh/discovery: "{{ .Values.cluster.name }}"
  instanceStorePolicy: RAID0
  userData: |
    #!/bin/bash
    /etc/eks/bootstrap.sh {{ .Values.cluster.name }}
    echo 'net.core.somaxconn = 65535' >> /etc/sysctl.conf
    sysctl -p
```

## Common Requirements

```typescript
// Architecture
{
  key: 'kubernetes.io/arch',
  operator: 'In',
  values: ['amd64', 'arm64']
}

// Capacity Type
{
  key: 'karpenter.sh/capacity-type',
  operator: 'In',
  values: ['spot', 'on-demand']
}

// Instance Types
{
  key: 'node.kubernetes.io/instance-type',
  operator: 'In',
  values: ['m5.large', 'm5.xlarge', 'c5.large']
}

// Instance Categories
{
  key: 'karpenter.k8s.aws/instance-category',
  operator: 'In',
  values: ['c', 'm', 'r']
}

// Instance Generations
{
  key: 'karpenter.k8s.aws/instance-generation',
  operator: 'Gt',
  values: ['3']
}

// Zones
{
  key: 'topology.kubernetes.io/zone',
  operator: 'In',
  values: ['us-west-2a', 'us-west-2b']
}
```

## Disruption Policies

```typescript
disruption: {
  // Consolidation
  consolidationPolicy: 'WhenEmpty',        // WhenEmpty, WhenEmptyOrUnderutilized
  consolidateAfter: '30s',                 // Time to wait before consolidation
  
  // Expiration
  expireAfter: '24h',                      // Node lifetime limit
  
  // Disruption Budgets (New in v2.7.1)
  budgets: [
    { nodes: '10%' },                                    // Allow 10% disruption normally
    { nodes: '0', schedule: '0 9 * * 1-5', duration: '8h' }, // Block during business hours
    { nodes: '50%', schedule: '0 2 * * 6', duration: '4h' }  // Allow more on weekends
  ]
}
```

### Disruption Budget Examples

```typescript
// Maintenance window budget - prevent disruptions during business hours
budgets: [
  { nodes: '0', schedule: '0 9 * * 1-5', duration: '8h' }  // 9 AM Monday-Friday for 8 hours
]

// Weekend-only disruptions
budgets: [
  { nodes: '50%', schedule: '0 0 * * 6', duration: '48h' }, // Saturday midnight for 48 hours
  { nodes: '0' }                                             // Block all other times
]

// Gradual rollout budget
budgets: [
  { nodes: '1', schedule: '0 2 * * *', duration: '2h' },    // 1 node at 2 AM daily for 2 hours
  { nodes: '3', schedule: '0 4 * * *', duration: '4h' },    // 3 nodes at 4 AM daily for 4 hours
  { nodes: '10%' }                                           // 10% otherwise
]

// Production-safe budget
budgets: [
  { nodes: '20%' },                                          // Allow 20% normally
  { nodes: '5', schedule: '@daily', duration: '10m' }       // Max 5 nodes daily for 10 minutes
]
```

### Scheduling Features (New in v2.7.1)

```typescript
template: {
  spec: {
    // Termination grace period
    terminationGracePeriod: '60s',
    
    // Regular taints
    taints: [
      { key: 'nvidia.com/gpu', effect: 'NoSchedule' },
      { key: 'workload-type', value: 'gpu-intensive', effect: 'NoSchedule' }
    ],
    
    // Startup taints (applied during node initialization)
    startupTaints: [
      { key: 'node.kubernetes.io/not-ready', effect: 'NoSchedule' }
    ]
  }
},

// NodePool weight for scheduling priority
weight: 100  // Higher weight = higher priority
```

## Best Practices

1. **Use multiple NodePools** for different workload types
2. **Set appropriate limits** to control costs
3. **Use spot instances** for fault-tolerant workloads
4. **Configure proper taints/tolerations** for workload isolation
5. **Monitor node utilization** and adjust requirements
6. **Use subnet/security group selectors** for network control
7. **Test disruption policies** in non-production first
8. **Tag resources** for cost allocation and management
9. **Use disruption budgets** to control maintenance windows (v2.7.1+)
10. **Set termination grace periods** appropriately for workload shutdown time (v2.7.1+)
11. **Use NodePool weights** to prioritize certain node types (v2.7.1+)
12. **Configure startup taints** for node initialization requirements (v2.7.1+)
13. **Validate configurations** using built-in validation functions (v2.7.1+)
14. **Handle errors gracefully** with try-catch blocks for validation (v2.7.1+)

### New Helper Usage Guidelines (v2.7.1+)

- **Use `addKarpenterNodePoolWithDisruption()`** for cost-optimized workloads that can tolerate controlled disruptions
- **Use `addKarpenterNodePoolWithScheduling()`** for specialized workloads requiring specific node configurations
- **Combine both approaches** by using the base `addKarpenterNodePool()` with full configuration control
- **Always validate inputs** using `isValidDisruptionBudget()` and `isValidKubernetesDuration()` before applying configurations
- **Use version compatibility helpers** when targeting specific Karpenter versions

### Validation Best Practices (v2.7.1+)

- **Pre-validate disruption budgets** before creating NodePools to catch configuration errors early
- **Use descriptive error messages** from validation functions to guide troubleshooting
- **Test duration formats** with `isValidKubernetesDuration()` before applying termination grace periods
- **Leverage automatic validation** in helper methods for built-in error checking
- **Handle validation errors gracefully** with proper error handling and user feedback

### Disruption Budget Best Practices

- **Start conservative** with low disruption percentages
- **Use maintenance windows** to prevent disruptions during critical hours
- **Test budget configurations** in development environments first
- **Monitor disruption events** and adjust budgets based on workload tolerance
- **Consider workload dependencies** when setting budget schedules
- **Validate budget formats** using `isValidDisruptionBudget()` before deployment

## Prerequisites

1. Karpenter installed in EKS cluster
2. Proper IAM roles and policies configured
3. Subnets and security groups tagged for discovery
4. Node termination handler (optional but recommended)

## Monitoring

```bash
# Check NodePool status
kubectl get nodepools

# Check provisioned nodes
kubectl get nodes -l karpenter.sh/nodepool

# View Karpenter logs
kubectl logs -n karpenter deployment/karpenter

# Check node claims
kubectl get nodeclaims
```
