# Network Security

Implement Zero Trust network security with NetworkPolicies in Kubernetes.

## Basic NetworkPolicy Example

### addNetworkPolicy

Creates a general NetworkPolicy with custom ingress/egress rules.

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'network-policy-example', version: '1.0.0' }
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

**Parameters**:

- `name`: NetworkPolicy name
- `podSelector`: Pods to apply policy to
- `policyTypes`: Array of 'Ingress' and/or 'Egress'
- `ingress`: Ingress rules (optional)
- `egress`: Egress rules (optional)

## Zero Trust Approach

Start with deny-all policies and explicitly allow required traffic:

```typescript
// 1. Deny all traffic by default
rutter.addDenyAllNetworkPolicy('default-deny-all');

// 2. Allow specific communication
rutter.addAllowFromPodsNetworkPolicy({
  name: 'allow-frontend-to-backend',
  targetPodSelector: { app: 'backend' },
  sourcePodSelector: { app: 'frontend' },
  ports: [{ protocol: 'TCP', port: 8080 }],
});
```

## Basic NetworkPolicies

### Deny All Policies

```typescript
// Deny all ingress and egress
rutter.addDenyAllNetworkPolicy('default-deny-all');

// Deny only ingress
rutter.addDenyAllIngressNetworkPolicy('deny-all-ingress');

// Deny only egress
rutter.addDenyAllEgressNetworkPolicy('deny-all-egress');
```

### Allow Specific Traffic

```typescript
// Allow traffic between specific pods
rutter.addAllowFromPodsNetworkPolicy({
  name: 'frontend-to-api',
  targetPodSelector: { app: 'api' },
  sourcePodSelector: { app: 'frontend' },
  ports: [{ protocol: 'TCP', port: 8080 }],
});

// Allow traffic from specific namespace
rutter.addAllowFromNamespaceNetworkPolicy({
  name: 'allow-monitoring',
  targetPodSelector: { app: 'backend' },
  sourceNamespaceSelector: { name: 'monitoring' },
  ports: [{ protocol: 'TCP', port: 9090 }],
});
```

## Multi-Tier Architecture

### Web Tier

```typescript
rutter.addNetworkPolicy({
  name: 'web-tier-policy',
  podSelector: { matchLabels: { tier: 'web' } },
  policyTypes: ['Ingress', 'Egress'],
  ingress: [{
    ports: [
      { protocol: 'TCP', port: 80 },
      { protocol: 'TCP', port: 443 },
    ],
  }],
  egress: [
    // Allow access to app tier
    {
      to: [{ podSelector: { matchLabels: { tier: 'app' } } }],
      ports: [{ protocol: 'TCP', port: 8080 }],
    },
    // Allow DNS resolution
    {
      to: [{ namespaceSelector: { matchLabels: { name: 'kube-system' } } }],
      ports: [
        { protocol: 'UDP', port: 53 },
        { protocol: 'TCP', port: 53 },
      ],
    },
  ],
});
```

### Application Tier

```typescript
rutter.addNetworkPolicy({
  name: 'app-tier-policy',
  podSelector: { matchLabels: { tier: 'app' } },
  policyTypes: ['Ingress', 'Egress'],
  ingress: [{
    from: [{ podSelector: { matchLabels: { tier: 'web' } } }],
    ports: [{ protocol: 'TCP', port: 8080 }],
  }],
  egress: [
    // Database access
    {
      to: [{ podSelector: { matchLabels: { tier: 'database' } } }],
      ports: [{ protocol: 'TCP', port: 5432 }],
    },
    // External APIs (restricted CIDR)
    {
      to: [{
        ipBlock: {
          cidr: '0.0.0.0/0',
          except: ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16'],
        },
      }],
      ports: [{ protocol: 'TCP', port: 443 }],
    },
  ],
});
```

### Database Tier

```typescript
rutter.addNetworkPolicy({
  name: 'database-tier-policy',
  podSelector: { matchLabels: { tier: 'database' } },
  policyTypes: ['Ingress', 'Egress'],
  ingress: [{
    from: [{ podSelector: { matchLabels: { tier: 'app' } } }],
    ports: [{ protocol: 'TCP', port: 5432 }],
  }],
  egress: [
    // Only DNS resolution
    {
      to: [{ namespaceSelector: { matchLabels: { name: 'kube-system' } } }],
      ports: [
        { protocol: 'UDP', port: 53 },
        { protocol: 'TCP', port: 53 },
      ],
    },
  ],
});
```

## Cross-Namespace Communication

```typescript
// Allow monitoring namespace access
rutter.addNetworkPolicy({
  name: 'allow-monitoring-access',
  podSelector: { matchLabels: { app: 'backend' } },
  policyTypes: ['Ingress'],
  ingress: [{
    from: [{
      namespaceSelector: { matchLabels: { name: 'monitoring' } },
      podSelector: { matchLabels: { app: 'prometheus' } },
    }],
    ports: [{ protocol: 'TCP', port: 9090 }],
  }],
});

// Allow access to shared services
rutter.addNetworkPolicy({
  name: 'allow-shared-services',
  podSelector: { matchLabels: { app: 'backend' } },
  policyTypes: ['Egress'],
  egress: [{
    to: [{
      namespaceSelector: { matchLabels: { name: 'shared-services' } },
      podSelector: { matchLabels: { app: 'redis' } },
    }],
    ports: [{ protocol: 'TCP', port: 6379 }],
  }],
});
```

## Security Best Practices

### 1. Always Include DNS

```typescript
const dnsEgressRule = {
  to: [{ namespaceSelector: { matchLabels: { name: 'kube-system' } } }],
  ports: [
    { protocol: 'UDP', port: 53 },
    { protocol: 'TCP', port: 53 },
  ],
};
```

### 2. Restrict External Access

```typescript
// Only allow specific external services
rutter.addNetworkPolicy({
  name: 'external-api-access',
  podSelector: { matchLabels: { app: 'backend' } },
  policyTypes: ['Egress'],
  egress: [{
    to: [{
      ipBlock: { cidr: '203.0.113.0/24' }, // Specific service
    }],
    ports: [{ protocol: 'TCP', port: 443 }],
  }],
});
```

### 3. Separate Policies by Concern

```typescript
// Separate ingress and egress for clarity
rutter.addNetworkPolicy({
  name: 'app-ingress-policy',
  podSelector: { matchLabels: { app: 'backend' } },
  policyTypes: ['Ingress'],
  ingress: [/* ingress rules */],
});

rutter.addNetworkPolicy({
  name: 'app-egress-policy',
  podSelector: { matchLabels: { app: 'backend' } },
  policyTypes: ['Egress'],
  egress: [/* egress rules */],
});
```

## Testing NetworkPolicies

### Verification Commands

```bash
# Test connectivity between pods
kubectl exec -it frontend-pod -- curl backend-service:8080

# Check policy application
kubectl describe networkpolicy -n default

# Monitor network traffic
kubectl logs -f -n kube-system -l app=calico-node
```

## Next Steps

- **[Kubernetes Resources](Kubernetes-Resources)** - Basic resource types
- **[Multi-Cloud Support](AWS-Integration)** - Cloud-specific security
- **[Examples](Examples)** - Complete security implementations
