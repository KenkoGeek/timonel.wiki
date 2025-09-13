# addIngressTLS Example

Create a simple Kubernetes Ingress resource with TLS enabled by default.

## Overview

The `addIngressTLS` method provides a simplified way to create Ingress resources with automatic TLS configuration, perfect for common use cases where you need HTTPS access to a single service.

## Basic Usage

```typescript
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel/lib/helm';

const rutter = new Rutter({
  meta: { name: 'tls-ingress-example', version: '1.0.0' },
  defaultValues: {
    app: { name: 'web-app' },
    ingress: {
      host: 'myapp.example.com',
      className: 'nginx'
    }
  }
});

// Simple TLS Ingress
rutter.addIngressTLS(
  valuesRef('app.name'),                    // name
  valuesRef('ingress.host'),                // host
  `${valuesRef('app.name')}-service`,       // serviceName
  80,                                       // servicePort
  `${valuesRef('app.name')}-tls`,          // secretName (optional)
  valuesRef('ingress.className')            // className (optional)
);
```

## With cert-manager Annotations

```typescript
// TLS Ingress with cert-manager
rutter.addIngressTLS(
  valuesRef('app.name'),
  valuesRef('ingress.host'),
  `${valuesRef('app.name')}-service`,
  80,
  undefined, // Use default secret name
  valuesRef('ingress.className'),
  {
    'cert-manager.io/cluster-issuer': 'letsencrypt-prod',
    'nginx.ingress.kubernetes.io/ssl-redirect': 'true'
  }
);
```

## Multiple Environments

```typescript
const rutter = new Rutter({
  meta: { name: 'multi-env-app', version: '1.0.0' },
  defaultValues: {
    app: { name: 'api' },
    ingress: {
      className: 'nginx'
    }
  },
  envValues: {
    dev: {
      ingress: { host: 'api-dev.example.com' }
    },
    staging: {
      ingress: { host: 'api-staging.example.com' }
    },
    prod: {
      ingress: { host: 'api.example.com' }
    }
  }
});

rutter.addIngressTLS(
  valuesRef('app.name'),
  valuesRef('ingress.host'),
  `${valuesRef('app.name')}-service`,
  8080
);
```

## Generated Resources

The method automatically creates:

- **TLS Configuration**: `tls` section with host and secret
- **Default Path**: Root path (`/`) with `Prefix` matching
- **Service Backend**: Points to specified service and port
- **Secret Name**: Defaults to `{name}-tls` if not provided

## Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `name` | string | ✅ | Resource name |
| `host` | string | ✅ | Domain host |
| `serviceName` | string | ✅ | Backend service name |
| `servicePort` | number | ✅ | Backend service port |
| `secretName` | string | ❌ | TLS secret name (default: `{name}-tls`) |
| `className` | string | ❌ | Ingress class name |
| `annotations` | Record<string, string> | ❌ | Additional annotations |

## Use Cases

- **Simple HTTPS apps**: Single service with TLS
- **cert-manager integration**: Automatic certificate provisioning
- **Multi-environment deployments**: Different hosts per environment
- **Quick prototyping**: Minimal configuration needed

## See Also

- [Ingress Example](Ingress-Example.md) - Full Ingress configuration
- [Secure Ingress TLS Example](Secure-Ingress-TLS-Example.md) - Advanced security
- [AWS ALB Example](AWS-ALB-Example.md) - AWS Load Balancer integration
