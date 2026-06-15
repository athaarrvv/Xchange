import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import useReveal from '../hooks/useReveal'
import { API } from '../utils/api'
import './Buy.css'



const BRANDS = ['All', 'Apple', 'Samsung', 'OnePlus', 'Xiaomi', 'Redmi', 'Google', 'Realme', 'Oppo', 'Vivo', 'Poco']

/* ── Buyer Appeal Modal ── */
function AppealModal({ listing, onClose, token }) {
  const [price, setPrice] = useState('')
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  const submit = async () => {
    if (!price) return
    setLoading(true)
    try {
      const res = await fetch(`${API}/api/appeals`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ phoneId: listing._id, requestedPrice: Number(price), reason }),
      })
      if (res.ok) setDone(true)
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }

  return (
    <div className="appeal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="appeal-modal">
        <button className="appeal-close" onClick={onClose}>
          <span className="material-symbols-outlined">close</span>
        </button>

        {done ? (
          <div className="appeal-success">
            <div style={{ fontSize: 52 }}>✅</div>
            <h3>Appeal Submitted!</h3>
            <p>Our team will review your request and email you with a decision. The listing price may change if approved.</p>
            <button className="btn-primary" onClick={onClose}>Done</button>
          </div>
        ) : (
          <>
            <div className="appeal-header">
              <span className="material-symbols-outlined">gavel</span>
              <div>
                <h3>Request a Lower Price</h3>
                <p>{listing.brand} {listing.model}</p>
              </div>
            </div>

            <div className="appeal-info">
              <div className="appeal-info-row">
                <span>Current Listed Price</span>
                <strong>₹{listing.listedPrice?.toLocaleString('en-IN')}</strong>
              </div>
              <div className="appeal-info-row">
                <span>Negotiation Range</span>
                <strong className="appeal-range">
                  ₹{listing.aiRangeMin?.toLocaleString('en-IN')} – ₹{listing.aiRangeMax?.toLocaleString('en-IN')}
                </strong>
              </div>
            </div>

            <div className="appeal-field">
              <label>Your Offered Price (₹)</label>
              <input
                type="number"
                className="appeal-input"
                placeholder={`Min: ₹${listing.aiRangeMin?.toLocaleString('en-IN')}`}
                value={price}
                onChange={e => setPrice(e.target.value)}
              />
            </div>

            <div className="appeal-field">
              <label>Reason (optional)</label>
              <textarea
                className="appeal-textarea"
                rows={3}
                placeholder="e.g. I noticed a small scratch on the back..."
                value={reason}
                onChange={e => setReason(e.target.value)}
              />
            </div>

            <button
              className="appeal-submit-btn"
              onClick={submit}
              disabled={!price || loading}
            >
              {loading ? <span className="buy-spinner" /> : <><span className="material-symbols-outlined">send</span> Submit Appeal</>}
            </button>
          </>
        )}
      </div>
    </div>
  )
}

/* ── Product Detail Modal ── */
function ProductDetailModal({ listing, onClose, onAppeal }) {
  const [activeImgIdx, setActiveImgIdx] = useState(0)
  const [fullScreenZoom, setFullScreenZoom] = useState(false)
  const { isLoggedIn } = useAuth()
  const [showEmail, setShowEmail] = useState(false)

  const hasPhotos = listing.photos?.length > 0

  return (
    <div className="appeal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="appeal-modal product-detail-modal">
        <button className="appeal-close" onClick={onClose}>
          <span className="material-symbols-outlined">close</span>
        </button>

        {/* Header */}
        <div className="detail-header">
          <div>
            <span className="detail-brand-tag">{listing.brand}</span>
            <h2 className="detail-model-title">{listing.model}</h2>
            <div className="detail-date">
              Listed on {new Date(listing.createdAt || Date.now()).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </div>
          </div>
        </div>

        {/* Layout: Left Photo View, Right Details */}
        <div className="detail-main-layout">
          {/* Photos Area */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div
              className="detail-photo-wrap"
              onClick={() => hasPhotos && setFullScreenZoom(true)}
            >
              {hasPhotos ? (
                <>
                  <img src={listing.photos[activeImgIdx] || listing.photos[0]} alt={listing.model} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  <div style={{ position: 'absolute', bottom: 10, left: 10, background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)', padding: '4px 10px', borderRadius: 20, fontSize: 10, color: '#fff', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 12 }}>zoom_out_map</span> Tap photo to view full screen
                  </div>
                </>
              ) : (
                <span className="material-symbols-outlined" style={{ fontSize: 64, color: 'var(--text-muted)', opacity: 0.3 }}>smartphone</span>
              )}
            </div>

            {/* Thumbnails */}
            {hasPhotos && listing.photos.length > 1 && (
              <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
                {listing.photos.map((p, idx) => (
                  <div
                    key={idx}
                    onClick={() => setActiveImgIdx(idx)}
                    style={{ width: 50, height: 50, borderRadius: 10, overflow: 'hidden', border: `2px solid ${idx === activeImgIdx ? 'var(--accent-cyan)' : 'transparent'}`, cursor: 'pointer', opacity: idx === activeImgIdx ? 1 : 0.6, transition: 'all 0.2s', flexShrink: 0 }}
                  >
                    <img src={p} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                ))}
              </div>
            )}

            {/* AI Verification Badge */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 12px', background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.2)', borderRadius: 10, marginTop: 'auto' }}>
              <span className="material-symbols-outlined" style={{ color: '#10b981', fontSize: 16 }}>verified</span>
              <span style={{ fontSize: 11, color: '#10b981', fontWeight: 600 }}>AI Vision Inspected & Certified</span>
            </div>
          </div>

          {/* Details & Specs Area */}
          <div className="detail-specs-column">
            {/* Price block */}
            <div className="detail-price-card">
              <div className="price-label">Approved Listed Price</div>
              <div className="price-value">₹{listing.listedPrice?.toLocaleString('en-IN')}</div>
              {listing.aiRangeMin && listing.aiRangeMax && (
                <div className="price-range-hint">
                  <span className="material-symbols-outlined">model_training</span>
                  AI Range: ₹{listing.aiRangeMin.toLocaleString('en-IN')} – ₹{listing.aiRangeMax.toLocaleString('en-IN')}
                </div>
              )}
            </div>

            {/* Comprehensive Hardware & Prediction details */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="detail-info-row">
                <span>Storage / RAM</span> <strong>{listing.storage || 'N/A'} / {listing.ram || 'N/A'}</strong>
              </div>
              <div className="detail-info-row">
                <span>Body Condition</span> 
                <strong style={{ color: (listing.bodyCondition || '').includes('Broken') ? 'var(--danger)' : (listing.bodyCondition || '').includes('Dents') ? '#f59e0b' : 'var(--accent-cyan)' }}>
                  {listing.bodyCondition || listing.condition || 'Good'}
                </strong>
              </div>
              <div className="detail-info-row">
                <span>Screen Condition</span> 
                <strong style={{ color: (listing.screenCondition || '').includes('Broken') ? 'var(--danger)' : (listing.screenCondition || '').includes('Replaced') ? '#f59e0b' : 'var(--text-main)' }}>
                  {listing.screenCondition || 'Original / Perfect'}
                </strong>
              </div>
              <div className="detail-info-row">
                <span>Device Age</span> <strong>{listing.age !== undefined ? `${listing.age} year(s)` : 'Recently Purchased'}</strong>
              </div>
            </div>

            {/* Complete Functionality Diagnostic Checklist */}
            <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 12 }}>
              <div style={{ fontSize: 11, color: 'var(--accent-cyan)', fontWeight: 800, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                ⚙️ Hardware & Functional Health
              </div>
              <div className="detail-diagnostic-grid">
                {[
                  { label: 'Back Camera', val: listing.backCamera },
                  { label: 'Front Camera', val: listing.frontCamera },
                  { label: 'Charging Port', val: listing.chargingPort },
                  { label: 'Speaker / Audio', val: listing.speaker },
                  { label: 'Cellular Calls', val: listing.calls },
                  { label: 'Touchscreen', val: listing.touch },
                  { label: 'Volume Buttons', val: listing.volBtn },
                  { label: 'Power Button', val: listing.pwrBtn },
                ].map((item, idx) => {
                  // Default to true if legacy document doesn't have the field set to false explicitly
                  const isOk = item.val !== false;
                  return (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 6, color: isOk ? 'var(--text-main)' : 'var(--danger)' }}>
                      <span className="material-symbols-outlined" style={{ fontSize: 14, color: isOk ? '#10b981' : 'var(--danger)' }}>
                        {isOk ? 'check_circle' : 'cancel'}
                      </span>
                      {item.label}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Accessories & Documentation Checklist */}
            <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 12 }}>
              <div style={{ fontSize: 11, color: 'var(--accent-cyan)', fontWeight: 800, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                📦 Included Items & Verification Docs
              </div>
              <div className="detail-diagnostic-grid">
                {[
                  { label: 'Original Box', val: listing.originalBox },
                  { label: 'Original Charger', val: listing.charger },
                  { label: 'Valid Warranty', val: listing.warranty },
                  { label: 'Original Invoice / Bill', val: listing.gstBill },
                ].map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 6, color: item.val ? 'var(--text-main)' : 'var(--text-muted)' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 14, color: item.val ? '#10b981' : 'var(--text-muted)' }}>
                      {item.val ? 'check_circle' : 'cancel'}
                    </span>
                    {item.label}
                  </div>
                ))}
              </div>
            </div>

            {/* Description / Notes */}
            {listing.description && (
              <div style={{ fontSize: 12, color: 'var(--text-muted)', background: 'rgba(0,0,0,0.2)', padding: 10, borderRadius: 8, maxHeight: 70, overflowY: 'auto' }}>
                <strong style={{ display: 'block', color: 'var(--text-main)', marginBottom: 2, fontSize: 10, textTransform: 'uppercase' }}>Seller Notes:</strong>
                {listing.description}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="detail-actions-footer">
          <button
            className="btn-outline appeal-btn-wide"
            onClick={() => { onClose(); onAppeal(listing); }}
          >
            <span className="material-symbols-outlined">gavel</span> Appeal Price
          </button>

          <Link
            to="/contact"
            className="btn-primary contact-btn-wide"
            style={{ textDecoration: 'none' }}
          >
            <span className="material-symbols-outlined">support_agent</span> Contact Support
          </Link>
        </div>
      </div>

      {/* Full Screen Image Lightbox */}
      {fullScreenZoom && hasPhotos && (
        <div
          style={{
            position: 'fixed',
            top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.92)',
            zIndex: 999999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            backdropFilter: 'blur(8px)'
          }}
          onClick={(e) => { e.stopPropagation(); setFullScreenZoom(false); }}
        >
          <button
            style={{
              position: 'absolute',
              top: 24, right: 24,
              background: 'rgba(255,255,255,0.15)',
              border: '1px solid rgba(255,255,255,0.3)',
              borderRadius: '50%',
              width: 44, height: 44,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#fff', cursor: 'pointer',
              zIndex: 1000000
            }}
            onClick={(e) => { e.stopPropagation(); setFullScreenZoom(false); }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 24 }}>close</span>
          </button>
          <img
            src={listing.photos[activeImgIdx] || listing.photos[0]}
            alt={listing.model}
            style={{
              maxWidth: '100%',
              maxHeight: '90vh',
              objectFit: 'contain',
              borderRadius: 8,
              boxShadow: '0 10px 50px rgba(0,0,0,0.6)'
            }}
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  )
}

/* ── Phone Card ── */
function PhoneCard({ listing, onAppeal, onClickCard }) {
  const [imgErr, setImgErr] = useState(false)
  const hasPhoto = listing.photos?.length > 0 && !imgErr

  return (
    <div className="buy-card card-glass" onClick={() => onClickCard && onClickCard(listing)} style={{ cursor: 'pointer' }}>
      {/* Photo or placeholder */}
      <div className="buy-img-wrap">
        {hasPhoto ? (
          <img
            src={listing.photos[0]}
            alt={`${listing.brand} ${listing.model}`}
            className="buy-photo"
            onError={() => setImgErr(true)}
          />
        ) : (
          <div className="buy-img-placeholder">
            <span className="material-symbols-outlined">smartphone</span>
          </div>
        )}

      </div>

      {/* Info */}
      <div className="buy-info">
        <div className="buy-brand">{listing.brand}</div>
        <div className="buy-model">{listing.model}</div>
        <div className="buy-specs">
          {listing.storage && <span>💾 {listing.storage}</span>}
          {listing.ram && <span>⚡ {listing.ram}</span>}
          {listing.age !== undefined && <span>📅 {listing.age}yr</span>}
        </div>

        {/* Negotiation range */}
        {listing.aiRangeMin && listing.aiRangeMax && (
          <div className="buy-range">
            <span className="material-symbols-outlined">swap_vert</span>
            ₹{listing.aiRangeMin.toLocaleString('en-IN')} – ₹{listing.aiRangeMax.toLocaleString('en-IN')}
          </div>
        )}

        <div className="buy-footer">
          <div className="buy-price">
            {listing.isApprovedOffer && <span className="special-offer-hint">PERSONAL OFFER</span>}
            ₹{listing.listedPrice?.toLocaleString('en-IN')}
          </div>
          <button className="buy-appeal-btn" onClick={(e) => { e.stopPropagation(); onAppeal(listing); }}>
            <span className="material-symbols-outlined">gavel</span>
            {listing.isApprovedOffer ? 'Appealed' : 'Appeal'}
          </button>
        </div>
      </div>
    </div>
  )
}

/* ── Main Buy Page ── */
export default function Buy() {
  useReveal()
  const { token, isLoggedIn } = useAuth()
  const navigate = useNavigate()

  const [listings, setListings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [appealListing, setAppealListing] = useState(null)
  const [selectedListing, setSelectedListing] = useState(null)

  useEffect(() => {
    fetch(`${API}/api/listings`, {
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) }
    })
      .then(r => r.json())
      .then(data => { setListings(Array.isArray(data) ? data : []); setLoading(false) })
      .catch(() => { setError('Could not load listings. Make sure the server is running.'); setLoading(false) })
  }, [token])

  const handleAppeal = (listing) => {
    if (!isLoggedIn) { navigate('/auth'); return }
    setAppealListing(listing)
  }

  const filtered = listings.filter(l => {
    const matchBrand = filter === 'All' || l.brand === filter
    const matchSearch = !search || `${l.brand} ${l.model}`.toLowerCase().includes(search.toLowerCase())
    return matchBrand && matchSearch
  })

  return (
    <div className="page buy-page">
      <div className="buy-hero">
        <div className="container">
          <span className="badge reveal">🛒 Live Marketplace</span>
          <h1 className="reveal">Buy <span className="gradient-text">Certified Phones</span></h1>
          <p className="reveal">All phones are AI-inspected with verified negotiation ranges. Appeal any price you think is too high.</p>
        </div>
        <div className="buy-hero-glow" />
      </div>

      <div className="container buy-body">
        {/* Search + Filter */}
        <div className="buy-toolbar reveal">
          <div className="buy-search-wrap">
            <span className="material-symbols-outlined">search</span>
            <input
              className="buy-search"
              type="text"
              placeholder="Search brand or model..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className="buy-filters">
            {BRANDS.map(b => (
              <button
                key={b}
                className={`filter-chip ${filter === b ? 'active' : ''}`}
                onClick={() => setFilter(b)}
              >{b}</button>
            ))}
          </div>
        </div>

        {/* Count */}
        {!loading && !error && (
          <div className="buy-count reveal">
            {filtered.length} listing{filtered.length !== 1 ? 's' : ''} {filter !== 'All' ? `for ${filter}` : 'available'}
          </div>
        )}

        {/* States */}
        {loading && (
          <div className="buy-state">
            <div className="buy-spinner buy-spinner--lg" />
            <p>Loading marketplace...</p>
          </div>
        )}

        {error && (
          <div className="buy-state buy-state--error">
            <span className="material-symbols-outlined">wifi_off</span>
            <p>{error}</p>
          </div>
        )}

        {!loading && !error && filtered.length === 0 && (
          <div className="buy-state">
            <span className="material-symbols-outlined">inventory_2</span>
            <p>No listings yet. Be the first to <Link to="/sell">sell a phone!</Link></p>
          </div>
        )}

        {/* Grid */}
        {!loading && !error && filtered.length > 0 && (
          <div className="buy-grid">
            {filtered.map((l, i) => (
              <PhoneCard
                key={l._id}
                listing={l}
                onAppeal={handleAppeal}
                onClickCard={(listing) => setSelectedListing(listing)}
              />
            ))}
          </div>
        )}

        {/* Sign-in nudge for guests */}
        {!isLoggedIn && !loading && filtered.length > 0 && (
          <div className="buy-signin-nudge reveal">
            <span className="material-symbols-outlined">lock</span>
            <span>Sign in to appeal prices or contact sellers</span>
            <Link to="/auth" className="btn-primary" style={{ textDecoration: 'none', padding: '10px 22px', fontSize: 13 }}>Sign In</Link>
          </div>
        )}
      </div>

      {/* Product Detail Modal */}
      {selectedListing && (
        <ProductDetailModal
          listing={selectedListing}
          onClose={() => setSelectedListing(null)}
          onAppeal={handleAppeal}
        />
      )}

      {/* Appeal Modal */}
      {appealListing && (
        <AppealModal
          listing={appealListing}
          token={token}
          onClose={() => setAppealListing(null)}
        />
      )}
    </div>
  )
}
