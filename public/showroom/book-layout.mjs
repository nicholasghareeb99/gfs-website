// Segment reporting takes precedence over the touch-only size heuristic.
export function bookLayout(width, height, segmented, touchOnly) {
  return width >= 761 && width <= 1100 && height < 700 && width > height &&
    (segmented || (height >= 500 && touchOnly));
}
