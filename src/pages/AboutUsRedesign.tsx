import { useLoaderData } from 'react-router-dom';
import type { AboutPageTypes } from '../sanity/queryHelpers/about-page';
import type { BoardMemberTypes } from '../sanity/queryHelpers/board-members';
import { urlFor } from '../sanity/sanityImageUrl';
import { PageTitleBand } from '../components/ui/PageTitleBand';
import { Polaroid } from '../components/ui/Polaroid';
import { InfoCard, InfoList, InfoRow } from '../components/ui/InfoCard';
import { SectionHeading } from '../components/ui/SectionHeading';
import { PersonCard } from '../components/ui/PersonCard';
import { TextLink } from '../components/ui/TextLink';
import { Link } from '../components/ui/Link';
import EmptyState from '../components/ui/EmptyState';
import {
  FALLBACK_ABOUT,
  FALLBACK_CLUB_STORY,
} from '../components/sections/AboutUsSection/fallbackAbout';
import { GAME_NIGHT } from '../utils/clubFacts';
import { CLUB_EMAIL, CLUB_EMAIL_HREF } from '../utils/contact';
import { googleMapsUrl } from '../utils/mapUrl';
import { safeExternalUrl } from '../utils/safeUrl';

/**
 * «Om oss» (`/om-oss`) in the new design, behind `redesignEnabled`; see
 * docs/plans/redesign-om-oss.md. The title band answers «Hva er SBSK?» (the front page's hero
 * links here), the story sits beside a «Kort fortalt» card that hands the reader on to the page
 * that acts on each fact, and the board is a band of people.
 *
 * Every `aboutPage` field from the Studio still shows. What is new is what shows without them:
 * no stock photo, no lorem ipsum and no made-up board.
 */
export default function AboutUsRedesign() {
  const { aboutPage, boardMembers, boardFailed } = useLoaderData() as {
    aboutPage: AboutPageTypes | null;
    boardMembers: BoardMemberTypes[];
    boardFailed?: boolean;
  };

  const photoUrl = aboutPage?.image
    ? urlFor(aboutPage.image).width(800).height(600).fit('crop').auto('format').url()
    : undefined;
  const creditName = aboutPage?.imageSource?.imageSourceName?.trim();
  const creditUrl = safeExternalUrl(aboutPage?.imageSource?.imageSourceUrl);

  const story =
    aboutPage?.clubBody && aboutPage.clubBody.some((p) => p?.trim())
      ? aboutPage.clubBody.filter((p) => p?.trim())
      : FALLBACK_CLUB_STORY;
  const boardTitle = aboutPage?.boardTitle || 'Styret';
  const boardIntro = aboutPage?.boardIntro || FALLBACK_ABOUT.boardIntro;

  return (
    <div className="dark:bg-darkestblue bg-white">
      <PageTitleBand
        width="content"
        title={aboutPage?.clubTitle || FALLBACK_ABOUT.clubTitle}
        intro={aboutPage?.clubIntro?.trim() || FALLBACK_ABOUT.clubIntro}
        actions={
          photoUrl && (
            <Polaroid
              className="mr-3 mb-3 w-[calc(100%-0.75rem)] sm:w-80"
              caption={
                creditName ? (
                  <span className="text-sm">
                    Foto:{' '}
                    {creditUrl ? (
                      <Link
                        href={creditUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        variant="inherit"
                        className="underline"
                      >
                        {creditName}
                      </Link>
                    ) : (
                      creditName
                    )}
                  </span>
                ) : undefined
              }
            >
              <img src={photoUrl} alt="" className="h-full w-full object-cover" />
            </Polaroid>
          )
        }
      />

      <div className="max-w-content text-darkestblue mx-auto flex flex-col gap-8 px-4 py-8 sm:px-6 lg:py-10 dark:text-white">
        <InfoCard title="Kort fortalt" className="mr-2.5">
          <InfoList columns>
            <InfoRow label="Spillkvelder">
              <span className="flex flex-col items-start gap-1">
                {GAME_NIGHT.rhythm} fra {GAME_NIGHT.from}. Ingen påmelding.
                <TextLink to="/kalender">Se kalenderen</TextLink>
              </span>
            </InfoRow>
            <InfoRow label="Sted">
              <span className="flex flex-wrap items-baseline gap-x-3">
                {GAME_NIGHT.venue}
                <Link
                  href={googleMapsUrl(GAME_NIGHT.mapQuery)}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="inherit"
                  className="text-sm underline"
                >
                  Vis i kart<span className="sr-only"> (åpnes i ny fane)</span>
                </Link>
              </span>
            </InfoRow>
            <InfoRow label="Medlemskap">
              <span className="flex flex-col items-start gap-1">
                Turneringer som Board Game Masters og rabatt hos partnerne våre.
                <TextLink to="/bli-medlem">Bli medlem</TextLink>
              </span>
            </InfoRow>
            <InfoRow label="Kontakt">
              <span className="flex flex-col items-start gap-1">
                <Link href={CLUB_EMAIL_HREF} variant="inherit" className="break-all underline">
                  {CLUB_EMAIL}
                </Link>
                <TextLink to="/kontakt-oss">Skriv til oss</TextLink>
              </span>
            </InfoRow>
          </InfoList>
        </InfoCard>

        <div className="font-body flex max-w-[68ch] flex-col gap-5 text-lg">
          {story.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
      </div>

      <section
        aria-labelledby="styret"
        // The band's fill decides the cards' shadow colour: navy on cream, white on navy.
        className="bg-cream dark:bg-darkblue surface-light dark:surface-dark border-t border-black dark:border-white/20"
      >
        <div className="max-w-content mx-auto flex flex-col gap-6 px-4 py-10 sm:px-6 lg:py-12">
          <SectionHeading id="styret" kicker="Hvem driver klubben" title={boardTitle} />
          {/* Intro on the left, people on the right: one member then sits beside the text
              instead of as a lone box in an empty row, and eight still read as a list. */}
          <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
            {boardIntro && (
              <p className="font-body text-darkestblue max-w-[60ch] text-lg dark:text-white/90">
                {boardIntro}
              </p>
            )}
            {boardFailed && boardMembers.length === 0 && (
              <EmptyState
                variant="inline"
                title="Fikk ikke hentet styret"
                body="Prøv å laste siden på nytt om litt."
              />
            )}
            {boardMembers.length > 0 && (
              <ul className="flex flex-col gap-5 pr-1.5">
                {boardMembers.map((member) => (
                  <li key={member._id} className="flex">
                    <PersonCard
                      name={member.name}
                      role={member.role}
                      bio={member.bio}
                      imageUrl={
                        member.image
                          ? urlFor(member.image)
                              .width(192)
                              .height(192)
                              .fit('crop')
                              .auto('format')
                              .url()
                          : undefined
                      }
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
