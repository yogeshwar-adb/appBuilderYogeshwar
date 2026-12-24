/*
* <license header>
*/

/* Product list page (PLP) */

import React, { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { logout } from '../authApi'
import { getProducts } from '../productApi'
import { ProductCard } from './ProductCard'
import './products.css'

const PAGE_SIZE = 12
const SORT_LABELS = {
  newest: 'Newest',
  'price-asc': 'Price: low to high',
  'price-desc': 'Price: high to low',
  name: 'Name'
}
const DEFAULT_FILTERS = { q: '', sort: 'newest' }


export const ProductList = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const [draft, setDraft] = useState(DEFAULT_FILTERS) // what the user is typing
  const [filters, setFilters] = useState(DEFAULT_FILTERS) // what was applied
  const [page, setPage] = useState(1)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    getProducts({ ...filters, page, pageSize: PAGE_SIZE })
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
  }, [filters, page])

  const onChange = e => setDraft({ ...draft, [e.target.name]: e.target.value })

  function onApply (e) {
    e.preventDefault()
    setPage(1)
    setFilters(draft)
  }

  function onLogout () {
    logout()
    navigate('/login', { replace: true })
  }

  function onReset () {
    setDraft(DEFAULT_FILTERS)
    setPage(1)
    setFilters(DEFAULT_FILTERS)
  }

  return (
    <div className='products-page'>
      <div className='products-header'>
        <h1 className='products-title'>Water bottles</h1>
        <button type='button' className='products-logout' onClick={onLogout}>Log out</button>
      </div>

      <form className='products-filters' onSubmit={onApply}>
        <input name='q' placeholder='Search bottles…' value={draft.q} onChange={onChange} aria-label='Search' />
        <select name='sort' value={draft.sort} onChange={onChange} aria-label='Sort by'>
          {Object.entries(SORT_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <button type='submit'>Apply</button>
        <button type='button' className='products-button-secondary' onClick={onReset}>Reset</button>
      </form>

      {error && <div className='products-alert' role='alert'>{error}</div>}
      {loading && !data && <p className='products-message'>Loading products…</p>}

      {data && (
        <>
          <p className='products-count'>
            {data.total} {data.total === 1 ? 'product' : 'products'}
            {loading && ' · updating…'}
          </p>

          {data.items.length === 0
            ? <p className='products-message'>No products match your filters.</p>
            : (
              <div className='products-grid'>
                {data.items.map(product => <ProductCard key={product.id} product={product} />)}
              </div>
              )}

          {data.totalPages > 1 && (
            <nav className='products-pagination' aria-label='Pagination'>
              <button disabled={page <= 1 || loading} onClick={() => setPage(page - 1)}>Previous</button>
              <span>Page {data.page} of {data.totalPages}</span>
              <button disabled={page >= data.totalPages || loading} onClick={() => setPage(page + 1)}>Next</button>
            </nav>
          )}
        </>
      )}
    </div>
  )
}
