import { Fragment } from 'react'

/** Text that breaks only after a comma, a full stop or a question mark, so no line ends in the middle of a thought. */
export function Phrases({ text }: { text: string }) {
  const parts = text.match(/[^,.?:]+[,.?:]*/g) ?? [text]
  return <>{parts.map((p, i) => <Fragment key={i}>{i > 0 && ' '}<span className="inline-block">{p.trim()}</span></Fragment>)}</>
}