# RBAC Complete Example

Complete Role-Based Access Control setup using Timonel's RBAC helpers.

## Complete RBAC Setup

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'rbac-demo', version: '1.0.0' }
});

// === SERVICE ACCOUNTS ===

// Application service account
rutter.addServiceAccount({
  name: 'app-service-account',
  annotations: {
    'description': 'Service account for application pods'
  }
});

// Monitoring service account  
rutter.addServiceAccount({
  name: 'monitoring-service-account',
  annotations: {
    'description': 'Service account for monitoring components'
  }
});

// === NAMESPACE-LEVEL PERMISSIONS ===

// Role for reading pods and deployments
rutter.addRole({
  name: 'pod-reader',
  rules: [
    {
      apiGroups: [''],
      resources: ['pods', 'pods/log'],
      verbs: ['get', 'list', 'watch']
    },
    {
      apiGroups: ['apps'],
      resources: ['deployments'],
      verbs: ['get', 'list']
    }
  ]
});

// Bind role to application service account
rutter.addRoleBinding({
  name: 'pod-reader-binding',
  roleRef: {
    apiGroup: 'rbac.authorization.k8s.io',
    kind: 'Role',
    name: 'pod-reader'
  },
  subjects: [
    {
      kind: 'ServiceAccount',
      name: 'app-service-account',
      namespace: '{{ .Release.Namespace }}'
    }
  ]
});

// === CLUSTER-LEVEL PERMISSIONS ===

// ClusterRole for reading nodes and metrics
rutter.addClusterRole({
  name: 'node-reader',
  rules: [
    {
      apiGroups: [''],
      resources: ['nodes', 'nodes/status'],
      verbs: ['get', 'list', 'watch']
    },
    {
      apiGroups: ['metrics.k8s.io'],
      resources: ['nodes', 'pods'],
      verbs: ['get', 'list']
    }
  ]
});

// Bind cluster role to monitoring service account
rutter.addClusterRoleBinding({
  name: 'node-reader-binding',
  roleRef: {
    apiGroup: 'rbac.authorization.k8s.io',
    kind: 'ClusterRole',
    name: 'node-reader'
  },
  subjects: [
    {
      kind: 'ServiceAccount',
      name: 'monitoring-service-account',
      namespace: '{{ .Release.Namespace }}'
    }
  ]
});
```

## Test Results ✅

**All RBAC helpers work perfectly:**

```bash
# Deploy RBAC setup
helm install rbac-test charts/rbac-demo -n rbac-test --create-namespace

# Test namespace-level permissions
kubectl auth can-i get pods --as=system:serviceaccount:rbac-test:app-service-account -n rbac-test
# Result: yes

kubectl auth can-i delete pods --as=system:serviceaccount:rbac-test:app-service-account -n rbac-test  
# Result: no (not granted)

# Test cluster-level permissions
kubectl auth can-i get nodes --as=system:serviceaccount:rbac-test:monitoring-service-account
# Result: yes

kubectl auth can-i get secrets --as=system:serviceaccount:rbac-test:monitoring-service-account -n rbac-test
# Result: no (not granted)
```

## Generated YAML

### ServiceAccount

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: app-service-account
  annotations:
    description: Service account for application pods
```

### Role (Namespace-scoped)

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: pod-reader
rules:
  - apiGroups: [""]
    resources: ["pods", "pods/log"]
    verbs: ["get", "list", "watch"]
  - apiGroups: ["apps"]
    resources: ["deployments"]
    verbs: ["get", "list"]
```

### RoleBinding

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: pod-reader-binding
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: Role
  name: pod-reader
subjects:
  - kind: ServiceAccount
    name: app-service-account
    namespace: "rbac-test"
```

### ClusterRole (Cluster-scoped)

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: node-reader
rules:
  - apiGroups: [""]
    resources: ["nodes", "nodes/status"]
    verbs: ["get", "list", "watch"]
  - apiGroups: ["metrics.k8s.io"]
    resources: ["nodes", "pods"]
    verbs: ["get", "list"]
```

### ClusterRoleBinding

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: node-reader-binding
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: node-reader
subjects:
  - kind: ServiceAccount
    name: monitoring-service-account
    namespace: "rbac-test"
```

## Common RBAC Patterns

### Read-Only Application Access

```typescript
rutter.addRole({
  name: 'app-reader',
  rules: [
    {
      apiGroups: [''],
      resources: ['configmaps', 'secrets'],
      verbs: ['get', 'list']
    },
    {
      apiGroups: ['apps'],
      resources: ['deployments', 'replicasets'],
      verbs: ['get', 'list', 'watch']
    }
  ]
});
```

### Monitoring Access

```typescript
rutter.addClusterRole({
  name: 'monitoring-reader',
  rules: [
    {
      apiGroups: [''],
      resources: ['nodes', 'pods', 'services', 'endpoints'],
      verbs: ['get', 'list', 'watch']
    },
    {
      apiGroups: ['apps'],
      resources: ['deployments', 'daemonsets', 'statefulsets'],
      verbs: ['get', 'list', 'watch']
    },
    {
      apiGroups: ['metrics.k8s.io'],
      resources: ['*'],
      verbs: ['get', 'list']
    }
  ]
});
```

### CI/CD Deployment Access

```typescript
rutter.addRole({
  name: 'deployer',
  rules: [
    {
      apiGroups: ['apps'],
      resources: ['deployments'],
      verbs: ['get', 'list', 'create', 'update', 'patch']
    },
    {
      apiGroups: [''],
      resources: ['services', 'configmaps'],
      verbs: ['get', 'list', 'create', 'update', 'patch']
    }
  ]
});
```

## Security Best Practices

### Principle of Least Privilege

```typescript
// ✅ Good - specific resources and verbs
rutter.addRole({
  name: 'config-reader',
  rules: [
    {
      apiGroups: [''],
      resources: ['configmaps'],
      resourceNames: ['app-config'], // Specific resource
      verbs: ['get']                 // Minimal verbs
    }
  ]
});

// ❌ Bad - overly broad permissions
rutter.addRole({
  name: 'admin-like',
  rules: [
    {
      apiGroups: ['*'],
      resources: ['*'],
      verbs: ['*']
    }
  ]
});
```

### Namespace Isolation

```typescript
// Use RoleBinding for namespace-scoped permissions
rutter.addRoleBinding({
  name: 'app-access',
  roleRef: { kind: 'Role', name: 'app-reader' },
  subjects: [
    {
      kind: 'ServiceAccount',
      name: 'app-sa',
      namespace: '{{ .Release.Namespace }}' // Scoped to release namespace
    }
  ]
});
```

## Troubleshooting RBAC

### Check Permissions

```bash
# Test specific permission
kubectl auth can-i <verb> <resource> --as=system:serviceaccount:<namespace>:<sa-name>

# Examples
kubectl auth can-i get pods --as=system:serviceaccount:default:my-sa
kubectl auth can-i create deployments --as=system:serviceaccount:default:my-sa -n my-namespace
```

### Debug Permission Denials

```bash
# Check role bindings for a service account
kubectl get rolebindings,clusterrolebindings --all-namespaces -o wide | grep my-sa

# Describe role to see rules
kubectl describe role my-role -n my-namespace
kubectl describe clusterrole my-cluster-role

# Check service account exists
kubectl get serviceaccount my-sa -n my-namespace
```

### Common Issues

1. **Wrong namespace** - RoleBinding must be in same namespace as ServiceAccount
2. **Missing apiGroups** - Core resources use `apiGroups: ['']`
3. **Incorrect resource names** - Use plural forms (`pods`, not `pod`)
4. **Missing verbs** - Include all needed verbs (`get`, `list`, `watch`)

## Related Examples

- [ServiceAccount Example](ServiceAccount-Example) - Basic service account setup
- [AWS IRSA Example](AWS-IRSA-Example) - AWS IAM integration
- [Deployment Example](Deployment-Example) - Use service accounts in pods
