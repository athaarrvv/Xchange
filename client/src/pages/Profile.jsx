import { useState, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { API } from '../utils/api'
import './Profile.css'

/* ── Confirm Delete Modal ── */
function ConfirmDeleteModal({ listing, onConfirm, onCancel, loading }) {
  return (
    <div className="profile-confirm-overlay" onClick={e => e.target === e.currentTarget && onCancel()}>
      <div className="profile-confirm-box">
        <span className="material-symbols-outlined">warning</span>
        <h3>Delete Listing?</h3>
        <p>
          This will permanently delete <strong>{listing.brand} {listing.model}</strong> and remove all photos from cloud storage. This cannot be undone.
        </p>
        <div className="profile-confirm-btns">
          <button className="confirm-delete-yes" onClick={onConfirm} disabled={loading}>
            {loading ? <span className="profile-spinner" /> : '🗑️ Yes, Delete'}
          </button>
          <button className="confirm-delete-no" onClick={onCancel} disabled={loading}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}

/* ── Notification Card (seller appeal response) ── */
function NotificationCard({ appeal, token, onAction }) {
  const [showReAppeal, setShowReAppeal] = useState(false)
  const [showInquiry, setShowInquiry] = useState(false)
  const [reAppealPrice, setReAppealPrice] = useState('')
  const [reAppealReason, setReAppealReason] = useState('')
  const [inquiryMessage, setInquiryMessage] = useState('')
  const [loading, setLoading] = useState('')

  const phone = appeal.phoneId

  const handleAccept = async () => {
    setLoading('accept')
    try {
      const res = await fetch(`${API}/api/appeals/${appeal._id}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ response: 'accepted' }),
      })
      if (res.ok) onAction('accepted', appeal._id)
    } catch (err) { console.error(err) }
    finally { setLoading('') }
  }

  const handleReject = async () => {
    setLoading('reject')
    try {
      const res = await fetch(`${API}/api/appeals/${appeal._id}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ response: 'rejected' }),
      })
      const data = await res.json()
      if (res.ok) {
        if (data.canReAppeal) {
          setShowReAppeal(true)
        } else if (data.mustInquiry) {
          setShowInquiry(true)
        }
        onAction('rejected', appeal._id, data)
      }
    } catch (err) { console.error(err) }
    finally { setLoading('') }
  }

  const handleReAppeal = async () => {
    if (!reAppealPrice) return
    setLoading('reappeal')
    try {
      const res = await fetch(`${API}/api/appeals/${appeal._id}/reappeal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ requestedPrice: Number(reAppealPrice), reason: reAppealReason }),
      })
      if (res.ok) onAction('reappealed', appeal._id)
    } catch (err) { console.error(err) }
    finally { setLoading('') }
  }

  const handleInquiry = async () => {
    if (!inquiryMessage) return
    setLoading('inquiry')
    try {
      const res = await fetch(`${API}/api/appeals/${appeal._id}/inquiry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ message: inquiryMessage }),
      })
      if (res.ok) onAction('inquiry', appeal._id)
    } catch (err) { console.error(err) }
    finally { setLoading('') }
  }

  const decisionLabel = {
    approved: 'Price Approved',
    rejected: 'Appeal Rejected',
    counter: 'Counter Price Offered',
  }[appeal.status] || appeal.status

  return (
    <div className="profile-notification">
      <div className="notification-header">
        <span className="material-symbols-outlined">notifications_active</span>
        <div>
          <div className="notification-phone-name">{phone?.brand} {phone?.model}</div>
          <span className={`notification-decision-tag ${appeal.status}`}>
            {decisionLabel}
          </span>
        </div>
        <span className="notification-time">
          {new Date(appeal.updatedAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>

      <div className="notification-prices">
        <div className="notification-price-block">
          <label>Your Requested</label>
          <strong>₹{appeal.requestedPrice?.toLocaleString('en-IN')}</strong>
        </div>
        <div className="notification-price-block">
          <label>Team's Decision</label>
          <strong className={appeal.status}>
            {appeal.status === 'rejected'
              ? 'Rejected'
              : `₹${(appeal.finalPrice || appeal.requestedPrice)?.toLocaleString('en-IN')}`
            }
          </strong>
        </div>
        <div className="notification-price-block">
          <label>AI Predicted</label>
          <strong>₹{phone?.aiPredictedPrice?.toLocaleString('en-IN')}</strong>
        </div>
      </div>

      {appeal.adminNote && (
        <div className="notification-admin-note">
          <strong>Admin Note:</strong> {appeal.adminNote}
        </div>
      )}

      {/* Show accept/reject ONLY if seller hasn't responded yet */}
      {!showReAppeal && !showInquiry && (
        <div className="notification-actions">
          <button className="notification-btn notification-btn--accept" onClick={handleAccept} disabled={!!loading}>
            {loading === 'accept' ? <span className="profile-spinner" /> : <><span className="material-symbols-outlined">check_circle</span> Accept & List</>}
          </button>
          <button className="notification-btn notification-btn--reject" onClick={handleReject} disabled={!!loading}>
            {loading === 'reject' ? <span className="profile-spinner" /> : <><span className="material-symbols-outlined">cancel</span> Reject</>}
          </button>
        </div>
      )}

      {/* Re-Appeal Form */}
      {showReAppeal && (
        <div className="reappeal-form">
          <div style={{ fontSize: 13, color: 'var(--accent-violet)', fontWeight: 600, marginBottom: 4 }}>
            📝 Submit Re-Appeal (Round 2 — Final Attempt)
          </div>
          <div className="profile-field">
            <label>Your New Price (₹)</label>
            <input
              type="number"
              value={reAppealPrice}
              onChange={e => setReAppealPrice(e.target.value)}
              placeholder="Enter your desired price"
            />
          </div>
          <div className="profile-field">
            <label>Reason (optional)</label>
            <textarea
              rows={3}
              value={reAppealReason}
              onChange={e => setReAppealReason(e.target.value)}
              placeholder="Why do you think this price is fair?"
            />
          </div>
          <button
            className="reappeal-submit-btn"
            onClick={handleReAppeal}
            disabled={!reAppealPrice || !!loading}
          >
            {loading === 'reappeal' ? <span className="profile-spinner" /> : <><span className="material-symbols-outlined">send</span> Submit Re-Appeal</>}
          </button>
        </div>
      )}

      {/* Inquiry Form (when max appeals exhausted) */}
      {showInquiry && (
        <div className="inquiry-form">
          <div style={{ fontSize: 13, color: 'var(--accent-cyan)', fontWeight: 600, marginBottom: 4 }}>
            ✉️ Contact Team Directly
          </div>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>
            You've used all appeal attempts. Fill out this inquiry form and our team will reach out to you personally.
          </p>
          <div className="profile-field">
            <label>Your Message</label>
            <textarea
              rows={4}
              value={inquiryMessage}
              onChange={e => setInquiryMessage(e.target.value)}
              placeholder="Explain your situation and preferred price..."
            />
          </div>
          <button
            className="inquiry-submit-btn"
            onClick={handleInquiry}
            disabled={!inquiryMessage || !!loading}
          >
            {loading === 'inquiry' ? <span className="profile-spinner" /> : <><span className="material-symbols-outlined">mail</span> Send Inquiry</>}
          </button>
        </div>
      )}
    </div>
  )
}

/* ── Main Profile Page ── */
export default function Profile() {
  const { user, token, isLoggedIn } = useAuth()
  const navigate = useNavigate()

  // Tab state
  const [tab, setTab] = useState('listings')

  // Profile data
  const [profile, setProfile] = useState({ email: '', displayName: '', phone: '', city: '', createdAt: '' })
  const [profileForm, setProfileForm] = useState({ displayName: '', phone: '', city: '' })
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileSaved, setProfileSaved] = useState(false)

  // Password
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirm: '' })
  const [pwMsg, setPwMsg] = useState({ text: '', type: '' })
  const [pwLoading, setPwLoading] = useState(false)

  // Listings
  const [listings, setListings] = useState([])
  const [listingsLoading, setListingsLoading] = useState(true)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  // Notifications (seller appeal decisions)
  const [notifications, setNotifications] = useState([])
  const [notiLoading, setNotiLoading] = useState(true)

  // Toast
  const [toast, setToast] = useState({ msg: '', type: '' })
  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast({ msg: '', type: '' }), 3500)
  }

  // Guard
  useEffect(() => {
    if (!isLoggedIn) navigate('/auth')
  }, [isLoggedIn, navigate])

  // Fetch profile
  const fetchProfile = useCallback(async () => {
    try {
      const res = await fetch(`${API}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const data = await res.json()
      if (res.ok) {
        setProfile(data)
        setProfileForm({ displayName: data.displayName || '', phone: data.phone || '', city: data.city || '' })
      }
    } catch (err) { console.error(err) }
  }, [token])

  // Fetch listings
  const fetchListings = useCallback(async () => {
    setListingsLoading(true)
    try {
      const res = await fetch(`${API}/api/listings/mine`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const data = await res.json()
      if (res.ok) setListings(Array.isArray(data) ? data : [])
    } catch (err) { console.error(err) }
    finally { setListingsLoading(false) }
  }, [token])

  // Fetch notifications
  const fetchNotifications = useCallback(async () => {
    setNotiLoading(true)
    try {
      const res = await fetch(`${API}/api/appeals/notifications`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const data = await res.json()
      if (res.ok) setNotifications(Array.isArray(data) ? data : [])
    } catch (err) { console.error(err) }
    finally { setNotiLoading(false) }
  }, [token])

  useEffect(() => {
    if (token) {
      fetchProfile()
      fetchListings()
      fetchNotifications()
    }
  }, [token, fetchProfile, fetchListings, fetchNotifications])

  // Save profile
  const handleSaveProfile = async () => {
    setProfileSaving(true)
    try {
      const res = await fetch(`${API}/api/auth/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(profileForm),
      })
      if (res.ok) {
        const data = await res.json()
        setProfile(data)
        setProfileSaved(true)
        showToast('Profile updated!')
        setTimeout(() => setProfileSaved(false), 2000)
      }
    } catch (err) { console.error(err) }
    finally { setProfileSaving(false) }
  }

  // Change password
  const handleChangePassword = async () => {
    if (pwForm.newPassword !== pwForm.confirm) {
      setPwMsg({ text: 'New passwords do not match', type: 'error' })
      return
    }
    if (pwForm.newPassword.length < 6) {
      setPwMsg({ text: 'Password must be at least 6 characters', type: 'error' })
      return
    }
    setPwLoading(true)
    setPwMsg({ text: '', type: '' })
    try {
      const res = await fetch(`${API}/api/auth/password`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword }),
      })
      const data = await res.json()
      if (res.ok) {
        setPwMsg({ text: 'Password changed successfully!', type: 'success' })
        setPwForm({ currentPassword: '', newPassword: '', confirm: '' })
      } else {
        setPwMsg({ text: data.error || 'Failed to change password', type: 'error' })
      }
    } catch (err) {
      setPwMsg({ text: 'Network error', type: 'error' })
    }
    finally { setPwLoading(false) }
  }

  // Delete listing
  const handleDeleteListing = async () => {
    if (!deleteTarget) return
    setDeleteLoading(true)
    try {
      const res = await fetch(`${API}/api/listings/${deleteTarget._id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        setListings(prev => prev.filter(l => l._id !== deleteTarget._id))
        showToast('Listing deleted', 'danger')
      }
    } catch (err) { console.error(err) }
    finally {
      setDeleteLoading(false)
      setDeleteTarget(null)
    }
  }

  // Handle notification action
  const handleNotificationAction = (action, appealId, data) => {
    if (action === 'accepted') {
      setNotifications(prev => prev.filter(n => n._id !== appealId))
      showToast('Product listed successfully!')
      fetchListings()
    } else if (action === 'reappealed') {
      setNotifications(prev => prev.filter(n => n._id !== appealId))
      showToast('Re-appeal submitted!')
      fetchListings()
    } else if (action === 'inquiry') {
      setNotifications(prev => prev.filter(n => n._id !== appealId))
      showToast('Inquiry sent to team!')
      fetchListings()
    }
    // For 'rejected' we keep the card to show re-appeal/inquiry form
  }

  // Status helpers
  const getStatusLabel = (status) => {
    const map = {
      active: 'Active',
      pending_approval: 'Pending Review',
      pending_seller_confirmation: 'Awaiting Your Response',
      rejected: 'Rejected',
      inquiry_pending: 'Inquiry Pending',
    }
    return map[status] || status
  }

  const getStatusClass = (status) => {
    if (status === 'active') return 'active'
    if (status === 'rejected') return 'rejected'
    if (status === 'inquiry_pending') return 'inquiry'
    return 'pending'
  }

  const activeListings = listings.filter(l => l.status === 'active')
  const pendingListings = listings.filter(l => l.status !== 'active')

  const initial = (profile.displayName || profile.email || '?')[0].toUpperCase()

  return (
    <div className="page profile-page">
      <div className="profile-hero">
        <div className="container">
          <h1>My <span className="gradient-text">Profile</span></h1>
          <p>Manage your account, listings, and appeal notifications</p>
        </div>
        <div className="profile-hero-glow" />
      </div>

      <div className="container">
        <div className="profile-layout">
          {/* ── Sidebar ── */}
          <aside className="profile-sidebar">
            <div className="profile-avatar">{initial}</div>
            <div className="profile-name">{profile.displayName || profile.email?.split('@')[0]}</div>
            <div className="profile-email-display">{profile.email}</div>
            <div className="profile-member-since">
              <span className="material-symbols-outlined">calendar_month</span>
              Member since {new Date(profile.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
            </div>

            <div className="profile-stats-row">
              <div className="profile-stat">
                <span>{activeListings.length}</span>
                <span>Active</span>
              </div>
              <div className="profile-stat">
                <span>{pendingListings.length}</span>
                <span>Pending</span>
              </div>
              <div className="profile-stat">
                <span>{listings.length}</span>
                <span>Total</span>
              </div>
            </div>

            <nav className="profile-nav">
              <button className={`profile-nav-btn ${tab === 'listings' ? 'active' : ''}`} onClick={() => setTab('listings')}>
                <span className="material-symbols-outlined">storefront</span>
                My Listings
              </button>
              <button className={`profile-nav-btn ${tab === 'notifications' ? 'active' : ''}`} onClick={() => setTab('notifications')}>
                <span className="material-symbols-outlined">notifications</span>
                Notifications
                {notifications.length > 0 && <span className="nav-badge">{notifications.length}</span>}
              </button>
              <button className={`profile-nav-btn ${tab === 'edit' ? 'active' : ''}`} onClick={() => setTab('edit')}>
                <span className="material-symbols-outlined">edit</span>
                Edit Profile
              </button>
              <button className={`profile-nav-btn ${tab === 'password' ? 'active' : ''}`} onClick={() => setTab('password')}>
                <span className="material-symbols-outlined">lock</span>
                Change Password
              </button>
            </nav>
          </aside>

          {/* ── Main Content ── */}
          <div className="profile-main">

            {/* ── MY LISTINGS ── */}
            {tab === 'listings' && (
              <div className="profile-section-card">
                <div className="profile-section-header">
                  <span className="material-symbols-outlined">storefront</span>
                  <h3>My Listings ({listings.length})</h3>
                </div>

                {listingsLoading ? (
                  <div className="profile-empty">
                    <span className="profile-spinner" style={{ width: 28, height: 28 }} />
                    <p style={{ marginTop: 12 }}>Loading your listings...</p>
                  </div>
                ) : listings.length === 0 ? (
                  <div className="profile-empty">
                    <span className="material-symbols-outlined">inventory_2</span>
                    <p>You haven't listed any phones yet. <Link to="/sell">Start selling!</Link></p>
                  </div>
                ) : (
                  <div className="profile-listing-grid">
                    {listings.map(l => (
                      <div className="profile-listing-card" key={l._id}>
                        {l.photos?.length > 0 ? (
                          <img src={l.photos[0]} alt={l.model} className="profile-listing-photo" />
                        ) : (
                          <div className="profile-listing-placeholder">
                            <span className="material-symbols-outlined">smartphone</span>
                          </div>
                        )}
                        <div className="profile-listing-body">
                          <div className="profile-listing-name">{l.brand} {l.model}</div>
                          <div className="profile-listing-specs">
                            {l.storage && <span>💾 {l.storage}</span>}
                            {l.ram && <span>⚡ {l.ram}</span>}
                            {l.age !== undefined && <span>📅 {l.age}yr</span>}
                          </div>
                          <div className="profile-listing-price-row">
                            <span className="profile-listing-price">₹{l.listedPrice?.toLocaleString('en-IN')}</span>
                            <span className={`profile-listing-status ${getStatusClass(l.status)}`}>
                              {getStatusLabel(l.status)}
                            </span>
                          </div>
                          {/* Delete button only for active listings owned by user */}
                          <div className="profile-listing-actions">
                            <button
                              className="profile-listing-delete-btn"
                              onClick={() => setDeleteTarget(l)}
                            >
                              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>delete</span>
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ── NOTIFICATIONS ── */}
            {tab === 'notifications' && (
              <div className="profile-section-card">
                <div className="profile-section-header">
                  <span className="material-symbols-outlined">notifications</span>
                  <h3>Appeal Notifications ({notifications.length})</h3>
                </div>

                {notiLoading ? (
                  <div className="profile-empty">
                    <span className="profile-spinner" style={{ width: 28, height: 28 }} />
                    <p style={{ marginTop: 12 }}>Loading notifications...</p>
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="profile-empty">
                    <span className="material-symbols-outlined">inbox</span>
                    <p>No pending notifications. All clear! 🎉</p>
                  </div>
                ) : (
                  <div className="profile-notification-list">
                    {notifications.map(n => (
                      <NotificationCard
                        key={n._id}
                        appeal={n}
                        token={token}
                        onAction={handleNotificationAction}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ── EDIT PROFILE ── */}
            {tab === 'edit' && (
              <div className="profile-section-card">
                <div className="profile-section-header">
                  <span className="material-symbols-outlined">person</span>
                  <h3>Edit Profile</h3>
                </div>

                <div className="profile-form">
                  <div className="profile-field">
                    <label>Email (cannot be changed)</label>
                    <input type="email" value={profile.email} disabled />
                  </div>
                  <div className="profile-form-row">
                    <div className="profile-field">
                      <label>Display Name</label>
                      <input
                        type="text"
                        value={profileForm.displayName}
                        onChange={e => setProfileForm(p => ({ ...p, displayName: e.target.value }))}
                        placeholder="Your name"
                      />
                    </div>
                    <div className="profile-field">
                      <label>Phone Number</label>
                      <input
                        type="tel"
                        value={profileForm.phone}
                        onChange={e => setProfileForm(p => ({ ...p, phone: e.target.value }))}
                        placeholder="+91 XXXXX XXXXX"
                      />
                    </div>
                  </div>
                  <div className="profile-field">
                    <label>City</label>
                    <input
                      type="text"
                      value={profileForm.city}
                      onChange={e => setProfileForm(p => ({ ...p, city: e.target.value }))}
                      placeholder="e.g. Mumbai, Delhi, Bangalore..."
                    />
                  </div>
                  <button
                    className={`profile-save-btn ${profileSaved ? 'saved' : ''}`}
                    onClick={handleSaveProfile}
                    disabled={profileSaving}
                  >
                    {profileSaving ? <span className="profile-spinner" /> : profileSaved ? (
                      <><span className="material-symbols-outlined">check</span> Saved!</>
                    ) : (
                      <><span className="material-symbols-outlined">save</span> Save Changes</>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* ── CHANGE PASSWORD ── */}
            {tab === 'password' && (
              <div className="profile-section-card">
                <div className="profile-section-header">
                  <span className="material-symbols-outlined">lock</span>
                  <h3>Change Password</h3>
                </div>

                <div className="password-form">
                  <div className="profile-field">
                    <label>Current Password</label>
                    <input
                      type="password"
                      value={pwForm.currentPassword}
                      onChange={e => setPwForm(p => ({ ...p, currentPassword: e.target.value }))}
                      placeholder="Enter current password"
                    />
                  </div>
                  <div className="profile-field">
                    <label>New Password</label>
                    <input
                      type="password"
                      value={pwForm.newPassword}
                      onChange={e => setPwForm(p => ({ ...p, newPassword: e.target.value }))}
                      placeholder="At least 6 characters"
                    />
                  </div>
                  <div className="profile-field">
                    <label>Confirm New Password</label>
                    <input
                      type="password"
                      value={pwForm.confirm}
                      onChange={e => setPwForm(p => ({ ...p, confirm: e.target.value }))}
                      placeholder="Re-enter new password"
                    />
                  </div>

                  {pwMsg.text && (
                    <div className={`profile-password-msg ${pwMsg.type}`}>{pwMsg.text}</div>
                  )}

                  <button
                    className="profile-save-btn"
                    onClick={handleChangePassword}
                    disabled={pwLoading || !pwForm.currentPassword || !pwForm.newPassword || !pwForm.confirm}
                  >
                    {pwLoading ? <span className="profile-spinner" /> : <><span className="material-symbols-outlined">lock_reset</span> Update Password</>}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <ConfirmDeleteModal
          listing={deleteTarget}
          onConfirm={handleDeleteListing}
          onCancel={() => setDeleteTarget(null)}
          loading={deleteLoading}
        />
      )}

      {/* Toast */}
      {toast.msg && <div className={`profile-toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  )
}
