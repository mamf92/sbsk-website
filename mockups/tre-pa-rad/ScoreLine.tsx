/**
 * The score as a short hairline row, the small cousin of `HairlineStats`: label in the list
 * titles' small capitals, number in heading bold, a white/25 hairline between.
 */
export function ScoreLine({
  items,
  tone = 'band',
}: {
  items: { label: string; value: number | string }[];
  /** `band` on the navy footer, `paper` on a cream note. */
  tone?: 'band' | 'paper';
}) {
  const line = tone === 'band' ? 'border-white/25' : 'border-darkestblue/25';
  const label = tone === 'band' ? 'text-white/70' : 'text-darkestblue/75';
  return (
    <dl className="flex items-stretch">
      {items.map((item, i) => (
        <div
          key={item.label}
          className={`flex flex-col gap-0.5 ${i ? `border-l pl-2.5 ${line}` : ''} ${i < items.length - 1 ? 'pr-2.5' : ''}`}
        >
          <dt
            className={`font-heading text-[0.6875rem] font-bold tracking-[0.12em] uppercase ${label}`}
          >
            {item.label}
          </dt>
          <dd className="font-heading text-xl leading-none font-extrabold">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
