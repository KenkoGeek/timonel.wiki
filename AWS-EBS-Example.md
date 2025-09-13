# addAWSEBSStorageClass() Example

Creates AWS EBS-specific StorageClasses with optimized parameters for different workload types.

## Basic Usage

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'aws-storage', version: '1.0.0' }
});

// High-performance GP3 for databases
rutter.addAWSEBSStorageClass({
  name: 'database-gp3',
  volumeType: 'gp3',
  iops: 4000,
  throughput: 250,
  encrypted: true,
  reclaimPolicy: 'Delete',
  allowVolumeExpansion: true
});
```

## Generated YAML ✅

```yaml
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: database-gp3
  labels:
    app.kubernetes.io/name: '{{ include "chart.name" . }}'
    helm.sh/chart: "{{ .Chart.Name }}-{{ .Chart.Version }}"
    app.kubernetes.io/instance: "{{ .Release.Name }}"
    app.kubernetes.io/version: "{{ .Chart.Version }}"
    app.kubernetes.io/managed-by: "{{ .Release.Service }}"
    app.kubernetes.io/part-of: "{{ .Chart.Name }}"
provisioner: ebs.csi.aws.com
parameters:
  type: gp3
  iops: "4000"
  throughput: "250"
  encrypted: "true"
reclaimPolicy: Delete
allowVolumeExpansion: true
volumeBindingMode: WaitForFirstConsumer
```

## Test Results ✅

**Successfully tested with Timonel v2.6.2+:**

```bash
# StorageClass created successfully
kubectl get storageclass database-gp3
# NAME           PROVISIONER       RECLAIMPOLICY   VOLUMEBINDINGMODE      ALLOWVOLUMEEXPANSION
# database-gp3   ebs.csi.aws.com   Delete          WaitForFirstConsumer   true

# PVC using the StorageClass
kubectl get pvc mysql-pvc
# NAME        STATUS   VOLUME                                     CAPACITY   ACCESS MODES   STORAGECLASS
# mysql-pvc   Bound    pvc-d5d4d1ca-97b9-401e-a58a-1a0e7fc26313   20Gi       RWO            database-gp3
```

## Prerequisites

### EBS CSI Driver

```bash
# Install EBS CSI Driver addon
eksctl create addon --name aws-ebs-csi-driver --cluster my-cluster

# Or via AWS CLI
aws eks create-addon \
  --cluster-name my-cluster \
  --addon-name aws-ebs-csi-driver \
  --addon-version v1.19.0-eksbuild.2
```

### IAM Permissions

The EBS CSI driver needs permissions to manage EBS volumes:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "ec2:CreateSnapshot",
        "ec2:AttachVolume",
        "ec2:DetachVolume",
        "ec2:ModifyVolume",
        "ec2:DescribeAvailabilityZones",
        "ec2:DescribeInstances",
        "ec2:DescribeSnapshots",
        "ec2:DescribeVolumes",
        "ec2:CreateTags",
        "ec2:CreateVolume",
        "ec2:DeleteVolume",
        "ec2:DeleteSnapshot"
      ],
      "Resource": "*"
    }
  ]
}
```

## Volume Types & Use Cases

### GP3 (General Purpose SSD) - Recommended

```typescript
// Balanced performance and cost
rutter.addAWSEBSStorageClass({
  name: 'general-purpose-gp3',
  volumeType: 'gp3',
  iops: 3000,        // 3,000-16,000 IOPS
  throughput: 125,   // 125-1,000 MiB/s
  encrypted: true,
  allowVolumeExpansion: true
});
```

### GP2 (General Purpose SSD) - Legacy

```typescript
// Older generation, IOPS tied to volume size
rutter.addAWSEBSStorageClass({
  name: 'legacy-gp2',
  volumeType: 'gp2',
  encrypted: true,
  allowVolumeExpansion: true
});
```

### IO1/IO2 (Provisioned IOPS SSD)

```typescript
// High-performance for critical workloads
rutter.addAWSEBSStorageClass({
  name: 'mission-critical-io2',
  volumeType: 'io2',
  iops: 10000,       // Up to 64,000 IOPS
  encrypted: true,
  allowVolumeExpansion: true
});
```

### ST1 (Throughput Optimized HDD)

```typescript
// Big data, data warehouses
rutter.addAWSEBSStorageClass({
  name: 'big-data-st1',
  volumeType: 'st1',
  encrypted: true,
  allowVolumeExpansion: true
});
```

### SC1 (Cold HDD)

```typescript
// Infrequent access, lowest cost
rutter.addAWSEBSStorageClass({
  name: 'archive-sc1',
  volumeType: 'sc1',
  encrypted: true,
  allowVolumeExpansion: false
});
```

## Performance Optimization

### Database Workloads

```typescript
rutter.addAWSEBSStorageClass({
  name: 'database-optimized',
  volumeType: 'gp3',
  iops: 8000,        // High IOPS for database
  throughput: 500,   // High throughput
  encrypted: true,
  allowVolumeExpansion: true,
  volumeBindingMode: 'WaitForFirstConsumer' // Ensure same AZ as pod
});
```

### Log Storage

```typescript
rutter.addAWSEBSStorageClass({
  name: 'log-storage',
  volumeType: 'gp3',
  iops: 3000,
  throughput: 250,   // Optimized for sequential writes
  encrypted: true,
  allowVolumeExpansion: true
});
```

### Development Environment

```typescript
rutter.addAWSEBSStorageClass({
  name: 'dev-storage',
  volumeType: 'gp3',
  iops: 3000,        // Baseline performance
  throughput: 125,   // Baseline throughput
  encrypted: false,  // Optional for dev
  reclaimPolicy: 'Delete', // Clean up automatically
  allowVolumeExpansion: true
});
```

## Encryption Options

### Default EBS Encryption

```typescript
rutter.addAWSEBSStorageClass({
  name: 'encrypted-default',
  volumeType: 'gp3',
  encrypted: true, // Uses default EBS encryption key
  allowVolumeExpansion: true
});
```

### Custom KMS Key

```typescript
rutter.addAWSEBSStorageClass({
  name: 'encrypted-custom',
  volumeType: 'gp3',
  encrypted: true,
  kmsKeyId: 'arn:aws:kms:us-east-1:123456789012:key/12345678-1234-1234-1234-123456789012',
  allowVolumeExpansion: true
});
```

## Cost Optimization

### Tiered Storage Strategy

```typescript
// Hot data - high performance
rutter.addAWSEBSStorageClass({
  name: 'hot-data',
  volumeType: 'gp3',
  iops: 6000,
  throughput: 300
});

// Warm data - balanced
rutter.addAWSEBSStorageClass({
  name: 'warm-data',
  volumeType: 'gp3',
  iops: 3000,
  throughput: 125
});

// Cold data - cost optimized
rutter.addAWSEBSStorageClass({
  name: 'cold-data',
  volumeType: 'sc1' // Cheapest option
});
```

## Usage with PVCs

```typescript
// Create StorageClass
rutter.addAWSEBSStorageClass({
  name: 'app-storage',
  volumeType: 'gp3',
  iops: 4000,
  throughput: 250,
  encrypted: true
});

// Use in PVC
rutter.addPersistentVolumeClaim({
  name: 'app-data',
  accessModes: ['ReadWriteOnce'],
  size: '100Gi',
  storageClassName: 'app-storage' // Reference the StorageClass
});

// Mount in deployment
rutter.addDeployment({
  name: 'database',
  containers: [{
    name: 'postgres',
    image: 'postgres:15',
    volumeMounts: [
      { name: 'data', mountPath: '/var/lib/postgresql/data' }
    ]
  }],
  volumes: [
    {
      name: 'data',
      persistentVolumeClaim: { claimName: 'app-data' }
    }
  ]
});
```

## Monitoring & Troubleshooting

### Check Volume Performance

```bash
# Check EBS volume details
aws ec2 describe-volumes --volume-ids vol-1234567890abcdef0

# Monitor IOPS and throughput
aws cloudwatch get-metric-statistics \
  --namespace AWS/EBS \
  --metric-name VolumeReadOps \
  --dimensions Name=VolumeId,Value=vol-1234567890abcdef0 \
  --start-time 2023-01-01T00:00:00Z \
  --end-time 2023-01-01T01:00:00Z \
  --period 300 \
  --statistics Sum
```

### Debug PVC Issues

```bash
# Check StorageClass
kubectl describe storageclass database-gp3

# Check PVC status
kubectl describe pvc mysql-pvc

# Check EBS CSI driver logs
kubectl logs -n kube-system -l app=ebs-csi-controller
```

## Best Practices

1. **Use GP3 over GP2** - Better performance/cost ratio
2. **Enable encryption** - Security requirement for most workloads
3. **Set appropriate IOPS/throughput** - Match workload requirements
4. **Use WaitForFirstConsumer** - Ensures volume in same AZ as pod
5. **Enable volume expansion** - Allow growth without downtime
6. **Monitor costs** - GP3 with high IOPS can be expensive

## Performance Guidelines

| Workload Type | Volume Type | IOPS | Throughput | Size Range |
|---------------|-------------|------|------------|------------|
| **Database** | gp3 | 6000-16000 | 250-1000 MiB/s | 100Gi-1Ti |
| **Web Apps** | gp3 | 3000-6000 | 125-250 MiB/s | 20Gi-100Gi |
| **Logs** | gp3 | 3000 | 250 MiB/s | 50Gi-500Gi |
| **Big Data** | st1 | N/A | 500 MiB/s | 500Gi-16Ti |
| **Archive** | sc1 | N/A | 250 MiB/s | 500Gi-16Ti |

## Related Examples

- [PVC Example](PersistentVolumeClaim-Example) - Use EBS StorageClass in claims
- [AWS EFS Example](AWS-EFS-Example) - Shared storage alternative
- [StorageClass Example](StorageClass-Example) - Generic storage classes
- [WordPress Umbrella Example](WordPress-Umbrella-Complete) - Real-world usage
