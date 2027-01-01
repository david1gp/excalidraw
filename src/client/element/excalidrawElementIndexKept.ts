export function excalidrawElementIndexKept(keys: readonly (string | undefined)[]): Set<number> {
  const ends: number[] = []
  const previous: (number | undefined)[] = []
  keys.forEach((key, position) => {
    if (key === undefined) return
    let low = 0
    let high = ends.length
    while (low < high) {
      const middle = (low + high) >> 1
      if (keys[ends[middle]!]! < key) low = middle + 1
      else high = middle
    }
    previous[position] = ends[low - 1]
    ends[low] = position
  })
  const kept = new Set<number>()
  for (let position = ends.at(-1); position !== undefined; position = previous[position]) kept.add(position)
  return kept
}
