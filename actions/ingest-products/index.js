/*
* <license header>
*/

/**
 * Ingest products (admin only).
 *
 * Header: Authorization: Bearer <admin token from login>
 * Body:   { "products": [ {...}, {...} ] }   or a single product { "product": {...} }
 *
 * Every product is validated against schemas/products.schema.js.
 * A product whose `sku` already exists is updated, otherwise it is inserted.
 */

const { Core } = require('@adobe/aio-sdk')
const { errorResponse, stringParameters } = require('../utils')
const { getDbClient, findOneOrNull, requireRole } = require('../auth')
const { validateDocument } = require('../../schemas/validator')
const { productSchema, collectionName } = require('../../schemas/products.schema')

const MAX_PRODUCTS_PER_CALL = 100

async function main (params) {
  const logger = Core.Logger('ingest-products', { level: params.LOG_LEVEL || 'info' })
  let client

  try {
    logger.debug(stringParameters(params))

    const auth = requireRole(params, 'admin')
    if (!auth.payload) {
      return errorResponse(auth.status, auth.message, logger)
    }

    const items = Array.isArray(params.products) ? params.products : (params.product ? [params.product] : null)
    if (!items || items.length === 0) {
      return errorResponse(400, "send 'products' (array) or 'product' (object)", logger)
    }
    if (items.length > MAX_PRODUCTS_PER_CALL) {
      return errorResponse(400, `at most ${MAX_PRODUCTS_PER_CALL} products per call`, logger)
    }

    client = await getDbClient(params)
    const products = client.collection(collectionName)

    const summary = { inserted: 0, updated: 0, failed: 0 }
    const results = []

    for (let i = 0; i < items.length; i++) {
      // timestamps are always set by the server
      const { createdAt, updatedAt, ...input } = items[i] || {}
      const validation = validateDocument(productSchema, input)

      if (!validation.valid) {
        summary.failed++
        results.push({ index: i, sku: input.sku, status: 'failed', errors: validation.errors })
        continue
      }

      const product = validation.data
      try {
        const existing = await findOneOrNull(products, { sku: product.sku })
        if (existing) {
          // keep the original createdAt
          const { createdAt: ignored, ...changes } = product
          await products.updateOne({ _id: existing._id }, { $set: { ...changes, updatedAt: new Date() } })
          summary.updated++
          results.push({ index: i, sku: product.sku, status: 'updated' })
        } else {
          await products.insertOne(product)
          summary.inserted++
          results.push({ index: i, sku: product.sku, status: 'inserted' })
        }
      } catch (error) {
        logger.error(error)
        summary.failed++
        results.push({ index: i, sku: product.sku, status: 'failed', errors: ['database error'] })
      }
    }

    logger.info(`ingest finished: ${JSON.stringify(summary)}`)
    return {
      statusCode: summary.failed === items.length ? 400 : 200,
      body: { ...summary, results }
    }
  } catch (error) {
    logger.error(error)
    return errorResponse(500, 'server error', logger)
  } finally {
    if (client) await client.close().catch(() => {})
  }
}

exports.main = main
