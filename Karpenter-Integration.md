# Karpenter Integration

Comprehensive guide for using Timonel's Karpenter helpers to implement intelligent node provisioning and autoscaling on Amazon EKS.

## Table of Contents

- [Overview](#overview)
- [Prerequisites](#prerequisites)
- [NodePool Management](#nodepool-management)
- [NodeClass Configuration](#nodeclass-configuration)
- [NodeClaim Provisioning](#nodeclaim-provisioning)
- [Advanced Scheduling](#advanced-scheduling)
- [Disruption Policies](#disruption-policies)
- [Complete Examples](#complete-examples)
- [Best Practices](#best-practices)
- [Troubleshooting](#troubleshooting)

---

## Overview

Karpenter is a Kubernetes cluster autoscaler that provisions nodes based on workload requirements. Timonel provides type-safe helpers for:

- **NodePools** - Define compute requirements and lifecycle policies
- **NodeClasses** - Configure AWS-specific node settings
- **NodeClaims** - Request individual nodes with specific requirements
- **Scheduling** - Advanced placement and affinity rules
- **Disruption** - Control when and how nodes are replaced

### Key Benefits

- **Just-in-time provisioning** - Nodes created only when needed
- **Right-sizing** - Optimal instance types for workloads
- **Cost optimization** - Automatic consolidation and spot instances
- **Fast scaling** - Sub-minute node provisioning
- **Workload-aware** - Considers pod requirements and constraints

---

## Prerequisites

### EKS Cluster Setup

```bash
# Create EKS cluster with Karpenter support
eksctl create cluster \
  --name karpenter-demo \
  --region us-west-2 \
  --version 1.28 \
  --with-oidc \
  --managed

# Create Karpenter IAM resources
eksctl create iamserviceaccount \
  --cluster karpenter-demo \
  --name karpenter \
  --namespace karpenter \
  --attach-policy-arn arn:aws:iam::aws:policy/AmazonEKSWorkerNodePolicy \
  --attach-policy-arn arn:aws:iam::aws:policy/AmazonEKS_CNI_Policy \
  --attach-policy-arn arn:aws:iam::aws:policy/AmazonEC2ContainerRegistryReadOnly \
  --approve
```

### Install Karpenter

```bash
# Add Karpenter Helm repository
helm repo add karpenter oci://public.ecr.aws/karpenter
helm repo update

# Install Karpenter
helm upgrade --install karpenter karpenter/karpenter \
  --version 0.32.0 \
  --namespace karpenter \
  --create-namespace \
  --set settings.aws.clusterName=karpenter-demo \
  --set settings.aws.defaultInstanceProfile=KarpenterNodeInstanceProfile \
  --set settings.aws.interruptionQueueName=karpenter-demo \
  --wait
```

---

## NodePool Management

### Basic NodePool

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'karpenter-demo', version: '1.0.0' },
});

// General-purpose NodePool
rutter.addKarpenterNodePool({
  name: 'general-purpose',
  
  // Instance requirements
  requirements: [
    { key: 'eks.amazonaws.com/instance-category', operator: 'In', values: ['c', 'm', 'r'] },
    { key: 'eks.amazonaws.com/instance-generation', operator: 'Gt', values: ['3'] },
    { key: 'kubernetes.io/arch', operator: 'In', values: ['amd64'] },
    { key: 'karpenter.sh/capacity-type', operator: 'In', values: ['spot', 'on-demand'] },
  ],
  
  // Resource limits
  limits: {
    cpu: '1000',
    memory: '1000Gi',
  },
  
  // Node configuration reference
  nodeClassRef: {
    name: 'default',
  },
  
  // Disruption settings
  disruption: {
    consolidationPolicy: 'WhenEmptyOrUnderutilized',
    consolidateAfter: '30s',
    expireAfter: '2160h', // 90 days
  },
});
```

### Specialized NodePools

```typescript
// Compute-optimized for CPU-intensive workloads
rutter.addKarpenterNodePool({
  name: 'compute-optimized',
  
  requirements: [
    { key: 'eks.amazonaws.com/instance-category', operator: 'In', values: ['c'] },
    { key: 'eks.amazonaws.com/instance-generation', operator: 'Gte', values: ['5'] },
    { key: 'node.kubernetes.io/instance-type', operator: 'In', values: ['c5.large', 'c5.xlarge', 'c5.2xlarge'] },
  ],
  
  limits: { cpu: '500' },
  nodeClassRef: { name: 'compute-optimized' },
  
  // Taints for dedicated workloads
  taints: [{
    key: 'workload-type',
    value: 'compute-intensive',
    effect: 'NoSchedule',
  }],
  
  labels: {
    'node-type': 'compute-optimized',
    'cost-optimization': 'enabled',
  },
});

// Memory-optimized for data processing
rutter.addKarpenterNodePool({
  name: 'memory-optimized',
  
  requirements: [
    { key: 'eks.amazonaws.com/instance-category', operator: 'In', values: ['r', 'x'] },
    { key: 'eks.amazonaws.com/instance-size', operator: 'In', values: ['large', 'xlarge', '2xlarge'] },
  ],
  
  limits: { memory: '2000Gi' },
  nodeClassRef: { name: 'memory-optimized' },
  
  disruption: {
    consolidationPolicy: 'WhenEmpty', // More conservative for stateful workloads
    expireAfter: '720h', // 30 days
  },
});

// GPU nodes for ML workloads
rutter.addKarpenterNodePool({
  name: 'gpu-nodes',
  
  requirements: [
    { key: 'eks.amazonaws.com/instance-category', operator: 'In', values: ['p', 'g'] },
    { key: 'eks.amazonaws.com/instance-generation', operator: 'Gte', values: ['3'] },
  ],
  
  limits: { 'nvidia.com/gpu': '10' },
  nodeClassRef: { name: 'gpu-enabled' },
  
  taints: [{
    key: 'nvidia.com/gpu',
    value: 'true',
    effect: 'NoSchedule',
  }],
});
```

---

## NodeClass Configuration

### Basic EC2 NodeClass

```typescript
// Default NodeClass for general workloads
rutter.addKarpenterEC2NodeClass({
  name: 'default',
  
  // AMI configuration
  amiFamily: 'AL2023', // Amazon Linux 2023
  
  // Networking
  subnetSelectorTerms: [{
    tags: { 'karpenter.sh/discovery': 'karpenter-demo' },
  }],
  securityGroupSelectorTerms: [{
    tags: { 'karpenter.sh/discovery': 'karpenter-demo' },
  }],
  
  // IAM
  role: 'KarpenterNodeInstanceProfile',
  
  // Instance configuration
  instanceStorePolicy: 'RAID0', // Combine instance store volumes
  
  // Metadata service
  metadataOptions: {
    httpEndpoint: 'enabled',
    httpProtocolIPv6: 'disabled',
    httpPutResponseHopLimit: 2,
    httpTokens: 'required', // IMDSv2 only
  },
  
  // Tagging
  tags: {
    Environment: 'production',
    ManagedBy: 'karpenter',
    Team: 'platform',
  },
});
```

### Advanced NodeClass Configurations

```typescript
// Compute-optimized with custom storage
rutter.addKarpenterEC2NodeClass({
  name: 'compute-optimized',
  amiFamily: 'AL2023',
  
  // Custom block device mappings
  blockDeviceMappings: [{
    deviceName: '/dev/xvda',
    ebs: {
      volumeSize: '100Gi',
      volumeType: 'gp3',
      iops: 3000,
      throughput: 125,
      encrypted: true,
      deleteOnTermination: true,
    },
  }],
  
  // Custom user data for initialization
  userData: `#!/bin/bash
/etc/eks/bootstrap.sh karpenter-demo
# Install additional tools
yum update -y
yum install -y htop iotop`,
  
  subnetSelectorTerms: [{
    tags: { 'karpenter.sh/discovery': 'karpenter-demo' },
  }],
  securityGroupSelectorTerms: [{
    tags: { 'karpenter.sh/discovery': 'karpenter-demo' },
  }],
  
  role: 'KarpenterNodeInstanceProfile',
  
  tags: {
    NodeType: 'compute-optimized',
    Environment: 'production',
  },
});

// GPU-enabled NodeClass
rutter.addKarpenterEC2NodeClass({
  name: 'gpu-enabled',
  amiFamily: 'AL2', // AL2 for GPU support
  
  // Larger root volume for GPU workloads
  blockDeviceMappings: [{
    deviceName: '/dev/xvda',
    ebs: {
      volumeSize: '200Gi',
      volumeType: 'gp3',
      encrypted: true,
    },
  }],
  
  // GPU-specific user data
  userData: `#!/bin/bash
/etc/eks/bootstrap.sh karpenter-demo
# Install NVIDIA drivers
amazon-linux-extras install -y nvidia-driver-latest-dkms
systemctl enable nvidia-persistenced`,
  
  subnetSelectorTerms: [{
    tags: { 'karpenter.sh/discovery': 'karpenter-demo' },
  }],
  securityGroupSelectorTerms: [{
    tags: { 'karpenter.sh/discovery': 'karpenter-demo' },
  }],
  
  role: 'KarpenterGPUNodeInstanceProfile',
  
  tags: {
    NodeType: 'gpu-enabled',
    GPUType: 'nvidia',
  },
});
```

---

## NodeClaim Provisioning

### Individual Node Requests

```typescript
// High-memory node for specific workload
rutter.addKarpenterNodeClaim({
  name: 'high-memory-node',
  
  requirements: [
    { key: 'eks.amazonaws.com/instance-category', operator: 'In', values: ['r'] },
    { key: 'eks.amazonaws.com/instance-cpu', operator: 'In', values: ['16', '32'] },
    { key: 'eks.amazonaws.com/instance-memory', operator: 'Gt', values: ['128000'] },
  ],
  
  nodeClassRef: { name: 'memory-optimized' },
  
  // Lifecycle management
  expireAfter: '24h', // Node expires after 24 hours
  terminationGracePeriod: '30s',
  
  // Startup taints (removed after node is ready)
  startupTaints: [{
    key: 'node.kubernetes.io/not-ready',
    effect: 'NoSchedule',
  }],
  
  labels: {
    'workload': 'data-processing',
    'temporary': 'true',
  },
});

// Dedicated node for critical workload
rutter.addKarpenterNodeClaim({
  name: 'critical-workload-node',
  
  requirements: [
    { key: 'node.kubernetes.io/instance-type', operator: 'In', values: ['m5.2xlarge'] },
    { key: 'karpenter.sh/capacity-type', operator: 'In', values: ['on-demand'] }, // No spot
  ],
  
  nodeClassRef: { name: 'default' },
  
  // Permanent taints for dedicated use
  taints: [{
    key: 'dedicated',
    value: 'critical-workload',
    effect: 'NoSchedule',
  }],
  
  expireAfter: '168h', // 7 days
});
```

---

## Advanced Scheduling

### Topology Spread and Affinity

```typescript
// Multi-zone scheduling configuration
const schedulingConfig = rutter.addKarpenterScheduling({
  name: 'zone-spread-scheduling',
  
  // Spread pods across availability zones
  topologySpreadConstraints: [{
    maxSkew: 1,
    topologyKey: 'topology.kubernetes.io/zone',
    whenUnsatisfiable: 'DoNotSchedule',
    labelSelector: {
      matchLabels: { app: 'web-frontend' },
    },
  }],
  
  // Node affinity for instance types
  nodeAffinity: {
    requiredDuringSchedulingIgnoredDuringExecution: {
      nodeSelectorTerms: [{
        matchExpressions: [{
          key: 'eks.amazonaws.com/instance-category',
          operator: 'In',
          values: ['c', 'm'],
        }],
      }],
    },
    preferredDuringSchedulingIgnoredDuringExecution: [{
      weight: 100,
      preference: {
        matchExpressions: [{
          key: 'eks.amazonaws.com/instance-generation',
          operator: 'Gt',
          values: ['4'],
        }],
      },
    }],
  },
  
  // Tolerations for tainted nodes
  tolerations: [{
    key: 'workload-type',
    operator: 'Equal',
    value: 'compute-intensive',
    effect: 'NoSchedule',
  }],
  
  // Priority and scheduler
  priorityClassName: 'high-priority',
  schedulerName: 'default-scheduler',
});

// Use scheduling config in deployment
rutter.addDeployment({
  name: 'web-frontend',
  image: 'nginx:1.21',
  replicas: 6,
  
  // Apply scheduling configuration
  ...schedulingConfig,
  
  resources: {
    requests: { cpu: '100m', memory: '128Mi' },
    limits: { cpu: '500m', memory: '512Mi' },
  },
});
```

---

## Disruption Policies

### Advanced Disruption Configuration

```typescript
// Business hours disruption policy
const disruptionConfig = rutter.createKarpenterDisruption({
  consolidationPolicy: 'WhenEmptyOrUnderutilized',
  consolidateAfter: '30s',
  expireAfter: '2160h', // 90 days
  
  // Disruption budgets
  budgets: [{
    // No disruption during business hours
    schedule: '0 9 * * mon-fri', // 9 AM Monday-Friday
    duration: '8h', // 8-hour window
    nodes: '0', // No nodes can be disrupted
    reasons: ['Underutilized', 'Empty'],
  }, {
    // Limited disruption during off-hours
    schedule: '0 18 * * mon-fri', // 6 PM Monday-Friday
    duration: '14h', // Until next business day
    nodes: '50%', // Up to 50% of nodes
    reasons: ['Underutilized', 'Empty', 'Expired'],
  }, {
    // Weekend maintenance window
    schedule: '0 2 * * sat', // 2 AM Saturday
    duration: '4h', // 4-hour window
    nodes: '100%', // All nodes can be disrupted
    reasons: ['Underutilized', 'Empty', 'Expired', 'Drifted'],
  }],
});

// Apply to NodePool
rutter.addKarpenterNodePool({
  name: 'production-workloads',
  
  requirements: [
    { key: 'eks.amazonaws.com/instance-category', operator: 'In', values: ['c', 'm'] },
    { key: 'karpenter.sh/capacity-type', operator: 'In', values: ['on-demand'] },
  ],
  
  limits: { cpu: '2000' },
  nodeClassRef: { name: 'default' },
  
  // Use advanced disruption policy
  disruption: disruptionConfig,
});
```

---

## Complete Examples

### Multi-Tier Application with Karpenter

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'multi-tier-app', version: '1.0.0' },
  defaultValues: {
    cluster: { name: 'production-cluster' },
    environment: 'production',
  },
});

// 1. General-purpose NodePool for web tier
rutter.addKarpenterNodePool({
  name: 'web-tier',
  
  requirements: [
    { key: 'eks.amazonaws.com/instance-category', operator: 'In', values: ['t', 'c', 'm'] },
    { key: 'eks.amazonaws.com/instance-size', operator: 'In', values: ['medium', 'large', 'xlarge'] },
    { key: 'karpenter.sh/capacity-type', operator: 'In', values: ['spot', 'on-demand'] },
  ],
  
  limits: { cpu: '500' },
  nodeClassRef: { name: 'web-optimized' },
  
  disruption: {
    consolidationPolicy: 'WhenEmptyOrUnderutilized',
    consolidateAfter: '15s', // Fast consolidation for web tier
  },
  
  labels: { tier: 'web' },
});

// 2. Memory-optimized NodePool for application tier
rutter.addKarpenterNodePool({
  name: 'app-tier',
  
  requirements: [
    { key: 'eks.amazonaws.com/instance-category', operator: 'In', values: ['m', 'r'] },
    { key: 'eks.amazonaws.com/instance-memory', operator: 'Gt', values: ['8000'] },
  ],
  
  limits: { memory: '1000Gi' },
  nodeClassRef: { name: 'app-optimized' },
  
  taints: [{
    key: 'tier',
    value: 'application',
    effect: 'NoSchedule',
  }],
  
  labels: { tier: 'application' },
});

// 3. Storage-optimized NodePool for database tier
rutter.addKarpenterNodePool({
  name: 'database-tier',
  
  requirements: [
    { key: 'eks.amazonaws.com/instance-category', operator: 'In', values: ['i', 'r'] },
    { key: 'karpenter.sh/capacity-type', operator: 'In', values: ['on-demand'] }, // No spot for databases
  ],
  
  limits: { cpu: '200' },
  nodeClassRef: { name: 'storage-optimized' },
  
  disruption: {
    consolidationPolicy: 'WhenEmpty', // Conservative for databases
    expireAfter: '720h', // 30 days
  },
  
  taints: [{
    key: 'tier',
    value: 'database',
    effect: 'NoSchedule',
  }],
  
  labels: { tier: 'database' },
});

// 4. NodeClasses for each tier
rutter.addKarpenterEC2NodeClass({
  name: 'web-optimized',
  amiFamily: 'AL2023',
  
  subnetSelectorTerms: [{ tags: { 'karpenter.sh/discovery': '{{ .Values.cluster.name }}' } }],
  securityGroupSelectorTerms: [{ tags: { 'karpenter.sh/discovery': '{{ .Values.cluster.name }}' } }],
  
  role: 'KarpenterNodeInstanceProfile',
  
  blockDeviceMappings: [{
    deviceName: '/dev/xvda',
    ebs: {
      volumeSize: '50Gi',
      volumeType: 'gp3',
      encrypted: true,
    },
  }],
  
  tags: { Tier: 'web', Environment: '{{ .Values.environment }}' },
});

rutter.addKarpenterEC2NodeClass({
  name: 'app-optimized',
  amiFamily: 'AL2023',
  
  subnetSelectorTerms: [{ tags: { 'karpenter.sh/discovery': '{{ .Values.cluster.name }}' } }],
  securityGroupSelectorTerms: [{ tags: { 'karpenter.sh/discovery': '{{ .Values.cluster.name }}' } }],
  
  role: 'KarpenterNodeInstanceProfile',
  
  blockDeviceMappings: [{
    deviceName: '/dev/xvda',
    ebs: {
      volumeSize: '100Gi',
      volumeType: 'gp3',
      iops: 3000,
      encrypted: true,
    },
  }],
  
  tags: { Tier: 'application', Environment: '{{ .Values.environment }}' },
});

rutter.addKarpenterEC2NodeClass({
  name: 'storage-optimized',
  amiFamily: 'AL2023',
  instanceStorePolicy: 'RAID0',
  
  subnetSelectorTerms: [{ tags: { 'karpenter.sh/discovery': '{{ .Values.cluster.name }}' } }],
  securityGroupSelectorTerms: [{ tags: { 'karpenter.sh/discovery': '{{ .Values.cluster.name }}' } }],
  
  role: 'KarpenterNodeInstanceProfile',
  
  blockDeviceMappings: [{
    deviceName: '/dev/xvda',
    ebs: {
      volumeSize: '200Gi',
      volumeType: 'io2',
      iops: 5000,
      encrypted: true,
    },
  }],
  
  tags: { Tier: 'database', Environment: '{{ .Values.environment }}' },
});

// 5. Web tier deployment
rutter.addDeployment({
  name: 'web-frontend',
  image: 'nginx:1.21',
  replicas: 3,
  
  nodeSelector: { tier: 'web' },
  
  resources: {
    requests: { cpu: '100m', memory: '128Mi' },
    limits: { cpu: '500m', memory: '512Mi' },
  },
});

// 6. Application tier deployment
rutter.addDeployment({
  name: 'app-backend',
  image: 'myapp:1.0.0',
  replicas: 2,
  
  tolerations: [{
    key: 'tier',
    operator: 'Equal',
    value: 'application',
    effect: 'NoSchedule',
  }],
  
  nodeSelector: { tier: 'application' },
  
  resources: {
    requests: { cpu: '500m', memory: '1Gi' },
    limits: { cpu: '2000m', memory: '4Gi' },
  },
});

// 7. Database deployment
rutter.addDeployment({
  name: 'database',
  image: 'postgres:14',
  replicas: 1,
  
  tolerations: [{
    key: 'tier',
    operator: 'Equal',
    value: 'database',
    effect: 'NoSchedule',
  }],
  
  nodeSelector: { tier: 'database' },
  
  resources: {
    requests: { cpu: '1000m', memory: '2Gi' },
    limits: { cpu: '4000m', memory: '8Gi' },
  },
});

export default function run(outDir: string) {
  rutter.write(outDir);
}
```

---

## Best Practices

### Cost Optimization

```typescript
// 1. Use spot instances for fault-tolerant workloads
rutter.addKarpenterNodePool({
  name: 'spot-workloads',
  
  requirements: [
    { key: 'karpenter.sh/capacity-type', operator: 'In', values: ['spot'] },
    { key: 'eks.amazonaws.com/instance-category', operator: 'In', values: ['c', 'm', 'r'] },
  ],
  
  // Aggressive consolidation for cost savings
  disruption: {
    consolidationPolicy: 'WhenEmptyOrUnderutilized',
    consolidateAfter: '10s',
  },
});

// 2. Set appropriate resource limits
rutter.addKarpenterNodePool({
  name: 'limited-capacity',
  
  limits: {
    cpu: '1000', // Prevent runaway scaling
    memory: '1000Gi',
  },
  
  // Use older generation instances for cost savings
  requirements: [
    { key: 'eks.amazonaws.com/instance-generation', operator: 'In', values: ['4', '5'] },
  ],
});
```

### Security Hardening

```typescript
// Secure NodeClass configuration
rutter.addKarpenterEC2NodeClass({
  name: 'secure-nodes',
  amiFamily: 'AL2023',
  
  // Enforce IMDSv2
  metadataOptions: {
    httpEndpoint: 'enabled',
    httpTokens: 'required',
    httpPutResponseHopLimit: 1,
  },
  
  // Encrypted storage
  blockDeviceMappings: [{
    deviceName: '/dev/xvda',
    ebs: {
      volumeSize: '100Gi',
      volumeType: 'gp3',
      encrypted: true,
      kmsKeyId: 'arn:aws:kms:us-west-2:123456789012:key/12345678-1234-1234-1234-123456789012',
    },
  }],
  
  // Security-focused user data
  userData: `#!/bin/bash
/etc/eks/bootstrap.sh my-cluster
# Disable unnecessary services
systemctl disable postfix
# Configure logging
echo 'audit=1' >> /etc/default/grub`,
});
```

### Performance Optimization

```typescript
// High-performance NodePool
rutter.addKarpenterNodePool({
  name: 'high-performance',
  
  requirements: [
    { key: 'eks.amazonaws.com/instance-category', operator: 'In', values: ['c', 'm'] },
    { key: 'eks.amazonaws.com/instance-generation', operator: 'Gte', values: ['5'] },
    { key: 'eks.amazonaws.com/instance-hypervisor', operator: 'In', values: ['nitro'] },
  ],
  
  // Fast consolidation for performance
  disruption: {
    consolidationPolicy: 'WhenEmptyOrUnderutilized',
    consolidateAfter: '5s',
  },
});
```

---

## Troubleshooting

### Common Issues

#### Nodes Not Provisioning

```bash
# Check Karpenter logs
kubectl logs -n karpenter deployment/karpenter

# Verify NodePool status
kubectl describe nodepool general-purpose

# Check pending pods
kubectl get pods --field-selector=status.phase=Pending
```

#### Scheduling Failures

```bash
# Check pod events
kubectl describe pod <pod-name>

# Verify node requirements
kubectl get nodes --show-labels

# Check taints and tolerations
kubectl describe node <node-name>
```

#### Cost Issues

```bash
# Monitor node utilization
kubectl top nodes

# Check consolidation events
kubectl get events --field-selector reason=Consolidation

# Review instance types being used
kubectl get nodes -o custom-columns=NAME:.metadata.name,INSTANCE:.metadata.labels.node\\.kubernetes\\.io/instance-type
```

### Debug Commands

```bash
# Karpenter status
kubectl get nodepools
kubectl get nodeclasses
kubectl get nodeclaims

# Node information
kubectl get nodes -o wide
kubectl describe node <node-name>

# Karpenter metrics
kubectl port-forward -n karpenter service/karpenter 8080:8080
curl localhost:8080/metrics
```

---

## Next Steps

- **[AWS Integration](AWS-Integration)** - Complete AWS EKS setup
- **[Auto-scaling](Auto-scaling)** - Horizontal and vertical pod autoscaling
- **[Best Practices](Best-Practices)** - Production deployment guidelines
- **[Examples](Examples)** - More Karpenter deployment patterns