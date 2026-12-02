import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from 'react'
import { MotionConfig } from 'framer-motion'
import {
  Bell, Building2, ChevronLeft, ChevronRight, GraduationCap, House, Search, Settings2, ShieldCheck, User,
} from 'lucide-react'
import BrandMark from './BrandMark.jsx'
import config from './config.json'
import { WorkspaceTokenContext } from './Fields.jsx'
import { Notice } from './Resources.jsx'
import { getOnboarding } from './ui/accountApi.js'
import GlobalSearch from './ui/GlobalSearch.jsx'
import NotificationBell from './ui/NotificationBell.jsx'
import VerificationGateModal from './ui/VerificationGateModal.jsx'
import './workspace.css'

const Overview = lazy(() => import('./Overview.jsx'))
const OpportunityStudio = lazy(() => import('./OpportunityStudio.jsx'))
const Section = lazy(() => import('./Section.jsx'))
const OnboardingPage = lazy(() => import('./ui/OnboardingPage.jsx'))
const ProfilePage = lazy(() => import('./ui/ProfilePage.jsx'))
const SettingsPage = lazy(() => import('./ui/SettingsPage.jsx'))

const navItems = [
  { slug: '', title: 'Partner Studio', icon: House, lead: config.description },
  { slug: 'onboarding', title: 'Verification', icon: ShieldCheck, lead: 'Upload your organization trust deed and authorization letter for administrator approval.' },
  { slug: 'studio', title: 'Launch Listing', icon: GraduationCap, lead: 'Author external CSR scholarships with AI description assistance.' },
  { slug: 'organizations', title: 'Organizations', icon: Building2, lead: 'Manage authority evidence, versions, and moderation queue.' },
  { slug: 'inbox', title: 'Inbox', icon: Bell, lead: 'Authority updates and moderation notices.' },
  { slug: 'profile', title: 'Profile', icon: User, lead: 'Partner organisation profile and bio generator.' },
  { slug: 'settings', title: 'Settings', icon: Settings2, lead: 'Display scale, alerts, language, and security.' },
]

const subscribeRoute = cb => { window.addEventListener('hashchange', cb); return () => window.removeEventListener('hashchange', cb) }
const getRoute = () => window.location.hash

export default function Workspace({ session, signOut }) {
  const hash = useSyncExternalStore(subscribeRoute, getRoute)
  const route = hash.replace(/^#\/?/, '').split('?')[0].replace(/\/$/, '')
  const active = navItems.find(item => item.slug === route) || config.sections.find(s => s.slug === route) || navItems[0]

  const [collapsed, setCollapsed] = useState(false)
  const [epoch, setEpoch] = useState(0)
  const [searchOpen, setSearchOpen] = useState(false)
  const [gateOpen, setGateOpen] = useState(false)
  const [onboarding, setOnboarding] = useState(null)
  const [displayPrefs, setDisplayPrefs] = useState({ fontScale: 100, density: 'comfortable' })

  const runtime = {
    token: session?.accessToken,
    claims: session?.claims,
    epoch,
    onboarding,
    refresh: () => setEpoch(v => v + 1),
    onVerificationRequired: () => setGateOpen(true),
  }

  useEffect(() => {
    if (!runtime.token) return
    getOnboarding(runtime.token).then(setOnboarding).catch(() => {})
  }, [runtime.token, epoch])

  useEffect(() => {
    document.title = `${active.title} | CertiScholar Partner Studio`
    window.scrollTo(0, 0)
  }, [route, active])

  function renderPage() {
    if (!route) return <Overview config={config} runtime={runtime} onVerificationRequired={() => setGateOpen(true)} />
    if (route === 'studio') return <OpportunityStudio runtime={runtime} onVerificationRequired={() => setGateOpen(true)} />
    if (route === 'onboarding') return <OnboardingPage config={config} runtime={runtime} onVerifiedChange={setOnboarding} />
    if (route === 'profile') return <ProfilePage config={config} runtime={runtime} />
    if (route === 'settings') return <SettingsPage config={config} runtime={runtime} signOut={signOut} displayPrefs={displayPrefs} onDisplayChange={setDisplayPrefs} />
    const section = config.sections.find(s => s.slug === route)
    return section ? <Section section={section} runtime={runtime} /> : <Notice>Requested section unavailable.</Notice>
  }

  return (
    <MotionConfig reducedMotion="user">
      <WorkspaceTokenContext.Provider value={runtime.token || ''}>
        <div
          className={`cs-shell cs-agency-studio${collapsed ? ' is-collapsed' : ''}${displayPrefs.density === 'compact' ? ' cs-compact' : ''}`}
          data-portal="agency"
          style={{ fontSize: `${Math.round(14 * (displayPrefs.fontScale || 100) / 100)}px` }}
        >
          <aside className="cs-studio-sidebar">
            <div className="cs-studio-top">
              {!collapsed && <a className="cs-brand" href="#/"><BrandMark subtitle="Partner Studio" /></a>}
              <button
                type="button"
                className="cs-icon-button"
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                onClick={() => setCollapsed(v => !v)}
              >
                {collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
              </button>
            </div>
            <nav className="cs-studio-nav" aria-label="Agency partner navigation">
              {navItems.map(item => {
                const Icon = item.icon
                return (
                  <a
                    key={item.slug}
                    href={`#/${item.slug}`}
                    className={`cs-studio-link${route === item.slug ? ' is-active' : ''}`}
                    title={collapsed ? item.title : undefined}
                  >
                    <Icon size={18} />
                    {!collapsed && <span>{item.title}</span>}
                  </a>
                )
              })}
            </nav>
            <div className="cs-studio-foot">{signOut}</div>
          </aside>

          <div className="cs-main-shell">
            <header className="cs-top">
              <div className="cs-top-left">
                <strong style={{ fontSize: 15 }}>CSR Partner Studio</strong>
                <span className="cs-role-chip" style={{ background: '#ccfbf1', color: '#0f766e' }}>agency</span>
              </div>
              <div className="cs-top-actions">
                <button type="button" className="cs-icon-button" aria-label="Search" onClick={() => setSearchOpen(true)}><Search size={17} /></button>
                <NotificationBell token={runtime.token} epoch={epoch} />
                <a className="cs-icon-button" href="#/profile" aria-label="Profile"><User size={17} /></a>
              </div>
            </header>

            <main className="cs-main">
              <div className="cs-page-head" style={{ marginBottom: 18 }}>
                <div>
                  <h1 style={{ fontSize: 'clamp(1.65rem, 2.8vw, 2.15rem)' }}>{active.title}</h1>
                  {active.lead && <p>{active.lead}</p>}
                </div>
              </div>
              <Suspense fallback={<Notice>Loading partner studio...</Notice>}>
                {renderPage()}
              </Suspense>
            </main>
          </div>

          <GlobalSearch pages={navItems} open={searchOpen} onOpenChange={setSearchOpen} />
          <VerificationGateModal open={gateOpen} onOpenChange={setGateOpen} onboarding={onboarding} role="agency" />
        </div>
      </WorkspaceTokenContext.Provider>
    </MotionConfig>
  )
}
