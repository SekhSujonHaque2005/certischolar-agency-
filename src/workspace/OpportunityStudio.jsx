import { useEffect, useId, useState } from 'react'
import { CheckCircle2, GraduationCap, Lock, PlusCircle } from 'lucide-react'
import { call } from './api.js'
import { getOnboarding } from './ui/accountApi.js'
import AiDraftButton from './ui/AiDraftButton.jsx'
import { AriaListbox, DoubleBezelCard } from './ui/RadixUI.jsx'

export default function OpportunityStudio({ runtime, onVerificationRequired }) {
  const token = runtime.token
  const idPrefix = useId()
  const [agencies, setAgencies] = useState([])
  const [onboarding, setOnboarding] = useState(null)
  const [selectedAgencyId, setSelectedAgencyId] = useState('')
  const [form, setForm] = useState({
    title: '',
    category: 'STEM & Inclusion',
    education_level: 'Undergraduate',
    location: 'Punjab / National',
    benefit: 'INR 50,000 Annual Grant',
    application_url: 'https://certischolar.company/scholarships',
    authority_reference: 'CSR-LISTING-2027',
    deadline: '2027-05-30',
    minimum_percentage: '75',
    maximum_income: '300000',
    description: '',
  })
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(null)

  useEffect(() => {
    if (!token) return
    Promise.all([
      call('listAgencies', { token }).catch(() => ({ data: { results: [] } })),
      getOnboarding(token).catch(() => null),
    ]).then(([agRes, ob]) => {
      const list = agRes?.data?.results || []
      setAgencies(list)
      if (!selectedAgencyId && list.length) setSelectedAgencyId(list[0].id)
      setOnboarding(ob)
    })
  }, [token, runtime.epoch])

  async function handlePublish(e) {
    e.preventDefault()
    if (!token || busy) return
    if (onboarding && !onboarding.isVerified) {
      onVerificationRequired?.()
      return
    }
    setBusy(true)
    setNotice(null)
    try {
      const targetId = selectedAgencyId
      if (!targetId) {
        setNotice({ kind: 'error', text: 'Register or select your verified CSR organisation first under Organizations.' })
        setBusy(false)
        return
      }
      await call('createListing', {
        token,
        params: { agency_id: targetId },
        key: crypto.randomUUID(),
        body: {
          title: form.title,
          category: form.category,
          education_level: form.education_level,
          location: form.location,
          benefit: form.benefit,
          application_url: form.application_url,
          authority_reference: form.authority_reference,
          deadline: form.deadline,
          minimum_percentage: form.minimum_percentage ? Number(form.minimum_percentage) : undefined,
          maximum_income: form.maximum_income ? Number(form.maximum_income) : undefined,
          description: form.description,
        },
      })
      setNotice({ kind: 'success', text: 'Opportunity draft authored cleanly. Submit for institutional moderation under Organizations.' })
      setForm(prev => ({ ...prev, title: '', description: '' }))
      runtime.refresh?.()
    } catch (err) {
      if (err.status === 403 && /onboarding|verification/i.test(err.message || '')) {
        onVerificationRequired?.()
      }
      setNotice({ kind: 'error', text: err.message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="cs-section" style={{ display: 'grid', gap: 18 }}>
      <DoubleBezelCard
        title="Opportunity Launch Studio"
        subtitle="Author verified CSR scholarships with AI description assistance"
        action={
          onboarding && !onboarding.isVerified ? (
            <button type="button" className="cs-button cs-small" onClick={() => onVerificationRequired?.()}>
              <Lock size={14} /> Verification required
            </button>
          ) : (
            <GraduationCap size={19} aria-hidden="true" />
          )
        }
      >
        <form onSubmit={handlePublish} style={{ display: 'grid', gap: 14 }}>
          <div className="cs-fields">
            <div className="cs-input">
              <label>Sponsoring organization</label>
              <AriaListbox
                value={selectedAgencyId}
                options={agencies.map(a => ({ value: a.id, label: `${a.name} (${a.status})` }))}
                placeholder="Select verified organization"
                onChange={setSelectedAgencyId}
              />
            </div>
            <div className="cs-input">
              <label htmlFor={`${idPrefix}-title`}>Opportunity title *</label>
              <input id={`${idPrefix}-title`} required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Merit STEM Women Scholarship 2027" />
            </div>
            <div className="cs-input">
              <label htmlFor={`${idPrefix}-cat`}>Category *</label>
              <input id={`${idPrefix}-cat`} required value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} />
            </div>
            <div className="cs-input">
              <label htmlFor={`${idPrefix}-ben`}>Benefit summary *</label>
              <input id={`${idPrefix}-ben`} required value={form.benefit} onChange={e => setForm({ ...form, benefit: e.target.value })} />
            </div>
            <div className="cs-input">
              <label htmlFor={`${idPrefix}-url`}>Application destination URL *</label>
              <input id={`${idPrefix}-url`} type="url" required value={form.application_url} onChange={e => setForm({ ...form, application_url: e.target.value })} />
            </div>
            <div className="cs-input">
              <label htmlFor={`${idPrefix}-dl`}>Cutoff deadline *</label>
              <input id={`${idPrefix}-dl`} type="date" required value={form.deadline} onChange={e => setForm({ ...form, deadline: e.target.value })} />
            </div>
          </div>

          <div className="cs-input">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label htmlFor={`${idPrefix}-desc`}>Opportunity description *</label>
              <AiDraftButton
                token={token}
                task="opportunity_description"
                label="Draft description"
                context={{ title: form.title, agencyName: agencies.find(a => a.id === selectedAgencyId)?.name, department: form.category, notes: form.description }}
                onDraft={text => setForm({ ...form, description: text })}
              />
            </div>
            <textarea id={`${idPrefix}-desc`} rows={4} required value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>

          {notice && (
            <div className={`cs-notice cs-${notice.kind}`}>
              {notice.kind === 'success' && <CheckCircle2 size={16} />}
              <span>{notice.text}</span>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="cs-button cs-primary" disabled={!token || busy}>
              <PlusCircle size={15} /> {busy ? 'Authoring listing...' : 'Create Opportunity Listing'}
            </button>
          </div>
        </form>
      </DoubleBezelCard>
    </div>
  )
}
