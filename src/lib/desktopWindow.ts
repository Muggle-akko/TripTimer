export type DesktopHeightState = "collapsed" | "expanded" | "sheet";

export type DesktopPosition = {
  x: number;
  y: number;
};

export type DesktopSize = {
  height: number;
  width: number;
};

export type DesktopWorkArea = DesktopPosition & DesktopSize;

export const desktopHeightBounds = {
  collapsed: { min: 104, max: 142, padding: 34 },
  expanded: { min: 360, max: 450, padding: 24 },
  sheet: { min: 560, max: 720, padding: 22 },
} as const satisfies Record<DesktopHeightState, { max: number; min: number; padding: number }>;

function clampDesktopHeight(height: number, state: DesktopHeightState) {
  const bounds = desktopHeightBounds[state];
  return Math.round(Math.min(bounds.max, Math.max(bounds.min, height)));
}

export function estimateDesktopHeight(width: number, state: DesktopHeightState) {
  if (state === "sheet") {
    return clampDesktopHeight(width * 1.28, state);
  }

  if (state === "expanded") {
    return clampDesktopHeight(width * 0.98, state);
  }

  return clampDesktopHeight(width * 0.27, state);
}

export function resolveDesktopHeight({
  measuredHeight,
  state,
  width,
}: {
  measuredHeight?: number | null;
  state: DesktopHeightState;
  width: number;
}) {
  if (typeof measuredHeight === "number" && Number.isFinite(measuredHeight)) {
    return clampDesktopHeight(measuredHeight + desktopHeightBounds[state].padding, state);
  }

  return estimateDesktopHeight(width, state);
}

export function containWindowInWorkArea({
  margin = 0,
  position,
  windowSize,
  workArea,
}: {
  margin?: number;
  position: DesktopPosition;
  windowSize: DesktopSize;
  workArea: DesktopWorkArea;
}) {
  const workLeft = workArea.x + margin;
  const workTop = workArea.y + margin;
  const workRight = workArea.x + workArea.width - windowSize.width - margin;
  const workBottom = workArea.y + workArea.height - windowSize.height - margin;
  const maxX = Math.max(workLeft, workRight);
  const maxY = Math.max(workTop, workBottom);

  return {
    x: Math.round(Math.min(Math.max(position.x, workLeft), maxX)),
    y: Math.round(Math.min(Math.max(position.y, workTop), maxY)),
  };
}

export function hasDesktopPositionChanged(
  currentPosition: DesktopPosition,
  nextPosition: DesktopPosition,
  tolerance = 2
) {
  return (
    Math.abs(nextPosition.x - currentPosition.x) >= tolerance ||
    Math.abs(nextPosition.y - currentPosition.y) >= tolerance
  );
}
