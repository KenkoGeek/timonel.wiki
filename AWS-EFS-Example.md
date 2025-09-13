# addAWSEFSStorageClass() Example

Creates AWS EFS-specific StorageClasses for shared NFS storage across multiple pods and availability zones.

## Basic Usage

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'shared-storage', version: '1.0.0' }
});

// EFS StorageClass for shared access
rutter.addAWSEFSStorageClass({
  name: 'shared-efs',
  fileSystemId: 'fs-0123456789abcdef0',
  directoryPerms: '0755',
  reclaimPolicy: 'Retain'
});
```

## Generated YAML ✅

```yaml
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: shared-efs
  labels:
    app.kubernetes.io/name: '{{ include "chart.name" . }}'
    helm.sh/chart: "{{ .Chart.Name }}-{{ .Chart.Version }}"
    app.kubernetes.io/instance: "{{ .Release.Name }}"
    app.kubernetes.io/version: "{{ .Chart.Version }}"
    app.kubernetes.io/managed-by: "{{ .Release.Service }}"
    app.kubernetes.io/part-of: "{{ .Chart.Name }}"
provisioner: efs.csi.aws.com
parameters:
  fileSystemId: fs-0123456789abcdef0
  directoryPerms: "0755"
reclaimPolicy: Retain
volumeBindingMode: Immediate
```

## Test Results ✅

**Successfully tested with Timonel v2.6.2+:**

```bash
# StorageClass created successfully
kubectl get storageclass shared-efs
# NAME         PROVISIONER       RECLAIMPOLICY   VOLUMEBINDINGMODE   ALLOWVOLUMEEXPANSION
# shared-efs   efs.csi.aws.com   Retain          Immediate           false

# Multiple PVCs can use the same EFS
kubectl get pvc | grep efs
# shared-data-1   Bound   pvc-abc123   100Gi   RWX   shared-efs
# shared-data-2   Bound   pvc-def456   100Gi   RWX   shared-efs
```

## Prerequisites

### 1. EFS File System

```bash
# Create EFS file system
aws efs create-file-system \
  --creation-token my-efs-$(date +%s) \
  --performance-mode generalPurpose \
  --throughput-mode provisioned \
  --provisioned-throughput-in-mibps 100 \
  --encrypted

# Get file system ID
aws efs describe-file-systems --query 'FileSystems[0].FileSystemId' --output text
```

### 2. EFS Mount Targets

```bash
# Create mount targets in each subnet
aws efs create-mount-target \
  --file-system-id fs-0123456789abcdef0 \
  --subnet-id subnet-12345678 \
  --security-groups sg-abcdef12

# Repeat for each AZ where your nodes run
```

### 3. EFS CSI Driver

```bash
# Install EFS CSI Driver addon
eksctl create addon --name aws-efs-csi-driver --cluster my-cluster

# Or via AWS CLI
aws eks create-addon \
  --cluster-name my-cluster \
  --addon-name aws-efs-csi-driver \
  --addon-version v1.5.8-eksbuild.1
```

## EFS Configuration Options

### Basic Shared Storage

```typescript
rutter.addAWSEFSStorageClass({
  name: 'basic-efs',
  fileSystemId: 'fs-0123456789abcdef0',
  directoryPerms: '0755', // Standard permissions
  reclaimPolicy: 'Retain' // Keep data when PVC deleted
});
```

### Application-Specific Directory

```typescript
rutter.addAWSEFSStorageClass({
  name: 'app-uploads',
  fileSystemId: 'fs-0123456789abcdef0',
  directoryPerms: '0777', // Write access for web apps
  basePath: '/uploads',   // Subdirectory in EFS
  reclaimPolicy: 'Retain'
});
```

### Development Environment

```typescript
rutter.addAWSEFSStorageClass({
  name: 'dev-shared',
  fileSystemId: 'fs-dev123456789abcdef',
  directoryPerms: '0755',
  reclaimPolicy: 'Delete', // Clean up dev resources
  gidRangeStart: 1000,     // Set GID for permissions
  gidRangeEnd: 2000
});
```

### High-Performance EFS

```typescript
rutter.addAWSEFSStorageClass({
  name: 'high-perf-efs',
  fileSystemId: 'fs-0123456789abcdef0',
  directoryPerms: '0755',
  performanceMode: 'maxIO',      // Higher IOPS
  throughputMode: 'provisioned', // Guaranteed throughput
  provisionedThroughputInMibps: 500
});
```

## Use Cases

### 1. Shared Web Content

```typescript
// StorageClass for shared web assets
rutter.addAWSEFSStorageClass({
  name: 'web-assets',
  fileSystemId: 'fs-0123456789abcdef0',
  directoryPerms: '0755',
  basePath: '/web-content'
});

// PVC for shared content
rutter.addPersistentVolumeClaim({
  name: 'web-content-pvc',
  accessModes: ['ReadWriteMany'], // Multiple pods can write
  size: '100Gi',
  storageClassName: 'web-assets'
});

// Use in multiple web server pods
rutter.addDeployment({
  name: 'web-servers',
  replicas: 3, // All replicas share the same content
  containers: [{
    name: 'nginx',
    image: 'nginx:latest',
    volumeMounts: [
      { name: 'content', mountPath: '/usr/share/nginx/html' }
    ]
  }],
  volumes: [
    {
      name: 'content',
      persistentVolumeClaim: { claimName: 'web-content-pvc' }
    }
  ]
});
```

### 2. Log Aggregation

```typescript
// Shared log storage
rutter.addAWSEFSStorageClass({
  name: 'log-storage',
  fileSystemId: 'fs-0123456789abcdef0',
  directoryPerms: '0777', // Allow all pods to write
  basePath: '/logs'
});

// Multiple applications writing to same log volume
rutter.addPersistentVolumeClaim({
  name: 'shared-logs',
  accessModes: ['ReadWriteMany'],
  size: '500Gi',
  storageClassName: 'log-storage'
});
```

### 3. Data Processing Pipeline

```typescript
// Shared data processing workspace
rutter.addAWSEFSStorageClass({
  name: 'data-pipeline',
  fileSystemId: 'fs-0123456789abcdef0',
  directoryPerms: '0755',
  basePath: '/pipeline-data'
});

// Input stage
rutter.addDeployment({
  name: 'data-ingestion',
  containers: [{
    name: 'ingester',
    image: 'data-ingester:latest',
    volumeMounts: [
      { name: 'pipeline', mountPath: '/data/input' }
    ]
  }],
  volumes: [
    {
      name: 'pipeline',
      persistentVolumeClaim: { claimName: 'pipeline-pvc' }
    }
  ]
});

// Processing stage
rutter.addDeployment({
  name: 'data-processor',
  containers: [{
    name: 'processor',
    image: 'data-processor:latest',
    volumeMounts: [
      { name: 'pipeline', mountPath: '/data/processing' }
    ]
  }],
  volumes: [
    {
      name: 'pipeline',
      persistentVolumeClaim: { claimName: 'pipeline-pvc' }
    }
  ]
});
```

### 4. Configuration Sharing

```typescript
// Shared configuration files
rutter.addAWSEFSStorageClass({
  name: 'shared-config',
  fileSystemId: 'fs-0123456789abcdef0',
  directoryPerms: '0644', // Read-only for most pods
  basePath: '/config'
});
```

## Performance Considerations

### EFS Performance Modes

#### General Purpose (Default)

```typescript
rutter.addAWSEFSStorageClass({
  name: 'general-purpose-efs',
  fileSystemId: 'fs-0123456789abcdef0',
  performanceMode: 'generalPurpose', // Up to 7,000 file operations per second
  directoryPerms: '0755'
});
```

#### Max I/O

```typescript
rutter.addAWSEFSStorageClass({
  name: 'high-iops-efs',
  fileSystemId: 'fs-0123456789abcdef0',
  performanceMode: 'maxIO', // Higher IOPS, slightly higher latency
  directoryPerms: '0755'
});
```

### Throughput Modes

#### Bursting (Default)

```typescript
rutter.addAWSEFSStorageClass({
  name: 'bursting-efs',
  fileSystemId: 'fs-0123456789abcdef0',
  throughputMode: 'bursting', // Scales with file system size
  directoryPerms: '0755'
});
```

#### Provisioned

```typescript
rutter.addAWSEFSStorageClass({
  name: 'provisioned-efs',
  fileSystemId: 'fs-0123456789abcdef0',
  throughputMode: 'provisioned',
  provisionedThroughputInMibps: 100, // Guaranteed throughput
  directoryPerms: '0755'
});
```

## Security Configuration

### IAM Permissions

The EFS CSI driver needs these permissions:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "elasticfilesystem:DescribeAccessPoints",
        "elasticfilesystem:DescribeFileSystems",
        "elasticfilesystem:DescribeMountTargets",
        "elasticfilesystem:CreateAccessPoint",
        "elasticfilesystem:DeleteAccessPoint"
      ],
      "Resource": "*"
    }
  ]
}
```

### EFS Security Groups

```bash
# Allow NFS traffic from EKS nodes
aws ec2 authorize-security-group-ingress \
  --group-id sg-efs-12345678 \
  --protocol tcp \
  --port 2049 \
  --source-group sg-eks-nodes-12345678
```

### Encryption at Rest

```typescript
// EFS with encryption (set during EFS creation)
rutter.addAWSEFSStorageClass({
  name: 'encrypted-efs',
  fileSystemId: 'fs-encrypted123456789', // Must be created with encryption
  directoryPerms: '0755'
});
```

## Monitoring & Troubleshooting

### Check EFS Mount Status

```bash
# Check if EFS is mounted in pods
kubectl exec -it pod-name -- df -h | grep efs

# Check EFS CSI driver logs
kubectl logs -n kube-system -l app=efs-csi-controller

# Verify mount targets
aws efs describe-mount-targets --file-system-id fs-0123456789abcdef0
```

### Performance Monitoring

```bash
# Monitor EFS metrics
aws cloudwatch get-metric-statistics \
  --namespace AWS/EFS \
  --metric-name TotalIOBytes \
  --dimensions Name=FileSystemId,Value=fs-0123456789abcdef0 \
  --start-time 2023-01-01T00:00:00Z \
  --end-time 2023-01-01T01:00:00Z \
  --period 300 \
  --statistics Sum
```

## Cost Optimization

### EFS Storage Classes

```bash
# Set lifecycle policy to move files to IA storage
aws efs put-lifecycle-configuration \
  --file-system-id fs-0123456789abcdef0 \
  --lifecycle-policies \
  TransitionToIA=AFTER_30_DAYS,TransitionToPrimaryStorageClass=AFTER_1_ACCESS
```

### Right-Size Provisioned Throughput

```typescript
// Start with lower throughput, monitor and adjust
rutter.addAWSEFSStorageClass({
  name: 'cost-optimized-efs',
  fileSystemId: 'fs-0123456789abcdef0',
  throughputMode: 'provisioned',
  provisionedThroughputInMibps: 50, // Start low, increase if needed
  directoryPerms: '0755'
});
```

## Best Practices

1. **Use Retain policy** - Prevent accidental data loss
2. **Set appropriate permissions** - Match your application needs
3. **Monitor performance** - EFS performance depends on usage patterns
4. **Use access points** - Better security and path management
5. **Consider IA storage** - Automatic cost optimization for infrequent access
6. **Plan for cross-AZ** - EFS works across availability zones

## Limitations

- **Performance**: Lower IOPS compared to EBS for single-threaded workloads
- **Cost**: More expensive than EBS for high-throughput workloads
- **Latency**: Higher latency than local storage
- **POSIX**: Full POSIX compliance may have edge cases

## Related Examples

- [PVC Example](PersistentVolumeClaim-Example) - Use EFS StorageClass in claims
- [AWS EBS Example](AWS-EBS-Example) - Block storage alternative
- [StorageClass Example](StorageClass-Example) - Generic storage classes
- [Deployment Example](Deployment-Example) - Mount EFS in pods
