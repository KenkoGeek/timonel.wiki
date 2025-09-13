# API Reference

Complete technical reference for all Timonel classes, methods, and functions.

## Core Classes

### Rutter

Main class for generating Helm charts with cdk8s.

```typescript
constructor(options: RutterOptions)
```

#### Core Workloads

```typescript
addDeployment(spec: DeploymentSpec): ApiObject
addDaemonSet(spec: DaemonSetSpec): ApiObject
addStatefulSet(spec: StatefulSetSpec): ApiObject
addJob(spec: JobSpec): ApiObject
addCronJob(spec: CronJobSpec): ApiObject
```

#### Networking & Configuration

```typescript
addService(spec: ServiceSpec): ApiObject
addIngress(spec: IngressSpec): ApiObject
addConfigMap(spec: ConfigMapSpec): ApiObject
addSecret(spec: SecretSpec): ApiObject
addNetworkPolicy(spec: NetworkPolicySpec): ApiObject
```

#### RBAC

```typescript
addServiceAccount(spec: ServiceAccountSpec): ApiObject
addRole(spec: RoleSpec): ApiObject
addClusterRole(spec: ClusterRoleSpec): ApiObject
addRoleBinding(spec: RoleBindingSpec): ApiObject
addClusterRoleBinding(spec: ClusterRoleBindingSpec): ApiObject
```

#### Storage

```typescript
addPersistentVolume(spec: PersistentVolumeSpec): ApiObject
addPersistentVolumeClaim(spec: PersistentVolumeClaimSpec): ApiObject
addStorageClass(spec: StorageClassSpec): ApiObject
```

#### Auto-scaling

```typescript
addHorizontalPodAutoscaler(spec: HPASpec): ApiObject
addVerticalPodAutoscaler(spec: VPASpec): ApiObject
```

#### Custom Resources

```typescript
addCrd(manifest: any, name?: string): ApiObject
```

### UmbrellaRutter

Manages umbrella charts with multiple subcharts.

```typescript
constructor(options: UmbrellaRutterOptions)
addSubchart(name: string, chart: Rutter): void
write(outDir: string): void
```

### HelmChartWriter

Writes Helm chart files to filesystem.

```typescript
static write(options: HelmChartWriteOptions): void
```

### SecurityUtils

Security validation and sanitization utilities.

```typescript
static sanitizeEnvVar(name: string, value: string): { name: string; value: string }
static validateImageTag(tag: string): boolean
static generateSecretName(baseName: string, suffix?: string): string
static validatePath(path: string, baseDir: string): string
static sanitizeLogMessage(message: string): string
static sanitizeEnvironmentName(name: string): string
static isValidTypeScriptFile(filePath: string): boolean
static isValidHelmTemplatePath(path: string): boolean
static isValidChartName(name: string): boolean
static isValidKubernetesName(name: string): boolean
```

## Cloud Resources

### AWS Resources

```typescript
addAWSEBSStorageClass(spec: AWSEBSStorageClassSpec): ApiObject
addAWSEFSStorageClass(spec: AWSEFSStorageClassSpec): ApiObject
addAWSALBIngress(spec: AWSALBIngressSpec): ApiObject
addAWSIRSAServiceAccount(spec: AWSIRSAServiceAccountSpec): ApiObject
```

### Azure Resources

```typescript
addAzureDiskStorageClass(spec: AzureDiskStorageClassSpec): ApiObject
addAzureFileStorageClass(spec: AzureFileStorageClassSpec): ApiObject
addAzureApplicationGatewayIngress(spec: AzureAGICIngressSpec): ApiObject
addAzureKeyVaultSecretProviderClass(spec: AzureKeyVaultSpec): ApiObject
addAzureACRServiceAccount(spec: AzureACRServiceAccountSpec): ApiObject
```

### GCP Resources

```typescript
addGCPPersistentDiskStorageClass(spec: GCPPDStorageClassSpec): ApiObject
addGCPFilestoreStorageClass(spec: GCPFilestoreStorageClassSpec): ApiObject
addGCPGCEIngress(spec: GCPGCEIngressSpec): ApiObject
addGCPWorkloadIdentityServiceAccount(spec: GCPWorkloadIdentitySpec): ApiObject
```

## Utility Functions

### Helm Template Functions

```typescript
valuesRef(path: string): string
requiredValuesRef(path: string, message: string): string
conditionalRef(path: string, condition: string): string
defaultRef(path: string, defaultValue: string): string
base64Ref(path: string): string
jsonRef(path: string): string
quote(value: string): string
indent(spaces: number, content: string): string
```

### Resource Naming

```typescript
getResourceName(resource: ApiObject): string
generateManifestName(resource: ApiObject, format: 'kebab-case' | 'camelCase'): string
sanitizeKubernetesName(name: string): string
```

### Pod Templates

```typescript
createSecurePodTemplate(spec: SecurePodTemplateSpec): PodTemplateSpec
createWorkloadPodTemplate(spec: WorkloadPodTemplateSpec): PodTemplateSpec
```

### Helm Helpers

```typescript
formatHelpers(helpers: HelperFunction[]): string
getDefaultHelpers(provider: 'aws' | 'azure' | 'gcp'): HelperFunction[]
generateHelpersTemplate(helpers: HelperFunction[], provider: string): string
```

## Type Definitions

### Core Types

```typescript
interface RutterOptions {
  meta: ChartMeta;
  defaultValues?: Record<string, any>;
  envValues?: Record<string, Record<string, any>>;
}

interface ChartMeta {
  name: string;
  version: string;
  description?: string;
  keywords?: string[];
  home?: string;
  sources?: string[];
  maintainers?: Maintainer[];
}

interface DeploymentSpec {
  name: string;
  image: string;
  replicas?: number;
  containerPort?: number;
  env?: EnvVar[];
  resources?: ResourceRequirements;
  securityContext?: SecurityContext;
}
```

### Cloud Provider Types

```typescript
interface AWSEBSStorageClassSpec {
  name: string;
  volumeType: 'gp2' | 'gp3' | 'io1' | 'io2';
  fsType?: string;
  encrypted?: boolean;
  parameters?: Record<string, string>;
}

interface AzureDiskStorageClassSpec {
  name: string;
  skuName: 'Standard_LRS' | 'Premium_LRS' | 'StandardSSD_LRS';
  cachingMode?: 'None' | 'ReadOnly' | 'ReadWrite';
  parameters?: Record<string, string>;
}

interface GCPPDStorageClassSpec {
  name: string;
  type: 'pd-standard' | 'pd-ssd' | 'pd-balanced';
  replicationType?: 'none' | 'regional-pd';
  parameters?: Record<string, string>;
}
```

### Security Types

```typescript
interface SecurityContext {
  runAsNonRoot?: boolean;
  runAsUser?: number;
  runAsGroup?: number;
  fsGroup?: number;
  capabilities?: Capabilities;
  readOnlyRootFilesystem?: boolean;
  allowPrivilegeEscalation?: boolean;
}

interface SecurePodTemplateSpec {
  name: string;
  image: string;
  securityProfile: 'baseline' | 'restricted';
  resources: ResourceRequirements;
  env?: EnvVar[];
}
```

## Constants

```typescript
const STANDARD_HELPERS: HelperFunction[]
const AWS_HELPERS: HelperFunction[]
const AZURE_HELPERS: HelperFunction[]
const GCP_HELPERS: HelperFunction[]
```

## Error Types

```typescript
class TimonelError extends Error
class ValidationError extends TimonelError
class SecurityError extends TimonelError
class ChartWriteError extends TimonelError
```
