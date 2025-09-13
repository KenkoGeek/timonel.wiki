# Ingress Example

Create Kubernetes Ingress resources for HTTP/HTTPS traffic routing.

## addIngress

Creates an Ingress resource for external access to services.

```typescript
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel/lib/helm';

const rutter = new Rutter({
  meta: { name: 'ingress-example', version: '1.0.0' },
  defaultValues: {
    app: { name: 'web-app' },
    ingress: {
      host: 'myapp.example.com',
      className: 'nginx',
      tls: true
    }
  }
});

// Basic HTTP Ingress
rutter.addIngress({
  name: `${valuesRef('app.name')}-ingress`,
  ingressClassName: valuesRef('ingress.className'),
  rules: [
    {
      host: valuesRef('ingress.host'),
      http: {
        paths: [
          {
            path: '/',
            pathType: 'Prefix',
            backend: {
              service: {
                name: valuesRef('app.name'),
                port: {
                  number: 80
                }
              }
            }
          }
        ]
      }
    }
  ]
});

// HTTPS Ingress with TLS
rutter.addIngress({
  name: 'secure-ingress',
  ingressClassName: 'nginx',
  annotations: {
    'nginx.ingress.kubernetes.io/ssl-redirect': 'true',
    'nginx.ingress.kubernetes.io/force-ssl-redirect': 'true',
    'cert-manager.io/cluster-issuer': 'letsencrypt-prod'
  },
  tls: [
    {
      hosts: [valuesRef('ingress.host')],
      secretName: `${valuesRef('app.name')}-tls`
    }
  ],
  rules: [
    {
      host: valuesRef('ingress.host'),
      http: {
        paths: [
          {
            path: '/',
            pathType: 'Prefix',
            backend: {
              service: {
                name: valuesRef('app.name'),
                port: {
                  number: 80
                }
              }
            }
          }
        ]
      }
    }
  ]
});

// Multi-service Ingress with path-based routing
rutter.addIngress({
  name: 'multi-service-ingress',
  ingressClassName: 'nginx',
  annotations: {
    'nginx.ingress.kubernetes.io/rewrite-target': '/$2',
    'nginx.ingress.kubernetes.io/use-regex': 'true'
  },
  rules: [
    {
      host: 'api.example.com',
      http: {
        paths: [
          {
            path: '/api/v1(/|$)(.*)',
            pathType: 'ImplementationSpecific',
            backend: {
              service: {
                name: 'api-v1-service',
                port: { number: 8080 }
              }
            }
          },
          {
            path: '/api/v2(/|$)(.*)',
            pathType: 'ImplementationSpecific',
            backend: {
              service: {
                name: 'api-v2-service',
                port: { number: 8080 }
              }
            }
          },
          {
            path: '/health',
            pathType: 'Exact',
            backend: {
              service: {
                name: 'health-service',
                port: { number: 3000 }
              }
            }
          }
        ]
      }
    }
  ]
});

// AWS ALB Ingress
rutter.addIngress({
  name: 'alb-ingress',
  ingressClassName: 'alb',
  annotations: {
    'alb.ingress.kubernetes.io/scheme': 'internet-facing',
    'alb.ingress.kubernetes.io/target-type': 'ip',
    'alb.ingress.kubernetes.io/certificate-arn': 'arn:aws:acm:us-west-2:123456789012:certificate/12345678-1234-1234-1234-123456789012',
    'alb.ingress.kubernetes.io/listen-ports': '[{"HTTP": 80}, {"HTTPS": 443}]',
    'alb.ingress.kubernetes.io/ssl-redirect': '443'
  },
  rules: [
    {
      host: 'app.example.com',
      http: {
        paths: [
          {
            path: '/',
            pathType: 'Prefix',
            backend: {
              service: {
                name: 'web-service',
                port: { number: 80 }
              }
            }
          }
        ]
      }
    }
  ]
});
```

## Generated YAML

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: "{{ .Values.app.name }}-ingress"
spec:
  ingressClassName: "{{ .Values.ingress.className }}"
  rules:
    - host: "{{ .Values.ingress.host }}"
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: "{{ .Values.app.name }}"
                port:
                  number: 80
```

## Path Types

### Exact
- Matches the URL path exactly
- Case-sensitive matching
- Use for specific endpoints

```typescript
{
  path: '/api/v1/users',
  pathType: 'Exact'
}
```

### Prefix
- Matches based on URL path prefix
- Most common path type
- Matches `/api` and `/api/anything`

```typescript
{
  path: '/api',
  pathType: 'Prefix'
}
```

### ImplementationSpecific
- Depends on ingress controller
- Allows regex and advanced patterns
- Controller-specific behavior

```typescript
{
  path: '/api/v[0-9]+/(.*)',
  pathType: 'ImplementationSpecific'
}
```

## Common Annotations

### NGINX Ingress Controller
```typescript
annotations: {
  // SSL/TLS
  'nginx.ingress.kubernetes.io/ssl-redirect': 'true',
  'nginx.ingress.kubernetes.io/force-ssl-redirect': 'true',
  
  // URL Rewriting
  'nginx.ingress.kubernetes.io/rewrite-target': '/$2',
  'nginx.ingress.kubernetes.io/use-regex': 'true',
  
  // Rate Limiting
  'nginx.ingress.kubernetes.io/rate-limit': '100',
  'nginx.ingress.kubernetes.io/rate-limit-window': '1m',
  
  // CORS
  'nginx.ingress.kubernetes.io/enable-cors': 'true',
  'nginx.ingress.kubernetes.io/cors-allow-origin': '*',
  
  // Authentication
  'nginx.ingress.kubernetes.io/auth-type': 'basic',
  'nginx.ingress.kubernetes.io/auth-secret': 'basic-auth',
  
  // Backend Protocol
  'nginx.ingress.kubernetes.io/backend-protocol': 'HTTPS',
  
  // Custom Headers
  'nginx.ingress.kubernetes.io/configuration-snippet': `
    more_set_headers "X-Frame-Options: DENY";
    more_set_headers "X-Content-Type-Options: nosniff";
  `
}
```

### AWS Load Balancer Controller
```typescript
annotations: {
  // ALB Configuration
  'alb.ingress.kubernetes.io/scheme': 'internet-facing',
  'alb.ingress.kubernetes.io/target-type': 'ip',
  'alb.ingress.kubernetes.io/load-balancer-name': 'my-alb',
  
  // SSL/TLS
  'alb.ingress.kubernetes.io/certificate-arn': 'arn:aws:acm:region:account:certificate/cert-id',
  'alb.ingress.kubernetes.io/listen-ports': '[{"HTTP": 80}, {"HTTPS": 443}]',
  'alb.ingress.kubernetes.io/ssl-redirect': '443',
  
  // Health Checks
  'alb.ingress.kubernetes.io/healthcheck-path': '/health',
  'alb.ingress.kubernetes.io/healthcheck-interval-seconds': '30',
  'alb.ingress.kubernetes.io/healthcheck-timeout-seconds': '5',
  
  // Subnets and Security Groups
  'alb.ingress.kubernetes.io/subnets': 'subnet-12345,subnet-67890',
  'alb.ingress.kubernetes.io/security-groups': 'sg-12345',
  
  // WAF
  'alb.ingress.kubernetes.io/wafv2-acl-arn': 'arn:aws:wafv2:region:account:regional/webacl/name/id'
}
```

### Cert-Manager
```typescript
annotations: {
  'cert-manager.io/cluster-issuer': 'letsencrypt-prod',
  'cert-manager.io/issuer': 'ca-issuer',
  'cert-manager.io/common-name': 'example.com',
  'cert-manager.io/subject-organizations': 'My Company',
  'cert-manager.io/duration': '2160h',  // 90 days
  'cert-manager.io/renew-before': '360h'  // 15 days
}
```

## TLS Configuration

```typescript
tls: [
  {
    hosts: ['example.com', 'www.example.com'],
    secretName: 'example-tls'
  },
  {
    hosts: ['api.example.com'],
    secretName: 'api-tls'
  }
]
```

## Parameters

- `name`: Ingress name
- `ingressClassName`: Ingress controller class (optional)
- `rules`: Routing rules array
- `tls`: TLS configuration (optional)
- `defaultBackend`: Default backend service (optional)
- `labels`: Resource labels (optional)
- `annotations`: Controller-specific annotations (optional)

## Best Practices

1. Use specific ingress classes for multi-controller setups
2. Always configure TLS for production
3. Use path-based routing for microservices
4. Set appropriate timeouts and limits
5. Configure health checks properly
6. Use cert-manager for automatic certificate management
7. Monitor ingress controller metrics
8. Test routing rules thoroughly

## Troubleshooting

```bash
# Check ingress status
kubectl get ingress

# Describe ingress for events
kubectl describe ingress my-ingress

# Check ingress controller logs
kubectl logs -n ingress-nginx deployment/ingress-nginx-controller

# Test connectivity
curl -H "Host: example.com" http://INGRESS_IP/
```
