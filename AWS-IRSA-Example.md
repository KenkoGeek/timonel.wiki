# addAWSIRSAServiceAccount() Example

Creates ServiceAccounts with IAM Roles for Service Accounts (IRSA) integration, allowing pods to assume AWS IAM roles without storing credentials.

## Basic Usage

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'aws-app', version: '1.0.0' }
});

// Basic IRSA ServiceAccount
rutter.addAWSIRSAServiceAccount({
  name: 'app-s3-access',
  roleArn: 'arn:aws:iam::123456789012:role/EKS-S3-Access-Role',
  annotations: {
    'description': 'Service account with S3 access via IRSA'
  }
});
```

## Generated YAML

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: app-s3-access
  annotations:
    description: Service account with S3 access via IRSA
    eks.amazonaws.com/role-arn: arn:aws:iam::123456789012:role/EKS-S3-Access-Role
  labels:
    app.kubernetes.io/name: '{{ include "chart.name" . }}'
    helm.sh/chart: "{{ .Chart.Name }}-{{ .Chart.Version }}"
    app.kubernetes.io/instance: "{{ .Release.Name }}"
    app.kubernetes.io/version: "{{ .Chart.Version }}"
    app.kubernetes.io/managed-by: "{{ .Release.Service }}"
    app.kubernetes.io/part-of: "{{ .Chart.Name }}"
```

## Test Results ✅

**Successfully tested with WordPress umbrella example:**

```bash
# ServiceAccount created with IRSA annotation
kubectl get serviceaccount aws-s3-access -o yaml
# annotations:
#   eks.amazonaws.com/role-arn: arn:aws:iam::123456789012:role/EKS-S3-Access-Role
```

## Prerequisites

### 1. EKS Cluster with OIDC Provider

```bash
# Check if OIDC provider exists
aws eks describe-cluster --name my-cluster --query "cluster.identity.oidc.issuer" --output text

# Create OIDC provider if needed
eksctl utils associate-iam-oidc-provider --cluster my-cluster --approve
```

### 2. IAM Role with Trust Policy

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Federated": "arn:aws:iam::123456789012:oidc-provider/oidc.eks.us-east-1.amazonaws.com/id/EXAMPLED539D4633E53DE1B716D3041E"
      },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "oidc.eks.us-east-1.amazonaws.com/id/EXAMPLED539D4633E53DE1B716D3041E:sub": "system:serviceaccount:my-namespace:app-s3-access",
          "oidc.eks.us-east-1.amazonaws.com/id/EXAMPLED539D4633E53DE1B716D3041E:aud": "sts.amazonaws.com"
        }
      }
    }
  ]
}
```

## Common Use Cases

### S3 Access

```typescript
// ServiceAccount for S3 operations
rutter.addAWSIRSAServiceAccount({
  name: 'app-s3-access',
  roleArn: 'arn:aws:iam::123456789012:role/EKS-S3-Access-Role'
});

// Use in deployment
rutter.addDeployment({
  name: 'file-processor',
  serviceAccountName: 'app-s3-access', // Reference the ServiceAccount
  containers: [{
    name: 'processor',
    image: 'my-app:latest',
    env: [
      { name: 'AWS_REGION', value: 'us-east-1' }
      // No AWS_ACCESS_KEY_ID or AWS_SECRET_ACCESS_KEY needed!
    ]
  }]
});
```

### Secrets Manager Access

```typescript
rutter.addAWSIRSAServiceAccount({
  name: 'secrets-access',
  roleArn: 'arn:aws:iam::123456789012:role/EKS-SecretsManager-Role',
  annotations: {
    'purpose': 'Access AWS Secrets Manager'
  }
});
```

### CloudWatch Logs Access

```typescript
rutter.addAWSIRSAServiceAccount({
  name: 'logging-access',
  roleArn: 'arn:aws:iam::123456789012:role/EKS-CloudWatch-Role',
  labels: {
    'component': 'logging'
  }
});
```

### Multi-Service Access

```typescript
rutter.addAWSIRSAServiceAccount({
  name: 'multi-service-access',
  roleArn: 'arn:aws:iam::123456789012:role/EKS-MultiService-Role',
  annotations: {
    'services': 'S3,SecretsManager,CloudWatch',
    'environment': 'production'
  },
  labels: {
    'access-level': 'full'
  }
});
```

## IAM Policy Examples

### S3 Access Policy

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:PutObject",
        "s3:DeleteObject"
      ],
      "Resource": "arn:aws:s3:::my-bucket/*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "s3:ListBucket"
      ],
      "Resource": "arn:aws:s3:::my-bucket"
    }
  ]
}
```

### Secrets Manager Policy

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "secretsmanager:GetSecretValue"
      ],
      "Resource": "arn:aws:secretsmanager:us-east-1:123456789012:secret:prod/*"
    }
  ]
}
```

## Verification Commands

```bash
# Check ServiceAccount annotations
kubectl get serviceaccount app-s3-access -o yaml | grep -A 5 annotations

# Verify pod can assume role
kubectl exec -it deployment/my-app -- aws sts get-caller-identity

# Check AWS credentials in pod
kubectl exec -it deployment/my-app -- env | grep AWS

# Test S3 access
kubectl exec -it deployment/my-app -- aws s3 ls s3://my-bucket/
```

## Troubleshooting

### Common Issues

#### 1. Role Not Assumable

```bash
# Error: An error occurred (AccessDenied) when calling the AssumeRoleWithWebIdentity operation
# Check trust policy conditions match exactly:
# - Namespace name
# - ServiceAccount name  
# - OIDC provider URL
```

#### 2. Wrong OIDC Provider

```bash
# Verify OIDC provider URL in trust policy matches cluster
aws eks describe-cluster --name my-cluster --query "cluster.identity.oidc.issuer"
```

#### 3. Missing Permissions

```bash
# Check IAM role has required policies attached
aws iam list-attached-role-policies --role-name EKS-S3-Access-Role
```

## Best Practices

1. **Principle of Least Privilege** - Grant minimal required permissions
2. **Namespace Isolation** - Use separate roles per namespace/environment
3. **Resource-Specific Access** - Limit access to specific S3 buckets, secrets, etc.
4. **Condition-Based Access** - Use IAM conditions for additional security
5. **Regular Auditing** - Review and rotate IAM roles regularly

## Security Considerations

### Secure Trust Policy

```json
{
  "Condition": {
    "StringEquals": {
      "oidc.eks.region.amazonaws.com/id/OIDCID:sub": "system:serviceaccount:production:app-s3-access",
      "oidc.eks.region.amazonaws.com/id/OIDCID:aud": "sts.amazonaws.com"
    },
    "StringLike": {
      "oidc.eks.region.amazonaws.com/id/OIDCID:sub": "system:serviceaccount:production:*"
    }
  }
}
```

### Environment-Specific Roles

```typescript
// Development environment
rutter.addAWSIRSAServiceAccount({
  name: 'dev-s3-access',
  roleArn: 'arn:aws:iam::123456789012:role/EKS-Dev-S3-Role' // Limited permissions
});

// Production environment  
rutter.addAWSIRSAServiceAccount({
  name: 'prod-s3-access',
  roleArn: 'arn:aws:iam::123456789012:role/EKS-Prod-S3-Role' // Full permissions
});
```

## Related Examples

- [ServiceAccount Example](ServiceAccount-Example) - Basic service account setup
- [AWS ALB Example](AWS-ALB-Example) - ALB with IRSA integration
- [Deployment Example](Deployment-Example) - Use service accounts in pods
- [Secret Example](Secret-Example) - Compare with secret-based auth
