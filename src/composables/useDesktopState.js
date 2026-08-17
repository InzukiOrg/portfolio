const GRID = 80

export const WIDGET_COLS = 4
export const WIDGET_ROWS = 2
export const WIDGET_W = GRID * WIDGET_COLS
export const WIDGET_H = GRID * WIDGET_ROWS

export { GRID }

export const ICON_DEFAULTS = {
  browser: { left: 0, top: 0 },
  recycle: { left: 0, top: GRID },
}

export function getWidgetDefaultPosition(viewportWidth = window.innerWidth) {
  const left = Math.max(0, Math.floor((viewportWidth - WIDGET_W) / GRID) * GRID)
  return { left, top: 0 }
}

export function isSameGridCell(a, b) {
  return a.left === b.left && a.top === b.top
}

export function getOccupiedCells(left, top, cols = 1, rows = 1, grid = GRID) {
  const cells = []
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      cells.push({ left: left + col * grid, top: top + row * grid })
    }
  }
  return cells
}

export function areasOverlap(a, aCols, aRows, b, bCols = 1, bRows = 1) {
  const cellsA = getOccupiedCells(a.left, a.top, aCols, aRows)
  const cellsB = getOccupiedCells(b.left, b.top, bCols, bRows)
  return cellsA.some((cellA) => cellsB.some((cellB) => isSameGridCell(cellA, cellB)))
}

export function findFreeArea(placed, cols = 1, rows = 1, grid = GRID) {
  for (let row = 0; row < 30; row++) {
    for (let col = 0; col < 8; col++) {
      const pos = { left: col * grid, top: row * grid }
      const overlaps = placed.some((item) =>
        areasOverlap(pos, cols, rows, item, item.cols, item.rows),
      )
      if (!overlaps) return pos
    }
  }
  return { left: 0, top: 0 }
}

export function initDesktopLayout(items, state, writeFn) {
  const placed = []

  for (const item of items) {
    if (!item.el) continue

    const cols = item.cols ?? 1
    const rows = item.rows ?? 1
    let left = state[item.leftKey]
    let top = state[item.topKey]

    if (left == null || top == null) {
      left = item.defaults.left
      top = item.defaults.top
    }

    const pos = { left, top }
    if (placed.some((p) => areasOverlap(pos, cols, rows, p, p.cols, p.rows))) {
      const free = findFreeArea(placed, cols, rows)
      left = free.left
      top = free.top
      writeFn({ [item.leftKey]: left, [item.topKey]: top })
    }

    placed.push({ left, top, cols, rows })
    item.el.style.position = 'fixed'
    item.el.style.left = `${left}px`
    item.el.style.top = `${top}px`
  }
}
