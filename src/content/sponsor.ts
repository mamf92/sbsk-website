// One sponsor site-wide today, so this stays a constant rather than a schema. If a second
// discount partner shows up, promote it to a Sanity singleton next to `gamesHero` — this
// intentionally does not grow a schema for a case that does not exist yet.
export const SPONSOR = {
  name: 'Outland',
  url: 'https://www.outland.no/',
  discountPercent: 15,
  discountCode: 'SBSK15',
};
