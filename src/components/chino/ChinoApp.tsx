import { useState, type ReactNode } from 'react';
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
import { NO_VIEW, framePage } from '../../lib/addonPages';
import { pathOfView } from '../../lib/viewAddress';
import { AddonToaster } from '../addons/AddonActions';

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

export function ChinoApp({ initialSearchQuery, initialSection, page }: ChinoAppProps = {}) {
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
    setActiveSection(s);
    const to = pathOfView(s);
    if (to === null) return;
    const path = stripBase(window.location.pathname);
    if (path !== to || window.location.search) window.history.pushState({}, '', toApp(to));
  };

  const renderSection = () => {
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
      <ChinoSidebar activeSection={activeSection} onSectionChange={changeSection} />

      <div className="flex-1 flex flex-col overflow-hidden">
        {onPage ? (
          <>
            {/* A phone shows the page's own bar in place of its bar. */}
            <div className="hidden md:block">
              <Header onSettings={() => changeSection('settings')} onHome={() => changeSection('home')} view={activeSection} />
            </div>
            {onPage.bar}
          </>
        ) : (
          <Header onSettings={() => changeSection('settings')} onHome={() => changeSection('home')} view={activeSection} />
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

        <ChinoMobileNav activeSection={activeSection} onSectionChange={changeSection} />
      </div>
      {/* The toasts of an addon's actions, there before the first (19.7),
          and gone with the page: a view of the rail or a tab takes them. */}
      {onPage ? <AddonToaster /> : null}
    </div>
  );
}
