import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { API } from '../utils/api'
import './Sell.css'

/* ── tiny helpers ── */
const escJ = s => String(s).replace(/\\/g,"\\\\").replace(/'/g,"\\'")

const STEPS = ['Method','Brand','Model','Variant','Screen','Body','Functions','Accessories']
const BRAND_ICONS = {Apple:'phone_iphone',Samsung:'smartphone',Google:'google',OnePlus:'lens',Xiaomi:'radio_button_checked',Redmi:'aod',Poco:'bolt',Realme:'diamond',Oppo:'photo_camera',Vivo:'music_note',Nothing:'lens_blur',iQOO:'rocket_launch',Motorola:'sensors'}
const FUNC_Q = [
  {key:'backCamera',icon:'photo_camera',label:'Back camera works?',desc:'Photos & videos clear'},
  {key:'frontCamera',icon:'camera_front',label:'Front camera works?',desc:'Selfie camera OK'},
  {key:'chargingPort',icon:'power',label:'Charging port OK?',desc:'Phone charges properly'},
  {key:'speaker',icon:'volume_up',label:'Speaker OK?',desc:'Audio clear in calls/music'},
  {key:'calls',icon:'call',label:'Calls work?',desc:'Can make & receive calls'},
  {key:'touch',icon:'touch_app',label:'Touchscreen OK?',desc:'Touch response good'},
  {key:'volBtn',icon:'volume_down',label:'Volume buttons work?',desc:'Up/down buttons fine'},
  {key:'pwrBtn',icon:'power_settings_new',label:'Power button OK?',desc:'Lock/unlock working'},
]
const ACC_Q = [
  {key:'warranty',icon:'verified',label:'Warranty available?',desc:'Manufacturer warranty remaining'},
  {key:'gstBill',icon:'receipt_long',label:'Original bill?',desc:'GST bill or invoice'},
  {key:'origCharger',icon:'battery_charging_full',label:'Original charger?',desc:'Box charger included'},
  {key:'origBox',icon:'inventory_2',label:'Original box?',desc:'Original packaging box'},
]

const initState = () => ({
  step:0, method:null, brand:null, model:null, variant:null,
  screenCond:null, bodyCond:null,
  backCamera:null,frontCamera:null,chargingPort:null,speaker:null,
  calls:null,touch:null,volBtn:null,pwrBtn:null,
  warranty:null,gstBill:null,origCharger:null,origBox:null,
  possibleModels:[], modelConfirmed:false, aiError:null,
  aiResult:null  // full AI response — used to pre-fill conditions
})

const AI_STEPS = [
  { icon: '🔍', label: 'Reading image data...' },
  { icon: '📡', label: 'Sending images to AI...' },
  { icon: '🧠', label: 'AI is analyzing the device...' },
  { icon: '🔬', label: 'Identifying model & condition...' },
  { icon: '✅', label: 'Almost there...' },
]

export default function Sell() {
  const [state, setState] = useState(initState())
  const [files, setFiles] = useState([])
  const [previews, setPreviews] = useState([])
  const [loading, setLoading] = useState(false)
  const [loadingStep, setLoadingStep] = useState(0)
  const [result, setResult] = useState(null)
  const fileRef = useRef()

  // Listing state
  const [listingPrice, setListingPrice] = useState('')
  const [appealReason, setAppealReason] = useState('')
  const [listingPhotos, setListingPhotos] = useState([])      // Cloudinary URLs after upload
  const [listingFiles, setListingFiles] = useState([])        // raw File objects for manual method
  const [listingPreviews, setListingPreviews] = useState([])  // local preview URLs
  const [uploadingPhotos, setUploadingPhotos] = useState(false)
  const [submittingListing, setSubmittingListing] = useState(false)
  const [listingDone, setListingDone] = useState(null)  // {needsApproval, price}
  const listingFileRef = useRef()

  const { token, isLoggedIn } = useAuth()
  const navigate = useNavigate()

  const upd = patch => setState(s => ({ ...s, ...patch }))

  /* ── Handle listing photo upload for manual method ── */
  const handleListingFiles = (fs) => {
    const arr = Array.from(fs).slice(0, 5)
    setListingFiles(arr)
    setListingPreviews([])
    arr.forEach(f => {
      const r = new FileReader()
      r.onload = e => setListingPreviews(p => [...p, e.target.result])
      r.readAsDataURL(f)
    })
  }

  /* ── Upload photos to Cloudinary via backend (sequential + retry) ── */
  const uploadPhotosToCloud = async (rawFiles) => {
    if (!rawFiles || rawFiles.length === 0) return []
    setUploadingPhotos(true)
    try {
      const uploadOne = async (file, attempt = 1) => {
        const fd = new FormData()
        fd.append('photos', file)
        const controller = new AbortController()
        const timer = setTimeout(() => controller.abort(), 60000) // 60s timeout per image
        try {
          const res = await fetch(`${API}/api/upload/photos`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
            body: fd,
            signal: controller.signal,
          })
          clearTimeout(timer)
          const data = await res.json()
          if (!res.ok) throw new Error(data.error || 'Upload failed')
          return data.urls[0]
        } catch (err) {
          clearTimeout(timer)
          if (attempt < 2) {
            console.warn(`⚠️ Upload attempt ${attempt} failed for ${file.name}, retrying...`)
            await new Promise(r => setTimeout(r, 1500))
            return uploadOne(file, attempt + 1)
          }
          throw err
        }
      }

      // Upload one-by-one to avoid overloading Cloudinary
      const urls = []
      for (const file of Array.from(rawFiles)) {
        const url = await uploadOne(file)
        urls.push(url)
      }
      return urls
    } finally {
      setUploadingPhotos(false)
    }
  }

  /* ── Submit listing to marketplace ── */
  const submitListing = async () => {
    if (!isLoggedIn) { navigate('/auth'); return }
    if (!result) return
    setSubmittingListing(true)
    try {
      let photoUrls = listingPhotos
      if (state.method === 'manual' && listingFiles.length > 0 && listingPhotos.length === 0) {
        photoUrls = await uploadPhotosToCloud(listingFiles)
        setListingPhotos(photoUrls)
      } else if (state.method === 'ai' && files.length > 0 && listingPhotos.length === 0) {
        photoUrls = await uploadPhotosToCloud(files)
        setListingPhotos(photoUrls)
      }

      const price = Number(listingPrice) || result.price
      const res = await fetch(`${API}/api/listings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          brand: state.brand,
          model: state.model,
          storage: result.storage ? (result.storage >= 1024 ? result.storage / 1024 + 'TB' : result.storage + 'GB') : undefined,
          ram: result.ram ? result.ram + 'GB' : undefined,
          condition: result.condLabel,
          screenCondition: state.screenCond,
          bodyCondition: state.bodyCond,
          batteryHealth: 85,
          age: result.age,
          originalBox: state.origBox === 1,
          charger: state.origCharger === 1,
          earphones: false,
          backCamera: state.backCamera === 1,
          frontCamera: state.frontCamera === 1,
          chargingPort: state.chargingPort === 1,
          speaker: state.speaker === 1,
          calls: state.calls === 1,
          touch: state.touch === 1,
          volBtn: state.volBtn === 1,
          pwrBtn: state.pwrBtn === 1,
          warranty: state.warranty === 1,
          gstBill: state.gstBill === 1,
          photos: photoUrls,
          aiPredictedPrice: result.price,
          aiRangeMin: Math.round(result.price * 0.93 / 100) * 100,
          aiRangeMax: Math.round(result.price * 1.07 / 100) * 100,
          requestedPrice: price,
          appealReason,
          description: `${state.brand} ${state.model} — ${result.condLabel} condition`,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Listing failed')
      setListingDone({ needsApproval: data.needsApproval, price })
    } catch (err) {
      alert('Error: ' + err.message)
    } finally {
      setSubmittingListing(false)
    }
  }

  /* ── Find which brand owns this model name in PHONES dataset ── */
  const findBrandForModel = (modelName) => {
    const phones = window.PHONES || {}
    // Try exact match first
    for (const brand of Object.keys(phones)) {
      if (phones[brand][modelName]) return brand
    }
    // Try case-insensitive match
    const lower = modelName.toLowerCase().trim()
    for (const brand of Object.keys(phones)) {
      const found = Object.keys(phones[brand]).find(m => m.toLowerCase().trim() === lower)
      if (found) return brand
    }
    // Try partial match (handles "Redmi 10A" vs "Redmi 10A Sport" etc.)
    for (const brand of Object.keys(phones)) {
      const found = Object.keys(phones[brand]).find(m =>
        m.toLowerCase().includes(lower) || lower.includes(m.toLowerCase())
      )
      if (found) return brand
    }
    return null
  }

  /* ── Resolve exact model key from PHONES (handles case differences) ── */
  const resolveModelKey = (brandName, modelName) => {
    const phones = window.PHONES || {}
    if (!brandName || !phones[brandName]) return null
    const exact = phones[brandName][modelName]
    if (exact) return modelName
    const lower = modelName.toLowerCase().trim()
    return Object.keys(phones[brandName]).find(m => m.toLowerCase().trim() === lower) || null
  }

  /* ── AI upload ── */
  const handleFiles = fs => {
    const arr = Array.from(fs).slice(0,6)
    setFiles(arr)
    setPreviews([])
    arr.forEach(f => {
      const r = new FileReader()
      r.onload = e => setPreviews(p => [...p, e.target.result])
      r.readAsDataURL(f)
    })
  }

  const analyzeAI = async () => {
    if (!files.length) return
    setLoading(true)
    setLoadingStep(0)

    // Cycle through loading steps to show progress
    let step = 0
    const stepInterval = setInterval(() => {
      step = Math.min(step + 1, AI_STEPS.length - 1)
      setLoadingStep(step)
    }, 3500)

    try {
      const fd = new FormData()
      files.forEach(f => fd.append('images', f))
      const res = await fetch('/api/analyze-phone', { method:'POST', body:fd })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || `Server error ${res.status}`)
      }
      const data = await res.json()
      const candidates = Array.isArray(data.possible_models)
        ? data.possible_models.map(i => ({ name:typeof i==='string'?i:i?.name||'', confidence:i?.confidence??null }))
            .filter(i => i.name).slice(0,10)
        : data.model ? [{ name:data.model, confidence:null }] : []
      const brandGuess = data.brand_guess || null

      // Map AI condition fields → state keys
      const aiConditions = {
        screenCond: data.screen_condition || null,
        bodyCond:   data.body_condition   || null,
        backCamera:    data.back_camera_working    != null ? (data.back_camera_working    ? 1 : 0) : null,
        frontCamera:   data.front_camera_working   != null ? (data.front_camera_working   ? 1 : 0) : null,
        chargingPort:  data.charging_port_working  != null ? (data.charging_port_working  ? 1 : 0) : null,
        speaker:       data.speaker_working        != null ? (data.speaker_working        ? 1 : 0) : null,
        touch:         data.touch_working          != null ? (data.touch_working          ? 1 : 0) : null,
        volBtn:        data.volume_buttons_working != null ? (data.volume_buttons_working ? 1 : 0) : null,
        pwrBtn:        data.power_button_working   != null ? (data.power_button_working   ? 1 : 0) : null,
        calls: null   // AI doesn't assess call function from photos
      }

      if (candidates.length === 0) {
        upd({ possibleModels:[], modelConfirmed:false, step:2, aiError:'AI could not identify the phone. Please select manually.', brandGuess, aiResult:data })
      } else if (candidates.length === 1) {
        const onlyModel = candidates[0].name
        const brand = findBrandForModel(onlyModel)
        const resolvedModel = brand ? resolveModelKey(brand, onlyModel) : null
        upd({ possibleModels:candidates, modelConfirmed:true, model:resolvedModel||onlyModel, brand, step:2, aiError:null, brandGuess, aiResult:data, ...aiConditions })
      } else {
        upd({ possibleModels:candidates, modelConfirmed:false, step:2, aiError:null, brandGuess, aiResult:data, aiConditions })
      }
    } catch(e) {
      upd({ step:2, possibleModels:[], aiError:'Error: ' + e.message })
    } finally {
      clearInterval(stepInterval)
      setLoading(false)
    }
  }

  /* ── price calc ── */
  const calcPrice = () => {
    if (!window.PHONES) return alert('Phone data not loaded')
    const phone = window.PHONES[state.brand]?.[state.model]
    if (!phone || !state.variant) return
    const v = state.variant
    const age = new Date().getFullYear() - phone.releaseYear
    const sMap={'Original':4,'Replaced-Authorized':3,'Replaced-Local':2,'Broken':1}
    const bMap={'No Damage':4,'Minor Scratches':3,'Dents':2,'Panel Broken/Missing':1}
    const ss=sMap[state.screenCond], bs=bMap[state.bodyCond]
    const avg=(ss+bs)/2
    let cs=avg>=3.5?4:avg>=2.5?3:avg>=1.5?2:1
    const faults=[1-state.calls,1-state.touch,1-state.frontCamera,1-state.backCamera,1-state.speaker,1-state.volBtn,1-state.pwrBtn,1-state.chargingPort,state.screenCond==='Broken'?1:0,state.bodyCond==='Panel Broken/Missing'?1:0].reduce((a,b)=>a+b,0)
    const health=cs*0.30+ss*0.25+bs*0.15+(85/100)*4*0.20+(1-faults/(faults+1))*4*0.10
    let base=v.retailPrice*0.75*Math.max(0.3,1-age*0.13)*(0.7+(health/4)*0.3)*Math.max(0.5,1-faults*0.05)
    if(state.screenCond==='Broken') base*=0.75
    if(state.bodyCond==='Panel Broken/Missing') base*=0.82
    if(state.warranty) base*=1.04
    if(state.gstBill) base*=1.02
    base=Math.max(v.origPrice*0.05, Math.min(v.origPrice*0.9, base))
    const price=Math.round(base/500)*500
    const retention=((price/v.origPrice)*100).toFixed(1)
    setResult({ price, retention, origPrice:v.origPrice, age, storage:v.storage, ram:v.ram, condLabel:['','Poor','Fair','Good','Like New'][cs] })
    setState(s => ({...s, step:99}))
  }

  /* ─── RENDER HELPERS ─── */
  const PHONES = typeof window !== 'undefined' ? window.PHONES : {}

  const ProgressBar = () => {
    if (state.step === 0) return null
    const activeSteps = STEPS.slice(1)
    const cur = state.step - 1
    return (
      <div className="sell-progress">
        {activeSteps.map((s,i) => (
          <div key={s} className={`sp-step ${i<cur?'done':i===cur?'active':''}`}>
            <div className="sp-dot">{i<cur?'✓':i+1}</div>
            <div className="sp-label">{s}</div>
          </div>
        ))}
      </div>
    )
  }

  /* step 0: method */
  if (state.step === 0) {
    return (
      <div className="page sell-page" style={{ paddingTop: 88 }}>
      <div className="sell-hero">
        <div className="container">
          <span className="badge">
            <span className="material-symbols-outlined icon-small">sell</span>
            Valuation
          </span>
          <h1>Get a <span className="gradient-text">spatial AI valuation</span> instantly</h1>
          <p>Choose your valuation method to begin.</p>
        </div>
        <div className="sell-glow" />
      </div>
      <div className="container sell-body">
        <div className="method-grid">
          <button className="method-card glass-panel floating-element" onClick={() => upd({ method:'ai', step:1 })}>
            <div className="method-icon material-symbols-outlined">memory</div>
            <h3>Spatial AI Scan</h3>
            <p>Upload photos — our vision model identifies the device and condition.</p>
            <div className="method-tag">Recommended</div>
          </button>
          <button className="method-card glass-panel floating-element" onClick={() => upd({ method:'manual', step:1 })}>
            <div className="method-icon material-symbols-outlined">edit_square</div>
            <h3>Manual Input</h3>
            <p>Select brand, model, and manually input device details step-by-step.</p>
          </button>
        </div>
      </div>
    </div>
    )
  }

  /* step 99: result */
  if (state.step === 99 && result) {
    const retF = parseFloat(result.retention)
    const verdict = retF>=55?['#10b981','🟢 Great Value']:retF>=35?['#f59e0b','🟡 Average Value']:['#ef4444','🔴 Low Value']
    const rangeMin = Math.round(result.price * 0.93 / 100) * 100
    const rangeMax = Math.round(result.price * 1.07 / 100) * 100
    const enteredPrice = Number(listingPrice) || result.price
    const isAboveRange = enteredPrice > rangeMax
    const isBelowMin  = enteredPrice < rangeMin

    // Listing success screen
    if (listingDone) {
      return (
        <div className="page sell-page" style={{ paddingTop: 88 }}>
          <div className="container sell-body">
            <div className="result-wrapper">
              <div className="listing-success">
                <div className="listing-success-icon">{listingDone.needsApproval ? '⏳' : '🎉'}</div>
                <h2>{listingDone.needsApproval ? 'Appeal Submitted!' : 'Listed on Marketplace!'}</h2>
                <p>
                  {listingDone.needsApproval
                    ? `Your requested price of ₹${Number(listingDone.price).toLocaleString('en-IN')} is above the AI range. Our team will review your appeal and email you at ${token ? 'your email' : ''}.`
                    : `Your phone is now live on the marketplace at ₹${Number(listingDone.price).toLocaleString('en-IN')}.`
                  }
                </p>
                <div className="listing-success-btns">
                  <Link to="/buy" className="btn-primary" style={{ textDecoration:'none', display:'inline-flex', alignItems:'center', gap:8 }}>
                    <span className="material-symbols-outlined">storefront</span> View Marketplace
                  </Link>
                  <button className="btn-outline" onClick={() => { setState(initState()); setResult(null); setListingDone(null); setListingPrice(''); setListingPhotos([]); setListingFiles([]); setListingPreviews([]) }}>
                    Check Another Phone
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )
    }

    return (
      <div className="page sell-page" style={{ paddingTop: 88 }}>
        <div className="container sell-body">
          <div className="result-wrapper result-wrapper--wide">

            {/* LEFT — price result */}
            <div className="result-left">
              <div className="result-hero">
                <div className="r-label">ESTIMATED RESALE VALUE</div>
                <div className="r-price">₹{result.price.toLocaleString('en-IN')}</div>
                <div className="r-range-tag">
                  <span className="material-symbols-outlined">swap_vert</span>
                  Negotiation Range: ₹{rangeMin.toLocaleString('en-IN')} – ₹{rangeMax.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="result-body-card">
                {[
                  ['Original Price', `₹${result.origPrice.toLocaleString('en-IN')}`],
                  ['Phone Age', result.age===0?'New (2025)':result.age+' year(s)'],
                  ['Storage', result.storage>=1024?(result.storage/1024)+'TB':result.storage+'GB'],
                  ['RAM', result.ram+'GB'],
                  ['Condition', result.condLabel],
                  ['Value Retention', result.retention+'%'],
                ].map(([k,v]) => (
                  <div key={k} className="r-row">
                    <span className="r-key">{k}</span>
                    <span className="r-val" style={k==='Value Retention'?{color:'var(--green)'}:{}}>{v}</span>
                  </div>
                ))}
                <div style={{ textAlign:'center', marginTop:16 }}>
                  <span className="verdict-chip" style={{ background:`${verdict[0]}18`, color:verdict[0] }}>{verdict[1]}</span>
                </div>
              </div>
              <button className="btn-outline" style={{ width:'100%', marginTop:12 }} onClick={() => { setState(initState()); setResult(null); setListingPrice(''); setListingPhotos([]) }}>
                <span className="material-symbols-outlined">restart_alt</span> Check Another Phone
              </button>
            </div>

            {/* RIGHT — listing panel */}
            <div className="result-right">
              <div className="listing-panel">
                <div className="listing-panel-header">
                  <span className="material-symbols-outlined">storefront</span>
                  List on Marketplace
                </div>

                {/* Photos — manual method must upload, AI method uses already-captured photos */}
                <div className="listing-section">
                  <div className="listing-section-label">📸 Phone Photos {state.method === 'manual' && <span className="listing-required">Required to list</span>}</div>
                  {state.method === 'ai' ? (
                    <div className="listing-ai-photos">
                      {previews.map((p, i) => <img key={i} src={p} alt="" className="listing-thumb" />)}
                      <span className="listing-photo-note">Using your uploaded AI scan photos ({previews.length} photo{previews.length !== 1 ? 's' : ''})</span>
                    </div>
                  ) : (
                    <>
                      <div
                        className="listing-upload-area"
                        onClick={() => listingFileRef.current.click()}
                      >
                        <input
                          ref={listingFileRef}
                          type="file"
                          accept="image/*"
                          multiple
                          style={{ display: 'none' }}
                          onChange={e => handleListingFiles(e.target.files)}
                        />
                        {listingPreviews.length > 0 ? (
                          <div className="listing-previews">
                            {listingPreviews.map((p, i) => <img key={i} src={p} alt="" className="listing-thumb" />)}
                          </div>
                        ) : (
                          <div className="listing-upload-placeholder">
                            <span className="material-symbols-outlined">add_a_photo</span>
                            <span>Click to upload photos</span>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>

                {/* Price input */}
                <div className="listing-section">
                  <div className="listing-section-label">💰 Your Listing Price</div>
                  <div className="listing-range-hint">
                    Negotiation Range: <strong>₹{rangeMin.toLocaleString('en-IN')} – ₹{rangeMax.toLocaleString('en-IN')}</strong>
                  </div>
                  <input
                    type="number"
                    className="listing-price-input"
                    placeholder={`Enter price (default: ₹${result.price.toLocaleString('en-IN')})`}
                    value={listingPrice}
                    onChange={e => setListingPrice(e.target.value)}
                  />
                  {isAboveRange && (
                    <div className="listing-appeal-notice">
                      <span className="material-symbols-outlined">info</span>
                      Price is above AI range — this will go to our team for approval. Your phone will be listed at ₹{result.price.toLocaleString('en-IN')} until approved.
                    </div>
                  )}
                  {isBelowMin && listingPrice && (
                    <div className="listing-warn-notice">
                      <span className="material-symbols-outlined">warning</span>
                      Price is below the minimum range of ₹{rangeMin.toLocaleString('en-IN')}
                    </div>
                  )}
                </div>

                {/* Appeal reason — only shown if above range */}
                {isAboveRange && (
                  <div className="listing-section">
                    <div className="listing-section-label">📝 Reason for appeal (optional)</div>
                    <textarea
                      className="listing-reason-input"
                      rows={3}
                      placeholder="e.g. Phone is in mint condition, bought recently..."
                      value={appealReason}
                      onChange={e => setAppealReason(e.target.value)}
                    />
                  </div>
                )}

                {/* Submit */}
                {!isLoggedIn ? (
                  <div className="listing-login-prompt">
                    <span className="material-symbols-outlined">lock</span>
                    <span>You need to be signed in to list on marketplace</span>
                    <Link to="/auth" className="btn-primary" style={{ textDecoration:'none', display:'inline-flex', alignItems:'center', gap:6, padding:'10px 20px', borderRadius:12 }}>
                      Sign In
                    </Link>
                  </div>
                ) : (
                  <button
                    className="listing-submit-btn"
                    onClick={submitListing}
                    disabled={
                      submittingListing || uploadingPhotos ||
                      (state.method === 'manual' && listingFiles.length === 0) ||
                      isBelowMin
                    }
                  >
                    {submittingListing || uploadingPhotos ? (
                      <><span className="sell-spinner" /> {uploadingPhotos ? 'Uploading photos...' : 'Listing...'}</>
                    ) : isAboveRange ? (
                      <><span className="material-symbols-outlined">gavel</span> Submit Appeal & List</>
                    ) : (
                      <><span className="material-symbols-outlined">storefront</span> List on Marketplace</>
                    )}
                  </button>
                )}
              </div>
            </div>

          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page sell-page" style={{ paddingTop: 88 }}>
      {loading && (
        <div className="sell-loading">
          <div className="sell-loading-card">
            <div className="sell-loading-icon-wrap">
              <span className="sell-loading-emoji">{AI_STEPS[loadingStep].icon}</span>
              <div className="sell-ring-spinner" />
            </div>
            <p className="sell-loading-label">{AI_STEPS[loadingStep].label}</p>
            <div className="sell-loading-steps">
              {AI_STEPS.map((s, i) => (
                <div key={i} className={`sell-loading-dot ${i < loadingStep ? 'done' : i === loadingStep ? 'active' : ''}`} />
              ))}
            </div>
            <p className="sell-loading-sub">This may take 10–30 seconds</p>
          </div>
        </div>
      )}
      <div className="container sell-body">
        <ProgressBar />
        <div className="sell-card glass-panel floating-element">

          {/* AI UPLOAD — step 1 ai */}
          {state.method==='ai' && state.step===1 && (
            <>
              <div className="sc-header">
                <div className="sc-step">Step 1 of {STEPS.length-1}</div>
                <h2>Upload Phone Photos</h2>
                <p>Up to 6 photos for best AI accuracy</p>
              </div>
              <div className="sc-body">
                <div className="ai-note">⚠️ AI may show multiple options if image is unclear — you'll pick the correct one.</div>
                <div className="upload-area" onClick={() => fileRef.current.click()}>
                  <input ref={fileRef} type="file" accept="image/*" multiple style={{display:'none'}} onChange={e => handleFiles(e.target.files)} />
                  {previews.length ? (
                    <div className="previews">{previews.map((p,i) => <img key={i} src={p} alt="" className="prev-img" />)}</div>
                  ) : (
                    <div className="upload-placeholder"><div className="u-icon material-symbols-outlined">add_a_photo</div><p>Click or drag photos here</p><span>Supports JPG, PNG up to 6 files</span></div>
                  )}
                </div>
                <button className="btn-primary" disabled={!files.length} onClick={analyzeAI} style={{ width:'100%', marginTop:16 }}>
                  <span className="material-symbols-outlined" style={{verticalAlign: 'middle', marginRight: '6px'}}>memory</span> 
                  Run Spatial Diagnostics
                </button>
              </div>
              <div className="sc-footer"><button className="btn-outline" onClick={() => setState(initState())}>← Back</button></div>
            </>
          )}

          {/* AI MODEL SELECT — step 2 ai */}
          {state.method==='ai' && state.step===2 && !state.modelConfirmed && (
            <>
              <div className="sc-header">
                <div className="sc-step">Step 2</div>
                <h2>AI Detected These Models</h2>
                <p>Select the correct one</p>
              </div>
              <div className="sc-body">
                {/* AI error or no models fallback */}
                {(state.aiError || state.possibleModels.length === 0) && (
                  <div style={{ textAlign:'center', padding: '20px 0' }}>
                    <div style={{ fontSize:40, marginBottom:12 }}>🤖</div>
                    <p style={{ color:'var(--danger)', fontWeight:700, marginBottom:8 }}>
                      {state.aiError || 'AI could not detect models from these photos.'}
                    </p>
                    <p style={{ color:'var(--muted)', fontSize:14, marginBottom:20 }}>Try uploading clearer photos, or select your phone manually.</p>
                    <button className="btn-primary" style={{ marginBottom:10 }} onClick={() => upd({ method:'manual', step:1, aiError:null })}>Select Manually →</button>
                  </div>
                )}
                {state.possibleModels.length > 0 && (
                  <div className="opt-grid">
                    {state.possibleModels.map(c => (
                      <button key={c.name} className="opt-card" onClick={() => {
                        // Find the brand that owns this model in PHONES dataset
                        const brand = findBrandForModel(c.name)
                        const resolvedModel = brand ? resolveModelKey(brand, c.name) : null
                        // Pre-fill AI-detected conditions when model is selected
                        const aiC = state.aiConditions || {}
                        upd({
                          model: resolvedModel || c.name,
                          brand,
                          modelConfirmed: true,
                          screenCond:   aiC.screenCond   ?? null,
                          bodyCond:     aiC.bodyCond     ?? null,
                          backCamera:   aiC.backCamera   ?? null,
                          frontCamera:  aiC.frontCamera  ?? null,
                          chargingPort: aiC.chargingPort ?? null,
                          speaker:      aiC.speaker      ?? null,
                          touch:        aiC.touch        ?? null,
                          volBtn:       aiC.volBtn       ?? null,
                          pwrBtn:       aiC.pwrBtn       ?? null,
                        })
                      }}>
                        <span className="opt-icon material-symbols-outlined">smartphone</span>
                        <span className="opt-name">{c.name}</span>
                        {c.confidence && <span className="opt-conf">{c.confidence}% match</span>}
                        {(() => { const b = findBrandForModel(c.name); return b ? <span className="opt-conf" style={{color:'var(--green)'}}>✓ In database</span> : <span className="opt-conf" style={{color:'var(--muted)'}}>Manual entry needed</span> })()}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="sc-footer"><button className="btn-outline" onClick={() => upd({ step:1, aiError:null })}>← Re-upload</button></div>
            </>
          )}

          {/* BRAND — step 1 manual */}
          {state.method==='manual' && state.step===1 && (
            <>
              <div className="sc-header">
                <div className="sc-step">Step 1 of {STEPS.length-1}</div>
                <h2>Select Brand</h2>
                <p>Choose your phone's brand</p>
              </div>
              <div className="sc-body">
                <div className="opt-grid">
                  {PHONES && Object.keys(PHONES).map(b => (
                    <button key={b} className={`opt-card ${state.brand===b?'selected':''}`} onClick={() => upd({ brand:b, model:null, variant:null })}>
                      <span className="opt-icon material-symbols-outlined">{BRAND_ICONS[b]||'smartphone'}</span>
                      <span className="opt-name">{b}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="sc-footer">
                <button className="btn-outline" onClick={() => setState(initState())}>← Back</button>
                <button className="btn-primary" disabled={!state.brand} onClick={() => upd({ step:2 })}>Next →</button>
              </div>
            </>
          )}

          {/* MODEL — step 2 manual */}
          {state.method==='manual' && state.step===2 && (
            <>
              <div className="sc-header">
                <div className="sc-step">Step 2 of {STEPS.length-1}</div>
                <h2>Select Model</h2>
                <p>{state.brand} models</p>
              </div>
              <div className="sc-body">
                <div className="opt-grid" style={{ gridTemplateColumns:'repeat(auto-fill,minmax(150px,1fr))' }}>
                  {PHONES && PHONES[state.brand] && Object.keys(PHONES[state.brand]).map(m => (
                    <button key={m} className={`opt-card ${state.model===m?'selected':''}`} onClick={() => upd({ model:m, variant:null })}>
                      <span className="opt-icon material-symbols-outlined">smartphone</span>
                      <span className="opt-name" style={{ fontSize:12 }}>{m}</span>
                      <span className="opt-conf">{PHONES[state.brand][m].releaseYear}{PHONES[state.brand][m].is5G?' · 5G':''}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="sc-footer">
                <button className="btn-outline" onClick={() => upd({ step:1 })}>← Back</button>
                <button className="btn-primary" disabled={!state.model} onClick={() => upd({ step:3 })}>Next →</button>
              </div>
            </>
          )}

          {/* VARIANT — step 3 manual / step 2 ai (confirmed) */}
          {((state.method==='manual' && state.step===3) || (state.method==='ai' && state.step===2 && state.modelConfirmed)) && (
            <>
              {(() => {
                const stepN = state.method==='manual'?3:2
                let phone = PHONES && state.brand && state.model ? PHONES[state.brand]?.[state.model] : null
                let resolvedBrand = state.brand
                let resolvedModel = state.model

                // Smart fallback: if not found via state.brand, search all brands
                if (!phone && state.model) {
                  for (const b of Object.keys(PHONES || {})) {
                    // exact
                    if (PHONES[b][state.model]) { phone = PHONES[b][state.model]; resolvedBrand = b; resolvedModel = state.model; break }
                    // case-insensitive
                    const lower = state.model.toLowerCase().trim()
                    const key = Object.keys(PHONES[b]).find(m => m.toLowerCase().trim() === lower)
                    if (key) { phone = PHONES[b][key]; resolvedBrand = b; resolvedModel = key; break }
                    // partial
                    const partKey = Object.keys(PHONES[b]).find(m => m.toLowerCase().includes(lower) || lower.includes(m.toLowerCase()))
                    if (partKey) { phone = PHONES[b][partKey]; resolvedBrand = b; resolvedModel = partKey; break }
                  }
                  // If we found it via fuzzy search, patch state so downstream steps work
                  if (phone && (resolvedBrand !== state.brand || resolvedModel !== state.model)) {
                    setTimeout(() => upd({ brand: resolvedBrand, model: resolvedModel }), 0)
                  }
                }

                if (!phone) return (
                  <div className="sc-header">
                    <h2>⚠️ Model not found in database</h2>
                    <p style={{color:'var(--muted)',marginBottom:16}}>"{state.model}" is not in our price database yet. Please select manually.</p>
                    <div className="sc-footer"><button className="btn-outline" onClick={()=>upd({method:'manual',step:1,brand:null,model:null})}>Select Manually</button></div>
                  </div>
                )
                const variants = phone.variants
                const storages = [...new Set(variants.map(v=>v.storage))].sort((a,b)=>a-b)
                const rams = [...new Set(variants.map(v=>v.ram))].sort((a,b)=>a-b)
                const selS = state.variant?.storage??null, selR = state.variant?.ram??null
                const valid = selS&&selR ? variants.find(v=>v.storage===selS&&v.ram===selR) : null
                const setS = s => {
                  // Toggle: agar same storage already selected hai toh deselect karo
                  if (selS === s) { upd({ variant: selR ? { storage: null, ram: selR } : null }); return }
                  const v = variants.find(v=>v.storage===s&&(selR===null||v.ram===selR))
                  upd({ variant: v||{storage:s,ram:null} })
                }
                const setR = r => {
                  // Toggle: agar same RAM already selected hai toh deselect karo
                  if (selR === r) { upd({ variant: selS ? { storage: selS, ram: null } : null }); return }
                  const v = variants.find(v=>v.ram===r&&(selS===null||v.storage===selS))
                  upd({ variant: v||{storage:selS,ram:r} })
                }
                return (
                  <>
                    <div className="sc-header">
                      <div className="sc-step">Step {stepN} of {STEPS.length-1}</div>
                      <h2>Storage &amp; RAM</h2>
                      <p>{state.brand} {state.model}</p>
                    </div>
                    <div className="sc-body">
                      <div className="var-section">
                        <div className="var-label">💾 Storage</div>
                        <div className="var-chips">
                          {storages.map(s => {
                            const avail = variants.some(v=>v.storage===s&&(selR===null||v.ram===selR))
                            return <button key={s} className={`var-chip ${selS===s?'selected':''} ${!avail?'disabled':''}`} disabled={!avail} onClick={()=>setS(s)}>{s>=1024?(s/1024)+'TB':s+'GB'}</button>
                          })}
                        </div>
                      </div>
                      <div className="var-section">
                        <div className="var-label">⚡ RAM</div>
                        <div className="var-chips">
                          {rams.map(r => {
                            const avail = variants.some(v=>v.ram===r&&(selS===null||v.storage===selS))
                            return <button key={r} className={`var-chip ${selR===r?'selected':''} ${!avail?'disabled':''}`} disabled={!avail} onClick={()=>setR(r)}>{r}GB RAM</button>
                          })}
                        </div>
                      </div>
                      {valid && <div className="orig-price-tag">✓ Original Price: ₹{valid.origPrice.toLocaleString('en-IN')}</div>}
                    </div>
                    <div className="sc-footer">
                      <button className="btn-outline" onClick={()=>upd({step:state.method==='manual'?2:1})}>← Back</button>
                      <button className="btn-primary" disabled={!valid} onClick={()=>upd({step:state.step+1})}>Next →</button>
                    </div>
                  </>
                )
              })()}
            </>
          )}

          {/* SCREEN */}
          {[['manual',4],['ai',3]].some(([m,s])=>state.method===m&&state.step===s) && (
            <>
              <div className="sc-header">
                <div className="sc-step">Step {state.method==='manual'?4:3} of {STEPS.length-1}</div>
                <h2>Screen Condition</h2>
                <p>How is the display?</p>
                {state.method==='ai' && state.aiConditions?.screenCond && (
                  <div className="ai-prefill-badge">
                    <span className="material-symbols-outlined" style={{fontSize:15,verticalAlign:'middle',marginRight:4}}>memory</span>
                    AI detected: <strong>{state.aiConditions.screenCond}</strong> — confirm or change below
                  </div>
                )}
              </div>
              <div className="sc-body">
                <div className="cond-grid">
                  {[['Original','verified','Perfect','Screen original'],['Replaced-Authorized','build','Auth Replaced','Service center'],['Replaced-Local','handyman','Local Replaced','Local shop'],['Broken','broken_image','Cracked','Screen cracked']].map(([v,icon,n,d]) => (
                    <button key={v} className={`cond-card ${state.screenCond===v?'selected':''}`} onClick={()=>upd({screenCond:v})}>
                      <div className="cond-icon material-symbols-outlined">{icon}</div>
                      <div className="cond-name">{n}</div>
                      <div className="cond-desc">{d}</div>
                      {state.method==='ai' && state.aiConditions?.screenCond===v && <div className="ai-pick-tag">🤖 AI pick</div>}
                    </button>
                  ))}
                </div>
              </div>
              <div className="sc-footer">
                <button className="btn-outline" onClick={()=>upd({step:state.step-1})}>← Back</button>
                <button className="btn-primary" disabled={!state.screenCond} onClick={()=>upd({step:state.step+1})}>Next →</button>
              </div>
            </>
          )}

          {/* BODY */}
          {[['manual',5],['ai',4]].some(([m,s])=>state.method===m&&state.step===s) && (
            <>
              <div className="sc-header">
                <div className="sc-step">Step {state.method==='manual'?5:4} of {STEPS.length-1}</div>
                <h2>Body Condition</h2>
                <p>Check frame and back panel</p>
                {state.method==='ai' && state.aiConditions?.bodyCond && (
                  <div className="ai-prefill-badge">
                    <span className="material-symbols-outlined" style={{fontSize:15,verticalAlign:'middle',marginRight:4}}>memory</span>
                    AI detected: <strong>{state.aiConditions.bodyCond}</strong> — confirm or change below
                  </div>
                )}
              </div>
              <div className="sc-body">
                <div className="cond-grid">
                  {[['No Damage','diamond','No Damage','Perfect body'],['Minor Scratches','edit','Scratches','Minor marks'],['Dents','warning','Dents','Visible dents'],['Panel Broken/Missing','error','Panel Broken','Back panel missing']].map(([v,icon,n,d]) => (
                    <button key={v} className={`cond-card ${state.bodyCond===v?'selected':''}`} onClick={()=>upd({bodyCond:v})}>
                      <div className="cond-icon material-symbols-outlined">{icon}</div>
                      <div className="cond-name">{n}</div>
                      <div className="cond-desc">{d}</div>
                      {state.method==='ai' && state.aiConditions?.bodyCond===v && <div className="ai-pick-tag">🤖 AI pick</div>}
                    </button>
                  ))}
                </div>
              </div>
              <div className="sc-footer">
                <button className="btn-outline" onClick={()=>upd({step:state.step-1})}>← Back</button>
                <button className="btn-primary" disabled={!state.bodyCond} onClick={()=>upd({step:state.step+1})}>Next →</button>
              </div>
            </>
          )}

          {/* FUNCTIONS */}
          {[['manual',6],['ai',5]].some(([m,s])=>state.method===m&&state.step===s) && (
            <>
              <div className="sc-header">
                <div className="sc-step">Step {state.method==='manual'?6:5} of {STEPS.length-1}</div>
                <h2>Functionality Check</h2>
                {state.method==='ai' && state.aiConditions && (
                  <p>🤖 AI pre-filled answers from your photos — review and correct if needed</p>
                )}
                {state.method!=='ai' && <p>Answer Yes / No for each</p>}
              </div>
              <div className="sc-body yn-body">
                {FUNC_Q.map(q => {
                  const aiVal = state.aiConditions?.[q.key]
                  return (
                    <div key={q.key} className="yn-row">
                      <div className="yn-icon material-symbols-outlined">{q.icon}</div>
                      <div className="yn-text">
                        <div className="yn-label">
                          {q.label}
                          {state.method==='ai' && aiVal!=null && (
                            <span className="ai-fn-tag">{aiVal===1?'🤖 Yes':'🤖 No'}</span>
                          )}
                        </div>
                        <div className="yn-desc">{q.desc}</div>
                      </div>
                      <div className="yn-btns">
                        <button className={`yn-btn yes ${state[q.key]===1?'sel':''}`} onClick={()=>upd({[q.key]:1})}>Yes</button>
                        <button className={`yn-btn no ${state[q.key]===0?'sel':''}`} onClick={()=>upd({[q.key]:0})}>No</button>
                      </div>
                    </div>
                  )
                })}
              </div>
              <div className="sc-footer">
                <button className="btn-outline" onClick={()=>upd({step:state.step-1})}>← Back</button>
                <button className="btn-primary" disabled={FUNC_Q.some(q=>state[q.key]===null)} onClick={()=>upd({step:state.step+1})}>Next →</button>
              </div>
            </>
          )}

          {/* ACCESSORIES */}
          {[['manual',7],['ai',6]].some(([m,s])=>state.method===m&&state.step===s) && (
            <>
              <div className="sc-header">
                <div className="sc-step">Step {state.method==='manual'?7:6} of {STEPS.length-1}</div>
                <h2>Accessories &amp; Documents</h2>
                <p>These boost your resale value</p>
              </div>
              <div className="sc-body yn-body">
                {ACC_Q.map(q => (
                  <div key={q.key} className="yn-row">
                    <div className="yn-icon material-symbols-outlined">{q.icon}</div>
                    <div className="yn-text">
                      <div className="yn-label">{q.label}</div>
                      <div className="yn-desc">{q.desc}</div>
                    </div>
                    <div className="yn-btns">
                      <button className={`yn-btn yes ${state[q.key]===1?'sel':''}`} onClick={()=>upd({[q.key]:1})}>Yes</button>
                      <button className={`yn-btn no ${state[q.key]===0?'sel':''}`} onClick={()=>upd({[q.key]:0})}>No</button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="sc-footer">
                <button className="btn-outline" onClick={()=>upd({step:state.step-1})}>← Back</button>
                <button className="btn-primary" disabled={ACC_Q.some(q=>state[q.key]===null)} onClick={calcPrice}>💰 Get Price</button>
              </div>
            </>
          )}

        </div>
      </div>
    </div>
  )
}
