import { describe, it, expect } from 'vitest'
import { isValidationSuccessful } from '../sslcommerz-types'

describe('SSLCommerz Type Guards', () => {
    describe('isValidationSuccessful', () => {
        it('should return true for VALID status', () => {
            const response = { status: 'VALID' } as any
            expect(isValidationSuccessful(response)).toBe(true)
        })

        it('should return true for VALIDATED status', () => {
            const response = { status: 'VALIDATED' } as any
            expect(isValidationSuccessful(response)).toBe(true)
        })

        it('should return false for INVALID status', () => {
            const response = { status: 'INVALID' } as any
            expect(isValidationSuccessful(response)).toBe(false)
        })

        it('should return false for FAILED status', () => {
            const response = { status: 'FAILED' } as any
            expect(isValidationSuccessful(response)).toBe(false)
        })
    })
})
