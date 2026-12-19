import { useState, useEffect, useMemo, useRef } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { CheckCircle2, ArrowRight, X } from 'lucide-react'
import { removeSeoJsonLd, setSeoMetadata, createBreadcrumbJsonLd, ACERAY_ORGANIZATION_SCHEMA } from '@/lib/seo'
import { sanityFetch } from '@/sanityClient'
import { getEnrichedProductTitle, formatProductTitleWithCategory } from '@/lib/productFamilies'

const PAYMENT_URL = 'https://aceray-llc.mypaymentnow.com/pay/2027'

export default function ContactPage() {
  const [searchParams] = useSearchParams()

  const rawIntent = searchParams.get('intent') || searchParams.get('request') || ''
  const rawProduct = searchParams.get('product') || ''
  const rawSlug = searchParams.get('slug') || ''
  const rawSubject = searchParams.get('subject') || ''
  const rawCategory = searchParams.get('category') || ''

  const [enrichedProductName, setEnrichedProductName] = useState(() => {
    if (rawProduct && rawCategory) {
      return getEnrichedProductTitle(rawProduct, [rawCategory])
    }
    return formatProductTitleWithCategory(rawProduct)
  })

  // If slug is provided and current product title does not have category indicator, fetch from Sanity
  useEffect(() => {
    if (!rawSlug) return
    const hasCategorySignal = /\b(chair|armchair|stool|table|lounge|bench|sofa)\b/i.test(enrichedProductName)
    if (hasCategorySignal && enrichedProductName) return

    let isMounted = true
    sanityFetch(
      `*[_type == "product" && slug.current == $slug][0]{ title, categories }`,
      { slug: rawSlug }
    ).then((p) => {
      if (isMounted && p && p.title) {
        const fullTitle = getEnrichedProductTitle(p.title, p.categories)
        if (fullTitle) {
          setEnrichedProductName(fullTitle)
        }
      }
    }).catch(() => {
      // Graceful fallback to rawProduct
    })

    return () => {
      isMounted = false
    }
  }, [rawSlug, enrichedProductName])

  // Determine inquiry type
  const defaultInquiryType = useMemo(() => {
    if (rawIntent === 'quote' || rawProduct || rawSubject.toLowerCase().includes('quote')) return 'quote'
    if (rawIntent === 'catalog' || rawIntent === 'catalog-request') return 'catalog'
    if (rawIntent === 'samples' || rawIntent === 'sample') return 'samples'
    return 'general'
  }, [rawIntent, rawProduct, rawSubject])

  // Format active product name: uppercase model + Title Case category
  const activeProductName = useMemo(() => {
    return formatProductTitleWithCategory(enrichedProductName || rawProduct)
  }, [enrichedProductName, rawProduct])
  const defaultMessage = useMemo(() => {
    if (activeProductName) {
      return `Hello, I would like to request trade pricing, finish options, and lead-time information for the ${activeProductName} for an upcoming commercial project.\n\nProject Location: \nEstimated Quantity: \nRequired Delivery: `
    }
    if (rawIntent === 'catalog') {
      return `Hello, please send me the latest Aceray Commercial Furniture architectural catalog and digital binder.\n\nMailing Address (if print desired): `
    }
    if (rawIntent === 'samples') {
      return `Hello, I would like to request material and finish sample swatches for an upcoming project.\n\nFinishes/Fabrics of Interest: \nProject Name: `
    }
    return ''
  }, [activeProductName, rawIntent])

  const [inquiryType, setInquiryType] = useState(defaultInquiryType)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [company, setCompany] = useState('')
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState(defaultMessage)
  const [botField, setBotField] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [isPaymentOpen, setIsPaymentOpen] = useState(false)
  const paymentDialogRef = useRef(null)

  useEffect(() => {
    const dialog = paymentDialogRef.current
    if (!dialog) return
    if (isPaymentOpen && !dialog.open) dialog.showModal()
    if (!isPaymentOpen && dialog.open) dialog.close()
  }, [isPaymentOpen])

  // If URL params or enriched product change, update defaults
  useEffect(() => {
    setInquiryType(defaultInquiryType)
    setMessage(defaultMessage)
  }, [defaultInquiryType, defaultMessage])

  useEffect(() => {
    setSeoMetadata({
      title: 'Contact Aceray | Trade Pricing & Representatives',
      description: 'Contact Aceray for trade pricing, commercial furniture specification support, catalog requests, finish samples, and representative assistance.',
      path: '/contact',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'ContactPage',
            name: 'Contact Aceray',
            description: 'Contact Aceray for trade pricing, commercial furniture specification support, catalog requests, finish samples, and representative assistance.',
            publisher: { '@id': 'https://aceray.com/#organization' },
          },
          createBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Contact', path: '/contact' },
          ]),
          ACERAY_ORGANIZATION_SCHEMA,
        ],
      },
    })
    removeSeoJsonLd('product-jsonld')
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitError('')

    if (botField) {
      setIsSubmitted(true)
      return
    }

    const payload = new URLSearchParams({
      'form-name': 'contact',
      'bot-field': botField,
      inquiryType,
      product: activeProductName || '',
      productSlug: rawSlug || '',
      name,
      email,
      company,
      phone,
      message,
    })

    setIsSubmitting(true)
    try {
      if (import.meta.env.DEV) {
        setIsSubmitted(true)
        return
      }

      const response = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: payload.toString(),
      })

      if (!response.ok) {
        throw new Error(`Form submission failed with status ${response.status}`)
      }

      setIsSubmitted(true)
    } catch (err) {
      console.error('Contact form submission error:', err)
      setSubmitError('We could not send your message right now. Please try again or email info@aceray.com directly.')
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleReset() {
    setIsSubmitted(false)
    setSubmitError('')
    setName('')
    setEmail('')
    setCompany('')
    setPhone('')
    setMessage(defaultMessage)
  }

  return (
    <div className="contact-page">
      <section className="container contact-page-container">
        <div className="contact-page-heading">
          <span className="contact-page-eyebrow">Get In Touch</span>
          <h1>Contact &amp; Trade Pricing</h1>
        </div>

        <div className="contact-layout">
          <div className="contact-panel">
            {isSubmitted ? (
              <div className="contact-success-panel">
                <CheckCircle2 className="size-12 text-[var(--color-primary)]" aria-hidden="true" />
                <h2 className="contact-success-title">Inquiry Received</h2>
                <p className="contact-success-copy">
                  Thank you for reaching out{name ? `, ${name}` : ''}. Our dedicated trade sales team will review your {inquiryType === 'quote' ? 'quote request' : 'inquiry'} and respond within one business day.
                </p>
                <div className="flex flex-wrap gap-3 mt-4 justify-center">
                  <button type="button" onClick={handleReset} className="btn-outline">
                    Send Another Inquiry
                  </button>
                  {rawSlug ? (
                    <Link to={`/product/${rawSlug}`} className="btn-primary">
                      Return to Product
                    </Link>
                  ) : (
                    <Link to="/catalog" className="btn-primary">
                      Browse Catalog
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <>
                <h2 className="contact-section-title">Send a Message</h2>

                {activeProductName && (
                  <div className="contact-product-badge">
                    <div className="contact-product-badge-info">
                      <span className="contact-product-badge-label">Item for Quote</span>
                      <strong className="contact-product-badge-title">{activeProductName}</strong>
                    </div>
                    {rawSlug && (
                      <Link to={`/product/${rawSlug}`} className="contact-product-badge-link">
                        <span>View Item</span>
                        <ArrowRight className="size-3" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                )}

                <form
                  name="contact"
                  method="POST"
                  data-netlify="true"
                  data-netlify-honeypot="bot-field"
                  className="contact-form"
                  onSubmit={handleSubmit}
                >
                  <input type="hidden" name="form-name" value="contact" />
                  <input type="hidden" name="product" value={activeProductName || ''} />
                  <input type="hidden" name="productSlug" value={rawSlug || ''} />
                  <p className="sr-only">
                    <label>
                      Don&rsquo;t fill this out if you&rsquo;re human:{' '}
                      <input
                        name="bot-field"
                        value={botField}
                        onChange={(e) => setBotField(e.target.value)}
                        tabIndex={-1}
                        autoComplete="off"
                      />
                    </label>
                  </p>

                  <div className="contact-field">
                    <label htmlFor="inquiry-type">Inquiry Type</label>
                    <select
                      id="inquiry-type"
                      name="inquiryType"
                      value={inquiryType}
                      onChange={(e) => setInquiryType(e.target.value)}
                    >
                      <option value="quote">Trade Quote / Specification</option>
                      <option value="samples">Finish &amp; Material Samples</option>
                      <option value="catalog">Architectural Catalog Request</option>
                      <option value="general">General Inquiry</option>
                    </select>
                  </div>

                  <div className="contact-field">
                    <label htmlFor="name">Name</label>
                    <input
                      id="name"
                      name="name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                    />
                  </div>

                  <div className="contact-field">
                    <label htmlFor="email">Email</label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="your@email.com"
                    />
                  </div>

                  <div className="contact-field">
                    <label htmlFor="company">Company / Studio</label>
                    <input
                      id="company"
                      name="company"
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Your firm name"
                    />
                  </div>

                  <div className="contact-field">
                    <label htmlFor="phone">Phone (Optional)</label>
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Your phone number"
                    />
                  </div>

                  <div className="contact-field">
                    <label htmlFor="message">Message</label>
                    <textarea
                      id="message"
                      name="message"
                      rows={5}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Tell us about your project or request..."
                    />
                  </div>

                  {submitError && (
                    <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2" role="alert">
                      {submitError}
                    </p>
                  )}

                  <button type="submit" className="btn-primary contact-submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Sending…' : 'Send Message'}
                  </button>
                </form>
              </>
            )}
          </div>

          <div className="contact-info">
            <div className="contact-info-block">
              <h2 className="contact-section-title">Trade Program</h2>
              <p>
                Aceray works exclusively with interior designers, hospitality purchasers, and design professionals. Trade accounts receive exclusive pricing, complimentary swatches, and dedicated representative support.
              </p>
            </div>
            <div className="contact-info-block">
              <h2 className="contact-section-title">Payment</h2>
              <p>Aceray accepts the following forms of payment:</p>
              <ul className="contact-payment-list">
                <li>Check</li>
                <li>ACH</li>
                <li>Wire Transfer</li>
                <li>Credit Card (including a 3-percent fee)</li>
              </ul>
              <button type="button" className="btn-primary" onClick={() => setIsPaymentOpen(true)}>
                Pay Now
              </button>
            </div>
            <div className="contact-info-block">
              <h2 className="contact-section-title">Contact</h2>
              <dl className="contact-details">
                <div>
                  <dt>Email</dt>
                  <dd><a href="mailto:info@aceray.com">info@aceray.com</a></dd>
                </div>
                <div>
                  <dt>Phone</dt>
                  <dd><a href="tel:+13037333404">303 733 3404</a></dd>
                </div>
                <div>
                  <dt>Corporate Office</dt>
                  <dd>4465 Kipling St., Suite 202<br />Wheat Ridge, CO 80033</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      <dialog
        ref={paymentDialogRef}
        className="payment-modal"
        aria-labelledby="payment-modal-title"
        onClose={() => setIsPaymentOpen(false)}
        onClick={(e) => {
          if (e.target === paymentDialogRef.current) setIsPaymentOpen(false)
        }}
      >
        <div className="payment-modal-header">
          <h2 id="payment-modal-title" className="contact-section-title">Make a Payment</h2>
          <button type="button" className="payment-modal-close" onClick={() => setIsPaymentOpen(false)} aria-label="Close payment window">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        {isPaymentOpen && (
          <iframe
            src={PAYMENT_URL}
            title="Aceray secure payment"
            className="payment-modal-frame"
          />
        )}
        <a href={PAYMENT_URL} target="_blank" rel="noopener noreferrer" className="payment-modal-fallback">
          Trouble loading? Open the payment page in a new tab
        </a>
      </dialog>
    </div>
  )
}
