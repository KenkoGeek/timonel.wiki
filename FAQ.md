# FAQ

Frequently asked questions about Timonel.

## General Questions

### What is Timonel?

Timonel is a TypeScript library that allows you to programmatically generate Helm charts using cdk8s. It provides type-safe APIs for creating Kubernetes resources and supports multi-environment configurations, umbrella charts, and cloud-specific integrations.

### Why use Timonel instead of traditional Helm charts?

- **Type Safety**: Full TypeScript support with compile-time validation
- **Code Reuse**: Share logic between charts using functions and classes
- **Multi-Environment**: Automatic generation of environment-specific values files
- **Cloud Integration**: Built-in support for AWS, Azure, and GCP resources
- **Umbrella Charts**: Easy management of complex multi-service deployments

### How does Timonel compare to other tools?

| Feature | Timonel | Helm | Kustomize | CDK8s |
|---------|---------|------|-----------|-------|
| Type Safety | ✅ | ❌ | ❌ | ✅ |
| Helm Compatible | ✅ | ✅ | ❌ | ❌ |
| Multi-Environment | ✅ | Manual | ✅ | Manual |
| Cloud Integration | ✅ | Manual | Manual | Manual |
| Learning Curve | Medium | Low | Medium | High |

## Installation & Setup

### What are the system requirements?

- **Node.js**: 18 or higher
- **npm/yarn/pnpm**: Any recent version
- **TypeScript**: For development (installed automatically)
- **Helm**: 3.x (optional, for deployment)

### How do I install Timonel?

```bash
# Install in your project (works with npm, yarn, or pnpm)
pnpm add timonel

# Install TypeScript dependencies
pnpm add -D typescript @types/node

# Install cdk8s dependencies
pnpm add cdk8s constructs
```

### Can I use Timonel without TypeScript knowledge?

While basic TypeScript knowledge helps, you can start with simple examples and learn as you go. The API is designed to be intuitive for developers familiar with Kubernetes.

## Usage Questions

### How do I create my first chart?

```typescript
// chart.ts
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' },
  defaultValues: {
    image: { repository: 'nginx', tag: '1.27' },
    replicas: 3
  }
});

rutter.addDeployment({
  name: 'web-app',
  image: 'nginx:1.27',
  replicas: 3,
  containerPort: 80
});

rutter.write('./charts/my-app');
```

Then run:

```bash
pnpm exec tsx chart.ts
helm install my-app ./charts/my-app
```

### How do I add environment-specific configurations?

```typescript
const rutter = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' },
  defaultValues: {
    replicas: 1,
    image: { tag: 'latest' }
  },
  envValues: {
    dev: { replicas: 1, image: { tag: 'dev' } },
    staging: { replicas: 2, image: { tag: 'staging' } },
    prod: { replicas: 5, image: { tag: 'v1.0.0' } }
  }
});
```

This generates:

- `values.yaml` (default values)
- `values-dev.yaml` (development overrides)
- `values-staging.yaml` (staging overrides)
- `values-prod.yaml` (production overrides)

### How do I reference Helm values in templates?

```typescript
// Use Helm template syntax directly
rutter.addDeployment({
  name: 'app',
  image: '{{ .Values.image.repository }}:{{ .Values.image.tag }}',
  replicas: '{{ .Values.replicas }}',
  containerPort: 80
});

// Or use template variables
rutter.addDeployment({
  name: 'app',
  image: `{{ .Values.image.repository }}:{{ .Values.image.tag }}`,
  replicas: '{{ .Values.replicas }}',
  containerPort: 80
});
```

### How do I create umbrella charts?

```typescript
import { UmbrellaRutter } from 'timonel';

const umbrella = new UmbrellaRutter({
  meta: { name: 'my-stack', version: '1.0.0' },
  subcharts: [
    { name: 'database', chart: databaseRutter },
    { name: 'api', chart: apiRutter },
    { name: 'frontend', chart: frontendRutter }
  ],
  globalValues: {
    image: { registry: 'my-registry.com' }
  }
});

umbrella.write('./charts/my-stack');
```

## Technical Questions

### Can I use existing Helm charts with Timonel?

Yes! Timonel generates standard Helm charts that are fully compatible with:

- `helm install/upgrade` commands
- Helm repositories
- ArgoCD, Flux, and other GitOps tools
- Existing Helm workflows

### How do I handle secrets?

```typescript
// Create Kubernetes Secret
rutter.addSecret({
  name: 'app-secrets',
  data: {
    'database-password': '{{ .Values.database.password | b64enc }}',
    'api-key': '{{ .Values.external.apiKey | b64enc }}'
  }
});

// Reference in deployment
rutter.addDeployment({
  name: 'app',
  env: [
    {
      name: 'DATABASE_PASSWORD',
      valueFrom: {
        secretKeyRef: { name: 'app-secrets', key: 'database-password' }
      }
    }
  ]
});
```

**Important**: Use external secret management (AWS Secrets Manager, Azure Key Vault, etc.) in production.

### How do I add custom Kubernetes resources?

Use the `addCrd()` method for any Kubernetes resource:

```typescript
// Add Istio VirtualService
rutter.addCrd({
  apiVersion: 'networking.istio.io/v1beta1',
  kind: 'VirtualService',
  metadata: { name: 'my-app-vs' },
  spec: {
    http: [{
      route: [{ destination: { host: 'my-app' } }]
    }]
  }
});

// Add Custom Resource Definition
rutter.addCrd({
  apiVersion: 'apiextensions.k8s.io/v1',
  kind: 'CustomResourceDefinition',
  metadata: { name: 'myresources.example.com' },
  spec: {
    group: 'example.com',
    versions: [{ name: 'v1', served: true, storage: true }],
    scope: 'Namespaced',
    names: { plural: 'myresources', singular: 'myresource', kind: 'MyResource' }
  }
});
```

### Can I use Timonel with CI/CD?

Yes! Example GitHub Actions workflow:

```yaml
- name: Generate Helm Charts
  run: |
    pnpm install
    pnpm exec tsx charts/my-app/chart.ts
    
- name: Deploy with Helm
  run: |
    helm upgrade --install my-app ./charts/my-app \
      -f ./charts/my-app/values-prod.yaml
```

## Troubleshooting

### Why are my templates generating incorrectly?

Common issues:

1. **Missing values**: Ensure all referenced values exist in `defaultValues`
2. **Incorrect syntax**: Use proper Helm template syntax: `{{ .Values.key }}`
3. **Type mismatches**: Remember Helm values are strings by default

### How do I debug generated templates?

```bash
# View generated templates
helm template test ./charts/my-app

# Debug with values
helm template test ./charts/my-app -f ./charts/my-app/values-dev.yaml --debug

# Validate syntax
helm lint ./charts/my-app
```

### Why is my chart failing to deploy?

1. **Check resource limits**: Ensure pods have resource requests/limits
2. **Verify image availability**: Check image repository and tags
3. **Review service selectors**: Ensure services match deployment labels
4. **Check RBAC**: Verify service accounts have necessary permissions

## Best Practices

### How should I structure my charts?

```text
my-project/
├── charts/
│   ├── api/
│   │   ├── chart.ts
│   │   └── package.json
│   ├── frontend/
│   │   ├── chart.ts
│   │   └── package.json
│   └── database/
│       ├── chart.ts
│       └── package.json
├── umbrella.ts          # Optional umbrella chart
├── package.json
└── tsconfig.json
```

### What should I include in values files?

**Do include**:

- Image repositories and tags
- Replica counts
- Resource limits
- Environment-specific configurations
- Feature flags

**Don't include**:

- Hardcoded secrets
- Environment-specific hostnames in default values
- Absolute file paths

### How do I handle different environments?

```typescript
// ✅ Good: Environment-specific values
envValues: {
  dev: {
    replicas: 1,
    resources: { requests: { memory: '128Mi' } },
    ingress: { host: 'dev.example.com' }
  },
  prod: {
    replicas: 5,
    resources: { requests: { memory: '512Mi' } },
    ingress: { host: 'example.com' },
    autoscaling: { enabled: true }
  }
}
```

## Migration Questions

### How do I migrate from traditional Helm charts?

1. **Analyze existing chart structure**
2. **Convert Chart.yaml to Rutter meta**
3. **Convert values.yaml to defaultValues**
4. **Convert templates to rutter.add*() calls**
5. **Test generated output matches original**

### Can I gradually migrate to Timonel?

Yes! You can:

1. **Start with new charts**: Use Timonel for new services
2. **Migrate incrementally**: Convert one chart at a time
3. **Keep existing charts**: Timonel charts work alongside traditional Helm charts
4. **Use umbrella charts**: Combine Timonel and traditional charts

## Performance Questions

### How fast is chart generation?

Timonel generation is very fast:

- **Small charts**: < 1 second
- **Medium charts**: 1-3 seconds
- **Large umbrella charts**: 3-10 seconds

Performance depends on chart complexity and system resources.

## Community & Support

### Where can I get help?

- **Documentation**: [Timonel Wiki](https://github.com/KenkoGeek/timonel/wiki)
- **Issues**: [GitHub Issues](https://github.com/KenkoGeek/timonel/issues)
- **Examples**: [Examples Directory](https://github.com/KenkoGeek/timonel/tree/main/examples)

### How can I contribute?

1. **Report bugs**: Create GitHub issues
2. **Suggest features**: Start discussions
3. **Submit PRs**: Follow contribution guidelines
4. **Improve docs**: Help with documentation
5. **Share examples**: Contribute real-world examples

### Is Timonel production-ready?

Yes! Timonel generates standard Helm charts that follow Kubernetes best practices and are fully compatible with the Helm ecosystem.

## Next Steps

- **[Quick Start](Quick-Start)** - Get started in 5 minutes
- **[Installation](Installation)** - Detailed setup guide
- **[Basic Examples](Basic-Examples)** - See practical examples
- **[Best Practices](Best-Practices)** - Learn production patterns
