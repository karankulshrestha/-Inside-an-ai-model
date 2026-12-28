import type { ObjectInfo } from '../store/useStore'
import { OBJECTS } from '../data/objects'

/** Look up the Inspector metadata for a clickable 3D object by id. */
export function getObject(id: string): ObjectInfo {
  return (
    OBJECTS[id] ?? {
      id,
      name: id,
      beginner: 'No description available.',
      engineer: 'No description available.',
      source: 'illustrative',
    }
  )
}
