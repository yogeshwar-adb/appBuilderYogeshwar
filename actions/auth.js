/*
* <license header>
*/

/* Shared helpers for the signup / login / validate-token actions: password hashing, JWT and DB access */

const crypto = require('crypto')
const { promisify } = require('util')
const jwt = require('jsonwebtoken')
const { Core } = require('@adobe/aio-sdk')
const libDb = require('@adobe/aio-lib-db')
const { getBearerToken } = require('./utils')

const scrypt = promisify(crypto.scrypt)
const TOKEN_TTL_SECONDS = 60 * 60 // 1 hour

// ---------- Passwords (scrypt, stored as "scrypt:<salt>:<hash>") ----------

const SCRYPT_KEY_LENGTH = 64

async function hashPassword (password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = await scrypt(password, salt, SCRYPT_KEY_LENGTH)
  return `scrypt:${salt}:${hash.toString('hex')}`
}

async function verifyPassword (password, storedHash) {
  try {
    const [algorithm, salt, hash] = String(storedHash).split(':')
    if (algorithm !== 'scrypt' || !salt || !hash || !/^[0-9a-f]{128}$/i.test(hash)) {
      return false
    }

    const storedBuffer = Buffer.from(hash, 'hex')
    const suppliedBuffer = await scrypt(password, salt, storedBuffer.length)
    return crypto.timingSafeEqual(storedBuffer, suppliedBuffer)
  } catch (error) {
    return false
  }
}

// ---------- JWT (HS256, via jsonwebtoken) ----------

const JWT_ISSUER = 'aryaEcommAppBuilder'
const JWT_AUDIENCE = 'aryaEcommCustomers'
const MIN_SECRET_LENGTH = 32

function signToken (payload, secret, expiresIn = TOKEN_TTL_SECONDS) {
  return jwt.sign(payload, secret, {
    algorithm: 'HS256',
    expiresIn,
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE
  })
}

/**
 * @returns {{ valid: true, payload: object } | { valid: false, reason: string }}
 */
function verifyToken (token, secret) {
  try {
    const payload = jwt.verify(token, secret, {
      algorithms: ['HS256'],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE
    })
    return { valid: true, payload }
  } catch (error) {
    return { valid: false, reason: error.name === 'TokenExpiredError' ? 'token expired' : 'invalid token' }
  }
}

// ---------- Database ----------

/**
 * Opens a DB client. The action must have the `include-ims-credentials` annotation
 * so that IMS service credentials are available to generate the DB access token.
 * Callers must `await client.close()` when finished.
 */
async function getDbClient (params) {
  const { access_token: token } = await Core.AuthClient.generateAccessToken(params)
  const db = await libDb.init({ token, region: 'amer' })
  return db.connect()
}

/**
 * aio-lib-db's findOne throws a "Document not found" DbError instead of returning null.
 * This wrapper returns null in that case and rethrows every other error.
 */
async function findOneOrNull (collection, filter) {
  try {
    return await collection.findOne(filter)
  } catch (error) {
    if (/document not found/i.test(error && error.message)) return null
    throw error
  }
}

function getJwtSecret (params) {
  const secret = params.JWT_SECRET
  if (typeof secret !== 'string' || secret.length < MIN_SECRET_LENGTH) {
    throw new Error('JWT_SECRET is missing or shorter than ' + MIN_SECRET_LENGTH + ' characters')
  }
  return secret
}

/**
 * Checks the Bearer token and the required role.
 * @returns {{ payload: object } | { status: number, message: string }}
 */
function requireRole (params, role) {
  const token = getBearerToken(params)
  if (!token) return { status: 401, message: 'missing token' }

  const result = verifyToken(token, getJwtSecret(params))
  if (!result.valid) return { status: 401, message: result.reason }
  if (result.payload.role !== role) return { status: 403, message: 'forbidden' }
  return { payload: result.payload }
}

/**
 * Requires a valid Bearer token (any role).
 * @returns {{ payload: object } | { status: number, message: string }}
 */
function requireAuth (params) {
  const token = getBearerToken(params)
  if (!token) return { status: 401, message: 'please log in to continue' }

  const result = verifyToken(token, getJwtSecret(params))
  if (!result.valid) return { status: 401, message: result.reason }
  return { payload: result.payload }
}

/** Converts a product document to its API shape (string id instead of _id). */
function publicProduct (product) {
  const { _id, ...rest } = product
  return { id: String(_id), ...rest }
}

/** Removes sensitive fields before returning a user to the client. */
function publicUser (user) {
  const { passwordHash, _id, ...rest } = user
  return { id: String(_id), ...rest }
}

module.exports = {
  TOKEN_TTL_SECONDS,
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  getDbClient,
  findOneOrNull,
  getJwtSecret,
  requireRole,
  requireAuth,
  publicProduct,
  publicUser
}
