# GCPArtifactRegistryServiceAccount Example

Create ServiceAccounts with GCP Artifact Registry access using Workload Identity.

## addGCPArtifactRegistryServiceAccount

Creates a ServiceAccount with Artifact Registry access for pulling container images.

```typescript
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel/lib/helm';

const rutter = new Rutter({
  meta: { name: 'artifact-registry-example', version: '1.0.0' },
  defaultValues: {
    gcp: {
      project: 'my-gcp-project',
      region: 'us-central1',
      serviceAccount: 'artifact-registry-sa@my-gcp-project.iam.gserviceaccount.com'
    }
  }
});

// Artifact Registry access for application pods
rutter.addGCPArtifactRegistryServiceAccount({
  name: 'artifact-registry-sa',
  googleServiceAccount: valuesRef('gcp.serviceAccount'),
  automountServiceAccountToken: true,
  labels: {
    'app.kubernetes.io/component': 'artifact-registry-access'
  }
});

// Artifact Registry access with image pull secrets
rutter.addGCPArtifactRegistryServiceAccount({
  name: 'app-registry-sa',
  googleServiceAccount: `app-registry@${valuesRef('gcp.project')}.iam.gserviceaccount.com`,
  imagePullSecrets: [
    { name: 'gcr-json-key' }
  ],
  annotations: {
    'description': 'ServiceAccount for Artifact Registry image pulling'
  }
});
```

## Generated YAML

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: artifact-registry-sa
  labels:
    app.kubernetes.io/component: artifact-registry-access
  annotations:
    iam.gke.io/gcp-service-account: "{{ .Values.gcp.serviceAccount }}"
spec:
  automountServiceAccountToken: true
```

## Required GCP IAM Roles

```bash
# Grant Artifact Registry Reader role
gcloud projects add-iam-policy-binding PROJECT_ID \
  --member="serviceAccount:artifact-registry-sa@PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/artifactregistry.reader"

# Allow Workload Identity binding
gcloud iam service-accounts add-iam-policy-binding \
  artifact-registry-sa@PROJECT_ID.iam.gserviceaccount.com \
  --role roles/iam.workloadIdentityUser \
  --member "serviceAccount:PROJECT_ID.svc.id.goog[NAMESPACE/artifact-registry-sa]"
```

## Workload Identity Setup

```bash
# Enable Workload Identity on cluster
gcloud container clusters update CLUSTER_NAME \
  --workload-pool=PROJECT_ID.svc.id.goog

# Enable on node pool
gcloud container node-pools update NODEPOOL_NAME \
  --cluster=CLUSTER_NAME \
  --workload-metadata=GKE_METADATA
```

## Usage in Deployment

```typescript
rutter.addDeployment({
  name: 'my-app',
  image: `${valuesRef('gcp.region')}-docker.pkg.dev/${valuesRef('gcp.project')}/my-repo/my-app:latest`,
  serviceAccountName: 'artifact-registry-sa',
  replicas: 3
});
```

## Parameters

- `name`: ServiceAccount name
- `googleServiceAccount`: GCP service account email
- `automountServiceAccountToken`: Mount token (optional)
- `imagePullSecrets`: Image pull secrets (optional)
- `labels`: Resource labels (optional)
- `annotations`: Additional annotations (optional)

## Prerequisites

1. GKE cluster with Workload Identity enabled
2. GCP service account with Artifact Registry permissions
3. Workload Identity binding configured
4. Artifact Registry repositories in same GCP project

## Common Registry URLs

```typescript
// Artifact Registry (recommended)
`${region}-docker.pkg.dev/${project}/${repository}/${image}:${tag}`

// Container Registry (legacy)
`gcr.io/${project}/${image}:${tag}`
`us.gcr.io/${project}/${image}:${tag}`
`eu.gcr.io/${project}/${image}:${tag}`
`asia.gcr.io/${project}/${image}:${tag}`
```

## Best Practices

1. Use Artifact Registry over Container Registry
2. Scope permissions to specific repositories
3. Use regional registries for better performance
4. Monitor access logs for security
5. Regularly rotate service account keys
