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

- **Node.js**: 20 or higher
- **npm/yarn/pnpm**: Any recent version
- **Helm**: 3.x (optional, for validation and deployment)
- **TypeScript**: 5.x (included as dependency)

### How do I install Timonel?

```bash
# Global installation (recommended)
npm install -g timonel

# Local installation
npm install timonel
```

### Can I use Timonel without installing globally?

Yes, you can use npx:

```bash
tl init my-app
tl synth . ./dist
```

However, global installation is recommended for better performance.

## Usage Questions

### How do I create my first chart?

```bash
# Initialize new chart
tl init my-app

# Generate Helm chart
tl synth charts/my-app charts/my-app-dist

# Deploy with Helm
helm install my-app charts/my-app-dist
```

### How do I add environment-specific configurations?

```typescript
const rutter = new Rutter({
  meta: { name: 'my-app', version: '0.1.0' },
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

### How do I reference values in templates?

```typescript
import { valuesRef } from 'timonel';

// Basic reference
const image = valuesRef('image.repository'); // → {{ .Values.image.repository }}

// With type conversion
const replicas = Number(valuesRef('replicas')); // → {{ .Values.replicas }}

// Nested reference
const dbHost = valuesRef('database.host'); // → {{ .Values.database.host }}
```

### How do I create umbrella charts?

```bash
# Initialize umbrella chart
tl umbrella init my-stack

# Add subcharts
tl umbrella add database
tl umbrella add api
tl umbrella add frontend

# Generate umbrella chart
tl umbrella synth ./dist
```

## Technical Questions

### Can I use existing Helm charts with Timonel?

Timonel generates standard Helm charts that are fully compatible with the Helm ecosystem. You can:

- Use generated charts with `helm install/upgrade`
- Include them as dependencies in other Helm charts
- Store them in Helm repositories
- Use with ArgoCD, Flux, and other GitOps tools

### How do I handle secrets?

```typescript
// Create Kubernetes Secret
rutter.addSecret({
  name: 'app-secrets',
  data: {
    'database-password': valuesRef('database.password'),
    'api-key': valuesRef('external.apiKey')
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

**Important**: Never hardcode secrets in values files. Use external secret management systems in production.

### How do I add custom Kubernetes resources?

```typescript
// Use addCustomResource for any Kubernetes resource
rutter.addCustomResource({
  apiVersion: 'networking.istio.io/v1beta1',
  kind: 'VirtualService',
  metadata: { name: 'my-app-vs' },
  spec: {
    http: [{
      route: [{ destination: { host: 'my-app' } }]
    }]
  }
});
```

### Can I use Timonel with CI/CD?

Yes, Timonel works great in CI/CD pipelines:

```bash
# Validate charts
tl validate .

# Generate charts
tl synth . ./dist

# Lint with Helm
helm lint ./dist

# Deploy
helm upgrade --install my-app ./dist -f ./dist/values-prod.yaml
```

## Troubleshooting

### Why am I getting "command not found: tl"?

This usually means Timonel isn't installed globally or isn't in your PATH:

```bash
# Check if installed globally
npm list -g timonel

# Install globally if missing
npm install -g timonel

# Check PATH
echo $PATH
npm config get prefix
```

### Why are my templates generating incorrectly?

Common issues:

1. **Missing values**: Ensure all referenced values exist in `defaultValues`
2. **Type mismatches**: Use `Number()` for numeric values, `Boolean()` for booleans
3. **Incorrect references**: Check `valuesRef()` paths match your values structure

### How do I debug generated templates?

```bash
# View generated templates
helm template test ./dist

# Debug with values
helm template test ./dist -f ./dist/values-dev.yaml --debug

# Validate syntax
helm lint ./dist
```

### Why is my chart failing to deploy?

1. **Check resource limits**: Ensure pods have resource requests/limits
2. **Verify image availability**: Check image repository and tags
3. **Review service selectors**: Ensure services match deployment labels
4. **Check namespace**: Verify target namespace exists

## Best Practices

### How should I structure my charts?

```text
my-project/
├── charts/
│   ├── api/
│   │   └── chart.ts
│   ├── frontend/
│   │   └── chart.ts
│   └── database/
│       └── chart.ts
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

// ❌ Bad: Environment logic in code
if (process.env.NODE_ENV === 'production') {
  rutter.addHorizontalPodAutoscaler(/* ... */);
}
```

## Migration Questions

### How do I migrate from traditional Helm charts?

1. **Analyze existing chart structure**
2. **Convert Chart.yaml to Rutter meta**
3. **Convert values.yaml to defaultValues**
4. **Convert templates to rutter.add*() calls**
5. **Test generated output**

See **[Migration Guides](Migration-Guides)** for detailed instructions.

### Can I gradually migrate to Timonel?

Yes, you can:

1. **Start with new charts**: Use Timonel for new services
2. **Migrate incrementally**: Convert one chart at a time
3. **Keep existing charts**: Timonel charts work alongside traditional Helm charts
4. **Use umbrella charts**: Combine Timonel and traditional charts

## Performance Questions

### How fast is chart generation?

Timonel is optimized for fast generation:

- **Small charts**: < 1 second
- **Medium charts**: 1-3 seconds
- **Large umbrella charts**: 3-10 seconds

Performance depends on chart complexity and system resources.

### Can I optimize generation speed?

```bash
# Use specific paths instead of wildcards
tl synth ./chart.ts ./dist

# Exclude unnecessary files
echo "node_modules/" >> .gitignore
echo "dist/" >> .gitignore

# Increase Node.js memory for large charts
export NODE_OPTIONS="--max-old-space-size=4096"
```

## Community & Support

### Where can I get help?

- **Documentation**: [Timonel Wiki](https://github.com/KenkoGeek/timonel/wiki)
- **Issues**: [GitHub Issues](https://github.com/KenkoGeek/timonel/issues)
- **Discussions**: [GitHub Discussions](https://github.com/KenkoGeek/timonel/discussions)
- **Examples**: [Examples Directory](https://github.com/KenkoGeek/timonel/tree/main/examples)

### How can I contribute?

1. **Report bugs**: Create GitHub issues
2. **Suggest features**: Start discussions
3. **Submit PRs**: Follow contribution guidelines
4. **Improve docs**: Help with documentation
5. **Share examples**: Contribute real-world examples

### Is Timonel production-ready?

Yes, Timonel is used in production environments. It generates standard Helm charts that are fully compatible with the Helm ecosystem and follows Kubernetes best practices.

## Next Steps

- **[Quick Start](Quick-Start)** - Get started in 5 minutes
- **[Basic Examples](Basic-Examples)** - See practical examples
- **[Best Practices](Best-Practices)** - Learn production patterns
- **[Common Issues](Common-Issues)** - Troubleshoot problems