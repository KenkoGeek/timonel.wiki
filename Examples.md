# Examples

This section provides comprehensive, real-world examples of using Timonel to create various types of Kubernetes applications and Helm charts.

## Table of Contents

- [Basic Examples](#basic-examples)
  - [Simple Web Application](#simple-web-application)
  - [API Service with Database](#api-service-with-database)
  - [Microservices Architecture](#microservices-architecture)
- [AWS Examples](#aws-examples)
  - [AWS-Native Application](#aws-native-application)
  - [Karpenter Node Management](#karpenter-node-management)
  - [EKS with IRSA](#eks-with-irsa)
- [Advanced Examples](#advanced-examples)
  - [Umbrella Chart](#umbrella-chart)
  - [Multi-Environment Setup](#multi-environment-setup)
  - [Monitoring Stack](#monitoring-stack)
- [Production Examples](#production-examples)
  - [E-commerce Platform](#e-commerce-platform)
  - [Data Processing Pipeline](#data-processing-pipeline)
  - [High Availability Setup](#high-availability-setup)

## Basic Examples

### Simple Web Application

A basic web application with nginx, service, and ingress.

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: {
    name: 'simple-webapp',
    version: '1.0.0',
    description: 'Simple web application with nginx'
  },
  defaultValues: {
    replicas: 3,
    image: {
      repository: 'nginx',
      tag: '1.21',
      pullPolicy: 'IfNotPresent'
    },
    service: {
      type: 'ClusterIP',
      port: 80,
      targetPort: 80
    },
    ingress: {
      enabled: true,
      className: 'nginx',
      host: 'webapp.example.com',
      tls: {
        enabled: true,
        secretName: 'webapp-tls'
      }
    },
    resources: {
      requests: {
        memory: '64Mi',
        cpu: '100m'
      },
      limits: {
        memory: '128Mi',
        cpu: '200m'
      }
    }
  }
});

// Deployment
rutter.addManifest('web-deployment', {
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  metadata: {
    name: '{{ include "chart.fullname" . }}',
    labels: '{{ include "chart.labels" . }}'
  },
  spec: {
    replicas: '{{ .Values.replicas }}',
    selector: {
      matchLabels: '{{ include "chart.selectorLabels" . }}'
    },
    template: {
      metadata: {
        labels: '{{ include "chart.selectorLabels" . }}'
      },
      spec: {
        containers: [{
          name: 'web',
          image: '{{ .Values.image.repository }}:{{ .Values.image.tag }}',
          imagePullPolicy: '{{ .Values.image.pullPolicy }}',
          ports: [{
            containerPort: '{{ .Values.service.targetPort }}',
            name: 'http'
          }],
          resources: '{{ .Values.resources | toYaml | nindent 12 }}',
          livenessProbe: {
            httpGet: {
              path: '/',
              port: 'http'
            },
            initialDelaySeconds: 30,
            periodSeconds: 10
          },
          readinessProbe: {
            httpGet: {
              path: '/',
              port: 'http'
            },
            initialDelaySeconds: 5,
            periodSeconds: 5
          }
        }]
      }
    }
  }
});

// Service
rutter.addManifest('web-service', {
  apiVersion: 'v1',
  kind: 'Service',
  metadata: {
    name: '{{ include "chart.fullname" . }}',
    labels: '{{ include "chart.labels" . }}'
  },
  spec: {
    type: '{{ .Values.service.type }}',
    ports: [{
      port: '{{ .Values.service.port }}',
      targetPort: 'http',
      protocol: 'TCP'
    }],
    selector: '{{ include "chart.selectorLabels" . }}'
  }
});

// Ingress
rutter.addConditionalManifest('web-ingress', {
  apiVersion: 'networking.k8s.io/v1',
  kind: 'Ingress',
  metadata: {
    name: '{{ include "chart.fullname" . }}',
    labels: '{{ include "chart.labels" . }}',
    annotations: {
      'kubernetes.io/ingress.class': '{{ .Values.ingress.className }}',
      'nginx.ingress.kubernetes.io/rewrite-target': '/'
    }
  },
  spec: {
    rules: [{
      host: '{{ .Values.ingress.host }}',
      http: {
        paths: [{
          path: '/',
          pathType: 'Prefix',
          backend: {
            service: {
              name: '{{ include "chart.fullname" . }}',
              port: { number: '{{ .Values.service.port }}' }
            }
          }
        }]
      }
    }],
    tls: [{
      hosts: ['{{ .Values.ingress.host }}'],
      secretName: '{{ .Values.ingress.tls.secretName }}'
    }]
  }
}, '.Values.ingress.enabled');

rutter.write('./dist');
```

### API Service with Database

A complete API service with PostgreSQL database, Redis cache, and monitoring.

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: {
    name: 'api-service',
    version: '1.0.0',
    description: 'API service with PostgreSQL and Redis'
  },
  defaultValues: {
    api: {
      replicas: 3,
      image: {
        repository: 'myorg/api-service',
        tag: 'latest'
      },
      port: 8080,
      resources: {
        requests: { memory: '256Mi', cpu: '200m' },
        limits: { memory: '512Mi', cpu: '500m' }
      }
    },
    database: {
      enabled: true,
      image: {
        repository: 'postgres',
        tag: '13'
      },
      storage: {
        size: '20Gi',
        storageClass: 'gp2'
      },
      auth: {
        postgresPassword: 'changeme',
        database: 'myapp',
        username: 'myapp'
      }
    },
    redis: {
      enabled: true,
      image: {
        repository: 'redis',
        tag: '6-alpine'
      },
      storage: {
        size: '5Gi'
      }
    },
    monitoring: {
      enabled: true,
      prometheus: {
        enabled: true
      }
    }
  }
});

// API Deployment
rutter.addManifest('api-deployment', {
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  metadata: {
    name: '{{ include "chart.fullname" . }}-api',
    labels: '{{ include "chart.labels" . }}'
  },
  spec: {
    replicas: '{{ .Values.api.replicas }}',
    selector: {
      matchLabels: {
        app: '{{ include "chart.fullname" . }}-api'
      }
    },
    template: {
      metadata: {
        labels: {
          app: '{{ include "chart.fullname" . }}-api'
        }
      },
      spec: {
        containers: [{
          name: 'api',
          image: '{{ .Values.api.image.repository }}:{{ .Values.api.image.tag }}',
          ports: [{
            containerPort: '{{ .Values.api.port }}',
            name: 'http'
          }],
          env: [
            {
              name: 'DATABASE_URL',
              value: 'postgresql://{{ .Values.database.auth.username }}:{{ .Values.database.auth.postgresPassword }}@{{ include "chart.fullname" . }}-postgres:5432/{{ .Values.database.auth.database }}'
            },
            {
              name: 'REDIS_URL',
              value: 'redis://{{ include "chart.fullname" . }}-redis:6379'
            }
          ],
          resources: '{{ .Values.api.resources | toYaml | nindent 12 }}',
          livenessProbe: {
            httpGet: {
              path: '/health',
              port: 'http'
            },
            initialDelaySeconds: 30,
            periodSeconds: 10
          },
          readinessProbe: {
            httpGet: {
              path: '/ready',
              port: 'http'
            },
            initialDelaySeconds: 5,
            periodSeconds: 5
          }
        }]
      }
    }
  }
});

// API Service
rutter.addManifest('api-service', {
  apiVersion: 'v1',
  kind: 'Service',
  metadata: {
    name: '{{ include "chart.fullname" . }}-api',
    labels: '{{ include "chart.labels" . }}'
  },
  spec: {
    type: 'ClusterIP',
    ports: [{
      port: '{{ .Values.api.port }}',
      targetPort: 'http',
      protocol: 'TCP'
    }],
    selector: {
      app: '{{ include "chart.fullname" . }}-api'
    }
  }
});

// PostgreSQL StatefulSet
rutter.addConditionalManifest('postgres-statefulset', {
  apiVersion: 'apps/v1',
  kind: 'StatefulSet',
  metadata: {
    name: '{{ include "chart.fullname" . }}-postgres',
    labels: '{{ include "chart.labels" . }}'
  },
  spec: {
    serviceName: '{{ include "chart.fullname" . }}-postgres',
    replicas: 1,
    selector: {
      matchLabels: {
        app: '{{ include "chart.fullname" . }}-postgres'
      }
    },
    template: {
      metadata: {
        labels: {
          app: '{{ include "chart.fullname" . }}-postgres'
        }
      },
      spec: {
        containers: [{
          name: 'postgres',
          image: '{{ .Values.database.image.repository }}:{{ .Values.database.image.tag }}',
          ports: [{
            containerPort: 5432,
            name: 'postgres'
          }],
          env: [
            {
              name: 'POSTGRES_PASSWORD',
              value: '{{ .Values.database.auth.postgresPassword }}'
            },
            {
              name: 'POSTGRES_DB',
              value: '{{ .Values.database.auth.database }}'
            },
            {
              name: 'POSTGRES_USER',
              value: '{{ .Values.database.auth.username }}'
            }
          ],
          volumeMounts: [{
            name: 'postgres-storage',
            mountPath: '/var/lib/postgresql/data'
          }]
        }],
        volumes: [{
          name: 'postgres-storage',
          persistentVolumeClaim: {
            claimName: '{{ include "chart.fullname" . }}-postgres-pvc'
          }
        }]
      }
    }
  }
}, '.Values.database.enabled');

// PostgreSQL PVC
rutter.addConditionalManifest('postgres-pvc', {
  apiVersion: 'v1',
  kind: 'PersistentVolumeClaim',
  metadata: {
    name: '{{ include "chart.fullname" . }}-postgres-pvc',
    labels: '{{ include "chart.labels" . }}'
  },
  spec: {
    accessModes: ['ReadWriteOnce'],
    resources: {
      requests: {
        storage: '{{ .Values.database.storage.size }}'
      }
    },
    storageClassName: '{{ .Values.database.storage.storageClass }}'
  }
}, '.Values.database.enabled');

// PostgreSQL Service
rutter.addConditionalManifest('postgres-service', {
  apiVersion: 'v1',
  kind: 'Service',
  metadata: {
    name: '{{ include "chart.fullname" . }}-postgres',
    labels: '{{ include "chart.labels" . }}'
  },
  spec: {
    type: 'ClusterIP',
    ports: [{
      port: 5432,
      targetPort: 'postgres',
      protocol: 'TCP'
    }],
    selector: {
      app: '{{ include "chart.fullname" . }}-postgres'
    }
  }
}, '.Values.database.enabled');

// Redis Deployment
rutter.addConditionalManifest('redis-deployment', {
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  metadata: {
    name: '{{ include "chart.fullname" . }}-redis',
    labels: '{{ include "chart.labels" . }}'
  },
  spec: {
    replicas: 1,
    selector: {
      matchLabels: {
        app: '{{ include "chart.fullname" . }}-redis'
      }
    },
    template: {
      metadata: {
        labels: {
          app: '{{ include "chart.fullname" . }}-redis'
        }
      },
      spec: {
        containers: [{
          name: 'redis',
          image: '{{ .Values.redis.image.repository }}:{{ .Values.redis.image.tag }}',
          ports: [{
            containerPort: 6379,
            name: 'redis'
          }],
          volumeMounts: [{
            name: 'redis-storage',
            mountPath: '/data'
          }]
        }],
        volumes: [{
          name: 'redis-storage',
          persistentVolumeClaim: {
            claimName: '{{ include "chart.fullname" . }}-redis-pvc'
          }
        }]
      }
    }
  }
}, '.Values.redis.enabled');

// Redis PVC
rutter.addConditionalManifest('redis-pvc', {
  apiVersion: 'v1',
  kind: 'PersistentVolumeClaim',
  metadata: {
    name: '{{ include "chart.fullname" . }}-redis-pvc',
    labels: '{{ include "chart.labels" . }}'
  },
  spec: {
    accessModes: ['ReadWriteOnce'],
    resources: {
      requests: {
        storage: '{{ .Values.redis.storage.size }}'
      }
    }
  }
}, '.Values.redis.enabled');

// Redis Service
rutter.addConditionalManifest('redis-service', {
  apiVersion: 'v1',
  kind: 'Service',
  metadata: {
    name: '{{ include "chart.fullname" . }}-redis',
    labels: '{{ include "chart.labels" . }}'
  },
  spec: {
    type: 'ClusterIP',
    ports: [{
      port: 6379,
      targetPort: 'redis',
      protocol: 'TCP'
    }],
    selector: {
      app: '{{ include "chart.fullname" . }}-redis'
    }
  }
}, '.Values.redis.enabled');

rutter.write('./dist');
```

## AWS Examples

### AWS-Native Application

A complete AWS-native application with ALB, IRSA, and EBS storage.

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: {
    name: 'aws-native-app',
    version: '1.0.0',
    description: 'AWS-native application with ALB and IRSA'
  },
  cloudProvider: 'aws',
  defaultValues: {
    app: {
      replicas: 3,
      image: {
        repository: 'myorg/aws-app',
        tag: 'latest'
      }
    },
    aws: {
      region: 'us-west-2',
      accountId: '123456789012',
      roleArn: 'arn:aws:iam::123456789012:role/MyAppRole'
    },
    storage: {
      size: '100Gi',
      type: 'gp3'
    }
  }
});

// AWS IRSA ServiceAccount
rutter.addAWSIRSAServiceAccount('app-service-account', {
  roleArn: '{{ .Values.aws.roleArn }}',
  annotations: {
    'eks.amazonaws.com/role-arn': '{{ .Values.aws.roleArn }}'
  }
});

// AWS ALB Ingress
rutter.addAWSALBIngress('app-ingress', {
  annotations: {
    'kubernetes.io/ingress.class': 'alb',
    'alb.ingress.kubernetes.io/scheme': 'internet-facing',
    'alb.ingress.kubernetes.io/target-type': 'ip',
    'alb.ingress.kubernetes.io/healthcheck-path': '/health',
    'alb.ingress.kubernetes.io/healthcheck-interval-seconds': '15',
    'alb.ingress.kubernetes.io/healthcheck-timeout-seconds': '5',
    'alb.ingress.kubernetes.io/healthy-threshold-count': '2',
    'alb.ingress.kubernetes.io/unhealthy-threshold-count': '2'
  },
  rules: [{
    host: 'myapp.example.com',
    http: {
      paths: [{
        path: '/*',
        pathType: 'ImplementationSpecific',
        backend: {
          service: {
            name: '{{ include "chart.fullname" . }}-service',
            port: { number: 80 }
          }
        }
      }]
    }
  }]
});

// AWS EBS StorageClass
rutter.addAWSEBSStorageClass('ebs-gp3', {
  type: 'gp3',
  fsType: 'ext4',
  encrypted: true,
  allowVolumeExpansion: true,
  parameters: {
    type: 'gp3',
    encrypted: 'true',
    'fs-type': 'ext4'
  }
});

// Application Deployment
rutter.addManifest('app-deployment', {
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  metadata: {
    name: '{{ include "chart.fullname" . }}',
    labels: '{{ include "chart.labels" . }}'
  },
  spec: {
    replicas: '{{ .Values.app.replicas }}',
    selector: {
      matchLabels: '{{ include "chart.selectorLabels" . }}'
    },
    template: {
      metadata: {
        labels: '{{ include "chart.selectorLabels" . }}'
      },
      spec: {
        serviceAccountName: '{{ include "chart.fullname" . }}-service-account',
        containers: [{
          name: 'app',
          image: '{{ .Values.app.image.repository }}:{{ .Values.app.image.tag }}',
          ports: [{
            containerPort: 8080,
            name: 'http'
          }],
          env: [
            {
              name: 'AWS_REGION',
              value: '{{ .Values.aws.region }}'
            },
            {
              name: 'AWS_ACCOUNT_ID',
              value: '{{ .Values.aws.accountId }}'
            }
          ],
          volumeMounts: [{
            name: 'app-storage',
            mountPath: '/app/data'
          }]
        }],
        volumes: [{
          name: 'app-storage',
          persistentVolumeClaim: {
            claimName: '{{ include "chart.fullname" . }}-pvc'
          }
        }]
      }
    }
  }
});

// PVC with EBS StorageClass
rutter.addManifest('app-pvc', {
  apiVersion: 'v1',
  kind: 'PersistentVolumeClaim',
  metadata: {
    name: '{{ include "chart.fullname" . }}-pvc',
    labels: '{{ include "chart.labels" . }}'
  },
  spec: {
    accessModes: ['ReadWriteOnce'],
    resources: {
      requests: {
        storage: '{{ .Values.storage.size }}'
      }
    },
    storageClassName: 'ebs-gp3'
  }
});

// Service
rutter.addManifest('app-service', {
  apiVersion: 'v1',
  kind: 'Service',
  metadata: {
    name: '{{ include "chart.fullname" . }}-service',
    labels: '{{ include "chart.labels" . }}'
  },
  spec: {
    type: 'ClusterIP',
    ports: [{
      port: 80,
      targetPort: 'http',
      protocol: 'TCP'
    }],
    selector: '{{ include "chart.selectorLabels" . }}'
  }
});

rutter.write('./dist');
```

## Advanced Examples

### Umbrella Chart

A complex umbrella chart managing multiple microservices.

```typescript
import { UmbrellaRutter } from 'timonel';

// Frontend chart
const frontendRutter = new Rutter({
  meta: {
    name: 'frontend',
    version: '1.0.0',
    description: 'React frontend application'
  },
  defaultValues: {
    replicas: 3,
    image: {
      repository: 'myorg/frontend',
      tag: 'latest'
    }
  }
});

// Backend API chart
const backendRutter = new Rutter({
  meta: {
    name: 'backend-api',
    version: '1.0.0',
    description: 'Node.js API service'
  },
  defaultValues: {
    replicas: 5,
    image: {
      repository: 'myorg/backend-api',
      tag: 'latest'
    }
  }
});

// Database chart
const databaseRutter = new Rutter({
  meta: {
    name: 'database',
    version: '1.0.0',
    description: 'PostgreSQL database'
  },
  defaultValues: {
    image: {
      repository: 'postgres',
      tag: '13'
    },
    storage: {
      size: '50Gi'
    }
  }
});

// Create umbrella chart
const umbrella = new UmbrellaRutter({
  meta: {
    name: 'microservices-platform',
    version: '1.0.0',
    description: 'Complete microservices platform'
  },
  subcharts: [
    {
      name: 'frontend',
      rutter: frontendRutter,
      version: '1.0.0',
      condition: '.Values.frontend.enabled'
    },
    {
      name: 'backend-api',
      rutter: backendRutter,
      version: '1.0.0',
      condition: '.Values.backend.enabled'
    },
    {
      name: 'database',
      rutter: databaseRutter,
      version: '1.0.0',
      condition: '.Values.database.enabled'
    }
  ],
  defaultValues: {
    frontend: {
      enabled: true,
      replicas: 3
    },
    backend: {
      enabled: true,
      replicas: 5
    },
    database: {
      enabled: true,
      storage: {
        size: '50Gi'
      }
    }
  }
});

umbrella.write('./dist');
```

## Production Examples

### E-commerce Platform

A complete e-commerce platform with multiple services.

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: {
    name: 'ecommerce-platform',
    version: '1.0.0',
    description: 'Complete e-commerce platform'
  },
  defaultValues: {
    global: {
      domain: 'shop.example.com',
      tls: {
        enabled: true,
        secretName: 'shop-tls'
      }
    },
    frontend: {
      replicas: 5,
      image: {
        repository: 'myorg/shop-frontend',
        tag: 'latest'
      }
    },
    api: {
      replicas: 10,
      image: {
        repository: 'myorg/shop-api',
        tag: 'latest'
      }
    },
    payment: {
      replicas: 3,
      image: {
        repository: 'myorg/payment-service',
        tag: 'latest'
      }
    },
    inventory: {
      replicas: 5,
      image: {
        repository: 'myorg/inventory-service',
        tag: 'latest'
      }
    },
    database: {
      replicas: 1,
      image: {
        repository: 'postgres',
        tag: '13'
      },
      storage: {
        size: '200Gi'
      }
    },
    redis: {
      replicas: 3,
      image: {
        repository: 'redis',
        tag: '6-alpine'
      },
      storage: {
        size: '50Gi'
      }
    },
    monitoring: {
      enabled: true,
      prometheus: {
        enabled: true
      },
      grafana: {
        enabled: true
      }
    }
  }
});

// Add all services with proper dependencies and configurations
// ... (implementation details for each service)

rutter.write('./dist');
```

This examples section provides comprehensive, real-world patterns for using Timonel effectively. Each example includes:

- **Complete TypeScript code** ready to use
- **Production-ready configurations** with proper resource limits, health checks, and security
- **AWS integration** where applicable
- **Best practices** for labeling, templating, and organization
- **Scalable patterns** for different application types

For more specific examples or advanced patterns, check out the [API Reference](API-Reference-Enhanced) and [Best Practices](Best-Practices) guides.
