import { Link } from 'react-router-dom'
import './Footer.css'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <div className="footer-logo">Phone<span className="gradient-text">Xchange</span></div>
            <p>India's ML-powered phone resale marketplace. Buy and sell smartphones at the best prices.</p>
            <div className="footer-socials">
              <a href="#" aria-label="Twitter"><span className="material-symbols-outlined">alternate_email</span></a>
              <a href="#" aria-label="Instagram"><span className="material-symbols-outlined">photo_camera</span></a>
              <a href="#" aria-label="WhatsApp"><span className="material-symbols-outlined">chat</span></a>
            </div>
          </div>
          <div className="footer-col">
            <h4>Platform</h4>
            <Link to="/buy">Buy Phones</Link>
            <Link to="/sell">Sell Phone</Link>
            <Link to="/tutorial">How It Works</Link>
          </div>
          <div className="footer-col">
            <h4>Company</h4>
            <Link to="/contact">Contact Us</Link>
            <a href="#">Privacy Policy</a>
            <a href="#">Terms of Service</a>
          </div>
          <div className="footer-col">
            <h4>Popular Brands</h4>
            <a href="#">Apple iPhone</a>
            <a href="#">Samsung Galaxy</a>
            <a href="#">OnePlus</a>
            <a href="#">Xiaomi / Redmi</a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2025 Xchange. Powered by Proprietary Vision OS</span>
        </div>
      </div>
    </footer>
  )
}
