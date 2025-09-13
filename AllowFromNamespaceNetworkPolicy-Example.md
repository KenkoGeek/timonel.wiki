# AllowFromNamespaceNetworkPolicy Example

Create NetworkPolicies that allow traffic from specific namespaces.

## addAllowFromNamespaceNetworkPolicy

Creates a NetworkPolicy allowing ingress traffic from specific namespaces.

```typescript
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel/lib/helm';

const rutter = new Rutter({
  meta: { name: 'allow-namespace-example', version: '1.0.0' },
  defaultValues: {
    app: { name: 'web-app' }
  }
});

// Allow monitoring namespace to scrape metrics
rutter.addAllowFromNamespaceNetworkPolicy(
  'allow-monitoring',
  { matchLabels: { app: valuesRef('app.name') } },     // Target pods
  { matchLabels: { name: 'monitoring' } },             // Source namespace
  [{ port: 9090, protocol: 'TCP' }],                   // Metrics port
  { 'network-policy': 'allow-monitoring' }
);

// Allow ingress-nginx namespace to access services
rutter.addAllowFromNamespaceNetworkPolicy(
  'allow-ingress-controller',
  { matchLabels: { type: 'web-service' } },
  { matchLabels: { name: 'ingress-nginx' } },
  [
    { port: 80, protocol: 'TCP' },
    { port: 443, protocol: 'TCP' }
  ]
);

// Allow kube-system namespace for system services
rutter.addAllowFromNamespaceNetworkPolicy(
  'allow-system-access',
  {},  // All pods in current namespace
  { matchLabels: { name: 'kube-system' } },
  [{ port: 10250, protocol: 'TCP' }]  // Kubelet port
);
```

## Generated YAML

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-monitoring
  labels:
    network-policy: allow-monitoring
spec:
  podSelector:
    matchLabels:
      app: "{{ .Values.app.name }}"
  policyTypes:
    - Ingress
  ingress:
    - ports:
        - port: 9090
          protocol: TCP
      from:
        - namespaceSelector:
            matchLabels:
              name: monitoring
```

## Parameters

- `name`: NetworkPolicy name
- `podSelector`: Target pods to receive traffic
- `fromNamespaceSelector`: Source namespace selector
- `ports`: Allowed ports and protocols (optional)
- `labels`: Resource labels (optional)
- `annotations`: Resource annotations (optional)

## Use Cases

- Monitoring systems accessing application metrics
- Ingress controllers accessing services
- System namespaces accessing workloads
- Cross-namespace service communication

## Common Namespace Patterns

```typescript
// Monitoring access
{ matchLabels: { name: 'monitoring' } }
{ matchLabels: { name: 'prometheus' } }

// Ingress access
{ matchLabels: { name: 'ingress-nginx' } }
{ matchLabels: { name: 'istio-system' } }

// System access
{ matchLabels: { name: 'kube-system' } }
{ matchLabels: { name: 'kube-public' } }
```

## Best Practices

1. Use namespace labels for clear identification
2. Limit ports to specific service requirements
3. Document cross-namespace dependencies
4. Regular audit of namespace access patterns
