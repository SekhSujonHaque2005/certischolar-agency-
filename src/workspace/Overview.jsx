import { useEffect, useState } from 'react'
import { ArrowUpRight, CheckCircle2, Clock, FileCheck2, Globe, Lock, ShieldAlert } from 'lucide-react'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { getAgencyOverview, getOnboarding } from './ui/accountApi.js'
import { RadixProgress } from './ui/RadixUI.jsx'
import EmptyScenario from './ui/EmptyScenario.jsx'

export default function Overview({ runtime, onVerificationRequired }) {
  const token = runtime.token
  const [overview, setOverview] = useState(null)
  const [onboarding, setOnboarding] = useState(null)

  useEffect(() => {
    if (!token) {
      setOverview(null)
      setOnboarding(null)
      return
    }
    getAgencyOverview(token).then(setOverview).catch(() => setOverview(null))
    getOnboarding(token).then(setOnboarding).catch(() => setOnboarding(null))
  }, [token, runtime.epoch])

  const ov = overview || {}
  const verified = onboarding ? onboarding.isVerified : false
  const readiness = !token ? 0 : verified ? 100 : (onboarding?.documentUrl ? 60 : 20)

  const kpis = [
    {
      title: 'Verified Authorities',
      value: ov.verifiedAgenciesCount ?? 0,
      hint: `${ov.agenciesCount ?? 0} registered trusts`,
      tone: (ov.verifiedAgenciesCount ?? 0) > 0 ? 'is-up' : 'is-neutral',
      badge: ov.verifiedAgenciesCount ? 'Active' : 'Pending',
    },
    {
      title: 'Published Grants',
      value: ov.publishedCount ?? 0,
      hint: `${ov.opportunitiesCount ?? 0} total opportunities`,
      tone: (ov.publishedCount ?? 0) > 0 ? 'is-up' : 'is-neutral',
      badge: ov.publishedCount ? 'Live' : 'Drafting',
    },
    {
      title: 'CSR Disbursed',
      value: `INR ${Number(ov.csrDisbursedInr || 0).toLocaleString('en-IN')}`,
      hint: `of INR ${Number(ov.csrBudgetInr || 0).toLocaleString('en-IN')} pledged`,
      tone: 'is-up',
      badge: 'Endowment',
    },
    {
      title: 'In Moderation',
      value: ov.submittedCount ?? 0,
      hint: `${ov.approvedCount ?? 0} approved ready`,
      tone: (ov.submittedCount ?? 0) > 0 ? 'is-neutral' : 'is-up',
      badge: `${ov.draftCount ?? 0} drafts`,
    },
  ]

  const stageChart = [
    { stage: 'Draft', count: ov.draftCount ?? 0 },
    { stage: 'Submitted', count: ov.submittedCount ?? 0 },
    { stage: 'Approved', count: ov.approvedCount ?? 0 },
    { stage: 'Published', count: ov.publishedCount ?? 0 },
  ]

  const listings = Array.isArray(ov.listings) ? ov.listings : []
  const agencies = Array.isArray(ov.agencies) ? ov.agencies : []
  const recentActivity = Array.isArray(ov.recentActivity) ? ov.recentActivity : []

  return (
    <div className="gz-vendor-stack">
      {token && onboarding && !verified && (
        <div className="cs-notice cs-attention">
          <ShieldAlert size={18} />
          <div style={{ flex: 1 }}>
            <strong>Partner Verification Status: {(onboarding.status || 'pending').replace('_', ' ')}</strong>
            <div style={{ fontSize: 12.5 }}>Upload your trust deed and signatory letter in Verification before publishing scholarship grants.</div>
          </div>
          <button type="button" className="cs-button cs-small cs-primary" onClick={() => onVerificationRequired?.()}>
            <Lock size={13} /> Unlock Studio
          </button>
        </div>
      )}

      {/* Band 1: Overview Performance KPIs + Partner Studio Adviser Side-by-Side */}
      <div className="gz-vendor-row-2col">
        <section className="gz-v-shell">
          <div className="gz-v-inner" style={{ height: '100%' }}>
            <div className="gz-v-head">
              <div>
                <h2 className="gz-v-title">Overview Performance</h2>
                <span className="gz-v-sub">
                  {overview ? 'Live CSR trust & opportunity ledger' : 'Sign in with an Agency Partner account to load live trust metrics'}
                </span>
              </div>
              <a href="#/studio" className="cs-button cs-primary cs-small">
                Launch Listing <ArrowUpRight size={14} />
              </a>
            </div>

            <div className="gz-v-kpi-grid">
              {kpis.map(k => (
                <div key={k.title} className="gz-v-kpi-card">
                  <div className="gz-v-kpi-top">
                    <span className="gz-v-kpi-label">{k.title}</span>
                    <span className={`gz-v-badge ${k.tone}`}>{k.badge}</span>
                  </div>
                  <strong className="gz-v-kpi-val">{k.value}</strong>
                  <span className="gz-v-kpi-hint">{k.hint}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="gz-v-shell">
          <div className="gz-v-inner" style={{ gap: 14, height: '100%' }}>
            <div className="gz-v-head">
              <div>
                <h2 className="gz-v-title">Partner Studio Adviser</h2>
                <span className="gz-v-sub">Trust verification &amp; publishing readiness</span>
              </div>
            </div>
            <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
              Keep CSR trust deeds and signatory authority current to retain instant publication privileges across the scholarship catalogue.
            </p>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 600 }}>
              <span>Trust Readiness</span>
              <span>{readiness}%</span>
            </div>
            <RadixProgress value={readiness} label="Trust readiness score" />
            <div style={{ display: 'grid', gap: 8, marginTop: 'auto' }}>
              <a className="cs-button cs-primary cs-small" href="#/studio">Author New Opportunity</a>
              <a className="cs-button cs-small" href="#/onboarding">Update Verification Documents</a>
            </div>
          </div>
        </section>
      </div>

      {/* Band 2: Scholarship Stage Analytics + Authority Compliance & Recent Activity */}
      <div className="gz-vendor-row-equal">
        <section className="gz-v-shell">
          <div className="gz-v-inner" style={{ height: '100%' }}>
            <div className="gz-v-head">
              <div>
                <h2 className="gz-v-title">Scholarship Program Progress</h2>
                <span className="gz-v-sub">Counts across Draft, Submitted, Approved, and Published grants</span>
              </div>
            </div>
            {overview ? (
              <div style={{ width: '100%', height: 225 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stageChart}>
                    <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0f766e" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyScenario
                variant="velocity"
                title={token ? 'Loading counts' : 'Grant progress'}
                description={token ? 'Loading scholarship program counts...' : 'Sign in to view your scholarship listings and grant progress.'}
              />
            )}
          </div>
        </section>

        <section className="gz-v-shell">
          <div className="gz-v-inner" style={{ gap: 14, height: '100%' }}>
            <div className="gz-v-head">
              <div>
                <h2 className="gz-v-title">Authority Compliance &amp; Activity</h2>
                <span className="gz-v-sub">Verified mandate status &amp; moderation log</span>
              </div>
              <a href="#/organizations" className="gz-v-link">Organizations</a>
            </div>

            {agencies.length > 0 ? agencies.map(a => (
              <div key={a.id} style={{ display: 'grid', gap: 5, paddingBottom: 10, borderBottom: '1px solid #f1f5f9' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <CheckCircle2 size={16} color={a.authorityCurrent ? '#14b8a6' : '#d97706'} />
                  <strong>{a.name}</strong>
                </div>
                <span style={{ fontSize: 12, color: '#64748b', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <FileCheck2 size={14} /> Mandate expiry: {a.expiresOn || 'Pending review'}
                </span>
                {a.website && (
                  <span style={{ fontSize: 12, color: '#64748b', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Globe size={14} /> {a.website}
                  </span>
                )}
              </div>
            )) : (
              <p className="cs-muted" style={{ margin: 0 }}>
                {token ? 'No registered donor agencies found for this account.' : 'Sign in to inspect agency authority records.'}
              </p>
            )}

            <div style={{ display: 'grid', gap: 8 }}>
              <strong style={{ fontSize: 12.5, color: '#475569' }}>Recent Moderation &amp; Activity</strong>
              {recentActivity.length > 0 ? recentActivity.map(act => (
                <div key={act.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, fontSize: 13, paddingBottom: 6, borderBottom: '1px solid #f1f5f9' }}>
                  <span style={{ minWidth: 0 }}>{act.reason || act.kind}</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11.5, color: '#94a3b8', whiteSpace: 'nowrap' }}>
                    <Clock size={12} /> {act.createdAt ? new Date(act.createdAt).toLocaleDateString() : ''}
                  </span>
                </div>
              )) : (
                <p className="cs-muted" style={{ margin: 0 }}>
                  {token ? 'No recent moderation events logged.' : 'Sign in to view recent CSR activity.'}
                </p>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Band 3: Full-Width Sponsored Opportunities Ledger */}
      <section className="gz-v-shell">
        <div className="gz-v-inner">
          <div className="gz-v-head">
            <div>
              <h2 className="gz-v-title">Sponsored Opportunities</h2>
              <span className="gz-v-sub">Published and draft external grant listings linked to your trust</span>
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <a href="#/studio" className="cs-button cs-small">New Opportunity</a>
              <a href="#/organizations" className="gz-v-link">Manage all</a>
            </div>
          </div>
          <div style={{ display: 'grid', gap: 10 }}>
            {listings.length > 0 ? listings.map(item => (
              <div key={item.versionId || item.id} className="gz-v-listing-row">
                <div>
                  <strong style={{ display: 'block', fontSize: 14 }}>{item.title}</strong>
                  <span style={{ fontSize: 12.5, color: '#64748b' }}>
                    {item.benefit} | Cutoff {item.deadline} | {item.publisher}
                  </span>
                </div>
                <span className={`cs-status ${item.status === 'PUBLISHED' ? 'cs-success' : 'cs-attention'}`}>
                  {item.status}
                </span>
              </div>
            )) : (
              <EmptyScenario
                variant="agency"
                compact
                title={token ? 'No listings yet' : 'Sponsored programs'}
                description={token ? 'No scholarship listings created yet. Use Launch Listing above to submit one.' : 'Sign in to view your sponsored scholarship listings.'}
              />
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
