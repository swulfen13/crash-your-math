import katex from 'katex'
import { Fragment } from 'react'

/** Renders text with inline LaTeX between single $…$ and **bold** segments. */
export function MathText({ text, className = '' }: { text: string; className?: string }) {
  const parts = text.split(/(\$[^$]+\$)/g)
  return (
    <span className={`whitespace-pre-wrap ${className}`}>
      {parts.map((part, i) => {
        if (part.length > 2 && part.startsWith('$') && part.endsWith('$')) {
          const html = katex.renderToString(part.slice(1, -1), { throwOnError: false })
          return <span key={i} dangerouslySetInnerHTML={{ __html: html }} />
        }
        return (
          <Fragment key={i}>
            {part.split(/(\*\*[^*]+\*\*)/g).map((seg, j) =>
              seg.startsWith('**') && seg.endsWith('**') && seg.length > 4 ? (
                <strong key={j} className="font-semibold">{seg.slice(2, -2)}</strong>
              ) : (
                <Fragment key={j}>{seg}</Fragment>
              ),
            )}
          </Fragment>
        )
      })}
    </span>
  )
}
