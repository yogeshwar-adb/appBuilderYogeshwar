/*
* <license header>
*/

/**
 * Get products: data for the product list page (PLP). Requires a logged-in user (Bearer token).
 *
 * Optional params:
 *   page (1), pageSize (12, max 48)
 *   q          text search on name / brand / description
 *   category   any category that exists in the products
 *   material   one of the schema's material values
 *   minPrice, maxPrice
 *   sort       newest (default) | price-asc | price-desc | name
 *
 * Response: { items, page, pageSize, total, totalPages, filters: { materials, sorts } }
 */

const { Core } = require('@adobe/aio-sdk')
const { errorResponse, stringParameters } = require('../utils')
const { requireAuth, getDbClient, publicProduct } = require('../auth')
const { productSchema, collectionName } = require('../../schemas/products.schema')

const DEFAULT_PAGE_SIZE = 12
const MAX_PAGE_SIZE = 48
const MATERIALS = productSchema.attributes.properties.material.enum
const CATEGORIES = productSchema.category.enum

const SORTS = {
  newest: { createdAt: -1 },
  'price-asc': { price: 1 },
  'price-desc': { price: -1 },
  name: { name: 1 }
}

const escapeRegex = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function toPositiveInt (value, fallback) {
  const n = Number.parseInt(value, 10)
  return Number.isFinite(n) && n > 0 ? n : fallback
}

async function main (params) {
  const logger = Core.Logger('get-products', { level: params.LOG_LEVEL || 'info' })
  let client

  try {
    logger.debug(stringParameters(params))

    const auth = requireAuth(params)
    if (!auth.payload) {
      return errorResponse(auth.status, auth.message, logger)
    }

    const page = toPositiveInt(params.page, 1)
    const pageSize = Math.min(toPositiveInt(params.pageSize, DEFAULT_PAGE_SIZE), MAX_PAGE_SIZE)
    const sort = SORTS[params.sort] ? params.sort : 'newest'

    const filter = { isActive: true }

    if (params.category !== undefined && params.category !== '') {
      if (typeof params.category !== 'string' || params.category.length > 60) {
        return errorResponse(400, 'category must be a string', logger)
      }
      filter.category = params.category
    }

    if (params.material !== undefined && params.material !== '') {
      if (!MATERIALS.includes(params.material)) {
        return errorResponse(400, `material must be one of: ${MATERIALS.join(', ')}`, logger)
      }
      filter['attributes.material'] = params.material
    }

    const price = {}
    if (params.minPrice !== undefined && params.minPrice !== '') {
      if (!Number.isFinite(Number(params.minPrice))) return errorResponse(400, 'minPrice must be a number', logger)
      price.$gte = Number(params.minPrice)
    }
    if (params.maxPrice !== undefined && params.maxPrice !== '') {
      if (!Number.isFinite(Number(params.maxPrice))) return errorResponse(400, 'maxPrice must be a number', logger)
      price.$lte = Number(params.maxPrice)
    }
    if (Object.keys(price).length) filter.price = price

    if (typeof params.q === 'string' && params.q.trim()) {
      const regex = { $regex: escapeRegex(params.q.trim().slice(0, 100)), $options: 'i' }
      filter.$or = [{ name: regex }, { brand: regex }, { description: regex }]
    }

    client = await getDbClient(params)
    const products = client.collection(collectionName)

    const total = await products.countDocuments(filter)
    const docs = total === 0
      ? []
      : await products.find(filter).sort(SORTS[sort]).skip((page - 1) * pageSize).limit(pageSize).toArray()

    // Categories come from the products that exist, so every category in the ingested JSON shows up
    let categories = []
    try {
      categories = (await products.distinct('category', { isActive: true })).filter(c => typeof c === 'string').sort()
    } catch (error) {
      logger.warn(`could not load categories: ${error.message}`)
    }
    if (categories.length === 0) categories = CATEGORIES

    // Same for materials (stainless-steel, glass, ...), shown as extra category choices
    let materials = []
    try {
      materials = (await products.distinct('attributes.material', { isActive: true })).filter(m => typeof m === 'string').sort()
    } catch (error) {
      logger.warn(`could not load materials: ${error.message}`)
    }
    if (materials.length === 0) materials = MATERIALS

    logger.info(`200: ${docs.length} of ${total} products`)
    return {
      statusCode: 200,
      body: {
        items: docs.map(publicProduct),
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
        filters: { categories, materials, sorts: Object.keys(SORTS) }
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
