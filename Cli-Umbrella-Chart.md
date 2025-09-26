# Creating an Umbrella Chart with Timonel

This document outlines the process of creating an umbrella Helm chart using Timonel's `tl umbrella init`
  command, demonstrating how to structure a multi-service application with shared configurations and
  individual subcharts.

## 1. Initialize the Umbrella Chart

First, navigate to the `examples` directory and use the `tl umbrella init` command to create a new
umbrella chart project. This command sets up the basic directory structure and configuration files.

```bash
tl umbrella init my-umbrella-chart
```

This will create a new directory `my-umbrella-chart` with the following structure:

```bash
my-umbrella-chart/
├── charts/
│   ├── backend/
│   │   └── chart.ts
│   └── frontend/
│       └── chart.ts
├── umbrella.config.json
└── umbrella.ts
```

## 2. Configuration (`umbrella.config.json`)

The `umbrella.config.json` file defines the metadata for your umbrella chart and lists the subcharts
  it will manage.

```json
{
  "chart": {
    "name": "my-umbrella-chart",
    "version": "0.1.0",
    "description": "my-umbrella-chart umbrella chart"
  },
  "subcharts": [
    {
      "name": "backend",
      "version": "1.0.0",
      "chartPath": "charts/backend/chart.ts"
    },
    {
      "name": "frontend",
      "version": "1.0.0",
      "chartPath": "charts/frontend/chart.ts"
    }
  ]
}
```

- **`chart`**: Defines the main umbrella chart's name, version, and description.
- **`subcharts`**: An array listing each subchart. Each subchart entry specifies its `name`, `version`,
and the `chartPath` to its Timonel chart definition file.

## 3. Umbrella Chart Definition (`umbrella.ts`)

The `umbrella.ts` file is the entry point for synthesizing your umbrella chart. It uses `UmbrellaChart`
from `timonel` to combine the subcharts defined in `umbrella.config.json`.

```typescript
import { App } from 'cdk8s';
import { UmbrellaChart } from 'timonel';
import config from './umbrella.config.json';

export function synth() {
  const app = new App({
    outdir: 'dist',
  });

  new UmbrellaChart(app, config.chart.name, {
    chart: config.chart,
    subcharts: config.subcharts,
  });

  app.synth();
}

// Auto-execute when run directly
if (import.meta.url === new URL(import.meta.url).href) {
  synth();
}
```

- This file initializes a `cdk8s.App` and then creates an `UmbrellaChart` instance, passing the
  configuration from `umbrella.config.json`.
- `app.synth()` generates the Helm chart files into the `dist` directory.
- The `outdir: 'dist'` ensures that the generated Helm chart is placed in a `dist` folder relative
  to `my-umbrella-chart`.

## 4. Subchart Definitions

Each subchart (`backend` and `frontend`) has its own `chart.ts` file, defining the Kubernetes
  resources for that specific service.

### `charts/backend/chart.ts`

This file defines the `backend` service using `Rutter` and `addManifest()` from `timonel`.

```typescript
import { App } from 'cdk8s';
import { Rutter } from 'timonel';

/**
 * Creates a new chart with simple Rutter implementation
 * @returns Rutter instance for Helm chart generation
 * @since 2.11.0
 */
export default function createChart() {
  const app = new App({ outdir: 'dist' });

  const rutter = new Rutter({
    meta: {
      name: 'backend',
      version: '1.0.0',
      description: 'backend subchart'
    },
    scope: app,
    defaultValues: {
      appName: 'backend',
      image: 'nginx:latest',
      port: 80,
      replicas: 1,
    },
  });

  // Add simple deployment
  rutter.addManifest({
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    metadata: {
      name: 'backend',
      labels: {
        'app.kubernetes.io/name': 'backend'
      }
    },
    spec: {
      replicas: 1,
      selector: {
        matchLabels: {
          'app.kubernetes.io/name': 'backend'
        }
      },
      template: {
        metadata: {
          labels: {
            'app.kubernetes.io/name': 'backend'
          }
        },
        spec: {
          containers: [{
            name: 'backend',
            image: 'nginx:latest',
            ports: [{
              containerPort: 80
            }],
            env: [
              { name: 'APP_NAME', value: 'backend' },
              { name: 'PORT', value: '80' }
            ]
          }]
        }
      }
    }
  }, 'deployment');

  // Add Service
  rutter.addManifest({
    apiVersion: 'v1',
    kind: 'Service',
    metadata: {
      name: 'backend',
      labels: {
        'app.kubernetes.io/name': 'backend'
      }
    },
    spec: {
      type: 'ClusterIP',
      ports: [{
        port: 80,
        targetPort: 80,
        protocol: 'TCP',
        name: 'http'
      }],
      selector: {
        'app.kubernetes.io/name': 'backend'
      }
    }
  }, 'service');

  return rutter;
}

// Auto-execute when run directly
if (import.meta.url === new URL(import.meta.url).href) {
  const chart = createChart();
  chart.write('dist');
}
```

- This `chart.ts` defines a `Rutter` instance for the `backend` service with basic configuration.
- Uses `addManifest()` to add Deployment and Service resources with environment variables.
- When synthesized, this will generate the Helm chart for the backend service.

### `charts/frontend/chart.ts`

Similarly, this file defines the `frontend` service using `Rutter` and `addManifest()`.

```typescript
import { App } from 'cdk8s';
import { Rutter } from 'timonel';

/**
 * Creates a new chart with simple Rutter implementation
 * @returns Rutter instance for Helm chart generation
 * @since 2.11.0
 */
export default function createChart() {
  const app = new App({ outdir: 'dist' });

  const rutter = new Rutter({
    meta: {
      name: 'frontend',
      version: '1.0.0',
      description: 'frontend subchart'
    },
    scope: app,
    defaultValues: {
      appName: 'frontend',
      image: 'nginx:latest',
      port: 80,
      replicas: 1,
    },
  });

  // Add simple deployment
  rutter.addManifest({
    apiVersion: 'apps/v1',
    kind: 'Deployment',
    metadata: {
      name: 'frontend',
      labels: {
        'app.kubernetes.io/name': 'frontend'
      }
    },
    spec: {
      replicas: 1,
      selector: {
        matchLabels: {
          'app.kubernetes.io/name': 'frontend'
        }
      },
      template: {
        metadata: {
          labels: {
            'app.kubernetes.io/name': 'frontend'
          }
        },
        spec: {
          containers: [{
            name: 'frontend',
            image: 'nginx:latest',
            ports: [{
              containerPort: 80
            }],
            env: [
              { name: 'APP_NAME', value: 'frontend' },
              { name: 'PORT', value: '80' }
            ]
          }]
        }
      }
    }
  }, 'deployment');

  // Add Service
  rutter.addManifest({
    apiVersion: 'v1',
    kind: 'Service',
    metadata: {
      name: 'frontend',
      labels: {
        'app.kubernetes.io/name': 'frontend'
      }
    },
    spec: {
      type: 'ClusterIP',
      ports: [{
        port: 80,
        targetPort: 80,
        protocol: 'TCP',
        name: 'http'
      }],
      selector: {
        'app.kubernetes.io/name': 'frontend'
      }
    }
  }, 'service');

  return rutter;
}

// Auto-execute when run directly
if (import.meta.url === new URL(import.meta.url).href) {
  const chart = createChart();
  chart.write('dist');
}
```

- This `chart.ts` defines a `Rutter` instance for the `frontend` service with basic configuration.
- Uses `addManifest()` to add Deployment and Service resources with environment variables.
- When synthesized, this will generate the Helm chart for the frontend service.

## 5. Synthesizing the Umbrella Chart

To generate the Helm chart files for the umbrella chart and its subcharts, run the `tl synth` command
  from the `my-umbrella-chart` directory:

```bash
cd my-umbrella-chart/
tl umbrella synth
```

This command will create a `dist/` directory within `my-umbrella-chart`, containing the main
  umbrella chart and its subcharts.

## 6. Generated Helm Chart Files

After synthesis, the `dist/` directory will contain the following files:

```bash
my-umbrella-chart/dist/
├── backend.k8s.yaml
├── Chart.yaml
├── charts/
│   ├── backend/
│   │   ├── Chart.yaml
│   │   ├── templates/
│   │   │   └── deployment.yaml
│   │   └── values.yaml
│   └── frontend/
│       ├── Chart.yaml
│       ├── templates/
│       │   └── deployment.yaml
│       └── values.yaml
├── frontend.k8s.yaml
├── templates/
└── values.yaml
```

### Main Umbrella Chart Files

- **`dist/Chart.yaml`**: The main Helm chart definition for the umbrella chart.

```yaml
apiVersion: v2
name: my-umbrella-chart
description: my-umbrella-chart umbrella chart
type: application
version: 0.1.0
appVersion: 0.1.0
dependencies:
  - name: backend
    version: 1.0.0
    repository: file://./charts/backend
  - name: frontend
    version: 1.0.0
    repository: file://./charts/frontend
```

This `Chart.yaml` lists the `backend` and `frontend` as dependencies, pointing to their respective
  local chart directories within `charts/`.

- **`dist/values.yaml`**: The main `values.yaml` for the umbrella chart. In this example, it's empty
  as subcharts manage their own values.

```yaml
appName: backend
image: nginx:latest
port: 80
replicas: 1
serviceType: ClusterIP
enableIngress: false
ingressHost: example.com
```

- **`dist/backend.k8s.yaml`** and **`dist/frontend.k8s.yaml`**: These files are empty in an umbrella
  chart setup because the actual Kubernetes resources are defined within the subcharts.

### Subchart Helm Files

Each subchart (`backend` and `frontend`) will have its own Helm chart structure within `dist/charts/`.

#### `dist/charts/backend/`

- **`Chart.yaml`**: Defines the backend subchart.

```yaml
apiVersion: v2
name: backend
version: 1.0.0
description: Helm chart for backend
type: application
```

- **`values.yaml`**: Contains the default values for the backend subchart.

```yaml
appName: backend
image: nginx:latest
port: 80
replicas: 1
serviceType: ClusterIP
enableIngress: false
ingressHost: example.com
```

- **`templates/deployment.yaml`**: The Kubernetes Deployment definition for the backend service.

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  labels:
    app: {{ .Values.appName }}
    helm.sh/chart: {{ .Chart.Name }}-{{ .Chart.Version }}
    app.kubernetes.io/name: '{{ include "chart.name" . }}'
    app.kubernetes.io/instance: {{ .Release.Name }}
    app.kubernetes.io/version: {{ .Chart.Version }}
    app.kubernetes.io/managed-by: {{ .Release.Service }}
    app.kubernetes.io/part-of: {{ .Chart.Name }}
  name: {{ .Values.appName }}
spec:
  replicas: {{ .Values.replicas }}
  selector:
    matchLabels:
      app: {{ .Values.appName }}
  template:
    metadata:
      labels:
        app: {{ .Values.appName }}
    spec:
      containers:
        - image: {{ .Values.image }}
          name: app
          ports:
            - containerPort: {{ .Values.port }}
```

#### `dist/charts/frontend/`

- **`Chart.yaml`**: Defines the frontend subchart.

```yaml
apiVersion: v2
name: frontend
version: 1.0.0
description: Helm chart for frontend
type: application
```

- **`values.yaml`**: Contains the default values for the frontend subchart.

```yaml
appName: frontend
image: nginx:latest
port: 80
replicas: 1
serviceType: ClusterIP
enableIngress: false
ingressHost: example.com
```

- **`templates/deployment.yaml`**: The Kubernetes Deployment definition for the frontend service.

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  labels:
    app: {{ .Values.appName }}
    helm.sh/chart: {{ .Chart.Name }}-{{ .Chart.Version }}
    app.kubernetes.io/name: '{{ include "chart.name" . }}'
    app.kubernetes.io/instance: {{ .Release.Name }}
    app.kubernetes.io/version: {{ .Chart.Version }}
    app.kubernetes.io/managed-by: {{ .Release.Service }}
    app.kubernetes.io/part-of: {{ .Chart.Name }}
  name: {{ .Values.appName }}
spec:
  replicas: {{ .Values.replicas }}
  selector:
    matchLabels:
      app: {{ .Values.appName }}
  template:
    metadata:
      labels:
        app: {{ .Values.appName }}
    spec:
      containers:
        - image: {{ .Values.image }}
          name: app
          ports:
            - containerPort: {{ .Values.port }}
```

This detailed documentation covers the creation, configuration, and generated output of an umbrella
  chart using Timonel, including all requested `.ts`, `.json`, and `.yaml` files.
