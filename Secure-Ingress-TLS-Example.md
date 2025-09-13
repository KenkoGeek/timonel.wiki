# Secure Ingress with TLS Validation Example

This example demonstrates Timonel's enhanced Ingress API with TLS validation and security
defaults, addressing the need for secure HTTP routing with environment-aware validation.

## 🔒 Security Features

- **Environment-aware TLS validation**: Production environments require TLS configuration
- **Automatic security defaults**: SSL redirect and security headers applied automatically
- **TLS certificate validation**: Validates secret names and hostname formats
- **Multi-environment support**: Different configurations for dev, staging, and production
- **Network security**: Includes NetworkPolicy for additional protection

## 📋 Prerequisites

- Kubernetes cluster with Ingress controller (NGINX, Traefik, or HAProxy)
- cert-manager for automatic certificate management (recommended)
- Valid TLS certificates or Let's Encrypt setup

## 🚀 Quick Start

### 1. Generate the Chart

```bash
# Clone the example
git clone https://github.com/KenkoGeek/timonel.git
cd timonel/examples/secure-ingress-tls

# Generate for different environments
tl synth . charts/secure-web-app-dev --set environment=development
tl synth . charts/secure-web-app-staging --set environment=staging  
tl synth . charts/secure-web-app-prod --set environment=production
```

### 2. Deploy with Helm

```bash
# Development (no TLS required)
helm install secure-web-app-dev charts/secure-web-app-dev \
  --set ingress.hostname=dev.example.com \
  --set environment=development

# Production (TLS required)
helm install secure-web-app-prod charts/secure-web-app-prod \
  --set ingress.hostname=secure.example.com \
  --set ingress.tls.secretName=secure-example-tls \
  --set environment=production
```

## 💻 Code Example

### Basic Secure Ingress

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'secure-app', version: '0.1.0' },
  defaultValues: {
    image: { repository: 'nginx', tag: '1.27' },
    environment: 'production'
  }
});

// Production Ingress with mandatory TLS
rutter.addSecureIngress({
  name: 'secure-web-ingress',
  environment: 'production',
  ingressClassName: 'nginx',
  tls: [{
    hosts: ['secure.example.com'],
    secretName: 'secure-example-tls'
  }],
  forceSSLRedirect: true,
  rules: [{
    host: 'secure.example.com',
    http: {
      paths: [{
        path: '/',
        pathType: 'Prefix',
        backend: {
          service: { name: 'web-service', port: { number: 80 } }
        }
      }]
    }
  }],
  annotations: {
    'cert-manager.io/cluster-issuer': 'letsencrypt-prod'
  }
});
```

### Environment-Specific Configuration

```typescript
// Development - No TLS required
rutter.addSecureIngress({
  name: 'dev-ingress',
  environment: 'development',
  rules: [/* ... */]
});

// Staging - TLS recommended
rutter.addSecureIngress({
  name: 'staging-ingress', 
  environment: 'staging',
  tls: [{ hosts: ['staging.example.com'], secretName: 'staging-tls' }],
  rules: [/* ... */]
});

// Production - TLS mandatory
rutter.addSecureIngress({
  name: 'prod-ingress',
  environment: 'production', // TLS required!
  tls: [{ hosts: ['prod.example.com'], secretName: 'prod-tls' }],
  rules: [/* ... */]
});
```

## 🛡️ Security Validations

### TLS Requirements

The `addSecureIngress` method enforces security based on environment:

| Environment | TLS Required | SSL Redirect | Security Headers |
|-------------|--------------|--------------|------------------|
| development | ❌ Optional   | ❌ No        | ❌ No            |
| staging     | ⚠️ Recommended | ✅ Yes       | ⚠️ Basic         |
| production  | ✅ **Mandatory** | ✅ Yes       | ✅ **Full**      |

### Validation Rules

1. **Secret Name Validation**: Must follow RFC 1123 DNS subdomain format
2. **Hostname Validation**: Supports standard DNS names and wildcards (`*.example.com`)
3. **TLS Host Matching**: Warns if Ingress hosts aren't covered by TLS configuration
4. **Certificate Requirements**: TLS secrets must contain `tls.crt` and `tls.key`

### Error Examples

```typescript
// ❌ This will throw an error
rutter.addSecureIngress({
  name: 'insecure-prod',
  environment: 'production',
  // Missing TLS configuration
  rules: [/* ... */]
});
// Error: TLS configuration is required for production Ingress resources

// ❌ Invalid secret name
rutter.addSecureIngress({
  name: 'invalid-secret',
  tls: [{
    hosts: ['example.com'],
    secretName: 'Invalid_Secret_Name'  // Invalid characters
  }],
  rules: [/* ... */]
});
// Error: Invalid TLS secret name "Invalid_Secret_Name"
```

## 🔧 Generated Security Features

### Automatic SSL Redirect

When TLS is configured, the following annotations are automatically added:

```yaml
annotations:
  nginx.ingress.kubernetes.io/ssl-redirect: "true"
  nginx.ingress.kubernetes.io/force-ssl-redirect: "true"
  traefik.ingress.kubernetes.io/redirect-entry-point: "https"
  haproxy.org/ssl-redirect: "true"
```

### Security Headers (Production)

For production environments, security headers are automatically applied:

```yaml
annotations:
  nginx.ingress.kubernetes.io/configuration-snippet: |
    more_set_headers "X-Frame-Options: DENY";
    more_set_headers "X-Content-Type-Options: nosniff";
    more_set_headers "X-XSS-Protection: 1; mode=block";
    more_set_headers "Referrer-Policy: strict-origin-when-cross-origin";
```

## 🌐 Multi-Controller Support

The security defaults work with popular Ingress controllers:

- **NGINX Ingress Controller** - Full support for all features
- **Traefik** - SSL redirect and basic security headers
- **HAProxy Ingress** - SSL redirect support
- **AWS Load Balancer Controller** - Compatible with ALB annotations

## 📊 Complete Example Output

### Generated Ingress Resource

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: secure-web-ingress
  annotations:
    cert-manager.io/cluster-issuer: letsencrypt-prod
    nginx.ingress.kubernetes.io/ssl-redirect: "true"
    nginx.ingress.kubernetes.io/force-ssl-redirect: "true"
    nginx.ingress.kubernetes.io/configuration-snippet: |
      more_set_headers "X-Frame-Options: DENY";
      more_set_headers "X-Content-Type-Options: nosniff";
      more_set_headers "X-XSS-Protection: 1; mode=block";
      more_set_headers "Referrer-Policy: strict-origin-when-cross-origin";
spec:
  ingressClassName: nginx
  tls:
    - hosts:
        - secure.example.com
      secretName: secure-example-tls
  rules:
    - host: secure.example.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: web-service
                port:
                  number: 80
```

## 🔄 Migration from Legacy Ingress

### Before (Legacy)

```typescript
rutter.addIngress({
  name: 'web-ingress',
  tls: [{ hosts: ['example.com'], secretName: 'example-tls' }],
  rules: [/* ... */]
});
```

### After (Secure)

```typescript
rutter.addSecureIngress({
  name: 'web-ingress',
  environment: 'production',  // Enables validation
  tls: [{ hosts: ['example.com'], secretName: 'example-tls' }],
  forceSSLRedirect: true,     // Automatic security
  rules: [/* ... */]
});
```

## 🏆 Best Practices

1. **Always specify environment** for proper validation
2. **Use cert-manager** for automatic certificate management
3. **Include NetworkPolicies** for additional security
4. **Test in staging** before production deployment
5. **Monitor certificate expiration** with appropriate tooling
6. **Use wildcard certificates** for multiple subdomains when appropriate

## 🔗 Related Examples

- **[Network Security](Network-Security)** - NetworkPolicy patterns
- **[AWS ALB Example](AWS-ALB-Example)** - AWS Load Balancer integration
- **[Basic Ingress Example](Ingress-Example)** - Simple HTTP routing

## 📚 Additional Resources

- [Kubernetes Ingress TLS Documentation](https://kubernetes.io/docs/concepts/services-networking/ingress/#tls)
- [NGINX Ingress Controller](https://kubernetes.github.io/ingress-nginx/)
- [cert-manager Documentation](https://cert-manager.io/)
- [Let's Encrypt](https://letsencrypt.org/)

---

**💡 Pro Tip**: Use `tl init secure-app --template secure-ingress` to scaffold this pattern instantly!
