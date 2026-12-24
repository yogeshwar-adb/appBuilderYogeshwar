'use strict'

/**
 * Schema for the `products` collection (water bottles).
 * Format is consumed by validateDocument() in ./validator.js
 */
const productSchema = {
  name: { type: 'string', required: true, min: 2, max: 120 },
  sku: { type: 'string', required: true, pattern: '^[A-Z0-9-]{4,32}$' }, // unique, enforce with a DB index
  category: { type: 'string', required: true, enum: ['water-bottle'] },
  brand: { type: 'string', max: 80 },
  description: { type: 'string', max: 2000 },
  price: { type: 'number', required: true, min: 0 },
  currency: { type: 'string', required: true, pattern: '^[A-Z]{3}$' }, // ISO 4217, e.g. USD, INR
  stock: { type: 'number', required: true, integer: true, min: 0 },
  images: { type: 'array', items: { type: 'string' } },
  isActive: { type: 'boolean', default: true },

  // Water bottle specific attributes
  attributes: {
    type: 'object',
    required: true,
    properties: {
      capacityMl: { type: 'number', required: true, integer: true, min: 100, max: 5000 },
      material: {
        type: 'string',
        required: true,
        enum: ['stainless-steel', 'plastic', 'glass', 'aluminium', 'silicone']
      },
      color: { type: 'string' },
      insulated: { type: 'boolean' },
      leakProof: { type: 'boolean' },
      bpaFree: { type: 'boolean' },
      lidType: { type: 'string', enum: ['screw', 'flip', 'straw', 'sport-cap'] },
      weightGrams: { type: 'number', min: 0 }
    }
  },

  createdAt: { type: 'date', default: () => new Date() },
  updatedAt: { type: 'date', default: () => new Date() }
}

/** Example document, handy for testing inserts. */
const sampleWaterBottle = {
  name: 'HydroMax Insulated Water Bottle',
  sku: 'WB-HM-750-BLK',
  category: 'water-bottle',
  brand: 'HydroMax',
  description: 'Double-wall vacuum insulated bottle. Keeps drinks cold for 24h and hot for 12h.',
  price: 24.99,
  currency: 'USD',
  stock: 150,
  images: ['https://example.com/images/hydromax-750-black.jpg'],
  attributes: {
    capacityMl: 750,
    material: 'stainless-steel',
    color: 'black',
    insulated: true,
    leakProof: true,
    bpaFree: true,
    lidType: 'screw',
    weightGrams: 380
  }
}

module.exports = {
  collectionName: 'products',
  productSchema,
  sampleWaterBottle
}
