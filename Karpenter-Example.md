# Karpenter Example

Create Karpenter resources for automatic node provisioning and scaling on AWS EKS.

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
      ]
    }
  },
  limits: {
    cpu: valuesRef('karpenter.nodePool.limits.cpu'),
    memory: valuesRef('karpenter.nodePool.limits.memory')
  },
  disruption: {
    consolidationPolicy: 'WhenUnderutilized',
    consolidateAfter: '30s',
    expireAfter: '30m'
  }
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

### NodePool
```yaml
apiVersion: karpenter.sh/v1beta1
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
  limits:
    cpu: "{{ .Values.karpenter.nodePool.limits.cpu }}"
    memory: "{{ .Values.karpenter.nodePool.limits.memory }}"
  disruption:
    consolidationPolicy: WhenUnderutilized
    consolidateAfter: 30s
    expireAfter: 30m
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
  consolidationPolicy: 'WhenEmpty',        // WhenEmpty, WhenUnderutilized
  consolidateAfter: '30s',                 // Time to wait before consolidation
  
  // Expiration
  expireAfter: '30m',                      // Node lifetime limit
  
  // Drift
  // Automatically applied when NodeClass changes
}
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
