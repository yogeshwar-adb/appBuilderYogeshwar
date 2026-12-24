'use strict'

/**
 * Lightweight schema validator.
 *
 * A schema is an object of `field -> rules`. Supported rules:
 *   type       'string' | 'number' | 'boolean' | 'object' | 'array' | 'date'
 *   required   true/false
 *   default    value or function returning a value
 *   min / max  string length, array length, or number value
 *   enum       list of allowed values
 *   pattern    regex string (strings only)
 *   integer    true -> number must be an integer
 *   properties (type 'object') nested schema
 *   items      (type 'array') rules applied to every element
 */

function isPlainObject (value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)
}

function checkType (value, type) {
  switch (type) {
    case 'number': return typeof value === 'number' && Number.isFinite(value)
    case 'array': return Array.isArray(value)
    case 'date': return value instanceof Date && !Number.isNaN(value.getTime())
    case 'object': return isPlainObject(value)
    default: return typeof value === type
  }
}

// Validates one value against its rules. Returns the (possibly transformed) value.
function validateValue (path, value, rules, errors) {
  if (!checkType(value, rules.type)) {
    errors.push(`${path} must be a valid ${rules.type}`)
    return undefined
  }

  // min / max (length for strings and arrays, value for numbers)
  const size = (rules.type === 'string' || rules.type === 'array') ? value.length : value
  if (rules.min !== undefined && rules.type !== 'object' && size < rules.min) {
    errors.push(`${path} must be at least ${rules.min}`)
  }
  if (rules.max !== undefined && rules.type !== 'object' && size > rules.max) {
    errors.push(`${path} cannot exceed ${rules.max}`)
  }

  if (rules.enum && !rules.enum.includes(value)) {
    errors.push(`${path} must be one of: ${rules.enum.join(', ')}`)
  }

  if (rules.pattern && rules.type === 'string' && !new RegExp(rules.pattern).test(value)) {
    errors.push(`${path} has an invalid format`)
  }

  if (rules.integer && !Number.isInteger(value)) {
    errors.push(`${path} must be an integer`)
  }

  // Nested object
  if (rules.type === 'object' && rules.properties) {
    return validateObject(rules.properties, value, errors, path)
  }

  // Array items
  if (rules.type === 'array' && rules.items) {
    return value.map((item, i) => validateValue(`${path}[${i}]`, item, rules.items, errors))
  }

  return value
}

function validateObject (schema, data, errors, prefix = '') {
  const validated = {}
  const name = field => (prefix ? `${prefix}.${field}` : field)

  // Reject unexpected fields
  for (const field of Object.keys(data)) {
    if (!Object.prototype.hasOwnProperty.call(schema, field)) {
      errors.push(`${name(field)} is not allowed`)
    }
  }

  for (const [field, rules] of Object.entries(schema)) {
    const path = name(field)
    let value = data[field]

    // Apply defaults
    if ((value === undefined || value === null) && rules.default !== undefined) {
      value = typeof rules.default === 'function' ? rules.default() : rules.default
    }

    // Required validation
    if (rules.required && (value === undefined || value === null || value === '')) {
      errors.push(`${path} is required`)
      continue
    }

    // Optional missing fields
    if (value === undefined || value === null) {
      continue
    }

    const result = validateValue(path, value, rules, errors)
    if (result !== undefined) {
      validated[field] = result
    }
  }

  return validated
}

/**
 * @param {object} schema field -> rules
 * @param {object} data   document to validate
 * @returns {{ valid: boolean, errors: string[], data: object|null }}
 */
function validateDocument (schema, data) {
  if (!isPlainObject(data)) {
    return { valid: false, errors: ['Document must be an object'], data: null }
  }

  const errors = []
  const validatedData = validateObject(schema, data, errors)

  return {
    valid: errors.length === 0,
    errors,
    data: errors.length === 0 ? validatedData : null
  }
}

module.exports = {
  validateDocument
}
