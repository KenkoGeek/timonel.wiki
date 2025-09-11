# GKE Integration

Timonel provides comprehensive support for Google Kubernetes Engine (GKE) with specialized helpers for Workload Identity, Load Balancing, and Persistent Storage.

## Overview

The GKE integration includes four main helper methods:

- **Workload Identity**: Secure authentication to Google Cloud APIs
- **Artifact Registry**: Secure access to Google Artifact Registry
- **Load Balancer**: Google Cloud Load Balancer with static IP and SSL
- **Persistent Disks**: Google Cloud Persistent Disks with CSI driver

## GKE Workload Identity

Enable secure authentication to Google Cloud APIs without storing service account keys.

### Basic Usage

```typescript
import { Rutter, valuesRef } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' },
  defaultValues: {
    workloadIdentity: {
      gcpServiceAccountEmail: 'my-service@my-project.iam.gserviceaccount.com'
    }
  }
});

rutter.addGKEWorkloadIdentityServiceAccount({
  name: 'workload-identity-sa',
  gcpServiceAccountEmail: String(valuesRef('workloadIdentity.gcpServiceAccountEmail')),
  automountServiceAccountToken: true,
  labels: {
    'app.kubernetes.io/component': 'workload-identity'
  }
});
```

### Prerequisites

1. Enable Workload Identity on your GKE cluster
2. Create a Google Cloud Service Account
3. Bind the Kubernetes ServiceAccount to the Google Cloud Service Account

```bash
# Create Google Cloud Service Account
gcloud iam service-accounts create my-service

# Bind to Kubernetes ServiceAccount
gcloud iam service-accounts add-iam-policy-binding \
  my-service@my-project.iam.gserviceaccount.com \
  --role roles/iam.workloadIdentityUser \
  --member "serviceAccount:my-project.svc.id.goog[default/workload-identity-sa]"
```

## GCP Artifact Registry

Enable secure access to Google Artifact Registry for pulling container images.

### Basic Usage

```typescript
rutter.addGCPArtifactRegistryServiceAccount({
  name: 'artifact-registry-sa',
  serviceAccountEmail: 'artifact-registry@my-project.iam.gserviceaccount.com',
  automountServiceAccountToken: true,
  labels: {
    'app.kubernetes.io/component': 'container-registry'
  }
});
```

### Prerequisites

1. Enable Workload Identity on your GKE cluster
2. Create a Google Cloud Service Account with Artifact Registry Reader role
3. Bind the Kubernetes ServiceAccount to the Google Cloud Service Account

```bash
# Create Google Cloud Service Account
gcloud iam service-accounts create artifact-registry

# Grant Artifact Registry Reader role
gcloud projects add-iam-policy-binding my-project \
  --member="serviceAccount:artifact-registry@my-project.iam.gserviceaccount.com" \
  --role="roles/artifactregistry.reader"

# Bind to Kubernetes ServiceAccount
gcloud iam service-accounts add-iam-policy-binding \
  artifact-registry@my-project.iam.gserviceaccount.com \
  --role roles/iam.workloadIdentityUser \
  --member "serviceAccount:my-project.svc.id.goog[default/artifact-registry-sa]"
```

### Advanced Configuration

```typescript
rutter.addGCPArtifactRegistryServiceAccount({
  name: 'artifact-registry-access',
  serviceAccountEmail: 'artifact-registry@my-project.iam.gserviceaccount.com',
  
  // Additional configuration
  labels: {
    'app.kubernetes.io/component': 'container-registry',
    'security.policy': 'restricted',
  },
  annotations: {
    'iam.gke.io/gcp-service-account': 'artifact-registry@my-project.iam.gserviceaccount.com',
  },
  
  // Security settings
  automountServiceAccountToken: true,
  imagePullSecrets: ['artifact-registry-secret'],
});
```

## GCE Load Balancer

Create an Ingress resource that provisions a Google Cloud Load Balancer with advanced features.

### Basic Usage

```typescript
rutter.addGCELoadBalancerIngress({
  name: 'web-ingress',
  rules: [{
    host: 'example.com',
    paths: [{
      path: '/*',
      pathType: 'ImplementationSpecific',
      backend: {
        service: {
          name: 'web-service',
          port: { number: 80 }
        }
      }
    }]
  }],
  staticIpName: 'web-static-ip',
  managedCertificates: ['web-ssl-cert'],
  healthCheckPath: '/health'
});
```

### Prerequisites

```bash
# Reserve static IP
gcloud compute addresses create web-static-ip --global

# Create managed SSL certificate
gcloud compute ssl-certificates create web-ssl-cert \
  --domains=example.com --global
```

### Features

- **Static IP**: Reserve and use static IP addresses
- **Managed SSL**: Google-managed SSL certificates
- **Health Checks**: Custom health check paths
- **CDN Integration**: Built-in CDN support

## GKE Persistent Disks

Create StorageClass for Google Cloud Persistent Disks using the CSI driver.

### Basic Usage

```typescript
rutter.addGKEPersistentDiskStorageClass({
  name: 'fast-ssd',
  diskType: 'pd-ssd',
  allowVolumeExpansion: true,
  volumeBindingMode: 'WaitForFirstConsumer'
});

// Use with PersistentVolumeClaim
rutter.addPersistentVolumeClaim({
  name: 'app-storage',
  storageClassName: 'fast-ssd',
  size: '10Gi',
  accessModes: ['ReadWriteOnce']
});
```

### Disk Types

- **pd-standard**: Standard persistent disks (HDD)
- **pd-balanced**: Balanced persistent disks (default)
- **pd-ssd**: SSD persistent disks
- **pd-extreme**: Extreme persistent disks (high IOPS)

### Advanced Configuration

```typescript
rutter.addGKEPersistentDiskStorageClass({
  name: 'extreme-performance',
  diskType: 'pd-extreme',
  provisionedIops: 10000, // Required for pd-extreme
  fsType: 'ext4',
  reclaimPolicy: 'Retain',
  allowVolumeExpansion: true,
  volumeBindingMode: 'WaitForFirstConsumer'
});
```

## Complete Example

Here's a comprehensive example using all GKE helpers:

```typescript
import { Rutter, valuesRef, helm } from 'timonel';

const rutter = new Rutter({
  meta: {
    name: 'gke-complete-app',
    version: '1.0.0'
  },
  defaultValues: {
    image: { repository: 'gcr.io/my-project/app', tag: 'latest' },
    replicas: 2,
    workloadIdentity: {
      gcpServiceAccountEmail: 'app-service@my-project.iam.gserviceaccount.com'
    },
    ingress: {
      host: 'app.example.com',
      staticIpName: 'app-static-ip',
      managedCertName: 'app-ssl-cert'
    },
    storage: {
      diskType: 'pd-ssd',
      size: '10Gi'
    }
  }
});

// 1. Workload Identity ServiceAccount
rutter.addGKEWorkloadIdentityServiceAccount({
  name: 'app-workload-sa',
  gcpServiceAccountEmail: String(valuesRef('workloadIdentity.gcpServiceAccountEmail')),
  automountServiceAccountToken: true
});

// Artifact Registry access for container images
rutter.addGCPArtifactRegistryServiceAccount({
  name: 'artifact-registry-sa',
  serviceAccountEmail: 'artifact-registry@my-project.iam.gserviceaccount.com',
  automountServiceAccountToken: true
});

// 2. Persistent Disk StorageClass
rutter.addGKEPersistentDiskStorageClass({
  name: 'app-storage-class',
  diskType: String(valuesRef('storage.diskType')),
  allowVolumeExpansion: true,
  volumeBindingMode: 'WaitForFirstConsumer'
});

// 3. PersistentVolumeClaim
rutter.addPersistentVolumeClaim({
  name: 'app-data',
  storageClassName: 'app-storage-class',
  size: String(valuesRef('storage.size')),
  accessModes: ['ReadWriteOnce']
});

// 4. Deployment with Workload Identity
rutter.addDeployment({
  name: 'app',
  image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`,
  replicas: Number(valuesRef('replicas')),
  serviceAccountName: 'app-workload-sa',
  containerPort: 8080,
  volumeMounts: [{
    name: 'data',
    mountPath: '/data'
  }],
  volumes: [{
    name: 'data',
    persistentVolumeClaim: { claimName: 'app-data' }
  }]
});

// 5. Service
rutter.addService({
  name: 'app-service',
  ports: [{ port: 80, targetPort: 8080 }],
  selector: { 'app.kubernetes.io/name': 'app' }
});

// 6. GCE Load Balancer Ingress
rutter.addGCELoadBalancerIngress({
  name: 'app-ingress',
  rules: [{
    host: String(valuesRef('ingress.host')),
    paths: [{
      path: '/*',
      pathType: 'ImplementationSpecific',
      backend: {
        service: {
          name: 'app-service',
          port: { number: 80 }
        }
      }
    }]
  }],
  staticIpName: String(valuesRef('ingress.staticIpName')),
  managedCertificates: [String(valuesRef('ingress.managedCertName'))],
  healthCheckPath: '/health'
});

export default function run(outDir: string) {
  rutter.write(outDir);
}
```

## Best Practices

### Security

- Always use Workload Identity instead of service account keys
- Enable least-privilege access for Google Cloud Service Accounts
- Use managed SSL certificates for HTTPS termination

### Performance

- Use `pd-balanced` for general workloads
- Use `pd-ssd` for high-performance applications
- Use `pd-extreme` only when high IOPS is required
- Set `volumeBindingMode: 'WaitForFirstConsumer'` for zone-aware scheduling

### Cost Optimization

- Use `pd-standard` for non-critical data
- Enable volume expansion to avoid over-provisioning
- Use regional persistent disks for high availability

## Troubleshooting

### Workload Identity Issues

```bash
# Check if Workload Identity is enabled
gcloud container clusters describe CLUSTER_NAME --zone=ZONE \
  --format="value(workloadIdentityConfig.workloadPool)"

# Verify service account binding
gcloud iam service-accounts get-iam-policy \
  SERVICE_ACCOUNT_EMAIL
```

### Load Balancer Issues

```bash
# Check static IP status
gcloud compute addresses list --global

# Verify SSL certificate status
gcloud compute ssl-certificates list
```

### Storage Issues

```bash
# Check StorageClass
kubectl get storageclass

# Verify PVC status
kubectl get pvc
```

## Related Documentation

- [Multi-Cloud Support](Multi-Cloud-Support.md)
- [Kubernetes Resources](Kubernetes-Resources.md)
- [Best Practices](Best-Practices.md)