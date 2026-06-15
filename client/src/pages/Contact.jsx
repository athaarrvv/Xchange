import { useState } from 'react'
import useReveal from '../hooks/useReveal'
import './Contact.css'

export default function Contact() {
  useReveal()
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' })
  const [sent, setSent] = useState(false)

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }))

  const submit = e => {
    e.preventDefault()
    setSent(true)
  }

  return (
    <div className="page contact-page">
      <div className="contact-hero">
        <div className="container">
          <span className="badge reveal">📬 Get In Touch</span>
          <h1 className="reveal">We're here to <span className="gradient-text">help you</span></h1>
          <p className="reveal">Questions about buying, selling, or our AI? Reach out anytime.</p>
        </div>
        <div className="contact-glow" />
      </div>

      <div className="container contact-body">
        <div className="contact-grid">
          <div className="contact-info reveal-left">
            <h2>Contact Info</h2>
            {[
              { icon: 'mail', label: 'Email', val: 'support@xchange.in' },
              { icon: 'call', label: 'Phone', val: '+91 98765 43210' },
              { icon: 'schedule', label: 'Hours', val: 'Mon–Sat, 9am – 7pm IST' },
              { icon: 'location_on', label: 'Address', val: 'Bangalore, India' },
            ].map(i => (
              <div key={i.label} className="contact-info-item">
                <div className="ci-icon material-symbols-outlined">{i.icon}</div>
                <div>
                  <div className="ci-label">{i.label}</div>
                  <div className="ci-val">{i.val}</div>
                </div>
              </div>
            ))}
            <div className="contact-social-label">Follow Us</div>
            <div className="contact-socials">
              {['Twitter', 'Instagram', 'WhatsApp'].map(s => (
                <a key={s} href="#" className="contact-social-btn">{s}</a>
              ))}
            </div>
          </div>

          <div className="contact-form-wrap reveal-right">
            {sent ? (
              <div className="contact-success card-glass">
                <div className="success-icon material-symbols-outlined" style={{ fontSize: 48, color: 'var(--success)' }}>check_circle</div>
                <h3>Message Sent!</h3>
                <p>We'll get back to you within 24 hours.</p>
                <button className="btn-primary" onClick={() => setSent(false)}>Send Another</button>
              </div>
            ) : (
              <form className="contact-form card-glass" onSubmit={submit}>
                <h2>Send a Message</h2>
                <div className="form-row">
                  <div className="form-group">
                    <label>Your Name</label>
                    <input name="name" value={form.name} onChange={handle} placeholder="Rahul Sharma" required />
                  </div>
                  <div className="form-group">
                    <label>Email Address</label>
                    <input name="email" type="email" value={form.email} onChange={handle} placeholder="rahul@gmail.com" required />
                  </div>
                </div>
                <div className="form-group">
                  <label>Subject</label>
                  <input name="subject" value={form.subject} onChange={handle} placeholder="Question about selling my phone" required />
                </div>
                <div className="form-group">
                  <label>Message</label>
                  <textarea name="message" rows={5} value={form.message} onChange={handle} placeholder="Tell us how we can help..." required />
                </div>
                <button type="submit" className="btn-primary" style={{ width: '100%' }}>
                  Send Message <span className="material-symbols-outlined" style={{ marginLeft: 8 }}>send</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
