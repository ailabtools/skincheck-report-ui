const isCoordinatePoint = value =>
  value && typeof value === 'object' && Number.isFinite(value.x) && Number.isFinite(value.y);

const pointString = points =>
  points
    .filter(isCoordinatePoint)
    .map(point => `${point.x},${point.y}`)
    .join(' ');

const renderCoordinateData = (
  value,
  path,
  color,
  mode = 'auto',
  keyPrefix = path,
  fineStrokes = false
) => {
  if (!value) return null;

  if (Array.isArray(value)) {
    if (value.length === 0) return null;
    if (value.every(isCoordinatePoint)) {
      const points = pointString(value);
      if (!points) return null;
      if (mode === 'point') {
        const xs = value.map(point => point.x);
        const ys = value.map(point => point.y);
        const width = Math.max(...xs) - Math.min(...xs);
        const height = Math.max(...ys) - Math.min(...ys);
        const isDenseMarkLayer = path.includes('melanin_mark');
        const radius = isDenseMarkLayer
          ? Math.max(6, Math.min(8, Math.max(width, height)))
          : Math.max(5, Math.min(9, Math.max(width, height)));
        return (
          <circle
            key={keyPrefix}
            cx={(Math.min(...xs) + Math.max(...xs)) / 2}
            cy={(Math.min(...ys) + Math.max(...ys)) / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={fineStrokes ? (isDenseMarkLayer ? 1 : 1.25) : 1.5}
            vectorEffect="non-scaling-stroke"
          />
        );
      }
      const isLine = mode === 'line';
      if (fineStrokes) {
        const Shape = isLine ? 'polyline' : 'polygon';
        return (
          <Shape
            key={keyPrefix}
            points={points}
            fill="none"
            stroke={color}
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        );
      }
      return isLine ? (
        <g key={keyPrefix}>
          <polyline
            points={points}
            fill="none"
            stroke="#ffffff"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          <polyline
            points={points}
            fill="none"
            stroke={color}
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </g>
      ) : (
        <g key={keyPrefix}>
          <polygon
            points={points}
            fill="none"
            stroke="#ffffff"
            strokeWidth="8"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          <polygon
            points={points}
            fill={fineStrokes ? 'none' : `${color}22`}
            stroke={color}
            strokeWidth="4"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </g>
      );
    }

    return value.map((item, index) =>
      renderCoordinateData(
        item,
        `${path}.${index}`,
        color,
        mode,
        `${keyPrefix}-${index}`,
        fineStrokes
      )
    );
  }

  if (typeof value !== 'object') return null;

  if (mode === 'point' && Array.isArray(value.rectangle)) {
    return value.rectangle.map((rectangle, index) =>
      renderCoordinateData(
        rectangle,
        `${path}.rectangle.${index}`,
        color,
        'point',
        `${keyPrefix}-point-${index}`,
        fineStrokes
      )
    );
  }

  if (
    Number.isFinite(value.left) &&
    Number.isFinite(value.top) &&
    Number.isFinite(value.width) &&
    Number.isFinite(value.height)
  ) {
    if (mode === 'point') {
      const radius = Math.max(5, Math.min(9, Math.max(value.width, value.height)));
      return (
        <circle
          key={keyPrefix}
          cx={value.left + value.width / 2}
          cy={value.top + value.height / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={fineStrokes ? 1.25 : 1.5}
          vectorEffect="non-scaling-stroke"
        />
      );
    }
    if (fineStrokes) {
      return (
        <rect
          key={keyPrefix}
          x={value.left}
          y={value.top}
          width={value.width}
          height={value.height}
          fill="none"
          stroke={color}
          strokeWidth="1.25"
          strokeDasharray="4 4"
          vectorEffect="non-scaling-stroke"
        />
      );
    }
    return (
      <g key={keyPrefix}>
        <rect
          x={value.left}
          y={value.top}
          width={value.width}
          height={value.height}
          fill="none"
          stroke="#ffffff"
          strokeWidth="8"
          strokeDasharray="10 7"
          vectorEffect="non-scaling-stroke"
        />
        <rect
          x={value.left}
          y={value.top}
          width={value.width}
          height={value.height}
          fill={`${color}12`}
          stroke={color}
          strokeWidth="4"
          strokeDasharray="10 7"
          vectorEffect="non-scaling-stroke"
        />
      </g>
    );
  }

  return Object.entries(value)
    .filter(([key]) => !['description', 'description_en', 'count', 'confidence'].includes(key))
    .map(([key, child]) => {
      const childPath = `${path}.${key}`;
      const childMode = key.includes('outline') || path.includes('cheekbone_mark') ? 'line' : mode;
      return renderCoordinateData(
        child,
        childPath,
        color,
        childMode,
        `${keyPrefix}-${key}`,
        fineStrokes
      );
    });
};

export default function CoordinateOverlay({
  layers,
  color,
  pointMarkerFields = [],
  fineStrokes = false,
  viewBox = '0 0 1672 941',
  label = 'ROI overlay',
}) {
  if (!Array.isArray(layers) || !layers.length) return null;

  const normalizedLayers = layers
    .map(layer => {
      if (Array.isArray(layer) && layer.length >= 2) return layer;
      if (layer && typeof layer === 'object' && layer.field) {
        return [layer.field, layer.value];
      }
      return null;
    })
    .filter(Boolean);

  if (!normalizedLayers.length) return null;

  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid meet"
      aria-label={label}
      role="img"
    >
      {normalizedLayers.map(([key, data]) =>
        renderCoordinateData(
          data,
          key,
          color,
          pointMarkerFields.includes(key) ? 'point' : 'auto',
          key,
          fineStrokes
        )
      )}
    </svg>
  );
}
