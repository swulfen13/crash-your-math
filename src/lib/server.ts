/** False for a purely static site such as GitHub Pages: nobody there can ask Gemini, so everything that needs it is left out. */
export const hasAi = import.meta.env.VITE_NO_AI !== '1'
