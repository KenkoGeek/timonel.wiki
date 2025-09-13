# GKE Integration

Timonel provides comprehensive support for Google Kubernetes Engine (GKE) with specialized helpers for Artifact Registry, Load Balancing, and Filestore NFS.

## Overview

The GKE integration includes three main helper methods:

- **Artifact Registry**: Secure access to Google Artifact Registry with Workload Identity
- **Load Balancer**: Google Cloud Load Balancer with static IP and managed SSL certificates
- **Filestore**: Google Cloud Filestore NFS with multiple performance tiers

> **✅ NEW**: All GCP methods have been added as non-breaking additions to the existing API.

## Artifact Registry ServiceAccount

Enable secure authentication to Google Artifact Registry using Workload Identity.

### Basic Usage

```typescript
import { Rutter, valuesRef } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' },
  defaultValues: {
    gcp: {
      serviceAccount: 'my-service@my-project.iam.gserviceaccount.com'
    }
  }
});

rutter.addGCPArtifactRegistryServiceAccount({
  name: 'artifact-registry-sa',
  googleServiceAccount: valuesRef('gcp.serviceAccount'),
  automountServiceAccountToken: true,
  labels: {
    'app.kubernetes.io/component': 'artifact-registry'
  }
});
```

### Prerequisites

1. Enable Workload Identity on your GKE cluster
2. Create a Google Cloud Service Account with Artifact Registry permissions
3. Bind the Kubernetes ServiceAccount to the Google Cloud Service Account

```bash
# Create Google Cloud Service Account
gcloud iam service-accounts create artifact-registry-sa \
  --display-name="Artifact Registry Service Account"

# Grant Artifact Registry permissions
gcloud projects add-iam-policy-binding PROJECT_ID \
  --member="serviceAccount:artifact-registry-sa@PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/artifactregistry.reader"

# Bind Kubernetes SA to Google Cloud SA
gcloud iam service-accounts add-iam-policy-binding \
  --role roles/iam.workloadIdentityUser \
  --member "serviceAccount:PROJECT_ID.svc.id.goog[NAMESPACE/artifact-registry-sa]" \
  artifact-registry-sa@PROJECT_ID.iam.gserviceaccount.com
```

---

## GCE Load Balancer Ingress

Create Google Cloud Load Balancer with static IP and managed SSL certificates.

### Basic Usage

```typescript
rutter.addGCELoadBalancerIngress({
  name: 'gce-ingress',
  host: 'app.example.com',
  serviceName: 'my-service',
  servicePort: 80,
  staticIPName: 'my-static-ip',
  managedCertificate: 'my-ssl-cert',
  sslRedirect: true,
  labels: {
    'app.kubernetes.io/component': 'ingress'
  }
});
```

### Advanced Configuration

```typescript
rutter.addGCELoadBalancerIngress({
  name: 'advanced-gce-ingress',
  host: 'api.example.com',
  serviceName: 'api-service',
  servicePort: 8080,
  path: '/api/*',
  staticIPName: 'api-static-ip',
  managedCertificate: 'api-ssl-cert',
  sslRedirect: true,
  tls: [{
    hosts: ['api.example.com'],
    secretName: 'api-tls-secret'
  }],
  annotations: {
    'ingress.gcp.kubernetes.io/load-balancer-type': 'External',
    'cloud.google.com/backend-config': '{"default": "api-backend-config"}'
  }
});
```

### Prerequisites

1. Reserve a static IP address
2. Create a managed SSL certificate
3. Configure DNS to point to the static IP

```bash
# Reserve static IP
gcloud compute addresses create my-static-ip --global

# Create managed SSL certificate
gcloud compute ssl-certificates create my-ssl-cert \
  --domains=app.example.com --global
```

---

## Filestore StorageClass

Create Google Cloud Filestore NFS with multiple performance tiers.

### Basic Usage

```typescript
rutter.addGCPFilestoreStorageClass({
  name: 'filestore-standard',
  tier: 'standard',
  network: 'default',
  allowVolumeExpansion: true,
  labels: {
    'storage.type': 'nfs',
    'performance.tier': 'standard'
  }
});
```

### Performance Tiers

```typescript
// Standard tier (1TB minimum)
rutter.addGCPFilestoreStorageClass({
  name: 'filestore-standard',
  tier: 'standard',
  network: 'default'
});

// Premium tier (2.5TB minimum, higher IOPS)
rutter.addGCPFilestoreStorageClass({
  name: 'filestore-premium',
  tier: 'premium',
  network: 'default',
  location: 'us-central1-a'
});

// High Scale SSD (10TB minimum, highest performance)
rutter.addGCPFilestoreStorageClass({
  name: 'filestore-high-scale',
  tier: 'basic-ssd',
  network: 'vpc-network',
  location: 'us-central1'
});
```

### Usage with PVC

```typescript
// Create PVC using Filestore
rutter.addPersistentVolumeClaim({
  name: 'shared-storage',
  size: '1Ti',
  storageClassName: 'filestore-standard',
  accessModes: ['ReadWriteMany']
});

// Use in Deployment
rutter.addDeployment({
  name: 'file-processor',
  image: 'my-app:latest',
  volumeMounts: [{
    name: 'shared-data',
    mountPath: '/shared'
  }],
  volumes: [{
    name: 'shared-data',
    persistentVolumeClaim: { claimName: 'shared-storage' }
  }]
});
```

---

## Complete Multi-Cloud Example

```typescript
import { Rutter, valuesRef } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'gcp-app', version: '1.0.0' },
  defaultValues: {
    gcp: {
      project: 'my-gcp-project',
      serviceAccount: 'my-app@my-gcp-project.iam.gserviceaccount.com',
      staticIP: 'my-static-ip',
      sslCert: 'my-ssl-cert'
    }
  }
});

// Artifact Registry access
rutter.addGCPArtifactRegistryServiceAccount({
  name: 'gcp-registry-sa',
  googleServiceAccount: valuesRef('gcp.serviceAccount')
});

// Shared NFS storage
rutter.addGCPFilestoreStorageClass({
  name: 'shared-nfs',
  tier: 'standard',
  network: 'default'
});

rutter.addPersistentVolumeClaim({
  name: 'app-shared-storage',
  size: '1Ti',
  storageClassName: 'shared-nfs',
  accessModes: ['ReadWriteMany']
});

// Application deployment
rutter.addDeployment({
  name: 'gcp-app',
  image: 'gcr.io/my-project/my-app:latest',
  serviceAccountName: 'gcp-registry-sa',
  volumeMounts: [{
    name: 'shared',
    mountPath: '/app/shared'
  }],
  volumes: [{
    name: 'shared',
    persistentVolumeClaim: { claimName: 'app-shared-storage' }
  }]
});

// Service
rutter.addService({
  name: 'gcp-app-service',
  ports: [{ port: 80, targetPort: 8080 }]
});

// Load balancer ingress
rutter.addGCELoadBalancerIngress({
  name: 'gcp-app-ingress',
  host: 'app.example.com',
  serviceName: 'gcp-app-service',
  servicePort: 80,
  staticIPName: valuesRef('gcp.staticIP'),
  managedCertificate: valuesRef('gcp.sslCert'),
  sslRedirect: true
});

export default function run(outDir: string): void {
  rutter.write(outDir);
}
```

---

## Best Practices

### Security

- Always use Workload Identity instead of service account keys
- Enable SSL redirect for production ingresses
- Use managed SSL certificates for automatic renewal
- Apply least-privilege IAM permissions

### Performance

- Choose appropriate Filestore tiers based on performance requirements
- Use regional persistent disks for high availability
- Configure backend services for optimal load balancing

### Cost Optimization

- Use standard tier Filestore for development environments
- Reserve static IP addresses to avoid ephemeral IP charges
- Monitor Filestore usage and resize as needed

### Monitoring

- Enable GKE monitoring and logging
- Set up alerts for Filestore capacity and performance
- Monitor ingress traffic and SSL certificate expiration

---

## Troubleshooting

### Common Issues

**Workload Identity not working:**

- Verify cluster has Workload Identity enabled
- Check IAM bindings between KSA and GSA
- Ensure correct annotations on ServiceAccount

**Ingress not accessible:**

- Verify static IP is reserved and global
- Check DNS configuration
- Ensure managed certificate is provisioned

**Filestore mount failures:**

- Verify network connectivity to Filestore instance
- Check Filestore instance is in same region/zone
- Ensure sufficient capacity available

### Debug Commands

```bash
# Check Workload Identity status
kubectl describe serviceaccount gcp-registry-sa

# Verify ingress status
kubectl describe ingress gcp-app-ingress

# Check Filestore PVC status
kubectl describe pvc app-shared-storage

# View Filestore instances
gcloud filestore instances list
```
