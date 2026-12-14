export function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}

export function circleIntersectsRect(circle, rect) {
  const closestX = clamp(circle.x, rect.x, rect.x + rect.width);
  const closestY = clamp(circle.y, rect.y, rect.y + rect.height);
  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  return dx * dx + dy * dy < circle.radius * circle.radius;
}

export function resolveCircleRect(circle, rect) {
  if (!circleIntersectsRect(circle, rect)) {
    return false;
  }

  const nearestX = clamp(circle.x, rect.x, rect.x + rect.width);
  const nearestY = clamp(circle.y, rect.y, rect.y + rect.height);
  let dx = circle.x - nearestX;
  let dy = circle.y - nearestY;

  if (dx === 0 && dy === 0) {
    const left = circle.x - rect.x;
    const right = rect.x + rect.width - circle.x;
    const top = circle.y - rect.y;
    const bottom = rect.y + rect.height - circle.y;
    const minimum = Math.min(left, right, top, bottom);
    if (minimum === left) circle.x = rect.x - circle.radius;
    else if (minimum === right) circle.x = rect.x + rect.width + circle.radius;
    else if (minimum === top) circle.y = rect.y - circle.radius;
    else circle.y = rect.y + rect.height + circle.radius;
    return true;
  }

  if (Math.abs(dx) > Math.abs(dy)) {
    circle.x = dx > 0 ? rect.x + rect.width + circle.radius : rect.x - circle.radius;
  } else {
    circle.y = dy > 0 ? rect.y + rect.height + circle.radius : rect.y - circle.radius;
  }
  return true;
}