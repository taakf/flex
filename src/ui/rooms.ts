import type { Room } from '@/engine/types'

/* The colour of the room. All photographs were taken in the same brown one: in the others only the wall and the floor take on a colour.
   She, the light on her and the light in the muscle stay as they are. The colours of the buttons and of the sheet stand in index.css. */

export interface Colour {
  id: Room
  name: string
  /** what the brightness of the wall is multiplied with, in red, green and blue. Nothing: as it was photographed */
  tone?: [number, number, number]
  /** the dark around the picture, the same as --bg */
  ground: string
  /** the dot in the settings */
  dot: string
}
export const COLOURS: Colour[] = [
  { id: 'brown', name: 'Brown', ground: '#0b0908', dot: '#8f5f42' },
  { id: 'blue', name: 'Blue', tone: [0.7, 0.99, 1.52], ground: '#07090d', dot: '#46688c' },
  { id: 'burgundy', name: 'Burgundy', tone: [1.6, 0.73, 0.79], ground: '#0c0709', dot: '#86384a' },
  { id: 'grey', name: 'Grey', tone: [1.03, 1, 0.93], ground: '#090908', dot: '#85827c' },
]
export const colourOf = (id: Room | undefined): Colour => COLOURS.find((c) => c.id === id) ?? COLOURS[0]
/** #rrggbb as three numbers from 0 to 1 */
export const light = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
