# addJob() Example

Creates Kubernetes Jobs for running one-time tasks like database migrations, data processing, or batch operations.

## Basic Usage

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'batch-jobs', version: '1.0.0' }
});

// Database migration job
rutter.addJob({
  name: 'database-migration',
  image: 'migrate/migrate:latest',
  command: ['migrate'],
  args: ['-path', '/migrations', '-database', 'postgres://user:pass@db:5432/mydb?sslmode=disable', 'up'],
  restartPolicy: 'OnFailure',
  backoffLimit: 3,
  completions: 1,
  parallelism: 1
});
```

## Generated YAML ✅

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: database-migration
  labels:
    app.kubernetes.io/name: '{{ include "chart.name" . }}'
    helm.sh/chart: "{{ .Chart.Name }}-{{ .Chart.Version }}"
    app.kubernetes.io/instance: "{{ .Release.Name }}"
    app.kubernetes.io/version: "{{ .Chart.Version }}"
    app.kubernetes.io/managed-by: "{{ .Release.Service }}"
    app.kubernetes.io/part-of: "{{ .Chart.Name }}"
spec:
  backoffLimit: 3
  completions: 1
  parallelism: 1
  template:
    metadata:
      labels:
        app.kubernetes.io/name: '{{ include "chart.name" . }}'
    spec:
      containers:
        - name: database-migration
          image: migrate/migrate:latest
          command:
            - migrate
          args:
            - -path
            - /migrations
            - -database
            - postgres://user:pass@db:5432/mydb?sslmode=disable
            - up
      restartPolicy: OnFailure
```

## Test Results ✅

**Successfully deployed on kind cluster:**

```bash
# Job created and executed
kubectl get job database-migration
# NAME                 COMPLETIONS   DURATION   AGE
# database-migration   0/1           5s         5s

# Pod created for job execution
kubectl get pods -l app.kubernetes.io/name=test-all-helpers
# NAME                           READY   STATUS    RESTARTS     AGE
# database-migration-drnzx       0/1     Error     1 (3s ago)   4s  # Expected - no real DB
```

## Key Features

- **One-time Execution**: Runs until completion or failure
- **Retry Logic**: Configurable backoff and retry limits
- **Parallel Execution**: Can run multiple pods simultaneously
- **Completion Tracking**: Monitors success/failure status
- **Resource Management**: Automatic cleanup after completion

## Job Types & Patterns

### 1. Database Migration

```typescript
rutter.addJob({
  name: 'db-migration',
  image: 'flyway/flyway:latest',
  command: ['flyway'],
  args: ['migrate'],
  env: [
    { name: 'FLYWAY_URL', value: 'jdbc:postgresql://postgres:5432/mydb' },
    { name: 'FLYWAY_USER', valueFrom: { secretKeyRef: { name: 'db-secret', key: 'username' } } },
    { name: 'FLYWAY_PASSWORD', valueFrom: { secretKeyRef: { name: 'db-secret', key: 'password' } } },
    { name: 'FLYWAY_LOCATIONS', value: 'filesystem:/flyway/sql' }
  ],
  restartPolicy: 'OnFailure',
  backoffLimit: 5,
  completions: 1,
  parallelism: 1,
  activeDeadlineSeconds: 600 // 10 minutes timeout
});
```

### 2. Data Processing

```typescript
rutter.addJob({
  name: 'data-processor',
  image: 'python:3.9',
  command: ['python'],
  args: ['/app/process_data.py'],
  env: [
    { name: 'INPUT_PATH', value: '/data/input' },
    { name: 'OUTPUT_PATH', value: '/data/output' },
    { name: 'BATCH_SIZE', value: '1000' }
  ],
  restartPolicy: 'Never', // Don't retry on failure
  backoffLimit: 0,
  completions: 1,
  parallelism: 1,
  ttlSecondsAfterFinished: 3600 // Clean up after 1 hour
});
```

### 3. Parallel Batch Processing

```typescript
rutter.addJob({
  name: 'parallel-processor',
  image: 'batch-processor:latest',
  command: ['./process'],
  args: ['--worker-id', '$(JOB_COMPLETION_INDEX)'],
  env: [
    { name: 'TOTAL_WORKERS', value: '5' },
    { name: 'JOB_COMPLETION_INDEX', valueFrom: { fieldRef: { fieldPath: 'metadata.annotations["batch.kubernetes.io/job-completion-index"]' } } }
  ],
  restartPolicy: 'OnFailure',
  backoffLimit: 3,
  completions: 5,    // Run 5 instances
  parallelism: 3,    // Max 3 running at once
  completionMode: 'Indexed' // Each pod gets unique index
});
```

### 4. Backup Job

```typescript
rutter.addJob({
  name: 'database-backup',
  image: 'postgres:15',
  command: ['pg_dump'],
  args: [
    '-h', 'postgres-service',
    '-U', 'postgres',
    '-d', 'mydb',
    '-f', '/backup/backup-$(date +%Y%m%d-%H%M%S).sql'
  ],
  env: [
    { name: 'PGPASSWORD', valueFrom: { secretKeyRef: { name: 'postgres-secret', key: 'password' } } }
  ],
  restartPolicy: 'OnFailure',
  backoffLimit: 2,
  completions: 1,
  parallelism: 1,
  schedule: '0 2 * * *' // Run daily at 2 AM (if using CronJob)
});
```

### 5. Cleanup Job

```typescript
rutter.addJob({
  name: 'cleanup-old-files',
  image: 'alpine:latest',
  command: ['sh'],
  args: ['-c', 'find /data -type f -mtime +30 -delete'],
  restartPolicy: 'OnFailure',
  backoffLimit: 1,
  completions: 1,
  parallelism: 1,
  ttlSecondsAfterFinished: 300 // Clean up job after 5 minutes
});
```

## Job Configuration Options

### Restart Policies

```typescript
// Never restart on failure
restartPolicy: 'Never'

// Restart on failure (recommended for most jobs)
restartPolicy: 'OnFailure'
```

### Completion Modes

```typescript
// Standard completion (default)
completionMode: 'NonIndexed'

// Indexed completion (each pod gets unique index)
completionMode: 'Indexed'
```

### Parallelism Strategies

```typescript
// Sequential execution
completions: 5,
parallelism: 1

// Full parallel execution
completions: 5,
parallelism: 5

// Controlled parallel execution
completions: 10,
parallelism: 3  // Max 3 pods running at once
```

## Advanced Job Patterns

### Job with Init Container

```typescript
rutter.addJob({
  name: 'job-with-init',
  image: 'main-processor:latest',
  initContainers: [
    {
      name: 'setup',
      image: 'setup:latest',
      command: ['sh', '-c', 'echo "Setting up..." && sleep 5']
    }
  ],
  command: ['./main-process'],
  restartPolicy: 'OnFailure',
  backoffLimit: 3
});
```

### Job with Volumes

```typescript
rutter.addJob({
  name: 'file-processor',
  image: 'file-processor:latest',
  command: ['./process-files'],
  volumeMounts: [
    { name: 'input-data', mountPath: '/input' },
    { name: 'output-data', mountPath: '/output' },
    { name: 'config', mountPath: '/config' }
  ],
  volumes: [
    { name: 'input-data', persistentVolumeClaim: { claimName: 'input-pvc' } },
    { name: 'output-data', persistentVolumeClaim: { claimName: 'output-pvc' } },
    { name: 'config', configMap: { name: 'processor-config' } }
  ],
  restartPolicy: 'OnFailure'
});
```

### Job with Resource Limits

```typescript
rutter.addJob({
  name: 'resource-intensive-job',
  image: 'heavy-processor:latest',
  resources: {
    requests: { cpu: '2', memory: '4Gi' },
    limits: { cpu: '4', memory: '8Gi' }
  },
  restartPolicy: 'OnFailure',
  backoffLimit: 1,
  activeDeadlineSeconds: 3600 // 1 hour timeout
});
```

## Monitoring Jobs

### Check Job Status

```bash
# List all jobs
kubectl get jobs

# Get detailed job information
kubectl describe job my-job

# Check job pods
kubectl get pods -l job-name=my-job

# View job logs
kubectl logs -l job-name=my-job
```

### Job Conditions

```bash
# Check job completion status
kubectl get job my-job -o jsonpath='{.status.conditions[*].type}'

# Common conditions:
# - Complete: Job finished successfully
# - Failed: Job failed after backoffLimit retries
# - Suspended: Job is suspended
```

## Troubleshooting

### Common Issues

#### Job Never Completes

```bash
# Check pod status
kubectl get pods -l job-name=my-job

# Check pod logs for errors
kubectl logs pod-name

# Check resource constraints
kubectl describe pod pod-name | grep -A 5 "Limits\|Requests"
```

#### Job Fails Repeatedly

```bash
# Check backoff limit
kubectl describe job my-job | grep "Backoff Limit"

# View failure reasons
kubectl describe job my-job | grep -A 10 "Events"

# Common fixes:
# - Increase backoffLimit
# - Fix application errors
# - Adjust resource limits
# - Check dependencies (DB, services)
```

#### Job Pods Stuck Pending

```bash
# Check resource availability
kubectl describe pod pod-name | grep -A 5 "Events"

# Check node capacity
kubectl top nodes

# Check for resource quotas
kubectl describe resourcequota -n namespace
```

## Best Practices

1. **Set Resource Limits** - Prevent jobs from consuming all cluster resources
2. **Use Appropriate Restart Policy** - `OnFailure` for retryable jobs, `Never` for one-shot tasks
3. **Set Timeouts** - Use `activeDeadlineSeconds` to prevent runaway jobs
4. **Clean Up** - Use `ttlSecondsAfterFinished` for automatic cleanup
5. **Monitor Progress** - Implement logging and status reporting
6. **Handle Secrets Securely** - Use Kubernetes secrets for sensitive data

## Job vs CronJob

### Use Job When

- One-time execution needed
- Triggered by events or deployments
- Part of a deployment pipeline
- Manual execution required

### Use CronJob When

- Scheduled execution needed
- Recurring tasks (backups, cleanup)
- Time-based triggers
- Automated maintenance tasks

## Interface Limitations

Timonel's Job interface is simplified:

```typescript
interface JobSpec {
  name: string;
  image: string;
  command?: string[];
  args?: string[];
  completions?: number;
  parallelism?: number;
  backoffLimit?: number;
  activeDeadlineSeconds?: number;
  ttlSecondsAfterFinished?: number;
  completionMode?: 'NonIndexed' | 'Indexed';
  suspend?: boolean;
  restartPolicy?: 'Never' | 'OnFailure';
  env?: Array<{name: string, value?: string, valueFrom?: unknown}>;
}
```

**For advanced features like volumes, init containers, or complex security contexts, you may need to use raw YAML or contribute to Timonel.**

## Related Examples

- [ConfigMap Example](ConfigMap-Example) - Configuration for jobs
- [Secret Example](Secret-Example) - Credentials for jobs
- [PVC Example](PersistentVolumeClaim-Example) - Storage for jobs
- [ServiceAccount Example](ServiceAccount-Example) - RBAC for jobs
