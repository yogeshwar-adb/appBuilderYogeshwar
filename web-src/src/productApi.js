/*
* <license header>
*/

import { callAction, authHeaders } from './authApi'

/** Product list page data. `query` may hold page, pageSize, q, material, minPrice, maxPrice, sort. */
export function getProducts (query = {}) {
  const params = {}
  Object.keys(query).forEach(key => {
    if (query[key] !== '' && query[key] !== undefined) params[key] = query[key]
  })
  return callAction('get-products', params, authHeaders())
}

/** Product details page data: { product, related } */
export const getProductDetails = sku => callAction('get-product-details', { sku }, authHeaders())

export function formatPrice (price, currency) {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(price)
  } catch (e) {
    return `${price} ${currency}`
  }
}
