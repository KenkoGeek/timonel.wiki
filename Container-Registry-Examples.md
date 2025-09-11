# Container Registry Examples

Comprehensive examples for accessing container registries across AWS ECR, Azure ACR, and Google Artifact Registry using Timonel's cloud-specific ServiceAccount helpers.

## Overview

Timonel provides secure, credential-free access to container registries on all major cloud platforms:

- **AWS ECR**: Uses IAM Roles for Service Accounts (IRSA) with token-based authentication
- **Azure ACR**: Uses Workload Identity with Azure Active Directory integration
- **GCP Artifact Registry**: Uses Workload Identity with Google Cloud Service Account binding

All helpers follow cloud security best practices and eliminate the need for storing registry credentials in Kubernetes secrets.

---

## AWS ECR Examples

### Basic ECR Access

```typescript
import { Rutter, valuesRef } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'aws-ecr-app', version: '1.0.0' },
  defaultValues: {
    aws: {
      region: 'us-west-2',
      accountId: '123456789012',
      ecr: {
        roleArn: 'arn:aws:iam::123456789012:role/ECRAccessRole'
      }
    },
    image: {
      repository: '123456789012.dkr.ecr.us-west-2.amazonaws.com/my-app',
      tag: 'latest'
    }
  }
});

// ECR ServiceAccount
rutter.addAWSECRServiceAccount({
  name: 'ecr-access',
  roleArn: String(valuesRef('aws.ecr.roleArn')),
  region: String(valuesRef('aws.region')),
  tokenExpiration: 3600, // 1 hour
});

// Deployment using ECR image
rutter.addDeployment({
  name: 'app',
  image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`,
  replicas: 3,
  serviceAccountName: 'ecr-access',
  containerPort: 8080,
});

rutter.addService({
  name: 'app',
  ports: [{ port: 80, targetPort: 8080 }],
  selector: { 'app.kubernetes.io/name': 'app' }
});
```

### Multi-Repository ECR Access

```typescript
const rutter = new Rutter({
  meta: { name: 'microservices-ecr', version: '1.0.0' },
  defaultValues: {
    aws: {
      region: 'us-west-2',
      accountId: '123456789012',
      ecr: {
        roleArn: 'arn:aws:iam::123456789012:role/ECRMultiRepoRole'
      }
    },
    services: {
      frontend: {
        repository: '123456789012.dkr.ecr.us-west-2.amazonaws.com/frontend',
        tag: 'v1.2.0'
      },
      backend: {
        repository: '123456789012.dkr.ecr.us-west-2.amazonaws.com/backend',
        tag: 'v2.1.0'
      },
      worker: {
        repository: '123456789012.dkr.ecr.us-west-2.amazonaws.com/worker',
        tag: 'v1.5.0'
      }
    }
  }
});

// Shared ECR access for all services
rutter.addAWSECRServiceAccount({
  name: 'microservices-ecr',
  roleArn: String(valuesRef('aws.ecr.roleArn')),
  region: String(valuesRef('aws.region')),
  tokenExpiration: 1800, // 30 minutes for security
  
  labels: {
    'app.kubernetes.io/component': 'container-registry',
    'security.policy': 'restricted'
  }
});

// Frontend service
rutter.addDeployment({
  name: 'frontend',
  image: `${valuesRef('services.frontend.repository')}:${valuesRef('services.frontend.tag')}`,
  replicas: 3,
  serviceAccountName: 'microservices-ecr',
  containerPort: 3000,
});

// Backend service
rutter.addDeployment({
  name: 'backend',
  image: `${valuesRef('services.backend.repository')}:${valuesRef('services.backend.tag')}`,
  replicas: 2,
  serviceAccountName: 'microservices-ecr',
  containerPort: 8080,
});

// Worker service
rutter.addDeployment({
  name: 'worker',
  image: `${valuesRef('services.worker.repository')}:${valuesRef('services.worker.tag')}`,
  replicas: 5,
  serviceAccountName: 'microservices-ecr',
  env: [
    { name: 'WORKER_CONCURRENCY', value: '10' }
  ]
});
```

### ECR with Cross-Account Access

```typescript
const rutter = new Rutter({
  meta: { name: 'cross-account-ecr', version: '1.0.0' },
  defaultValues: {
    aws: {
      region: 'us-east-1',
      ecr: {
        // Role in current account that can assume role in ECR account
        roleArn: 'arn:aws:iam::111111111111:role/CrossAccountECRRole'
      }
    },
    image: {
      // ECR repository in different account
      repository: '222222222222.dkr.ecr.us-east-1.amazonaws.com/shared-app',
      tag: 'production'
    }
  }
});

rutter.addAWSECRServiceAccount({
  name: 'cross-account-ecr',
  roleArn: String(valuesRef('aws.ecr.roleArn')),
  region: String(valuesRef('aws.region')),
  tokenExpiration: 3600,
  
  annotations: {
    'eks.amazonaws.com/audience': 'sts.amazonaws.com',
    'description': 'Cross-account ECR access for shared images'
  }
});

rutter.addDeployment({
  name: 'shared-app',
  image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`,
  replicas: 2,
  serviceAccountName: 'cross-account-ecr',
  containerPort: 8080,
});
```

---

## Azure ACR Examples

### Basic ACR Access

```typescript
const rutter = new Rutter({
  meta: { name: 'azure-acr-app', version: '1.0.0' },
  defaultValues: {
    azure: {
      workloadIdentity: {
        clientId: '12345678-1234-1234-1234-123456789012',
        tenantId: '87654321-4321-4321-4321-210987654321'
      }
    },
    image: {
      repository: 'myregistry.azurecr.io/my-app',
      tag: 'latest'
    }
  }
});

// ACR ServiceAccount
rutter.addAzureACRServiceAccount({
  name: 'acr-access',
  clientId: String(valuesRef('azure.workloadIdentity.clientId')),
  tenantId: String(valuesRef('azure.workloadIdentity.tenantId')),
  tokenExpiration: 3600,
});

// Deployment using ACR image
rutter.addDeployment({
  name: 'app',
  image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`,
  replicas: 3,
  serviceAccountName: 'acr-access',
  containerPort: 8080,
});

rutter.addService({
  name: 'app',
  ports: [{ port: 80, targetPort: 8080 }],
  selector: { 'app.kubernetes.io/name': 'app' }
});
```

### Multi-Registry ACR Access

```typescript
const rutter = new Rutter({
  meta: { name: 'multi-acr-app', version: '1.0.0' },
  defaultValues: {
    azure: {
      workloadIdentity: {
        clientId: '12345678-1234-1234-1234-123456789012',
        tenantId: '87654321-4321-4321-4321-210987654321'
      }
    },
    registries: {
      production: 'prodregistry.azurecr.io',
      development: 'devregistry.azurecr.io'
    },
    services: {
      api: { registry: 'production', image: 'api', tag: 'v2.1.0' },
      frontend: { registry: 'production', image: 'frontend', tag: 'v1.5.0' },
      worker: { registry: 'development', image: 'worker', tag: 'latest' }
    }
  }
});

// Shared ACR access for multiple registries
rutter.addAzureACRServiceAccount({
  name: 'multi-acr-access',
  clientId: String(valuesRef('azure.workloadIdentity.clientId')),
  tenantId: String(valuesRef('azure.workloadIdentity.tenantId')),
  tokenExpiration: 1800, // 30 minutes
  
  labels: {
    'app.kubernetes.io/component': 'container-registry',
    'azure.workload.identity/use': 'true'
  }
});

// API service from production registry
rutter.addDeployment({
  name: 'api',
  image: `${valuesRef('registries.production')}/${valuesRef('services.api.image')}:${valuesRef('services.api.tag')}`,
  replicas: 3,
  serviceAccountName: 'multi-acr-access',
  containerPort: 8080,
});

// Frontend service from production registry
rutter.addDeployment({
  name: 'frontend',
  image: `${valuesRef('registries.production')}/${valuesRef('services.frontend.image')}:${valuesRef('services.frontend.tag')}`,
  replicas: 2,
  serviceAccountName: 'multi-acr-access',
  containerPort: 3000,
});

// Worker service from development registry
rutter.addDeployment({
  name: 'worker',
  image: `${valuesRef('registries.development')}/${valuesRef('services.worker.image')}:${valuesRef('services.worker.tag')}`,
  replicas: 1,
  serviceAccountName: 'multi-acr-access',
});
```

---

## GCP Artifact Registry Examples

### Basic Artifact Registry Access

```typescript
const rutter = new Rutter({
  meta: { name: 'gcp-artifact-registry-app', version: '1.0.0' },
  defaultValues: {
    gcp: {
      project: 'my-project',
      region: 'us-central1',
      serviceAccount: 'artifact-registry@my-project.iam.gserviceaccount.com'
    },
    image: {
      repository: 'us-central1-docker.pkg.dev/my-project/my-repo/my-app',
      tag: 'latest'
    }
  }
});

// Artifact Registry ServiceAccount
rutter.addGCPArtifactRegistryServiceAccount({
  name: 'artifact-registry-access',
  serviceAccountEmail: String(valuesRef('gcp.serviceAccount')),
  automountServiceAccountToken: true,
});

// Deployment using Artifact Registry image
rutter.addDeployment({
  name: 'app',
  image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`,
  replicas: 3,
  serviceAccountName: 'artifact-registry-access',
  containerPort: 8080,
});

rutter.addService({
  name: 'app',
  ports: [{ port: 80, targetPort: 8080 }],
  selector: { 'app.kubernetes.io/name': 'app' }
});
```

### Multi-Project Artifact Registry Access

```typescript
const rutter = new Rutter({
  meta: { name: 'multi-project-artifact-registry', version: '1.0.0' },
  defaultValues: {
    gcp: {
      serviceAccount: 'multi-project-access@my-project.iam.gserviceaccount.com'
    },
    images: {
      shared: {
        repository: 'us-central1-docker.pkg.dev/shared-project/shared-repo/shared-service',
        tag: 'v1.0.0'
      },
      internal: {
        repository: 'us-central1-docker.pkg.dev/my-project/internal-repo/internal-service',
        tag: 'latest'
      }
    }
  }
});

// Multi-project Artifact Registry access
rutter.addGCPArtifactRegistryServiceAccount({
  name: 'multi-project-access',
  serviceAccountEmail: String(valuesRef('gcp.serviceAccount')),
  
  labels: {
    'app.kubernetes.io/component': 'container-registry',
    'gcp.workload.identity/use': 'true'
  },
  annotations: {
    'iam.gke.io/gcp-service-account': String(valuesRef('gcp.serviceAccount'))
  },
  
  automountServiceAccountToken: true,
});

// Shared service from different project
rutter.addDeployment({
  name: 'shared-service',
  image: `${valuesRef('images.shared.repository')}:${valuesRef('images.shared.tag')}`,
  replicas: 2,
  serviceAccountName: 'multi-project-access',
  containerPort: 8080,
});

// Internal service from same project
rutter.addDeployment({
  name: 'internal-service',
  image: `${valuesRef('images.internal.repository')}:${valuesRef('images.internal.tag')}`,
  replicas: 3,
  serviceAccountName: 'multi-project-access',
  containerPort: 9090,
});
```

---

## Multi-Cloud Container Registry Example

### Hybrid Cloud Deployment

```typescript
const rutter = new Rutter({
  meta: { name: 'multi-cloud-registry', version: '1.0.0' },
  defaultValues: {
    cloud: {
      provider: 'aws', // or 'azure', 'gcp'
    },
    aws: {
      region: 'us-west-2',
      ecr: {
        roleArn: 'arn:aws:iam::123456789012:role/ECRRole',
        repository: '123456789012.dkr.ecr.us-west-2.amazonaws.com/app'
      }
    },
    azure: {
      workloadIdentity: {
        clientId: '12345678-1234-1234-1234-123456789012',
        tenantId: '87654321-4321-4321-4321-210987654321'
      },
      acr: {
        repository: 'myregistry.azurecr.io/app'
      }
    },
    gcp: {
      serviceAccount: 'artifact-registry@my-project.iam.gserviceaccount.com',
      artifactRegistry: {
        repository: 'us-central1-docker.pkg.dev/my-project/my-repo/app'
      }
    },
    image: {
      tag: 'v1.0.0'
    }
  }
});

// Conditional ServiceAccount creation based on cloud provider
const cloudProvider = String(valuesRef('cloud.provider'));

if (cloudProvider === 'aws') {
  rutter.addAWSECRServiceAccount({
    name: 'registry-access',
    roleArn: String(valuesRef('aws.ecr.roleArn')),
    region: String(valuesRef('aws.region')),
    tokenExpiration: 3600,
  });
} else if (cloudProvider === 'azure') {
  rutter.addAzureACRServiceAccount({
    name: 'registry-access',
    clientId: String(valuesRef('azure.workloadIdentity.clientId')),
    tenantId: String(valuesRef('azure.workloadIdentity.tenantId')),
    tokenExpiration: 3600,
  });
} else if (cloudProvider === 'gcp') {
  rutter.addGCPArtifactRegistryServiceAccount({
    name: 'registry-access',
    serviceAccountEmail: String(valuesRef('gcp.serviceAccount')),
    automountServiceAccountToken: true,
  });
}

// Conditional image repository based on cloud provider
let imageRepository: string;
if (cloudProvider === 'aws') {
  imageRepository = String(valuesRef('aws.ecr.repository'));
} else if (cloudProvider === 'azure') {
  imageRepository = String(valuesRef('azure.acr.repository'));
} else {
  imageRepository = String(valuesRef('gcp.artifactRegistry.repository'));
}

// Deployment works across all cloud providers
rutter.addDeployment({
  name: 'multi-cloud-app',
  image: `${imageRepository}:${valuesRef('image.tag')}`,
  replicas: 3,
  serviceAccountName: 'registry-access',
  containerPort: 8080,
  
  env: [
    { name: 'CLOUD_PROVIDER', value: cloudProvider }
  ]
});

rutter.addService({
  name: 'multi-cloud-app',
  ports: [{ port: 80, targetPort: 8080 }],
  selector: { 'app.kubernetes.io/name': 'multi-cloud-app' }
});
```

---

## Prerequisites and Setup

### AWS ECR Setup

```bash
# Create IAM role for ECR access
aws iam create-role \
  --role-name ECRAccessRole \
  --assume-role-policy-document file://trust-policy.json

# Attach ECR read policy
aws iam attach-role-policy \
  --role-name ECRAccessRole \
  --policy-arn arn:aws:iam::aws:policy/AmazonEC2ContainerRegistryReadOnly

# Create ECR repository
aws ecr create-repository --repository-name my-app --region us-west-2
```

### Azure ACR Setup

```bash
# Create service principal for ACR access
az ad sp create-for-rbac --name "acr-access-sp"

# Assign AcrPull role to service principal
az role assignment create \
  --assignee <service-principal-id> \
  --role AcrPull \
  --scope /subscriptions/<subscription-id>/resourceGroups/<rg>/providers/Microsoft.ContainerRegistry/registries/<acr-name>

# Create ACR repository
az acr create --resource-group myResourceGroup --name myregistry --sku Basic
```

### GCP Artifact Registry Setup

```bash
# Create service account
gcloud iam service-accounts create artifact-registry \
  --display-name="Artifact Registry Access"

# Grant Artifact Registry Reader role
gcloud projects add-iam-policy-binding my-project \
  --member="serviceAccount:artifact-registry@my-project.iam.gserviceaccount.com" \
  --role="roles/artifactregistry.reader"

# Create Artifact Registry repository
gcloud artifacts repositories create my-repo \
  --repository-format=docker \
  --location=us-central1
```

---

## Security Best Practices

### Token Expiration

```typescript
// Short-lived tokens for high-security environments
rutter.addAWSECRServiceAccount({
  name: 'secure-ecr-access',
  roleArn: 'arn:aws:iam::123456789012:role/ECRRole',
  region: 'us-west-2',
  tokenExpiration: 900, // 15 minutes minimum
});

// Standard tokens for production workloads
rutter.addAzureACRServiceAccount({
  name: 'production-acr-access',
  clientId: '12345678-1234-1234-1234-123456789012',
  tenantId: '87654321-4321-4321-4321-210987654321',
  tokenExpiration: 3600, // 1 hour
});
```

### Least Privilege Access

```typescript
// Repository-specific access
rutter.addAWSECRServiceAccount({
  name: 'app-specific-ecr',
  roleArn: 'arn:aws:iam::123456789012:role/AppSpecificECRRole', // Limited to specific repositories
  region: 'us-west-2',
  tokenExpiration: 3600,
  
  labels: {
    'security.policy': 'restricted',
    'access.scope': 'repository-specific'
  }
});
```

### Network Security

```typescript
// Private registry access with network policies
rutter.addNetworkPolicy({
  name: 'registry-access-policy',
  podSelector: {
    matchLabels: { 'app.kubernetes.io/component': 'container-registry' }
  },
  egress: [{
    to: [{ namespaceSelector: {} }],
    ports: [{ protocol: 'TCP', port: 443 }] // HTTPS only
  }]
});
```

---

## Troubleshooting

### Common Issues

#### AWS ECR Authentication Failures

```bash
# Check IRSA configuration
kubectl describe sa ecr-access

# Verify token expiration
kubectl get sa ecr-access -o yaml | grep token-expiration

# Test ECR access from pod
kubectl exec -it <pod-name> -- aws ecr get-login-token --region us-west-2
```

#### Azure ACR Authentication Failures

```bash
# Check Workload Identity configuration
kubectl describe sa acr-access

# Verify Azure annotations
kubectl get sa acr-access -o yaml | grep azure.workload.identity

# Test ACR access from pod
kubectl exec -it <pod-name> -- az acr login --name myregistry
```

#### GCP Artifact Registry Authentication Failures

```bash
# Check Workload Identity configuration
kubectl describe sa artifact-registry-access

# Verify GCP annotations
kubectl get sa artifact-registry-access -o yaml | grep iam.gke.io

# Test Artifact Registry access from pod
kubectl exec -it <pod-name> -- gcloud auth list
```

---

## Next Steps

- **[Multi-Cloud Support](Multi-Cloud-Support)** - Cross-cloud deployment strategies
- **[AWS Integration](AWS-Integration)** - Complete EKS deployment guide
- **[Azure Integration](Azure-Integration)** - Complete AKS deployment guide
- **[GKE Integration](GKE-Integration)** - Complete GKE deployment guide
- **[Security Best Practices](Best-Practices)** - Production security guidelines