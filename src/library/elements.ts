export interface Element {
  name: string
  fill: string
  /** Radius in the drawing, relative to the others. */
  size: number
}

export const elements: Record<string, Element> = {
  H: { name: 'hydrogen', fill: '#fdfefe', size: 0.8 },
  O: { name: 'oxygen', fill: '#ef8f86', size: 1.1 },
  C: { name: 'carbon', fill: '#9aa6bd', size: 1.15 },
  N: { name: 'nitrogen', fill: '#8fb4f0', size: 1.1 },
  Na: { name: 'sodium', fill: '#c9b3ea', size: 1.25 },
  Cl: { name: 'chlorine', fill: '#9fd8a0', size: 1.2 },
  Mg: { name: 'magnesium', fill: '#cfe39a', size: 1.2 },
  Li: { name: 'lithium', fill: '#e6b8d8', size: 1.1 },
  K: { name: 'potassium', fill: '#b9a2e0', size: 1.3 },
  Ca: { name: 'calcium', fill: '#d9dcc0', size: 1.25 },
  Al: { name: 'aluminium', fill: '#cdd5de', size: 1.2 },
  Zn: { name: 'zinc', fill: '#b3c3d6', size: 1.2 },
  Cu: { name: 'copper', fill: '#e8a27c', size: 1.2 },
  Ag: { name: 'silver', fill: '#e3e8ee', size: 1.25 },
  F: { name: 'fluorine', fill: '#c6ecc0', size: 1.05 },
  S: { name: 'sulfur', fill: '#f3dd7a', size: 1.2 },
  Fe: { name: 'iron', fill: '#e2ab74', size: 1.2 },
}
