# AllowFromPodsNetworkPolicy Example

Create NetworkPolicies that allow traffic from specific pods.

## addAllowFromPodsNetworkPolicy

Creates a NetworkPolicy allowing ingress traffic from specific pods.

```typescript
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel/lib/helm';

const rutter = new Rutter({
  meta: { name: 'allow-pods-example', version: '1.0.0' },
  defaultValues: {
    app: { name: 'backend' }
  }
});

// Allow frontend to access backend
rutter.addAllowFromPodsNetworkPolicy(
  'allow-frontend-to-backend',
  { matchLabels: { app: valuesRef('app.name') } }, // Target: backend pods
  { matchLabels: { tier: 'frontend' } },           // Source: frontend pods
  [{ port: 8080, protocol: 'TCP' }],               // Allowed ports
  { 'network-policy': 'allow-frontend' }
);

// Allow API gateway to access services
rutter.addAllowFromPodsNetworkPolicy(
  'allow-api-gateway',
  { matchLabels: { type: 'service' } },
  { matchLabels: { app: 'api-gateway' } },
  [
    { port: 80, protocol: 'TCP' },
    { port: 443, protocol: 'TCP' }
  ]
);
```

## Generated YAML

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-frontend-to-backend
  labels:
    network-policy: allow-frontend
spec:
  podSelector:
    matchLabels:
      app: "{{ .Values.app.name }}"
  policyTypes:
    - Ingress
  ingress:
    - ports:
        - port: 8080
          protocol: TCP
      from:
        - podSelector:
            matchLabels:
              tier: frontend
```

## Parameters

- `name`: NetworkPolicy name
- `podSelector`: Target pods to receive traffic
- `fromPodSelector`: Source pods allowed to send traffic
- `ports`: Allowed ports and protocols (optional)
- `labels`: Resource labels (optional)
- `annotations`: Resource annotations (optional)

## Use Cases

- Frontend to backend communication
- API gateway to microservices
- Load balancer to application pods
- Service mesh sidecar communication

## Best Practices

1. Use specific label selectors for precise targeting
2. Limit ports to only what's necessary
3. Combine with deny-all policies for defense in depth
4. Document the communication flow in labels/annotations
