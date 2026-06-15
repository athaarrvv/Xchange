import useReveal from '../hooks/useReveal'
import { Link } from 'react-router-dom'
import './HowItWorks.css'

/* ── Data ── */
const STEPS = [
  {
    num: '01',
    icon: 'memory',
    color: '#8b5cf6',
    title: 'Device Identity',
    subtitle: 'What phone is it?',
    desc: 'Brand, model, storage, RAM, and release year set your baseline. A 2024 iPhone is worth far more than a 2020 budget phone — even in identical condition.',
    chips: ['Brand & Model', 'Storage & RAM', 'Release Year', '5G Support'],
  },
  {
    num: '02',
    icon: 'screen_search_desktop',
    color: '#2dd4bf',
    title: 'Physical Condition',
    subtitle: 'How does it look?',
    desc: 'We score screen and body separately on a 1–4 scale. A broken screen or missing back panel applies an additional fixed penalty on top of the score.',
    chips: ['Screen: Original / Replaced / Broken', 'Body: No Damage / Scratches / Dents / Broken'],
  },
  {
    num: '03',
    icon: 'build_circle',
    color: '#f59e0b',
    title: 'Hardware Checks',
    subtitle: 'Everything working?',
    desc: 'Each non-working component adds 1 fault. Every fault deducts 5% from the price. Maximum deduction is capped at 50% — even damaged phones have salvage value.',
    chips: ['Camera (Front & Back)', 'Charging Port', 'Speaker', 'Calls / SIM', 'Touch', 'Volume & Power Buttons'],
  },
  {
    num: '04',
    icon: 'battery_charging_full',
    color: '#34d399',
    title: 'Battery Health',
    subtitle: 'How much life is left?',
    desc: 'Battery health contributes 20% to the overall health score. A device at 90%+ battery is near-new. Below 70%, buyers expect a replacement soon.',
    chips: ['90–100% → Excellent', '80–89% → Good', '70–79% → Moderate', '<70% → Degraded'],
  },
  {
    num: '05',
    icon: 'verified',
    color: '#60a5fa',
    title: 'Accessories & Docs',
    subtitle: 'What comes with it?',
    desc: 'Warranty adds +4% to your price. Original GST bill adds +2%. Charger and box are highlighted in your listing to attract more buyers.',
    chips: ['Warranty → +4%', 'GST Bill → +2%', 'Original Charger', 'Original Box'],
  },
]

const FORMULA_STEPS = [
  { label: 'Start', value: 'Original Price × 0.75', note: 'Market floor — new phones trade at max 75% of retail' },
  { label: '× Age', value: 'max(0.30,  1 − Age × 0.13)', note: 'Each year loses ~13% (minimum floor: 30% of retail)' },
  { label: '× Condition', value: '0.70 + (HealthScore / 4) × 0.30', note: 'Health score adjusts between 70% and 100%' },
  { label: '× Faults', value: 'max(0.50,  1 − Faults × 0.05)', note: 'Each fault −5%, maximum deduction 50%' },
  { label: '+ Bonuses', value: '× 1.04 (warranty)   × 1.02 (GST bill)', note: 'Documentation bonuses applied last' },
  { label: '→ Round', value: 'Nearest ₹500', note: 'Final clean price, ±7% range shown to buyers' },
]

const EXAMPLE = {
  device: 'Samsung Galaxy A35 · 128GB · 8GB RAM · 2024',
  inputs: [
    { label: 'Original Price', value: '₹29,999' },
    { label: 'Age', value: '1 year' },
    { label: 'Screen', value: 'Original → Score 4' },
    { label: 'Body', value: 'Minor Scratches → Score 3' },
    { label: 'Battery', value: '85%' },
    { label: 'Faults', value: '1 (speaker)' },
    { label: 'Warranty / GST', value: 'None' },
  ],
  result: '₹18,000',
  range: '₹16,700 — ₹19,300',
}

const RETENTION = [
  { brand: 'Apple iPhone',        icon: 'phone_iphone', pct: 70, color: '#8b5cf6' },
  { brand: 'Samsung Flagship',    icon: 'smartphone',   pct: 60, color: '#2dd4bf' },
  { brand: 'OnePlus / Google',    icon: 'lens',         pct: 55, color: '#60a5fa' },
  { brand: 'Samsung Mid-Range',   icon: 'smartphone',   pct: 48, color: '#34d399' },
  { brand: 'Xiaomi / Redmi',      icon: 'aod',          pct: 43, color: '#f59e0b' },
  { brand: 'Realme / Budget',     icon: 'diamond',      pct: 36, color: '#ef4444' },
]

export default function HowItWorks() {
  useReveal()

  return (
    <div className="page hiw-page">
      {/* ── Ambient glows ── */}
      <div className="ambient-glow" style={{ top: '-10%', left: '-20%' }} />
      <div className="ambient-glow cyan" style={{ bottom: '10%', right: '-15%' }} />

      {/* ════ HERO ════ */}
      <section className="hiw-hero">
        <div className="container">
          <span className="badge reveal">
            <span className="material-symbols-outlined icon-small">auto_awesome</span>
            Valuation Engine
          </span>
          <h1 className="reveal">
            How Xchange Predicts Your<br />
            <span className="gradient-text">Phone's Resale Value</span>
          </h1>
          <p className="hiw-hero-sub reveal">
            No black boxes. No hidden math.<br />Every rupee in your estimate is the result of 5 transparent factors.
          </p>
        </div>
      </section>

      {/* ════ 5 FACTORS ════ */}
      <section className="section hiw-factors">
        <div className="container">
          <div className="section-header">
            <h2 className="reveal">The <span className="gradient-text">5 Factors</span></h2>
            <p className="reveal">We evaluate every phone across these five dimensions — together they tell the full story of your device's worth.</p>
          </div>

          <div className="hiw-steps-grid">
            {STEPS.map((s, i) => (
              <div
                key={s.num}
                className="hiw-step glass-panel floating-element reveal"
                style={{ transitionDelay: `${i * 0.08}s` }}
              >
                <div className="hiw-step-top">
                  <div className="hiw-step-icon" style={{ background: `${s.color}18`, border: `1px solid ${s.color}40` }}>
                    <span className="material-symbols-outlined" style={{ color: s.color }}>{s.icon}</span>
                  </div>
                  <span className="hiw-step-num">{s.num}</span>
                </div>
                <h3>{s.title}</h3>
                <p className="hiw-step-subtitle" style={{ color: s.color }}>{s.subtitle}</p>
                <p className="hiw-step-desc">{s.desc}</p>
                <div className="hiw-chips">
                  {s.chips.map(c => (
                    <span key={c} className="hiw-chip" style={{ borderColor: `${s.color}50`, color: s.color }}>{c}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ════ FORMULA ════ */}
      <section className="section hiw-formula-section">
        <div className="container">
          <div className="section-header">
            <h2 className="reveal">The <span className="gradient-text">Formula</span></h2>
            <p className="reveal">These six steps run in sequence the moment you finish entering your device details.</p>
          </div>

          <div className="hiw-formula-track reveal">
            {FORMULA_STEPS.map((f, i) => (
              <div key={f.label} className="hiw-formula-row">
                <div className="hiw-formula-label">{f.label}</div>
                <div className="hiw-formula-arrow">
                  <span className="material-symbols-outlined">arrow_forward</span>
                </div>
                <div className="hiw-formula-expr glass-panel">{f.value}</div>
                <div className="hiw-formula-note">{f.note}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ════ WORKED EXAMPLE ════ */}
      <section className="section hiw-example-section">
        <div className="container">
          <div className="section-header">
            <h2 className="reveal">Live <span className="gradient-text">Example</span></h2>
            <p className="reveal">See exactly how a real device gets priced — step by step.</p>
          </div>

          <div className="hiw-example-card glass-panel reveal">
            <div className="hiw-example-device">
              <span className="material-symbols-outlined hiw-device-icon">smartphone</span>
              <div>
                <p className="hiw-device-name">{EXAMPLE.device}</p>
                <p className="hiw-device-tag">Worked Calculation</p>
              </div>
            </div>

            <div className="hiw-example-body">
              <div className="hiw-example-inputs">
                <h4>Inputs Provided</h4>
                <div className="hiw-input-grid">
                  {EXAMPLE.inputs.map(inp => (
                    <div key={inp.label} className="hiw-input-row">
                      <span className="hiw-input-label">{inp.label}</span>
                      <span className="hiw-input-val">{inp.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="hiw-example-result">
                <h4>Xchange Fair Value</h4>
                <div className="hiw-result-price">{EXAMPLE.result}</div>
                <div className="hiw-result-range">
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }}>swap_horiz</span>
                  Negotiation range: <strong>{EXAMPLE.range}</strong>
                </div>
                <p className="hiw-result-note">
                  Seller can list anywhere in this range. Above ₹19,300 triggers an admin review.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════ VALUE RETENTION ════ */}
      <section className="section hiw-retention-section">
        <div className="container">
          <div className="section-header">
            <h2 className="reveal">Value Retention <span className="gradient-text">by Brand</span></h2>
            <p className="reveal">Approximate % of original price retained after 1 year in Good condition.</p>
          </div>

          <div className="hiw-retention-grid">
            {RETENTION.map((r, i) => (
              <div
                key={r.brand}
                className="hiw-retention-card glass-panel reveal"
                style={{ transitionDelay: `${i * 0.07}s` }}
              >
                <div className="hiw-ret-icon" style={{ color: r.color }}>
                  <span className="material-symbols-outlined">{r.icon}</span>
                </div>
                <div className="hiw-ret-brand">{r.brand}</div>
                <div className="hiw-ret-bar-track">
                  <div
                    className="hiw-ret-bar"
                    style={{ width: `${r.pct}%`, background: r.color }}
                  />
                </div>
                <div className="hiw-ret-pct" style={{ color: r.color }}>{r.pct}%</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ════ RANGE & APPEAL ════ */}
      <section className="section hiw-appeal-section">
        <div className="container">
          <div className="section-header">
            <h2 className="reveal">The <span className="gradient-text">±7% Range</span> & Appeals</h2>
            <p className="reveal">Prices aren't rigid. We give you a corridor — and a fair process if you disagree.</p>
          </div>

          <div className="hiw-appeal-grid">
            <div className="hiw-appeal-card glass-panel floating-element reveal">
              <span className="material-symbols-outlined hiw-appeal-icon" style={{ color: '#2dd4bf' }}>rule</span>
              <h3>The Negotiation Range</h3>
              <p>Every price comes with a <strong>±7% corridor</strong>. List anywhere inside it and your phone goes live immediately — no review needed.</p>
              <div className="hiw-range-visual">
                <div className="hiw-range-bar">
                  <div className="hiw-range-zone" />
                  <div className="hiw-range-dot" style={{ left: '50%' }} />
                </div>
                <div className="hiw-range-labels">
                  <span>AI Min −7%</span>
                  <span>Fair Value</span>
                  <span>AI Max +7%</span>
                </div>
              </div>
            </div>

            <div className="hiw-appeal-card glass-panel floating-element reveal" style={{ transitionDelay: '0.1s' }}>
              <span className="material-symbols-outlined hiw-appeal-icon" style={{ color: '#8b5cf6' }}>gavel</span>
              <h3>Seller Appeal</h3>
              <p>Think your phone is worth more? Submit an appeal with your reason. Our team reviews it — you get up to <strong>2 rounds</strong> of appeal.</p>
              <div className="hiw-flow">
                {['Price above max', 'Auto-pending', 'Admin reviews', 'Approved / Counter', 'Goes Live'].map((step, i, arr) => (
                  <div key={step} className="hiw-flow-step">
                    <span>{step}</span>
                    {i < arr.length - 1 && <span className="material-symbols-outlined hiw-flow-arrow">arrow_downward</span>}
                  </div>
                ))}
              </div>
            </div>

            <div className="hiw-appeal-card glass-panel floating-element reveal" style={{ transitionDelay: '0.2s' }}>
              <span className="material-symbols-outlined hiw-appeal-icon" style={{ color: '#f59e0b' }}>price_change</span>
              <h3>Buyer Offer</h3>
              <p>See a listing slightly above your budget? Submit an offer. If approved, you get a <strong>user-specific discounted price</strong> only you can see.</p>
              <div className="hiw-flow">
                {['Buyer submits offer', 'Admin reviews', 'Approved for you', 'You see lower price'].map((step, i, arr) => (
                  <div key={step} className="hiw-flow-step">
                    <span>{step}</span>
                    {i < arr.length - 1 && <span className="material-symbols-outlined hiw-flow-arrow">arrow_downward</span>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════ CTA ════ */}
      <section className="hiw-cta">
        <div className="container">
          <div className="hiw-cta-card glass-panel reveal">
            <span className="material-symbols-outlined hiw-cta-icon">currency_rupee</span>
            <h2>Ready to know what your phone is worth?</h2>
            <p>Run the AI scan or fill in details manually — get your fair price in under 2 minutes.</p>
            <Link to="/sell" className="btn-primary">
              <span className="material-symbols-outlined">rocket_launch</span>
              Get My Valuation
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
