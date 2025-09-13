# NetworkPolicy Example

Create Kubernetes NetworkPolicies for network security and traffic control.

## addNetworkPolicy

Creates a general NetworkPolicy with custom ingress/egress rules.

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'network-policy-example', version: '1.0.0' },
  defaultValues: {
    app: { name: 'web-app' }
  }
});

rutter.addNetworkPolicy({
  name: 'custom-policy',
  podSelector: { 
    matchLabels: { app: 'web' } 
  },
  policyTypes: ['Ingress', 'Egress'],
  ingress: [
    {
      ports: [{ port: 80, protocol: 'TCP' }],
      podSelector: { matchLabels: { tier: 'frontend' } }
    }
  ],
  egress: [
    {
      ports: [{ port: 5432, protocol: 'TCP' }],
      podSelector: { matchLabels: { app: 'database' } }
    }
  ]
});
```

## Generated YAML

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: custom-policy
spec:
  podSelector:
    matchLabels:
      app: web
  policyTypes:
    - Ingress
    - Egress
  ingress:
    - ports:
        - port: 80
          protocol: TCP
      from:
        - podSelector:
            matchLabels:
              tier: frontend
  egress:
    - ports:
        - port: 5432
          protocol: TCP
      to:
        - podSelector:
            matchLabels:
              app: database
```

## Parameters

- `name`: NetworkPolicy name
- `podSelector`: Pods to apply policy to
- `policyTypes`: Array of 'Ingress' and/or 'Egress'
- `ingress`: Ingress rules (optional)
- `egress`: Egress rules (optional)
- `labels`: Resource labels (optional)
- `annotations`: Resource annotations (optional)

## Use Cases

- Custom traffic control between specific pods
- Complex multi-tier application security
- Granular port and protocol restrictions
- Advanced label-based traffic routing
