import { homeHeroLoader } from '../sanity/queryHelpers/home-hero';
import { frontPagePostLoader, postsLoader } from '../sanity/queryHelpers/posts';
import { upcomingEventsLoader } from '../sanity/queryHelpers/events';
import { calendarFestivalsLoader } from '../sanity/queryHelpers/festivals';
import { bannerGamesLoader } from '../sanity/queryHelpers/games';
import { festivalDayRows } from '../utils/festival';
import { settle } from './settle';

/**
 * The new front page (behind `redesignEnabled`). Same split as `homeLoader`: the hero photo,
 * the posts and the events are independent, so one failing does not take the others down.
 * Festival days join the events as rows, so a festival can be the next highlight. The banner's
 * game boxes are fetched the same way: without them the page simply has no banner.
 */
export async function homeRedesignLoader() {
  const [hero, posts, pinned, events, festivals, games] = await Promise.all([
    settle(homeHeroLoader().then((result) => result.homeHero)),
    settle(postsLoader().then((result) => result.posts)),
    settle(frontPagePostLoader()),
    settle(upcomingEventsLoader()),
    settle(calendarFestivalsLoader()),
    settle(bannerGamesLoader()),
  ]);

  return {
    homeHero: hero.data ?? null,
    posts: posts.data ?? [],
    postsFailed: posts.failed,
    /** «Forsidenyhet»: the pinned post, or null to fall back on the newest post. */
    pinnedPost: pinned.data ?? null,
    // Like `calendarLoader`: festival days alone would pass for the whole programme and put a
    // festival day in the hero's place instead of the festival.
    events: events.failed
      ? []
      : [...(events.data ?? []), ...(festivals.data ?? []).flatMap(festivalDayRows)],
    eventsFailed: events.failed,
    /** The boxes on the banner under the header. None (or a failed fetch) hides the banner. */
    bannerGames: games.data ?? [],
  };
}

export type HomeRedesignData = Awaited<ReturnType<typeof homeRedesignLoader>>;
