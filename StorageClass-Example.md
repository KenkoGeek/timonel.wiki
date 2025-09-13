# addStorageClass() Example

Creates Kubernetes StorageClasses for dynamic volume provisioning.

## ✅ FIXED in Timonel v2.6.2+

**StorageClass helpers now work correctly!** The interface bug has been resolved.

## Basic Usage (Working in v2.6.2+)

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'storage-config', version: '1.0.0' }
});

rutter.addStorageClass({
  name: 'fast-ssd',
  provisioner: 'kubernetes.io/aws-ebs',
  parameters: {
    type: 'gp3',
    iops: '3000',
    throughput: '125'
  },
  reclaimPolicy: 'Delete',
  allowVolumeExpansion: true,
  volumeBindingMode: 'WaitForFirstConsumer'
});
```

## Generated YAML (Correct in v2.6.2+)

```yaml
# ✅ Timonel v2.6.2+ generates (CORRECT)
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: fast-ssd
provisioner: kubernetes.io/aws-ebs    # ← Fields directly here (fixed!)
parameters:
  type: gp3
  iops: "3000"
  throughput: "125"
reclaimPolicy: Delete
allowVolumeExpansion: true
volumeBindingMode: WaitForFirstConsumer
```

## Test Results ✅

**Successfully tested on kind cluster with Timonel v2.6.2:**

```bash
# Deployment successful
helm install test-sc charts/test-storageclass
# NAME: test-sc
# STATUS: deployed

# StorageClasses created correctly
kubectl get storageclass | grep test-
# test-aws-ebs-sc      ebs.csi.aws.com                Delete          WaitForFirstConsumer   true
# test-aws-efs-sc      efs.csi.aws.com                Retain          Immediate              false  
# test-generic-sc      kubernetes.io/no-provisioner   Delete          Immediate              false
```

## Correct Structure

```yaml
# ✅ Kubernetes expects (CORRECT)
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: fast-ssd
provisioner: kubernetes.io/aws-ebs    # ← Fields go directly here
parameters:
  type: gp3
  iops: "3000"
  throughput: "125"
reclaimPolicy: Delete
allowVolumeExpansion: true
volumeBindingMode: WaitForFirstConsumer
```

## Error Messages

```bash
# Deployment fails with:
Error: INSTALLATION FAILED: StorageClass.storage.k8s.io "fast-ssd" is invalid: provisioner: Required value

# Kubernetes logs show:
Warning: unknown field "spec"
```

## Workaround Solutions

### 1. Manual YAML Creation

```yaml
# Create correct StorageClass manually
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: manual-fast-ssd
provisioner: kubernetes.io/aws-ebs
parameters:
  type: gp3
reclaimPolicy: Delete
allowVolumeExpansion: true
```

### 2. Use Existing StorageClasses

```bash
# Check available StorageClasses
kubectl get storageclass

# Use default or existing ones in PVCs
apiVersion: v1
kind: PersistentVolumeClaim
spec:
  storageClassName: gp2  # Use existing
```

## AWS StorageClass Examples

### EBS GP3 (Manual)

```yaml
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: ebs-gp3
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

### EFS Shared Storage (Manual)

```yaml
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: efs-shared
provisioner: efs.csi.aws.com
parameters:
  fileSystemId: fs-0123456789abcdef0
  directoryPerms: "0755"
reclaimPolicy: Retain
volumeBindingMode: Immediate
```

## Test Results ❌

**Tested on multiple Kubernetes versions:**

- **k8s 1.28.0**: ❌ Same error
- **k8s 1.31.0**: ❌ Same error  
- **k8s 1.34.0**: ❌ Same error

**Error consistent across all versions:**

```bash
StorageClass.storage.k8s.io "test-sc" is invalid: provisioner: Required value
Warning: unknown field "spec"
```

## StorageClass Types

### Local Storage

```yaml
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: local-storage
provisioner: kubernetes.io/no-provisioner
volumeBindingMode: WaitForFirstConsumer
reclaimPolicy: Delete
```

### NFS Storage

```yaml
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: nfs-storage
provisioner: nfs.csi.k8s.io
parameters:
  server: nfs-server.example.com
  share: /exports/data
reclaimPolicy: Retain
```

## Best Practices

1. **Use existing StorageClasses** - Check `kubectl get sc` first
2. **Create manually for now** - Until Timonel fixes the interface
3. **Test in development** - Verify provisioning works
4. **Consider reclaim policy** - Delete vs Retain for data safety
5. **Enable volume expansion** - For future growth

## Related Examples

- [PVC Example](PersistentVolumeClaim-Example) - Use StorageClass in claims
- [AWS EBS Example](AWS-EBS-Example) - EBS-specific configuration
- [AWS EFS Example](AWS-EFS-Example) - EFS-specific configuration

## Contributing

This is a known issue that needs fixing in Timonel. The StorageClass template should remove the `spec` wrapper and place fields directly under the resource.
