/*
* <license header>
*/

/**
 * Signup: creates a new customer in the `users` collection.
 *
 * POST body: { firstName, lastName, email, password, phone?, address? }
 */

const { Core } = require('@adobe/aio-sdk')
const { errorResponse, stringParameters, checkMissingRequestInputs } = require('../utils')
const { hashPassword, getDbClient, findOneOrNull } = require('../auth')
const { validateDocument } = require('../../schemas/validator')
const { userSchema, collectionName } = require('../../schemas/users.schema')

const MIN_PASSWORD_LENGTH = 8

async function main (params) {
  const logger = Core.Logger('signup', { level: params.LOG_LEVEL || 'info' })
  let client

  try {
    logger.debug(stringParameters(params))

    const errorMessage = checkMissingRequestInputs(params, ['firstName', 'lastName', 'email', 'password'])
    if (errorMessage) {
      return errorResponse(400, errorMessage, logger)
    }

    if (typeof params.password !== 'string' || params.password.length < MIN_PASSWORD_LENGTH) {
      return errorResponse(400, `password must be at least ${MIN_PASSWORD_LENGTH} characters`, logger)
    }

    // Only pick known fields: `role` etc. can never be set by the caller
    const candidate = {
      firstName: params.firstName,
      lastName: params.lastName,
      email: typeof params.email === 'string' ? params.email.trim().toLowerCase() : params.email,
      phone: params.phone,
      address: params.address,
      passwordHash: await hashPassword(params.password),
      role: 'customer'
    }

    const result = validateDocument(userSchema, candidate)
    if (!result.valid) {
      return errorResponse(400, result.errors.join('; '), logger)
    }

    client = await getDbClient(params)
    const users = client.collection(collectionName)

    const existing = await findOneOrNull(users, { email: result.data.email })
    if (existing) {
      return errorResponse(409, 'an account with this email already exists', logger)
    }

    await users.insertOne(result.data)

    logger.info('201: user created')
    return {
      statusCode: 201,
      body: {
        message: 'user created',
        user: {
          firstName: result.data.firstName,
          lastName: result.data.lastName,
          email: result.data.email,
          role: result.data.role
        }
      }
    }
  } catch (error) {
    logger.error(error)
    return errorResponse(500, 'server error', logger)
  } finally {
    if (client) await client.close().catch(() => {})
  }
}

exports.main = main
