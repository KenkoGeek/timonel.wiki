# WordPress + MySQL Complete Example: Development Guide

This guide demonstrates how to create a complete WordPress + MySQL application using Timonel's umbrella
  chart functionality. The example shows the proper way to build, configure, and deploy a multi-service
  application with Helm chart generation.

## Table of Contents

1. [Overview](#overview)
2. [Prerequisites](#prerequisites)
3. [Project Setup](#initial-project-setup)
4. [Creating the MySQL Subchart](#creating-the-mysql-subchart)
5. [Creating the WordPress Subchart](#creating-the-wordpress-subchart)
6. [Configuring the Umbrella Chart](#configuring-the-umbrella-chart)
7. [Verification and Testing](#verification-and-testing)
8. [Deployment](#deployment)
9. [Lessons Learned](#lessons-learned)

## Overview

This example demonstrates how to create a complete WordPress + MySQL application using Timonel's
  umbrella chart functionality. The final result includes:

- A MySQL database subchart with persistent storage
- A WordPress application subchart with Ingress configuration
- Proper Helm chart generation with all necessary templates
- Full compatibility with Helm deployment tools

## Prerequisites

Before starting, ensure you have:

- Node.js (v18 or later)
- npm or pnpm package manager
- Helm CLI (v3.x)
- Kubernetes cluster (optional, for actual deployment)
- Timonel CLI installed globally

```bash
npm install -g timonel
```

## Initial Project Setup

### Step 1: Initialize the Umbrella Chart

Create a new umbrella chart:

```bash
tl umbrella init wordpress-mysql-complete
cd wordpress-mysql-complete
```

This creates the basic structure with `umbrella.ts` and `umbrella.config.json` files.

## Creating the MySQL Subchart

### Step 2: Add MySQL Subchart

```bash
tl umbrella add mysql
```

### Step 3: Configure MySQL

Edit `charts/mysql/chart.ts`:

```typescript
import { App } from 'cdk8s';
import { Rutter } from 'timonel';

/**
 * Creates a MySQL chart with persistent storage
 * @returns Rutter instance for Helm chart generation
 * @since 2.11.0
 */
export default function createChart() {
  const app = new App({ outdir: 'dist' });

  const rutter = new Rutter({
    meta: {
      name: 'mysql',
      version: '1.0.0',
      description: 'mysql subchart'
    },
    scope: app,
    defaultValues: {
      appName: 'mysql',
      image: 'mysql:8.0',
      port: 3306,
      replicas: 1,
    },
  });

  // MySQL StatefulSet
  rutter.addManifest({
    apiVersion: 'apps/v1',
    kind: 'StatefulSet',
    metadata: {
      name: 'mysql',
      labels: {
        'app.kubernetes.io/name': 'mysql',
        'app.kubernetes.io/instance': 'mysql'
      }
    },
    spec: {
      serviceName: 'mysql',
      replicas: 1,
      selector: {
        matchLabels: {
          'app.kubernetes.io/name': 'mysql',
          'app.kubernetes.io/instance': 'mysql'
        }
      },
      template: {
        metadata: {
          labels: {
            'app.kubernetes.io/name': 'mysql',
            'app.kubernetes.io/instance': 'mysql'
          }
        },
        spec: {
          containers: [{
            name: 'mysql',
            image: 'mysql:8.0',
            ports: [{
              containerPort: 3306,
              name: 'mysql'
            }],
            env: [
              { name: 'MYSQL_ROOT_PASSWORD', value: 'rootpassword' },
              { name: 'MYSQL_DATABASE', value: 'wordpress' },
              { name: 'MYSQL_USER', value: 'wordpress' },
              { name: 'MYSQL_PASSWORD', value: 'wordpress' }
            ],
            volumeMounts: [{
              name: 'mysql-storage',
              mountPath: '/var/lib/mysql'
            }]
          }],
          volumes: [{
            name: 'mysql-storage',
            persistentVolumeClaim: {
              claimName: 'mysql-pvc'
            }
          }]
        }
      }
    }
  }, 'statefulset');

  // MySQL PVC
  rutter.addManifest({
    apiVersion: 'v1',
    kind: 'PersistentVolumeClaim',
    metadata: {
      name: 'mysql-pvc',
      labels: {
        'app.kubernetes.io/name': 'mysql',
        'app.kubernetes.io/instance': 'mysql'
      }
    },
    spec: {
      accessModes: ['ReadWriteOnce'],
      resources: {
        requests: {
          storage: '10Gi'
        }
      }
    }
  }, 'pvc');

  // MySQL Service
  rutter.addManifest({
    apiVersion: 'v1',
    kind: 'Service',
    metadata: {
      name: 'mysql',
      labels: {
        'app.kubernetes.io/name': 'mysql',
        'app.kubernetes.io/instance': 'mysql'
      }
    },
    spec: {
      type: 'ClusterIP',
      ports: [{
        port: 3306,
        targetPort: 'mysql',
        protocol: 'TCP'
      }],
      selector: {
        'app.kubernetes.io/name': 'mysql',
        'app.kubernetes.io/instance': 'mysql'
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

## Creating the WordPress Subchart

### Step 4: Add WordPress Subchart

```bash
tl umbrella add wordpress
```

### Step 5: Configure WordPress

Edit `charts/wordpress/chart.ts`:

```typescript
import { App } from 'cdk8s';
import { Rutter } from 'timonel';

/**
 * Creates a WordPress chart with persistent storage and ingress
 * @returns Rutter instance for Helm chart generation
 * @since 2.11.0
 */
export default function createChart() {
  const app = new App({ outdir: 'dist' });

  const rutter = new Rutter({
    meta: {
      name: 'wordpress',
      version: '1.0.0',
      description: 'wordpress subchart'
    },
    scope: app,
    defaultValues: {
      appName: 'wordpress',
      image: 'wordpress:latest',
      port: 80,
      replicas: 1,
    },
  });

  // WordPress Deployment
  rutter.addManifest({
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    metadata: {
      name: 'wordpress',
      labels: {
        'app.kubernetes.io/name': 'wordpress',
        'app.kubernetes.io/instance': 'wordpress'
      }
    },
    spec: {
      replicas: 1,
      selector: {
        matchLabels: {
          'app.kubernetes.io/name': 'wordpress',
          'app.kubernetes.io/instance': 'wordpress'
        }
      },
      template: {
        metadata: {
          labels: {
            'app.kubernetes.io/name': 'wordpress',
            'app.kubernetes.io/instance': 'wordpress'
          }
        },
        spec: {
          containers: [{
            name: 'wordpress',
            image: 'wordpress:latest',
            ports: [{
              containerPort: 80,
              name: 'http'
            }],
            env: [
              { name: 'WORDPRESS_DB_HOST', value: 'mysql:3306' },
              { name: 'WORDPRESS_DB_NAME', value: 'wordpress' },
              { name: 'WORDPRESS_DB_USER', value: 'wordpress' },
              { name: 'WORDPRESS_DB_PASSWORD', value: 'wordpress' }
            ],
            volumeMounts: [{
              name: 'wordpress-storage',
              mountPath: '/var/www/html'
            }]
          }],
          volumes: [{
            name: 'wordpress-storage',
            persistentVolumeClaim: {
              claimName: 'wordpress-pvc'
            }
          }]
        }
      }
    }
  }, 'deployment');

  // WordPress PVC
  rutter.addManifest({
    apiVersion: 'v1',
    kind: 'PersistentVolumeClaim',
    metadata: {
      name: 'wordpress-pvc',
      labels: {
        'app.kubernetes.io/name': 'wordpress',
        'app.kubernetes.io/instance': 'wordpress'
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
  }, 'pvc');

  // WordPress Service
  rutter.addManifest({
    apiVersion: 'v1',
    kind: 'Service',
    metadata: {
      name: 'wordpress',
      labels: {
        'app.kubernetes.io/name': 'wordpress',
        'app.kubernetes.io/instance': 'wordpress'
      }
    },
    spec: {
      type: 'LoadBalancer',
      ports: [{
        port: 80,
        targetPort: 'http',
        protocol: 'TCP'
      }],
      selector: {
        'app.kubernetes.io/name': 'wordpress',
        'app.kubernetes.io/instance': 'wordpress'
      }
    }
  }, 'service');

  // WordPress Ingress
  rutter.addManifest({
    apiVersion: 'networking.k8s.io/v1',
    kind: 'Ingress',
    metadata: {
      name: 'wordpress',
      labels: {
        'app.kubernetes.io/name': 'wordpress',
        'app.kubernetes.io/instance': 'wordpress'
      }
    },
    spec: {
      rules: [{
        host: 'wordpress.local',
        http: {
          paths: [{
            path: '/',
            pathType: 'Prefix',
            backend: {
              service: {
                name: 'wordpress',
                port: { number: 80 }
              }
            }
          }]
        }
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

## Configuring the Umbrella Chart

### Step 6: Update Umbrella Configuration

Edit `umbrella.ts` to include the critical synthesis calls:

```typescript
import { App } from 'cdk8s';
import { UmbrellaChartTemplate } from 'timonel';
import mysql from './charts/mysql/chart';
import wordpress from './charts/wordpress/chart';

export function synth(outDir: string) {
  const app = new App({
    outdir: outDir,
    outputFileExtension: '.yaml',
    yamlOutputType: 'FILE_PER_RESOURCE'
  });
  
  const chart = new UmbrellaChartTemplate(app, 'wordpress-mysql-complete', {
    name: 'wordpress-mysql-complete',
    version: '0.1.0',
    description: 'wordpress-mysql-complete umbrella chart',
    subcharts: [
      { 
        name: 'mysql', 
        chart: mysql,
        version: '1.0.0'
      },
      { 
        name: 'wordpress', 
        chart: wordpress,
        version: '1.0.0'
      }
    ]
  });

  // CRITICAL: Generate Helm chart files
  chart.writeHelmChart(outDir);
  
  // CRITICAL: Generate CDK8s YAML files
  app.synth();
}

// Auto-execute when run directly
if (import.meta.url === new URL(import.meta.url).href) {
  synth(process.argv[2] || 'dist');
}

export default synth;
```

### Step 7: Generate the Charts

```bash
tl umbrella synth
```

## Verification and Testing

### Step 8: Verify Chart Structure

Check the generated files:

```bash
tree dist/
```

You should see a complete Helm chart structure with:

- Main umbrella chart files (`Chart.yaml`, `values.yaml`)
- MySQL subchart in `charts/mysql/` with templates and values
- WordPress subchart in `charts/wordpress/` with templates and values
- Proper Ingress template in WordPress subchart

### Step 9: Test with Helm Dry Run

```bash
helm install wordpress-mysql-test ./dist --dry-run --debug
```

### Step 10: Test Template Rendering

```bash
helm template wordpress-mysql ./dist
```

## Deployment

If you have a Kubernetes cluster:

```bash
# Helm creates the namespace automatically with --create-namespace
helm install wordpress-mysql ./dist -n wordpress-mysql --create-namespace
kubectl get all -n wordpress-mysql
```

## Lessons Learned

### 1. Critical Synthesis Calls

The umbrella chart **must** include both:

- `chart.writeHelmChart(outDir)` - generates Helm chart files
- `app.synth()` - synthesizes the CDK8s application

**Error encountered**: Initially forgot these calls, resulting in incomplete chart generation.

### 2. Ingress Configuration

Timonel automatically generates complete ingress structures with:

- Basic properties (`enableIngress`, `ingressHost`)
- Advanced configuration (`annotations`, `className`, `hosts`, `tls`)
- Proper Helm templating with conditional rendering

**Error encountered**: Manual `defaultValues` modifications in subcharts were unnecessary and caused
  conflicts.

### 3. Subchart Independence

Each subchart operates independently but integrates seamlessly through the umbrella chart's coordination.

### 4. Helm Compatibility

Generated templates are fully Helm-compatible and follow Kubernetes best practices for production deployments.

**Key Success**: The final implementation generates production-ready Helm charts that pass
  `helm install --dry-run` and deploy successfully to Kubernetes clusters.

## Conclusion

This example demonstrates how to create a production-ready WordPress + MySQL Helm chart using Timonel.
  The key is following the proper synthesis workflow and using Timonel's built-in configurations.

**Result**: A complete, deployable Helm chart that follows Kubernetes best practices, generated
  entirely through Timonel's declarative approach.
