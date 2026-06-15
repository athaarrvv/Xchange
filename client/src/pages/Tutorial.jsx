import useReveal from '../hooks/useReveal'
import './Tutorial.css'

const steps = [
  {
    num: '01', icon: 'photo_camera', title: 'Capture Photos',
    points: ['Front and back of the phone', 'All four sides/frame', 'Screen (turned on if possible)', 'Any damage areas (for accurate condition grading)'],
  },
  {
    num: '02', icon: 'memory', title: 'Spatial ML Analysis',
    points: ['Upload up to 6 photos', 'Proprietary vision model identifies the hardware', 'AI detects screen & body condition', 'Smart matching with our Indian market database'],
  },
  {
    num: '03', icon: 'currency_rupee', title: 'Instant Oracle Valuation',
    points: ['ML model trained on Indian market data', 'Price range based on real resale transactions', 'Factors: age, storage, RAM, condition, accessories', 'Adjust condition manually if needed'],
  },
  {
    num: '04', icon: 'electric_bolt', title: 'Get Paid Instantly',
    points: ['List on marketplace for buyers to contact you', 'Or accept our direct buyback price', 'Free doorstep pickup available', 'Money transferred in 24–48 hours'],
  },
]

const tips = [
  { icon: 'lightbulb', tip: 'Clean your phone before taking photos — dust affects ML accuracy.' },
  { icon: 'wb_sunny', tip: 'Use natural light — avoid flash which can hide defects.' },
  { icon: 'straighten', tip: 'Keep the phone flat and photograph from directly above.' },
  { icon: 'battery_charging_full', tip: 'Show battery % on screen — it affects the final price estimate.' },
]

export default function Tutorial() {
  useReveal()
  return (
    <div className="page tut-page">
      <div className="tut-hero">
        <div className="container">
          <span className="badge reveal">
            <span className="material-symbols-outlined icon-small">menu_book</span>
            Documentation
          </span>
          <h1 className="reveal">The <span className="gradient-text">Protocol</span> Guide</h1>
          <p className="reveal">Master the appraisal system. From photo upload to liquid cash in hand.</p>
        </div>
        <div className="tut-glow" />
      </div>

      <div className="container tut-body">
        {steps.map((s, i) => (
          <div key={s.num} className={`tut-step reveal${i % 2 === 1 ? '-right' : ''}`} style={{ transitionDelay: `${i * 0.1}s` }}>
            <div className="tut-step-num">{s.num}</div>
            <div className="tut-step-card glass-panel floating-element">
              <div className="tut-step-icon material-symbols-outlined">{s.icon}</div>
              <div className="tut-step-content">
                <h3>{s.title}</h3>
                <ul>
                  {s.points.map(p => <li key={p}>{p}</li>)}
                </ul>
              </div>
            </div>
          </div>
        ))}

        <div className="tut-tips-section reveal">
          <h2><span className="material-symbols-outlined icon-large" style={{verticalAlign: 'middle', marginRight: 8}}>image_search</span> Sensor Tips for Best Results</h2>
          <div className="tut-tips-grid">
            {tips.map(t => (
              <div key={t.tip} className="tut-tip glass-panel">
                <span className="tut-tip-icon material-symbols-outlined">{t.icon}</span>
                <p>{t.tip}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
