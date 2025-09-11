# Multi-Cloud Support

Timonel provides cloud-specific helpers for major Kubernetes platforms with production-ready defaults and security-first design.

## Overview

- **[AWS Support](#aws-support)** - EKS-specific resources and integrations
- **[Azure Support](#azure-support)** - AKS-specific resources and integrations  
- **[GCP Support](#gcp-support)** - GKE-specific resources and integrations

> **✅ RESTORATION COMPLETE**: All original Azure methods have been restored with exact names and functionality. New GCP methods added as non-breaking additions.

---

## AWS Support

Comprehensive Amazon EKS integration with AWS-native services.

### Available Helpers

#### Identity & Access Management
- `addAWSIRSAServiceAccount()` - IAM Roles for Service Accounts (IRSA)
- `addAWSECRServiceAccount()` - Amazon Elastic Container Registry access
- `addServiceAccount()` - General ServiceAccount with AWS annotations

#### Storage Solutions
- `addAWSEBSStorageClass()` - Elastic Block Store (EBS) storage classes
- `addAWSEBSPersistentVolumeClaim()` - EBS persistent volume claims
- `addAWSEFSStorageClass()` - Elastic File System (EFS) storage classes
- `addAWSEFSPersistentVolume()` - EFS persistent volumes
- `addAWSEFSPersistentVolumeClaim()` - EFS persistent volume claims

#### Load Balancing & Ingress
- `addAWSALBIngress()` - Application Load Balancer (ALB) ingress

#### Secrets Management
- `addAWSSecretProviderClass()` - AWS Secrets Manager and Parameter Store integration

### Key Features
- **IRSA Integration** - Secure, credential-free access to AWS services
- **EBS GP3 Optimization** - Latest generation storage with performance tuning
- **EFS Multi-AZ** - Shared storage across availability zones
- **ALB Advanced Features** - SSL termination, health checks, and target groups
- **Secrets Manager CSI** - Mount secrets as volumes or environment variables

**📖 [Complete AWS Integration Guide →](AWS-Integration)**

---

## Azure Support

Comprehensive Azure Kubernetes Service (AKS) integration with Microsoft security best practices.

### Available Helpers

#### Identity & Access Management
- `addAzureWorkloadIdentityServiceAccount()` - Azure Workload Identity
- `addServiceAccount()` - General ServiceAccount with Azure annotations
- `addAzureACRServiceAccount()` - Azure Container Registry access

#### Secrets Management
- `addAzureKeyVaultSecretProviderClass()` - Azure Key Vault CSI integration

#### Storage Solutions
- `addAzureDiskStorageClass()` - Azure Disk storage classes (Premium ZRS, Ultra SSD)
- `addAzureFilesStorageClass()` - Azure Files storage classes (SMB, NFS)
- `addAzureFilesPersistentVolume()` - Azure Files persistent volumes
- `addAzureFilesPersistentVolumeClaim()` - Azure Files persistent volume claims

#### Load Balancing & Ingress
- `addAzureAGICIngress()` - Application Gateway Ingress Controller (AGIC)

### Key Features
- **Workload Identity** - Credential-free authentication to Azure services
- **Key Vault Integration** - Secure secret mounting with CSI driver
- **Premium ZRS Storage** - Zone-redundant storage for high availability
- **Azure Files NFS** - POSIX-compliant shared storage for Linux workloads
- **AGIC Advanced Features** - WAF policies, SSL profiles, and health probes
- **Security Validation** - Input validation and path traversal protection

**📖 [Complete Azure Integration Guide →](Azure-Integration)**

---

## GCP Support

Comprehensive Google Kubernetes Engine (GKE) integration with Google Cloud security best practices.

### Available Helpers

#### Identity & Access Management
- `addGCPArtifactRegistryServiceAccount()` - Google Artifact Registry access with Workload Identity
- `addServiceAccount()` - General ServiceAccount with GCP annotations

#### Load Balancing & Ingress
- `addGCELoadBalancerIngress()` - Google Cloud Load Balancer with static IP and managed SSL certificates

#### Storage Solutions
- `addGCPFilestoreStorageClass()` - Google Cloud Filestore NFS with multiple performance tiers

### Key Features
- **Workload Identity** - Credential-free authentication to Google Cloud services
- **Static IP & SSL** - Reserved IP addresses and Google-managed SSL certificates
- **Filestore NFS** - Fully managed NFS with standard, premium, and high-scale tiers
- **GCE Load Balancer** - Global load balancing with health checks and SSL termination
- **Security Validation** - Input validation and secure defaults

### Example Usage

```typescript
// GCP Filestore StorageClass
rutter.addGCPFilestoreStorageClass({
  name: 'gcp-filestore-premium',
  tier: 'premium',
  network: 'default',
  location: 'us-central1'
});

// GCE Load Balancer Ingress
rutter.addGCELoadBalancerIngress({
  name: 'gcp-ingress',
  host: 'app.example.com',
  serviceName: 'my-service',
  servicePort: 80,
  staticIPName: 'my-static-ip',
  managedCertificate: 'my-ssl-cert'
});

// Artifact Registry ServiceAccount
rutter.addGCPArtifactRegistryServiceAccount({
  name: 'gcp-registry-sa',
  googleServiceAccount: 'my-gsa@project.iam.gserviceaccount.com'
});
```

**📖 [Complete GKE Integration Guide →](GKE-Integration)**

---

## Cloud-Agnostic Patterns

### Conditional Cloud Resources

```typescript
const rutter = new Rutter({
  meta: { name: 'multi-cloud-app', version: '0.1.0' },
  defaultValues: {
    cloud: { provider: 'aws' }, // or 'azure', 'gcp'
    storage: { class: 'fast-ssd', size: '10Gi' },
  },
});

// Add cloud-specific storage based on provider
const cloudProvider = process.env.CLOUD_PROVIDER || 'aws';

switch (cloudProvider) {
  case 'aws':
    rutter.addAWSEBSStorageClass({
      name: 'fast-ssd',
      volumeType: 'gp3',
      encrypted: true,
    });
    break;
    
  case 'azure':
    rutter.addAzureDiskStorageClass({
      name: 'fast-ssd',
      skuName: 'Premium_ZRS',
      networkAccessPolicy: 'AllowPrivate',
    });
    break;
    
  case 'gcp':
    rutter.addGKEPersistentDiskStorageClass({
      name: 'fast-ssd',
      diskType: 'pd-ssd',
      allowVolumeExpansion: true,
    });
    break;
}
```

### Cross-Cloud Service Account Pattern

```typescript
// Universal service account with cloud-specific annotations
rutter.addServiceAccount({
  name: 'app-identity',
  
  // AWS IRSA
  awsRoleArn: process.env.AWS_ROLE_ARN,
  awsStsEndpointType: 'regional',
  
  // Azure Workload Identity
  azureClientId: process.env.AZURE_CLIENT_ID,
  azureTenantId: process.env.AZURE_TENANT_ID,
  
  // GCP Workload Identity
  gcpServiceAccountEmail: process.env.GCP_SERVICE_ACCOUNT,
});
```

### Container Registry Access Pattern

```typescript
// AWS ECR access
rutter.addAWSECRServiceAccount({
  name: 'ecr-access',
  roleArn: 'arn:aws:iam::123456789012:role/ECRAccessRole',
  region: 'us-west-2',
  tokenExpiration: 3600,
});

// Azure ACR access
rutter.addAzureACRServiceAccount({
  name: 'acr-access',
  clientId: '12345678-1234-1234-1234-123456789012',
  tenantId: '87654321-4321-4321-4321-210987654321',
  tokenExpiration: 3600,
});

// GCP Artifact Registry access
rutter.addGCPArtifactRegistryServiceAccount({
  name: 'artifact-registry-access',
  serviceAccountEmail: 'artifact-registry@my-project.iam.gserviceaccount.com',
});
```

## Comparison Matrix

| Feature | AWS | Azure | GCP |
|---------|-----|-------|-----|
| **Identity** | IRSA | Workload Identity | Workload Identity |
| **Secrets** | Secrets Manager | Key Vault | Secret Manager* |
| **Block Storage** | EBS (gp3, io2) | Managed Disks (Premium ZRS) | Persistent Disk |
| **File Storage** | EFS | Azure Files (SMB/NFS) | Filestore* |
| **Load Balancer** | ALB | Application Gateway | Cloud Load Balancer |
| **Container Registry** | ECR | ACR | Artifact Registry |
| **Security Validation** | ✅ | ✅ | ✅ |
| **Production Ready** | ✅ | ✅ | ✅ |



## Next Steps

- **[AWS Integration](AWS-Integration)** - Complete EKS deployment guide
- **[Azure Integration](Azure-Integration)** - Complete AKS deployment guide
- **[Examples](Examples)** - Cloud-specific deployment examples
- **[Network Security](Network-Security)** - Cross-cloud security patterns