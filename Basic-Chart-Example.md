# Basic Chart Example

This example demonstrates how to create a basic Helm chart using Timonel.

## Step 1: Create the Chart Directory

First, create a directory for your new chart:

```bash
mkdir -p examples/basic-chart
```

## Step 2: Create the Chart Definition File

Next, create a file named `chart.ts` inside the `examples/basic-chart` directory:

```typescript
import { Rutter, valuesRef, generateHelpersTemplate } from '../../src';

export default function synth(outDir: string) {
  const rutter = new Rutter({
    meta: {
      name: 'basic-chart',
      version: '0.1.0',
    },
    defaultValues: {
      replicaCount: 2,
      image: {
        repository: 'nginx',
        tag: '1.14.2',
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

  rutter.addManifest(
    {
      apiVersion: 'v1',
      kind: 'ConfigMap',
      metadata: { name: 'my-configmap' },
      data: {
        key: 'value',
      },
    },
    'my-configmap',
  );

  rutter.addManifest(
    {
      apiVersion: 'v1',
      kind: 'Service',
      metadata: { name: 'my-service' },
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
    'my-service',
  );

  rutter.addManifest(
    {
      apiVersion: 'apps/v1',
      kind: 'Deployment',
      metadata: { name: 'my-deployment' },
      spec: {
        replicas: valuesRef('replicaCount'),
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
                imagePullPolicy: valuesRef('image.pullPolicy'),
                ports: [{ containerPort: valuesRef('service.targetPort') }],
              },
            ],
          },
        },
      },
    },
    'my-deployment',
  );

  rutter.write(outDir);
}
```

This code defines a chart with a `ConfigMap`, a `Service`, and a `Deployment`. It uses `valuesRef` to create references to values that will be in `values.yaml`, and `generateHelpersTemplate` to include the standard Helm helper templates.

## Step 3: Synthesize the Chart

Now, you can synthesize the chart using the Timonel CLI:

```bash
pnpm exec timonel synth examples/basic-chart examples/basic-chart/dist
```

This command will generate the Helm chart in the `examples/basic-chart/dist` directory.

## Step 4: Verify the Output

You can verify the output by listing the contents of the `dist` directory:

```bash
ls -laR examples/basic-chart/dist
```

You should see the following output:

```
total 32
drwxr-xr-x@ 7 franklingarcia  staff  224 Sep 14 17:07 .
drwxr-xr-x@ 4 franklingarcia  staff  128 Sep 14 16:56 ..
-rw-r--r--@ 1 franklingarcia  staff  147 Sep 14 17:07 .helmignore
-rw-r--r--@ 1 franklingarcia  staff  577 Sep 14 17:02 basic-chart.k8s.yaml
-rw-r--r--@ 1 franklingarcia  staff   66 Sep 14 17:07 Chart.yaml
drwxr-xr-x@ 6 franklingarcia  staff  192 Sep 14 17:07 templates
-rw-r--r--@ 1 franklingarcia  staff  144 Sep 14 17:07 values.yaml

examples/basic-chart/dist/templates:
total 32
-rw-r--r--@ 1 franklingarcia  staff  1201 Sep 14 17:07 _helpers.tpl
drwxr-xr-x@ 6 franklingarcia  staff   192 Sep 14 17:07 .
drwxr-xr-x@ 7 franklingarcia  staff   224 Sep 14 17:07 ..
-rw-r--r--@ 1 franklingarcia  staff   428 Sep 14 17:07 my-configmap.yaml
-rw-r--r--@ 1 franklingarcia  staff   836 Sep 14 17:07 my-deployment.yaml
-rw-r--r--@ 1 franklingarcia  staff   579 Sep 14 17:07 my-service.yaml
```

This shows that the chart has been successfully synthesized into a standard Helm chart structure, including a `values.yaml` file and templates for each manifest.
