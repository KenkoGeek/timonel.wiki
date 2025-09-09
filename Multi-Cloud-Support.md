# Multi-Cloud Support

Timonel provides cloud-specific helpers for major Kubernetes platforms.

## Overview

- **[AWS Support](#aws-support)** - EKS-specific resources and integrations
- **[Azure Support](#azure-support)** - AKS-specific resources and integrations  
- **[GCP Support](#gcp-support)** - GKE-specific resources (coming soon)

---

## AWS Support

### IRSA (IAM Roles for Service Accounts)

Securely access AWS services from Kubernetes pods:

```typescript
// Dedicated IRSA ServiceAccount
rutter.addAWSIRSAServiceAccount({
  name: 'app-s3-access',
  roleArn: 'arn:aws:iam::123456789012:role/AppS3Role',
  stsEndpointType: 'regional',
  tokenExpiration: 3600,
});

// General ServiceAccount with IRSA
rutter.addServiceAccount({
  name: 'my-app-sa',
  awsRoleArn: 'arn:aws:iam::123456789012:role/MyAppRole',
  awsStsEndpointType: 'regional',
});
```

### Storage Classes

```typescript
// EBS GP3 StorageClass
rutter.addAWSEBSStorageClass({
  name: 'fast-ssd',
  volumeType: 'gp3',
  encrypted: true,
  iops: 3000,
  throughput: 125,
});

// EFS StorageClass for shared storage
rutter.addAWSEFSStorageClass({
  name: 'shared-storage',
  reclaimPolicy: 'Retain',
});
```

### Application Load Balancer (ALB)

```typescript
rutter.addAWSALBIngress({
  name: 'app-ingress',
  scheme: 'internet-facing',
  targetType: 'ip',
  healthCheckPath: '/health',
  certificateArn: 'arn:aws:acm:us-west-2:123456789012:certificate/12345678-1234-1234-1234-123456789012',
  rules: [{
    paths: [{
      path: '/',
      pathType: 'Prefix',
      backend: { service: { name: 'my-app', port: { number: 80 } } },
    }],
  }],
});
```

### Secrets Manager Integration

```typescript
rutter.addAWSSecretProviderClass({
  name: 'app-secrets',
  region: 'us-west-2',
  objects: [{
    objectName: 'prod/myapp/database',
    objectType: 'secretsmanager',
    objectAlias: 'db-credentials',
  }],
});
```

---

## Azure Support

### Disk Storage Classes

```typescript
// Premium ZRS for production
rutter.addAzureDiskStorageClass({
  name: 'azure-premium-zrs',
  skuName: 'Premium_ZRS',
  fsType: 'ext4',
  cachingMode: 'ReadWrite',
  allowVolumeExpansion: true,
  tags: {
    Environment: 'production',
    Application: 'database',
  },
});

// Ultra SSD for high-performance
rutter.addAzureDiskStorageClass({
  name: 'azure-ultra-ssd',
  skuName: 'UltraSSD_LRS',
  diskIOPSReadWrite: 2000,
  diskMBpsReadWrite: 200,
});
```

### Application Gateway Ingress Controller (AGIC)

```typescript
rutter.addAzureAGICIngress({
  name: 'app-ingress',
  rules: [{
    host: 'app.example.com',
    paths: [{
      path: '/',
      pathType: 'Prefix',
      backend: { service: { name: 'app-service', port: { number: 80 } } },
    }],
  }],
  sslRedirect: true,
  backendProtocol: 'https',
  healthProbePath: '/health',
  cookieBasedAffinity: true,
  appgwSslCertificate: 'my-ssl-cert',
});
```

---

## GCP Support

Coming soon! GKE-specific helpers will include:

- **GKE Autopilot** optimizations
- **Google Cloud Load Balancer** integration
- **Workload Identity** for secure service access
- **Persistent Disk** storage classes

---

## Cloud-Agnostic Patterns

### Multi-Cloud Deployment Example

```typescript
// Base configuration works everywhere
const rutter = new Rutter({
  meta: { name: 'my-app', version: '0.1.0' },
  defaultValues: {
    cloud: 'aws', // or 'azure', 'gcp'
    storage: { class: 'default', size: '10Gi' },
  },
});

// Add cloud-specific resources conditionally
if (process.env.CLOUD_PROVIDER === 'aws') {
  rutter.addAWSEBSStorageClass({
    name: 'fast-storage',
    volumeType: 'gp3',
  });
} else if (process.env.CLOUD_PROVIDER === 'azure') {
  rutter.addAzureDiskStorageClass({
    name: 'fast-storage',
    skuName: 'Premium_LRS',
  });
}
```

## Next Steps

- **[AWS Examples](Examples#aws-examples)** - Complete AWS deployments
- **[Azure Examples](Examples#azure-examples)** - Complete Azure deployments
- **[Network Security](Network-Security)** - Cross-cloud security patterns