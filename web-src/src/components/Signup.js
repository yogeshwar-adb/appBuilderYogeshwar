/*
* <license header>
*/

import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { signup } from '../authApi'
import './auth.css'

const EMPTY = { firstName: '', lastName: '', email: '', phone: '', password: '', confirmPassword: '' }

export const Signup = () => {
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  const onChange = e => setForm({ ...form, [e.target.name]: e.target.value })

  async function onSubmit (e) {
    e.preventDefault()
    setError('')

    if (form.password.length < 8) return setError('Password must be at least 8 characters.')
    if (form.password !== form.confirmPassword) return setError('Passwords do not match.')

    const payload = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim(),
      password: form.password
    }
    if (form.phone.trim()) payload.phone = form.phone.trim()

    setLoading(true)
    try {
      await signup(payload)
      setSuccess(true)
      setForm(EMPTY)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className='auth-page'>
      <form className='auth-card' onSubmit={onSubmit} noValidate>
        <h1 className='auth-title'>Create account</h1>
        <p className='auth-subtitle'>Sign up to get started.</p>

        {error && <div className='auth-alert auth-alert-error' role='alert'>{error}</div>}
        {success && (
          <div className='auth-alert auth-alert-success' role='status'>
            Account created! <Link to='/login'>Log in now</Link>
          </div>
        )}

        <div className='auth-row'>
          <div className='auth-field'>
            <label htmlFor='firstName'>First name</label>
            <input id='firstName' name='firstName' value={form.firstName} onChange={onChange} required autoComplete='given-name' />
          </div>
          <div className='auth-field'>
            <label htmlFor='lastName'>Last name</label>
            <input id='lastName' name='lastName' value={form.lastName} onChange={onChange} required autoComplete='family-name' />
          </div>
        </div>

        <div className='auth-field'>
          <label htmlFor='email'>Email</label>
          <input id='email' name='email' type='email' value={form.email} onChange={onChange} required autoComplete='email' />
        </div>

        <div className='auth-field'>
          <label htmlFor='phone'>Phone <span className='auth-optional'>(optional)</span></label>
          <input id='phone' name='phone' type='tel' placeholder='+919999999999' value={form.phone} onChange={onChange} autoComplete='tel' />
        </div>

        <div className='auth-field'>
          <label htmlFor='password'>Password</label>
          <input id='password' name='password' type='password' value={form.password} onChange={onChange} required autoComplete='new-password' />
          <small>At least 8 characters.</small>
        </div>

        <div className='auth-field'>
          <label htmlFor='confirmPassword'>Confirm password</label>
          <input id='confirmPassword' name='confirmPassword' type='password' value={form.confirmPassword} onChange={onChange} required autoComplete='new-password' />
        </div>

        <button className='auth-button' type='submit' disabled={loading}>
          {loading ? 'Creating account…' : 'Sign up'}
        </button>

        <p className='auth-footer'>Already have an account? <Link to='/login'>Log in</Link></p>
      </form>
    </div>
  )
}
