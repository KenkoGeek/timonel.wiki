# UmbrellaRutter

The `UmbrellaRutter` class in Timonel is responsible for managing Helm umbrella charts. It allows you to define a main chart that includes multiple subcharts, providing a structured way to deploy complex applications with Helm.

## Key Features

- **Subchart Management**: Define and manage dependencies between subcharts.
- **Chart Generation**: Generates the necessary `Chart.yaml` and `values.yaml` files for the umbrella chart.
- **Validation**: Includes validation logic to ensure proper configuration of subcharts and their values.
- **Environment-Specific Values**: Supports environment-specific value overrides for subcharts.

## Usage

To create an instance of `UmbrellaRutter`, you typically use the `createUmbrella` function:

```typescript
import { createUmbrella } from '@timonel/core';

const umbrellaChart = createUmbrella({
  meta: {
    name: 'my-umbrella-app',
    version: '1.0.0',
    description: 'My umbrella application',
  },
  subcharts: [
    {
      name: 'frontend',
      rutter: frontendChartInstance, // An instance of Rutter for the frontend subchart
      values: { /* frontend specific values */ },
    },
    {
      name: 'backend',
      rutter: backendChartInstance, // An instance of Rutter for the backend subchart
      values: { /* backend specific values */ },
    },
  ],
});

// You can then use the umbrellaChart instance to write the chart files
umbrellaChart.write('/path/to/output/directory');
```

## `SubchartSpec` Interface

The `SubchartSpec` interface defines the structure for each subchart within the umbrella chart:

```typescript
interface SubchartSpec {
  name: string; // The name of the subchart
  rutter: Rutter; // The Rutter instance for the subchart
  values?: Record<string, any>; // Optional values to override in the subchart
  condition?: string; // Optional condition for enabling/disabling the subchart
  repository?: string; // Optional repository for the subchart
  version?: string; // Optional version for the subchart
}
```

## Methods

### `write(outputDirectory: string)`

Generates the Helm umbrella chart structure in the specified output directory. This includes:

- `Chart.yaml` for the umbrella chart, listing all subcharts as dependencies.
- `values.yaml` for the umbrella chart, containing combined values from all subcharts and any overrides.
- `NOTES.txt` (if defined).
- Subchart directories containing their respective generated charts.
