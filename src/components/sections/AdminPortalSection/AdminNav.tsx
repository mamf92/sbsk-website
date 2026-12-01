import { PortalTabs } from '../../ui/PortalTabs';

/**
 * The board portal's tabs, so the door check-in can be bookmarked on a phone. «Meldinger»
 * carries the number of new contact messages, the board's only notice of them until email
 * (docs/plans/board-inbox.md).
 */
export default function AdminNav({ newMessages = 0 }: { newMessages?: number }) {
  const tabs = [
    { to: '/styreportal', label: 'Oversikt', end: true },
    { to: '/styreportal/meldinger', label: 'Meldinger', count: newMessages },
    { to: '/styreportal/medlemmer', label: 'Medlemmer' },
    { to: '/styreportal/innsjekk', label: 'Innsjekk' },
  ];
  return <PortalTabs label="Styreportal" tabs={tabs} />;
}
