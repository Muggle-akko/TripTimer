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
  collapsed: { min: 70, max: 104, padding: 14 },
  expanded: { min: 560, max: 780, padding: 18 },
  sheet: { min: 560, max: 720, padding: 22 },
} as const satisfies Record<DesktopHeightState, { max: number; min: number; padding: number }>;

export const desktopWidthBounds = {
  min: 300,
  max: 560,
  step: 10,
} as const;

const collapsedEstimateBaseHeight = 78;
const collapsedEstimateAnchorWidth = 360;
const collapsedEstimateWidthFactor = 0.04;

function clampDesktopHeight(height: number, state: DesktopHeightState) {
  const bounds = desktopHeightBounds[state];
  return Math.round(Math.min(bounds.max, Math.max(bounds.min, height)));
}

export function clampDesktopWidth(width: number) {
  const { max, min, step } = desktopWidthBounds;
  return Math.min(max, Math.max(min, Math.round(width / step) * step));
}

export function estimateDesktopHeight(width: number, state: DesktopHeightState) {
  if (state === "sheet") {
    return clampDesktopHeight(width * 1.28, state);
  }

  if (state === "expanded") {
    return clampDesktopHeight(740, state);
  }

  return clampDesktopHeight(
    collapsedEstimateBaseHeight +
      Math.max(0, width - collapsedEstimateAnchorWidth) * collapsedEstimateWidthFactor,
    state
  );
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

export function fitDesktopHeightToWorkArea(height: number, workAreaHeight: number, margin = 10) {
  return Math.max(desktopHeightBounds.collapsed.min, Math.min(height, Math.floor(workAreaHeight - margin * 2)));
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
