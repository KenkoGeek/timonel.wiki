# Azure Integration

Comprehensive guide for deploying applications on Azure Kubernetes Service (AKS) using Timonel's Azure-specific helpers.

> **✅ RESTORATION COMPLETE**: All original Azure methods have been restored with exact names and functionality. No breaking changes - all existing code continues to work.

## Table of Contents

- [Overview](#overview)
- [Prerequisites](#prerequisites)
- [Workload Identity](#workload-identity)
- [Key Vault Integration](#key-vault-integration)
- [Storage Solutions](#storage-solutions)
- [Container Registry](#container-registry)
- [Application Gateway](#application-gateway)
- [Complete Examples](#complete-examples)
- [Security Best Practices](#security-best-practices)
- [Troubleshooting](#troubleshooting)

---

## Overview

Timonel provides production-ready Azure helpers that follow Microsoft's security best practices and AKS recommendations. All helpers include:

- **Security-first design** with input validation and secure defaults
- **Workload Identity integration** for credential-free authentication
- **Comprehensive error handling** with detailed validation messages
- **Production-ready configurations** optimized for AKS

---

## Prerequisites

### Required AKS Features

```bash
# Enable Workload Identity (required for most helpers)
az aks update \
  --resource-group myResourceGroup \
  --name myAKSCluster \
  --enable-workload-identity \
  --enable-oidc-issuer

# Enable CSI Secret Store Driver (for Key Vault integration)
az aks enable-addons \
  --resource-group myResourceGroup \
  --name myAKSCluster \
  --addons azure-keyvault-secrets-provider

# Enable Application Gateway Ingress Controller
az aks enable-addons \
  --resource-group myResourceGroup \
  --name myAKSCluster \
  --addons ingress-appgw \
  --appgw-name myApplicationGateway
```

### Azure Resources Setup

```bash
# Create managed identity for Workload Identity
az identity create \
  --resource-group myResourceGroup \
  --name myWorkloadIdentity

# Create Key Vault
az keyvault create \
  --resource-group myResourceGroup \
  --name myKeyVault \
  --enable-rbac-authorization

# Create storage account for Azure Files
az storage account create \
  --resource-group myResourceGroup \
  --name mystorageaccount \
  --sku Premium_LRS \
  --kind FileStorage
```

---

## Workload Identity

### Basic Setup

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' },
});

// Create ServiceAccount with Workload Identity
rutter.addAzureWorkloadIdentityServiceAccount({
  name: 'app-identity',
  clientId: '12345678-1234-1234-1234-123456789012', // Managed Identity Client ID
  tenantId: '87654321-4321-4321-4321-210987654321', // Azure Tenant ID
  tokenExpiration: 3600, // 1 hour (3600-86400 seconds)
});
```

### Advanced Configuration

```typescript
// ServiceAccount with multiple integrations
rutter.addAzureWorkloadIdentityServiceAccount({
  name: 'multi-service-identity',
  clientId: '12345678-1234-1234-1234-123456789012',
  tenantId: '87654321-4321-4321-4321-210987654321',
  tokenExpiration: 7200, // 2 hours
  
  // Additional configuration
  labels: {
    'app.kubernetes.io/component': 'identity',
    'security.policy': 'restricted',
  },
  annotations: {
    'azure.workload.identity/skip-containers': 'init-container',
  },
  
  // Security settings
  automountServiceAccountToken: true,
  imagePullSecrets: ['acr-secret'],
});
```

---

## Key Vault Integration

### Basic Secret Mounting

```typescript
// Mount secrets from Azure Key Vault
rutter.addAzureKeyVaultSecretProviderClass({
  name: 'app-secrets',
  keyVaultName: 'my-production-keyvault',
  tenantId: '87654321-4321-4321-4321-210987654321',
  
  objects: [
    {
      objectName: 'database-connection-string',
      objectType: 'secret',
      objectAlias: 'DB_CONNECTION_STRING', // Environment variable name
    },
    {
      objectName: 'api-key',
      objectType: 'secret',
      objectVersion: 'latest', // Specific version
    },
    {
      objectName: 'ssl-certificate',
      objectType: 'cert',
      objectAlias: 'SSL_CERT',
    },
  ],
  
  // Authentication via Workload Identity
  userAssignedIdentityID: '12345678-1234-1234-1234-123456789012',
  cloudName: 'AzurePublicCloud',
});
```

### Multi-Environment Setup

```typescript
// Development environment
rutter.addAzureKeyVaultSecretProviderClass({
  name: 'dev-secrets',
  keyVaultName: 'my-dev-keyvault',
  tenantId: '87654321-4321-4321-4321-210987654321',
  objects: [
    { objectName: 'dev-database-password', objectType: 'secret' },
    { objectName: 'dev-api-key', objectType: 'secret' },
  ],
  userAssignedIdentityID: 'dev-identity-client-id',
});

// Production environment
rutter.addAzureKeyVaultSecretProviderClass({
  name: 'prod-secrets',
  keyVaultName: 'my-prod-keyvault',
  tenantId: '87654321-4321-4321-4321-210987654321',
  objects: [
    { objectName: 'prod-database-password', objectType: 'secret' },
    { objectName: 'prod-api-key', objectType: 'secret' },
    { objectName: 'ssl-certificate', objectType: 'cert' },
  ],
  userAssignedIdentityID: 'prod-identity-client-id',
});
```

---

## Storage Solutions

### Azure Disk Storage Classes

```typescript
// High-performance database storage
rutter.addAzureDiskStorageClass({
  name: 'database-storage',
  skuName: 'Premium_ZRS', // Zone-redundant for HA
  fsType: 'ext4',
  cachingMode: 'ReadWrite',
  
  // Performance tuning
  diskIOPSReadWrite: 5000,
  diskMBpsReadWrite: 200,
  enableBursting: true,
  
  // Security
  networkAccessPolicy: 'AllowPrivate',
  diskEncryptionType: 'EncryptionAtRestWithPlatformAndCustomerKeys',
  
  // Management
  allowVolumeExpansion: true,
  volumeBindingMode: 'WaitForFirstConsumer',
  reclaimPolicy: 'Retain',
  
  tags: {
    Environment: 'production',
    Application: 'database',
    CostCenter: 'engineering',
  },
});

// General application storage
rutter.addAzureDiskStorageClass({
  name: 'app-storage',
  skuName: 'StandardSSD_LRS',
  fsType: 'ext4',
  cachingMode: 'ReadOnly',
  allowVolumeExpansion: true,
  volumeBindingMode: 'WaitForFirstConsumer',
});
```

### Azure Files for Shared Storage

```typescript
// Premium SMB shares for Windows/Linux compatibility
rutter.addAzureFilesStorageClass({
  name: 'shared-premium-smb',
  skuName: 'Premium_LRS',
  protocol: 'smb',
  allowSharedAccess: true,
  
  // Network security
  networkEndpointType: 'privateEndpoint',
  
  // Storage account configuration
  resourceGroup: 'storage-rg',
  location: 'East US 2',
  
  // Mount options for performance
  mountOptions: [
    'dir_mode=0755',
    'file_mode=0644',
    'cache=strict',
    'actimeo=30',
  ],
});

// NFS shares for Linux-only workloads
rutter.addAzureFilesStorageClass({
  name: 'shared-nfs',
  skuName: 'Premium_LRS',
  protocol: 'nfs',
  mountPermissions: '0755',
  rootSquashType: 'RootSquash', // Security best practice
  allowVolumeExpansion: true,
});

// Static provisioning for existing shares
rutter.addAzureFilesPersistentVolume({
  name: 'legacy-data-pv',
  capacity: '500Gi',
  storageAccount: 'legacystorageaccount',
  shareName: 'legacy-data',
  resourceGroup: 'legacy-rg',
  protocol: 'smb',
  secretName: 'azure-files-secret',
  secretNamespace: 'default',
  accessModes: ['ReadWriteMany'],
  reclaimPolicy: 'Retain',
});
```

---

## Container Registry

### Basic ACR Integration

```typescript
// ServiceAccount for ACR access
rutter.addAzureACRServiceAccount({
  name: 'acr-puller',
  acrName: 'mycompanyregistry',
  resourceGroup: 'acr-rg',
  
  // Optional: Enhanced security with Workload Identity
  clientId: '12345678-1234-1234-1234-123456789012',
  tenantId: '87654321-4321-4321-4321-210987654321',
  
  labels: {
    'app.kubernetes.io/component': 'registry-access',
  },
});
```

### Multi-Registry Setup

```typescript
// Development registry access
rutter.addAzureACRServiceAccount({
  name: 'dev-acr-access',
  acrName: 'devregistry',
  resourceGroup: 'dev-rg',
  clientId: 'dev-identity-client-id',
  tenantId: '87654321-4321-4321-4321-210987654321',
});

// Production registry access
rutter.addAzureACRServiceAccount({
  name: 'prod-acr-access',
  acrName: 'prodregistry',
  resourceGroup: 'prod-rg',
  clientId: 'prod-identity-client-id',
  tenantId: '87654321-4321-4321-4321-210987654321',
});
```

---

## Application Gateway

### Production-Ready Ingress

```typescript
rutter.addAzureAGICIngress({
  name: 'production-gateway',
  
  // Routing rules
  rules: [
    {
      host: 'api.mycompany.com',
      paths: [{
        path: '/api/v1/*',
        pathType: 'Prefix',
        backend: {
          service: { name: 'api-service', port: { number: 8080 } }
        },
      }],
    },
    {
      host: 'app.mycompany.com',
      paths: [{
        path: '/*',
        pathType: 'Prefix',
        backend: {
          service: { name: 'frontend-service', port: { number: 80 } }
        },
      }],
    },
  ],
  
  // SSL/TLS Configuration
  tls: [{
    hosts: ['api.mycompany.com', 'app.mycompany.com'],
    secretName: 'wildcard-tls-secret',
  }],
  sslRedirect: true,
  appgwSslCertificate: 'wildcard-mycompany-com',
  appgwTrustedRootCertificate: ['internal-ca-root'],
  
  // Backend Configuration
  backendProtocol: 'https',
  backendPathPrefix: '/internal',
  backendHostname: 'internal.mycompany.com',
  
  // Health Monitoring
  healthProbePath: '/health',
  healthProbeInterval: 30,
  healthProbeTimeout: 5,
  healthProbeUnhealthyThreshold: 3,
  healthProbeStatusCodes: '200-299,404',
  
  // Performance Optimization
  cookieBasedAffinity: true,
  requestTimeout: 60,
  connectionDraining: true,
  connectionDrainingTimeout: 300,
  
  // Security Features
  wafPolicyForPath: '/subscriptions/12345678-1234-1234-1234-123456789012/resourceGroups/security-rg/providers/Microsoft.Network/applicationGatewayWebApplicationFirewallPolicies/production-waf',
  
  // Advanced Configuration
  usePrivateIp: false,
  overrideFrontendPort: 443,
  hostnameExtension: ['*.internal.mycompany.com', '*.staging.mycompany.com'],
  rewriteRuleSet: 'api-path-rewrite',
  rulePriority: 100,
});
```

---

## Complete Examples

### Microservices Application

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'microservices-app', version: '1.0.0' },
  defaultValues: {
    image: { repository: 'myregistry.azurecr.io/app', tag: '1.0.0' },
    replicas: 3,
    resources: {
      requests: { cpu: '100m', memory: '128Mi' },
      limits: { cpu: '500m', memory: '512Mi' },
    },
  },
});

// 1. Workload Identity for secure Azure access
rutter.addAzureWorkloadIdentityServiceAccount({
  name: 'app-identity',
  clientId: '12345678-1234-1234-1234-123456789012',
  tenantId: '87654321-4321-4321-4321-210987654321',
});

// 2. Key Vault secrets
rutter.addAzureKeyVaultSecretProviderClass({
  name: 'app-secrets',
  keyVaultName: 'microservices-keyvault',
  tenantId: '87654321-4321-4321-4321-210987654321',
  objects: [
    { objectName: 'database-connection', objectType: 'secret', objectAlias: 'DB_CONNECTION' },
    { objectName: 'redis-password', objectType: 'secret', objectAlias: 'REDIS_PASSWORD' },
    { objectName: 'jwt-secret', objectType: 'secret', objectAlias: 'JWT_SECRET' },
  ],
  userAssignedIdentityID: '12345678-1234-1234-1234-123456789012',
});

// 3. Storage for persistent data
rutter.addAzureDiskStorageClass({
  name: 'database-storage',
  skuName: 'Premium_ZRS',
  diskIOPSReadWrite: 3000,
  allowVolumeExpansion: true,
  tags: { Application: 'microservices', Environment: 'production' },
});

// 4. Shared storage for file uploads
rutter.addAzureFilesStorageClass({
  name: 'shared-uploads',
  skuName: 'Premium_LRS',
  protocol: 'smb',
  allowSharedAccess: true,
});

// 5. ACR access for image pulling
rutter.addAzureACRServiceAccount({
  name: 'acr-access',
  acrName: 'myregistry',
  resourceGroup: 'container-rg',
  clientId: '12345678-1234-1234-1234-123456789012',
  tenantId: '87654321-4321-4321-4321-210987654321',
});

// 6. Application Gateway for external access
rutter.addAzureAGICIngress({
  name: 'app-gateway',
  rules: [{
    host: 'api.mycompany.com',
    paths: [{
      path: '/*',
      pathType: 'Prefix',
      backend: { service: { name: 'api-service', port: { number: 8080 } } },
    }],
  }],
  sslRedirect: true,
  healthProbePath: '/health',
  appgwSslCertificate: 'api-ssl-cert',
});

// 7. Application deployment
rutter.addDeployment({
  name: 'api-service',
  image: '{{ .Values.image.repository }}:{{ .Values.image.tag }}',
  replicas: 3,
  serviceAccountName: 'app-identity',
  containerPort: 8080,
  
  // Mount secrets from Key Vault
  volumes: [{
    name: 'secrets-store',
    csi: {
      driver: 'secrets-store.csi.k8s.io',
      readOnly: true,
      volumeAttributes: {
        secretProviderClass: 'app-secrets',
      },
    },
  }],
  volumeMounts: [{
    name: 'secrets-store',
    mountPath: '/mnt/secrets-store',
    readOnly: true,
  }],
  
  resources: '{{ .Values.resources | toYaml | nindent 12 }}',
});

// 8. Service for internal communication
rutter.addService({
  name: 'api-service',
  ports: [{ port: 8080, targetPort: 8080 }],
  selector: { 'app.kubernetes.io/name': 'api-service' },
});

export default function run(outDir: string) {
  rutter.write(outDir);
}
```

---

## Security Best Practices

### Input Validation

All Azure helpers include comprehensive input validation:

```typescript
// ✅ Valid UUID formats are enforced
rutter.addAzureWorkloadIdentityServiceAccount({
  name: 'valid-identity',
  clientId: '12345678-1234-1234-1234-123456789012', // Valid UUID
  tenantId: '87654321-4321-4321-4321-210987654321', // Valid UUID
});

// ❌ This will throw an error
rutter.addAzureWorkloadIdentityServiceAccount({
  name: 'invalid-identity',
  clientId: 'invalid-uuid', // Error: Invalid client ID format
  tenantId: 'invalid-uuid', // Error: Invalid tenant ID format
});
```

### Path Traversal Protection

```typescript
// ✅ Safe object names
rutter.addAzureKeyVaultSecretProviderClass({
  name: 'safe-secrets',
  keyVaultName: 'my-keyvault',
  tenantId: '87654321-4321-4321-4321-210987654321',
  objects: [
    { objectName: 'database-password', objectType: 'secret' }, // Safe
    { objectName: 'api/v1/key', objectType: 'secret' }, // Safe
  ],
});

// ❌ This will throw an error
rutter.addAzureKeyVaultSecretProviderClass({
  name: 'unsafe-secrets',
  keyVaultName: 'my-keyvault',
  tenantId: '87654321-4321-4321-4321-210987654321',
  objects: [
    { objectName: '../../../etc/passwd', objectType: 'secret' }, // Error: Path traversal detected
  ],
});
```

### Network Security

```typescript
// Default to private network access
rutter.addAzureDiskStorageClass({
  name: 'secure-storage',
  skuName: 'Premium_LRS',
  networkAccessPolicy: 'AllowPrivate', // Default secure setting
});

// Use private endpoints for Azure Files
rutter.addAzureFilesStorageClass({
  name: 'secure-files',
  skuName: 'Premium_LRS',
  networkEndpointType: 'privateEndpoint', // Enhanced security
});
```

---

## Troubleshooting

### Common Issues

#### Workload Identity Not Working

```bash
# Check if Workload Identity is enabled
az aks show --resource-group myRG --name myCluster --query "oidcIssuerProfile.enabled"

# Verify managed identity exists
az identity show --resource-group myRG --name myIdentity

# Check federated credentials
az identity federated-credential list --resource-group myRG --identity-name myIdentity
```

#### Key Vault Access Denied

```bash
# Check Key Vault permissions
az keyvault show --name myKeyVault --query "properties.enableRbacAuthorization"

# Verify role assignments
az role assignment list --assignee <managed-identity-principal-id> --scope /subscriptions/<sub-id>/resourceGroups/<rg>/providers/Microsoft.KeyVault/vaults/<kv-name>
```

#### Storage Class Issues

```bash
# Check CSI drivers
kubectl get csidriver

# Verify storage class
kubectl describe storageclass <storage-class-name>

# Check PVC status
kubectl describe pvc <pvc-name>
```

### Debug Commands

```bash
# Check Workload Identity pods
kubectl get pods -n azure-workload-identity-system

# Verify CSI Secret Store driver
kubectl get pods -n kube-system -l app=secrets-store-csi-driver

# Check Application Gateway Ingress Controller
kubectl get pods -n kube-system -l app=ingress-appgw
```

---

## Next Steps

- **[Examples](Examples)** - More complete deployment examples
- **[Network Security](Network-Security)** - NetworkPolicy patterns for Azure
- **[Best Practices](Best-Practices)** - Production deployment guidelines
- **[Multi-Cloud Support](Multi-Cloud-Support)** - Cross-cloud deployment strategies