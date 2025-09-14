# Basic Chart Example

This page provides a basic example of how to use Timonel to generate Helm charts.

## Installation

To use Timonel, you need to install it globally:

```bash
npm install -g timonel
# or
yarn global add timonel
# or
pnpm add -g timonel
```

## Initialize a new chart

You can initialize a new chart using the `tl init` command:

```bash
tl init my-app
```

This will create a new chart in `charts/my-app/chart.ts`.

## Code

```typescript
import { Rutter, valuesRef, generateHelpersTemplate, conditionalRef, defaultRef, numberRef, conditionalManifest } from '../../src';

export default function synth(outDir: string) {
  const rutter = new Rutter({
    meta: {
      name: 'basic-chart',
      version: '1.0.0',
      description: 'A basic Helm chart generated with Timonel',
    },
    namespace: valuesRef('namespace'),
    defaultValues: {
      replicaCount: 2,
      namespace: 'default',
      createNamespace: true,
      environment: 'development',
      'cost-center': 'engineering',
      image: {
        repository: 'nginx',
        tag: 'latest',
        pullPolicy: 'IfNotPresent',
      },
      service: {
        type: 'LoadBalancer',
        port: 80,
        targetPort: 8080,
      },
    },
    helpersTpl: generateHelpersTemplate(),
  });

  const label = { app: 'my-app' };

  // Add namespace with conditional creation
  rutter.addConditionalManifest(
    {
      apiVersion: 'v1',
      kind: 'Namespace',
      metadata: {
        name: valuesRef('namespace'),
        labels: {
          'app.kubernetes.io/instance': '{{ .Release.Name }}',
          environment: conditionalRef('environment', 'environment'),
          'cost-center': conditionalRef('cost-center', 'cost-center'),
          'managed-by': 'timonel',
          'app.kubernetes.io/name': '{{ .Chart.Name }}',
          'app.kubernetes.io/version': '{{ .Chart.AppVersion }}',
          'app.kubernetes.io/managed-by': '{{ .Release.Service }}',
          'helm.sh/chart': '{{ .Chart.Name }}-{{ .Chart.Version | replace "+" "_" }}',
        },
      },
    },
    'createNamespace',
    'namespace',
  );

  rutter.addManifest(
    {
      apiVersion: 'v1',
      kind: 'ConfigMap',
      metadata: { 
        name: defaultRef('configmap.name', 'my-configmap'), 
        namespace: valuesRef('namespace'),
        // Annotations condicionales
        annotations: {
          'app.kubernetes.io/managed-by': 'timonel',
          'config.version': conditionalRef('configVersion', 'versioning.enabled'),
        },
      },
      data: {
        key: defaultRef('configmap.data.key', 'value'),
        environment: defaultRef('configmap.data.environment', 'production'),
        'debug.enabled': conditionalRef('debug.enabled', 'debug.enabled'),
        'log.level': defaultRef('logging.level', 'info'),
      },
    },
    'configmap',
  );

  rutter.addManifest(
    {
      apiVersion: 'v1',
      kind: 'Service',
      metadata: { name: 'my-service', namespace: valuesRef('namespace') },
      spec: {
        type: valuesRef('service.type'),
        ports: [
          {
            port: valuesRef('service.port'),
            targetPort: valuesRef('service.targetPort'),
          },
        ],
        selector: label,
      },
    },
    'service',
  );

  rutter.addManifest(
    {
      apiVersion: 'apps/v1',
      kind: 'Deployment',
      metadata: { name: 'my-deployment', namespace: valuesRef('namespace') },
      spec: {
        replicas: numberRef('replicaCount', { defaultValue: 1 }),
        selector: {
          matchLabels: label,
        },
        template: {
          metadata: { labels: label },
          spec: {
            containers: [
              {
                name: 'my-app',
                image: `${valuesRef('image.repository')}:${valuesRef('image.tag')}`,
                imagePullPolicy: defaultRef('image.pullPolicy', 'IfNotPresent'),
                ports: [{ containerPort: valuesRef('service.targetPort') }],
              },
            ],
          },
        },
      },
    },
    'deployment',
  );

  rutter.write(outDir);
}
```

## Synthesize the chart

After initializing your chart, you can synthesize it to generate the Kubernetes manifests:

```bash
timone tl synth my-app
```

This command will execute the `synth` function in your `chart.ts` file and output the generated Kubernetes manifests to the `dist` directory.

## Explanation

This `chart.ts` file defines a basic Helm chart using Timonel. Let's break down the key components:

- **Rutter Initialization**: The `Rutter` class is initialized with metadata for the chart, including its name, version, and description. It also defines a `namespace` that can be dynamically set via `valuesRef('namespace')` and `defaultValues` for various chart parameters like `replicaCount`, `image`, and `service`.

- **`addConditionalManifest` for Namespace**: This function is used to conditionally create a Kubernetes Namespace. The `createNamespace` parameter from `defaultValues` controls whether the Namespace manifest is included in the final Helm chart. It also demonstrates the use of `conditionalRef` to add labels based on conditions.

- **`addManifest` for ConfigMap**: A `ConfigMap` is added to the chart. It uses `defaultRef` to provide default values for `name`, `key`, and `environment` if they are not explicitly provided. `conditionalRef` is used for conditional annotations and data entries.

- **`addManifest` for Service**: A Kubernetes `Service` is defined, exposing the application. It uses `valuesRef` to dynamically set the service type, port, and target port from the chart's values.

- **`addManifest` for Deployment**: A Kubernetes `Deployment` is created to manage the application's pods. It uses `numberRef` for `replicas` with a default value, and `valuesRef` for image details and port configuration.

- **`rutter.write(outDir)`**: Finally, the `rutter.write` method generates the Helm chart files in the specified output directory (`outDir`).
