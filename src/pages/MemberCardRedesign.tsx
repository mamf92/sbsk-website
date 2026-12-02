import { useLoaderData } from 'react-router-dom';
import { MemberCardRedesign as Card } from '../components/sections/redesign/member/MemberCardRedesign';
import type { MemberCardData } from '../loaders/member-card-loader';

/** Min side's «Medlemskort» tab (new design). */
export default function MemberCardRedesign() {
  const { member, paid } = useLoaderData() as MemberCardData;
  // Keyed on the token, so a reload that brings a code rotated elsewhere redraws the card.
  return <Card key={member?.member_card_token} member={member} paid={paid} />;
}
