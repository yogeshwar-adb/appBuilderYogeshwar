/*
* <license header>
*/

import React from 'react'
import { Link } from 'react-router-dom'
import { formatPrice } from '../productApi'

export const ProductImage = ({ product, className }) => {
  const src = product.images && product.images[0]
  return src
    ? <img className={className} src={src} alt={product.name} loading='lazy' />
    : <div className={`${className} product-noimage`}>No image</div>
}

export const ProductCard = ({ product }) => {
  const detailsUrl = `/products/${encodeURIComponent(product.sku)}`

  return (
    <article className='product-card'>
      <Link to={detailsUrl} aria-label={`View ${product.name}`}>
        <ProductImage product={product} className='product-card-image' />
      </Link>

      <div className='product-card-body'>
        {product.brand && <span className='product-card-brand'>{product.brand}</span>}
        <h3 className='product-card-name'>
          <Link to={detailsUrl}>{product.name}</Link>
        </h3>
        <p className='product-card-meta'>
          {product.attributes.capacityMl} ml · {product.attributes.material}
        </p>
        <p className='product-card-price'>{formatPrice(product.price, product.currency)}</p>
        {product.stock === 0 && <span className='product-badge product-badge-out'>Out of stock</span>}
      </div>

      <Link className='product-card-button' to={detailsUrl}>View details</Link>
    </article>
  )
}
