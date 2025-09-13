# API Reference

Complete reference for all Timonel classes, methods, and functions.

## Core Classes

### Rutter

Main class for generating Helm charts with cdk8s.

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' },
  defaultValues: { replicas: 3 },
  envValues: { dev: { replicas: 1 } }
});
```

#### Core Workloads

```typescript
// Deployment
rutter.addDeployment({
  name: 'web-app',
  image: 'nginx:1.27',
  replicas: 3,
  containerPort: 80
});

// DaemonSet
rutter.addDaemonSet({
  name: 'log-collector',
  image: 'fluentd:v1.16',
  hostNetwork: true,
  tolerations: [{ operator: 'Exists' }]
});

// StatefulSet
rutter.addStatefulSet({
  name: 'database',
  image: 'postgres:15',
  replicas: 3,
  containerPort: 5432,
  volumeClaimTemplates: [{
    name: 'data',
    size: '10Gi',
    storageClass: 'fast-ssd'
  }]
});

// Job
rutter.addJob({
  name: 'data-migration',
  image: 'migrate:latest',
  completions: 1,
  backoffLimit: 3
});
```

#### Networking & Configuration

```typescript
// Service
rutter.addService({
  name: 'web-service',
  port: 80,
  targetPort: 8080,
  type: 'ClusterIP'
});

// ConfigMap
rutter.addConfigMap({
  name: 'app-config',
  data: {
    'config.yaml': 'key: value',
    'database.url': 'postgres://localhost:5432/db'
  }
});

// Secret
rutter.addSecret({
  name: 'app-secrets',
  data: {
    'password': 'c2VjcmV0', // base64 encoded
    'api-key': 'YWJjZGVmZ2g='
  }
});
```

#### RBAC

```typescript
// ServiceAccount
rutter.addServiceAccount({
  name: 'app-sa',
  annotations: {
    'eks.amazonaws.com/role-arn': 'arn:aws:iam::123456789012:role/MyRole'
  }
});

// Role
rutter.addRole({
  name: 'pod-reader',
  rules: [{
    apiGroups: [''],
    resources: ['pods'],
    verbs: ['get', 'list']
  }]
});

// ClusterRole
rutter.addClusterRole({
  name: 'cluster-admin',
  rules: [{
    apiGroups: ['*'],
    resources: ['*'],
    verbs: ['*']
  }]
});

// RoleBinding
rutter.addRoleBinding({
  name: 'read-pods',
  roleRef: { name: 'pod-reader', kind: 'Role' },
  subjects: [{ name: 'app-sa', kind: 'ServiceAccount' }]
});

// ClusterRoleBinding
rutter.addClusterRoleBinding({
  name: 'cluster-admin-binding',
  roleRef: { name: 'cluster-admin', kind: 'ClusterRole' },
  subjects: [{ name: 'admin-sa', kind: 'ServiceAccount' }]
});
```

#### Storage

```typescript
// PersistentVolume
rutter.addPersistentVolume({
  name: 'shared-storage',
  capacity: '100Gi',
  accessModes: ['ReadWriteMany'],
  storageClass: 'nfs',
  nfs: {
    server: '192.168.1.100',
    path: '/shared'
  }
});

// PersistentVolumeClaim
rutter.addPersistentVolumeClaim({
  name: 'data-claim',
  size: '50Gi',
  accessModes: ['ReadWriteOnce'],
  storageClass: 'fast-ssd'
});

// StorageClass
rutter.addStorageClass({
  name: 'fast-ssd',
  provisioner: 'kubernetes.io/aws-ebs',
  parameters: {
    type: 'gp3',
    fsType: 'ext4'
  }
});
```

### UmbrellaRutter

Manages umbrella charts with multiple subcharts.

```typescript
import { UmbrellaRutter } from 'timonel';

const umbrella = new UmbrellaRutter({
  meta: { name: 'my-platform', version: '1.0.0' },
  subcharts: [
    { name: 'frontend', chart: frontendRutter },
    { name: 'backend', chart: backendRutter },
    { name: 'database', chart: databaseRutter }
  ],
  globalValues: {
    image: { registry: 'my-registry.com' }
  }
});

umbrella.write('./charts/my-platform');
```

### HelmChartWriter

Writes Helm chart files to filesystem.

```typescript
import { HelmChartWriter } from 'timonel';

HelmChartWriter.write({
  outDir: './charts/my-app',
  meta: {
    name: 'my-app',
    version: '1.0.0',
    description: 'My application'
  },
  defaultValues: { replicas: 3 },
  envValues: {
    dev: { replicas: 1 },
    prod: { replicas: 5 }
  },
  assets: [], // cdk8s generated assets
  helpersTpl: '{{/* Custom helpers */}}',
  notesTpl: 'Application deployed successfully!'
});
```

### SecurityUtils

Security validation and sanitization utilities.

```typescript
import { SecurityUtils } from 'timonel';

// Environment variable sanitization
const { name, value } = SecurityUtils.sanitizeEnvVar('app-name', 'my-app');
// Result: { name: 'APP_NAME', value: 'my-app' }

// Image tag validation
SecurityUtils.validateImageTag('1.27.0'); // ✅ Valid
SecurityUtils.validateImageTag('latest'); // ❌ Throws error

// Secret name generation
const secretName = SecurityUtils.generateSecretName('My App Config!', 'tls');
// Result: 'my-app-config-tls'

// Path validation
const safePath = SecurityUtils.validatePath('./charts/app', process.cwd());

// Name validation
SecurityUtils.isValidChartName('my-app'); // true
SecurityUtils.isValidKubernetesName('My-App'); // false
```

## Cloud Resources

### AWS Resources

```typescript
// EBS StorageClass
rutter.addAWSEBSStorageClass({
  name: 'gp3-storage',
  volumeType: 'gp3',
  fsType: 'ext4',
  encrypted: true
});

// EFS StorageClass
rutter.addAWSEFSStorageClass({
  name: 'efs-storage',
  fileSystemId: 'fs-12345678',
  accessPoints: [{ accessPointId: 'fsap-12345678' }]
});

// ALB Ingress
rutter.addAWSALBIngress({
  name: 'app-ingress',
  host: 'app.example.com',
  serviceName: 'app-service',
  servicePort: 80,
  certificateArn: 'arn:aws:acm:us-east-1:123456789012:certificate/12345678'
});

// IRSA ServiceAccount
rutter.addAWSIRSAServiceAccount({
  name: 'app-sa',
  roleArn: 'arn:aws:iam::123456789012:role/MyAppRole'
});
```

### Azure Resources

```typescript
// Azure Disk StorageClass
rutter.addAzureDiskStorageClass({
  name: 'premium-disk',
  skuName: 'Premium_LRS',
  cachingMode: 'ReadOnly'
});

// Azure Files StorageClass
rutter.addAzureFileStorageClass({
  name: 'azure-files',
  skuName: 'Standard_LRS',
  protocol: 'SMB'
});

// AGIC Ingress
rutter.addAzureApplicationGatewayIngress({
  name: 'app-ingress',
  host: 'app.example.com',
  serviceName: 'app-service',
  servicePort: 80
});

// Key Vault SecretProviderClass
rutter.addAzureKeyVaultSecretProviderClass({
  name: 'app-secrets',
  keyVaultName: 'my-keyvault',
  tenantId: '12345678-1234-1234-1234-123456789012',
  objects: [{
    objectName: 'database-password',
    objectType: 'secret'
  }]
});

// ACR ServiceAccount
rutter.addAzureACRServiceAccount({
  name: 'acr-sa',
  registryName: 'myregistry',
  resourceGroup: 'my-rg'
});
```

### GCP Resources

```typescript
// Persistent Disk StorageClass
rutter.addGCPPersistentDiskStorageClass({
  name: 'ssd-storage',
  type: 'pd-ssd',
  replicationType: 'regional-pd'
});

// Filestore StorageClass
rutter.addGCPFilestoreStorageClass({
  name: 'filestore',
  tier: 'STANDARD',
  network: 'default'
});

// GCE Ingress
rutter.addGCPGCEIngress({
  name: 'app-ingress',
  host: 'app.example.com',
  serviceName: 'app-service',
  servicePort: 80,
  staticIPName: 'app-ip'
});

// Workload Identity ServiceAccount
rutter.addGCPWorkloadIdentityServiceAccount({
  name: 'app-sa',
  googleServiceAccount: 'app-sa@my-project.iam.gserviceaccount.com'
});
```

## Utility Functions

### Helm Template Functions

```typescript
import { valuesRef, quote, indent, conditionalRef, base64Ref } from 'timonel';

// Basic references
const image = valuesRef('image.repository'); // {{ .Values.image.repository }}
const port = requiredValuesRef('service.port', 'Service port is required');

// Advanced functions (v2.6.0+)
const secretName = conditionalRef('database.secretName', 'database.enabled');
const dbUrl = defaultRef('database.url', 'postgres://localhost:5432/db');
const encodedPassword = base64Ref('database.password');
const configJson = jsonRef('app.config');

// Formatting
const quotedValue = quote(valuesRef('app.name'));
const indentedConfig = indent(4, valuesRef('app.config'));
```

### Resource Naming

```typescript
import { getResourceName, generateManifestName, sanitizeKubernetesName } from 'timonel';

// Extract resource name
const name = getResourceName(kubernetesResource);

// Generate manifest filename
const filename = generateManifestName(resource, 'kebab-case');

// Sanitize names
const safeName = sanitizeKubernetesName('My App Name!'); // 'my-app-name'
```

### Pod Templates

```typescript
import { createSecurePodTemplate, createWorkloadPodTemplate } from 'timonel';

// Secure pod template
const securePod = createSecurePodTemplate({
  name: 'secure-app',
  image: 'nginx:1.27',
  securityProfile: 'restricted',
  resources: {
    requests: { cpu: '100m', memory: '128Mi' },
    limits: { cpu: '500m', memory: '512Mi' }
  }
});

// Workload pod template
const workloadPod = createWorkloadPodTemplate({
  name: 'worker',
  image: 'worker:latest',
  workloadType: 'batch',
  env: [{ name: 'WORKER_TYPE', value: 'batch' }]
});
```

### Helm Helpers

```typescript
import { formatHelpers, getDefaultHelpers, STANDARD_HELPERS } from 'timonel';

// Get default helpers for cloud provider
const awsHelpers = getDefaultHelpers('aws');
const azureHelpers = getDefaultHelpers('azure');
const gcpHelpers = getDefaultHelpers('gcp');

// Format helpers for _helpers.tpl
const helpersTemplate = formatHelpers(STANDARD_HELPERS);

// Generate complete helpers template
const template = generateHelpersTemplate(awsHelpers, 'aws');
```

## Factory Functions

```typescript
import { createUmbrella } from 'timonel';

// Create umbrella chart
const umbrella = createUmbrella({
  meta: { name: 'platform', version: '1.0.0' },
  subcharts: [
    { name: 'frontend', chart: frontendRutter },
    { name: 'backend', chart: backendRutter }
  ]
});
```
