import { useState } from 'react';
import { Alert } from '../../../ui/Alert';
import { Button } from '../../../ui/Buttons';
import { MembershipPass } from '../../../ui/MembershipPass';
import { QrCode } from '../../../ui/QrCode';
import { TextLink } from '../../../ui/TextLink';
import { linkClassesInherit } from '../../../ui/Link';
import { useMemberT } from '../../../../i18n';
import { rotateCardToken } from '../../../../supabase/queryHelpers/membershipCard';
import type { Member } from '../../../../supabase/queryHelpers/getMember';
import { cardPayload, formatCardToken } from '../../../../utils/membershipCard';
import { currentSeason } from '../../../../utils/membership';
import { CLUB_EMAIL, CLUB_EMAIL_HREF } from '../../../../utils/contact';
import { errorMessage } from '../../../../utils/errorMessage';

/**
 * «Medlemskort» in the new design (docs/plans/redesign-member-portal.md, decision 8): the pass
 * to show at the door, straight and large, with the help beside it. Same token and rotation as
 * today's tab (`MembershipCardSection`).
 */
export function MemberCardRedesign({
  member,
  paid,
  rotate = rotateCardToken,
}: {
  member: Member | null;
  paid: boolean | null;
  /** For tests; the real RPC otherwise. */
  rotate?: () => Promise<string>;
}) {
  const { t, locale } = useMemberT();
  const [token, setToken] = useState(member?.member_card_token ?? null);
  const [rotating, setRotating] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const season = currentSeason();

  if (!member || !token) {
    return <Alert tone="warning">{t('card.loadFailed')}</Alert>;
  }

  const fullName = `${member.name} ${member.surname}`.trim();
  const status =
    paid === null
      ? t('card.statusUnknown')
      : t(paid ? 'card.statusPaid' : 'card.statusUnpaid', { season });

  const newCode = async () => {
    setRotating(true);
    setMessage(null);
    try {
      setToken(await rotate());
      setMessage({ tone: 'success', text: t('card.rotated') });
    } catch (err: unknown) {
      setMessage({ tone: 'error', text: errorMessage(err, t('card.rotateFailed'), locale) });
    } finally {
      setRotating(false);
    }
  };

  return (
    <div className="grid items-start gap-10 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] md:gap-12">
      <div className="pr-2.5 pb-2.5">
        <MembershipPass
          name={fullName}
          heading={t('card.heading', { season })}
          status={status}
          paid={paid}
          token={formatCardToken(token)}
          qr={
            <QrCode
              value={cardPayload(token)}
              label={t('card.qrLabel', { name: fullName })}
              className="aspect-square w-full"
            />
          }
        />
      </div>
      <div className="font-body flex flex-col gap-8">
        <section aria-labelledby="i-doera" className="flex flex-col gap-2">
          <h2 id="i-doera" className="font-heading text-h3 font-bold">
            {t('card.doorTitle')}
          </h2>
          <p>{t('card.doorText')}</p>
        </section>
        {paid === false && (
          <section aria-labelledby="betaling" className="flex flex-col gap-2">
            <h2 id="betaling" className="font-heading text-h3 font-bold">
              {t('card.payTitle', { season })}
            </h2>
            <p>
              {t('card.payText')}{' '}
              <a href={CLUB_EMAIL_HREF} className={`${linkClassesInherit} underline`}>
                {CLUB_EMAIL}
              </a>
              .
            </p>
            <TextLink to="/bli-medlem">{t('card.payLink')}</TextLink>
          </section>
        )}
        <section aria-labelledby="ny-kode" className="flex flex-col items-start gap-3">
          <h2 id="ny-kode" className="font-heading text-h3 font-bold">
            {t('card.rotateTitle')}
          </h2>
          <p>{t('card.rotateText')}</p>
          {message && <Alert tone={message.tone}>{message.text}</Alert>}
          <Button
            type="button"
            variant="outline"
            size="md"
            loading={rotating}
            onClick={() => void newCode()}
          >
            {t('card.rotate')}
          </Button>
        </section>
      </div>
    </div>
  );
}
