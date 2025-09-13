# Resource Providers

Timonel uses a modular architecture with specialized resource providers that handle different aspects of Kubernetes resource generation.

## Architecture Overview

```text
┌─────────────────────────────────────────────────────────────┐
│                        Rutter                              │
│                   (Main API Class)                         │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────┐  │
│  │  CoreResources  │  │StorageResources │  │AWSResources │  │
│  │                 │  │                 │  │             │  │
│  │ • Deployment    │  │ • PV/PVC        │  │ • EBS/EFS   │  │
│  │ • Service       │  │ • StorageClass  │  │ • ALB       │  │
│  │ • ConfigMap     │  │                 │  │ • IRSA      │  │
│  │ • Secret        │  │                 │  │             │  │
│  │ • RBAC          │  │                 │  │             │  │
│  └─────────────────┘  └─────────────────┘  └─────────────┘  │
│                                                             │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────┐  │
│  │AzureResources   │  │  GCPResources   │  │AutoscalingR.│  │
│  │                 │  │                 │  │             │  │
│  │ • AGIC          │  │ • GKE WI        │  │ • HPA/VPA   │  │
│  │ • Key Vault     │  │ • GCE LB        │  │ • PDB       │  │
│  │ • ACR           │  │ • Filestore     │  │             │  │
│  └─────────────────┘  └─────────────────┘  └─────────────┘  │
├─────────────────────────────────────────────────────────────┤
│                BaseResourceProvider                         │
│           (Common validation & utilities)                   │
└─────────────────────────────────────────────────────────────┘
```

## BaseResourceProvider

Foundation class providing common functionality:

### Features
- **Kubernetes Naming Validation**: RFC 1123 compliance
- **Label Validation**: Format and length validation
- **Security Validation**: Input sanitization
- **Error Handling**: Consistent error messages

### Usage
```typescript
// All resource providers extend BaseResourceProvider
class CustomResourceProvider extends BaseResourceProvider {
  constructor(chart: Chart) {
    super(chart);
  }
}
```

## CoreResources

Handles fundamental Kubernetes resources.

### Supported Resources
- **Workloads**: Deployment, DaemonSet, StatefulSet, Job
- **Networking**: Service
- **Configuration**: ConfigMap, Secret
- **RBAC**: ServiceAccount, Role, ClusterRole, RoleBinding, ClusterRoleBinding

### Examples

```typescript
import { CoreResources } from 'timonel';

const coreResources = new CoreResources(chart);

// Deployment
coreResources.addDeployment({
  name: 'web-app',
  image: 'nginx:1.27',
  replicas: 3,
  containerPort: 80,
  resources: {
    requests: { cpu: '100m', memory: '128Mi' },
    limits: { cpu: '500m', memory: '512Mi' }
  }
});

// DaemonSet for log collection
coreResources.addDaemonSet({
  name: 'fluentd',
  image: 'fluentd:v1.16',
  hostNetwork: true,
  tolerations: [{ operator: 'Exists' }],
  volumeMounts: [{
    name: 'varlog',
    mountPath: '/var/log'
  }]
});

// StatefulSet for database
coreResources.addStatefulSet({
  name: 'postgres',
  image: 'postgres:15',
  replicas: 3,
  containerPort: 5432,
  env: [
    { name: 'POSTGRES_DB', value: 'myapp' },
    { name: 'POSTGRES_USER', value: 'admin' }
  ],
  volumeClaimTemplates: [{
    name: 'data',
    size: '20Gi',
    storageClass: 'fast-ssd'
  }]
});

// RBAC setup
coreResources.addServiceAccount({
  name: 'app-sa',
  annotations: {
    'eks.amazonaws.com/role-arn': 'arn:aws:iam::123456789012:role/MyRole'
  }
});

coreResources.addRole({
  name: 'pod-reader',
  rules: [{
    apiGroups: [''],
    resources: ['pods'],
    verbs: ['get', 'list', 'watch']
  }]
});

coreResources.addRoleBinding({
  name: 'read-pods',
  roleRef: { name: 'pod-reader', kind: 'Role' },
  subjects: [{ name: 'app-sa', kind: 'ServiceAccount' }]
});
```

## StorageResources

Manages persistent storage resources.

### Supported Resources
- **PersistentVolume**: Cluster-wide storage
- **PersistentVolumeClaim**: Namespace storage requests
- **StorageClass**: Dynamic provisioning

### Examples

```typescript
import { StorageResources } from 'timonel';

const storageResources = new StorageResources(chart);

// StorageClass for fast SSD
storageResources.addStorageClass({
  name: 'fast-ssd',
  provisioner: 'kubernetes.io/aws-ebs',
  parameters: {
    type: 'gp3',
    fsType: 'ext4',
    encrypted: 'true'
  },
  allowVolumeExpansion: true
});

// PersistentVolume for shared storage
storageResources.addPersistentVolume({
  name: 'shared-storage',
  capacity: '100Gi',
  accessModes: ['ReadWriteMany'],
  storageClass: 'nfs',
  nfs: {
    server: '192.168.1.100',
    path: '/shared/data'
  }
});

// PersistentVolumeClaim
storageResources.addPersistentVolumeClaim({
  name: 'app-data',
  size: '50Gi',
  accessModes: ['ReadWriteOnce'],
  storageClass: 'fast-ssd'
});
```

## AutoscalingResources

Handles autoscaling and pod disruption resources.

### Supported Resources
- **HorizontalPodAutoscaler**: CPU/Memory based scaling
- **VerticalPodAutoscaler**: Resource recommendation and auto-adjustment
- **PodDisruptionBudget**: Availability during disruptions

### Examples

```typescript
import { AutoscalingResources } from 'timonel';

const autoscalingResources = new AutoscalingResources(chart);

// HPA for web application
autoscalingResources.addHorizontalPodAutoscaler({
  name: 'web-app-hpa',
  targetRef: {
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    name: 'web-app'
  },
  minReplicas: 2,
  maxReplicas: 10,
  metrics: [{
    type: 'Resource',
    resource: {
      name: 'cpu',
      target: {
        type: 'Utilization',
        averageUtilization: 70
      }
    }
  }]
});

// VPA for resource optimization
autoscalingResources.addVerticalPodAutoscaler({
  name: 'web-app-vpa',
  targetRef: {
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    name: 'web-app'
  },
  updatePolicy: {
    updateMode: 'Auto'
  }
});

// PDB for high availability
autoscalingResources.addPodDisruptionBudget({
  name: 'web-app-pdb',
  selector: {
    matchLabels: {
      'app.kubernetes.io/name': 'web-app'
    }
  },
  minAvailable: '50%'
});
```

## ValidationResources

Provides resource validation and security policies.

### Supported Resources
- **NetworkPolicy**: Network segmentation
- **PodSecurityPolicy**: Pod security standards
- **ValidatingAdmissionWebhook**: Custom validation

### Examples

```typescript
import { ValidationResources } from 'timonel';

const validationResources = new ValidationResources(chart);

// NetworkPolicy for database isolation
validationResources.addNetworkPolicy({
  name: 'database-policy',
  podSelector: {
    matchLabels: {
      'app.kubernetes.io/name': 'database'
    }
  },
  policyTypes: ['Ingress', 'Egress'],
  ingress: [{
    from: [{
      podSelector: {
        matchLabels: {
          'app.kubernetes.io/name': 'backend'
        }
      }
    }],
    ports: [{
      protocol: 'TCP',
      port: 5432
    }]
  }],
  egress: [{
    to: [],
    ports: [{
      protocol: 'TCP',
      port: 53
    }]
  }]
});

// Pod Security Policy
validationResources.addPodSecurityPolicy({
  name: 'restricted-psp',
  spec: {
    privileged: false,
    allowPrivilegeEscalation: false,
    requiredDropCapabilities: ['ALL'],
    volumes: ['configMap', 'emptyDir', 'projected', 'secret', 'downwardAPI', 'persistentVolumeClaim'],
    runAsUser: {
      rule: 'MustRunAsNonRoot'
    },
    seLinux: {
      rule: 'RunAsAny'
    },
    fsGroup: {
      rule: 'RunAsAny'
    }
  }
});
```

## Cloud Provider Resources

### AWSResources

AWS-specific integrations:

```typescript
// EBS StorageClass
awsResources.addAWSEBSStorageClass({
  name: 'gp3-storage',
  volumeType: 'gp3',
  fsType: 'ext4',
  encrypted: true
});

// IRSA ServiceAccount
awsResources.addAWSIRSAServiceAccount({
  name: 'app-sa',
  roleArn: 'arn:aws:iam::123456789012:role/MyAppRole'
});
```

### AzureResources

Azure-specific integrations:

```typescript
// Azure Disk StorageClass
azureResources.addAzureDiskStorageClass({
  name: 'premium-disk',
  skuName: 'Premium_LRS',
  cachingMode: 'ReadOnly'
});

// Key Vault integration
azureResources.addAzureKeyVaultSecretProviderClass({
  name: 'app-secrets',
  keyVaultName: 'my-keyvault',
  tenantId: '12345678-1234-1234-1234-123456789012'
});
```

### GCPResources

GCP-specific integrations:

```typescript
// Persistent Disk StorageClass
gcpResources.addGCPPersistentDiskStorageClass({
  name: 'ssd-storage',
  type: 'pd-ssd',
  replicationType: 'regional-pd'
});

// Workload Identity
gcpResources.addGCPWorkloadIdentityServiceAccount({
  name: 'app-sa',
  googleServiceAccount: 'app-sa@my-project.iam.gserviceaccount.com'
});
```

## Custom Resource Providers

Create custom providers for specific needs:

```typescript
import { BaseResourceProvider } from 'timonel';

class MonitoringResources extends BaseResourceProvider {
  addPrometheusRule(spec: PrometheusRuleSpec): ApiObject {
    this.validateName(spec.name);
    
    return new KubernetesObjectApi(this.chart, `prometheus-rule-${spec.name}`, {
      apiVersion: 'monitoring.coreos.com/v1',
      kind: 'PrometheusRule',
      metadata: {
        name: spec.name,
        labels: this.getStandardLabels(spec.name)
      },
      spec: {
        groups: spec.groups
      }
    });
  }

  addServiceMonitor(spec: ServiceMonitorSpec): ApiObject {
    this.validateName(spec.name);
    
    return new KubernetesObjectApi(this.chart, `service-monitor-${spec.name}`, {
      apiVersion: 'monitoring.coreos.com/v1',
      kind: 'ServiceMonitor',
      metadata: {
        name: spec.name,
        labels: this.getStandardLabels(spec.name)
      },
      spec: {
        selector: spec.selector,
        endpoints: spec.endpoints
      }
    });
  }
}
```

## Best Practices

### 1. Use Appropriate Provider

```typescript
// Good: Use specific providers for their resources
coreResources.addDeployment(deploymentSpec);
storageResources.addStorageClass(storageSpec);
awsResources.addAWSEBSStorageClass(ebsSpec);

// Avoid: Using wrong provider
// coreResources.addStorageClass() // Wrong provider
```

### 2. Validate Inputs

```typescript
// All providers include validation
try {
  coreResources.addDeployment({
    name: 'invalid-name!', // Will throw validation error
    image: 'nginx:1.27'
  });
} catch (error) {
  console.error('Validation failed:', error.message);
}
```

### 3. Consistent Naming

```typescript
// Use consistent naming across providers
const appName = 'my-app';

coreResources.addDeployment({ name: `${appName}-deployment` });
coreResources.addService({ name: `${appName}-service` });
storageResources.addPersistentVolumeClaim({ name: `${appName}-data` });
```

### 4. Resource Dependencies

```typescript
// Create resources in dependency order
storageResources.addStorageClass(storageClassSpec);
storageResources.addPersistentVolumeClaim(pvcSpec); // Depends on StorageClass
coreResources.addDeployment(deploymentSpec); // Depends on PVC
```
