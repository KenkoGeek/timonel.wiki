# Examples

This page contains practical examples of using Timonel to create Helm charts for various scenarios.

## Basic Web Application

```typescript
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel/lib/helm';

const rutter = new Rutter({
  meta: { name: 'web-app', version: '1.0.0' },
  defaultValues: {
    image: { repository: 'nginx', tag: '1.27' },
    replicas: 2,
    service: { port: 80 }
  }
});

rutter.addDeployment({
  name: 'web-app',
  image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`,
  replicas: Number(valuesRef('replicas')),
  containerPort: 80
});

rutter.addService({
  name: 'web-app',
  port: Number(valuesRef('service.port'))
});

export default function run(outDir: string) {
  rutter.write(outDir);
}
```

## Database with Persistent Storage

```typescript
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel/lib/helm';

const rutter = new Rutter({
  meta: { name: 'postgres-db', version: '1.0.0' },
  defaultValues: {
    postgres: {
      image: 'postgres:15',
      database: 'myapp',
      storage: '10Gi'
    }
  }
});

rutter.addPersistentVolumeClaim({
  name: 'postgres-pvc',
  accessModes: ['ReadWriteOnce'],
  resources: {
    requests: {
      storage: valuesRef('postgres.storage')
    }
  }
});

rutter.addStatefulSet({
  name: 'postgres',
  replicas: 1,
  serviceName: 'postgres',
  template: {
    metadata: {
      labels: { app: 'postgres' }
    },
    spec: {
      containers: [
        {
          name: 'postgres',
          image: valuesRef('postgres.image'),
          env: [
            {
              name: 'POSTGRES_DB',
              value: valuesRef('postgres.database')
            },
            {
              name: 'POSTGRES_PASSWORD',
              valueFrom: {
                secretKeyRef: {
                  name: 'postgres-secret',
                  key: 'password'
                }
              }
            }
          ],
          ports: [{ containerPort: 5432 }],
          volumeMounts: [
            {
              name: 'postgres-storage',
              mountPath: '/var/lib/postgresql/data'
            }
          ]
        }
      ],
      volumes: [
        {
          name: 'postgres-storage',
          persistentVolumeClaim: {
            claimName: 'postgres-pvc'
          }
        }
      ]
    }
  }
});

export default function run(outDir: string) {
  rutter.write(outDir);
}
```

## Microservices with Ingress

```typescript
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel/lib/helm';

const rutter = new Rutter({
  meta: { name: 'microservices', version: '1.0.0' },
  defaultValues: {
    domain: 'example.com',
    services: {
      api: { image: 'api:latest', port: 8080 },
      frontend: { image: 'frontend:latest', port: 3000 }
    }
  }
});

// API Service
rutter.addDeployment({
  name: 'api',
  image: valuesRef('services.api.image'),
  replicas: 3,
  containerPort: Number(valuesRef('services.api.port'))
});

rutter.addService({
  name: 'api',
  port: Number(valuesRef('services.api.port'))
});

// Frontend Service
rutter.addDeployment({
  name: 'frontend',
  image: valuesRef('services.frontend.image'),
  replicas: 2,
  containerPort: Number(valuesRef('services.frontend.port'))
});

rutter.addService({
  name: 'frontend',
  port: Number(valuesRef('services.frontend.port'))
});

// Ingress
rutter.addIngress({
  name: 'microservices-ingress',
  rules: [
    {
      host: valuesRef('domain'),
      http: {
        paths: [
          {
            path: '/api',
            pathType: 'Prefix',
            backend: {
              service: {
                name: 'api',
                port: { number: Number(valuesRef('services.api.port')) }
              }
            }
          },
          {
            path: '/',
            pathType: 'Prefix',
            backend: {
              service: {
                name: 'frontend',
                port: { number: Number(valuesRef('services.frontend.port')) }
              }
            }
          }
        ]
      }
    }
  ]
});

export default function run(outDir: string) {
  rutter.write(outDir);
}
```

For more specific examples, see:
- [Basic Examples](Basic-Examples)
- [AWS Integration](AWS-Integration)
- [Multi-Cloud Support](Multi-Cloud-Support)
- [Advanced Configuration](Advanced-Configuration)
