/*
* <license header>
*/

/**
 * Get product details: data for the product details page (PDP). Requires a logged-in user (Bearer token).
 *
 * Params: sku (required)
 * Response: { product, related: [up to 4 other products of the same category] }
 */

const { Core } = require('@adobe/aio-sdk')
const { errorResponse, stringParameters, checkMissingRequestInputs } = require('../utils')
const { requireAuth, getDbClient, findOneOrNull, publicProduct } = require('../auth')
const { collectionName } = require('../../schemas/products.schema')

const RELATED_LIMIT = 4

async function main (params) {
  const logger = Core.Logger('get-product-details', { level: params.LOG_LEVEL || 'info' })
  let client

  try {
    logger.debug(stringParameters(params))

    const auth = requireAuth(params)
    if (!auth.payload) {
      return errorResponse(auth.status, auth.message, logger)
    }

    const errorMessage = checkMissingRequestInputs(params, ['sku'])
    if (errorMessage) {
      return errorResponse(400, errorMessage, logger)
    }
    if (typeof params.sku !== 'string') {
      return errorResponse(400, 'sku must be a string', logger)
    }

    client = await getDbClient(params)
    const products = client.collection(collectionName)

    const product = await findOneOrNull(products, { sku: params.sku.trim().toUpperCase(), isActive: true })
    if (!product) {
      return errorResponse(404, 'product not found', logger)
    }

    // Related products are a nice-to-have: never fail the page because of them
    let related = []
    try {
      related = await products
        .find({ category: product.category, isActive: true, sku: { $ne: product.sku } })
        .limit(RELATED_LIMIT)
        .toArray()
    } catch (error) {
      logger.warn(`could not load related products: ${error.message}`)
    }

    logger.info(`200: product ${product.sku}`)
    return {
      statusCode: 200,
      body: { product: publicProduct(product), related: related.map(publicProduct) }
    }
  } catch (error) {
    logger.error(error)
    return errorResponse(500, 'server error', logger)
  } finally {
    if (client) await client.close().catch(() => {})
  }
}

exports.main = main
