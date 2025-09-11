# Architecture

Timonel uses a modular architecture that separates concerns and improves maintainability while providing a unified API for generating Helm charts.

## Overview

The architecture is built around specialized **Resource Providers** that handle different aspects of Kubernetes resource generation:

- **Core Resources**: Fundamental Kubernetes resources
- **Storage Resources**: Persistent volumes and storage classes
- **Cloud Providers**: AWS, Azure, GCP-specific integrations
- **Autoscaling Resources**: HPA, VPA, and Pod Disruption Budgets

## Architecture Diagram

```text
┌─────────────────────────────────────────────────────────────┐
│                        Rutter                              │
│                   (Main API Class)                         │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────┐  │
│  │  coreResources  │  │storageResources │  │awsResources │  │
│  │                 │  │                 │  │             │  │
│  │ • Deployment    │  │ • PV/PVC        │  │ • EBS/EFS   │  │
│  │ • Service       │  │ • StorageClass  │  │ • ALB       │  │
│  │ • ConfigMap     │  │                 │  │ • IRSA      │  │
│  │ • Secret        │  │                 │  │             │  │
│  └─────────────────┘  └─────────────────┘  └─────────────┘  │
│                                                             │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────┐  │
│  │ AzureResources  │  │  GCPResources   │  │AutoscalingR.│  │
│  │                 │  │                 │  │             │  │
│  │ • AGIC          │  │ • GKE WI        │  │ • HPA/VPA   │  │
│  │ • Key Vault     │  │ • GCE LB        │  │ • PDB       │  │
│  │ • Workload ID   │  │ • Artifact Reg. │  │             │  │
│  └─────────────────┘  └─────────────────┘  └─────────────┘  │
├─────────────────────────────────────────────────────────────┤
│                baseResourceProvider                         │
│           (Common validation & utilities)                   │
└─────────────────────────────────────────────────────────────┘
```

## Core Components

### BaseResourceProvider

The foundation class that provides:

- **Kubernetes Naming Validation**: Ensures resource names follow RFC 1123
- **Label Validation**: Validates Kubernetes label format and length
- **Common Utilities**: Standardized ApiObject creation
- **Security**: Input sanitization and validation

```typescript
export abstract class BaseResourceProvider {
  constructor(public readonly chart: Chart) {}
  
  protected validateKubernetesName(name: string, resourceType: string): void
  protected validateLabels(labels: Record<string, string>, resourceType: string): void
  protected createApiObject(name: string, apiVersion: string, kind: string, spec: Record<string, unknown>): ApiObject
}
```

### coreResources

Handles fundamental Kubernetes resources:

```typescript
export class CoreResources extends BaseResourceProvider {
  addDeployment(spec: DeploymentSpec): ApiObject
  addService(spec: ServiceSpec): ApiObject
  addConfigMap(spec: ConfigMapSpec): ApiObject
  addSecret(spec: SecretSpec): ApiObject
  addServiceAccount(spec: ServiceAccountSpec): ApiObject
}
```

### storageResources

Manages storage-related resources:

```typescript
export class StorageResources extends BaseResourceProvider {
  addPersistentVolume(spec: PersistentVolumeSpec): ApiObject
  addPersistentVolumeClaim(spec: PersistentVolumeClaimSpec): ApiObject
  addStorageClass(spec: StorageClassSpec): ApiObject
}
```

### Cloud Provider Resources

#### AWSResources

AWS-specific integrations:

```typescript
export class AWSResources extends BaseResourceProvider {
  addEBSStorageClass(spec: AWSEBSStorageClassSpec): ApiObject
  addEFSStorageClass(spec: AWSEFSStorageClassSpec): ApiObject
  addIRSAServiceAccount(spec: AWSIRSAServiceAccountSpec): ApiObject
  addALBIngress(spec: AWSALBIngressSpec): ApiObject
}
```

#### AzureResources

Azure-specific integrations:

```typescript
export class AzureResources extends BaseResourceProvider {
  addAGICIngress(spec: AzureAGICIngressSpec): ApiObject
  addWorkloadIdentityServiceAccount(spec: AzureWorkloadIdentityServiceAccountSpec): ApiObject
  addKeyVaultSecretProviderClass(spec: AzureKeyVaultSecretProviderClassSpec): ApiObject
  addFilesStorageClass(spec: AzureFilesStorageClassSpec): ApiObject
}
```

#### GCPResources

Google Cloud-specific integrations:

```typescript
export class GCPResources extends BaseResourceProvider {
  addGKEWorkloadIdentityServiceAccount(spec: GKEWorkloadIdentityServiceAccountSpec): ApiObject
  addGCELoadBalancerIngress(spec: GCELoadBalancerIngressSpec): ApiObject
  addPersistentDiskStorageClass(spec: GKEPersistentDiskStorageClassSpec): ApiObject
}
```

## Benefits

### Separation of Concerns

Each provider handles a specific domain:

- **coreResources**: Pure Kubernetes resources
- **storageResources**: Storage abstractions
- **Cloud Providers**: Platform-specific integrations

### Maintainability

- **Focused Classes**: Each provider has a single responsibility
- **Reduced Complexity**: Smaller, more manageable code units
- **Easier Debugging**: Issues isolated to specific providers

### Testability

- **Unit Testing**: Test individual providers in isolation
- **Mocking**: Easy to mock specific provider dependencies
- **Integration Testing**: Test provider interactions

### Extensibility

- **New Providers**: Simple to add new cloud providers
- **New Resources**: Easy to extend existing providers
- **Plugin Architecture**: Foundation for future plugin system

## Usage Patterns

### Basic Usage

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' }
});

// Core resources
rutter.addDeployment({ name: 'web', image: 'nginx:1.21' });
rutter.addService({ name: 'web-svc', port: 80 });

// Storage
rutter.addPersistentVolumeClaim({ 
  name: 'data', 
  size: '10Gi', 
  accessModes: ['ReadWriteOnce'] 
});

// AWS-specific
rutter.addAWSEBSStorageClass({ 
  name: 'fast-ssd', 
  volumeType: 'gp3' 
});
```

### Multi-Cloud Deployment

```typescript
// AWS resources
rutter.addAWSEBSStorageClass({ name: 'aws-storage', volumeType: 'gp3' });
rutter.addAWSIRSAServiceAccount({ name: 'aws-sa', roleArn: 'arn:aws:iam::...' });

// Azure resources
rutter.addAzureFilesStorageClass({ name: 'azure-storage', skuName: 'Standard_LRS' });
rutter.addAzureWorkloadIdentityServiceAccount({ name: 'azure-sa', clientId: '...' });

// GCP resources
rutter.addGKEPersistentDiskStorageClass({ name: 'gcp-storage', diskType: 'pd-ssd' });
rutter.addGKEWorkloadIdentityServiceAccount({ name: 'gcp-sa', gcpServiceAccountEmail: '...' });
```

## Migration from Monolithic Architecture

The refactored architecture maintains **100% backward compatibility**. Existing code continues to work without changes:

```typescript
// This code works with both old and new architecture
const rutter = new Rutter({ meta: { name: 'app', version: '1.0.0' } });
rutter.addDeployment({ name: 'web', image: 'nginx' });
rutter.addService({ name: 'web-svc', port: 80 });
```

### Internal Changes Only

The refactoring is purely internal:

- **Same Public API**: All existing methods work identically
- **Same Behavior**: Resources generated exactly the same way
- **Same Performance**: No performance degradation
- **Same Features**: All existing features preserved

## Future Enhancements

### Planned Providers

- **SecurityResources**: RBAC, Pod Security Standards
- **MonitoringResources**: Prometheus, Grafana operators
- **NetworkResources**: Advanced networking patterns
- **OnPremResources**: Bare metal, VMware integrations

### Advanced Features

- **Provider Plugins**: Dynamic provider loading
- **Resource Dependencies**: Automatic dependency management
- **Validation Framework**: Extensible resource validation
- **Multi-Cloud Orchestration**: Cross-cloud resource coordination

## Best Practices

### For Contributors

When adding new resources:

1. **Choose the Right Provider**: Core, Storage, or Cloud-specific
2. **Follow Naming Conventions**: Use consistent method naming
3. **Add Validation**: Leverage BaseResourceProvider utilities
4. **Write Tests**: Unit tests for the provider method
5. **Update Documentation**: Include examples and use cases

### For Users

- **Use Appropriate Methods**: Choose the most specific method available
- **Leverage Validation**: Let providers validate your configurations
- **Follow Examples**: Use documented patterns for best results
- **Report Issues**: Help improve provider implementations

## Performance Considerations

### Bundle Size

- **Tree Shaking**: Import only needed providers
- **Lazy Loading**: Providers loaded on demand
- **Reduced Memory**: Smaller footprint per provider

### Runtime Performance

- **Faster Instantiation**: Focused provider initialization
- **Better Caching**: Provider-specific optimizations
- **V8 Optimization**: Better JavaScript engine optimization

The modular architecture provides a solid foundation for Timonel's continued growth while maintaining the simplicity and power that users expect.
