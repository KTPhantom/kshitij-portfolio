import { RevealText, Reveal } from './Reveal'
import { DecryptText } from './DecryptText'

/**
 * Shared section header: waypoint index + instrument label above an
 * oversized display title. Hairline rule anchors it to the grid.
 * The title gets `${id}-title` so sections can aria-labelledby it.
 */
export const SectionHead = ({
  id,
  index,
  label,
  title,
  aside,
}: {
  id: string
  index: string
  label: string
  title: string
  aside?: React.ReactNode
}) => (
  <header className="border-t border-line pt-5 mb-[clamp(3rem,8vh,6rem)]">
    <Reveal className="flex flex-wrap gap-3 items-center justify-between label text-mute mb-8">
      <span>
        <DecryptText text={`WP ${index}`} className="text-accent" />
        <span className="mx-3 opacity-50">/</span>
        <DecryptText text={label} />
      </span>
      {aside}
    </Reveal>
    <RevealText
      id={`${id}-title`}
      text={title}
      className="display text-[clamp(3.5rem,11vw,10.5rem)] text-bone max-w-[14ch]"
    />
  </header>
)
