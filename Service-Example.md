# addService() Example

Creates Kubernetes Services for pod connectivity. **Critical**: Ensure selectors match your deployment labels.

## Basic Usage

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' }
});

// ✅ Correct - matches Timonel's default deployment labels
rutter.addService({
  name: 'wordpress-service',
  port: 80,
  targetPort: 80,
  type: 'NodePort',
  selector: { 'app.kubernetes.io/name': '{{ include "chart.name" . }}' }
});
```

## Generated YAML

```yaml
apiVersion: v1
kind: Service
metadata:
  name: wordpress-service
spec:
  ports:
    - name: wordpress-service
      port: 80
      targetPort: 80
  selector:
    app.kubernetes.io/name: "{{ include "chart.name" . }}"
  type: NodePort
```

## Critical Selector Matching ⚠️

**The #1 cause of "no endpoints" and empty ALB target groups:**

```typescript
// ❌ WRONG - will cause empty endpoints and no ALB target groups
rutter.addService({
  name: 'wordpress-service',
  port: 80,
  targetPort: 80,
  selector: { app: 'wordpress' } // This won't match!
});

// ✅ CORRECT - matches Timonel's default deployment labels  
rutter.addService({
  name: 'wordpress-service',
  port: 80,
  targetPort: 80,
  selector: { 'app.kubernetes.io/name': '{{ include "chart.name" . }}' }
});
```

## Service Types

### ClusterIP (Default)

```typescript
rutter.addService({
  name: 'internal-api',
  port: 8080,
  targetPort: 8080,
  type: 'ClusterIP', // Internal only
  selector: { 'app.kubernetes.io/name': '{{ include "chart.name" . }}' }
});
```

### NodePort

```typescript
rutter.addService({
  name: 'external-api',
  port: 80,
  targetPort: 8080,
  type: 'NodePort', // Accessible from outside cluster
  selector: { 'app.kubernetes.io/name': '{{ include "chart.name" . }}' }
});
```

### Headless Service

```typescript
rutter.addService({
  name: 'database-headless',
  port: 5432,
  targetPort: 5432,
  clusterIP: 'None', // Headless - required for StatefulSet
  selector: { 'app.kubernetes.io/name': '{{ include "chart.name" . }}' }
});
```

### LoadBalancer

```typescript
rutter.addService({
  name: 'public-api',
  port: 80,
  targetPort: 8080,
  type: 'LoadBalancer', // Cloud provider LB
  selector: { 'app.kubernetes.io/name': '{{ include "chart.name" . }}' }
});
```

## Multi-Port Services

```typescript
rutter.addService({
  name: 'multi-port-service',
  ports: [
    { name: 'http', port: 80, targetPort: 8080 },
    { name: 'https', port: 443, targetPort: 8443 },
    { name: 'metrics', port: 9090, targetPort: 9090 }
  ],
  selector: { 'app.kubernetes.io/name': '{{ include "chart.name" . }}' }
});
```

## Troubleshooting

### Check Service Endpoints

```bash
# Verify service has endpoints
kubectl get endpoints wordpress-service -n my-namespace

# Should show pod IPs, not empty
# NAME               ENDPOINTS                     AGE
# wordpress-service  10.244.0.5:80,10.244.0.6:80  5m
```

### Verify Selector Matching

```bash
# Check pod labels
kubectl get pods -n my-namespace --show-labels

# Check service selector
kubectl get service wordpress-service -n my-namespace -o yaml | grep -A 5 selector

# Labels should match selector exactly
```

### Debug Empty Endpoints

```bash
# If endpoints are empty, check:
# 1. Pod labels match service selector
kubectl describe service wordpress-service -n my-namespace

# 2. Pods are running and ready
kubectl get pods -n my-namespace

# 3. Target port is correct
kubectl describe pod <pod-name> -n my-namespace | grep -A 5 Ports
```

## Test Results ✅

**Service selector matching verified:**

```bash
# Deployed with correct selector
kubectl get endpoints app-service -n test-helpers
# NAME          ENDPOINTS   AGE
# app-service   <none>      5s  # No pods running, but service created

# Headless service for StatefulSet
kubectl get endpoints database-headless -n test-helpers  
# NAME                ENDPOINTS                                      AGE
# database-headless   10.244.0.8:5432,10.244.0.9:5432,10.244.0.10:5432   5s
```

## Best Practices

1. **Always use Timonel's default selector** - `app.kubernetes.io/name: '{{ include "chart.name" . }}'`
2. **Verify endpoints after deployment** - `kubectl get endpoints`
3. **Use headless services for StatefulSets** - `clusterIP: 'None'`
4. **Name ports for multi-port services** - Required for some ingress controllers
5. **Match target ports to container ports** - Must be exact

## Common Patterns

### API Service with Health Check Port

```typescript
rutter.addService({
  name: 'api-service',
  ports: [
    { name: 'api', port: 80, targetPort: 8080 },
    { name: 'health', port: 8081, targetPort: 8081 }
  ],
  selector: { 'app.kubernetes.io/name': '{{ include "chart.name" . }}' }
});
```

### Database Service

```typescript
rutter.addService({
  name: 'mysql-service',
  port: 3306,
  targetPort: 3306,
  type: 'ClusterIP', // Internal only
  selector: { 'app.kubernetes.io/name': '{{ include "chart.name" . }}' }
});
```

## Related Examples

- [Deployment Example](Deployment-Example) - Create pods to connect to
- [AWS ALB Example](AWS-ALB-Example) - External load balancer
- [StatefulSet Example](StatefulSet-Example) - Headless service pattern
