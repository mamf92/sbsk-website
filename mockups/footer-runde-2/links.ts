// The footer's links, labels and order exactly as on /v2/ (FooterRedesign, PR #419).

export type Item = { label: string; to?: string; href?: string; bold?: boolean };

export const LISTS: Record<'klubben' | 'partnere' | 'kontakt', { title: string; items: Item[] }> = {
  klubben: {
    title: 'Klubben',
    items: [
      { label: 'Bli medlem nå!', to: '/bli-medlem', bold: true },
      { label: 'Kalender', to: '/kalender' },
      { label: 'Brettspill', to: '/brettspill' },
      { label: 'Om oss', to: '/om-oss' },
      { label: 'Kontakt oss', to: '/kontakt-oss' },
      { label: 'Logg inn', to: '/login' },
    ],
  },
  partnere: {
    title: 'Partnere',
    items: [
      { label: 'Våre partnere', to: '/partnere' },
      { label: 'Outland.no', href: 'https://www.outland.no/' },
      { label: 'Kjøp spill med rabatt', to: '/brettspill?rabatt' },
      { label: 'Bli støttespiller', to: '/kontakt-oss?stotte' },
    ],
  },
  kontakt: {
    title: 'Kontakt',
    items: [
      { label: 'sbsklubb@hotmail.com', href: 'mailto:sbsklubb@hotmail.com' },
      { label: 'Facebook-gruppa vår', href: 'https://www.facebook.com/' },
    ],
  },
};
