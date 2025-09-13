# Advanced Configuration

Configure Timonel's advanced features for complex deployment scenarios.

## RutterProps Interface

```typescript
interface RutterProps {
  meta: HelmChartMeta;
  defaultValues?: Record<string, unknown>;
  envValues?: EnvValuesMap;
  
  // Helm Helpers (v2.4.0+)
  helpersTpl?: string | HelperDefinition[];
  cloudProvider?: 'aws' | 'azure' | 'gcp';
  
  // File Organization (v2.4.0+)
  singleManifestFile?: boolean;
  namingStrategy?: 'descriptive' | 'numbered';
  manifestPrefix?: string;
  
  // CDK8s Configuration
  chartProps?: ChartProps;
}
```

## Helm Helpers Configuration

### Auto-Generated Helpers (Default)

```typescript
const rutter = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' },
  // helpersTpl not specified = auto-generate standard helpers
});
```

Generates `_helpers.tpl` with:

- `chart.name`
- `chart.fullname`
- `chart.labels`
- `chart.selectorLabels`

### Custom Helpers

```typescript
const rutter = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' },
  helpersTpl: `
{{- define "my-app.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{- define "my-app.fullname" -}}
{{- if .Values.fullnameOverride }}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- $name := default .Chart.Name .Values.nameOverride }}
{{- printf "%s-%s" .Release.Name $name | trunc 63 | trimSuffix "-" }}
{{- end }}
{{- end }}
  `,
});
```

### Structured Helper Definitions

```typescript
const rutter = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' },
  helpersTpl: [
    {
      name: 'my-app.labels',
      template: `
helm.sh/chart: {{ include "chart.chart" . }}
{{ include "chart.selectorLabels" . }}
{{- if .Chart.AppVersion }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
      `,
    },
  ],
});
```

## File Organization

### Descriptive Names (Default v2.4.0+)

```typescript
const rutter = new Rutter({
  meta: { name: 'wordpress', version: '1.0.0' },
  namingStrategy: 'descriptive', // default
});
```

Generates:

```
templates/
├── _helpers.tpl
├── deployment-wordpress.yaml
├── service-wordpress.yaml
├── secret-db-credentials.yaml
└── configmap-app-config.yaml
```

### Numbered Files (Legacy)

```typescript
const rutter = new Rutter({
  meta: { name: 'wordpress', version: '1.0.0' },
  namingStrategy: 'numbered',
});
```

Generates:

```
templates/
├── _helpers.tpl
├── manifests-001.yaml
├── manifests-002.yaml
└── manifests-003.yaml
```

### Single Manifest File

```typescript
const rutter = new Rutter({
  meta: { name: 'wordpress', version: '1.0.0' },
  singleManifestFile: true,
  manifestPrefix: 'all-resources',
});
```

Generates:

```
templates/
├── _helpers.tpl
└── all-resources.yaml  # Contains all resources
```

## Cloud Provider Helpers

### AWS Helpers

```typescript
const rutter = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' },
  cloudProvider: 'aws',
});
```

Adds AWS-specific helpers for:

- IRSA annotations
- ALB ingress annotations
- EBS/EFS storage classes

### Azure Helpers

```typescript
const rutter = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' },
  cloudProvider: 'azure',
});
```

Adds Azure-specific helpers for:

- Workload Identity annotations
- AGIC ingress annotations
- Azure Disk/Files storage classes

### GCP Helpers

```typescript
const rutter = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' },
  cloudProvider: 'gcp',
});
```

Adds GCP-specific helpers for:

- Workload Identity annotations
- GCE ingress annotations
- Persistent Disk/Filestore storage classes

## Migration from v2.3.x

### Maintain Legacy Behavior

```typescript
// v2.3.x compatible configuration
const rutter = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' },
  singleManifestFile: true,
  namingStrategy: 'numbered',
  // helpersTpl: undefined, // Still auto-generates helpers
});
```

### Upgrade to v2.4.0+ Features

```typescript
// Modern v2.4.0+ configuration
const rutter = new Rutter({
  meta: { name: 'my-app', version: '1.0.0' },
  // Use defaults: descriptive names, individual files, auto helpers
  cloudProvider: 'aws', // Add cloud-specific helpers
});
```

## Performance Considerations

### Large Charts

For charts with many resources:

```typescript
const rutter = new Rutter({
  meta: { name: 'large-app', version: '1.0.0' },
  singleManifestFile: false, // Better for debugging
  namingStrategy: 'descriptive', // Easier identification
});
```

### CI/CD Optimization

For automated deployments:

```typescript
const rutter = new Rutter({
  meta: { name: 'ci-app', version: '1.0.0' },
  singleManifestFile: true, // Fewer files to process
  manifestPrefix: 'resources',
});
```

## Troubleshooting

### Missing Helpers Error

```
Error: template: no template "chart.name" associated with template "gotpl"
```

**Solution**: Ensure `helpersTpl` is configured or use auto-generation (default).

### File Naming Issues

**Problem**: Can't find specific resources in numbered files.

**Solution**: Use `namingStrategy: 'descriptive'` (default in v2.4.0+).

### Backward Compatibility

**Problem**: v2.3.x behavior changed.

**Solution**: Set `singleManifestFile: true` and `namingStrategy: 'numbered'`.
