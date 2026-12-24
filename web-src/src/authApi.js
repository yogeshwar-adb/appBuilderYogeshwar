/*
* <license header>
*/

/* global fetch */

import allActions from './config.json'

const TOKEN_KEY = 'authToken'
const USER_KEY = 'authUser'

/**
 * Calls one of the auth web actions and returns the parsed JSON body.
 * Throws an Error whose message is the server's error text (e.g. "invalid email or password").
 */
export async function callAction (name, params = {}, headers = {}) {
  const url = allActions[`appBuilderYogeshwar/${name}`]
  if (!url) throw new Error(`Action "${name}" is not in config.json. Restart "aio app dev" or redeploy.`)

  let response
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(params)
    })
  } catch (e) {
    throw new Error('Could not reach the server. Check your connection and try again.')
  }

  const text = await response.text()
  let body
  try {
    body = JSON.parse(text)
  } catch (e) {
    body = null
  }

  if (!response.ok) {
    const error = new Error((body && body.error) || `Request failed (${response.status})`)
    error.status = response.status
    throw error
  }
  return body
}

export const signup = fields => callAction('signup', fields)

export async function login (email, password) {
  const result = await callAction('login', { email, password })
  localStorage.setItem(TOKEN_KEY, result.token)
  localStorage.setItem(USER_KEY, JSON.stringify(result.user))
  return result
}

export const validateToken = token =>
  callAction('validate-token', {}, { Authorization: `Bearer ${token}` })

export function logout () {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export const getToken = () => localStorage.getItem(TOKEN_KEY)

/** Authorization header for actions that need a logged-in user. */
export function authHeaders () {
  const token = getToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export function getStoredUser () {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY))
  } catch (e) {
    return null
  }
}
