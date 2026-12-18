import { SpondCard } from '../../ui/SpondCard';
import { Eyebrow } from '../../ui/Eyebrow';
import { TextLink } from '../../ui/TextLink';
import { linkClassesInherit } from '../../ui/Link';
import { useMemberT } from '../../../i18n';
import { useTranslatedContent } from '../../../hooks/locale/useLocale';
import {
  CLUB_EMAIL,
  CLUB_EMAIL_HREF,
  SPOND_GROUP_CODE,
  SPOND_GROUP_URL,
  SPOND_URL,
} from '../../../utils/contact';

/**
 * `/bli-medlem` while online sign-up is off (the MVP): follow the club on Spond and drop by a
 * game night. Paper on a band, as Kontakt oss: the why and the other ways on the navy band, the
 * Spond steps on a cream sheet. On a phone the sheet comes right after the title.
 */
export default function JoinViaSpondSection({
  groupUrl = SPOND_GROUP_URL,
}: {
  /** The group's invite link; Spond's site while there is none. */
  groupUrl?: string | null;
}) {
  const { t } = useMemberT();
  useTranslatedContent();

  return (
    <section className="bg-darkblue surface-dark dot-pattern w-full flex-1 text-white">
      <div className="max-w-shell mx-auto grid items-start gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-x-12 lg:gap-y-10 lg:py-16">
        <div className="flex flex-col gap-6 lg:col-start-1 lg:row-start-1">
          <Eyebrow>{t('joinPage.eyebrow')}</Eyebrow>
          <h1 className="font-heading text-display font-bold">{t('joinPage.title')}</h1>
          <p className="font-body max-w-[60ch] text-lg text-white/90">{t('joinPage.lead')}</p>
        </div>

        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <SpondCard
            code={SPOND_GROUP_CODE}
            href={groupUrl ?? SPOND_URL}
            labels={{
              title: t('joinPage.spond.title'),
              intro: t('joinPage.spond.intro'),
              steps: [
                t('joinPage.spond.step1'),
                t('joinPage.spond.step2'),
                t('joinPage.spond.step3'),
              ],
              copy: {
                copy: t('joinPage.spond.copy'),
                copied: t('joinPage.spond.copied'),
                failed: t('joinPage.spond.failed'),
              },
              action: groupUrl ? t('joinPage.spond.openGroup') : t('joinPage.spond.openSpond'),
              newTab: t('joinPage.spond.newTab'),
            }}
          />
        </div>

        <div className="flex flex-col gap-3 lg:col-start-1 lg:row-start-2">
          <h2 className="font-heading text-h3 font-bold">{t('joinPage.other.title')}</h2>
          <ul className="font-body flex flex-col border-t border-white/30">
            <li className="flex flex-col gap-1 border-b border-white/30 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
              <span>{t('joinPage.other.nights')}</span>
              <TextLink to="/kalender">{t('joinPage.other.calendarLink')}</TextLink>
            </li>
            <li className="flex flex-col gap-1 border-b border-white/30 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
              <span>{t('joinPage.other.email')}</span>
              <a href={CLUB_EMAIL_HREF} className={`${linkClassesInherit} font-bold underline`}>
                {CLUB_EMAIL}
              </a>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
