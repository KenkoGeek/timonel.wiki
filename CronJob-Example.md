# CronJob Example

Create Kubernetes CronJobs for scheduled batch workloads.

## addCronJob

Creates a CronJob resource for running scheduled tasks.

```typescript
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel/lib/helm';

const rutter = new Rutter({
  meta: { name: 'cronjob-example', version: '1.0.0' },
  defaultValues: {
    backup: {
      image: 'postgres:15',
      schedule: '0 2 * * *'  // Daily at 2 AM
    }
  }
});

// Database backup job
rutter.addCronJob({
  name: 'database-backup',
  schedule: valuesRef('backup.schedule'),
  jobTemplate: {
    spec: {
      template: {
        metadata: {
          labels: {
            app: 'database-backup',
            type: 'maintenance'
          }
        },
        spec: {
          containers: [
            {
              name: 'backup',
              image: valuesRef('backup.image'),
              command: ['/bin/bash'],
              args: ['-c', 'pg_dump $DATABASE_URL > /backup/db-$(date +%Y%m%d).sql'],
              env: [
                {
                  name: 'DATABASE_URL',
                  valueFrom: {
                    secretKeyRef: {
                      name: 'database-secret',
                      key: 'url'
                    }
                  }
                }
              ],
              resources: {
                requests: {
                  cpu: '100m',
                  memory: '256Mi'
                },
                limits: {
                  cpu: '500m',
                  memory: '512Mi'
                }
              },
              volumeMounts: [
                {
                  name: 'backup-storage',
                  mountPath: '/backup'
                }
              ]
            }
          ],
          volumes: [
            {
              name: 'backup-storage',
              persistentVolumeClaim: {
                claimName: 'backup-pvc'
              }
            }
          ],
          restartPolicy: 'OnFailure'
        }
      },
      backoffLimit: 3,
      activeDeadlineSeconds: 3600,  // 1 hour timeout
      ttlSecondsAfterFinished: 86400  // Clean up after 24 hours
    }
  },
  concurrencyPolicy: 'Forbid',
  startingDeadlineSeconds: 300,
  successfulJobsHistoryLimit: 3,
  failedJobsHistoryLimit: 1
});

// Log cleanup job
rutter.addCronJob({
  name: 'log-cleanup',
  schedule: '0 0 * * 0',  // Weekly on Sunday
  jobTemplate: {
    spec: {
      template: {
        spec: {
          containers: [
            {
              name: 'cleanup',
              image: 'alpine:latest',
              command: ['/bin/sh'],
              args: ['-c', 'find /logs -name "*.log" -mtime +7 -delete'],
              volumeMounts: [
                {
                  name: 'log-volume',
                  mountPath: '/logs',
                  readOnly: false
                }
              ]
            }
          ],
          volumes: [
            {
              name: 'log-volume',
              persistentVolumeClaim: {
                claimName: 'logs-pvc'
              }
            }
          ],
          restartPolicy: 'Never'
        }
      }
    }
  },
  concurrencyPolicy: 'Replace'
});
```

## Generated YAML

```yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: database-backup
spec:
  schedule: "{{ .Values.backup.schedule }}"
  concurrencyPolicy: Forbid
  startingDeadlineSeconds: 300
  successfulJobsHistoryLimit: 3
  failedJobsHistoryLimit: 1
  jobTemplate:
    spec:
      template:
        metadata:
          labels:
            app: database-backup
            type: maintenance
        spec:
          containers:
            - name: backup
              image: "{{ .Values.backup.image }}"
              command: ["/bin/bash"]
              args: ["-c", "pg_dump $DATABASE_URL > /backup/db-$(date +%Y%m%d).sql"]
              env:
                - name: DATABASE_URL
                  valueFrom:
                    secretKeyRef:
                      name: database-secret
                      key: url
              resources:
                requests:
                  cpu: 100m
                  memory: 256Mi
                limits:
                  cpu: 500m
                  memory: 512Mi
              volumeMounts:
                - name: backup-storage
                  mountPath: /backup
          volumes:
            - name: backup-storage
              persistentVolumeClaim:
                claimName: backup-pvc
          restartPolicy: OnFailure
      backoffLimit: 3
      activeDeadlineSeconds: 3600
      ttlSecondsAfterFinished: 86400
```

## Parameters

- `name`: CronJob name
- `schedule`: Cron schedule expression
- `jobTemplate`: Job template specification
- `concurrencyPolicy`: 'Allow', 'Forbid', or 'Replace' (optional)
- `startingDeadlineSeconds`: Deadline for starting job (optional)
- `suspend`: Suspend execution (optional)
- `successfulJobsHistoryLimit`: Successful jobs to keep (optional)
- `failedJobsHistoryLimit`: Failed jobs to keep (optional)
- `labels`: Resource labels (optional)
- `annotations`: Resource annotations (optional)

## Common Cron Schedules

```bash
# Every minute
"* * * * *"

# Every hour at minute 0
"0 * * * *"

# Daily at 2:30 AM
"30 2 * * *"

# Weekly on Sunday at midnight
"0 0 * * 0"

# Monthly on 1st at midnight
"0 0 1 * *"

# Every 15 minutes
"*/15 * * * *"

# Weekdays at 9 AM
"0 9 * * 1-5"
```

## Concurrency Policies

- **Allow**: Multiple jobs can run concurrently
- **Forbid**: Skip new job if previous is still running
- **Replace**: Cancel running job and start new one

## Use Cases

- Database backups
- Log rotation and cleanup
- Data synchronization
- Report generation
- Certificate renewal
- Cache warming
- Batch data processing

## Best Practices

1. Set appropriate resource limits
2. Use `ttlSecondsAfterFinished` for cleanup
3. Configure proper `backoffLimit` for retries
4. Use `Forbid` concurrency for exclusive operations
5. Monitor job success/failure rates
6. Use secrets for sensitive configuration
7. Set reasonable `activeDeadlineSeconds`
