# AWS Integration

> **📖 For complete examples and source of truth, see individual *-Example.md files**

## AWS Helpers Overview

Timonel provides AWS-specific helpers for seamless EKS integration:

### Storage
- **[AWS-EBS-Example.md](AWS-EBS-Example.md)** - EBS StorageClass configuration
- **[AWS-EFS-Example.md](AWS-EFS-Example.md)** - EFS StorageClass and CSI setup

### Networking  
- **[AWS-ALB-Example.md](AWS-ALB-Example.md)** - Application Load Balancer Ingress

### Identity & Access
- **[AWS-IRSA-Example.md](AWS-IRSA-Example.md)** - IAM Roles for Service Accounts
- **[AWSECRServiceAccount-Example.md](AWSECRServiceAccount-Example.md)** - ECR access configuration

### Node Management
- **[Karpenter-Example.md](Karpenter-Example.md)** - Karpenter node provisioning (5 helpers)

### Complete Applications
- **[WordPress-Umbrella-Example.md](WordPress-Umbrella-Example.md)** - Production WordPress on EKS

## Quick Reference

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'aws-app', version: '1.0.0' }
});

// EBS Storage
rutter.addAWSEBSStorageClass({ name: 'gp3', volumeType: 'gp3' });

// ALB Ingress  
rutter.addAWSALBIngress({ name: 'app-ingress', certificateArn: 'arn:aws:acm:...' });

// IRSA Service Account
rutter.addAWSIRSAServiceAccount({ name: 'app-sa', roleArn: 'arn:aws:iam:...' });
```

## Complete Documentation

**All detailed examples, configurations, and test results are in the respective *-Example.md files listed above.**
