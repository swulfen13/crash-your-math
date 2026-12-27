// No imports here: the server function reads this file too.
export interface ReactionEntry {
  id: string
  title: string
  story: string
  equation: string
}
const r = (id: string, title: string, equation: string, story: string): ReactionEntry => ({ id, title, story, equation })

/** Reactions to choose from. The numbers are missing on purpose; code finds them. */
export const reactions: ReactionEntry[] = [
  r('water', 'Make water', 'H2 + O2 -> H2O', 'Hydrogen burns with oxygen and becomes water.'),
  r('methane', 'Burn natural gas', 'CH4 + O2 -> CO2 + H2O', 'Methane burns with oxygen and becomes carbon dioxide and water.'),
  r('propane', 'Light a gas grill', 'C3H8 + O2 -> CO2 + H2O', 'Propane burns with oxygen and becomes carbon dioxide and water.'),
  r('ethanol', 'Burn alcohol', 'C2H6O + O2 -> CO2 + H2O', 'Ethanol burns with oxygen and becomes carbon dioxide and water.'),
  r('carbon-monoxide', 'Burn carbon monoxide', 'CO + O2 -> CO2', 'In a car exhaust, poisonous carbon monoxide becomes carbon dioxide.'),
  r('photosynthesis', 'Grow a leaf', 'CO2 + H2O -> C6H12O6 + O2', 'Plants turn carbon dioxide and water into sugar and oxygen.'),
  r('ammonia', 'Make ammonia', 'N2 + H2 -> NH3', 'Nitrogen and hydrogen become ammonia, the start of most fertilizer.'),
  r('hydrogen-chloride', 'Make hydrogen chloride', 'H2 + Cl2 -> HCl', 'Hydrogen and chlorine become hydrogen chloride. In water it is hydrochloric acid.'),
  r('peroxide', 'Split hydrogen peroxide', 'H2O2 -> H2O + O2', 'Hydrogen peroxide falls apart into water and oxygen.'),
  r('salt', 'Make table salt', 'Na + Cl2 -> NaCl', 'Sodium reacts with chlorine and becomes table salt.'),
  r('magnesium', 'Burn magnesium', 'Mg + O2 -> MgO', 'Magnesium burns with a bright white flame and becomes magnesium oxide.'),
  r('aluminium', 'Coat aluminium', 'Al + O2 -> Al2O3', 'Aluminium and oxygen form a thin layer that protects the metal.'),
  r('rust', 'Let iron rust', 'Fe + O2 -> Fe2O3', 'Iron and oxygen become iron oxide, the main part of rust.'),
  r('blast-furnace', 'Win iron from ore', 'Fe2O3 + CO -> Fe + CO2', 'In a blast furnace, carbon monoxide takes the oxygen out of iron ore.'),
  r('thermite', 'Weld rails', 'Fe2O3 + Al -> Al2O3 + Fe', 'Aluminium takes the oxygen from iron oxide. It gets so hot that the iron melts.'),
  r('zinc-acid', 'Metal in acid', 'Zn + HCl -> ZnCl2 + H2', 'Zinc dissolves in hydrochloric acid, and hydrogen bubbles up.'),
  r('magnesium-acid', 'Magnesium in acid', 'Mg + HCl -> MgCl2 + H2', 'Magnesium dissolves in hydrochloric acid, and hydrogen bubbles up.'),
  r('sodium-water', 'Sodium in water', 'Na + H2O -> NaOH + H2', 'Sodium races over the water and makes hydrogen and sodium hydroxide.'),
  r('neutral', 'Neutralise an acid', 'H2SO4 + NaOH -> Na2SO4 + H2O', 'Sulfuric acid and sodium hydroxide become a salt and water.'),
  r('lime', 'Dissolve limescale', 'CaCO3 + HCl -> CaCl2 + H2O + CO2', 'Acid dissolves limescale, and carbon dioxide bubbles up.'),
]
