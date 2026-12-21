import { useLoaderData } from 'react-router-dom';
import type { HomeRedesignData } from '../loaders/home-redesign-loader';
import { NextEventHero } from '../components/sections/redesign/NextEventHero';
import { GameShelfBanner } from '../components/sections/redesign/GameShelfBanner';
import { NewcomerPath } from '../components/sections/redesign/NewcomerPath';
import { NoticeBoard, NoticeNote } from '../components/sections/redesign/NoticeBoard';
import { PosterGrid } from '../components/sections/redesign/UpcomingHighlights';
import { MemberCorner } from '../components/sections/redesign/MemberCorner';
import { SectionHeading } from '../components/ui/SectionHeading';
import { TextLink } from '../components/ui/TextLink';
import { EventSignUp } from '../components/sections/redesign/EventSignUp';
import { useAuth } from '../hooks/authContext/authContext';
import { useRsvp } from '../hooks/useRsvp';
import { useMemberHome } from '../hooks/useMemberHome';
import { useUnreadPosts } from '../hooks/useUnreadPosts';
import { useFrontPageV1 } from '../hooks/useFrontPageV1';
import { eventSignupEnabled, memberPortalEnabled } from '../utils/featureFlags';
import {
  eventHighlights,
  isSpecialEvent,
  upcomingEvents,
  visitorAttendance,
  takesClubSignUp,
} from '../utils/eventHighlights';
import type { CalendarEventTypes } from '../sanity/queryHelpers/events';

/**
 * The new front page (round 3, behind `redesignEnabled`). Answers the first question most
 * visitors have, «what is on next?», before anything else: the next event of any kind is the hero,
 * split with the club's latest news (the v1 hero, adopted 10 Dec 2026). Then the way in for newcomers,
 * the club's notice board, and the special events to plan for.
 *
 * A signed-in member sees the same page with their own state swapped in: a greeting and sign-up
 * on the hero, their card, numbers and badges instead of «Tre trekk», «Ny» on unread posts, and
 * sign-up with who is coming on the posters.
 */
export default function HomeRedesign() {
  const { homeHero, posts, postsFailed, pinnedPost, events, eventsFailed, bannerGames } =
    useLoaderData() as HomeRedesignData;
  const v1 = useFrontPageV1();
  const { isAuthenticated, user } = useAuth();
  const member = memberPortalEnabled && isAuthenticated && !!user;
  const now = new Date();
  // «Neste arrangement» is the first event coming up, of any kind (Martin, 4 Dec 2026; on the
  // default page too since 10 Dec).
  const next = upcomingEvents(events, now)[0] ?? null;
  const later = upcomingEvents(events, now)
    .filter((event) => event !== next)
    .slice(0, 3);
  // Name what the next event is. A festival day stands for the whole festival.
  const festival = next?.festivalDay
    ? eventHighlights(events, now).find((h) => h.key === `festival:${next.festival?.slug}`)
    : undefined;
  // The hero's event is not a poster as well, as the hero's post is not on Oppslagstavla.
  const highlights = eventHighlights(events, now)
    .filter((h) => h !== festival && h.event !== next)
    .slice(0, 3);
  const headline = next
    ? festival
      ? { title: festival.title, end: festival.end, href: festival.href }
      : { title: isSpecialEvent(next) ? next.title : 'Spillkveld' }
    : undefined;

  const rsvpEvents = [next, ...highlights.map((h) => h.event)].filter(
    (event): event is CalendarEventTypes => !!event && !event.festivalDay,
  );
  // Sign-up buttons and «N kommer» only with event sign-up on (src/config/features.ts).
  const signUp = member && eventSignupEnabled;
  const rsvp = useRsvp(signUp ? rsvpEvents : []);
  const home = useMemberHome(member);
  const isNew = useUnreadPosts(member);
  const firstName = user?.name?.trim() || home?.me?.name || '';
  const fullName = [user?.name, user?.surname].filter(Boolean).join(' ').trim();

  const checkIns = home?.activity.checkIns;
  const sticker =
    checkIns === null || checkIns === undefined
      ? 'Velkommen tilbake!'
      : checkIns === 0
        ? 'Første kveld? Velkommen!'
        : `Kveld nr. ${checkIns + 1} for deg!`;

  // The «Forsidenyhet» post (or the newest) stands beside the next event, and Oppslagstavla
  // below shows the others, so the same note never appears twice.
  const frontPost = pinnedPost ?? posts[0] ?? null;
  const boardPosts = frontPost ? posts.filter((post) => post._id !== frontPost._id) : posts;

  return (
    <div className="dark:bg-darkestblue bg-white">
      <h1 className="sr-only">Stavanger Brettspillklubb</h1>
      {/* Spillhylla: the club's own games as a strip of boxes, so the page opens on what we
          play (Leif's «kjedelig» feedback, banner E, 21 Dec 2026). */}
      <GameShelfBanner games={bannerGames} />
      <NextEventHero
        next={next}
        later={later}
        failed={eventsFailed}
        photo={homeHero?.image}
        now={now}
        headline={headline}
        note={
          frontPost ? (
            <NoticeNote
              post={frontPost}
              tilt="tilt-right"
              lead
              hero
              fresh={isNew(frontPost)}
              headingLevel={2}
            />
          ) : undefined
        }
        member={
          member
            ? {
                eyebrow:
                  next?.category === 'spillkveld'
                    ? 'Din neste spillkveld'
                    : 'Ditt neste arrangement',
                greeting: firstName ? (
                  <p className="font-heading text-orange -mb-2 text-xl font-bold">
                    Hei, {firstName}!
                  </p>
                ) : null,
                actions:
                  signUp && next && takesClubSignUp(next, now) ? (
                    <div className="pt-2">
                      <EventSignUp event={next} rsvp={rsvp} size="lg" />
                    </div>
                  ) : null,
                sticker,
              }
            : undefined
        }
      />
      {/* «Tre trekk» ends in «Bli medlem» and belongs with the member features: /v2/ only
          (Martin, 15 Dec 2026). */}
      {member ? (
        <MemberCorner name={fullName} home={home} />
      ) : (
        memberPortalEnabled && !v1 && <NewcomerPath />
      )}
      {/* With one post, it stands in the hero and the board would be an empty band. */}
      {(boardPosts.length > 0 || postsFailed) && (
        <NoticeBoard posts={boardPosts} failed={postsFailed} isNew={isNew} />
      )}
      {highlights.length > 0 && (
        <section
          aria-labelledby="hoydepunkter"
          className="max-w-shell mx-auto flex flex-col gap-6 px-4 py-10 sm:px-6 lg:py-12"
        >
          <SectionHeading
            id="hoydepunkter"
            kicker="Sett av datoen"
            title="Kommende høydepunkter"
            action={
              <span className="text-darkestblue dark:text-white">
                <TextLink to="/kalender">Hele kalenderen</TextLink>
              </span>
            }
          />
          <PosterGrid
            highlights={highlights}
            attendance={(h) =>
              signUp && h.event && takesClubSignUp(h.event, now)
                ? `${rsvp.attendeesOf(h.event._id).length} kommer`
                : visitorAttendance(h)
            }
            actions={(h) =>
              signUp && h.event && takesClubSignUp(h.event, now) ? (
                <EventSignUp event={h.event} rsvp={rsvp} size="md" />
              ) : undefined
            }
          />
        </section>
      )}
    </div>
  );
}
