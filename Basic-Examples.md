# Basic Examples

This page demonstrates the core Timonel helpers with practical examples. Each example shows both CLI and library approaches.

## 🚀 Quick Start with CLI

```bash
# Install CLI globally
npm install -g timonel

# Create example chart
tl init webapp

# Generate chart
tl synth charts/webapp charts/webapp-dist

# Deploy
tl deploy charts/webapp webapp
```

## 📚 Library Setup (Alternative)

If you prefer the library approach:

### package.json

```json
{
  "name": "timonel-basic-examples",
  "version": "1.0.0",
  "description": "Basic Timonel examples",
  "scripts": {
    "build": "pnpm run build:all",
    "build:all": "pnpm run build:webapp && pnpm run build:api",
    "build:webapp": "tsx examples/webapp.ts",
    "build:api": "tsx examples/api.ts",
    "dev": "tsx watch examples/webapp.ts"
  },
  "dependencies": {
    "timonel": "^2.7.2",
    "cdk8s": "^2.68.0",
    "constructs": "^10.3.0"
  },
  "devDependencies": {
    "typescript": "^5.3.0",
    "@types/node": "^20.10.0",
    "tsx": "^4.6.0"
  }
}
```

## Core Resource Helpers

### addDeployment()

Creates Kubernetes Deployments with containers, volumes, and configuration.

```typescript
import { Rutter, valuesRef } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' }
});

// Basic deployment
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

**Generated YAML:**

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

### addService()

Creates Kubernetes Services for pod connectivity. **Critical**: Ensure selectors match your deployment labels.

```typescript
// ✅ Correct - matches Timonel's default deployment labels
rutter.addService({
  name: 'wordpress-service',
  port: 80,
  targetPort: 80,
  type: 'NodePort',
  selector: { 'app.kubernetes.io/name': '{{ include "chart.name" . }}' }
});

// ❌ Wrong - will cause empty endpoints and no ALB target groups
rutter.addService({
  name: 'wordpress-service',
  port: 80,
  targetPort: 80,
  selector: { app: 'wordpress' } // This won't match!
});
```

**Generated YAML:**

```yaml
apiVersion: v1
kind: Service
metadata:
  name: wordpress-service
spec:
  ports:
    - name: wordpress-service
      port: 80
      targetPort: 80
  selector:
    app.kubernetes.io/name: "{{ include "chart.name" . }}"
  type: NodePort
```

### addSecret()

Creates Kubernetes Secrets for sensitive data like passwords and API keys.

```typescript
// Basic secret with static values
rutter.addSecret({
  name: 'mysql-secret',
  data: {
    'mysql-root-password': valuesRef('mysql.rootPassword'),
    'mysql-password': valuesRef('mysql.password')
  }
});

// Secret with base64 encoded values
rutter.addSecret({
  name: 'api-secret',
  data: {
    'api-key': 'bXktc2VjcmV0LWFwaS1rZXk=', // base64 encoded
    'token': valuesRef('api.token')
  }
});
```

**Generated YAML:**

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: mysql-secret
type: Opaque
data:
  mysql-root-password: "{{ .Values.mysql.rootPassword | b64enc }}"
  mysql-password: "{{ .Values.mysql.password | b64enc }}"
```

### addPersistentVolumeClaim()

Creates PVCs for persistent storage. **Important**: PVCs cannot be modified after creation.

```typescript
// MySQL storage
rutter.addPersistentVolumeClaim({
  name: 'mysql-pvc',
  accessModes: ['ReadWriteOnce'],
  size: valuesRef('mysql.persistence.size'),
  storageClass: valuesRef('mysql.persistence.storageClass')
});

// WordPress storage with specific storage class
rutter.addPersistentVolumeClaim({
  name: 'wordpress-pvc',
  accessModes: ['ReadWriteOnce'],
  size: '10Gi',
  storageClass: 'gp3' // AWS EBS GP3
});
```

**Generated YAML:**

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: mysql-pvc
spec:
  accessModes:
    - ReadWriteOnce
  resources:
    requests:
      storage: "{{ .Values.mysql.persistence.size }}"
  storageClassName: "{{ .Values.mysql.persistence.storageClass }}"
```

### addServiceAccount()

Creates ServiceAccounts for pod identity and RBAC. Essential for AWS IRSA integration.

```typescript
// Basic service account
rutter.addServiceAccount({
  name: 'my-app-sa'
});

// IRSA service account for AWS permissions
rutter.addServiceAccount({
  name: 'wordpress-irsa-sa',
  annotations: {
    'eks.amazonaws.com/role-arn': 'arn:aws:iam::123456789012:role/WordPressEKSRole'
  }
});
```

**Generated YAML:**

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: wordpress-irsa-sa
  annotations:
    eks.amazonaws.com/role-arn: "arn:aws:iam::123456789012:role/WordPressEKSRole"
```

### addCrd()

Creates Custom Resource Definitions for extending Kubernetes API.

```typescript
// Simple CRD for a WebApp resource
rutter.addCrd({
  apiVersion: 'apiextensions.k8s.io/v1',
  kind: 'CustomResourceDefinition',
  metadata: {
    name: 'webapps.example.com'
  },
  spec: {
    group: 'example.com',
    versions: [
      {
        name: 'v1',
        served: true,
        storage: true,
        schema: {
          openAPIV3Schema: {
            type: 'object',
            properties: {
              spec: {
                type: 'object',
                properties: {
                  replicas: {
                    type: 'integer',
                    minimum: 1,
                    maximum: 10
                  },
                  image: {
                    type: 'string'
                  },
                  port: {
                    type: 'integer',
                    minimum: 1,
                    maximum: 65535
                  }
                },
                required: ['image']
              }
            }
          }
        }
      }
    ],
    scope: 'Namespaced',
    names: {
      plural: 'webapps',
      singular: 'webapp',
      kind: 'WebApp',
      shortNames: ['wa']
    }
  }
});
```

**Generated YAML:**

```yaml
apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: webapps.example.com
spec:
  group: example.com
  versions:
    - name: v1
      served: true
      storage: true
      schema:
        openAPIV3Schema:
          type: object
          properties:
            spec:
              type: object
              properties:
                replicas:
                  type: integer
                  minimum: 1
                  maximum: 10
                image:
                  type: string
                port:
                  type: integer
                  minimum: 1
                  maximum: 65535
              required:
                - image
  scope: Namespaced
  names:
    plural: webapps
    singular: webapp
    kind: WebApp
    shortNames:
      - wa
```

## AWS-Specific Helpers

### addAWSALBIngress()

Creates ALB Ingress with SSL termination and health checks. **Critical**: Configure success codes for applications that return non-200 status during startup.

```typescript
rutter.addAWSALBIngress({
  name: 'wordpress-ingress',
  certificateArn: valuesRef('ingress.certificateArn'),
  healthCheckPath: '/',
  annotations: {
    'alb.ingress.kubernetes.io/scheme': 'internet-facing',
    'alb.ingress.kubernetes.io/target-type': 'ip',
    'alb.ingress.kubernetes.io/success-codes': '200,403' // WordPress returns 403 before setup
  },
  rules: [
    {
      host: valuesRef('ingress.hostname'),
      paths: [
        {
          path: '/',
          pathType: 'Prefix',
          service: {
            name: 'wordpress-service',
            port: 80
          }
        }
      ]
    }
  ]
});
```

**Generated YAML:**

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  annotations:
    alb.ingress.kubernetes.io/certificate-arn: "{{ .Values.ingress.certificateArn }}"
    alb.ingress.kubernetes.io/healthcheck-path: /
    alb.ingress.kubernetes.io/scheme: internet-facing
    alb.ingress.kubernetes.io/success-codes: 200,403
    alb.ingress.kubernetes.io/target-type: ip
  name: wordpress-ingress
spec:
  ingressClassName: alb
  rules:
    - host: "{{ .Values.ingress.hostname }}"
      http:
        paths:
          - backend:
              service:
                name: wordpress-service
                port:
                  number: 80
            path: /
            pathType: Prefix
```

## Common Patterns

### Environment-Specific Values

Use `valuesRef()` to reference values that change between environments:

```typescript
const rutter = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' },
  defaultValues: {
    replicaCount: 2,
    image: { tag: 'latest' }
  },
  envValues: {
    development: {
      replicaCount: 1,
      image: { tag: 'dev' }
    },
    production: {
      replicaCount: 5,
      image: { tag: 'v1.2.3' }
    }
  }
});
```

### Resource References

Link resources together using consistent naming:

```typescript
// Create PVC
rutter.addPersistentVolumeClaim({
  name: 'data-pvc',
  accessModes: ['ReadWriteOnce'],
  size: '10Gi'
});

// Reference PVC in deployment
rutter.addDeployment({
  name: 'app',
  containers: [{ /* ... */ }],
  volumes: [
    {
      name: 'data-volume',
      persistentVolumeClaim: { claimName: 'data-pvc' } // Reference by name
    }
  ]
});
```

### Chart Generation

Always include the export pattern for reusable charts:

```typescript
// Export function for programmatic use
export default function run(outDir: string) {
  rutter.write(outDir);
}

// Auto-run when executed directly
if (require.main === module) {
  run('./charts/my-app');
}
```

## Critical Gotchas

1. **Service Selectors**: Must match deployment labels exactly
2. **PVC Immutability**: Cannot change storage class after creation
3. **Health Check Codes**: Configure appropriate success codes for ALB
4. **Resource Names**: Keep consistent naming across related resources
5. **Values References**: Use `valuesRef()` for dynamic values, not template strings

These examples provide the foundation for building production-ready Kubernetes applications with Timonel.
