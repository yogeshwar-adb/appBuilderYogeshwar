/*
* <license header>
*/

/**
 * Validate token: verifies the JWT issued by the login action.
 *
 * Send the token as `Authorization: Bearer <token>` (or as a `token` parameter).
 * Returns the token's user info if the token is valid, not expired, and the user still exists and is active.
 */

const { Core } = require('@adobe/aio-sdk')
const { errorResponse, getBearerToken, stringParameters } = require('../utils')
const { verifyToken, getDbClient, findOneOrNull, getJwtSecret, publicUser } = require('../auth')
const { collectionName } = require('../../schemas/users.schema')

async function main (params) {
  const logger = Core.Logger('validate-token', { level: params.LOG_LEVEL || 'info' })
  let client

  try {
    logger.debug(stringParameters(params))

    const token = getBearerToken(params) || params.token
    if (!token) {
      return errorResponse(401, 'missing token', logger)
    }

    const result = verifyToken(token, getJwtSecret(params))
    if (!result.valid) {
      return errorResponse(401, result.reason, logger)
    }

    // The token is cryptographically valid: make sure the account still exists and is active
    client = await getDbClient(params)
    const user = await findOneOrNull(client.collection(collectionName), { email: result.payload.email })
    if (!user || String(user._id) !== result.payload.sub || user.isActive === false) {
      return errorResponse(401, 'user no longer valid', logger)
    }

    logger.info('200: token valid')
    return {
      statusCode: 200,
      body: {
        valid: true,
        expiresAt: new Date(result.payload.exp * 1000).toISOString(),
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
