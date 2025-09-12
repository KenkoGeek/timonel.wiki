# Helm Templating

Learn how to use Helm templating features with Timonel for dynamic chart generation.

## Values References

Use `valuesRef()` to create Helm template placeholders that reference values from `values.yaml`:

```typescript
import { valuesRef } from 'timonel';

// Basic value reference
const image = valuesRef('image.repository'); // → {{ .Values.image.repository }}

// Nested value reference
const dbHost = valuesRef('database.host'); // → {{ .Values.database.host }}

// Array index reference
const firstHost = valuesRef('ingress.hosts[0]'); // → {{ index .Values.ingress.hosts 0 }}
```

### Type Casting

Convert values to specific types for Kubernetes resources:

```typescript
import { valuesRef, numberRef, boolRef, stringRef, floatRef, requiredValuesRef, conditionalRef, defaultRef, base64Ref, jsonRef } from 'timonel';

// String values (default)
const imageName = valuesRef('image.repository'); // → {{ .Values.image.repository }}
const imageNameStr = stringRef('image.repository'); // → {{ .Values.image.repository | toString }}

// Numeric values
const replicas = numberRef('replicas'); // → {{ .Values.replicas | int }}
const port = numberRef('service.port'); // → {{ .Values.service.port | int }}

// Boolean values
const enabled = boolRef('ingress.enabled'); // → {{ .Values.ingress.enabled | toBool }}

// Float values
const cpuLimit = floatRef('resources.limits.cpu'); // → {{ .Values.resources.limits.cpu | float64 }}

// Required values with validation
const dbPassword = requiredValuesRef('database.password', 'Database password is required');
// → {{ required "Database password is required" .Values.database.password }}
```

### Advanced Value References (v2.6.0+)

New advanced functions for complex templating scenarios:

```typescript
import { conditionalRef, defaultRef, base64Ref, jsonRef } from 'timonel';

// Conditional rendering - only show value if condition is true
const secretName = conditionalRef('database.secretName', 'database.enabled');
// → {{ if .Values.database.enabled }}{{ .Values.database.secretName }}{{ end }}

// Default fallback values
const imageTag = defaultRef('image.tag', 'latest');
// → {{ .Values.image.tag | default "latest" }}

// Base64 encoding for secrets and certificates
const encodedSecret = base64Ref('secrets.apiKey');
// → {{ .Values.secrets.apiKey | b64enc }}

// JSON serialization for complex configurations
const configJson = jsonRef('app.config');
// → {{ .Values.app.config | toJson }}
```

#### Advanced Usage Examples

```typescript
// Conditional database configuration
rutter.addDeployment({
  name: 'app',
  image: `${defaultRef('image.repository', 'nginx')}:${defaultRef('image.tag', 'latest')}`,
  env: [
    {
      name: 'DATABASE_URL',
      value: conditionalRef('database.host', 'database.enabled')
    },
    {
      name: 'CONFIG_JSON',
      value: jsonRef('app.settings')
    }
  ]
});

// Secret with base64-encoded values
rutter.addSecret({
  name: 'app-secrets',
  data: {
    'api-key': base64Ref('secrets.apiKey'),
    'tls-cert': base64Ref('secrets.certificate'),
    'db-password': conditionalRef('database.password', 'database.enabled')
  }
});

// ConfigMap with conditional and JSON values
rutter.addConfigMap({
  name: 'app-config',
  data: {
    'monitoring.enabled': conditionalRef('monitoring.endpoint', 'monitoring.enabled'),
    'cache.config': jsonRef('cache.settings'),
    'app.version': defaultRef('image.tag', 'unknown')
  }
});
```

### Complex Value References

```typescript
// Multiple value composition
const imageUrl = `${valuesRef('image.repository')}:${valuesRef('image.tag')}`;
// → {{ .Values.image.repository }}:{{ .Values.image.tag }}

// Environment-specific values with defaults
const dbUrl = `${defaultRef('database.host', 'localhost')}:${defaultRef('database.port', '5432')}/${valuesRef('database.name')}`;
// → {{ .Values.database.host | default "localhost" }}:{{ .Values.database.port | default "5432" }}/{{ .Values.database.name }}

// Conditional environment variables
const monitoringUrl = conditionalRef('monitoring.endpoint', 'monitoring.enabled');
// → {{ if .Values.monitoring.enabled }}{{ .Values.monitoring.endpoint }}{{ end }}
```

## Template Functions

Timonel provides helper functions for common Helm templating patterns:

### Built-in Functions

```typescript
import { template, include, quote, indent } from 'timonel';

// Template function calls
const fullName = template('myapp.fullname'); // → {{ template "myapp.fullname" . }}

// Include function calls (preferred)
const labels = include('myapp.labels'); // → {{ include "myapp.labels" . }}

// Quote expressions for safe YAML embedding
const quotedValue = quote('{{ .Values.image.tag }}'); // → '{{ .Values.image.tag }}'

// Indent text by specified spaces
const indentedConfig = indent(4, 'key: value\nother: data'); 
// → "    key: value\n    other: data"
```

### Custom Template Helpers

Define reusable template functions in your chart:

```typescript
const rutter = new Rutter({
  meta: { name: 'myapp', version: '0.1.0' },
  helpersTpl: [
    {
      name: 'myapp.name',
      body: `{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" -}}`
    },
    {
      name: 'myapp.fullname',
      body: `{{- if .Values.fullnameOverride -}}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" -}}
{{- else -}}
{{- $name := default .Chart.Name .Values.nameOverride -}}
{{- if contains $name .Release.Name -}}
{{- .Release.Name | trunc 63 | trimSuffix "-" -}}
{{- else -}}
{{- printf "%s-%s" .Release.Name $name | trunc 63 | trimSuffix "-" -}}
{{- end -}}
{{- end -}}`
    },
    {
      name: 'myapp.chart',
      body: `{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" -}}`
    },
    {
      name: 'myapp.labels',
      body: `helm.sh/chart: {{ include "myapp.chart" . }}
{{ include "myapp.selectorLabels" . }}
{{- if .Chart.AppVersion }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end }}
app.kubernetes.io/managed-by: {{ .Release.Service }}`
    },
    {
      name: 'myapp.selectorLabels',
      body: `app.kubernetes.io/name: {{ include "myapp.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}`
    }
  ]
});
```

### Using Custom Helpers

```typescript
// Use custom helpers in resource definitions
rutter.addDeployment({
  name: 'web',
  image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`,
  replicas: Number(valuesRef('replicas')),
  labels: {
    // Use template helper for consistent labels
    ...include('myapp.labels'),
    component: 'web'
  },
  selector: {
    // Use selector labels helper
    ...include('myapp.selectorLabels')
  }
});
```

## Conditional Logic

### Simple Conditionals

```typescript
// Conditional resource creation
if (valuesRef('ingress.enabled') === 'true') {
  rutter.addIngress({
    name: 'web-ingress',
    rules: [{
      host: valuesRef('ingress.host'),
      paths: [{ path: '/', service: 'web-service', port: 80 }]
    }]
  });
}
```

### Environment-Based Logic

```typescript
// Different configurations per environment
const environment = valuesRef('global.environment');

if (environment === 'production') {
  // Production-specific resources
  rutter.addHorizontalPodAutoscaler({
    name: 'web-hpa',
    targetRef: { name: 'web', kind: 'Deployment' },
    minReplicas: 3,
    maxReplicas: 20,
    metrics: [
      { type: 'Resource', resource: { name: 'cpu', target: { type: 'Utilization', averageUtilization: 70 } } }
    ]
  });
  
  rutter.addPodDisruptionBudget({
    name: 'web-pdb',
    selector: include('myapp.selectorLabels'),
    minAvailable: '50%'
  });
} else {
  // Development/staging resources
  rutter.addService({
    name: 'web-nodeport',
    type: 'NodePort',
    ports: [{ port: 80, targetPort: 8080, nodePort: 30080 }],
    selector: include('myapp.selectorLabels')
  });
}
```

## Advanced Templating Patterns

### Multi-Environment Values

```typescript
// Use environment-specific values
const rutter = new Rutter({
  meta: { name: 'myapp', version: '0.1.0' },
  defaultValues: {
    image: { repository: 'nginx', tag: 'latest' },
    replicas: 1,
    resources: {
      requests: { cpu: '100m', memory: '128Mi' },
      limits: { cpu: '500m', memory: '512Mi' }
    }
  },
  envValues: {
    dev: {
      image: { tag: 'dev' },
      replicas: 1,
      resources: {
        requests: { cpu: '50m', memory: '64Mi' },
        limits: { cpu: '200m', memory: '256Mi' }
      }
    },
    staging: {
      image: { tag: 'staging' },
      replicas: 2,
      resources: {
        requests: { cpu: '100m', memory: '128Mi' },
        limits: { cpu: '500m', memory: '512Mi' }
      }
    },
    prod: {
      image: { tag: 'v1.0.0' },
      replicas: 5,
      resources: {
        requests: { cpu: '200m', memory: '256Mi' },
        limits: { cpu: '1000m', memory: '1Gi' }
      }
    }
  }
});

// Resources automatically use environment-specific values
rutter.addDeployment({
  name: 'web',
  image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`,
  replicas: Number(valuesRef('replicas')),
  resources: {
    requests: {
      cpu: valuesRef('resources.requests.cpu'),
      memory: valuesRef('resources.requests.memory')
    },
    limits: {
      cpu: valuesRef('resources.limits.cpu'),
      memory: valuesRef('resources.limits.memory')
    }
  }
});
```

### Dynamic Configuration

```typescript
// Dynamic environment variables
const envVars = [
  { name: 'NODE_ENV', value: valuesRef('app.environment') },
  { name: 'PORT', value: valuesRef('app.port') },
  { name: 'DATABASE_URL', value: valuesRef('database.url') }
];

// Add conditional environment variables
if (valuesRef('redis.enabled') === 'true') {
  envVars.push({
    name: 'REDIS_URL',
    value: `redis://${valuesRef('redis.host')}:${valuesRef('redis.port')}`
  });
}

if (valuesRef('monitoring.enabled') === 'true') {
  envVars.push({
    name: 'METRICS_PORT',
    value: valuesRef('monitoring.port')
  });
}

rutter.addDeployment({
  name: 'api',
  image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`,
  replicas: Number(valuesRef('replicas')),
  env: envVars
});
```

### Secret and ConfigMap References

```typescript
// Reference secrets and configmaps
rutter.addDeployment({
  name: 'api',
  image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`,
  replicas: Number(valuesRef('replicas')),
  env: [
    // Direct value
    { name: 'NODE_ENV', value: valuesRef('app.environment') },
    
    // From ConfigMap
    { 
      name: 'APP_CONFIG', 
      valueFrom: { 
        configMapKeyRef: { 
          name: valuesRef('configMap.name'), 
          key: 'app.properties' 
        } 
      } 
    },
    
    // From Secret
    { 
      name: 'DATABASE_PASSWORD', 
      valueFrom: { 
        secretKeyRef: { 
          name: valuesRef('database.secret.name'), 
          key: 'password' 
        } 
      } 
    }
  ]
});
```

## Template Debugging

### Generated Template Inspection

```bash
# View generated templates without installing
helm template myapp ./chart

# View specific template
helm template myapp ./chart -s templates/deployment.yaml

# Debug with values
helm template myapp ./chart -f values-dev.yaml --debug
```

### Value Validation

```typescript
// Add validation in chart configuration
const rutter = new Rutter({
  meta: { name: 'myapp', version: '0.1.0' },
  valuesSchema: {
    type: 'object',
    properties: {
      replicas: {
        type: 'integer',
        minimum: 1,
        maximum: 100
      },
      image: {
        type: 'object',
        properties: {
          repository: { type: 'string' },
          tag: { type: 'string' }
        },
        required: ['repository', 'tag']
      }
    },
    required: ['replicas', 'image']
  }
});
```

## Best Practices

### 1. Consistent Naming

```typescript
// ✅ Good: Use template helpers for consistent naming
const labels = include('myapp.labels');
const selectorLabels = include('myapp.selectorLabels');

// ❌ Bad: Hardcoded labels
const labels = {
  'app.kubernetes.io/name': 'myapp',
  'app.kubernetes.io/instance': 'release-name'
};
```

### 2. Default Values

```typescript
// ✅ Good: Provide sensible defaults
defaultValues: {
  image: { repository: 'nginx', tag: '1.27', pullPolicy: 'IfNotPresent' },
  replicas: 1,
  service: { type: 'ClusterIP', port: 80 }
}

// ❌ Bad: No defaults
defaultValues: {}
```

### 3. Type Safety

```typescript
// ✅ Good: Explicit type conversion
replicas: Number(valuesRef('replicas')),
port: parseInt(valuesRef('service.port')),
enabled: Boolean(valuesRef('ingress.enabled'))

// ❌ Bad: String values for numeric fields
replicas: valuesRef('replicas'), // This becomes a string in YAML
```

### 4. Environment Separation

```typescript
// ✅ Good: Clear environment differences
envValues: {
  dev: { replicas: 1, resources: { requests: { memory: '128Mi' } } },
  prod: { replicas: 5, resources: { requests: { memory: '512Mi' } } }
}

// ❌ Bad: Environment-specific logic in templates
// Use envValues instead of conditional logic
```

## Next Steps

- **[Chart Configuration](Chart-Configuration)** - Configure chart metadata and values
- **[Kubernetes Resources](Kubernetes-Resources)** - Add resources to your charts
- **[Basic Examples](Basic-Examples)** - See templating in action
- **[Multi-Cloud Support](Multi-Cloud-Support)** - Cloud-specific templating patterns