// No imports here: the server function reads this file too.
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
  He: { name: 'helium', fill: '#e4f1f6', size: 0.85 },
  Be: { name: 'beryllium', fill: '#d3e3b0', size: 1.05 },
  B: { name: 'boron', fill: '#f1c5b0', size: 1.05 },
  Ne: { name: 'neon', fill: '#f6c9d6', size: 0.95 },
  Si: { name: 'silicon', fill: '#d8c9a8', size: 1.2 },
  P: { name: 'phosphorus', fill: '#f4b56b', size: 1.2 },
  Ar: { name: 'argon', fill: '#cfe5f2', size: 1.1 },
  Ti: { name: 'titanium', fill: '#c9ced8', size: 1.2 },
  Cr: { name: 'chromium', fill: '#b9c7c9', size: 1.2 },
  Mn: { name: 'manganese', fill: '#c9b0cf', size: 1.2 },
  Ni: { name: 'nickel', fill: '#c7d3a7', size: 1.2 },
  Br: { name: 'bromine', fill: '#d58a70', size: 1.25 },
  I: { name: 'iodine', fill: '#b48fd0', size: 1.3 },
  Ba: { name: 'barium', fill: '#c4e0c8', size: 1.35 },
  Sn: { name: 'tin', fill: '#c5cbd0', size: 1.25 },
  Pb: { name: 'lead', fill: '#a7a9b5', size: 1.3 },
  Au: { name: 'gold', fill: '#f0cf62', size: 1.25 },
  Hg: { name: 'mercury', fill: '#d3d9e0', size: 1.25 },
  Pt: { name: 'platinum', fill: '#dcdfe3', size: 1.25 },
  Co: { name: 'cobalt', fill: '#a9b8e6', size: 1.2 },
  Fe: { name: 'iron', fill: '#e2ab74', size: 1.2 },
}
