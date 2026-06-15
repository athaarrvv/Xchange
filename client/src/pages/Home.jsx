import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import useReveal from '../hooks/useReveal'
import { API } from '../utils/api'
import './Home.css'

const condColor = {
  'Pristine': 'var(--accent-cyan)',
  'Excellent': '#34d399',
  'Good': '#fbbf24',
  'Fair': '#f87171',
  'Broken': '#ef4444'
}

const stats = [
  { num: '100K+', label: 'Market Data Points' },
  { num: '98.5%', label: 'Detection Accuracy' },
  { num: '< 1s', label: 'Inference Time' },
  { num: '256-bit', label: 'Secured Escrow' },
]

const features = [
  { icon: 'memory', title: 'Spatial AI Detection', desc: 'Our vision model scans your photos and identifies hardware, condition & faults instantly.' },
  { icon: 'monitoring', title: 'Market Oracle', desc: 'Real-time valuation trained on 100K+ Indian market transactions for precise resale value.' },
  { icon: 'verified_user', title: 'Verified Exchange', desc: 'Every transaction is KYC-verified with secure escrow-based processing.' },
  { icon: 'precision_manufacturing', title: 'Streamlined Liquidity', desc: 'Schedule a pickup or drop-off at our verified centers for a seamless hardware exchange.' },
]

const steps = [
  { step: '01', icon: 'photo_camera', title: 'Capture', desc: 'Upload photos from 4 angles.' },
  { step: '02', icon: 'document_scanner', title: 'Scan', desc: 'Neural net identifies model & condition.' },
  { step: '03', icon: 'currency_rupee', title: 'Quote', desc: 'Instant market-driven valuation.' },
  { step: '04', icon: 'check_circle', title: 'Exchange', desc: 'Accept offer and finalize the exchange securely.' },
]


export default function Home() {
  useReveal()
  const [liveListings, setLiveListings] = useState([])

  useEffect(() => {
    const token = localStorage.getItem('xchange_token')
    fetch(`${API}/api/listings`, {
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) }
    })
      .then(r => r.json())
      .then(data => setLiveListings(Array.isArray(data) ? data.slice(0, 4) : []))
      .catch(() => {})
  }, [])
  return (
    <div className="page home-page">
      {/* Ambient background glows */}
      <div className="ambient-glow" style={{ top: '-20%', left: '-10%' }} />
      <div className="ambient-glow cyan" style={{ top: '30%', right: '-20%' }} />

      {/* HERO SECTION */}
      <section className="hero-section">
        <div className="container hero-inner">
          <div className="hero-content">
            <div className="badge reveal">
              <span className="material-symbols-outlined icon-small">blur_on</span>
              VisionOS Appraisal Engine
            </div>
            <h1 className="reveal" style={{ transitionDelay: '0.1s' }}>
              The Premium Standard for <br />
              <span className="gradient-text">Device Valuation</span>
            </h1>
            <p className="hero-sub reveal" style={{ transitionDelay: '0.2s' }}>
              Experience the future of secondary hardware exchange. Let our spatial AI scan your device and generate an instant, market-accurate quote.
            </p>
            <div className="hero-btns reveal" style={{ transitionDelay: '0.3s' }}>
              <Link to="/sell" className="btn-primary">
                Get Valuation <span className="material-symbols-outlined">arrow_forward</span>
              </Link>
              <Link to="/buy" className="btn-outline">
                Explore Market
              </Link>
            </div>
          </div>

          {/* Premium Hero Mockup - Restored with Fade Transitions */}
          <div className="hero-mockup-wrapper reveal-right" style={{ transitionDelay: '0.2s' }}>
            <div className="glass-panel mockup-panel floating-element">
              <div className="mockup-header">
                <span className="material-symbols-outlined">document_scanner</span>
                <span>AI Diagnostics Active</span>
              </div>
              <div className="mockup-body">
                <div className="phone-display-box">
                  {/* Layer 0: FRONT */}
                  <div className="phone-view-layer view-0">
                    <svg className="mockup-svg" viewBox="0 0 200 400" xmlns="http://www.w3.org/2000/svg">
                      <rect x="20" y="10" width="160" height="380" rx="24" stroke="var(--accent-cyan)" strokeWidth="2" fill="none" opacity="0.6"/>
                      <rect x="30" y="25" width="140" height="350" rx="16" stroke="var(--text-muted)" strokeWidth="1" fill="none" opacity="0.3"/>
                      <circle cx="100" cy="40" r="4" fill="var(--accent-cyan)" opacity="0.8"/>
                      <line x1="80" y1="20" x2="120" y2="20" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" opacity="0.5"/>
                      <path d="M 40 80 L 160 80 M 40 140 L 160 140 M 40 200 L 160 200 M 40 260 L 160 260 M 40 320 L 160 320" stroke="var(--accent-violet)" strokeWidth="1" strokeDasharray="4 4" opacity="0.2"/>
                      <path d="M 80 40 L 80 360 M 120 40 L 120 360" stroke="var(--accent-violet)" strokeWidth="1" strokeDasharray="4 4" opacity="0.2"/>
                    </svg>
                  </div>
                  {/* Layer 1: BACK */}
                  <div className="phone-view-layer view-1">
                    <svg className="mockup-svg" viewBox="0 0 200 400" xmlns="http://www.w3.org/2000/svg">
                      <rect x="20" y="10" width="160" height="380" rx="24" stroke="var(--accent-cyan)" strokeWidth="2" fill="none" opacity="0.6"/>
                      <rect x="35" y="25" width="55" height="60" rx="12" stroke="var(--accent-cyan)" strokeWidth="1" fill="none" opacity="0.4"/>
                      <circle cx="50" cy="40" r="7" stroke="var(--accent-cyan)" strokeWidth="1" fill="none" opacity="0.6"/>
                      <circle cx="50" cy="70" r="7" stroke="var(--accent-cyan)" strokeWidth="1" fill="none" opacity="0.6"/>
                      <circle cx="75" cy="55" r="7" stroke="var(--accent-cyan)" strokeWidth="1" fill="none" opacity="0.6"/>
                      <circle cx="75" cy="35" r="2" fill="var(--text-muted)" opacity="0.4"/>
                      <circle cx="75" cy="75" r="2" fill="var(--text-muted)" opacity="0.4"/>
                      <circle cx="100" cy="180" r="10" stroke="var(--accent-violet)" strokeWidth="1" fill="none" opacity="0.4"/>
                      <path d="M 98 165 Q 102 165 102 160" stroke="var(--accent-violet)" strokeWidth="1" fill="none" opacity="0.4"/>
                    </svg>
                  </div>
                  {/* Layer 2: RIGHT */}
                  <div className="phone-view-layer view-2">
                    <svg className="mockup-svg" viewBox="0 0 200 400" xmlns="http://www.w3.org/2000/svg">
                      <rect x="85" y="10" width="30" height="380" rx="10" stroke="var(--accent-cyan)" strokeWidth="2" fill="none" opacity="0.6"/>
                      <line x1="85" y1="40" x2="115" y2="40" stroke="var(--text-muted)" strokeWidth="1" opacity="0.3"/>
                      <line x1="85" y1="360" x2="115" y2="360" stroke="var(--text-muted)" strokeWidth="1" opacity="0.3"/>
                      <rect x="115" y="120" width="3" height="40" rx="1" fill="var(--accent-cyan)" opacity="0.6"/>
                    </svg>
                  </div>
                  {/* Layer 3: LEFT */}
                  <div className="phone-view-layer view-3">
                    <svg className="mockup-svg" viewBox="0 0 200 400" xmlns="http://www.w3.org/2000/svg">
                      <rect x="85" y="10" width="30" height="380" rx="10" stroke="var(--accent-cyan)" strokeWidth="2" fill="none" opacity="0.6"/>
                      <line x1="85" y1="40" x2="115" y2="40" stroke="var(--text-muted)" strokeWidth="1" opacity="0.3"/>
                      <line x1="85" y1="360" x2="115" y2="360" stroke="var(--text-muted)" strokeWidth="1" opacity="0.3"/>
                      <rect x="82" y="80" width="3" height="15" rx="1" fill="var(--accent-violet)" opacity="0.6"/>
                      <rect x="82" y="110" width="3" height="30" rx="1" fill="var(--accent-cyan)" opacity="0.6"/>
                      <rect x="82" y="150" width="3" height="30" rx="1" fill="var(--accent-cyan)" opacity="0.6"/>
                    </svg>
                  </div>
                  {/* Layer 4: TOP */}
                  <div className="phone-view-layer view-4">
                    <svg className="mockup-svg" viewBox="0 0 200 400" xmlns="http://www.w3.org/2000/svg">
                      <rect x="20" y="180" width="160" height="30" rx="10" stroke="var(--accent-cyan)" strokeWidth="2" fill="none" opacity="0.6"/>
                      <line x1="40" y1="180" x2="40" y2="210" stroke="var(--text-muted)" strokeWidth="1" opacity="0.3"/>
                      <line x1="160" y1="180" x2="160" y2="210" stroke="var(--text-muted)" strokeWidth="1" opacity="0.3"/>
                    </svg>
                  </div>
                  {/* Layer 5: BOTTOM */}
                  <div className="phone-view-layer view-5">
                    <svg className="mockup-svg" viewBox="0 0 200 400" xmlns="http://www.w3.org/2000/svg">
                      <rect x="20" y="180" width="160" height="30" rx="10" stroke="var(--accent-cyan)" strokeWidth="2" fill="none" opacity="0.6"/>
                      <circle cx="50" cy="195" r="2" fill="var(--accent-cyan)" opacity="0.5"/>
                      <circle cx="60" cy="195" r="2" fill="var(--accent-cyan)" opacity="0.5"/>
                      <circle cx="70" cy="195" r="2" fill="var(--accent-cyan)" opacity="0.5"/>
                      <rect x="90" y="191" width="20" height="8" rx="4" stroke="var(--accent-violet)" strokeWidth="1" fill="none" opacity="0.6"/>
                      <circle cx="130" cy="195" r="2" fill="var(--accent-cyan)" opacity="0.5"/>
                      <circle cx="140" cy="195" r="2" fill="var(--accent-cyan)" opacity="0.5"/>
                      <circle cx="150" cy="195" r="2" fill="var(--accent-cyan)" opacity="0.5"/>
                    </svg>
                  </div>
                  <div className="laser-scan-line"></div>
                </div>
                
                <div className="mockup-data">
                  <div className="data-row">
                    <span className="data-label">Identified Device</span>
                    <span className="data-value">iPhone 15 Pro Max</span>
                  </div>
                  <div className="data-row">
                    <span className="data-label">Spatial Scan</span>
                    <span className="data-value accent-text">98.5% Complete</span>
                  </div>
                  <div className="data-divider"></div>
                  <div className="data-row price-row">
                    <span className="data-label">Estimated Yield</span>
                    <span className="data-value price">₹92,500</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* INFINITE SCROLLING MARQUEE */}
        <div className="marquee-wrapper">
          <div className="marquee-content">
            {/* Repeated twice for seamless loop */}
            {[...Array(2)].map((_, i) => (
              <div key={i} className="marquee-track">
                <span>✦ PROPRIETARY ML MODEL</span>
                <span>✦ SPATIAL ANALYSIS</span>
                <span>✦ 98.5% ACCURACY</span>
                <span>✦ ZERO HUMAN INTERVENTION</span>
                <span>✦ REAL-TIME VALUATION</span>
              </div>
            ))}
          </div>
        </div>

        {/* STATS */}
        <div className="container">
          <div className="hero-stats reveal">
            {stats.map((s, i) => (
              <div key={s.label} className="stat-group">
                <div className="stat-item">
                  <div className="stat-num gradient-text">{s.num}</div>
                  <div className="stat-label">{s.label}</div>
                </div>
                {i < stats.length - 1 && <div className="stat-divider" />}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="section features-section">
        <div className="container">
          <div className="section-header">
            <h2 className="reveal">
              Engineered for <span className="gradient-text">Precision</span>
            </h2>
            <p className="reveal" style={{ transitionDelay: '0.1s' }}>
              We removed the guesswork from device trading using advanced spatial algorithms.
            </p>
          </div>
          <div className="features-grid">
            {features.map((f, i) => (
              <div key={f.title} className="glass-panel feature-card reveal" style={{ transitionDelay: `${i * 0.1}s` }}>
                <div className="feature-icon-wrapper">
                  <span className="material-symbols-outlined feature-icon">{f.icon}</span>
                </div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="section steps-section">
        <div className="container">
          <div className="section-header">
            <h2 className="reveal">
              The <span className="gradient-text">Workflow</span>
            </h2>
          </div>
          <div className="steps-grid">
            {steps.map((s, i) => (
              <div key={s.step} className="step-container">
                <div className="glass-panel step-card floating-element reveal" style={{ transitionDelay: `${i * 0.1}s` }}>
                  <div className="step-header">
                    <span className="step-num">{s.step}</span>
                    <span className="material-symbols-outlined step-icon">{s.icon}</span>
                  </div>
                  <h3>{s.title}</h3>
                  <p>{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* MARKETPLACE PREVIEW */}
      <section className="section market-section">
        <div className="container">
          <div className="section-header">
            <h2 className="reveal">
              Live <span className="gradient-text">Marketplace</span>
            </h2>
            <p className="reveal" style={{ transitionDelay: '0.1s' }}>
              {liveListings.length > 0 ? `${liveListings.length}+ verified devices listed right now.` : 'Be the first to list a certified device.'}
            </p>
          </div>

          {liveListings.length === 0 ? (
            <div className="home-market-empty reveal">
              <span className="material-symbols-outlined">store</span>
              <p>No listings yet — <Link to="/sell">sell your phone</Link> and be the first!</p>
            </div>
          ) : (
            <div className="listings-grid">
              {liveListings.map((l, i) => (
                <Link key={l._id} to="/buy" style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
                  <div className="glass-panel listing-card floating-element reveal" style={{ transitionDelay: `${i * 0.1}s`, height: '100%' }}>
                    {l.photos?.length > 0 ? (
                      <img src={l.photos[0]} alt={`${l.brand} ${l.model}`} className="home-listing-photo" />
                    ) : (
                      <div className="listing-image-placeholder">
                        <span className="material-symbols-outlined">smartphone</span>
                      </div>
                    )}
                    <div className="listing-details">
                      <div className="listing-brand">{l.brand}</div>
                      <h4 className="listing-model">{l.model}</h4>
                      <div className="listing-specs">
                        {l.storage && <span className="spec-badge">{l.storage}</span>}
                        {(() => {
                          const isBroken = l.bodyCondition?.includes('Broken') || l.screenCondition?.includes('Broken');
                          const isReplaced = l.screenCondition?.includes('Replaced');
                          
                          if (isBroken) return <span className="spec-badge cond" style={{ color: '#ef4444', background: 'rgba(239, 68, 68, 0.1)' }}>⚠️ BROKEN</span>;
                          if (isReplaced) return <span className="spec-badge cond" style={{ color: '#f59e0b', background: 'rgba(245, 158, 11, 0.1)' }}>📱 REPLACED</span>;
                          
                          return null;
                        })()}
                      </div>
                      {l.aiRangeMin && l.aiRangeMax && (
                        <div className="home-listing-range">
                          ₹{l.aiRangeMin.toLocaleString('en-IN')} – ₹{l.aiRangeMax.toLocaleString('en-IN')}
                        </div>
                      )}
                      <div className="listing-footer">
                        <div className="listing-price">₹{l.listedPrice?.toLocaleString('en-IN')}</div>
                        <div className="buy-link">
                          <span className="material-symbols-outlined">arrow_outward</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          <div className="market-cta reveal">
            <Link to="/buy" className="btn-outline">View All Listings</Link>
          </div>
        </div>
      </section>

      {/* CTA SECTION */}
      <section className="section cta-section reveal">
        <div className="container">
          <div className="glass-panel cta-card">
            <h2>Ready to appraise your device?</h2>
            <p>Deploy our AI model on your smartphone in under 60 seconds.</p>
            <div className="cta-action">
              <Link to="/sell" className="btn-primary">
                Launch Scanner <span className="material-symbols-outlined">sensors</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
