# WordPress + MySQL Umbrella Chart Example

This comprehensive example demonstrates how to create a production-ready WordPress stack using **proper Helm umbrella chart architecture**. An umbrella chart manages multiple subcharts as dependencies, centralizing configuration through the parent Chart.yaml and values.yaml.

## 🏗️ Correct Umbrella Chart Architecture

**IMPORTANT**: An umbrella chart is NOT a single chart with all resources. It's a parent chart that manages subchart dependencies.

### Proper Structure

```
wordpress-stack/                    # Umbrella chart root
├── Chart.yaml                      # Contains dependencies to subcharts
├── values.yaml                     # Global values + subchart overrides  
├── charts/                         # Subcharts directory (dependencies)
│   ├── mysql/                      # MySQL subchart
│   │   ├── Chart.yaml
│   │   ├── values.yaml
│   │   └── templates/
│   └── wordpress/                  # WordPress subchart  
│       ├── Chart.yaml
│       ├── values.yaml
│       └── templates/
└── templates/                      # Optional: umbrella-specific resources
    └── ingress.yaml                # Shared resources (ALB, etc.)
```

### Chart.yaml Dependencies

```yaml
# wordpress-stack/Chart.yaml
apiVersion: v2
name: wordpress-stack
description: WordPress Stack Umbrella Chart
version: 1.0.0
dependencies:
  - name: mysql
    version: "9.4.6"
    repository: "https://charts.bitnami.com/bitnami"
    condition: mysql.enabled
  - name: wordpress  
    version: "15.2.5"
    repository: "https://charts.bitnami.com/bitnami"
    condition: wordpress.enabled
```

### Centralized Values

```yaml
# wordpress-stack/values.yaml
global:
  storageClass: "gp3"
  
# MySQL subchart configuration (prefixed)
mysql:
  enabled: true
  auth:
    rootPassword: "rootpassword123"
    database: "wordpress"
    username: "wordpress"
    password: "wordpress123"
  primary:
    persistence:
      enabled: true
      size: "20Gi"
      storageClass: "gp3"

# WordPress subchart configuration (prefixed)  
wordpress:
  enabled: true
  replicaCount: 2
  wordpressUsername: "admin"
  wordpressPassword: "admin123"
  mariadb:
    enabled: false  # Use external MySQL
  externalDatabase:
    host: "wordpress-stack-mysql"
    port: 3306
    user: "wordpress"
    password: "wordpress123"
    database: "wordpress"
  persistence:
    enabled: true
    size: "10Gi"
    storageClass: "gp3"
```

## ❌ Common Misconception vs ✅ Correct Approach

### ❌ WRONG: Single Chart with All Resources

```typescript
// This is NOT an umbrella chart - it's a monolithic chart
const rutter = new Rutter({ name: 'wordpress-app' });

rutter.addDeployment({ name: 'mysql' });      // Wrong
rutter.addDeployment({ name: 'wordpress' }); // Wrong  
rutter.addService({ name: 'mysql-service' }); // Wrong
```

### ✅ CORRECT: Umbrella Chart with Dependencies

```yaml
# Chart.yaml - This defines the umbrella structure
dependencies:
  - name: mysql
    version: "9.4.6" 
    repository: "https://charts.bitnami.com/bitnami"
  - name: wordpress
    version: "15.2.5"
    repository: "https://charts.bitnami.com/bitnami"
```

## 🚀 Implementation with Timonel

Since Timonel generates individual charts, you can use it to create the umbrella structure:

```typescript
import { Rutter, valuesRef } from 'timonel';

// Create umbrella chart with proper configuration
const umbrellaRutter = new Rutter({
  meta: {
    name: 'wordpress-stack',
    version: '1.0.0',
    description: 'WordPress Stack Umbrella Chart'
  },
  defaultValues: {
    global: {
      storageClass: 'gp3'
    },
    // Subchart configurations with prefixes
    mysql: {
      enabled: true,
      auth: {
        database: 'wordpress',
        username: 'wordpress', 
        password: valuesRef('mysql.auth.password')
      }
    },
    wordpress: {
      enabled: true,
      replicaCount: 2,
      mariadb: { enabled: false },
      externalDatabase: {
        host: 'wordpress-stack-mysql',
        user: valuesRef('mysql.auth.username')
      }
    }
  }
});

// Add only umbrella-specific resources (shared ingress, etc.)
umbrellaRutter.addAWSALBIngress({
  name: 'wordpress-ingress',
  certificateArn: valuesRef('ingress.certificateArn'),
  rules: [{
    host: valuesRef('ingress.hostname'),
    paths: [{
      path: '/',
      pathType: 'Prefix',
      service: {
        name: 'wordpress-stack-wordpress', // Points to WordPress subchart service
        port: 80
      }
    }]
  }]
});

umbrellaRutter.write('./charts/wordpress-stack');
```

## 📋 Deployment Process

### 1. Add Helm Repositories

```bash
helm repo add bitnami https://charts.bitnami.com/bitnami
helm repo update
```

### 2. Update Dependencies  

```bash
cd charts/wordpress-stack
helm dependency update
```

### 3. Deploy Umbrella Chart

```bash
helm install wordpress-stack ./charts/wordpress-stack \
  --namespace wordpress \
  --create-namespace \
  --values values-production.yaml
```

## 🔧 Environment-Specific Configuration

### Development Values

```yaml
# values-development.yaml
mysql:
  primary:
    persistence:
      size: "10Gi"
      
wordpress:
  replicaCount: 1
  persistence:
    size: "5Gi"
    
ingress:
  hostname: "wordpress-dev.example.com"
```

### Production Values  

```yaml
# values-production.yaml
mysql:
  primary:
    persistence:
      size: "100Gi"
    resources:
      requests:
        memory: "2Gi"
        cpu: "1000m"
        
wordpress:
  replicaCount: 3
  persistence:
    size: "50Gi"
  resources:
    requests:
      memory: "1Gi" 
      cpu: "500m"
      
ingress:
  hostname: "wordpress.example.com"
```

## 🎯 Key Benefits of Proper Umbrella Structure

### Centralized Management

- **Single deployment**: `helm install umbrella-chart`
- **Unified configuration**: All values in parent values.yaml
- **Dependency management**: Automatic subchart updates

### Reusability

- **Subchart independence**: MySQL can be used in other stacks
- **Version control**: Each subchart has independent versioning
- **Modular updates**: Update MySQL without touching WordPress

### Production Readiness

- **Proven subcharts**: Use battle-tested Bitnami charts
- **Security updates**: Automatic security patches via subchart updates
- **Scalability**: Independent scaling of components

## 📚 Related Documentation

- **[Helm Dependencies](https://helm.sh/docs/helm/helm_dependency/)** - Official Helm dependency management
- **[Bitnami Charts](https://github.com/bitnami/charts)** - Production-ready subchart library
- **[AWS-ALB-Example.md](AWS-ALB-Example)** - ALB Ingress configuration

## 💡 Key Takeaways

1. **Umbrella charts manage dependencies**, not individual resources
2. **Chart.yaml defines subchart dependencies** with versions and repositories  
3. **values.yaml centralizes configuration** with subchart prefixes
4. **Timonel can create umbrella-specific resources** like shared ingress
5. **Use proven subcharts** (Bitnami) rather than building from scratch

**This is the correct way to implement umbrella charts for production WordPress deployments.**

## ✨ Key Features

### Security Best Practices

- **Non-root containers**: Both MySQL and WordPress run as non-root users
- **Secrets management**: Database credentials stored in Kubernetes secrets
- **Minimal permissions**: Service accounts with no token auto-mounting
- **Security contexts**: Proper user/group IDs and security profiles
- **Network isolation**: Internal services use ClusterIP

### Persistence & Storage

- **MySQL data persistence**: Dedicated PVC for database files
- **WordPress uploads**: Shared storage for media files across replicas
- **Storage class flexibility**: Configurable storage classes per environment

### Scalability & Resources

- **Horizontal scaling**: WordPress supports multiple replicas
- **Resource management**: CPU and memory limits for all components
- **Environment-specific sizing**: Different resource allocations per environment

### Multi-Environment Support

- **Development**: Single replica, smaller storage, HTTP access
- **Staging**: Standard configuration with TLS
- **Production**: Multiple replicas, larger storage, enhanced resources

## 📁 Project Structure

```
examples/wordpress-umbrella/
├── src/
│   ├── index.ts              # Main umbrella chart definition
│   └── charts/
│       ├── mysql.ts          # MySQL database chart
│       └── wordpress.ts      # WordPress application chart
├── package.json              # Dependencies and scripts
├── tsconfig.json            # TypeScript configuration
└── README.md                # Detailed documentation
```

## 🚀 Quick Start

### 1. Prerequisites

- Node.js 18+ and npm/pnpm
- Kubernetes cluster (local or remote)
- Helm 3.x installed
- NGINX Ingress Controller (for external access)

### 2. Installation

```bash
# Clone or copy the example
cd examples/wordpress-umbrella

# Install dependencies
npm install

# Build the TypeScript code
npm run build
```

### 3. Generate Charts

```bash
# Generate for development environment
npm run generate:dev

# Generate for staging environment  
npm run generate:staging

# Generate for production environment
npm run generate:prod
```

### 4. Deploy to Kubernetes

```bash
# Deploy development environment
npm run deploy:dev

# Or deploy manually with Helm
helm install wordpress-dev ./charts-dev/wordpress-stack \\
  --create-namespace \\
  --namespace wordpress-dev \\
  --set global.domain=wordpress.dev.local
```

## 📋 Generated Chart Structure

After generation, you'll have a complete Helm umbrella chart:

```
dist/wordpress-stack/
├── Chart.yaml                    # Umbrella chart metadata
├── values.yaml                   # Default values
├── values-development.yaml       # Development overrides
├── values-staging.yaml          # Staging overrides
├── values-production.yaml       # Production overrides
└── charts/
    ├── mysql/                   # MySQL subchart
    │   ├── Chart.yaml
    │   ├── values.yaml
    │   └── templates/
    │       ├── secret.yaml      # Database credentials
    │       ├── pvc.yaml         # Data persistence
    │       ├── serviceaccount.yaml
    │       ├── deployment.yaml  # MySQL database
    │       └── service.yaml     # Internal access
    └── wordpress/               # WordPress subchart
        ├── Chart.yaml
        ├── values.yaml
        └── templates/
            ├── configmap.yaml   # WordPress configuration
            ├── pvc.yaml         # Uploads persistence
            ├── serviceaccount.yaml
            ├── deployment.yaml  # WordPress application
            ├── service.yaml     # Internal access
            └── ingress.yaml     # External access
```

## ⚙️ Configuration Examples

### Environment-Specific Values

The example includes three pre-configured environments:

#### Development Environment

```yaml
global:
  domain: wordpress.dev.local
mysql:
  storage: 5Gi
wordpress:
  replicas: 1
  ingress:
    tls: false  # HTTP only for local development
```

#### Production Environment

```yaml
global:
  domain: wordpress.example.com
mysql:
  storage: 50Gi
  resources:
    requests: { cpu: 200m, memory: 512Mi }
    limits: { cpu: 1000m, memory: 1Gi }
wordpress:
  replicas: 3
  resources:
    requests: { cpu: 200m, memory: 256Mi }
    limits: { cpu: 1000m, memory: 512Mi }
```

### Custom Configuration

Override values during deployment:

```bash
helm install wordpress ./dist/wordpress-stack \\
  --set global.domain=my-wordpress.com \\
  --set wordpress.replicas=5 \\
  --set mysql.storage=100Gi \\
  --set wordpress.image.tag=6.4-apache
```

## 🔒 Security Implementation

### MySQL Security Features

```typescript
// Non-root execution
securityContext: {
  runAsNonRoot: true,
  runAsUser: 999,     // mysql user
  runAsGroup: 999,
  fsGroup: 999,
}

// Credentials from secrets
env: [
  {
    name: 'MYSQL_ROOT_PASSWORD',
    valueFrom: {
      secretKeyRef: {
        name: 'mysql-credentials',
        key: 'mysql-root-password',
      },
    },
  },
  // ... other credentials
]
```

### WordPress Security Features

```typescript
// WordPress security configuration
const wpConfig = `
define('DISALLOW_FILE_EDIT', true);
define('DISALLOW_FILE_MODS', true);
define('FORCE_SSL_ADMIN', true);
define('WP_DEBUG', false);
`;

// Non-root execution
securityContext: {
  runAsNonRoot: true,
  runAsUser: 33,      // www-data user
  runAsGroup: 33,
  fsGroup: 33,
}
```

## 🧪 Local Testing Guide

### Using kind (Kubernetes in Docker)

1. **Create cluster:**

```bash
kind create cluster --name wordpress-test
```

2. **Install NGINX Ingress:**

```bash
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/main/deploy/static/provider/kind/deploy.yaml
```

3. **Deploy WordPress:**

```bash
npm run deploy:dev
```

4. **Access application:**

```bash
# Add to /etc/hosts
echo "127.0.0.1 wordpress.dev.local" | sudo tee -a /etc/hosts

# Open in browser
open http://wordpress.dev.local
```

### Using minikube

1. **Start minikube:**

```bash
minikube start
minikube addons enable ingress
```

2. **Deploy and access:**

```bash
npm run deploy:dev
echo "$(minikube ip) wordpress.dev.local" | sudo tee -a /etc/hosts
```

## 📊 Monitoring & Troubleshooting

### Health Checks

```bash
# Check all resources
kubectl get all -n wordpress-dev

# Check persistent volumes
kubectl get pv,pvc -n wordpress-dev

# Check secrets and configs
kubectl get secrets,configmaps -n wordpress-dev
```

### View Logs

```bash
# MySQL logs
kubectl logs -f deployment/mysql-database -n wordpress-dev

# WordPress logs
kubectl logs -f deployment/wordpress-app -n wordpress-dev
```

### Common Issues & Solutions

| Issue | Cause | Solution |
|-------|-------|----------|
| MySQL pod not starting | PVC not bound | Check storage class exists |
| WordPress can't connect | MySQL service not ready | Wait for MySQL to be ready |
| Ingress not working | No ingress controller | Install NGINX Ingress Controller |
| Permission denied | Security context issues | Check user IDs and file permissions |

## 🔄 Upgrade & Maintenance

### Upgrading the Stack

```bash
# Update configuration
npm run build && npm run generate:dev

# Upgrade deployment
helm upgrade wordpress-dev ./charts-dev/wordpress-stack -n wordpress-dev
```

### Backup Considerations

```bash
# Backup MySQL data
kubectl exec -n wordpress-dev deployment/mysql-database -- mysqldump -u root -p wordpress > backup.sql

# Backup WordPress uploads
kubectl cp wordpress-dev/wordpress-app-pod:/var/www/html/wp-content/uploads ./uploads-backup
```

## 🧹 Cleanup

```bash
# Uninstall release
helm uninstall wordpress-dev -n wordpress-dev

# Delete namespace (removes PVCs and data!)
kubectl delete namespace wordpress-dev

# Clean generated files
npm run clean
```

## 📚 Related Documentation

- [Umbrella Charts Guide](Umbrella-Charts)
- [Security Best Practices](Security-Best-Practices)
- [Multi-Environment Support](Multi-Environment-Support)
- [Storage Configuration](Storage-Configuration)

## 💡 Key Takeaways

This example demonstrates:

1. **Proper separation of concerns** with dedicated chart classes
2. **Security-first approach** with non-root containers and secrets
3. **Production-ready patterns** with persistence and resource limits
4. **Multi-environment flexibility** with environment-specific values
5. **Umbrella chart benefits** for managing complex multi-service applications

The pattern shown here can be adapted for other multi-service applications like:

- **E-commerce stacks** (frontend + backend + database + cache)
- **Microservices architectures** (API gateway + services + databases)
- **Data platforms** (ingestion + processing + storage + visualization)
- **Development environments** (application + database + monitoring + logging)
