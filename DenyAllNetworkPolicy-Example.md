# DenyAllNetworkPolicy Example

Create deny-all NetworkPolicies for zero-trust networking.

## addDenyAllNetworkPolicy

Creates a NetworkPolicy that blocks all ingress and egress traffic.

```typescript
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel/lib/helm';

const rutter = new Rutter({
  meta: { name: 'deny-all-example', version: '1.0.0' },
  defaultValues: {
    app: { name: 'web-app' }
  }
});

// Deny all traffic for specific app
rutter.addDenyAllNetworkPolicy(
  'deny-all-web',
  { matchLabels: { app: valuesRef('app.name') } },
  { 'security-policy': 'deny-all' }
);

// Deny all traffic for entire namespace
rutter.addDenyAllNetworkPolicy(
  'deny-all-namespace',
  {}, // Empty selector = all pods
  { 'security-policy': 'namespace-isolation' }
);
```

## Generated YAML

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: deny-all-web
  labels:
    security-policy: deny-all
spec:
  podSelector:
    matchLabels:
      app: "{{ .Values.app.name }}"
  policyTypes:
    - Ingress
    - Egress
  ingress: []
  egress: []
```

## Parameters

- `name`: NetworkPolicy name
- `podSelector`: Pod selector (default: {} for all pods)
- `labels`: Resource labels (optional)
- `annotations`: Resource annotations (optional)

## Use Cases

- Zero-trust security baseline
- Namespace isolation
- Default deny before explicit allow
- Security compliance requirements

## Best Practices

1. Apply deny-all first, then add specific allow policies
2. Use empty podSelector `{}` for namespace-wide denial
3. Combine with specific allow policies for controlled access
4. Test thoroughly in non-production environments
