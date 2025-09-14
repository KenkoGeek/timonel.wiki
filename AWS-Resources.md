# AWS Resources

The `AWSResources` class provides a set of methods for creating and managing AWS-specific Kubernetes resources. This class extends `BaseResourceProvider` and handles integrations with various AWS services like EBS, EFS, ALB, and IAM.

## `addEBSStorageClass(spec)`

Creates an AWS EBS `StorageClass`.

- `spec`: An `AWSEBSStorageClassSpec` object.

**Example:**

```typescript
awsResources.addEBSStorageClass({
  name: 'fast-ebs',
  volumeType: 'gp3',
  encrypted: true,
  allowVolumeExpansion: true
});
```

## `addEFSStorageClass(spec)`

Creates an AWS EFS `StorageClass`.

- `spec`: An `AWSEFSStorageClassSpec` object.

**Example:**

```typescript
awsResources.addEFSStorageClass({
  name: 'efs-storage',
  fileSystemId: 'fs-12345678',
  directoryPerms: '0755'
});
```

## `addIRSAServiceAccount(spec)`

Creates an IAM Role for Service Accounts (IRSA).

- `spec`: An `AWSIRSAServiceAccountSpec` object.

**Example:**

```typescript
awsResources.addIRSAServiceAccount({
  name: 'aws-service-account',
  roleArn: 'arn:aws:iam::123456789012:role/MyRole'
});
```

## `addALBIngress(spec)`

Creates an AWS Application Load Balancer (ALB) Ingress.

- `spec`: An `AWSALBIngressSpec` object.

**Example:**

```typescript
awsResources.addALBIngress({
  name: 'web-ingress',
  rules: [{
    paths: [{
      path: '/',
      pathType: 'Prefix',
      backend: { service: { name: 'web-service', port: { number: 80 } } }
    }]
  }],
  scheme: 'internet-facing'
});
```

## `addECRServiceAccount(spec)`

Creates a `ServiceAccount` with permissions to pull images from Amazon ECR.

- `spec`: An `AWSECRServiceAccountSpec` object.

**Example:**

```typescript
awsResources.addECRServiceAccount({
  name: 'ecr-service-account',
  roleArn: 'arn:aws:iam::123456789012:role/ECRAccessRole'
});
```
