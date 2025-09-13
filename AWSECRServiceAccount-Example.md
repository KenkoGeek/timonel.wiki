# AWSECRServiceAccount Example

Create ServiceAccounts with AWS ECR access using IRSA (IAM Roles for Service Accounts).

## addAWSECRServiceAccount

Creates a ServiceAccount with ECR access annotations for pulling container images.

```typescript
import { Rutter } from 'timonel';
import { valuesRef } from 'timonel/lib/helm';

const rutter = new Rutter({
  meta: { name: 'ecr-access-example', version: '1.0.0' },
  defaultValues: {
    aws: {
      accountId: '123456789012',
      region: 'us-west-2'
    },
    cluster: {
      name: 'my-eks-cluster'
    }
  }
});

// ECR access for application pods
rutter.addAWSECRServiceAccount({
  name: 'ecr-service-account',
  roleArn: `arn:aws:iam::${valuesRef('aws.accountId')}:role/ECRAccessRole`,
  automountServiceAccountToken: true,
  labels: {
    'app.kubernetes.io/component': 'ecr-access'
  }
});

// ECR access with image pull secrets
rutter.addAWSECRServiceAccount({
  name: 'app-ecr-sa',
  roleArn: `arn:aws:iam::${valuesRef('aws.accountId')}:role/${valuesRef('cluster.name')}-ECRRole`,
  imagePullSecrets: [
    { name: 'ecr-registry-secret' }
  ],
  annotations: {
    'description': 'ServiceAccount for ECR image pulling'
  }
});
```

## Generated YAML

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: ecr-service-account
  labels:
    app.kubernetes.io/component: ecr-access
  annotations:
    eks.amazonaws.com/role-arn: "arn:aws:iam::{{ .Values.aws.accountId }}:role/ECRAccessRole"
spec:
  automountServiceAccountToken: true
```

## Required IAM Role Policy

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "ecr:GetAuthorizationToken",
        "ecr:BatchCheckLayerAvailability",
        "ecr:GetDownloadUrlForLayer",
        "ecr:BatchGetImage"
      ],
      "Resource": "*"
    }
  ]
}
```

## Trust Relationship

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Federated": "arn:aws:iam::ACCOUNT_ID:oidc-provider/oidc.eks.REGION.amazonaws.com/id/CLUSTER_OIDC_ID"
      },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "oidc.eks.REGION.amazonaws.com/id/CLUSTER_OIDC_ID:sub": "system:serviceaccount:NAMESPACE:ecr-service-account",
          "oidc.eks.REGION.amazonaws.com/id/CLUSTER_OIDC_ID:aud": "sts.amazonaws.com"
        }
      }
    }
  ]
}
```

## Usage in Deployment

```typescript
rutter.addDeployment({
  name: 'my-app',
  image: `${valuesRef('aws.accountId')}.dkr.ecr.${valuesRef('aws.region')}.amazonaws.com/my-app:latest`,
  serviceAccountName: 'ecr-service-account',
  replicas: 3
});
```

## Parameters

- `name`: ServiceAccount name
- `roleArn`: IAM role ARN with ECR permissions
- `automountServiceAccountToken`: Mount token (optional, default: undefined)
- `imagePullSecrets`: Image pull secrets (optional)
- `labels`: Resource labels (optional)
- `annotations`: Additional annotations (optional)

## Prerequisites

1. EKS cluster with OIDC provider
2. IAM role with ECR permissions
3. Trust relationship configured for ServiceAccount
4. ECR repositories in same AWS account/region

## Best Practices

1. Use least privilege IAM policies
2. Scope ECR access to specific repositories when possible
3. Use cluster-specific role names
4. Monitor ECR access logs for security
