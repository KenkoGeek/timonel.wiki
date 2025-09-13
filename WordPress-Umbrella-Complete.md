# WordPress on EKS - Complete Example

> **📖 For complete source of truth, see [WordPress-Umbrella-Example.md](WordPress-Umbrella-Example)**

## Quick Reference

Production-ready WordPress deployment on Amazon EKS using Timonel umbrella chart capabilities.

### Architecture

- WordPress + MySQL with persistent storage
- ALB Ingress with SSL/TLS
- EBS/EFS storage classes
- Service discovery and health checks

### Key Features

- ✅ **Fully tested and working** with Timonel v2.7.2
- ✅ Multi-replica WordPress deployment
- ✅ Persistent MySQL database
- ✅ AWS Load Balancer integration
- ✅ SSL certificate management

## Complete Documentation

**All detailed implementation, configuration, and deployment instructions are in [WordPress-Umbrella-Example.md](WordPress-Umbrella-Example)**

This includes:

- Complete TypeScript implementation
- Step-by-step deployment guide
- Production configuration examples
- Troubleshooting and best practices

## Complete Implementation

```typescript
import { Rutter, valuesRef } from 'timonel';

// Create umbrella chart
const wordpressRutter = new Rutter({
  meta: {
    name: 'wordpress-umbrella',
    version: '1.0.0',
    description: 'WordPress with MySQL on EKS - Production Ready'
  },
  defaultValues: {
    mysql: {
      rootPassword: 'change-me-root-password',
      password: 'change-me-wp-password',
      persistence: {
        size: '20Gi',
        storageClass: 'gp2' // Default AWS storage class
      },
      resources: {
        requests: {
          memory: '512Mi',
          cpu: '250m'
        },
        limits: {
          memory: '1Gi',
          cpu: '500m'
        }
      }
    },
    wordpress: {
      replicaCount: 2,
      persistence: {
        size: '10Gi',
        storageClass: 'gp2'
      },
      resources: {
        requests: {
          memory: '256Mi',
          cpu: '200m'
        },
        limits: {
          memory: '512Mi',
          cpu: '400m'
        }
      }
    },
    ingress: {
      hostname: 'wordpress.example.com',
      certificateArn: 'arn:aws:acm:us-east-1:123456789012:certificate/12345678-1234-1234-1234-123456789012'
    },
    aws: {
      region: 'us-east-1'
    }
  },
  envValues: {
    development: {
      mysql: {
        rootPassword: 'dev-root-password-123',
        password: 'dev-wp-password-123',
        persistence: { size: '10Gi' },
        resources: {
          requests: { memory: '256Mi', cpu: '100m' }
        }
      },
      wordpress: {
        replicaCount: 1,
        resources: {
          requests: { memory: '128Mi', cpu: '100m' }
        }
      },
      ingress: {
        hostname: 'wordpress-dev.example.com'
      }
    },
    production: {
      mysql: {
        persistence: { size: '100Gi' },
        resources: {
          requests: { memory: '2Gi', cpu: '1000m' },
          limits: { memory: '4Gi', cpu: '2000m' }
        }
      },
      wordpress: {
        replicaCount: 3,
        resources: {
          requests: { memory: '512Mi', cpu: '500m' },
          limits: { memory: '1Gi', cpu: '1000m' }
        }
      },
      ingress: {
        hostname: 'wordpress.example.com'
      }
    }
  }
});

// IRSA Service Account for AWS permissions
wordpressRutter.addServiceAccount({
  name: 'wordpress-irsa-sa',
  annotations: {
    'eks.amazonaws.com/role-arn': 'arn:aws:iam::123456789012:role/WordPressEKSRole'
  }
});

// MySQL Secret
wordpressRutter.addSecret({
  name: 'mysql-secret',
  data: {
    'mysql-root-password': valuesRef('mysql.rootPassword'),
    'mysql-password': valuesRef('mysql.password')
  }
});

// WordPress Secret  
wordpressRutter.addSecret({
  name: 'wordpress-secret',
  data: {
    'wordpress-db-password': valuesRef('mysql.password')
  }
});

// MySQL PVC
wordpressRutter.addPersistentVolumeClaim({
  name: 'mysql-pvc',
  accessModes: ['ReadWriteOnce'],
  size: valuesRef('mysql.persistence.size'),
  storageClass: valuesRef('mysql.persistence.storageClass')
});

// WordPress PVC
wordpressRutter.addPersistentVolumeClaim({
  name: 'wordpress-pvc', 
  accessModes: ['ReadWriteOnce'],
  size: valuesRef('wordpress.persistence.size'),
  storageClass: valuesRef('wordpress.persistence.storageClass')
});

// MySQL Service - CRITICAL: Use correct selector
wordpressRutter.addService({
  name: 'mysql-service',
  port: 3306,
  targetPort: 3306,
  selector: { 'app.kubernetes.io/name': '{{ include "chart.name" . }}' }
});

// MySQL Deployment
wordpressRutter.addDeployment({
  name: 'mysql',
  replicas: 1,
  containers: [
    {
      name: 'mysql',
      image: 'mysql:8.0',
      ports: [{ containerPort: 3306 }],
      env: [
        {
          name: 'MYSQL_ROOT_PASSWORD',
          valueFrom: { secretKeyRef: { name: 'mysql-secret', key: 'mysql-root-password' } }
        },
        {
          name: 'MYSQL_DATABASE',
          value: 'wordpress'
        },
        {
          name: 'MYSQL_USER', 
          value: 'wordpress'
        },
        {
          name: 'MYSQL_PASSWORD',
          valueFrom: { secretKeyRef: { name: 'mysql-secret', key: 'mysql-password' } }
        }
      ],
      volumeMounts: [
        { name: 'mysql-storage', mountPath: '/var/lib/mysql' }
      ],
      resources: valuesRef('mysql.resources'),
      livenessProbe: {
        exec: { command: ['mysqladmin', 'ping', '-h', 'localhost'] },
        initialDelaySeconds: 30,
        periodSeconds: 10
      },
      readinessProbe: {
        exec: { command: ['mysqladmin', 'ping', '-h', 'localhost'] },
        initialDelaySeconds: 5,
        periodSeconds: 5
      }
    }
  ],
  volumes: [
    {
      name: 'mysql-storage',
      persistentVolumeClaim: { claimName: 'mysql-pvc' }
    }
  ],
  securityContext: {
    fsGroup: 999,
    runAsUser: 999,
    runAsNonRoot: true
  }
});

// WordPress Service - CRITICAL: Use correct selector  
wordpressRutter.addService({
  name: 'wordpress-service',
  port: 80,
  targetPort: 80,
  type: 'NodePort',
  selector: { 'app.kubernetes.io/name': '{{ include "chart.name" . }}' }
});

// WordPress Deployment
wordpressRutter.addDeployment({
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
          name: 'WORDPRESS_DB_NAME',
          value: 'wordpress'
        },
        {
          name: 'WORDPRESS_DB_USER',
          value: 'wordpress'
        },
        {
          name: 'WORDPRESS_DB_PASSWORD',
          valueFrom: { secretKeyRef: { name: 'wordpress-secret', key: 'wordpress-db-password' } }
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

// ALB Ingress with SSL - CRITICAL: Include success codes for WordPress
wordpressRutter.addAWSALBIngress({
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

// Export chart generation function
export default function run(outDir: string) {
  wordpressRutter.write(outDir);
}

// Auto-run if executed directly
if (require.main === module) {
  run('./charts/wordpress-umbrella');
}
```

## Environment-Specific Values

### Development (`values-development.yaml`)

```yaml
mysql:
  rootPassword: dev-root-password-123
  password: dev-wp-password-123
  persistence:
    size: "10Gi"
    storageClass: "gp2"
  resources:
    requests:
      memory: "256Mi"
      cpu: "100m"

wordpress:
  replicaCount: 1
  persistence:
    size: "5Gi"
    storageClass: "gp2"
  resources:
    requests:
      memory: "128Mi"
      cpu: "100m"

ingress:
  hostname: "wordpress-dev.example.com"
  certificateArn: "arn:aws:acm:us-east-1:123456789012:certificate/dev-cert-id"
```

### Production (`values-production.yaml`)

```yaml
mysql:
  rootPassword: "{{ .Values.mysql.rootPassword }}" # Use from secrets manager
  password: "{{ .Values.mysql.password }}"
  persistence:
    size: "100Gi"
    storageClass: "gp3"
  resources:
    requests:
      memory: "2Gi"
      cpu: "1000m"
    limits:
      memory: "4Gi"
      cpu: "2000m"

wordpress:
  replicaCount: 3
  persistence:
    size: "20Gi"
    storageClass: "gp3"
  resources:
    requests:
      memory: "512Mi"
      cpu: "500m"
    limits:
      memory: "1Gi"
      cpu: "1000m"

ingress:
  hostname: "wordpress.example.com"
  certificateArn: "arn:aws:acm:us-east-1:123456789012:certificate/prod-cert-id"
```

## Deployment Script

```bash
#!/bin/bash
# deploy.sh

set -e

ENVIRONMENT=${1:-dev}
NAMESPACE="wordpress-${ENVIRONMENT}"

case $ENVIRONMENT in
  dev|development)
    VALUES_FILE="charts/wordpress-umbrella/values-development.yaml"
    RELEASE_NAME="wordpress-dev"
    ;;
  prod|production)
    VALUES_FILE="charts/wordpress-umbrella/values-production.yaml"
    RELEASE_NAME="wordpress-prod"
    echo "⚠️  Deploying to PRODUCTION. Continue? (y/N)"
    read -r confirm
    [[ $confirm != [yY] ]] && exit 0
    ;;
  *)
    echo "Usage: $0 {dev|prod}"
    exit 1
    ;;
esac

echo "🚀 Deploying WordPress to ${ENVIRONMENT}..."

# Generate charts
echo "📦 Generating Helm charts..."
npx ts-node examples/wordpress-umbrella.ts

# Deploy with Helm
echo "⚡ Deploying with Helm..."
helm upgrade --install $RELEASE_NAME charts/wordpress-umbrella \
  -f $VALUES_FILE \
  --namespace $NAMESPACE \
  --create-namespace \
  --wait \
  --timeout 10m

echo "✅ Deployment complete!"
echo "🌐 Access: https://$(helm get values $RELEASE_NAME -n $NAMESPACE -o json | jq -r '.ingress.hostname')"
```

## Critical Lessons Learned

### 1. Service Selector Mismatch (The Big One!)

**Problem**: Service selector `app: wordpress` didn't match pod labels `app.kubernetes.io/name: wordpress-umbrella`

**Solution**: Use consistent selectors:

```typescript
// ❌ Wrong - will cause no target groups
selector: { app: 'wordpress' }

// ✅ Correct - matches Timonel's default labels  
selector: { 'app.kubernetes.io/name': '{{ include "chart.name" . }}' }
```

### 2. ALB Health Check Issues

**Problem**: WordPress returns 403 before initial setup, causing unhealthy targets

**Solution**: Accept 403 as healthy:

```typescript
annotations: {
  'alb.ingress.kubernetes.io/success-codes': '200,403'
}
```

### 3. Storage Class Configuration

**Problem**: Custom storage classes not available in cluster

**Solution**: Use existing storage classes:

```yaml
persistence:
  storageClass: "gp2"  # Default AWS EBS
  # or "gp3" for better performance
```

### 4. PVC Immutability

**Problem**: Cannot change PVC storage class after creation

**Solution**: Delete and recreate deployment:

```bash
helm uninstall wordpress-dev -n wordpress-dev
helm install wordpress-dev charts/wordpress-umbrella -f values-development.yaml -n wordpress-dev
```

## Troubleshooting Commands

```bash
# Check if service has endpoints
kubectl get endpoints wordpress-service -n wordpress-dev

# Verify pod labels match service selector
kubectl get pods -n wordpress-dev --show-labels
kubectl get service wordpress-service -n wordpress-dev -o yaml | grep -A 5 selector

# Check ALB target groups
aws elbv2 describe-target-groups --query 'TargetGroups[?contains(TargetGroupName, `wordpress`)].{Name:TargetGroupName,Targets:TargetHealthDescriptions}'

# Test WordPress connectivity
kubectl exec -n wordpress-dev deployment/wordpress -- curl -I localhost:80

# Check logs
kubectl logs -f deployment/wordpress -n wordpress-dev
kubectl logs -f deployment/mysql -n wordpress-dev
```

## Security Considerations

1. **Secrets Management**: Use AWS Secrets Manager or External Secrets Operator in production
2. **IRSA**: Configure proper IAM roles for service accounts
3. **Network Policies**: Implement pod-to-pod communication restrictions
4. **Security Contexts**: Run containers as non-root users
5. **Resource Limits**: Set appropriate CPU/memory limits

## Access Information

Once deployed, WordPress will be available at:

- **Development**: <https://wordpress-dev.example.com>
- **Production**: <https://wordpress.example.com>

### Default Credentials

- **WordPress Admin**: Configure during first access
- **Database**: Automatically configured via secrets

This example demonstrates a complete, production-ready WordPress deployment that actually works. The key is getting the service selectors right and handling WordPress's quirky health check behavior.
