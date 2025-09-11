# AWS Integration

Comprehensive guide for deploying applications on Amazon Elastic Kubernetes Service (EKS) using Timonel's AWS-specific helpers.

## Table of Contents

- [Overview](#overview)
- [Prerequisites](#prerequisites)
- [IRSA (IAM Roles for Service Accounts)](#irsa-iam-roles-for-service-accounts)
- [Storage Solutions](#storage-solutions)
- [Application Load Balancer](#application-load-balancer)
- [Secrets Management](#secrets-management)
- [Karpenter Integration](#karpenter-integration)
- [Complete Examples](#complete-examples)
- [Security Best Practices](#security-best-practices)
- [Troubleshooting](#troubleshooting)

---

## Overview

Timonel provides production-ready AWS helpers that follow AWS Well-Architected Framework principles and EKS best practices. All helpers include:

- **IRSA integration** for secure, credential-free access to AWS services
- **Latest generation defaults** (GP3, regional STS endpoints)
- **Security-first configuration** with encryption and least privilege
- **Multi-AZ support** for high availability deployments

---

## Prerequisites

### Required EKS Features

```bash
# Create EKS cluster with IRSA support
eksctl create cluster \
  --name my-cluster \
  --region us-west-2 \
  --with-oidc \
  --ssh-access \
  --ssh-public-key my-key

# Install AWS Load Balancer Controller
eksctl create iamserviceaccount \
  --cluster=my-cluster \
  --namespace=kube-system \
  --name=aws-load-balancer-controller \
  --attach-policy-arn=arn:aws:iam::aws:policy/ElasticLoadBalancingFullAccess \
  --override-existing-serviceaccounts \
  --approve

helm repo add eks https://aws.github.io/eks-charts
helm install aws-load-balancer-controller eks/aws-load-balancer-controller \
  -n kube-system \
  --set clusterName=my-cluster \
  --set serviceAccount.create=false \
  --set serviceAccount.name=aws-load-balancer-controller

# Install EBS CSI Driver
eksctl create iamserviceaccount \
  --name ebs-csi-controller-sa \
  --namespace kube-system \
  --cluster my-cluster \
  --attach-policy-arn arn:aws:iam::aws:policy/service-role/AmazonEBSCSIDriverPolicy \
  --approve

eksctl create addon \
  --name aws-ebs-csi-driver \
  --cluster my-cluster \
  --service-account-role-arn arn:aws:iam::ACCOUNT-ID:role/AmazonEKS_EBS_CSI_DriverRole

# Install EFS CSI Driver
eksctl create iamserviceaccount \
  --name efs-csi-controller-sa \
  --namespace kube-system \
  --cluster my-cluster \
  --attach-policy-arn arn:aws:iam::aws:policy/service-role/AmazonEFSCSIDriverPolicy \
  --approve

kubectl apply -k "github.com/kubernetes-sigs/aws-efs-csi-driver/deploy/kubernetes/overlays/stable/?ref=release-1.7"
```

### AWS Resources Setup

```bash
# Create IAM role for application
aws iam create-role \
  --role-name MyAppRole \
  --assume-role-policy-document file://trust-policy.json

# Attach policies to role
aws iam attach-role-policy \
  --role-name MyAppRole \
  --policy-arn arn:aws:iam::aws:policy/AmazonS3ReadOnlyAccess

# Create EFS file system
aws efs create-file-system \
  --creation-token my-app-efs \
  --performance-mode generalPurpose \
  --throughput-mode provisioned \
  --provisioned-throughput-in-mibps 100
```

---

## IRSA (IAM Roles for Service Accounts)

### Basic Setup

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' },
});

// Create ServiceAccount with IRSA
rutter.addAWSIRSAServiceAccount({
  name: 'app-s3-access',
  roleArn: 'arn:aws:iam::123456789012:role/MyAppS3Role',
  stsEndpointType: 'regional', // Better performance than legacy
  tokenExpiration: 3600, // 1 hour (900-43200 seconds)
});

// Create ServiceAccount for ECR access
rutter.addAWSECRServiceAccount({
  name: 'ecr-access',
  roleArn: 'arn:aws:iam::123456789012:role/ECRAccessRole',
  region: 'us-west-2',
  tokenExpiration: 3600, // 1 hour (900-43200 seconds)
});
```

### Advanced Configuration

```typescript
// ServiceAccount with multiple AWS service access
rutter.addAWSIRSAServiceAccount({
  name: 'multi-service-access',
  roleArn: 'arn:aws:iam::123456789012:role/MultiServiceRole',
  audience: 'sts.amazonaws.com', // Custom audience
  stsEndpointType: 'regional',
  region: 'us-west-2', // Explicit region
  tokenExpiration: 7200, // 2 hours
  
  // Additional configuration
  labels: {
    'app.kubernetes.io/component': 'aws-access',
    'security.policy': 'restricted',
  },
  annotations: {
    'eks.amazonaws.com/skip-containers': 'init-container',
  },
  
  // Security settings
  automountServiceAccountToken: true,
  imagePullSecrets: ['ecr-secret'],
});

// ECR ServiceAccount with advanced configuration
rutter.addAWSECRServiceAccount({
  name: 'ecr-pull-access',
  roleArn: 'arn:aws:iam::123456789012:role/ECRPullRole',
  region: 'us-west-2',
  tokenExpiration: 1800, // 30 minutes for security
  
  // Additional configuration
  labels: {
    'app.kubernetes.io/component': 'container-registry',
    'security.policy': 'restricted',
  },
  annotations: {
    'eks.amazonaws.com/audience': 'sts.amazonaws.com',
  },
  
  // Security settings
  automountServiceAccountToken: true,
});
```

---

## Storage Solutions

### EBS Storage Classes

```typescript
// High-performance GP3 for databases
rutter.addAWSEBSStorageClass({
  name: 'database-gp3',
  volumeType: 'gp3',
  fsType: 'ext4',
  encrypted: true,
  
  // Performance tuning
  iops: 5000, // 3,000-16,000 IOPS
  throughput: 250, // 125-1,000 MiB/s
  
  // Management
  allowVolumeExpansion: true,
  volumeBindingMode: 'WaitForFirstConsumer',
  reclaimPolicy: 'Retain',
  
  // Tagging for cost allocation
  tags: {
    Environment: 'production',
    Application: 'database',
    CostCenter: 'engineering',
  },
});

// IO2 for mission-critical workloads
rutter.addAWSEBSStorageClass({
  name: 'mission-critical-io2',
  volumeType: 'io2',
  fsType: 'ext4',
  encrypted: true,
  kmsKeyId: 'arn:aws:kms:us-west-2:123456789012:key/12345678-1234-1234-1234-123456789012',
  iops: 10000, // Up to 64,000 IOPS
  allowVolumeExpansion: true,
});

// General purpose storage
rutter.addAWSEBSStorageClass({
  name: 'general-purpose',
  volumeType: 'gp3',
  encrypted: true,
  allowVolumeExpansion: true,
});
```

### EFS Shared Storage

```typescript
// EFS StorageClass for shared access
rutter.addAWSEFSStorageClass({
  name: 'shared-efs',
  reclaimPolicy: 'Retain',
  volumeBindingMode: 'Immediate',
});

// Static EFS PersistentVolume
rutter.addAWSEFSPersistentVolume({
  name: 'app-shared-storage',
  fileSystemId: 'fs-0123456789abcdef0',
  accessPoint: 'fsap-0123456789abcdef0', // Optional access point
  capacity: '100Gi', // Logical capacity
  accessModes: ['ReadWriteMany'],
  
  // Access point configuration
  directoryPerms: '0755',
  gidRangeStart: 1000,
  gidRangeEnd: 2000,
  basePath: '/app-data',
  
  storageClassName: 'shared-efs',
});

// EFS PVC
rutter.addAWSEFSPersistentVolumeClaim({
  name: 'shared-data-claim',
  storageClassName: 'shared-efs',
  size: '50Gi', // Logical size
  accessModes: ['ReadWriteMany'],
});
```

---

## Application Load Balancer

### Basic ALB Ingress

```typescript
rutter.addAWSALBIngress({
  name: 'app-alb',
  scheme: 'internet-facing',
  targetType: 'ip', // Recommended for Fargate
  
  rules: [{
    paths: [{
      path: '/',
      pathType: 'Prefix',
      backend: {
        service: { name: 'my-app', port: { number: 80 } }
      },
    }],
  }],
  
  // SSL/TLS
  certificateArn: 'arn:aws:acm:us-west-2:123456789012:certificate/12345678-1234-1234-1234-123456789012',
  sslRedirect: true,
  
  // Health checks
  healthCheckPath: '/health',
  healthCheckIntervalSeconds: 30,
  healthCheckTimeoutSeconds: 5,
  healthyThresholdCount: 2,
  unhealthyThresholdCount: 3,
});
```

### Advanced ALB Configuration

```typescript
rutter.addAWSALBIngress({
  name: 'production-alb',
  scheme: 'internet-facing',
  targetType: 'ip',
  ipAddressType: 'dualstack', // IPv4 and IPv6
  
  // Multi-service routing
  rules: [
    {
      host: 'api.example.com',
      paths: [{
        path: '/api/v1/*',
        pathType: 'Prefix',
        backend: { service: { name: 'api-service', port: { number: 8080 } } },
      }],
    },
    {
      host: 'app.example.com',
      paths: [{
        path: '/*',
        pathType: 'Prefix',
        backend: { service: { name: 'frontend-service', port: { number: 80 } } },
      }],
    },
  ],
  
  // SSL Configuration
  tls: [{
    hosts: ['api.example.com', 'app.example.com'],
    secretName: 'wildcard-tls-secret',
  }],
  certificateArn: 'arn:aws:acm:us-west-2:123456789012:certificate/wildcard-cert',
  sslRedirect: true,
  
  // Network Configuration
  subnets: [
    'subnet-12345678',
    'subnet-87654321',
    'subnet-abcdef12',
  ],
  securityGroups: ['sg-12345678'],
  
  // ALB Grouping (share ALB across ingresses)
  groupName: 'production-albs',
  groupOrder: 100,
  
  // Health Monitoring
  healthCheckPath: '/health',
  healthCheckIntervalSeconds: 15,
  healthCheckTimeoutSeconds: 5,
  healthyThresholdCount: 2,
  unhealthyThresholdCount: 5,
  
  // Resource tagging
  tags: {
    Environment: 'production',
    Team: 'platform',
    CostCenter: 'engineering',
  },
});
```

---

## Secrets Management

### AWS Secrets Manager Integration

```typescript
rutter.addAWSSecretProviderClass({
  name: 'app-secrets',
  region: 'us-west-2',
  
  objects: [
    {
      objectName: 'prod/myapp/database',
      objectType: 'secretsmanager',
      objectAlias: 'database-credentials',
      jmesPath: '[].{username: username, password: password}', // JSON parsing
    },
    {
      objectName: 'prod/myapp/api-keys',
      objectType: 'secretsmanager',
      objectAlias: 'api-keys',
    },
    {
      objectName: '/myapp/config/redis-url',
      objectType: 'ssmparameter',
      objectAlias: 'redis-url',
    },
  ],
});
```

### Multi-Environment Secrets

```typescript
// Development secrets
rutter.addAWSSecretProviderClass({
  name: 'dev-secrets',
  region: 'us-west-2',
  objects: [
    { objectName: 'dev/myapp/database', objectType: 'secretsmanager' },
    { objectName: '/dev/myapp/redis-url', objectType: 'ssmparameter' },
  ],
});

// Production secrets
rutter.addAWSSecretProviderClass({
  name: 'prod-secrets',
  region: 'us-west-2',
  objects: [
    { objectName: 'prod/myapp/database', objectType: 'secretsmanager' },
    { objectName: 'prod/myapp/encryption-key', objectType: 'secretsmanager' },
    { objectName: '/prod/myapp/redis-url', objectType: 'ssmparameter' },
  ],
});
```

---

## Complete Examples

### Microservices with EKS

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'microservices-platform', version: '1.0.0' },
  defaultValues: {
    aws: {
      region: 'us-west-2',
      accountId: '123456789012',
    },
    image: {
      repository: '123456789012.dkr.ecr.us-west-2.amazonaws.com/my-app',
      tag: '1.0.0',
    },
    replicas: 3,
  },
});

// 1. IRSA for AWS service access
rutter.addAWSIRSAServiceAccount({
  name: 'app-aws-access',
  roleArn: 'arn:aws:iam::123456789012:role/MicroservicesPlatformRole',
  stsEndpointType: 'regional',
  region: 'us-west-2',
});

// ECR access for container images
rutter.addAWSECRServiceAccount({
  name: 'ecr-access',
  roleArn: 'arn:aws:iam::123456789012:role/ECRAccessRole',
  region: 'us-west-2',
  tokenExpiration: 3600,
});

// 2. Secrets from AWS Secrets Manager
rutter.addAWSSecretProviderClass({
  name: 'platform-secrets',
  region: 'us-west-2',
  objects: [
    { objectName: 'prod/platform/database', objectType: 'secretsmanager', objectAlias: 'db-creds' },
    { objectName: 'prod/platform/redis', objectType: 'secretsmanager', objectAlias: 'redis-creds' },
    { objectName: '/prod/platform/jwt-secret', objectType: 'ssmparameter', objectAlias: 'jwt-secret' },
  ],
});

// 3. High-performance storage for databases
rutter.addAWSEBSStorageClass({
  name: 'database-storage',
  volumeType: 'gp3',
  iops: 5000,
  throughput: 250,
  encrypted: true,
  tags: { Application: 'microservices', Environment: 'production' },
});

// 4. Shared storage for file uploads
rutter.addAWSEFSStorageClass({
  name: 'shared-uploads',
  reclaimPolicy: 'Retain',
});

// 5. Application Load Balancer
rutter.addAWSALBIngress({
  name: 'platform-alb',
  scheme: 'internet-facing',
  targetType: 'ip',
  
  rules: [{
    host: 'api.mycompany.com',
    paths: [{
      path: '/*',
      pathType: 'Prefix',
      backend: { service: { name: 'api-gateway', port: { number: 8080 } } },
    }],
  }],
  
  certificateArn: 'arn:aws:acm:us-west-2:123456789012:certificate/api-cert',
  sslRedirect: true,
  healthCheckPath: '/health',
  
  tags: { Environment: 'production', Team: 'platform' },
});

// 6. API Gateway deployment
rutter.addDeployment({
  name: 'api-gateway',
  image: '{{ .Values.image.repository }}:{{ .Values.image.tag }}',
  replicas: 3,
  serviceAccountName: 'app-aws-access',
  containerPort: 8080,
  
  // Mount secrets from AWS
  volumes: [{
    name: 'secrets-store',
    csi: {
      driver: 'secrets-store.csi.k8s.io',
      readOnly: true,
      volumeAttributes: {
        secretProviderClass: 'platform-secrets',
      },
    },
  }],
  volumeMounts: [{
    name: 'secrets-store',
    mountPath: '/mnt/secrets-store',
    readOnly: true,
  }],
  
  // Environment variables
  env: [
    { name: 'AWS_REGION', value: '{{ .Values.aws.region }}' },
    { name: 'PORT', value: '8080' },
  ],
  
  resources: {
    requests: { cpu: '200m', memory: '256Mi' },
    limits: { cpu: '1000m', memory: '1Gi' },
  },
});

// 7. Service for ALB target
rutter.addService({
  name: 'api-gateway',
  ports: [{ port: 8080, targetPort: 8080 }],
  selector: { 'app.kubernetes.io/name': 'api-gateway' },
});

export default function run(outDir: string) {
  rutter.write(outDir);
}
```

---

## Security Best Practices

### IAM Role Configuration

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Federated": "arn:aws:iam::ACCOUNT-ID:oidc-provider/oidc.eks.REGION.amazonaws.com/id/OIDC-ID"
      },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "oidc.eks.REGION.amazonaws.com/id/OIDC-ID:sub": "system:serviceaccount:NAMESPACE:SERVICE-ACCOUNT-NAME",
          "oidc.eks.REGION.amazonaws.com/id/OIDC-ID:aud": "sts.amazonaws.com"
        }
      }
    }
  ]
}
```

### Least Privilege Policies

```typescript
// ✅ Specific resource access
rutter.addAWSIRSAServiceAccount({
  name: 'app-s3-access',
  roleArn: 'arn:aws:iam::123456789012:role/AppS3ReadOnlyRole', // Limited to specific bucket
  stsEndpointType: 'regional',
});

// ❌ Avoid overly broad permissions
// Don't use roles with policies like AmazonS3FullAccess for production
```

### Encryption Best Practices

```typescript
// Always enable encryption for EBS volumes
rutter.addAWSEBSStorageClass({
  name: 'secure-storage',
  volumeType: 'gp3',
  encrypted: true, // ✅ Always encrypt
  kmsKeyId: 'arn:aws:kms:us-west-2:123456789012:key/customer-managed-key', // ✅ Customer-managed keys
});
```

---

## Troubleshooting

### Common Issues

#### IRSA Not Working

```bash
# Check OIDC provider
aws eks describe-cluster --name my-cluster --query "cluster.identity.oidc.issuer"

# Verify service account annotations
kubectl describe sa my-service-account

# Check pod environment variables
kubectl exec -it my-pod -- env | grep AWS
```

#### ALB Not Creating

```bash
# Check AWS Load Balancer Controller logs
kubectl logs -n kube-system deployment/aws-load-balancer-controller

# Verify ingress annotations
kubectl describe ingress my-ingress

# Check target group health
aws elbv2 describe-target-health --target-group-arn <target-group-arn>
```

#### EBS Volume Issues

```bash
# Check EBS CSI driver
kubectl get pods -n kube-system -l app=ebs-csi-controller

# Verify storage class
kubectl describe storageclass gp3-encrypted

# Check PVC events
kubectl describe pvc my-pvc
```

### Debug Commands

```bash
# Check EKS cluster status
aws eks describe-cluster --name my-cluster

# Verify node groups
aws eks describe-nodegroup --cluster-name my-cluster --nodegroup-name my-nodes

# Check IAM roles
aws iam get-role --role-name MyAppRole
aws iam list-attached-role-policies --role-name MyAppRole
```

---

## Next Steps

- **[Examples](Examples)** - More AWS deployment examples
- **[Multi-Cloud Support](Multi-Cloud-Support)** - Cross-cloud deployment strategies
- **[Network Security](Network-Security)** - VPC and security group patterns
- **[Best Practices](Best-Practices)** - Production deployment guidelines