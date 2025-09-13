# addAWSALBIngress() Example

Creates AWS Application Load Balancer (ALB) Ingress resources with SSL termination, health checks, and advanced routing.

## Basic Usage

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'web-app', version: '1.0.0' }
});

// Basic ALB Ingress with SSL
rutter.addAWSALBIngress({
  name: 'app-alb',
  certificateArn: 'arn:aws:acm:us-east-1:123456789012:certificate/12345678-1234-1234-1234-123456789012',
  healthCheckPath: '/',
  rules: [
    {
      host: 'myapp.example.com',
      paths: [
        {
          path: '/',
          pathType: 'Prefix',
          service: {
            name: 'app-service',
            port: 80
          }
        }
      ]
    }
  ]
});
```

## Generated YAML ✅

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: app-alb
  annotations:
    kubernetes.io/ingress.class: alb
    alb.ingress.kubernetes.io/scheme: internet-facing
    alb.ingress.kubernetes.io/target-type: ip
    alb.ingress.kubernetes.io/certificate-arn: arn:aws:acm:us-east-1:123456789012:certificate/12345678-1234-1234-1234-123456789012
    alb.ingress.kubernetes.io/healthcheck-path: /
  labels:
    app.kubernetes.io/name: '{{ include "chart.name" . }}'
    helm.sh/chart: "{{ .Chart.Name }}-{{ .Chart.Version }}"
    app.kubernetes.io/instance: "{{ .Release.Name }}"
    app.kubernetes.io/version: "{{ .Chart.Version }}"
    app.kubernetes.io/managed-by: "{{ .Release.Service }}"
    app.kubernetes.io/part-of: "{{ .Chart.Name }}"
spec:
  rules:
    - host: myapp.example.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: app-service
                port:
                  number: 80
```

## Test Results ✅

**Successfully tested with WordPress umbrella example:**

```bash
# ALB Ingress created and reconciled
kubectl get ingress wordpress-ingress
# NAME                CLASS   HOSTS                         ADDRESS                                                                 PORTS   AGE
# wordpress-ingress   alb     wordpress-dev.kenkogeek.com   k8s-wordpres-wordpres-eac8c9783f-90313597.us-east-1.elb.amazonaws.com   80      5m

# ALB target groups populated with correct endpoints
kubectl describe ingress wordpress-ingress | grep -A 5 "Events"
# Events:
#   Type    Reason                  Age   From     Message
#   ----    ------                  ----  ----     -------
#   Normal  SuccessfullyReconciled  5m    ingress  Successfully reconciled

# SSL certificate working
curl -I https://wordpress-dev.kenkogeek.com
# HTTP/2 200 (or 403 for WordPress before setup)
```

## Prerequisites

### 1. AWS Load Balancer Controller

```bash
# Install AWS Load Balancer Controller
helm repo add eks https://aws.github.io/eks-charts
helm install aws-load-balancer-controller eks/aws-load-balancer-controller \
  --set clusterName=my-cluster \
  --set serviceAccount.create=false \
  --set serviceAccount.name=aws-load-balancer-controller \
  -n kube-system
```

### 2. IAM Permissions

The controller needs these permissions:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "elbv2:*",
        "ec2:DescribeAccountAttributes",
        "ec2:DescribeAddresses",
        "ec2:DescribeAvailabilityZones",
        "ec2:DescribeInternetGateways",
        "ec2:DescribeVpcs",
        "ec2:DescribeSubnets",
        "ec2:DescribeSecurityGroups",
        "ec2:DescribeInstances",
        "ec2:DescribeNetworkInterfaces",
        "ec2:DescribeTags",
        "ec2:GetCoipPoolUsage",
        "ec2:DescribeCoipPools",
        "elasticloadbalancing:*",
        "acm:ListCertificates",
        "acm:DescribeCertificate",
        "iam:ListServerCertificates",
        "iam:GetServerCertificate",
        "waf-regional:*",
        "wafv2:*",
        "shield:*"
      ],
      "Resource": "*"
    }
  ]
}
```

### 3. ACM Certificate

```bash
# Request certificate via ACM
aws acm request-certificate \
  --domain-name myapp.example.com \
  --subject-alternative-names "*.myapp.example.com" \
  --validation-method DNS \
  --region us-east-1
```

## Advanced Configuration

### Production ALB with Multiple Features

```typescript
rutter.addAWSALBIngress({
  name: 'production-alb',
  certificateArn: 'arn:aws:acm:us-east-1:123456789012:certificate/prod-cert-id',
  healthCheckPath: '/health',
  
  annotations: {
    'alb.ingress.kubernetes.io/scheme': 'internet-facing',
    'alb.ingress.kubernetes.io/target-type': 'ip',
    'alb.ingress.kubernetes.io/ip-address-type': 'dualstack', // IPv4 and IPv6
    'alb.ingress.kubernetes.io/success-codes': '200,403', // Accept multiple codes
    'alb.ingress.kubernetes.io/healthcheck-interval-seconds': '15',
    'alb.ingress.kubernetes.io/healthcheck-timeout-seconds': '5',
    'alb.ingress.kubernetes.io/healthy-threshold-count': '2',
    'alb.ingress.kubernetes.io/unhealthy-threshold-count': '2',
    'alb.ingress.kubernetes.io/load-balancer-name': 'production-alb',
    'alb.ingress.kubernetes.io/tags': 'Environment=production,Team=platform'
  },
  
  rules: [
    {
      host: 'api.example.com',
      paths: [
        {
          path: '/api/v1',
          pathType: 'Prefix',
          service: { name: 'api-v1-service', port: 8080 }
        },
        {
          path: '/api/v2',
          pathType: 'Prefix',
          service: { name: 'api-v2-service', port: 8080 }
        }
      ]
    },
    {
      host: 'admin.example.com',
      paths: [
        {
          path: '/',
          pathType: 'Prefix',
          service: { name: 'admin-service', port: 3000 }
        }
      ]
    }
  ]
});
```

### Internal ALB

```typescript
rutter.addAWSALBIngress({
  name: 'internal-alb',
  certificateArn: 'arn:aws:acm:us-east-1:123456789012:certificate/internal-cert',
  
  annotations: {
    'alb.ingress.kubernetes.io/scheme': 'internal', // Internal-facing
    'alb.ingress.kubernetes.io/target-type': 'ip',
    'alb.ingress.kubernetes.io/subnets': 'subnet-12345,subnet-67890' // Private subnets
  },
  
  rules: [{
    host: 'internal-api.company.local',
    paths: [{
      path: '/',
      pathType: 'Prefix',
      service: { name: 'internal-api', port: 8080 }
    }]
  }]
});
```

### WAF Integration

```typescript
rutter.addAWSALBIngress({
  name: 'secure-alb',
  certificateArn: 'arn:aws:acm:us-east-1:123456789012:certificate/secure-cert',
  
  annotations: {
    'alb.ingress.kubernetes.io/wafv2-acl-arn': 'arn:aws:wafv2:us-east-1:123456789012:regional/webacl/my-web-acl/12345678-1234-1234-1234-123456789012',
    'alb.ingress.kubernetes.io/shield-advanced-protection': 'true'
  },
  
  rules: [{
    host: 'secure.example.com',
    paths: [{
      path: '/',
      pathType: 'Prefix',
      service: { name: 'secure-app', port: 443 }
    }]
  }]
});
```

## Health Check Configuration

### Critical: WordPress Success Codes

```typescript
// WordPress returns 403 before initial setup
rutter.addAWSALBIngress({
  name: 'wordpress-alb',
  certificateArn: 'arn:aws:acm:us-east-1:123456789012:certificate/wp-cert',
  healthCheckPath: '/',
  
  annotations: {
    'alb.ingress.kubernetes.io/success-codes': '200,403', // CRITICAL for WordPress
    'alb.ingress.kubernetes.io/healthcheck-path': '/'
  },
  
  rules: [{
    host: 'wordpress.example.com',
    paths: [{
      path: '/',
      pathType: 'Prefix',
      service: { name: 'wordpress-service', port: 80 }
    }]
  }]
});
```

### Custom Health Check Endpoint

```typescript
rutter.addAWSALBIngress({
  name: 'api-alb',
  certificateArn: 'arn:aws:acm:us-east-1:123456789012:certificate/api-cert',
  healthCheckPath: '/health', // Dedicated health endpoint
  
  annotations: {
    'alb.ingress.kubernetes.io/success-codes': '200',
    'alb.ingress.kubernetes.io/healthcheck-interval-seconds': '30',
    'alb.ingress.kubernetes.io/healthcheck-timeout-seconds': '10'
  },
  
  rules: [{
    host: 'api.example.com',
    paths: [{
      path: '/',
      pathType: 'Prefix',
      service: { name: 'api-service', port: 8080 }
    }]
  }]
});
```

## Multi-Service Routing

### Path-Based Routing

```typescript
rutter.addAWSALBIngress({
  name: 'microservices-alb',
  certificateArn: 'arn:aws:acm:us-east-1:123456789012:certificate/micro-cert',
  
  rules: [{
    host: 'app.example.com',
    paths: [
      {
        path: '/api/users',
        pathType: 'Prefix',
        service: { name: 'user-service', port: 8080 }
      },
      {
        path: '/api/orders',
        pathType: 'Prefix',
        service: { name: 'order-service', port: 8080 }
      },
      {
        path: '/api/payments',
        pathType: 'Prefix',
        service: { name: 'payment-service', port: 8080 }
      },
      {
        path: '/',
        pathType: 'Prefix',
        service: { name: 'frontend-service', port: 3000 }
      }
    ]
  }]
});
```

### Host-Based Routing

```typescript
rutter.addAWSALBIngress({
  name: 'multi-domain-alb',
  certificateArn: 'arn:aws:acm:us-east-1:123456789012:certificate/wildcard-cert',
  
  rules: [
    {
      host: 'api.example.com',
      paths: [{
        path: '/',
        pathType: 'Prefix',
        service: { name: 'api-service', port: 8080 }
      }]
    },
    {
      host: 'admin.example.com',
      paths: [{
        path: '/',
        pathType: 'Prefix',
        service: { name: 'admin-service', port: 3000 }
      }]
    },
    {
      host: 'docs.example.com',
      paths: [{
        path: '/',
        pathType: 'Prefix',
        service: { name: 'docs-service', port: 80 }
      }]
    }
  ]
});
```

## Troubleshooting

### Common Issues

#### 1. No Target Groups Created

```bash
# Check service endpoints
kubectl get endpoints my-service

# Verify service selector matches pod labels
kubectl get pods --show-labels
kubectl describe service my-service | grep Selector

# Most common issue: selector mismatch
# Use: 'app.kubernetes.io/name': '{{ include "chart.name" . }}'
```

#### 2. Unhealthy Targets

```bash
# Check ALB target group health
aws elbv2 describe-target-health --target-group-arn arn:aws:elasticloadbalancing:...

# Common fixes:
# - Add success codes: 'alb.ingress.kubernetes.io/success-codes': '200,403'
# - Check health check path exists
# - Verify security groups allow traffic
```

#### 3. Certificate Issues

```bash
# Verify certificate exists and is valid
aws acm describe-certificate --certificate-arn arn:aws:acm:...

# Check certificate domain matches ingress host
# Certificate must be in same region as ALB
```

### Debug Commands

```bash
# Check ALB controller logs
kubectl logs -n kube-system deployment/aws-load-balancer-controller

# Describe ingress for events
kubectl describe ingress my-ingress

# Check ALB details
aws elbv2 describe-load-balancers --names k8s-namespace-ingressname-randomid

# Verify target groups
aws elbv2 describe-target-groups --load-balancer-arn arn:aws:elasticloadbalancing:...
```

## Performance Optimization

### Connection Draining

```typescript
rutter.addAWSALBIngress({
  name: 'optimized-alb',
  certificateArn: 'arn:aws:acm:us-east-1:123456789012:certificate/opt-cert',
  
  annotations: {
    'alb.ingress.kubernetes.io/target-group-attributes': 'deregistration_delay.timeout_seconds=30',
    'alb.ingress.kubernetes.io/healthcheck-interval-seconds': '15',
    'alb.ingress.kubernetes.io/healthcheck-timeout-seconds': '5'
  }
});
```

### Sticky Sessions

```typescript
rutter.addAWSALBIngress({
  name: 'sticky-alb',
  certificateArn: 'arn:aws:acm:us-east-1:123456789012:certificate/sticky-cert',
  
  annotations: {
    'alb.ingress.kubernetes.io/target-group-attributes': 'stickiness.enabled=true,stickiness.lb_cookie.duration_seconds=86400'
  }
});
```

## Security Best Practices

1. **Use HTTPS only** - Always configure SSL certificates
2. **Internal ALBs** - Use internal scheme for private services
3. **WAF integration** - Protect against common attacks
4. **Security groups** - Restrict access to necessary ports
5. **Access logging** - Enable ALB access logs for monitoring

## Cost Optimization

1. **Share ALBs** - Use path-based routing instead of multiple ALBs
2. **Right-size** - Choose appropriate ALB size based on traffic
3. **Monitor usage** - Use CloudWatch metrics to optimize
4. **Delete unused** - Clean up test/dev ALBs regularly

## Related Examples

- [Service Example](Service-Example) - Backend services for ALB
- [AWS IRSA Example](AWS-IRSA-Example) - IAM integration
- [WordPress Umbrella Example](WordPress-Umbrella-Complete) - Real-world ALB usage
- [Deployment Example](Deployment-Example) - Applications behind ALB
