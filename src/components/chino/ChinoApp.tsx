import { useLayoutEffect, useState, type ReactNode } from 'react';
import { ChinoSidebar } from './ChinoSidebar';
import { ChinoMobileNav } from './ChinoMobileNav';
import { Header } from '../Header';
import { HomeSection } from '../sections/HomeSection';
import { MoviesSection } from '../sections/MoviesSection';
import { SeriesSection } from '../sections/SeriesSection';
import { SettingsPage } from '../sections/SettingsPage';
import { SearchPage } from '../SearchPage';
import { ZapSection } from '../sections/ZapSection';
import { WatchlistSection } from '../sections/WatchlistSection';
import { toApp, stripBase } from '../../lib/basepath';
import { NO_VIEW, framePage, inAppEntry } from '../../lib/addonPages';
import { SCREEN_BAR } from '../../lib/phoneFrame';
import { SETTINGS_WORDS } from '../../lib/chromeWords';
import { leavePage, markEntry } from '../leavePage';
import { ScreenBar } from './ScreenBar';
import { pathOfView } from '../../lib/viewAddress';
import { AddonToaster } from '../addons/AddonActions';
import { NoticesBarEnd, NoticesProvider, NoticesScreen, useNoticesShared } from '../NoticesBell';
import { NOTIFICATION_WORDS } from '../../lib/notices';
import { isNoticesStep, withoutNoticesStep } from '../../lib/noticesScreen';

/** A page inside the frame that is none of the rail's views or the tabs: an
 *  addon's page (docs/chino, addons in the apps, 19.5.3 and 19.5.4). `bar`
 *  is what a phone shows in place of its bar while it shows - the back
 *  arrow and the page's name; the tabs stay. */
export interface FramePage {
  bar: ReactNode;
  body: ReactNode;
}

interface ChinoAppProps {
  /**
   * When the user lands on /search?q=… we mount ChinoApp with this
   * prop set so the search section is the initial view. The shell
   * (sidebar + header + search input) stays present so the user can
   * refine the query or jump back to Home without losing chrome.
   * undefined → no search context, normal Home landing.
   */
  initialSearchQuery?: string;
  /**
   * The view a view's address names (/movies, /watchlist, …, 2.C6), the
   * initial section. Defaults to 'home'.
   */
  initialSection?: string;
  /** A page of an addon's, at its own address: shown in the frame until a
   *  view of the rail or a tab is chosen. */
  page?: FramePage;
}

export function ChinoApp(props: ChinoAppProps = {}) {
  // One list of notifications for the bell, its panel and its screen.
  return (
    <NoticesProvider>
      <Frame {...props} />
    </NoticesProvider>
  );
}

function Frame({ initialSearchQuery, initialSection, page }: ChinoAppProps) {
  const { screen: onNotices, leaveScreen, closeScreen: closeNotices } = useNoticesShared();
  const [activeSection, setActiveSection] = useState(
    page ? NO_VIEW : initialSearchQuery !== undefined ? 'search' : initialSection ?? 'home',
  );
  const onPage = framePage(page, activeSection);

  // A view has an address of its own (2.C6, lib/viewAddress.ts): choosing
  // it pushes that address, so a reload, a link or back lands on it, and
  // leaves the search's (/search?q=…) or an addon's page's address behind.
  // pushState is enough: the inner state has already advanced; a step back
  // mounts the shell again on the address it goes to (App.tsx).
  const changeSection = (s: string) => {
    // A view chosen leaves the notifications' screen; back comes to it.
    leaveScreen();
    setActiveSection(s);
    const to = pathOfView(s);
    if (to === null) return;
    const path = stripBase(window.location.pathname);
    // The entry says it was reached from the app, so a screen's back arrow
    // steps back to it (settings on a phone, 2.C5).
    if (path !== to || window.location.search) window.history.pushState(inAppEntry(), '', toApp(to));
    // The same view's address, nothing pushed: the screen's step becomes
    // the view's again, so a reload doesn't bring the screen back.
    else if (isNoticesStep(window.history.state)) window.history.replaceState(withoutNoticesStep(window.history.state), '');
  };

  // Settings on a phone: the back arrow and its name in place of the bar,
  // the tabs stay (docs/chino, the frame, 2.4.1; 2.C5). Its entry keeps how
  // it was reached, so the arrow goes back to the screen it was opened
  // from, or home where it was opened from elsewhere.
  const onSettings = !onPage && activeSection === 'settings';
  useLayoutEffect(() => {
    if (onSettings) markEntry();
  }, [onSettings]);
  // The notifications on a phone: a screen of its own, the back arrow,
  // "notifications" and mark all read in place of the bar, the tabs
  // staying (docs/chino, notifications 15.4; 15.C6).
  const screenBar = onNotices
    ? (
        <ScreenBar onBack={closeNotices}>
          <h1 className={SCREEN_BAR.name}>{NOTIFICATION_WORDS.name}</h1>
          <NoticesBarEnd />
        </ScreenBar>
      )
    : onPage
    ? onPage.bar
    : onSettings
      ? (
          <ScreenBar onBack={leavePage}>
            <h1 className={SCREEN_BAR.name}>{SETTINGS_WORDS.heading}</h1>
          </ScreenBar>
        )
      : null;

  // While the notifications' screen shows, no view is current.
  const shownView = onNotices ? NO_VIEW : activeSection;

  const renderSection = () => {
    if (onNotices) return <NoticesScreen />;
    if (onPage) return onPage.body;
    switch (activeSection) {
      case 'home':
        return <HomeSection onNavigate={changeSection} />;
      case 'movies':
        return <MoviesSection />;
      case 'series':
        return <SeriesSection />;
      case 'watchlist':
        return <WatchlistSection />;
      case 'settings':
        return <SettingsPage />;
      case 'search':
        return <SearchPage query={initialSearchQuery ?? ''} />;
      case 'zap':
        return <ZapSection />;
      default:
        return <HomeSection onNavigate={changeSection} />;
    }
  };

  return (
    <div className="size-full flex bg-chino-bg text-white">
      <ChinoSidebar activeSection={shownView} onSectionChange={changeSection} />

      <div className="flex-1 flex flex-col overflow-hidden">
        {screenBar ? (
          <>
            {/* A phone shows the screen's own bar in place of its bar. */}
            <div className="hidden md:block">
              <Header onSettings={() => changeSection('settings')} onHome={() => changeSection('home')} view={shownView} />
            </div>
            {screenBar}
          </>
        ) : (
          <Header onSettings={() => changeSection('settings')} onHome={() => changeSection('home')} view={shownView} />
        )}

        {/* Below md, the room the phone's bottom bar covers: its 56 px
            and the home indicator's inset under it (index.css). */}
        <main className="flex-1 overflow-y-auto pb-[var(--chino-bottom-bar)] md:pb-0">
          {/* p-4 (1rem) on all breakpoints so the section content
              lines up with the search bar's px-4 (1rem) in Header —
              no jog between header content and main content edges. */}
          <div className="p-4">
            {renderSection()}
          </div>
        </main>

        <ChinoMobileNav activeSection={shownView} onSectionChange={changeSection} />
      </div>
      {/* The toasts of an addon's actions, there before the first (19.7),
          and gone with the page: a view of the rail or a tab takes them. */}
      {onPage ? <AddonToaster /> : null}
    </div>
  );
}
