'use strict'

/**
 * Schema for the `users` collection.
 * Format is consumed by validateDocument() in ./validator.js
 *
 * Never store plain-text passwords: store a hash (e.g. bcrypt) in `passwordHash`.
 */
const userSchema = {
  firstName: { type: 'string', required: true, min: 1, max: 60 },
  lastName: { type: 'string', required: true, min: 1, max: 60 },
  email: { type: 'string', required: true, pattern: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$' }, // unique, enforce with a DB index
  passwordHash: { type: 'string', required: true },
  phone: { type: 'string', pattern: '^\\+?[0-9]{7,15}$' },
  role: { type: 'string', required: true, enum: ['customer', 'admin'], default: 'customer' },
  isActive: { type: 'boolean', default: true },

  address: {
    type: 'object',
    properties: {
      line1: { type: 'string' },
      line2: { type: 'string' },
      city: { type: 'string' },
      state: { type: 'string' },
      postalCode: { type: 'string' },
      country: { type: 'string' }
    }
  },

  lastLoginAt: { type: 'date' },
  createdAt: { type: 'date', default: () => new Date() },
  updatedAt: { type: 'date', default: () => new Date() }
}

/** Example document, handy for testing inserts (replace the hash with a real one). */
const sampleUser = {
  firstName: 'Yogeshwar',
  lastName: 'Gundale',
  email: 'user@example.com',
  passwordHash: '$2b$10$replaceWithARealBcryptHash',
  phone: '+919999999999',
  role: 'customer',
  address: {
    line1: '12 MG Road',
    city: 'Pune',
    state: 'MH',
    postalCode: '411001',
    country: 'IN'
  }
}

module.exports = {
  collectionName: 'users',
  userSchema,
  sampleUser
}
