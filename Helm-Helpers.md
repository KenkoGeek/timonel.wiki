# Helm Helpers

Timonel provides comprehensive Helm helper functions and templates for generating `_helpers.tpl` files.

## Overview

Helm helpers are reusable template functions that simplify chart development and ensure consistency across resources.

## Helper Constants

### STANDARD_HELPERS

Basic helpers available for all charts:

```typescript
import { STANDARD_HELPERS } from 'timonel';

// Includes:
// - chart.name: Chart name from Chart.yaml
// - chart.version: Chart version
// - app.name: Application name with release
// - app.version: Application version
// - app.labels: Standard Kubernetes labels
// - app.selectorLabels: Selector labels for matching
```

### Cloud-Specific Helpers

```typescript
import { AWS_HELPERS, AZURE_HELPERS, GCP_HELPERS } from 'timonel';

// AWS_HELPERS includes:
// - aws.region: AWS region helper
// - aws.accountId: AWS account ID
// - irsa.roleArn: IRSA role ARN formatting

// AZURE_HELPERS includes:
// - azure.resourceGroup: Resource group helper
// - azure.subscriptionId: Subscription ID
// - workloadIdentity.clientId: Workload Identity client ID

// GCP_HELPERS includes:
// - gcp.project: GCP project ID helper
// - gcp.region: GCP region
// - workloadIdentity.serviceAccount: Workload Identity SA
```

## Helper Functions

### formatHelpers(helpers)

Formats helper definitions into Helm template syntax:

```typescript
import { formatHelpers, STANDARD_HELPERS } from 'timonel';

const helpersTemplate = formatHelpers(STANDARD_HELPERS);
// Generates:
// {{/*
// Expand the name of the chart.
// */}}
// {{- define "chart.name" -}}
// {{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
// {{- end }}
```

### getDefaultHelpers(cloudProvider?)

Gets default helpers for specific cloud provider:

```typescript
import { getDefaultHelpers } from 'timonel';

// Standard helpers only
const standardHelpers = getDefaultHelpers();

// AWS-specific helpers
const awsHelpers = getDefaultHelpers('aws');

// Azure-specific helpers
const azureHelpers = getDefaultHelpers('azure');

// GCP-specific helpers
const gcpHelpers = getDefaultHelpers('gcp');
```

### generateHelpersTemplate(helpers, cloudProvider?)

Generates complete `_helpers.tpl` file content:

```typescript
import { generateHelpersTemplate, AWS_HELPERS } from 'timonel';

const template = generateHelpersTemplate(AWS_HELPERS, 'aws');
// Generates complete _helpers.tpl with:
// - File header comment
// - All helper definitions
// - Cloud-specific helpers
// - Proper Helm template formatting
```

## Usage Examples

### Basic Chart with Standard Helpers

```typescript
import { Rutter, getDefaultHelpers, generateHelpersTemplate } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' },
  defaultValues: { replicas: 3 }
});

// Add resources using helpers
rutter.addDeployment({
  name: '{{ include "app.name" . }}',
  image: 'nginx:1.27',
  replicas: '{{ .Values.replicas }}',
  labels: '{{ include "app.labels" . | nindent 4 }}'
});

// Generate helpers template
const helpers = getDefaultHelpers();
const helpersTemplate = generateHelpersTemplate(helpers);

rutter.write('./charts/my-app');
```

### AWS Chart with Cloud Helpers

```typescript
import { Rutter, AWS_HELPERS, generateHelpersTemplate } from 'timonel';

const rutter = new Rutter({
  meta: { name: 'aws-app', version: '1.0.0' },
  defaultValues: {
    aws: {
      region: 'us-east-1',
      accountId: '123456789012'
    }
  }
});

// Use AWS-specific helpers
rutter.addAWSIRSAServiceAccount({
  name: '{{ include "app.name" . }}-sa',
  roleArn: '{{ include "irsa.roleArn" . }}'
});

// Generate AWS helpers
const helpersTemplate = generateHelpersTemplate(AWS_HELPERS, 'aws');

rutter.write('./charts/aws-app');
```

### Custom Helpers

```typescript
import { formatHelpers, STANDARD_HELPERS } from 'timonel';

// Define custom helpers
const customHelpers = [
  ...STANDARD_HELPERS,
  {
    name: 'database.connectionString',
    description: 'Generate database connection string',
    template: '{{- printf "postgresql://%s:%s@%s:%s/%s" .Values.database.username .Values.database.password .Values.database.host .Values.database.port .Values.database.name }}'
  },
  {
    name: 'app.configChecksum',
    description: 'Generate config checksum for rolling updates',
    template: '{{- include (print $.Template.BasePath "/configmap.yaml") . | sha256sum }}'
  }
];

const helpersTemplate = formatHelpers(customHelpers);
```

### Multi-Cloud Helpers

```typescript
import { getDefaultHelpers, AWS_HELPERS, AZURE_HELPERS, GCP_HELPERS } from 'timonel';

// Combine helpers for multi-cloud support
const multiCloudHelpers = [
  ...getDefaultHelpers(),
  ...AWS_HELPERS,
  ...AZURE_HELPERS,
  ...GCP_HELPERS
];

const helpersTemplate = generateHelpersTemplate(multiCloudHelpers);
```

## Helper Template Structure

Generated `_helpers.tpl` files include:

```helm
{{/*
Expand the name of the chart.
*/}}
{{- define "chart.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Create a default fully qualified app name.
*/}}
{{- define "app.name" -}}
{{- if .Values.fullnameOverride }}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- $name := default .Chart.Name .Values.nameOverride }}
{{- if contains $name .Release.Name }}
{{- .Release.Name | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- printf "%s-%s" .Release.Name $name | trunc 63 | trimSuffix "-" }}
{{- end }}
{{- end }}
{{- end }}

{{/*
Common labels
*/}}
{{- define "app.labels" -}}
helm.sh/chart: {{ include "chart.name" . }}-{{ .Chart.Version | replace "+" "_" }}
{{ include "app.selectorLabels" . }}
{{- if .Chart.AppVersion }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}
```

## Best Practices

### 1. Use Consistent Naming

```typescript
// Good: Use standard helpers for consistent naming
name: '{{ include "app.name" . }}'
labels: '{{ include "app.labels" . | nindent 4 }}'

// Avoid: Hardcoded names
name: 'my-app-deployment'
```

### 2. Cloud-Specific Helpers

```typescript
// Use cloud-specific helpers for cloud resources
const awsHelpers = getDefaultHelpers('aws');
const azureHelpers = getDefaultHelpers('azure');
const gcpHelpers = getDefaultHelpers('gcp');
```

### 3. Custom Helper Validation

```typescript
// Validate custom helpers before use
const customHelper = {
  name: 'app.customFunction',
  description: 'Custom function description',
  template: '{{- /* Valid Helm template syntax */ -}}'
};
```

### 4. Helper Documentation

Always include descriptions for custom helpers:

```typescript
{
  name: 'database.url',
  description: 'Generate database URL from components',
  template: '{{- printf "postgresql://%s:%s/%s" .Values.database.host .Values.database.port .Values.database.name }}'
}
```
