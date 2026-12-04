import { useEffect, useId, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, CheckCircle2, FileText, Plus, PlusCircle, Send, Trash2 } from 'lucide-react'
import { call } from './api.js'
import { apiOrigin, getOnboarding, uploadSchemeMedia } from './ui/accountApi.js'
import AiDraftButton from './ui/AiDraftButton.jsx'
import DropUploadField from './ui/DropUploadField.jsx'
import { AriaListbox, DoubleBezelCard, RadixSwitch, VerificationGateCard } from './ui/RadixUI.jsx'

const STEP_LABELS = ['Listing Identity & Banner', 'Eligibility, Docs & Stages', 'Preview & Submit']

const EDUCATION_LEVELS = [
  { value: 'Undergraduate', label: 'Undergraduate' },
  { value: 'Postgraduate', label: 'Postgraduate' },
  { value: 'Doctoral', label: 'Doctoral / Research' },
  { value: 'All Levels', label: 'All Levels' },
]

const CATEGORIES = [
  { value: 'CSR', label: 'CSR & Philanthropy' },
  { value: 'Merit', label: 'Merit' },
  { value: 'STEM & Research', label: 'STEM & Research' },
  { value: 'Need & EWS', label: 'Need & EWS' },
  { value: 'Innovation', label: 'Innovation' },
]

const DOC_TYPES = [
  { value: 'MARKSHEET_12TH', label: 'Academic Marksheet / Transcript' },
  { value: 'INCOME_CERTIFICATE', label: 'Income Certificate' },
  { value: 'BONAFIDE_CERTIFICATE', label: 'Bonafide Certificate' },
  { value: 'ADMISSION_LETTER', label: 'Admission Offer Letter' },
  { value: 'BANK_PASSBOOK', label: 'Bank Account / IFSC Proof' },
  { value: 'RECOMMENDATION_LETTER', label: 'Recommendation Letter' },
  { value: 'OTHER_DOCUMENT', label: 'Custom Supporting Document' },
]

const BANNER_PRESETS = [
  { label: 'Scholars Convocation', url: '/scholars-convocation.jpg' },
  { label: 'Campus Courtyard', url: '/hero-student.jpg' },
  { label: 'Academic Block', url: '/lpu-campus.jpg' },
]

function makeDoc(docType = 'MARKSHEET_12TH', docLabel = 'Academic Transcript', required = true) {
  return {
    id: `doc_${crypto.randomUUID().slice(0, 8)}`,
    docType,
    label: docLabel,
    customLabel: docType === 'OTHER_DOCUMENT' ? docLabel : '',
    required,
    reason: '',
    acceptedFormats: ['PDF', 'JPG', 'PNG'],
  }
}

function defaultForm() {
  return {
    title: '',
    category: 'CSR',
    education_level: 'Undergraduate',
    location: 'Pan-India',
    benefit: '',
    deadline: new Date(Date.now() + 45 * 86400 * 1000).toISOString().slice(0, 10),
    quota_seats: '40',
    is_renewable: true,
    minimum_percentage: '75',
    maximum_income: '',
    application_url: '',
    authority_reference: '',
    image_url: '',
    tags: ['csr-grant', 'partner'],
    target_audience: ['Full-time enrolled students'],
    selection_stages: ['Partner Screening', 'Document Verification', 'Disbursement Confirmation'],
    required_documents: [makeDoc('BONAFIDE_CERTIFICATE', 'Current Bonafide Certificate', true)],
    description: '',
  }
}

export default function OpportunityStudio({ runtime, onVerificationRequired }) {
  const token = runtime.token
  const idPrefix = useId()
  const [step, setStep] = useState(1)
  const [agencies, setAgencies] = useState([])
  const [agencyId, setAgencyId] = useState('')
  const [evidenceItems, setEvidenceItems] = useState([])
  const [onboarding, setOnboarding] = useState(() => runtime.onboarding || null)
  const [onboardingReady, setOnboardingReady] = useState(() => !token || Boolean(runtime.onboarding))
  const [form, setForm] = useState(defaultForm)
  const [tagDraft, setTagDraft] = useState('')
  const [stageDraft, setStageDraft] = useState('')
  const [audienceDraft, setAudienceDraft] = useState('')
  const [bannerProgress, setBannerProgress] = useState(null)
  const [bannerDone, setBannerDone] = useState(null)
  const bannerAbortRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [created, setCreated] = useState(null)

  useEffect(() => {
    if (!token) {
      setOnboardingReady(true)
      return
    }
    getOnboarding(token)
      .then(setOnboarding)
      .catch(() => {})
      .finally(() => setOnboardingReady(true))
    call('listAgencies', { token })
      .then(res => {
        const list = res.data?.results || []
        setAgencies(list)
        if (list[0]?.id) {
          setAgencyId(list[0].id)
          if (!form.application_url && list[0]?.website) {
            setForm(prev => ({
              ...prev,
              application_url: prev.application_url || `${list[0].website.replace(/\/$/, '')}/scholarships`,
            }))
          }
        }
      })
      .catch(() => {})
  }, [token, runtime.epoch])

  useEffect(() => {
    if (!token || !agencyId) {
      setEvidenceItems([])
      return
    }
    call('listAgencyEvidence', { token, params: { agency_id: agencyId } })
      .then(res => {
        const rows = (res.data?.results || []).filter(item => item.kind === 'LISTING' || item.reference)
        setEvidenceItems(rows)
        if (!form.authority_reference && rows[0]?.reference) {
          setForm(prev => ({ ...prev, authority_reference: rows[0].reference }))
        }
      })
      .catch(() => {})
  }, [token, agencyId])

  async function handleBannerFile(file) {
    if (!token || !file) return
    bannerAbortRef.current?.abort()
    const controller = new AbortController()
    bannerAbortRef.current = controller
    const started = performance.now()
    setError('')
    setBannerDone(null)
    setBannerProgress({ active: true, loaded: 0, total: file.size, percent: 0, speedBps: 0, elapsedSec: 0, stageLabel: 'Uploading cover image...' })
    try {
      const uploaded = await uploadSchemeMedia(token, file, {
        onProgress: stats => setBannerProgress({ ...stats, active: true }),
        signal: controller.signal,
      })
      setForm(prev => ({ ...prev, image_url: uploaded.imageUrl }))
      setBannerDone({ fileName: file.name, durationMs: Math.round(performance.now() - started) })
    } catch (err) {
      if (err.name !== 'AbortError') setError(err.message)
    } finally {
      setBannerProgress(null)
    }
  }

  function addChip(field, draft, clearDraft, max = 10) {
    const val = draft.trim()
    if (!val) return
    setForm(prev => {
      const current = prev[field] || []
      if (current.includes(val) || current.length >= max) return prev
      return { ...prev, [field]: [...current, val] }
    })
    clearDraft('')
  }

  async function submitOpportunity(directSubmit) {
    if (!token || busy) return
    if (!agencyId) {
      setStep(1)
      setError('Register or select your verified Donor Agency first under Organizations.')
      return
    }
    if (!form.title.trim() || !form.location.trim() || !form.deadline || !form.application_url.trim() || !form.authority_reference.trim()) {
      setStep(1)
      setError('Complete all required fields in Step 1 (Title, Location, Cutoff Date, Application URL, Authority Reference).')
      return
    }
    if (activeAgency?.website) {
      try {
        const appHost = new URL(form.application_url.trim()).hostname.replace(/^www\./, '')
        const agencyHost = new URL(activeAgency.website).hostname.replace(/^www\./, '')
        if (appHost !== agencyHost && !appHost.endsWith(`.${agencyHost}`)) {
          setStep(1)
          setError(`Application URL must be on your verified organization domain (${agencyHost}).`)
          return
        }
      } catch {
        setStep(1)
        setError('Enter a valid HTTPS Application URL.')
        return
      }
    }
    if (!form.benefit.trim() || !form.description.trim()) {
      setStep(2)
      setError('Complete Grant / Award Benefit and Scholarship Description in Step 2.')
      return
    }
    for (let i = 0; i < form.required_documents.length; i += 1) {
      if (!form.required_documents[i].label?.trim()) {
        setStep(2)
        setError(`Enter a label for Applicant Document #${i + 1}.`)
        return
      }
    }
    const maxInc = form.maximum_income === '' || form.maximum_income === null ? null : parseInt(form.maximum_income, 10)
    if (maxInc !== null && (!Number.isInteger(maxInc) || maxInc < 0)) {
      setStep(2)
      setError('Maximum Family Income must be a non-negative whole number in INR.')
      return
    }
    const minPct = form.minimum_percentage === '' || form.minimum_percentage === null ? null : Number(form.minimum_percentage)
    setBusy(true)
    setError('')
    setCreated(null)
    try {
      const res = await call('createAgencyOpportunity', {
        token,
        params: { agency_id: agencyId },
        body: {
          title: form.title.trim(),
          category: form.category,
          education_level: form.education_level,
          location: form.location.trim(),
          benefit: form.benefit.trim(),
          deadline: form.deadline,
          quota_seats: form.quota_seats ? parseInt(form.quota_seats, 10) : null,
          is_renewable: Boolean(form.is_renewable),
          minimum_percentage: minPct !== null && Number.isFinite(minPct) ? minPct.toFixed(2) : null,
          maximum_income: maxInc,
          application_url: form.application_url.trim(),
          authority_reference: form.authority_reference.trim(),
          image_url: form.image_url.trim() || null,
          tags: form.tags.map(t => t.trim().slice(0, 40)).filter(Boolean),
          target_audience: form.target_audience,
          selection_stages: form.selection_stages,
          required_documents: form.required_documents.map(doc => ({
            id: doc.id,
            doc_type: doc.docType,
            label: doc.label.trim() || doc.docType,
            custom_label: doc.customLabel?.trim() || '',
            required: Boolean(doc.required),
            reason: doc.reason?.trim() || '',
            acceptedFormats: doc.acceptedFormats,
          })),
          description: form.description.trim(),
        },
      })
      let listing = res.data
      let submittedNow = false
      if (directSubmit && listing?.id && listing?.versionId && res.etag) {
        const subRes = await call('transitionOpportunityVersion', {
          token,
          params: { opportunity_id: listing.id, version_id: listing.versionId },
          etag: res.etag,
          body: { action: 'SUBMIT', reason: 'Submitted from Partner Studio for institutional moderation.' },
        })
        listing = subRes.data || listing
        submittedNow = true
      }
      setCreated({ ...listing, submittedNow })
      runtime.refresh?.()
    } catch (err) {
      if (err.code === 'onboarding_verification_required') {
        onVerificationRequired?.()
      }
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const agencyOptions = agencies.map(a => ({ value: a.id, label: `${a.name} (${a.status})` }))
  const activeAgency = agencies.find(a => a.id === agencyId)
  const resolvedPreviewBanner = form.image_url?.startsWith('/api/')
    ? new URL(form.image_url, apiOrigin()).href
    : form.image_url

  return (
    <div className="gz-vendor-stack">
      <DoubleBezelCard
        title="Partner Opportunity Studio"
        subtitle="Author verified external scholarship listings with cover banners, eligibility criteria, and direct moderation submission"
      >
        <div style={{ display: 'grid', gap: 18 }}>
          {!token && (
            <div className="cs-notice" role="status">
              Sign in with an Agency Partner account to upload banners and publish external scholarship listings.
            </div>
          )}
          {token && !onboardingReady ? (
            <p className="cs-muted">Checking profile verification status...</p>
          ) : token && (!onboarding || !onboarding.isVerified) ? (
            <VerificationGateCard
              onboarding={onboarding}
              workflowLabel="creating or submitting external scholarship listings"
            />
          ) : (
            <>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {STEP_LABELS.map((lbl, idx) => {
                  const s = idx + 1
                  return (
                    <button key={lbl} type="button" className={`cs-button cs-small${step === s ? ' cs-primary' : ''}`} onClick={() => setStep(s)}>
                      {s}. {lbl}
                    </button>
                  )
                })}
              </div>

          {created ? (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="cs-notice cs-success" role="status">
                <CheckCircle2 size={18} />
                <div>
                  <strong>
                    {created.submittedNow
                      ? 'Opportunity saved and submitted for moderation review.'
                      : 'Opportunity draft created.'}
                  </strong>
                  <p style={{ marginTop: 4 }}>
                    Version status: <code>{created.status}</code>. Track progress in Organizations or Overview.
                  </p>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <a className="cs-button cs-primary" href="#/organizations">Open Organizations</a>
                <button type="button" className="cs-button" onClick={() => { setCreated(null); setStep(1); setForm(defaultForm()) }}>
                  Create Another Listing
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={e => { e.preventDefault(); submitOpportunity(false) }} style={{ display: 'grid', gap: 16 }}>
              {step === 1 && (
                <div style={{ display: 'grid', gap: 16 }}>
                  <div className="cs-fields">
                    <div className="cs-input">
                      <label id={`${idPrefix}-ag-lbl`} htmlFor={`${idPrefix}-ag`}>Sponsoring Organisation<span className="cs-required-star" aria-hidden="true">*</span></label>
                      <AriaListbox
                        id={`${idPrefix}-ag`}
                        labelId={`${idPrefix}-ag-lbl`}
                        value={agencyId}
                        options={agencyOptions}
                        placeholder={agencies.length ? 'Select verified agency' : 'Register under Organizations first'}
                        onChange={setAgencyId}
                      />
                    </div>
                    <div className="cs-input">
                      <label htmlFor={`${idPrefix}-title`}>Scholarship Title<span className="cs-required-star" aria-hidden="true">*</span></label>
                      <input id={`${idPrefix}-title`} required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
                    </div>
                    <div className="cs-input">
                      <label id={`${idPrefix}-cat-lbl`} htmlFor={`${idPrefix}-cat`}>Category<span className="cs-required-star" aria-hidden="true">*</span></label>
                      <AriaListbox id={`${idPrefix}-cat`} labelId={`${idPrefix}-cat-lbl`} value={form.category} options={CATEGORIES} onChange={val => setForm({ ...form, category: val })} />
                    </div>
                    <div className="cs-input">
                      <label id={`${idPrefix}-lvl-lbl`} htmlFor={`${idPrefix}-lvl`}>Education Level<span className="cs-required-star" aria-hidden="true">*</span></label>
                      <AriaListbox id={`${idPrefix}-lvl`} labelId={`${idPrefix}-lvl-lbl`} value={form.education_level} options={EDUCATION_LEVELS} onChange={val => setForm({ ...form, education_level: val })} />
                    </div>
                    <div className="cs-input">
                      <label htmlFor={`${idPrefix}-loc`}>Location / Scope<span className="cs-required-star" aria-hidden="true">*</span></label>
                      <input id={`${idPrefix}-loc`} required value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} />
                    </div>
                    <div className="cs-input">
                      <label htmlFor={`${idPrefix}-deadline`}>Application Cutoff<span className="cs-required-star" aria-hidden="true">*</span></label>
                      <input id={`${idPrefix}-deadline`} type="date" required value={form.deadline} onChange={e => setForm({ ...form, deadline: e.target.value })} />
                    </div>
                    <div className="cs-input">
                      <label htmlFor={`${idPrefix}-url`}>External Application URL (HTTPS)<span className="cs-required-star" aria-hidden="true">*</span></label>
                      <input id={`${idPrefix}-url`} type="url" required value={form.application_url} onChange={e => setForm({ ...form, application_url: e.target.value })} placeholder="https://partner-trust.org/apply" />
                    </div>
                    <div className="cs-input">
                      <label htmlFor={`${idPrefix}-auth`}>Listing Authority Reference<span className="cs-required-star" aria-hidden="true">*</span></label>
                      <input id={`${idPrefix}-auth`} required value={form.authority_reference} onChange={e => setForm({ ...form, authority_reference: e.target.value })} placeholder="Circular ref matching uploaded evidence" />
                      {evidenceItems.length > 0 && (
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                          {evidenceItems.slice(0, 4).map(ev => (
                            <button key={ev.id} type="button" className="cs-button cs-small" onClick={() => setForm(prev => ({ ...prev, authority_reference: ev.reference }))}>
                              Use: {ev.reference}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'grid', gap: 10, padding: 14, borderRadius: 14, background: 'var(--cs-bg)', border: '1px solid var(--cs-line)' }}>
                    <DropUploadField
                      id={`${idPrefix}-banner`}
                      mode="image"
                      label="Listing Cover Image (PNG, JPEG, WebP up to 3 MiB)"
                      hint="Drag and drop a banner cover from your computer or browse directly"
                      accept="image/png,image/jpeg,image/webp"
                      maxBytes={3 * 1024 * 1024}
                      previewUrl={resolvedPreviewBanner}
                      progress={bannerProgress}
                      completedMeta={bannerDone}
                      disabled={!token}
                      onFileSelect={handleBannerFile}
                      onClear={() => { setForm(prev => ({ ...prev, image_url: '' })); setBannerDone(null) }}
                      onCancelUpload={() => bannerAbortRef.current?.abort()}
                    />
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                      <small style={{ color: 'var(--cs-muted)', fontWeight: 600 }}>Quick partner presets:</small>
                      {BANNER_PRESETS.map(preset => (
                        <button key={preset.url} type="button" className="cs-button cs-small" onClick={() => setForm(prev => ({ ...prev, image_url: preset.url }))}>
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div style={{ display: 'grid', gap: 16 }}>
                  <div className="cs-fields">
                    <div className="cs-input">
                      <label htmlFor={`${idPrefix}-ben`}>Grant / Award Benefit<span className="cs-required-star" aria-hidden="true">*</span></label>
                      <input id={`${idPrefix}-ben`} required value={form.benefit} onChange={e => setForm({ ...form, benefit: e.target.value })} placeholder="e.g. INR 1,20,000 per year" />
                    </div>
                    <div className="cs-input">
                      <label htmlFor={`${idPrefix}-seats`}>Seat Quota</label>
                      <input id={`${idPrefix}-seats`} type="number" min="1" value={form.quota_seats} onChange={e => setForm({ ...form, quota_seats: e.target.value })} />
                    </div>
                    <div className="cs-input">
                      <label htmlFor={`${idPrefix}-pct`}>Minimum Marks (%)</label>
                      <input id={`${idPrefix}-pct`} type="number" step="0.01" min="0" max="100" value={form.minimum_percentage} onChange={e => setForm({ ...form, minimum_percentage: e.target.value })} />
                    </div>
                    <div className="cs-input">
                      <label htmlFor={`${idPrefix}-inc`}>Maximum Family Income (INR)</label>
                      <input id={`${idPrefix}-inc`} type="number" min="0" value={form.maximum_income} onChange={e => setForm({ ...form, maximum_income: e.target.value })} />
                    </div>
                  </div>

                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                    <RadixSwitch checked={form.is_renewable} onCheckedChange={val => setForm({ ...form, is_renewable: val })} label="Renewable award across semesters" />
                    <span>Renewable across academic years</span>
                  </label>

                  <div className="cs-input">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label htmlFor={`${idPrefix}-desc`}>Scholarship Description<span className="cs-required-star" aria-hidden="true">*</span></label>
                      <AiDraftButton token={token} task="opportunity_description" label="Draft copy" context={{ title: form.title, agencyName: activeAgency?.name || 'CSR Partner', notes: form.description }} onDraft={text => setForm({ ...form, description: text })} />
                    </div>
                    <textarea id={`${idPrefix}-desc`} rows={3} required value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
                  </div>

                  <div style={{ display: 'grid', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
                        <FileText size={15} /> Applicant Document Checklist
                      </strong>
                      <button type="button" className="cs-button cs-small" onClick={() => setForm(prev => ({ ...prev, required_documents: [...prev.required_documents, makeDoc('OTHER_DOCUMENT', 'Additional Document', false)] }))}>
                        <Plus size={14} /> Add Document
                      </button>
                    </div>
                    {form.required_documents.map((doc, idx) => (
                      <div key={doc.id} style={{ display: 'grid', gap: 8, padding: 12, borderRadius: 12, background: 'var(--cs-bg)', border: '1px solid var(--cs-line)' }}>
                        <div className="cs-fields">
                          <div className="cs-input">
                            <label>Classification</label>
                            <AriaListbox
                              id={`${idPrefix}-od-${idx}`}
                              value={doc.docType}
                              options={DOC_TYPES}
                              onChange={val => setForm(prev => ({
                                ...prev,
                                required_documents: prev.required_documents.map((d, i) => (i === idx ? { ...d, docType: val } : d)),
                              }))}
                            />
                          </div>
                          <div className="cs-input">
                            <label>Label *</label>
                            <input
                              value={doc.label}
                              onChange={e => setForm(prev => ({
                                ...prev,
                                required_documents: prev.required_documents.map((d, i) => (i === idx ? { ...d, label: e.target.value } : d)),
                              }))}
                            />
                          </div>
                        </div>
                        <div className="cs-input">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <label>Why is this document required?</label>
                            <AiDraftButton
                              token={token}
                              task="document_requirement_reason"
                              label="Suggest reason"
                              context={{ doc_type: doc.docType, documentLabel: doc.label, scheme_title: form.title }}
                              onDraft={text => setForm(prev => ({
                                ...prev,
                                required_documents: prev.required_documents.map((d, i) => (i === idx ? { ...d, reason: text.slice(0, 260) } : d)),
                              }))}
                            />
                          </div>
                          <input
                            value={doc.reason || ''}
                            onChange={e => setForm(prev => ({
                              ...prev,
                              required_documents: prev.required_documents.map((d, i) => (i === idx ? { ...d, reason: e.target.value } : d)),
                            }))}
                          />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
                            <RadixSwitch
                              checked={doc.required}
                              onCheckedChange={val => setForm(prev => ({
                                ...prev,
                                required_documents: prev.required_documents.map((d, i) => (i === idx ? { ...d, required: val } : d)),
                              }))}
                              label={`Require ${doc.label}`}
                            />
                            <span>{doc.required ? 'Mandatory' : 'Optional'}</span>
                          </label>
                          <button type="button" className="cs-icon-button" aria-label="Remove document requirement" onClick={() => setForm(prev => ({ ...prev, required_documents: prev.required_documents.filter((_, i) => i !== idx) }))}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="cs-fields">
                    <div className="cs-input">
                      <label htmlFor={`${idPrefix}-aud`}>Target Student Groups</label>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                        {form.target_audience.map(g => (
                          <span key={g} className="cs-pill" style={{ display: 'inline-flex', gap: 6 }}>
                            {g}
                            <button type="button" style={{ border: 0, background: 'none', padding: 0 }} onClick={() => setForm(prev => ({ ...prev, target_audience: prev.target_audience.filter(x => x !== g) }))}>x</button>
                          </span>
                        ))}
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <input id={`${idPrefix}-aud`} value={audienceDraft} onChange={e => setAudienceDraft(e.target.value)} placeholder="Add target group" />
                        <button type="button" className="cs-button cs-small" onClick={() => addChip('target_audience', audienceDraft, setAudienceDraft)}>Add</button>
                      </div>
                    </div>
                    <div className="cs-input">
                      <label htmlFor={`${idPrefix}-stg`}>Selection Stages</label>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                        {form.selection_stages.map(s => (
                          <span key={s} className="cs-pill" style={{ display: 'inline-flex', gap: 6 }}>
                            {s}
                            <button type="button" style={{ border: 0, background: 'none', padding: 0 }} onClick={() => setForm(prev => ({ ...prev, selection_stages: prev.selection_stages.filter(x => x !== s) }))}>x</button>
                          </span>
                        ))}
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <input id={`${idPrefix}-stg`} value={stageDraft} onChange={e => setStageDraft(e.target.value)} placeholder="Add selection stage" />
                        <button type="button" className="cs-button cs-small" onClick={() => addChip('selection_stages', stageDraft, setStageDraft)}>Add</button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="cs-overview-grid-balanced">
                  <div style={{ display: 'grid', gap: 12, padding: 16, borderRadius: 16, background: '#fff', border: '1px solid var(--cs-line)' }}>
                    <strong style={{ fontSize: 15 }}>Public Listing Card Preview</strong>
                    {resolvedPreviewBanner && (
                      <img src={resolvedPreviewBanner} alt="Opportunity banner preview" style={{ width: '100%', height: 150, objectFit: 'cover', borderRadius: 12 }} />
                    )}
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <span className="cs-pill">External Partner</span>
                      <span className="cs-pill">{form.category}</span>
                      {form.is_renewable && <span className="cs-status cs-success">Renewable</span>}
                    </div>
                    <h3 style={{ margin: 0, fontSize: 19 }}>{form.title || 'Untitled Partner Opportunity'}</h3>
                    <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>{form.benefit || 'Grant award summary'}</p>
                    <dl className="cs-dl">
                      <div><dt>Organisation</dt><dd>{activeAgency?.name || 'Not selected'}</dd></div>
                      <div><dt>Authority Ref</dt><dd>{form.authority_reference || 'Missing'}</dd></div>
                      <div><dt>Documents</dt><dd>{form.required_documents.length} required/optional docs · {form.selection_stages.length} stages</dd></div>
                      <div><dt>Apply Link</dt><dd>{form.application_url || 'Missing'}</dd></div>
                    </dl>
                  </div>

                  <div style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
                    <div className="cs-input">
                      <label htmlFor={`${idPrefix}-tags`}>Search Tags</label>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                        {form.tags.map(t => (
                          <span key={t} className="cs-pill" style={{ display: 'inline-flex', gap: 6 }}>
                            {t}
                            <button type="button" style={{ border: 0, background: 'none', padding: 0 }} onClick={() => setForm(prev => ({ ...prev, tags: prev.tags.filter(x => x !== t) }))}>x</button>
                          </span>
                        ))}
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <input id={`${idPrefix}-tags`} value={tagDraft} onChange={e => setTagDraft(e.target.value)} placeholder="Add tag" />
                        <button type="button" className="cs-button cs-small" onClick={() => addChip('tags', tagDraft, setTagDraft, 16)}>Add</button>
                      </div>
                    </div>
                    <div className="cs-notice">
                      Submitting directly sends this version to the Institutional Moderation Queue so admins can review and publish it onto the public Scholarships page.
                    </div>
                  </div>
                </div>
              )}

              {error && <div className="cs-notice cs-error" role="alert">{error}</div>}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                {step > 1 ? (
                  <button type="button" className="cs-button" onClick={() => setStep(s => s - 1)}><ArrowLeft size={15} /> Back</button>
                ) : <span />}
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {step < 3 ? (
                    <button type="button" className="cs-button cs-primary" onClick={() => setStep(s => s + 1)}>Continue <ArrowRight size={15} /></button>
                  ) : (
                    <>
                      <button type="submit" className="cs-button" disabled={!token || busy}>
                        <PlusCircle size={15} /> {busy ? 'Saving...' : 'Save as Draft'}
                      </button>
                      <button type="button" className="cs-button cs-primary" disabled={!token || busy} onClick={() => submitOpportunity(true)}>
                        <Send size={15} /> {busy ? 'Submitting...' : 'Save & Submit for Moderation'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </form>
          )}
            </>
          )}
        </div>
      </DoubleBezelCard>
    </div>
  )
}
