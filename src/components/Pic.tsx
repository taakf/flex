import { small } from '@/stage/figure'

/** The small still picture of an exercise. If it is not on the phone yet and there is no network, its place stays empty. */
export function Pic({ id, className, lazy }: { id: string; className?: string; lazy?: boolean }) {
  return (
    <img src={small(id)} alt="" loading={lazy ? 'lazy' : undefined} draggable={false} className={className}
      onError={(e) => { e.currentTarget.style.visibility = 'hidden' }} onLoad={(e) => { e.currentTarget.style.visibility = '' }} />
  )
}