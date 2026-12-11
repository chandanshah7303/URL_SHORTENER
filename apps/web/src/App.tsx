import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import {
  Activity, ArrowRight, BarChart3, Check, ChevronDown, Copy, ExternalLink, Eye, EyeOff,
  Filter, Globe2, Link2, LoaderCircle, LogOut, Menu, Plus, Search, Settings2,
  ShieldCheck, Sparkles, Trash2, TrendingUp, X, Zap,
} from 'lucide-react'
import { SHORT_URL_ORIGIN, apiRequest, type ShortUrl, type User } from './lib/api'
import './App.css'

const TOKEN_KEY = 'linkforge.token'
const USER_KEY = 'linkforge.user'
const CURRENT_YEAR = new Date().getFullYear()

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'LF'
}

function hostname(value: string) {
  try { return new URL(value).hostname.replace(/^www\./, '') } catch { return value }
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value))
}

function App() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '')
  const [user, setUser] = useState<User | null>(() => {
    try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null') as User | null } catch { return null }
  })
  const [urls, setUrls] = useState<ShortUrl[]>([])
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)))
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login')
  const [authBusy, setAuthBusy] = useState(false)
  const [authError, setAuthError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [formBusy, setFormBusy] = useState(false)
  const [form, setForm] = useState({ originalUrl: '', title: '' })
  const [copied, setCopied] = useState('')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [activePage, setActivePage] = useState<'dashboard' | 'settings'>(() => window.location.hash === '#settings' ? 'settings' : 'dashboard')
  const [profileName, setProfileName] = useState(() => user?.name || '')
  const [emailUpdates, setEmailUpdates] = useState(() => localStorage.getItem('linkforge.emailUpdates') !== 'false')
  const [activityAlerts, setActivityAlerts] = useState(() => localStorage.getItem('linkforge.activityAlerts') !== 'false')

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setToken('')
    setUser(null)
    setUrls([])
  }, [])

  const loadUrls = useCallback(async () => {
    if (!token) return
    try {
      const result = await apiRequest<{ urls: ShortUrl[] }>('/urls?limit=100', {}, token)
      setError('')
      setUrls(result.data.urls)
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'Could not load your links.'
      setError(message)
      if (/token|authentication/i.test(message)) logout()
    } finally { setLoading(false) }
  }, [logout, token])

  useEffect(() => {
    const request = window.setTimeout(() => { void loadUrls() }, 0)
    return () => window.clearTimeout(request)
  }, [loadUrls])
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 3200)
    return () => window.clearTimeout(timer)
  }, [notice])
  useEffect(() => {
    const syncHash = () => setActivePage(window.location.hash === '#settings' ? 'settings' : 'dashboard')
    window.addEventListener('hashchange', syncHash)
    return () => window.removeEventListener('hashchange', syncHash)
  }, [])
  useEffect(() => {
    if (user) setProfileName(user.name)
  }, [user])

  const filteredUrls = useMemo(() => {
    const query = search.trim().toLowerCase()
    return query ? urls.filter((url) => `${url.title || ''} ${url.originalUrl} ${url.shortCode}`.toLowerCase().includes(query)) : urls
  }, [search, urls])
  const totalClicks = urls.reduce((sum, url) => sum + (url.clickCount || 0), 0)
  const activeCount = urls.filter((url) => url.isActive).length

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAuthBusy(true)
    setAuthError('')
    const values = new FormData(event.currentTarget)
    const payload = {
      ...(authMode === 'register' ? { name: String(values.get('name') || '').trim() } : {}),
      email: String(values.get('email') || '').trim(),
      password: String(values.get('password') || ''),
    }
    try {
      const route = authMode === 'login' ? '/auth/login' : '/auth/register'
      const result = await apiRequest<{ token?: string; user?: User } | User>(route, { method: 'POST', body: JSON.stringify(payload) })
      if (authMode === 'register') {
        setAuthMode('login')
        setNotice('Account created. Sign in to continue.')
      } else {
        const auth = result.data as { token: string; user: User }
        localStorage.setItem(TOKEN_KEY, auth.token)
        localStorage.setItem(USER_KEY, JSON.stringify(auth.user))
        setLoading(true)
        setToken(auth.token)
        setUser(auth.user)
      }
    } catch (requestError) {
      setAuthError(requestError instanceof Error ? requestError.message : 'Could not sign you in.')
    } finally { setAuthBusy(false) }
  }

  async function createUrl(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormBusy(true)
    setError('')
    try {
      const payload = { originalUrl: form.originalUrl.trim(), ...(form.title.trim() ? { title: form.title.trim() } : {}) }
      const result = await apiRequest<ShortUrl>('/urls', { method: 'POST', body: JSON.stringify(payload) }, token)
      setUrls((current) => [result.data, ...current])
      setForm({ originalUrl: '', title: '' })
      setFormOpen(false)
      setNotice('Your short link is ready to share.')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not create this short link.')
    } finally { setFormBusy(false) }
  }

  async function copyLink(shortCode: string) {
    try {
      await navigator.clipboard.writeText(`${SHORT_URL_ORIGIN}/${shortCode}`)
      setCopied(shortCode)
      window.setTimeout(() => setCopied(''), 1800)
    } catch { setError('Clipboard access is unavailable in this browser.') }
  }

  async function toggleActive(url: ShortUrl) {
    try {
      const result = await apiRequest<ShortUrl>(`/urls/${url._id}`, { method: 'PATCH', body: JSON.stringify({ isActive: !url.isActive }) }, token)
      setUrls((current) => current.map((item) => item._id === url._id ? result.data : item))
      setNotice(result.data.isActive ? 'Link enabled.' : 'Link paused.')
    } catch (requestError) { setError(requestError instanceof Error ? requestError.message : 'Could not update this link.') }
  }

  async function deleteUrl(url: ShortUrl) {
    if (!window.confirm(`Delete “${url.title || hostname(url.originalUrl)}”? This cannot be undone.`)) return
    try {
      await apiRequest<unknown>(`/urls/${url._id}`, { method: 'DELETE' }, token)
      setUrls((current) => current.filter((item) => item._id !== url._id))
      setNotice('Link deleted.')
    } catch (requestError) { setError(requestError instanceof Error ? requestError.message : 'Could not delete this link.') }
  }

  function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = profileName.trim()
    if (name.length < 2) {
      setError('Please enter a name with at least 2 characters.')
      return
    }
    const updatedUser = user ? { ...user, name } : null
    if (updatedUser) {
      localStorage.setItem(USER_KEY, JSON.stringify(updatedUser))
      setUser(updatedUser)
      setNotice('Your profile has been updated.')
    }
  }

  function updatePreference(key: 'linkforge.emailUpdates' | 'linkforge.activityAlerts', value: boolean) {
    localStorage.setItem(key, String(value))
    if (key === 'linkforge.emailUpdates') setEmailUpdates(value)
    else setActivityAlerts(value)
  }

  if (!token || !user) {
    return <main className="auth-page">
      <section className="auth-visual">
        <a className="brand brand-light" href="#home"><span className="brand-mark"><Link2 size={19} /></span> linkforge<span className="brand-period">.</span></a>
        <div className="auth-visual-content"><div className="eyebrow"><Sparkles size={14} /> YOUR LINKS, IN GOOD HANDS</div><h1>Make every<br /><span>link count.</span></h1><p>A simpler way to shorten, share, and understand the links that move your work forward.</p>
          <div className="auth-preview"><div className="preview-top"><i /> LINK PERFORMANCE <Activity size={15} /></div><div className="preview-value">2,846 <span><TrendingUp size={13} /> 18.4%</span></div><div className="preview-caption">clicks this month</div><div className="preview-chart">{[24,37,31,48,41,58,46,70,55,78,64,91,73,100,79,91,69,84,66,94,72,100].map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}</div><div className="preview-x"><span>MON</span><span>TUE</span><span>WED</span><span>THU</span><span>FRI</span></div></div>
        </div><div className="auth-footnote"><ShieldCheck size={15} /> Built for the links you rely on.</div>
      </section>
      <section className="auth-panel"><div className="auth-form-wrap"><div className="auth-mobile-brand"><a className="brand" href="#home"><span className="brand-mark"><Link2 size={19} /></span> linkforge<span className="brand-period">.</span></a></div>
        <div className="auth-heading"><span className="section-kicker">{authMode === 'login' ? 'WELCOME BACK' : 'GET STARTED'}</span><h2>{authMode === 'login' ? 'Sign in to LinkForge' : 'Create your account'}</h2><p>{authMode === 'login' ? 'Your links are right where you left them.' : 'Start building links that work harder.'}</p></div>
        {authError && <div className="inline-error" role="alert">{authError}</div>}
        <form className="auth-form" onSubmit={handleAuth}>
          {authMode === 'register' && <label>Your name<input name="name" placeholder="Alex Morgan" minLength={2} maxLength={50} autoComplete="name" required /></label>}
          <label>Email address<input name="email" type="email" placeholder="you@company.com" autoComplete="email" required /></label>
          <label>Password<div className="password-input-wrap"><input name="password" type={showPassword ? 'text' : 'password'} placeholder="At least 8 characters" minLength={8} maxLength={72} autoComplete={authMode === 'login' ? 'current-password' : 'new-password'} required /><button className="password-visibility" type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
          <button className="button button-primary auth-submit" type="submit" disabled={authBusy}>{authBusy && <LoaderCircle className="spin" size={17} />}{authMode === 'login' ? 'Sign in' : 'Create account'}<ArrowRight size={17} /></button>
        </form>
        <p className="auth-switch">{authMode === 'login' ? 'New to LinkForge?' : 'Already have an account?'} <button type="button" onClick={() => { setAuthMode(authMode === 'login' ? 'register' : 'login'); setAuthError('') }}>{authMode === 'login' ? 'Create an account' : 'Sign in'}</button></p>
        <div className="auth-legal">By continuing, you agree to our <a href="#terms">Terms</a> and <a href="#privacy">Privacy Policy</a>.</div>
      </div></section>{notice && <Toast message={notice} onClose={() => setNotice('')} />}
    </main>
  }

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}>
      <a className="brand" href="#dashboard"><span className="brand-mark"><Link2 size={19} /></span> linkforge<span className="brand-period">.</span></a>
      <div className="workspace-label">WORKSPACE</div><button className="workspace-switch"><span className="workspace-avatar">{initials(user.name)}</span><span className="workspace-details"><b>{user.name}'s space</b><small>Free plan</small></span><ChevronDown size={15} /></button>
      <div className="sidebar-label">OVERVIEW</div><nav className="side-nav" aria-label="Main navigation"><a className={`nav-item ${activePage === 'dashboard' ? 'nav-active' : ''}`} href="#dashboard" onClick={() => { setActivePage('dashboard'); setMobileNavOpen(false) }}><BarChart3 size={17} />Dashboard</a><a className="nav-item" href="#links" onClick={() => { setActivePage('dashboard'); setMobileNavOpen(false); window.setTimeout(() => document.getElementById('links')?.scrollIntoView({ behavior: 'smooth' }), 0) }}><Link2 size={17} />My links<span className="nav-count">{urls.length}</span></a></nav>
      <div className="sidebar-promo"><span className="promo-icon"><Zap size={16} /></span><b>Make it memorable</b><p>One good link can make a lasting first impression.</p><span className="promo-decoration">✳</span></div>
      <div className="sidebar-bottom"><a className={`nav-item ${activePage === 'settings' ? 'nav-active' : ''}`} href="#settings" onClick={() => { setActivePage('settings'); setMobileNavOpen(false) }}><Settings2 size={17} />Settings</a><div className="profile-row"><span className="profile-avatar">{initials(user.name)}</span><span className="profile-info"><b>{user.name}</b><small>{user.email}</small></span><button aria-label="Sign out" className="icon-button profile-logout" onClick={logout}><LogOut size={17} /></button></div></div>
    </aside>
    {mobileNavOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}
    <main className="main-area">
      <header className="topbar"><div className="topbar-left"><button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMobileNavOpen(true)}><Menu size={20} /></button><div className="breadcrumb">Workspace <span>/</span> <b>{activePage === 'settings' ? 'Settings' : 'Dashboard'}</b></div></div><div className="topbar-right"><span className="status-indicator"><i /> All systems operational</span><button className="top-avatar" title={user.name}>{initials(user.name)}</button></div></header>
      <div className="page-content">
        {activePage === 'settings' && <>
          <section className="settings-header"><div><div className="section-kicker">WORKSPACE PREFERENCES</div><h1>Settings</h1><p>Manage your profile and workspace notifications.</p></div></section>
          <section className="settings-grid">
            <article className="settings-card profile-settings-card"><div className="settings-card-heading"><span className="settings-card-icon"><ShieldCheck size={18} /></span><div><h2>Profile</h2><p>Keep your account information up to date.</p></div></div>
              <form className="settings-form" onSubmit={saveProfile}><label>Full name<input value={profileName} onChange={(event) => setProfileName(event.target.value)} minLength={2} maxLength={50} required /></label><label>Email address<input value={user.email} type="email" disabled /></label>{error && <div className="inline-error" role="alert">{error}</div>}<div className="settings-actions"><button className="button button-primary" type="submit">Save changes</button></div></form>
            </article>
            <article className="settings-card"><div className="settings-card-heading"><span className="settings-card-icon settings-card-icon-purple"><Settings2 size={18} /></span><div><h2>Notifications</h2><p>Choose what you want to hear about.</p></div></div>
              <div className="preference-row"><div><b>Email updates</b><span>Product news and account updates</span></div><button type="button" role="switch" aria-label="Email updates" aria-checked={emailUpdates} className={`toggle-switch ${emailUpdates ? 'toggle-on' : ''}`} onClick={() => updatePreference('linkforge.emailUpdates', !emailUpdates)}><i /></button></div>
              <div className="preference-row"><div><b>Link activity alerts</b><span>Notifications when your links receive clicks</span></div><button type="button" role="switch" aria-label="Link activity alerts" aria-checked={activityAlerts} className={`toggle-switch ${activityAlerts ? 'toggle-on' : ''}`} onClick={() => updatePreference('linkforge.activityAlerts', !activityAlerts)}><i /></button></div>
            </article>
            <article className="settings-card plan-card"><div className="settings-card-heading"><span className="settings-card-icon settings-card-icon-green"><Zap size={18} /></span><div><h2>Current plan</h2><p>Your LinkForge workspace plan.</p></div></div><div className="plan-details"><div><span>FREE WORKSPACE</span><b>Free plan</b></div><div className="plan-links"><span>{urls.length}</span><small>Links created</small></div></div><button className="button button-outline" type="button" onClick={() => setNotice('You are already using the Free plan.')}>View plan details</button></article>
            <article className="settings-card danger-card"><div className="settings-card-heading"><div><h2>Session</h2><p>Sign out of this device.</p></div></div><button className="button button-danger" type="button" onClick={logout}><LogOut size={16} />Sign out</button></article>
          </section>
          <footer className="page-footer"><span>© {CURRENT_YEAR} LinkForge</span><span>Made for links that go places <ExternalLink size={13} /></span></footer>
        </>}

        {activePage === 'dashboard' && <>
        <section className="welcome-row"><div><div className="section-kicker">YOUR LINK WORKSPACE</div><h1>Good to see you, {user.name.split(' ')[0]} <span className="wave">✳</span></h1><p>Here’s what’s happening with your links today.</p></div><button className="button button-primary create-top" onClick={() => setFormOpen(true)}><Plus size={17} /> Create a link</button></section>
        <section className="stats-grid" aria-label="Link statistics"><StatCard label="Total links" value={urls.length.toLocaleString()} icon={<Link2 size={17} />} color="violet" foot="In your workspace" data={[28,38,31,50,42,63,53,78,60,84,73,100]} /><StatCard label="Total clicks" value={totalClicks.toLocaleString()} icon={<TrendingUp size={17} />} color="green" foot="Tracked across all links" data={[36,27,44,40,58,48,68,61,77,65,87,100]} /><StatCard label="Active links" value={`${activeCount} / ${urls.length}`} icon={<Zap size={17} />} color="blue" foot="Ready to share" progress={urls.length ? activeCount / urls.length * 100 : 0} /><StatCard label="Avg. clicks / link" value={urls.length ? (totalClicks / urls.length).toFixed(1) : '0'} icon={<BarChart3 size={17} />} color="amber" foot="Across your links" data={[60,37,50,31,64,44,74,49,80,57,91,71]} /></section>
        <section className="quick-create"><div className="quick-create-icon"><Sparkles size={19} /></div><div className="quick-create-copy"><b>Shorten a link in seconds</b><span>Paste a long URL and we’ll make it share-ready.</span></div><button className="button button-dark" onClick={() => setFormOpen(true)}>Create a link <ArrowRight size={16} /></button><span className="quick-decoration" aria-hidden="true">↗</span></section>
        <section className="links-section" id="links"><div className="links-header"><div><div className="links-title-row"><h2>Your links</h2><span className="count-pill">{urls.length}</span></div><p>Manage and track all your shortened URLs.</p></div><button className="button button-outline links-create" onClick={() => setFormOpen(true)}><Plus size={16} /> New link</button></div>
          <div className="table-toolbar"><label className="search-box"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search links..." aria-label="Search links" />{search && <button className="clear-search" aria-label="Clear search" onClick={() => setSearch('')}><X size={14} /></button>}</label><button className="button button-filter" onClick={() => setNotice('Showing all links. Use the search field to filter your list.')}><Filter size={15} /> Filter</button><button className="icon-button toolbar-refresh" aria-label="Refresh links" onClick={() => { setLoading(true); void loadUrls() }}><Activity size={16} /></button></div>
          {error && <div className="inline-error table-error" role="alert"><span>{error}</span><button className="clear-search" aria-label="Dismiss error" onClick={() => setError('')}><X size={15} /></button></div>}
          <div className="links-table-wrap"><table className="links-table"><thead><tr><th>LINK</th><th>SHORT URL</th><th>CLICKS</th><th>CREATED</th><th>STATUS</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>
            {loading ? <tr><td className="table-state" colSpan={6}><LoaderCircle className="spin" size={20} />Loading your links…</td></tr> : filteredUrls.length === 0 ? <tr><td className="table-state empty-state" colSpan={6}><span className="empty-icon"><Link2 size={20} /></span><b>{search ? 'No matching links' : 'Your link list is empty'}</b><span>{search ? 'Try a different search term.' : 'Create a short link to get started.'}</span>{!search && <button className="button button-primary empty-create" onClick={() => setFormOpen(true)}><Plus size={15} /> Create a link</button>}</td></tr> : filteredUrls.map((url) => <tr key={url._id}>
              <td><div className="destination-cell"><span className="site-icon"><Globe2 size={16} /></span><span className="destination-text"><b title={url.title || url.originalUrl}>{url.title || hostname(url.originalUrl)}</b><small title={url.originalUrl}>{url.originalUrl}</small></span></div></td>
              <td><button className="short-link" title="Copy short link" onClick={() => void copyLink(url.shortCode)}><span>{SHORT_URL_ORIGIN.replace(/^https?:\/\//, '')}/{url.shortCode}</span>{copied === url.shortCode ? <Check size={14} className="copied-icon" /> : <Copy size={14} />}</button></td>
              <td><span className="click-number">{(url.clickCount || 0).toLocaleString()}</span></td><td><span className="date-text">{formatDate(url.createdAt)}</span></td>
              <td><button className={`status-pill ${url.isActive ? 'status-live' : 'status-paused'}`} onClick={() => void toggleActive(url)} title="Click to change status"><i />{url.isActive ? 'Active' : 'Paused'}</button></td>
              <td><div className="row-actions"><button className="icon-button row-copy" aria-label="Copy short link" onClick={() => void copyLink(url.shortCode)}>{copied === url.shortCode ? <Check size={15} /> : <Copy size={15} />}</button><a className="icon-button row-open" href={`${SHORT_URL_ORIGIN}/${url.shortCode}`} target="_blank" rel="noreferrer" aria-label="Open short link"><ExternalLink size={15} /></a><button className="icon-button row-delete" aria-label="Delete link" onClick={() => void deleteUrl(url)}><Trash2 size={15} /></button></div></td>
            </tr>)}
          </tbody></table></div>
          <div className="table-footer"><span>Showing <b>{filteredUrls.length ? 1 : 0}–{filteredUrls.length}</b> of <b>{urls.length}</b> links</span><div className="pagination"><button disabled aria-label="Previous page">‹</button><span>1</span><button disabled aria-label="Next page">›</button></div></div>
        </section><footer className="page-footer"><span>© {CURRENT_YEAR} LinkForge</span><span>Made for links that go places <ExternalLink size={13} /></span></footer>
        </>}
      </div>
    </main>
    {formOpen && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false) }}><section className="link-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-header"><span className="modal-icon"><Link2 size={19} /></span><button className="icon-button modal-close" aria-label="Close" onClick={() => setFormOpen(false)}><X size={19} /></button></div><div className="section-kicker">NEW SHORT LINK</div><h2 id="modal-title">Make it shorter.</h2><p className="modal-description">Paste the destination URL and we’ll create a link you can share anywhere.</p><form className="create-form" onSubmit={createUrl}><label>Destination URL<input type="url" placeholder="https://example.com/your-very-long-link" value={form.originalUrl} onChange={(event) => setForm((current) => ({ ...current, originalUrl: event.target.value }))} autoFocus required /></label><label>Name <span className="optional-label">OPTIONAL</span><input type="text" placeholder="e.g. Summer campaign" maxLength={100} value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} /></label>{error && <div className="inline-error" role="alert">{error}</div>}<div className="modal-actions"><button type="button" className="button button-outline" onClick={() => setFormOpen(false)}>Cancel</button><button type="submit" className="button button-primary" disabled={formBusy}>{formBusy ? <LoaderCircle className="spin" size={16} /> : <Zap size={16} />}Create short link</button></div></form><div className="modal-safe-note"><ShieldCheck size={14} /> Your links are private to your workspace.</div></section></div>}
    {notice && <Toast message={notice} onClose={() => setNotice('')} />}
  </div>
}

function StatCard({ label, value, icon, color, foot, data, progress }: { label: string; value: string; icon: ReactNode; color: string; foot: string; data?: number[]; progress?: number }) {
  return <article className="stat-card"><div className="stat-heading"><span>{label}</span><span className={`stat-icon stat-${color}`}>{icon}</span></div><div className="stat-number">{value}</div><div className="stat-foot"><span className="stat-neutral">{color === 'blue' && <i className="tiny-live-dot" />}{color !== 'blue' && <Activity size={13} />}{foot}</span></div>{data && <div className={`stat-spark spark-${color}`} aria-hidden="true">{data.map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}</div>}{progress !== undefined && <div className="stat-progress"><i style={{ width: `${progress}%` }} /></div>}</article>
}

function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  return <div className="toast" role="status"><Check size={16} />{message}<button aria-label="Dismiss notification" onClick={onClose}><X size={14} /></button></div>
}

export default App
