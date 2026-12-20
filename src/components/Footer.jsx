import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PRIMARY_CATEGORIES } from '@/constants'
import { isExternalHref, useSiteSettings } from '@/lib/useSiteSettings'
import logoWhiteSvg from '@/assets/logo-white.svg'

const DEFAULT_FOOTER_RESOURCE_LINKS = [
  { label: '2026 Catalog Request', url: '/resources' },
  { label: 'Installation Gallery', url: '/installations' },
  { label: 'Fabrics & Finishes', url: '/fabrics-finishes' },
  { label: '3D Models & CAD Downloads', url: '/resources' },
  { label: 'Care & Upholstery', url: '/resources' },
]

const DEFAULT_FOOTER_COMPANY_LINKS = [
  { label: 'About Aceray', url: '/about' },
  { label: 'Trade Representatives', url: '/contact' },
  { label: 'Contact Us', url: '/contact' },
  { label: 'Client Presentation Deck', url: '/client-deck' },
  { label: 'Ph: 303 733 3404', url: 'tel:+13037333404' },
]

function FooterNavLink({ label, url }) {
  if (isExternalHref(url)) {
    return (
      <a
        href={url}
        target={url.startsWith('http') ? '_blank' : undefined}
        rel={url.startsWith('http') ? 'noopener noreferrer' : undefined}
      >
        {label}
      </a>
    )
  }
  return <Link to={url}>{label}</Link>
}

export default function Footer() {
  const siteSettings = useSiteSettings()
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  const productLinks =
    Array.isArray(siteSettings?.dropdownCategories) && siteSettings.dropdownCategories.length > 0
      ? siteSettings.dropdownCategories
          .filter((item) => item?.title && item?.slug)
          .map((item) => ({ label: item.title, slug: item.slug }))
      : PRIMARY_CATEGORIES

  const resourceLinks =
    Array.isArray(siteSettings?.footerResourceLinks) && siteSettings.footerResourceLinks.length > 0
      ? siteSettings.footerResourceLinks.filter((item) => item?.enabled !== false && item?.label && item?.url)
      : DEFAULT_FOOTER_RESOURCE_LINKS

  const companyLinks =
    Array.isArray(siteSettings?.footerCompanyLinks) && siteSettings.footerCompanyLinks.length > 0
      ? siteSettings.footerCompanyLinks.filter((item) => item?.enabled !== false && item?.label && item?.url)
      : DEFAULT_FOOTER_COMPANY_LINKS

  const officeAddress = siteSettings?.officeAddress || '4465 Kipling St., Suite 202, Wheat Ridge, CO 80033'
  const contactPhone = siteSettings?.contactPhone || '303 733 3404'
  const contactEmail = siteSettings?.contactEmail || 'info@aceray.com'
  const phoneHref = `tel:+1${contactPhone.replace(/\D/g, '')}`

  function handleSearch(e) {
    e.preventDefault()
    if (query.trim()) {
      navigate(`/catalog?q=${encodeURIComponent(query.trim())}`)
      setQuery('')
    }
  }

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link to="/" aria-label="Aceray Home">
              <img src={logoWhiteSvg} alt="Aceray – The Look of Seating" width="190" height="50" loading="lazy" decoding="async" />
            </Link>
            <p>Presenting design professionals with unique contemporary seating and table designs from international artisans.</p>
            
            <address className="footer-contact-details">
              <p className="footer-contact-line">
                <svg className="footer-contact-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                  <circle cx="12" cy="10" r="3"></circle>
                </svg>
                <span>{officeAddress}</span>
              </p>
              <p className="footer-contact-line">
                <svg className="footer-contact-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                </svg>
                <a href={phoneHref}>{contactPhone}</a>
              </p>
              <p className="footer-contact-line">
                <svg className="footer-contact-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                  <polyline points="22,6 12,13 2,6"></polyline>
                </svg>
                <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
              </p>
            </address>
          </div>

          <div className="footer-column">
            <h4>Products</h4>
            <ul>
              {productLinks.map(({ label, slug }) => (
                <li key={slug}><Link to={`/catalog?cat=${slug}`}>{label}</Link></li>
              ))}
            </ul>
          </div>

          <div className="footer-column">
            <h4>Resources</h4>
            <ul>
              {resourceLinks.map((item) => (
                <li key={`${item.label}-${item.url}`}><FooterNavLink label={item.label} url={item.url} /></li>
              ))}
            </ul>
          </div>

          <div className="footer-column">
            <h4>Company</h4>
            <ul>
              {companyLinks.map((item) => (
                <li key={`${item.label}-${item.url}`}><FooterNavLink label={item.label} url={item.url} /></li>
              ))}
            </ul>
          </div>
        </div>

        <div className="footer-social-search-section">
          <div className="footer-social-wrapper">
            <span className="social-label">FOLLOW US ON</span>
            <div className="social-icons">
              <a href="https://twitter.com/acerayllc" target="_blank" rel="noopener noreferrer" aria-label="Twitter" className="social-icon">
                <i className="fa fa-twitter" aria-hidden="true"></i>
              </a>
              <a href="https://www.facebook.com/Acerayllc" target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="social-icon">
                <i className="fa fa-facebook-square" aria-hidden="true"></i>
              </a>
              <a href="http://www.pinterest.com/acerayllc/" target="_blank" rel="noopener noreferrer" aria-label="Pinterest" className="social-icon">
                <i className="fa fa-pinterest" aria-hidden="true"></i>
              </a>
              <a href="https://www.linkedin.com/company/aceray/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="social-icon">
                <i className="fa fa-linkedin-square" aria-hidden="true"></i>
              </a>
              <a href="https://www.instagram.com/aceray_thelookofseating/?hl=en" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="social-icon">
                <i className="fa fa-instagram" aria-hidden="true"></i>
              </a>
            </div>
          </div>

          <form onSubmit={handleSearch} className="footer-search-form">
            <div className="search-input-group">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search catalog..."
                className="footer-search-input"
                aria-label="Search furniture catalog"
              />
              <button type="submit" className="footer-search-btn" aria-label="Submit Search">
                <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                  <circle cx="11" cy="11" r="8"/>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
              </button>
            </div>
          </form>
        </div>

        <div className="footer-bottom">
          &copy; 2026 Aceray LLC. All rights reserved.
        </div>
      </div>
    </footer>
  )
}
