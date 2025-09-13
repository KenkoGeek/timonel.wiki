# addDeployment() Example

Creates Kubernetes Deployments with containers, volumes, and configuration.

## Basic Usage

```typescript
import { Rutter, valuesRef } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' }
});

rutter.addDeployment({
  name: 'wordpress',
  replicas: valuesRef('wordpress.replicaCount'),
  containers: [
    {
      name: 'wordpress',
      image: 'wordpress:6.3-apache',
      ports: [{ containerPort: 80 }],
      env: [
        {
          name: 'WORDPRESS_DB_HOST',
          value: 'mysql-service:3306'
        },
        {
          name: 'WORDPRESS_DB_PASSWORD',
          valueFrom: { 
            secretKeyRef: { 
              name: 'wordpress-secret', 
              key: 'db-password' 
            } 
          }
        }
      ],
      volumeMounts: [
        { name: 'wordpress-storage', mountPath: '/var/www/html' }
      ],
      resources: valuesRef('wordpress.resources'),
      livenessProbe: {
        httpGet: { path: '/', port: 80 },
        initialDelaySeconds: 60,
        periodSeconds: 30
      },
      readinessProbe: {
        httpGet: { path: '/', port: 80 },
        initialDelaySeconds: 30,
        periodSeconds: 10
      }
    }
  ],
  volumes: [
    {
      name: 'wordpress-storage',
      persistentVolumeClaim: { claimName: 'wordpress-pvc' }
    }
  ],
  securityContext: {
    fsGroup: 33,
    runAsUser: 33,
    runAsNonRoot: true
  }
});
```

## Generated YAML

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: wordpress
spec:
  replicas: {{ .Values.wordpress.replicaCount }}
  selector:
    matchLabels:
      app.kubernetes.io/name: '{{ include "chart.name" . }}'
  template:
    metadata:
      labels:
        app.kubernetes.io/name: '{{ include "chart.name" . }}'
    spec:
      securityContext:
        fsGroup: 33
        runAsUser: 33
        runAsNonRoot: true
      containers:
        - name: wordpress
          image: wordpress:6.3-apache
          ports:
            - containerPort: 80
          env:
            - name: WORDPRESS_DB_HOST
              value: mysql-service:3306
            - name: WORDPRESS_DB_PASSWORD
              valueFrom:
                secretKeyRef:
                  name: wordpress-secret
                  key: db-password
          volumeMounts:
            - name: wordpress-storage
              mountPath: /var/www/html
          resources: {{ .Values.wordpress.resources | toYaml | nindent 12 }}
          livenessProbe:
            httpGet:
              path: /
              port: 80
            initialDelaySeconds: 60
            periodSeconds: 30
          readinessProbe:
            httpGet:
              path: /
              port: 80
            initialDelaySeconds: 30
            periodSeconds: 10
      volumes:
        - name: wordpress-storage
          persistentVolumeClaim:
            claimName: wordpress-pvc
```

## Key Features

- **Automatic Labels**: Timonel adds consistent labels for selectors
- **Health Checks**: Liveness and readiness probes
- **Security Context**: Run as non-root user
- **Volume Mounts**: Persistent storage integration
- **Environment Variables**: From values and secrets
- **Resource Management**: CPU and memory limits

## Common Patterns

### Multi-Container Pod

```typescript
rutter.addDeployment({
  name: 'app-with-sidecar',
  containers: [
    {
      name: 'main-app',
      image: 'myapp:latest',
      ports: [{ containerPort: 8080 }]
    },
    {
      name: 'logging-sidecar',
      image: 'fluentd:latest',
      volumeMounts: [
        { name: 'logs', mountPath: '/var/log' }
      ]
    }
  ],
  volumes: [
    { name: 'logs', emptyDir: {} }
  ]
});
```

### Init Containers

```typescript
rutter.addDeployment({
  name: 'app-with-init',
  initContainers: [
    {
      name: 'migration',
      image: 'migrate:latest',
      command: ['migrate', 'up']
    }
  ],
  containers: [
    {
      name: 'app',
      image: 'myapp:latest'
    }
  ]
});
```

## Best Practices

1. **Always set resource limits**
2. **Use health checks for production**
3. **Run as non-root when possible**
4. **Use secrets for sensitive data**
5. **Mount persistent volumes for data**

## Related Examples

- [Service Example](Service-Example) - Connect to deployment
- [Secret Example](Secret-Example) - Manage credentials
- [PVC Example](PersistentVolumeClaim-Example) - Persistent storage
