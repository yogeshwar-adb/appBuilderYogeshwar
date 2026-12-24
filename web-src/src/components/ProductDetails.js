/*
* <license header>
*/

/* Product details page (PDP) */

import React, { useEffect, useState } from 'react'
import { logout } from '../authApi'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { getProductDetails, formatPrice } from '../productApi'
import { ProductCard } from './ProductCard'
import './products.css'

const yesNo = value => (value ? 'Yes' : 'No')

export const ProductDetails = () => {
  const { sku } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const [data, setData] = useState(null)
  const [activeImage, setActiveImage] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    setData(null)
    setActiveImage(0)
    getProductDetails(sku)
      .then(result => { if (!cancelled) setData(result) })
      .catch(err => {
        if (cancelled) return
        if (err.status === 401) {
          // not logged in, or the token expired
          logout()
          navigate('/login', { replace: true, state: { from: location.pathname } })
        } else {
          setError(err.message)
        }
      })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [sku])

  if (loading) return <div className='products-page'><p className='products-message'>Loading product…</p></div>

  if (error) {
    return (
      <div className='products-page'>
        <Link className='products-back' to='/products'>← Back to products</Link>
        <div className='products-alert' role='alert'>{error}</div>
      </div>
    )
  }

  const { product, related } = data
  const a = product.attributes
  const images = product.images || []

  const specs = [
    ['Capacity', `${a.capacityMl} ml`],
    ['Material', a.material],
    a.color && ['Color', a.color],
    a.lidType && ['Lid', a.lidType],
    a.weightGrams !== undefined && ['Weight', `${a.weightGrams} g`],
    a.insulated !== undefined && ['Insulated', yesNo(a.insulated)],
    a.leakProof !== undefined && ['Leak proof', yesNo(a.leakProof)],
    a.bpaFree !== undefined && ['BPA free', yesNo(a.bpaFree)],
    ['SKU', product.sku]
  ].filter(Boolean)

  return (
    <div className='products-page'>
      <Link className='products-back' to='/products'>← Back to products</Link>

      <div className='pdp'>
        <div className='pdp-gallery'>
          {images.length
            ? <img className='pdp-image' src={images[activeImage]} alt={product.name} />
            : <div className='pdp-image product-noimage'>No image</div>}
          {images.length > 1 && (
            <div className='pdp-thumbs'>
              {images.map((src, i) => (
                <button key={src} className={i === activeImage ? 'is-active' : ''} onClick={() => setActiveImage(i)} aria-label={`Image ${i + 1}`}>
                  <img src={src} alt='' />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className='pdp-info'>
          {product.brand && <span className='product-card-brand'>{product.brand}</span>}
          <h1 className='pdp-name'>{product.name}</h1>
          <p className='pdp-price'>{formatPrice(product.price, product.currency)}</p>
          <p className={`pdp-stock ${product.stock > 0 ? 'in' : 'out'}`}>
            {product.stock > 0 ? (product.stock <= 10 ? `Only ${product.stock} left` : 'In stock') : 'Out of stock'}
          </p>
          {product.description && <p className='pdp-description'>{product.description}</p>}

          <h2 className='pdp-heading'>Specifications</h2>
          <dl className='pdp-specs'>
            {specs.map(([label, value]) => (
              <React.Fragment key={label}>
                <dt>{label}</dt><dd>{value}</dd>
              </React.Fragment>
            ))}
          </dl>
        </div>
      </div>

      {related.length > 0 && (
        <section>
          <h2 className='pdp-heading'>You may also like</h2>
          <div className='products-grid'>
            {related.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  )
}
