# Examples

This section provides comprehensive, real-world examples of using Timonel to create various types of Kubernetes applications and Helm charts.

## Table of Contents

- [Type-Safe Helm Helpers](#type-safe-helm-helpers)
  - [Using helmIf for Conditional Configuration](#using-helmif-for-conditional-configuration)
  - [Using helmRange for Secrets Iteration](#using-helmrange-for-secrets-iteration)
  - [Using helmInclude for Label Templates](#using-helminclude-for-label-templates)
  - [Combining Helpers with helmFragment](#combining-helpers-with-helmfragment)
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

## Type-Safe Helm Helpers

### Using helmIf for Conditional Configuration

Conditional rendering based on environment or feature flags using type-safe `helmIf`:

```typescript
import { Rutter, helmIf, createHelmExpression as helm } from 'timonel';

const chart = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' },
  defaultValues: {
    production: false,
    enableMonitoring: true,
    resources: {
      prod: { memory: '2Gi', cpu: '1000m' },
      dev: { memory: '512Mi', cpu: '200m' }
    }
  }
});

// Conditional resources based on environment
chart.addManifest({
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  metadata: {
    name: 'my-app'
  },
  spec: {
    replicas: helmIf('.Values.production',
      helm('{{ .Values.replicaCount | default 5 }}'),
      helm('1')
    ),
    template: {
      spec: {
        containers: [{
          name: 'app',
          image: 'myapp:latest',
          resources: helmIf('.Values.production',
            helm('{{ toYaml .Values.resources.prod | nindent 12 }}'),
            helm('{{ toYaml .Values.resources.dev | nindent 12 }}')
          )
        }]
      }
    }
  }
}, 'deployment');

// Conditional monitoring sidecar
chart.addManifest({
  apiVersion: 'v1',
  kind: 'ConfigMap',
  metadata: { name: 'monitoring-config' },
  data: helmIf('.Values.enableMonitoring',
    {
      enabled: 'true',
      endpoint: helm('{{ .Values.monitoringEndpoint }}'),
      interval: '30s'
    },
    {
      enabled: 'false'
    }
  )
}, 'monitoring-config');
```

### Using helmRange for Secrets Iteration

Iterate over secrets and environment variables using `helmRange`:

```typescript
import { Rutter, helmRange, createHelmExpression as helm } from 'timonel';

const chart = new Rutter({
  meta: { name: 'api-service', version: '1.0.0' },
  defaultValues: {
    secrets: {
      API_KEY: 'changeme',
      DB_PASSWORD: 'changeme',
      JWT_SECRET: 'changeme'
    },
    envVars: {
      LOG_LEVEL: 'info',
      PORT: '8080',
      NODE_ENV: 'production'
    }
  }
});

// Secret with helmRange
chart.addManifest({
  apiVersion: 'v1',
  kind: 'Secret',
  metadata: { name: 'api-secrets' },
  type: 'Opaque',
  stringData: helmRange('$key, $value', '.Values.secrets',
    helm('{{ $key }}: {{ $value | b64enc }}')
  )
}, 'secrets');

// ConfigMap with environment variables
chart.addManifest({
  apiVersion: 'v1',
  kind: 'ConfigMap',
  metadata: { name: 'api-config' },
  data: helmRange('$key, $value', '.Values.envVars',
    helm('{{ $key }}: {{ $value | quote }}')
  )
}, 'config');
```

### Using helmInclude for Label Templates

Use `helmInclude` to reference common labels and reduce repetition:

```typescript
import { Rutter, helmInclude, createHelmExpression as helm } from 'timonel';

const chart = new Rutter({
  meta: { name: 'web-app', version: '1.0.0' }
});

// Deployment with helmInclude for labels
chart.addManifest({
  apiVersion: 'apps/v1',
  kind: 'Deployment',
  metadata: {
    name: helmInclude('web-app.fullname', '.'),
    labels: helmInclude('web-app.labels', '.', { pipe: 'nindent 4' })
  },
  spec: {
    selector: {
      matchLabels: helmInclude('web-app.selectorLabels', '.', { pipe: 'nindent 6' })
    },
    template: {
      metadata: {
        labels: helmInclude('web-app.selectorLabels', '.', { pipe: 'nindent 8' })
      },
      spec: {
        containers: [{
          name: helm('{{ .Chart.Name }}'),
          image: helm('{{ .Values.image.repository }}:{{ .Values.image.tag }}')
        }]
      }
    }
  }
}, 'deployment');

// Service with same label templates
chart.addManifest({
  apiVersion: 'v1',
  kind: 'Service',
  metadata: {
    name: helmInclude('web-app.fullname', '.'),
    labels: helmInclude('web-app.labels', '.', { pipe: 'nindent 4' })
  },
  spec: {
    selector: helmInclude('web-app.selectorLabels', '.', { pipe: 'nindent 4' }),
    ports: [{ port: 80, targetPort: 8080 }]
  }
}, 'service');
```

### Combining Helpers with helmFragment

Compose multiple helpers for complex conditional logic:

```typescript
import { 
  Rutter, 
  helmFragment, 
  helmIf, 
  helmInclude,
  createHelmExpression as helm 
} from 'timonel';

const chart = new Rutter({
  meta: { name: 'ingress-app', version: '1.0.0' },
  defaultValues: {
    global: { env: { HOST_ENV: 'AWS_K8' } },
    ingress: {
      enabled: true,
      annotations: {
        'custom.io/annotation': 'value'
      },
      certificate: 'arn:aws:acm:...',
      loadBalancerName: 'my-alb'
    }
  }
});

// Multi-cloud Ingress with composed helpers
chart.addConditionalManifest({
  apiVersion: 'networking.k8s.io/v1',
  kind: 'Ingress',
  metadata: {
    name: 'app-ingress',
    annotations: helmFragment(
      // Include custom annotations if provided
      helmIf('.Values.ingress.annotations',
        helm('{{- toYaml .Values.ingress.annotations | nindent 4 }}')
      ),
      // AWS-specific annotations
      helmIf('eq .Values.global.env.HOST_ENV "AWS_K8"', {
        'kubernetes.io/ingress.class': 'alb',
        'alb.ingress.kubernetes.io/scheme': 'internet-facing',
        'alb.ingress.kubernetes.io/certificate-arn': helm('{{ .Values.ingress.certificate }}'),
        'alb.ingress.kubernetes.io/load-balancer-name': helm('{{ .Values.ingress.loadBalancerName }}')
      }),
      // Azure-specific annotations
      helmIf('eq .Values.global.env.HOST_ENV "AZURE_K8"', {
        'kubernetes.io/ingress.class': 'nginx',
        'cert-manager.io/cluster-issuer': 'letsencrypt-prod'
      }),
      // GCP-specific annotations
      helmIf('eq .Values.global.env.HOST_ENV "GCP_K8"', {
        'kubernetes.io/ingress.class': 'gce',
        'ingress.gcp.kubernetes.io/pre-shared-cert': helm('{{ .Values.ingress.certificate }}')
      })
    )
  },
  spec: {
    rules: [{
      host: helm('{{ .Values.ingress.host }}'),
      http: {
        paths: [{
          path: '/',
          pathType: 'Prefix',
          backend: {
            service: {
              name: helmInclude('ingress-app.fullname', '.'),
              port: { number: 80 }
            }
          }
        }]
      }
    }]
  }
}, '.Values.ingress.enabled', 'ingress');
```

For more detailed documentation on type-safe helpers, see [Type-Safe Helm Helpers](Helm-Helpers-System).

## Basic Examples

### Simple Web Application

A basic web application with nginx, service, and ingress.

```typescript
import { App } from 'cdk8s';
import { Rutter } from 'timonel';

/**
 * Creates a simple web application with nginx
 * @returns Rutter instance for Helm chart generation
 * @since 2.11.0
 */
export default function createChart() {
  const app = new App({ outdir: 'dist' });

  const rutter = new Rutter({
    meta: {
      name: 'simple-webapp',
      version: '1.0.0',
      description: 'Simple web application with nginx'
    },
    scope: app,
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
    },
  });

  // Deployment
  rutter.addManifest({
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    metadata: {
      name: 'simple-webapp',
      labels: {
        'app.kubernetes.io/name': 'simple-webapp',
        'app.kubernetes.io/instance': 'simple-webapp'
      }
    },
    spec: {
      replicas: 3,
      selector: {
        matchLabels: {
          'app.kubernetes.io/name': 'simple-webapp',
          'app.kubernetes.io/instance': 'simple-webapp'
        }
      },
      template: {
        metadata: {
          labels: {
            'app.kubernetes.io/name': 'simple-webapp',
            'app.kubernetes.io/instance': 'simple-webapp'
          }
        },
        spec: {
          containers: [{
            name: 'web',
            image: 'nginx:1.21',
            imagePullPolicy: 'IfNotPresent',
            ports: [{
              containerPort: 80,
              name: 'http'
            }],
            resources: {
              requests: {
                memory: '64Mi',
                cpu: '100m'
              },
              limits: {
                memory: '128Mi',
                cpu: '200m'
              }
            },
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
            },
            env: [
              { name: 'APP_NAME', value: 'simple-webapp' },
              { name: 'PORT', value: '80' }
            ]
          }]
        }
      }
    }
  }, 'deployment');

  // Service
  rutter.addManifest({
    apiVersion: 'v1',
    kind: 'Service',
    metadata: {
      name: 'simple-webapp',
      labels: {
        'app.kubernetes.io/name': 'simple-webapp',
        'app.kubernetes.io/instance': 'simple-webapp'
      }
    },
    spec: {
      type: 'ClusterIP',
      ports: [{
        port: 80,
        targetPort: 'http',
        protocol: 'TCP'
      }],
      selector: {
        'app.kubernetes.io/name': 'simple-webapp',
        'app.kubernetes.io/instance': 'simple-webapp'
      }
    }
  }, 'service');

  // Ingress
  rutter.addManifest({
    apiVersion: 'networking.k8s.io/v1',
    kind: 'Ingress',
    metadata: {
      name: 'simple-webapp',
      labels: {
        'app.kubernetes.io/name': 'simple-webapp',
        'app.kubernetes.io/instance': 'simple-webapp'
      },
      annotations: {
        'kubernetes.io/ingress.class': 'nginx',
        'nginx.ingress.kubernetes.io/rewrite-target': '/'
      }
    },
    spec: {
      rules: [{
        host: 'webapp.example.com',
        http: {
          paths: [{
            path: '/',
            pathType: 'Prefix',
            backend: {
              service: {
                name: 'simple-webapp',
                port: { number: 80 }
              }
            }
          }]
        }
      }],
      tls: [{
        hosts: ['webapp.example.com'],
        secretName: 'webapp-tls'
      }]
    }
  }, 'ingress');

  return rutter;
}

// Auto-execute when run directly
if (import.meta.url === new URL(import.meta.url).href) {
  const chart = createChart();
  chart.write('dist');
}
```

### API Service with Database

A complete API service with PostgreSQL database, Redis cache, and monitoring.

```typescript
import { App } from 'cdk8s';
import { Rutter } from 'timonel';

/**
 * Creates an API service with PostgreSQL and Redis
 * @returns Rutter instance for Helm chart generation
 * @since 2.11.0
 */
export default function createChart() {
  const app = new App({ outdir: 'dist' });

  const rutter = new Rutter({
    meta: {
      name: 'api-service',
      version: '1.0.0',
      description: 'API service with PostgreSQL and Redis'
    },
    scope: app,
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
      }
    },
  });

  // API Deployment
  rutter.addManifest({
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    metadata: {
      name: 'api-service-api',
      labels: {
        'app.kubernetes.io/name': 'api-service',
        'app.kubernetes.io/instance': 'api-service',
        'app.kubernetes.io/component': 'api'
      }
    },
    spec: {
      replicas: 3,
      selector: {
        matchLabels: {
          'app.kubernetes.io/name': 'api-service',
          'app.kubernetes.io/component': 'api'
        }
      },
      template: {
        metadata: {
          labels: {
            'app.kubernetes.io/name': 'api-service',
            'app.kubernetes.io/component': 'api'
          }
        },
        spec: {
          containers: [{
            name: 'api',
            image: 'myorg/api-service:latest',
            ports: [{
              containerPort: 8080,
              name: 'http'
            }],
            env: [
              {
                name: 'DATABASE_URL',
                value: 'postgresql://myapp:changeme@api-service-postgres:5432/myapp'
              },
              {
                name: 'REDIS_URL',
                value: 'redis://api-service-redis:6379'
              },
              {
                name: 'PORT',
                value: '8080'
              }
            ],
            resources: {
              requests: { memory: '256Mi', cpu: '200m' },
              limits: { memory: '512Mi', cpu: '500m' }
            },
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
  }, 'api-deployment');

  // API Service
  rutter.addManifest({
    apiVersion: 'v1',
    kind: 'Service',
    metadata: {
      name: 'api-service-api',
      labels: {
        'app.kubernetes.io/name': 'api-service',
        'app.kubernetes.io/instance': 'api-service',
        'app.kubernetes.io/component': 'api'
      }
    },
    spec: {
      type: 'ClusterIP',
      ports: [{
        port: 8080,
        targetPort: 'http',
        protocol: 'TCP'
      }],
      selector: {
        'app.kubernetes.io/name': 'api-service',
        'app.kubernetes.io/component': 'api'
      }
    }
  }, 'api-service');

  // PostgreSQL StatefulSet
  rutter.addManifest({
    apiVersion: 'apps/v1',
    kind: 'StatefulSet',
    metadata: {
      name: 'api-service-postgres',
      labels: {
        'app.kubernetes.io/name': 'api-service',
        'app.kubernetes.io/instance': 'api-service',
        'app.kubernetes.io/component': 'database'
      }
    },
    spec: {
      serviceName: 'api-service-postgres',
      replicas: 1,
      selector: {
        matchLabels: {
          'app.kubernetes.io/name': 'api-service',
          'app.kubernetes.io/component': 'database'
        }
      },
      template: {
        metadata: {
          labels: {
            'app.kubernetes.io/name': 'api-service',
            'app.kubernetes.io/component': 'database'
          }
        },
        spec: {
          containers: [{
            name: 'postgres',
            image: 'postgres:13',
            ports: [{
              containerPort: 5432,
              name: 'postgres'
            }],
            env: [
              {
                name: 'POSTGRES_PASSWORD',
                value: 'changeme'
              },
              {
                name: 'POSTGRES_DB',
                value: 'myapp'
              },
              {
                name: 'POSTGRES_USER',
                value: 'myapp'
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
              claimName: 'api-service-postgres-pvc'
            }
          }]
        }
      }
    }
  }, 'postgres-statefulset');

  // PostgreSQL PVC
  rutter.addManifest({
    apiVersion: 'v1',
    kind: 'PersistentVolumeClaim',
    metadata: {
      name: 'api-service-postgres-pvc',
      labels: {
        'app.kubernetes.io/name': 'api-service',
        'app.kubernetes.io/instance': 'api-service',
        'app.kubernetes.io/component': 'database'
      }
    },
    spec: {
      accessModes: ['ReadWriteOnce'],
      resources: {
        requests: {
          storage: '20Gi'
        }
      },
      storageClassName: 'gp2'
    }
  }, 'postgres-pvc');

  // PostgreSQL Service
  rutter.addManifest({
    apiVersion: 'v1',
    kind: 'Service',
    metadata: {
      name: 'api-service-postgres',
      labels: {
        'app.kubernetes.io/name': 'api-service',
        'app.kubernetes.io/instance': 'api-service',
        'app.kubernetes.io/component': 'database'
      }
    },
    spec: {
      type: 'ClusterIP',
      ports: [{
        port: 5432,
        targetPort: 'postgres',
        protocol: 'TCP'
      }],
      selector: {
        'app.kubernetes.io/name': 'api-service',
        'app.kubernetes.io/component': 'database'
      }
    }
  }, 'postgres-service');

  // Redis Deployment
  rutter.addManifest({
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    metadata: {
      name: 'api-service-redis',
      labels: {
        'app.kubernetes.io/name': 'api-service',
        'app.kubernetes.io/instance': 'api-service',
        'app.kubernetes.io/component': 'cache'
      }
    },
    spec: {
      replicas: 1,
      selector: {
        matchLabels: {
          'app.kubernetes.io/name': 'api-service',
          'app.kubernetes.io/component': 'cache'
        }
      },
      template: {
        metadata: {
          labels: {
            'app.kubernetes.io/name': 'api-service',
            'app.kubernetes.io/component': 'cache'
          }
        },
        spec: {
          containers: [{
            name: 'redis',
            image: 'redis:6-alpine',
            ports: [{
              containerPort: 6379,
              name: 'redis'
            }],
            env: [
              { name: 'REDIS_PORT', value: '6379' }
            ],
            volumeMounts: [{
              name: 'redis-storage',
              mountPath: '/data'
            }]
          }],
          volumes: [{
            name: 'redis-storage',
            persistentVolumeClaim: {
              claimName: 'api-service-redis-pvc'
            }
          }]
        }
      }
    }
  }, 'redis-deployment');

  // Redis PVC
  rutter.addManifest({
    apiVersion: 'v1',
    kind: 'PersistentVolumeClaim',
    metadata: {
      name: 'api-service-redis-pvc',
      labels: {
        'app.kubernetes.io/name': 'api-service',
        'app.kubernetes.io/instance': 'api-service',
        'app.kubernetes.io/component': 'cache'
      }
    },
    spec: {
      accessModes: ['ReadWriteOnce'],
      resources: {
        requests: {
          storage: '5Gi'
        }
      }
    }
  }, 'redis-pvc');

  // Redis Service
  rutter.addManifest({
    apiVersion: 'v1',
    kind: 'Service',
    metadata: {
      name: 'api-service-redis',
      labels: {
        'app.kubernetes.io/name': 'api-service',
        'app.kubernetes.io/instance': 'api-service',
        'app.kubernetes.io/component': 'cache'
      }
    },
    spec: {
      type: 'ClusterIP',
      ports: [{
        port: 6379,
        targetPort: 'redis',
        protocol: 'TCP'
      }],
      selector: {
        'app.kubernetes.io/name': 'api-service',
        'app.kubernetes.io/component': 'cache'
      }
    }
  }, 'redis-service');

  return rutter;
}

// Auto-execute when run directly
if (import.meta.url === new URL(import.meta.url).href) {
  const chart = createChart();
  chart.write('dist');
}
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

A complex umbrella chart managing multiple microservices using the CLI approach.

#### Step 1: Initialize Umbrella Chart

```bash
tl umbrella init microservices-platform
cd microservices-platform
```

#### Step 2: Add Subcharts

```bash
tl umbrella add frontend
tl umbrella add backend-api
tl umbrella add database
```

#### Step 3: Configure Subcharts

**charts/frontend/chart.ts:**
```typescript
import { App } from 'cdk8s';
import { Rutter } from 'timonel';

/**
 * Creates a frontend chart with React application
 * @returns Rutter instance for Helm chart generation
 * @since 2.11.0
 */
export default function createChart() {
  const app = new App({ outdir: 'dist' });

  const rutter = new Rutter({
    meta: {
      name: 'frontend',
      version: '1.0.0',
      description: 'React frontend application'
    },
    scope: app,
    defaultValues: {
      replicas: 3,
      image: {
        repository: 'myorg/frontend',
        tag: 'latest'
      }
    },
  });

  // Frontend Deployment
  rutter.addManifest({
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    metadata: {
      name: 'frontend',
      labels: {
        'app.kubernetes.io/name': 'frontend',
        'app.kubernetes.io/instance': 'frontend'
      }
    },
    spec: {
      replicas: 3,
      selector: {
        matchLabels: {
          'app.kubernetes.io/name': 'frontend',
          'app.kubernetes.io/instance': 'frontend'
        }
      },
      template: {
        metadata: {
          labels: {
            'app.kubernetes.io/name': 'frontend',
            'app.kubernetes.io/instance': 'frontend'
          }
        },
        spec: {
          containers: [{
            name: 'frontend',
            image: 'myorg/frontend:latest',
            ports: [{
              containerPort: 3000,
              name: 'http'
            }],
            env: [
              { name: 'NODE_ENV', value: 'production' },
              { name: 'PORT', value: '3000' }
            ]
          }]
        }
      }
    }
  }, 'deployment');

  // Frontend Service
  rutter.addManifest({
    apiVersion: 'v1',
    kind: 'Service',
    metadata: {
      name: 'frontend',
      labels: {
        'app.kubernetes.io/name': 'frontend',
        'app.kubernetes.io/instance': 'frontend'
      }
    },
    spec: {
      type: 'ClusterIP',
      ports: [{
        port: 3000,
        targetPort: 'http',
        protocol: 'TCP'
      }],
      selector: {
        'app.kubernetes.io/name': 'frontend',
        'app.kubernetes.io/instance': 'frontend'
      }
    }
  }, 'service');

  return rutter;
}

// Auto-execute when run directly
if (import.meta.url === new URL(import.meta.url).href) {
  const chart = createChart();
  chart.write('dist');
}
```

**charts/backend-api/chart.ts:**
```typescript
import { App } from 'cdk8s';
import { Rutter } from 'timonel';

/**
 * Creates a backend API chart with Node.js service
 * @returns Rutter instance for Helm chart generation
 * @since 2.11.0
 */
export default function createChart() {
  const app = new App({ outdir: 'dist' });

  const rutter = new Rutter({
    meta: {
      name: 'backend-api',
      version: '1.0.0',
      description: 'Node.js API service'
    },
    scope: app,
    defaultValues: {
      replicas: 5,
      image: {
        repository: 'myorg/backend-api',
        tag: 'latest'
      }
    },
  });

  // Backend API Deployment
  rutter.addManifest({
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    metadata: {
      name: 'backend-api',
      labels: {
        'app.kubernetes.io/name': 'backend-api',
        'app.kubernetes.io/instance': 'backend-api'
      }
    },
    spec: {
      replicas: 5,
      selector: {
        matchLabels: {
          'app.kubernetes.io/name': 'backend-api',
          'app.kubernetes.io/instance': 'backend-api'
        }
      },
      template: {
        metadata: {
          labels: {
            'app.kubernetes.io/name': 'backend-api',
            'app.kubernetes.io/instance': 'backend-api'
          }
        },
        spec: {
          containers: [{
            name: 'backend-api',
            image: 'myorg/backend-api:latest',
            ports: [{
              containerPort: 8080,
              name: 'http'
            }],
            env: [
              { name: 'NODE_ENV', value: 'production' },
              { name: 'PORT', value: '8080' },
              { name: 'DATABASE_URL', value: 'postgresql://user:pass@database:5432/myapp' }
            ]
          }]
        }
      }
    }
  }, 'deployment');

  // Backend API Service
  rutter.addManifest({
    apiVersion: 'v1',
    kind: 'Service',
    metadata: {
      name: 'backend-api',
      labels: {
        'app.kubernetes.io/name': 'backend-api',
        'app.kubernetes.io/instance': 'backend-api'
      }
    },
    spec: {
      type: 'ClusterIP',
      ports: [{
        port: 8080,
        targetPort: 'http',
        protocol: 'TCP'
      }],
      selector: {
        'app.kubernetes.io/name': 'backend-api',
        'app.kubernetes.io/instance': 'backend-api'
      }
    }
  }, 'service');

  return rutter;
}

// Auto-execute when run directly
if (import.meta.url === new URL(import.meta.url).href) {
  const chart = createChart();
  chart.write('dist');
}
```

**charts/database/chart.ts:**
```typescript
import { App } from 'cdk8s';
import { Rutter } from 'timonel';

/**
 * Creates a database chart with PostgreSQL
 * @returns Rutter instance for Helm chart generation
 * @since 2.11.0
 */
export default function createChart() {
  const app = new App({ outdir: 'dist' });

  const rutter = new Rutter({
    meta: {
      name: 'database',
      version: '1.0.0',
      description: 'PostgreSQL database'
    },
    scope: app,
    defaultValues: {
      image: {
        repository: 'postgres',
        tag: '13'
      },
      storage: {
        size: '50Gi'
      }
    },
  });

  // Database StatefulSet
  rutter.addManifest({
    apiVersion: 'apps/v1',
    kind: 'StatefulSet',
    metadata: {
      name: 'database',
      labels: {
        'app.kubernetes.io/name': 'database',
        'app.kubernetes.io/instance': 'database'
      }
    },
    spec: {
      serviceName: 'database',
      replicas: 1,
      selector: {
        matchLabels: {
          'app.kubernetes.io/name': 'database',
          'app.kubernetes.io/instance': 'database'
        }
      },
      template: {
        metadata: {
          labels: {
            'app.kubernetes.io/name': 'database',
            'app.kubernetes.io/instance': 'database'
          }
        },
        spec: {
          containers: [{
            name: 'database',
            image: 'postgres:13',
            ports: [{
              containerPort: 5432,
              name: 'postgres'
            }],
            env: [
              { name: 'POSTGRES_DB', value: 'myapp' },
              { name: 'POSTGRES_USER', value: 'user' },
              { name: 'POSTGRES_PASSWORD', value: 'pass' }
            ],
            volumeMounts: [{
              name: 'database-storage',
              mountPath: '/var/lib/postgresql/data'
            }]
          }],
          volumes: [{
            name: 'database-storage',
            persistentVolumeClaim: {
              claimName: 'database-pvc'
            }
          }]
        }
      }
    }
  }, 'statefulset');

  // Database PVC
  rutter.addManifest({
    apiVersion: 'v1',
    kind: 'PersistentVolumeClaim',
    metadata: {
      name: 'database-pvc',
      labels: {
        'app.kubernetes.io/name': 'database',
        'app.kubernetes.io/instance': 'database'
      }
    },
    spec: {
      accessModes: ['ReadWriteOnce'],
      resources: {
        requests: {
          storage: '50Gi'
        }
      }
    }
  }, 'pvc');

  // Database Service
  rutter.addManifest({
    apiVersion: 'v1',
    kind: 'Service',
    metadata: {
      name: 'database',
      labels: {
        'app.kubernetes.io/name': 'database',
        'app.kubernetes.io/instance': 'database'
      }
    },
    spec: {
      type: 'ClusterIP',
      ports: [{
        port: 5432,
        targetPort: 'postgres',
        protocol: 'TCP'
      }],
      selector: {
        'app.kubernetes.io/name': 'database',
        'app.kubernetes.io/instance': 'database'
      }
    }
  }, 'service');

  return rutter;
}

// Auto-execute when run directly
if (import.meta.url === new URL(import.meta.url).href) {
  const chart = createChart();
  chart.write('dist');
}
```

#### Step 4: Synthesize Umbrella Chart

```bash
tl umbrella synth
```

Use `tl umbrella synth --mode inline` when you want to flatten all subcharts into the parent chart without packaged dependencies.

This creates a complete umbrella chart with all subcharts properly configured and ready for deployment.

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

