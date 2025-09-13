# Karpenter Integration

> **📖 For complete examples and source of truth, see [Karpenter-Example.md](Karpenter-Example.md)**

## Quick Reference

Timonel provides 5 Karpenter helpers for AWS EKS:

### Core Helpers
- **`addKarpenterNodePool`** - Basic NodePool creation
- **`addKarpenterNodePoolWithDisruption`** - NodePool with disruption policies  
- **`addKarpenterNodePoolWithScheduling`** - NodePool with advanced scheduling
- **`addKarpenterEC2NodeClass`** - AWS EC2 node configuration
- **`addKarpenterNodeClaim`** - Individual node provisioning

### Prerequisites
- EKS cluster with Karpenter installed
- Proper IAM roles and policies
- Node instance profile configured

### Basic Usage
```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'karpenter-app', version: '1.0.0' }
});

// Basic NodePool
rutter.addKarpenterNodePool({
  name: 'general-purpose',
  template: {
    spec: {
      requirements: [
        { key: 'karpenter.sh/capacity-type', operator: 'In', values: ['on-demand'] }
      ],
      nodeClassRef: {
        apiVersion: 'karpenter.sh/v1',
        kind: 'NodePool', 
        name: 'default'
      }
    }
  },
  limits: { cpu: '100', memory: '100Gi' }
});
```

## Complete Documentation

**All detailed examples, configurations, and test results are in [Karpenter-Example.md](Karpenter-Example.md)**
