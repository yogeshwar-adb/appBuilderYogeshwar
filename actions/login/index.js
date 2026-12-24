/*
* <license header>
*/

/**
 * Login: checks email + password and returns a signed JWT (valid for 1 hour).
 *
 * POST body: { email, password }
 */

const { Core } = require('@adobe/aio-sdk')
const { errorResponse, stringParameters, checkMissingRequestInputs } = require('../utils')
const { verifyPassword, signToken, getDbClient, findOneOrNull, getJwtSecret, publicUser, TOKEN_TTL_SECONDS } = require('../auth')
const { collectionName } = require('../../schemas/users.schema')

async function main (params) {
  const logger = Core.Logger('login', { level: params.LOG_LEVEL || 'info' })
  let client

  try {
    logger.debug(stringParameters(params))

    const errorMessage = checkMissingRequestInputs(params, ['email', 'password'])
    if (errorMessage) {
      return errorResponse(400, errorMessage, logger)
    }
    if (typeof params.email !== 'string' || typeof params.password !== 'string') {
      return errorResponse(400, 'email and password must be strings', logger)
    }

    client = await getDbClient(params)
    const users = client.collection(collectionName)

    const user = await findOneOrNull(users, { email: params.email.trim().toLowerCase() })

    // Same message for unknown email and wrong password, so accounts can't be enumerated
    if (!user || typeof user.passwordHash !== 'string' || !(await verifyPassword(params.password, user.passwordHash))) {
      return errorResponse(401, 'invalid email or password', logger)
    }
    if (user.isActive === false) {
      return errorResponse(403, 'account is disabled', logger)
    }

    await users.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } })

    const token = signToken(
      { sub: String(user._id), email: user.email, role: user.role === 'admin' ? 'admin' : 'customer' },
      getJwtSecret(params)
    )

    logger.info('200: login successful')
    return {
      statusCode: 200,
      body: {
        message: 'Login successful',
        token,
        tokenType: 'Bearer',
        expiresIn: TOKEN_TTL_SECONDS,
        user: publicUser(user)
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
