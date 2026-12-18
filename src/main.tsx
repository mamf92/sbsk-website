import React from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import type { ShouldRevalidateFunctionArgs } from 'react-router-dom';
import AuthProvider from './hooks/authContext/authProvider';
import { MotionProvider } from './hooks/motion/MotionProvider';
import { ThemeProvider } from './hooks/theme/ThemeProvider';
import './index.css';
import App from './App';
import Home from './pages/Home';
import HomeRedesign from './pages/HomeRedesign';
import { initTheme } from './utils/theme';
import { initMotion } from './utils/motion';
import { recoverFromStaleChunks } from './utils/staleChunkReload';
import { captureInstallPrompt, registerServiceWorker, watchForNewBuild } from './utils/pwa';
import { restoreGithubPagesRoute } from './utils/githubPagesRedirect';
import StudioRoute from './pages/StudioRoute';
import RouteError from './components/sections/RouteError';
import RouteFallback from './components/sections/RouteFallback';
import ForwardToV2 from './pages/ForwardToV2';
import { isV2Build, MEMBER_PATHS, PORTAL_PATHS } from './utils/v2Address';
import { homeLoader } from './loaders/home-loader';
import { homeRedesignLoader } from './loaders/home-redesign-loader';
import { eventsListLoader } from './sanity/queryHelpers/events';
import { allPostsLoader, postDetailLoader } from './sanity/queryHelpers/posts';
import { arrangementLoader, boardGameMastersLoader } from './sanity/queryHelpers/festivals';
import { calendarLoader } from './loaders/calendar-loader';
import { ourGamesLoader } from './loaders/our-games-loader';
import { aboutUsLoader } from './loaders/about-us-loader';
import { becomeAMemberLoader } from './loaders/become-a-member-loader';
import {
  adminCheckInEventLoader,
  adminCheckInListLoader,
  adminMembersLoader,
  adminMessagesLoader,
  adminOverviewLoader,
  adminPortalLoader,
  boardBandLoader,
} from './loaders/admin-portal-loaders';
import { memberPortalLoader } from './loaders/member-portal-loader';
import { memberEventLoader } from './loaders/member-event-loader';
import { memberOverviewLoader } from './loaders/member-overview-loader';
import { memberCardLoader } from './loaders/member-card-loader';
import { onboardingLoader } from './loaders/onboarding-loader';
import { twoFactorChallengeLoader, twoFactorSetupLoader } from './loaders/two-factor-loaders';
import { newPasswordLoader } from './loaders/new-password-loader';
import {
  badgesEnabled,
  gameTablesEnabled,
  memberPortalEnabled,
  portalRoutesEnabled,
  redesignEnabled,
} from './utils/featureFlags';

// Every page below the home page is its own chunk. Lighthouse measured ~58% of the entry bundle
// unused on the home page (#222) — that was thirteen other pages' markup and component trees,
// downloaded and parsed before anything could paint. `<Suspense>` in `App` is what these resolve
// against; React Router runs navigations inside a transition, so the fallback only ever shows on
// a cold load of one of these URLs, never as a flash mid-navigation.
//
// `Home` is deliberately *not* lazy: it is the route the overwhelming majority of visits land on,
// and splitting it would put a second round trip in front of the LCP element this change exists
// to speed up. Loaders stay eager for the same reason — they are small, they are shared, and a
// lazy loader could not start fetching until its chunk had arrived.
//
// `RouteError` and `RouteFallback` are eager on purpose: see their own doc comments.
const Calendar = React.lazy(() => import('./pages/Calendar'));
const CalendarRedesign = React.lazy(() => import('./pages/CalendarRedesign'));
const CalendarAll = React.lazy(() => import('./pages/CalendarAll'));
const BoardGameMasters = React.lazy(() => import('./pages/BoardGameMasters'));
const OurGames = React.lazy(() => import('./pages/OurGames'));
const GamesRedesign = React.lazy(() => import('./pages/GamesRedesign'));
const AboutUs = React.lazy(() => import('./pages/AboutUs'));
const AboutUsRedesign = React.lazy(() => import('./pages/AboutUsRedesign'));
const ContactUsRedesign = React.lazy(() => import('./pages/ContactUsRedesign'));
const ContactUs = React.lazy(() => import('./pages/ContactUs'));
const BecomeAMember = React.lazy(() => import('./pages/BecomeAMember'));
const Event = React.lazy(() => import('./pages/SingleEventPage'));
const Events = React.lazy(() => import('./pages/Events'));
const OurPartners = React.lazy(() => import('./pages/OurPartners'));
const Register = React.lazy(() => import('./pages/Register'));
const PrivacyPolicy = React.lazy(() => import('./pages/PrivacyPolicy'));
const Terms = React.lazy(() => import('./pages/Terms'));
const AccountDeleted = React.lazy(() => import('./pages/AccountDeleted'));
const Login = React.lazy(() => import('./pages/Login'));
const MemberPortal = React.lazy(() => import('./pages/MemberPortal'));
const MemberOverview = React.lazy(() => import('./pages/MemberOverview'));
const MemberCard = React.lazy(() => import('./pages/MemberCard'));
const MemberSettings = React.lazy(() => import('./pages/MemberSettings'));
const MemberEvent = React.lazy(() => import('./pages/MemberEventPage'));
const MemberPortalRedesign = React.lazy(() => import('./pages/MemberPortalRedesign'));
const MemberOverviewRedesign = React.lazy(() => import('./pages/MemberOverviewRedesign'));
const MemberBadges = React.lazy(() => import('./pages/MemberBadges'));
const MemberCardRedesign = React.lazy(() => import('./pages/MemberCardRedesign'));
const MemberSettingsRedesign = React.lazy(() => import('./pages/MemberSettingsRedesign'));
const LoginRedesign = React.lazy(() => import('./pages/LoginRedesign'));
const RegisterRedesign = React.lazy(() => import('./pages/RegisterRedesign'));
const BoardPortal = React.lazy(() => import('./pages/BoardPortal'));
const BoardPortalRedesign = React.lazy(() => import('./pages/BoardPortalRedesign'));
const AdminOverviewRedesign = React.lazy(() => import('./pages/AdminOverviewRedesign'));
const AdminMembersRedesign = React.lazy(() => import('./pages/AdminMembersRedesign'));
const AdminCheckInListRedesign = React.lazy(() => import('./pages/AdminCheckInListRedesign'));
const AdminCheckInRedesign = React.lazy(() => import('./pages/AdminCheckInRedesign'));
const AdminOverview = React.lazy(() => import('./pages/AdminOverview'));
const AdminMembers = React.lazy(() => import('./pages/AdminMembers'));
const AdminMessages = React.lazy(() => import('./pages/AdminMessages'));
const AdminCheckInList = React.lazy(() => import('./pages/AdminCheckInList'));
const AdminCheckIn = React.lazy(() => import('./pages/AdminCheckIn'));
const ForgotPassword = React.lazy(() => import('./pages/ForgotPassword'));
const NewPassword = React.lazy(() => import('./pages/NewPassword'));
const TwoFactorChallenge = React.lazy(() => import('./pages/TwoFactorChallenge'));
const TwoFactorSetup = React.lazy(() => import('./pages/TwoFactorSetup'));
const NotFound = React.lazy(() => import('./pages/NotFound'));
const Post = React.lazy(() => import('./pages/PostPage'));
const Posts = React.lazy(() => import('./pages/Posts'));

// Must run before createBrowserRouter below reads window.location. See public/404.html and
// src/utils/githubPagesRedirect.ts for what this undoes (#22).
restoreGithubPagesRoute();

initTheme();
initMotion();
recoverFromStaleChunks();
captureInstallPrompt();
void registerServiceWorker();
watchForNewBuild();

const router = createBrowserRouter(
  [
    {
      path: '/',
      element: <App />,
      // A failure in the shell itself has no <Outlet /> left to render into, so it needs its own
      // boundary. This is the only case that loses the header and footer.
      errorElement: <RouteError />,
      children: [
        {
          // Pathless, so it adds no segment and renders a bare <Outlet />. Its only job is to be
          // the error boundary every page below shares. It has to sit *inside* App rather than on
          // it: an errorElement replaces the element of the route it is attached to, so putting
          // this on the route above would take Header and Footer down with the page.
          errorElement: <RouteError />,
          // The same reasoning, for the other of the two states a route can be in before it has
          // anything to show. On the first paint the matched page's loader has not resolved yet,
          // and React Router renders the nearest hydrate fallback while it runs — with none
          // anywhere on the tree it renders nothing and warns "No `HydrateFallback` element
          // provided to render during initial hydration" (#222). Attached here rather than to
          // the shell route for the same reason as the errorElement: a fallback on the route
          // above would replace `<App />` and blank the header and footer on every cold load.
          hydrateFallbackElement: <RouteFallback screen />,
          children: [
            // The new front page and calendar replace the old ones where `newDesign` is on (the MVP and
            // /v2/; `VITE_ENABLE_REDESIGN`, see src/config/features.ts).
            redesignEnabled
              ? { index: true, element: <HomeRedesign />, loader: homeRedesignLoader }
              : { index: true, element: <Home />, loader: homeLoader },
            {
              path: 'kalender',
              element: redesignEnabled ? <CalendarRedesign /> : <Calendar />,
              loader: calendarLoader,
            },
            {
              path: 'board-game-masters',
              element: <BoardGameMasters />,
              loader: boardGameMastersLoader,
            },
            redesignEnabled
              ? {
                  path: 'våre-spill',
                  element: <GamesRedesign />,
                  loader: ourGamesLoader,
                  // Search and filters live in the query string and filter the loaded games.
                  shouldRevalidate: ({ currentUrl, nextUrl }: ShouldRevalidateFunctionArgs) =>
                    currentUrl.pathname !== nextUrl.pathname,
                }
              : { path: 'våre-spill', element: <OurGames />, loader: ourGamesLoader },
            {
              path: 'om-oss',
              element: redesignEnabled ? <AboutUsRedesign /> : <AboutUs />,
              loader: aboutUsLoader,
            },
            {
              path: 'kontakt-oss',
              element: redesignEnabled ? <ContactUsRedesign /> : <ContactUs />,
            },
            { path: 'bli-medlem', element: <BecomeAMember />, loader: becomeAMemberLoader },
            { path: 'arrangementer', element: <Events />, loader: eventsListLoader },
            { path: 'arrangementer/:id', element: <Event />, loader: arrangementLoader },
            { path: 'våre-partnere', element: <OurPartners /> },
            { path: 'innlegg/:id', element: <Post />, loader: postDetailLoader },
            ...(redesignEnabled
              ? [
                  {
                    path: 'innlegg',
                    element: <Posts />,
                    loader: allPostsLoader,
                    // Category and search live in the query string and filter the loaded posts;
                    // refetching every post per keystroke would only slow the field down.
                    shouldRevalidate: ({ currentUrl, nextUrl }: ShouldRevalidateFunctionArgs) =>
                      currentUrl.pathname !== nextUrl.pathname,
                  },
                  {
                    path: 'kalender/alle',
                    element: <CalendarAll />,
                    loader: calendarLoader,
                    // Search, filters and the month all live in the query string and filter the
                    // loaded list in the browser. Refetching on each keystroke would hold the
                    // input on the old value until Sanity answered, and drop typed characters.
                    shouldRevalidate: ({ currentUrl, nextUrl }: ShouldRevalidateFunctionArgs) =>
                      currentUrl.pathname !== nextUrl.pathname,
                  },
                ]
              : []),
            // Gated behind #213: no member/board portal for the MVP launch, so these four
            // routes are absent from the production build and fall through to the catch-all
            // 404 below. `memberPortalEnabled` is true in unit tests and the Playwright config
            // so the pages stay covered while hidden. Re-enable by setting
            // VITE_ENABLE_MEMBER_PORTAL=true at build time; VITE_ENABLE_PORTAL_ROUTES=true
            // makes them reachable by URL only, with no header link (board sign-in, phase 2).
            // Member sign-up (code sign-in that creates a login, first-time setup) and the legal
            // texts members accept: only with the full member portal. The board-only portal
            // routes that production runs today must not open sign-up or publish unapproved
            // terms (phase 3 PR 1 review).
            ...(memberPortalEnabled
              ? [
                  {
                    path: 'lag-medlemsprofil',
                    element: redesignEnabled ? <RegisterRedesign /> : <Register />,
                    loader: onboardingLoader,
                  },
                  { path: 'personvern', element: <PrivacyPolicy /> },
                  { path: 'vilkår', element: <Terms /> },
                  { path: 'konto-slettet', element: <AccountDeleted /> },
                ]
              : []),
            ...(portalRoutesEnabled
              ? [
                  { path: 'login', element: redesignEnabled ? <LoginRedesign /> : <Login /> },
                  { path: 'glemt-passord', element: <ForgotPassword /> },
                  { path: 'nytt-passord', element: <NewPassword />, loader: newPasswordLoader },
                  // An event's member page with Spillbordet (docs/plans/phase-7-spillbordet.md):
                  // every event, the level 1 game nights included. New design only, like
                  // Spillbordet itself; members only (requireMember in the loader).
                  ...(redesignEnabled && gameTablesEnabled
                    ? [
                        {
                          path: 'medlemsportal/arrangementer/:id',
                          element: <MemberEvent />,
                          loader: memberEventLoader,
                        },
                      ]
                    : []),
                  // Min side in the new design (docs/plans/redesign-member-portal.md) gets its
                  // own «Merker» tab; the live portal keeps the badges on its overview.
                  redesignEnabled
                    ? {
                        id: 'member-portal',
                        path: 'medlemsportal',
                        element: <MemberPortalRedesign />,
                        loader: memberPortalLoader,
                        children: [
                          {
                            index: true,
                            element: <MemberOverviewRedesign />,
                            loader: memberOverviewLoader,
                          },
                          ...(badgesEnabled ? [{ path: 'merker', element: <MemberBadges /> }] : []),
                          {
                            path: 'medlemskort',
                            element: <MemberCardRedesign />,
                            loader: memberCardLoader,
                          },
                          { path: 'innstillinger', element: <MemberSettingsRedesign /> },
                        ],
                      }
                    : {
                        id: 'member-portal',
                        path: 'medlemsportal',
                        element: <MemberPortal />,
                        loader: memberPortalLoader,
                        children: [
                          {
                            index: true,
                            element: <MemberOverview />,
                            loader: memberOverviewLoader,
                          },
                          {
                            path: 'medlemskort',
                            element: <MemberCard />,
                            loader: memberCardLoader,
                          },
                          { path: 'innstillinger', element: <MemberSettings /> },
                        ],
                      },
                  // The board portal in the new design (docs/plans/redesign-board-portal.md):
                  // same URLs, loaders and gate; the band reads what is waiting on the board.
                  {
                    path: 'styreportal',
                    element: redesignEnabled ? <BoardPortalRedesign /> : <BoardPortal />,
                    loader: redesignEnabled ? boardBandLoader : adminPortalLoader,
                    children: [
                      {
                        index: true,
                        element: redesignEnabled ? <AdminOverviewRedesign /> : <AdminOverview />,
                        loader: adminOverviewLoader,
                      },
                      {
                        path: 'medlemmer',
                        element: redesignEnabled ? <AdminMembersRedesign /> : <AdminMembers />,
                        loader: adminMembersLoader,
                      },
                      {
                        // One route for the list and an open message, so opening a message
                        // keeps the list mounted. Only an action (revalidate) reloads it.
                        path: 'meldinger/:id?',
                        element: <AdminMessages />,
                        loader: adminMessagesLoader,
                        shouldRevalidate: ({
                          currentUrl,
                          nextUrl,
                          defaultShouldRevalidate,
                        }: ShouldRevalidateFunctionArgs) =>
                          currentUrl.pathname === nextUrl.pathname && defaultShouldRevalidate,
                      },
                      {
                        path: 'innsjekk',
                        element: redesignEnabled ? (
                          <AdminCheckInListRedesign />
                        ) : (
                          <AdminCheckInList />
                        ),
                        loader: adminCheckInListLoader,
                      },
                      {
                        path: 'innsjekk/:eventId',
                        element: redesignEnabled ? <AdminCheckInRedesign /> : <AdminCheckIn />,
                        loader: adminCheckInEventLoader,
                      },
                    ],
                  },
                  {
                    path: 'to-faktor',
                    element: <TwoFactorChallenge />,
                    loader: twoFactorChallengeLoader,
                  },
                  {
                    path: 'to-faktor/oppsett',
                    element: <TwoFactorSetup />,
                    loader: twoFactorSetupLoader,
                  },
                ]
              : []),
            // The MVP has no sign-in (src/config/features.ts): its old sign-in and member addresses,
            // bookmarks and emailed links included, open the same page in /v2/.
            ...(!isV2Build
              ? [
                  ...(memberPortalEnabled ? [] : MEMBER_PATHS),
                  ...(portalRoutesEnabled ? [] : PORTAL_PATHS),
                ].map((path) => ({ path, element: <ForwardToV2 /> }))
              : []),
            { path: 'studio/*', element: <StudioRoute /> },
            { path: '*', element: <NotFound /> },
          ],
        },
      ],
    },
  ],
  { basename: import.meta.env.VITE_BASE },
);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      {/* Above the router, not inside `App`: the shell's `errorElement` replaces `<App />`
          entirely, and the error page it renders reads this preference. See MotionProvider
          and ThemeProvider. */}
      <MotionProvider>
        <ThemeProvider>
          <RouterProvider router={router} />
        </ThemeProvider>
      </MotionProvider>
    </AuthProvider>
  </React.StrictMode>,
);
