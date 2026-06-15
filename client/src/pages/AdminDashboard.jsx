import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { API } from '../utils/api'
import './AdminDashboard.css'
const ADMIN_EMAIL = 'athaarrvv1@gmail.com'

// ─── Appeal Card ─────────────────────────────────────────────────────────────
function AppealCard({ appeal, onDecision }) {
  const [note, setNote] = useState('')
  const [finalPrice, setFinalPrice] = useState(appeal.requestedPrice)
  const [loading, setLoading] = useState('')
  const [zoomImg, setZoomImg] = useState(null)
  const phone = appeal.phoneId

  const handle = async (decision) => {
    setLoading(decision)
    await onDecision(appeal._id, decision, note, finalPrice)
    setLoading('')
  }

  return (
    <div className={`admin-card admin-card--${appeal.role}`}>
      <div className="admin-card-header">
        <span className={`admin-badge admin-badge--${appeal.role}`}>
          {appeal.role === 'seller' ? '🏷️ Seller Appeal' : '🛒 Buyer Appeal'}
        </span>
        <span className="admin-card-time">
          {new Date(appeal.createdAt).toLocaleString('en-IN')}
        </span>
      </div>

      {/* Phone info */}
      <div className="admin-phone-info">
        <div className="admin-photos">
          {phone?.photos?.length > 0 ? (
            phone.photos.slice(0, 6).map((url, i) => (
              <img
                key={i}
                src={url}
                alt={`Photo ${i + 1}`}
                className="admin-photo"
                onClick={() => setZoomImg(url)}
              />
            ))
          ) : (
            <div className="admin-no-photo">
              <span className="material-symbols-outlined">image_not_supported</span>
              <span>No photos</span>
            </div>
          )}
        </div>

        <div className="admin-specs">
          <h3 className="admin-phone-name">
            {phone?.brand} {phone?.model}
          </h3>
          <div className="admin-spec-grid">
            {phone?.storage && <span>💾 {phone.storage}</span>}
            {phone?.ram && <span>🧠 {phone.ram} RAM</span>}
            {phone?.condition && <span>📱 {phone.condition}</span>}
            {phone?.batteryHealth && <span>🔋 {phone.batteryHealth}%</span>}
            {phone?.age !== undefined && <span>📅 {phone.age} yr old</span>}
          </div>

          <div className="admin-price-row">
            <div className="admin-price-block">
              <label>AI Predicted</label>
              <strong>₹{phone?.aiPredictedPrice?.toLocaleString('en-IN') || '—'}</strong>
            </div>
            <div className="admin-price-block">
              <label>Negotiation Range</label>
              <strong className="admin-range">
                ₹{phone?.aiRangeMin?.toLocaleString('en-IN')} – ₹{phone?.aiRangeMax?.toLocaleString('en-IN')}
              </strong>
            </div>
            <div className="admin-price-block">
              <label>Currently Listed</label>
              <strong>₹{phone?.listedPrice?.toLocaleString('en-IN') || '—'}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Appeal details */}
      <div className="admin-appeal-detail">
        <div className="admin-user-info">
          <span className="material-symbols-outlined">person</span>
          <span>{appeal.userEmail}</span>
        </div>
        <div className="admin-requested">
          <span>{appeal.role === 'seller' ? 'Wants to list at' : 'Wants to buy at'}</span>
          <strong className="admin-requested-price">₹{appeal.requestedPrice?.toLocaleString('en-IN')}</strong>
        </div>
        {appeal.reason && (
          <div className="admin-reason">
            <span className="material-symbols-outlined">chat</span>
            <em>"{appeal.reason}"</em>
          </div>
        )}
      </div>

      {/* Admin controls */}
      <div className="admin-controls">
        <div className="admin-final-price">
          <label>Final price if approved (₹)</label>
          <input
            type="number"
            value={finalPrice}
            onChange={e => setFinalPrice(Number(e.target.value))}
            className="admin-input"
          />
        </div>
        <div className="admin-note-wrap">
          <label>Note to user (optional)</label>
          <input
            type="text"
            value={note}
            onChange={e => setNote(e.target.value)}
            placeholder="e.g. Price accepted based on condition"
            className="admin-input"
          />
        </div>
        <div className="admin-btn-row">
          <button
            className="admin-btn admin-btn--approve"
            onClick={() => handle(finalPrice && finalPrice !== appeal.requestedPrice ? 'counter' : 'approved')}
            disabled={!!loading}
          >
            {loading === 'approved' || loading === 'counter' ? <span className="admin-spinner" /> : (finalPrice && finalPrice !== appeal.requestedPrice ? '🤝 Counter Offer' : '✅ Approve')}
          </button>
          <button
            className="admin-btn admin-btn--reject"
            onClick={() => handle('rejected')}
            disabled={!!loading}
          >
            {loading === 'rejected' ? <span className="admin-spinner" /> : '❌ Reject'}
          </button>
        </div>
      </div>

      {/* Image Zoom Modal */}
      {zoomImg && (
        <div className="admin-zoom-overlay" onClick={() => setZoomImg(null)}>
          <div className="admin-zoom-content">
            <button className="admin-zoom-close" onClick={() => setZoomImg(null)}>
              <span className="material-symbols-outlined">close</span>
            </button>
            <img src={zoomImg} alt="Zoomed View" className="admin-zoom-img" />
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Listing Card ─────────────────────────────────────────────────────────────
function ListingCard({ listing, onDelete }) {
  const [deleting, setDeleting] = useState(false)
  const [zoomImg, setZoomImg] = useState(null)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const handleDelete = async () => {
    setDeleting(true)
    await onDelete(listing._id)
    setDeleting(false)
    setConfirmOpen(false)
  }

  const statusColor = {
    active: 'var(--success)',
    pending_approval: 'var(--warning)',
    sold: 'var(--text-muted)',
  }[listing.status] || 'var(--text-muted)'

  return (
    <div className="admin-card admin-card--listing">
      {/* Header */}
      <div className="admin-card-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="admin-badge admin-badge--listing">📱 Listing</span>
          <span
            className="admin-status-pill"
            style={{ background: `${statusColor}22`, color: statusColor, borderColor: `${statusColor}44` }}
          >
            {listing.status?.replace('_', ' ')}
          </span>
        </div>
        <span className="admin-card-time">
          {new Date(listing.createdAt).toLocaleString('en-IN')}
        </span>
      </div>

      {/* Phone info */}
      <div className="admin-phone-info">
        <div className="admin-photos">
          {listing.photos?.length > 0 ? (
            listing.photos.slice(0, 4).map((url, i) => (
              <img
                key={i}
                src={url}
                alt={`Photo ${i + 1}`}
                className="admin-photo"
                onClick={() => setZoomImg(url)}
              />
            ))
          ) : (
            <div className="admin-no-photo">
              <span className="material-symbols-outlined">image_not_supported</span>
              <span>No photos</span>
            </div>
          )}
        </div>

        <div className="admin-specs">
          <h3 className="admin-phone-name">{listing.brand} {listing.model}</h3>
          <div className="admin-spec-grid">
            {listing.storage && <span>💾 {listing.storage}</span>}
            {listing.ram && <span>🧠 {listing.ram} RAM</span>}
            {listing.batteryHealth && <span>🔋 {listing.batteryHealth}%</span>}
            {listing.age !== undefined && <span>📅 {listing.age} yr old</span>}
          </div>

          <div className="admin-price-row">
            <div className="admin-price-block">
              <label>Listed Price</label>
              <strong>₹{listing.listedPrice?.toLocaleString('en-IN') || '—'}</strong>
            </div>
            <div className="admin-price-block">
              <label>AI Predicted</label>
              <strong className="admin-range">₹{listing.aiPredictedPrice?.toLocaleString('en-IN') || '—'}</strong>
            </div>
          </div>

          <div className="admin-seller-row">
            <span className="material-symbols-outlined" style={{ fontSize: 14 }}>person</span>
            <span>{listing.sellerEmail || 'Unknown seller'}</span>
          </div>
        </div>
      </div>

      {/* Photos count badge */}
      {listing.photos?.length > 0 && (
        <div className="admin-photo-count">
          <span className="material-symbols-outlined">photo_library</span>
          {listing.photos.length} photo{listing.photos.length !== 1 ? 's' : ''} will be deleted from Cloudinary
        </div>
      )}

      {/* Delete button */}
      <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 16 }}>
        {!confirmOpen ? (
          <button
            className="admin-btn admin-btn--delete"
            onClick={() => setConfirmOpen(true)}
            disabled={deleting}
          >
            <span className="material-symbols-outlined">delete</span>
            Delete Listing
          </button>
        ) : (
          <div className="admin-confirm-box">
            <p className="admin-confirm-text">
              ⚠️ This will permanently delete the listing and <strong>{listing.photos?.length || 0}</strong> photo(s) from Cloudinary. Are you sure?
            </p>
            <div className="admin-btn-row">
              <button
                className="admin-btn admin-btn--delete-confirm"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? <span className="admin-spinner" /> : '🗑️ Yes, Delete'}
              </button>
              <button
                className="admin-btn admin-btn--cancel"
                onClick={() => setConfirmOpen(false)}
                disabled={deleting}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Image Zoom Modal */}
      {zoomImg && (
        <div className="admin-zoom-overlay" onClick={() => setZoomImg(null)}>
          <div className="admin-zoom-content">
            <button className="admin-zoom-close" onClick={() => setZoomImg(null)}>
              <span className="material-symbols-outlined">close</span>
            </button>
            <img src={zoomImg} alt="Zoomed View" className="admin-zoom-img" />
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Admin Dashboard ──────────────────────────────────────────────────────────
export default function AdminDashboard() {
  const { user, token, isLoggedIn } = useAuth()
  const navigate = useNavigate()
  const [appeals, setAppeals] = useState([])
  const [listings, setListings] = useState([])
  const [mainTab, setMainTab] = useState('appeals') // 'appeals' | 'listings'
  const [appealTab, setAppealTab] = useState('all')   // 'all' | 'seller' | 'buyer'
  const [loading, setLoading] = useState(true)
  const [listingsLoading, setListingsLoading] = useState(false)
  const [toast, setToast] = useState({ msg: '', type: 'success' })

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast({ msg: '', type: 'success' }), 3500)
  }

  // Guard: must be logged in AND admin email
  useEffect(() => {
    if (!isLoggedIn) { navigate('/auth'); return }
    if (user && user.email !== ADMIN_EMAIL) {
      console.warn('Unauthorized access attempt by:', user.email)
      navigate('/')
    }
  }, [isLoggedIn, user, navigate])

  // Fetch appeals
  const fetchAppeals = async () => {
    setLoading(true)
    try {
      const res = await fetch(`${API}/api/admin/appeals`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const data = await res.json()
      if (res.ok) setAppeals(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  // Fetch all listings
  const fetchListings = async () => {
    setListingsLoading(true)
    try {
      const res = await fetch(`${API}/api/admin/listings`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const data = await res.json()
      if (res.ok) setListings(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error(err)
    } finally {
      setListingsLoading(false)
    }
  }

  useEffect(() => { fetchAppeals() }, [])
  useEffect(() => { if (mainTab === 'listings') fetchListings() }, [mainTab])

  const handleDecision = async (appealId, decision, adminNote, finalPrice) => {
    try {
      const res = await fetch(`${API}/api/admin/appeals/${appealId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ decision, adminNote, finalPrice }),
      })
      if (res.ok) {
        showToast(`Appeal ${decision} ✅`)
        setAppeals(prev => prev.filter(a => a._id !== appealId))
      }
    } catch (err) {
      console.error(err)
    }
  }

  const handleDeleteListing = async (listingId) => {
    try {
      const res = await fetch(`${API}/api/admin/listings/${listingId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (res.ok) {
        setListings(prev => prev.filter(l => l._id !== listingId))
        showToast('🗑️ Listing & photos deleted from Cloudinary', 'danger')
      } else {
        showToast(`Error: ${data.error}`, 'danger')
      }
    } catch (err) {
      console.error(err)
      showToast('Network error', 'danger')
    }
  }

  const filteredAppeals = appeals.filter(a => appealTab === 'all' || a.role === appealTab)

  return (
    <div className="admin-page">
      {/* Header */}
      <div className="admin-header">
        <div className="container">
          <div className="admin-header-inner">
            <div>
              <h1 className="admin-title">
                <span className="material-symbols-outlined">admin_panel_settings</span>
                Admin Dashboard
              </h1>
              <p className="admin-subtitle">Manage all marketplace listings and price appeals</p>
            </div>
            <div className="admin-stats">
              <div className="admin-stat">
                <span>{appeals.filter(a => a.role === 'seller').length}</span>
                <label>Seller Appeals</label>
              </div>
              <div className="admin-stat">
                <span>{appeals.filter(a => a.role === 'buyer').length}</span>
                <label>Buyer Appeals</label>
              </div>
              <div className="admin-stat">
                <span>{listings.length || '—'}</span>
                <label>Total Listings</label>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Toast */}
      {toast.msg && (
        <div className={`admin-toast admin-toast--${toast.type}`}>{toast.msg}</div>
      )}

      <div className="container">
        {/* Main Tabs */}
        <div className="admin-main-tabs">
          <button
            className={`admin-main-tab ${mainTab === 'appeals' ? 'admin-main-tab--active' : ''}`}
            onClick={() => setMainTab('appeals')}
          >
            <span className="material-symbols-outlined">gavel</span>
            Appeals
            <span className="admin-tab-count">{appeals.length}</span>
          </button>
          <button
            className={`admin-main-tab ${mainTab === 'listings' ? 'admin-main-tab--active' : ''}`}
            onClick={() => setMainTab('listings')}
          >
            <span className="material-symbols-outlined">storefront</span>
            All Listings
            {listings.length > 0 && <span className="admin-tab-count">{listings.length}</span>}
          </button>
        </div>

        {/* ── APPEALS TAB ── */}
        {mainTab === 'appeals' && (
          <>
            <div className="admin-tabs">
              {['all', 'seller', 'buyer'].map(t => (
                <button
                  key={t}
                  className={`admin-tab ${appealTab === t ? 'admin-tab--active' : ''}`}
                  onClick={() => setAppealTab(t)}
                >
                  {t === 'all' ? 'All Appeals' : t === 'seller' ? '🏷️ Seller' : '🛒 Buyer'}
                  <span className="admin-tab-count">
                    {t === 'all' ? appeals.length : appeals.filter(a => a.role === t).length}
                  </span>
                </button>
              ))}
            </div>

            {loading ? (
              <div className="admin-loading">
                <div className="admin-spinner admin-spinner--lg" />
                <p>Loading appeals...</p>
              </div>
            ) : filteredAppeals.length === 0 ? (
              <div className="admin-empty">
                <span className="material-symbols-outlined">inbox</span>
                <p>No pending {appealTab === 'all' ? '' : appealTab} appeals</p>
              </div>
            ) : (
              <div className="admin-grid">
                {filteredAppeals.map(appeal => (
                  <AppealCard key={appeal._id} appeal={appeal} onDecision={handleDecision} />
                ))}
              </div>
            )}
          </>
        )}

        {/* ── LISTINGS TAB ── */}
        {mainTab === 'listings' && (
          <>
            <div className="admin-listings-header">
              <p className="admin-listings-info">
                <span className="material-symbols-outlined">info</span>
                Deleting a listing also permanently removes all its photos from Cloudinary.
              </p>
              <button className="admin-refresh-btn" onClick={fetchListings} disabled={listingsLoading}>
                <span className="material-symbols-outlined">refresh</span>
                Refresh
              </button>
            </div>

            {listingsLoading ? (
              <div className="admin-loading">
                <div className="admin-spinner admin-spinner--lg" />
                <p>Loading listings...</p>
              </div>
            ) : listings.length === 0 ? (
              <div className="admin-empty">
                <span className="material-symbols-outlined">inventory_2</span>
                <p>No listings found</p>
              </div>
            ) : (
              <div className="admin-grid">
                {listings.map(listing => (
                  <ListingCard key={listing._id} listing={listing} onDelete={handleDeleteListing} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
