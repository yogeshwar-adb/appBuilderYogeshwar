/*
* <license header>
*/

import React, { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { login, logout, validateToken, getToken, getStoredUser } from '../authApi'
import './auth.css'

export const Login = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state && location.state.from // the page that needed a login

  const [form, setForm] = useState({ email: '', password: '' })
  const [user, setUser] = useState(getToken() ? getStoredUser() : null)
  const [error, setError] = useState('')
  const [info, setInfo] = useState(from ? 'Please log in to continue.' : '')
  const [loading, setLoading] = useState(false)

  const onChange = e => setForm({ ...form, [e.target.name]: e.target.value })

  async function onSubmit (e) {
    e.preventDefault()
    setError('')
    setInfo('')

    if (!form.email.trim() || !form.password) return setError('Email and password are required.')

    setLoading(true)
    try {
      const result = await login(form.email.trim(), form.password)
      setUser(result.user)
      setForm({ email: '', password: '' })
      if (from) navigate(from, { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function onValidate () {
    setError('')
    setInfo('')
    setLoading(true)
    try {
      const result = await validateToken(getToken())
      setInfo(`Token is valid. Expires at ${new Date(result.expiresAt).toLocaleString()}.`)
    } catch (err) {
      setError(`${err.message}. Please log in again.`)
      logout()
      setUser(null)
    } finally {
      setLoading(false)
    }
  }

  function onLogout () {
    logout()
    setUser(null)
    setError('')
    setInfo('')
  }

  if (user) {
    return (
      <div className='auth-page'>
        <div className='auth-card'>
          <h1 className='auth-title'>Welcome, {user.firstName}!</h1>
          <p className='auth-subtitle'>You are logged in.</p>

          {error && <div className='auth-alert auth-alert-error' role='alert'>{error}</div>}
          {info && <div className='auth-alert auth-alert-success' role='status'>{info}</div>}

          <dl className='auth-details'>
            <dt>Name</dt><dd>{user.firstName} {user.lastName}</dd>
            <dt>Email</dt><dd>{user.email}</dd>
            <dt>Role</dt><dd>{user.role}</dd>
          </dl>

          <button className='auth-button' onClick={onValidate} disabled={loading}>
            {loading ? 'Checking…' : 'Validate token'}
          </button>
          <button className='auth-button auth-button-secondary' onClick={onLogout}>Log out</button>
        </div>
      </div>
    )
  }

  return (
    <div className='auth-page'>
      <form className='auth-card' onSubmit={onSubmit} noValidate>
        <h1 className='auth-title'>Log in</h1>
        <p className='auth-subtitle'>Welcome back.</p>

        {error && <div className='auth-alert auth-alert-error' role='alert'>{error}</div>}
        {info && !error && <div className='auth-alert auth-alert-info' role='status'>{info}</div>}

        <div className='auth-field'>
          <label htmlFor='email'>Email</label>
          <input id='email' name='email' type='email' value={form.email} onChange={onChange} required autoComplete='email' />
        </div>

        <div className='auth-field'>
          <label htmlFor='password'>Password</label>
          <input id='password' name='password' type='password' value={form.password} onChange={onChange} required autoComplete='current-password' />
        </div>

        <button className='auth-button' type='submit' disabled={loading}>
          {loading ? 'Logging in…' : 'Log in'}
        </button>

        <p className='auth-footer'>New here? <Link to='/signup'>Create an account</Link></p>
      </form>
    </div>
  )
}
