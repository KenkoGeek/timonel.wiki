# Chart Configuration

Configure chart metadata, values, and advanced features based on the Rutter class implementation.

## Basic Configuration

### Chart Metadata

```typescript
import { Rutter } from 'timonel';

const rutter = new Rutter({
  meta: {
    name: 'my-app',
    version: '0.1.0',
    description: 'My application Helm chart',
    appVersion: '1.0.0',
    // Optional fields
    apiVersion: 'v2',
    type: 'application',
    keywords: ['web', 'api'],
    home: 'https://example.com',
    sources: ['https://github.com/example/my-app'],
    maintainers: [{
      name: 'John Doe',
      email: 'john@example.com',
      url: 'https://johndoe.dev'
    }],
    icon: 'https://example.com/icon.png',
    deprecated: false,
    annotations: {
      'category': 'web-applications'
    }
  }
});
```

### Default Values

Define base configuration that applies to all environments:

```typescript
const rutter = new Rutter({
  meta: { name: 'my-app', version: '0.1.0' },
  defaultValues: {
    // Image configuration
    image: {
      repository: 'nginx',
      tag: '1.27',
      pullPolicy: 'IfNotPresent'
    },
    
    // Replica configuration
    replicas: 2,
    
    // Service configuration
    service: {
      type: 'ClusterIP',
      port: 80,
      targetPort: 8080
    },
    
    // Ingress configuration
    ingress: {
      enabled: false,
      className: 'nginx',
      host: 'example.com',
      tls: {
        enabled: false,
        secretName: 'tls-secret'
      }
    },
    
    // Resource limits
    resources: {
      requests: {
        cpu: '100m',
        memory: '128Mi'
      },
      limits: {
        cpu: '500m',
        memory: '512Mi'
      }
    },
    
    // Auto-scaling
    autoscaling: {
      enabled: false,
      minReplicas: 2,
      maxReplicas: 10,
      targetCPUUtilizationPercentage: 80
    },
    
    // Security context
    securityContext: {
      runAsNonRoot: true,
      runAsUser: 1000,
      fsGroup: 2000
    }
  }
});
```

## Multi-Environment Configuration

### Environment-Specific Values

Override defaults for different environments:

```typescript
const rutter = new Rutter({
  meta: { name: 'my-app', version: '0.1.0' },
  defaultValues: {
    replicas: 1,
    resources: {
      requests: { cpu: '100m', memory: '128Mi' },
      limits: { cpu: '500m', memory: '512Mi' }
    }
  },
  envValues: {
    // Development environment
    dev: {
      replicas: 1,
      image: { tag: 'latest' },
      ingress: { host: 'dev.example.com' },
      resources: {
        requests: { cpu: '50m', memory: '64Mi' },
        limits: { cpu: '200m', memory: '256Mi' }
      }
    },
    
    // Staging environment
    staging: {
      replicas: 2,
      image: { tag: 'staging' },
      ingress: { 
        host: 'staging.example.com',
        tls: { enabled: true }
      },
      resources: {
        requests: { cpu: '100m', memory: '128Mi' },
        limits: { cpu: '500m', memory: '512Mi' }
      }
    },
    
    // Production environment
    prod: {
      replicas: 5,
      image: { tag: 'v1.0.0' },
      ingress: { 
        host: 'example.com',
        tls: { enabled: true }
      },
      autoscaling: {
        enabled: true,
        minReplicas: 3,
        maxReplicas: 20
      },
      resources: {
        requests: { cpu: '200m', memory: '256Mi' },
        limits: { cpu: '1000m', memory: '1Gi' }
      }
    }
  }
});
```

**Generated Files:**

- `values.yaml` - Default values
- `values-dev.yaml` - Development overrides
- `values-staging.yaml` - Staging overrides  
- `values-prod.yaml` - Production overrides

## Advanced Configuration

### Custom Helm Helpers

Add reusable template functions:

```typescript
const rutter = new Rutter({
  meta: { name: 'my-app', version: '0.1.0' },
  helpersTpl: [
    {
      name: 'myapp.fullname',
      body: `{{- if .Values.fullnameOverride -}}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" -}}
{{- else -}}
{{- printf "%s-%s" .Chart.Name .Release.Name | trunc 63 | trimSuffix "-" -}}
{{- end -}}`
    },
    {
      name: 'myapp.labels',
      body: `helm.sh/chart: {{ .Chart.Name }}-{{ .Chart.Version }}
app.kubernetes.io/name: {{ include "myapp.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/version: {{ .Chart.AppVersion }}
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

### Custom NOTES.txt

Provide installation instructions:

```typescript
const rutter = new Rutter({
  meta: { name: 'my-app', version: '0.1.0' },
  notesTpl: `1. Get the application URL by running these commands:
{{- if .Values.ingress.enabled }}
{{- range $host := .Values.ingress.hosts }}
  {{- range .paths }}
  http{{ if $.Values.ingress.tls }}s{{ end }}://{{ $host.host }}{{ .path }}
  {{- end }}
{{- end }}
{{- else if contains "NodePort" .Values.service.type }}
  export NODE_PORT=$(kubectl get --namespace {{ .Release.Namespace }} -o jsonpath="{.spec.ports[0].nodePort}" services {{ include "myapp.fullname" . }})
  export NODE_IP=$(kubectl get nodes --namespace {{ .Release.Namespace }} -o jsonpath="{.items[0].status.addresses[0].address}")
  echo http://$NODE_IP:$NODE_PORT
{{- else if contains "LoadBalancer" .Values.service.type }}
     NOTE: It may take a few minutes for the LoadBalancer IP to be available.
           You can watch the status of by running 'kubectl get --namespace {{ .Release.Namespace }} svc -w {{ include "myapp.fullname" . }}'
  export SERVICE_IP=$(kubectl get svc --namespace {{ .Release.Namespace }} {{ include "myapp.fullname" . }} --template "{{"{{ range (index .status.loadBalancer.ingress 0) }}{{.}}{{ end }}"}}")
  echo http://$SERVICE_IP:{{ .Values.service.port }}
{{- else if contains "ClusterIP" .Values.service.type }}
  export POD_NAME=$(kubectl get pods --namespace {{ .Release.Namespace }} -l "app.kubernetes.io/name={{ include "myapp.name" . }},app.kubernetes.io/instance={{ .Release.Name }}" -o jsonpath="{.items[0].metadata.name}")
  export CONTAINER_PORT=$(kubectl get pod --namespace {{ .Release.Namespace }} $POD_NAME -o jsonpath="{.spec.containers[0].ports[0].containerPort}")
  echo "Visit http://127.0.0.1:8080 to use your application"
  kubectl --namespace {{ .Release.Namespace }} port-forward $POD_NAME 8080:$CONTAINER_PORT
{{- end }}`
});
```

### Values Schema Validation

Define JSON schema for values validation:

```typescript
const rutter = new Rutter({
  meta: { name: 'my-app', version: '0.1.0' },
  valuesSchema: {
    type: 'object',
    properties: {
      replicas: {
        type: 'integer',
        minimum: 1,
        maximum: 100,
        description: 'Number of replicas'
      },
      image: {
        type: 'object',
        properties: {
          repository: {
            type: 'string',
            description: 'Container image repository'
          },
          tag: {
            type: 'string',
            description: 'Container image tag'
          },
          pullPolicy: {
            type: 'string',
            enum: ['Always', 'IfNotPresent', 'Never'],
            description: 'Image pull policy'
          }
        },
        required: ['repository', 'tag']
      },
      service: {
        type: 'object',
        properties: {
          type: {
            type: 'string',
            enum: ['ClusterIP', 'NodePort', 'LoadBalancer'],
            description: 'Service type'
          },
          port: {
            type: 'integer',
            minimum: 1,
            maximum: 65535,
            description: 'Service port'
          }
        }
      }
    },
    required: ['replicas', 'image']
  }
});
```

## Manifest File Organization

### Single Manifest File

Combine all resources into one file:

```typescript
const rutter = new Rutter({
  meta: { name: 'my-app', version: '0.1.0' },
  manifestName: 'application',
  singleManifestFile: true
});

// Generates: templates/application.yaml
```

### Separate Files with Custom Names

Each resource in its own file with custom prefix:

```typescript
const rutter = new Rutter({
  meta: { name: 'my-app', version: '0.1.0' },
  manifestName: 'my-app',
  singleManifestFile: false // default
});

// Generates:
// templates/my-app-deployment-web.yaml
// templates/my-app-service-web.yaml
// templates/my-app-configmap-config.yaml
```

### Default Behavior

Standard Kubernetes resource names:

```typescript
const rutter = new Rutter({
  meta: { name: 'my-app', version: '0.1.0' }
  // No manifestName specified
});

// Generates:
// templates/deployment-web.yaml
// templates/service-web.yaml
// templates/configmap-config.yaml
```

## Dynamic Value Overrides

### Runtime Value Setting

Override values programmatically:

```typescript
const rutter = new Rutter({
  meta: { name: 'my-app', version: '0.1.0' },
  defaultValues: {
    replicas: 2,
    image: { tag: 'latest' }
  }
});

// Set values dynamically (from CLI --set flags)
rutter.setValues({
  'replicas': '5',
  'image.tag': 'v2.0.0',
  'service.port': '8080'
});
```

**Value Parsing:**

- JSON objects: `'{"debug":true}'` → `{debug: true}`
- Arrays: `'["prod","web"]'` → `["prod", "web"]`
- Booleans: `'true'` → `true`
- Numbers: `'42'` → `42`
- Strings: `'hello'` → `"hello"`

## Best Practices

### 1. Environment Separation

```typescript
// ✅ Good: Clear environment separation
envValues: {
  dev: { replicas: 1, resources: { requests: { memory: '64Mi' } } },
  prod: { replicas: 5, resources: { requests: { memory: '512Mi' } } }
}

// ❌ Bad: Mixed concerns
envValues: {
  dev: { replicas: 1, prodFeature: true }
}
```

### 2. Resource Limits

```typescript
// ✅ Good: Always set resource limits
defaultValues: {
  resources: {
    requests: { cpu: '100m', memory: '128Mi' },
    limits: { cpu: '500m', memory: '512Mi' }
  }
}

// ❌ Bad: No resource limits
defaultValues: {
  resources: {}
}
```

### 3. Security Defaults

```typescript
// ✅ Good: Secure defaults
defaultValues: {
  securityContext: {
    runAsNonRoot: true,
    runAsUser: 1000,
    readOnlyRootFilesystem: true
  },
  podSecurityContext: {
    fsGroup: 2000
  }
}
```

### 4. Validation

```typescript
// ✅ Good: Include schema validation
valuesSchema: {
  type: 'object',
  properties: {
    replicas: { type: 'integer', minimum: 1 }
  },
  required: ['replicas']
}
```

## Next Steps

- **[Helm Templating](Helm-Templating)** - Use values in templates
- **[Kubernetes Resources](Kubernetes-Resources)** - Add resources to charts
- **[Examples](Examples)** - See complete configurations
