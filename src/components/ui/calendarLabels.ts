export type AddToCalendarLabels = {
  apple: string;
  google: string;
  outlook: string;
  file: string;
  /** Names the menu for assistive tech. */
  menu: string;
  /** Under Google and Outlook when they add a whole programme as one entry. */
  wholeHint: string;
};

/** Norwegian, for the sections that are not translated. Translated pages pass their own. */
export const NB_CALENDAR_LABELS: AddToCalendarLabels = {
  apple: 'Apple Kalender',
  google: 'Google Kalender',
  outlook: 'Outlook',
  file: 'Last ned .ics-fil',
  menu: 'Velg kalender',
  wholeHint: 'Hele arrangementet som én oppføring',
};
