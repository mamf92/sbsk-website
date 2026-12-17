import { SPONSOR } from './sponsor';

export interface MemberBenefit {
  key: string;
  partner: string;
  url: string;
  /** «15 %», shown as the benefit's headline. */
  discountPercent: number;
  code: string;
}

/**
 * What a member gets from the club's partners, shown on Min side. One partner today, so a list
 * beside the overview; with three or more it becomes its own «Fordeler» tab
 * (docs/plans/redesign-member-portal.md, decision 7). The code is already public in the bundle
 * (Brettspill's «Kjøp» copies it), so listing it here exposes nothing new.
 */
export const MEMBER_BENEFITS: MemberBenefit[] = [
  {
    key: 'outland',
    partner: SPONSOR.name,
    url: SPONSOR.url,
    discountPercent: SPONSOR.discountPercent,
    code: SPONSOR.discountCode,
  },
];
