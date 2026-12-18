import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import crypto from 'crypto'

import {
    verifySSLCommerzSignature,
    sanitizeSSLCommerzResponse,
    generateSecureTransactionId,
    getStorePassword,
} from '../sslcommerz-security'

describe('SSLCommerz Security Utilities', () => {
    const originalEnv = process.env

    beforeEach(() => {
        vi.clearAllMocks()
        process.env = { ...originalEnv }
    })

    afterEach(() => {
        process.env = originalEnv
    })

    describe('verifySSLCommerzSignature', () => {
        it('should return false when signature is missing', () => {
            const data = { tran_id: 'TEST-001' }
            expect(verifySSLCommerzSignature(data, 'password')).toBe(false)
        })



        it('should return true for valid signature', () => {
            const storePassword = 'test_password'
            const data: Record<string, string> = {
                tran_id: 'TEST-001',
                amount: '100.00',
                verify_key: 'tran_id,amount',
            }

            const signatureString = data.tran_id + data.amount + storePassword
            const expectedSign = crypto
                .createHash('md5')
                .update(signatureString)
                .digest('hex')

            data.verify_sign = expectedSign

            expect(verifySSLCommerzSignature(data, storePassword)).toBe(true)
        })

        it('should return false for invalid signature', () => {
            const data = {
                tran_id: 'TEST-001',
                amount: '100.00',
                verify_key: 'tran_id,amount',
                verify_sign: 'invalid_signature',
            }

            expect(verifySSLCommerzSignature(data, 'password')).toBe(false)
        })


    })

    describe('sanitizeSSLCommerzResponse', () => {
        it('should redact store_passwd field', () => {
            const response = {
                status: 'SUCCESS',
                store_passwd: 'secret_password',
                tran_id: 'TEST-001',
            }

            const sanitized = sanitizeSSLCommerzResponse(response)

            expect(sanitized.store_passwd).toBe('[REDACTED]')
            expect(sanitized.status).toBe('SUCCESS')
            expect(sanitized.tran_id).toBe('TEST-001')
        })

        it('should redact multiple sensitive fields', () => {
            const response = {
                store_passwd: 'secret1',
                store_password: 'secret2',
                password: 'secret3',
                api_key: 'secret4',
                status: 'SUCCESS',
            }

            const sanitized = sanitizeSSLCommerzResponse(response)

            expect(sanitized.store_passwd).toBe('[REDACTED]')
            expect(sanitized.store_password).toBe('[REDACTED]')
            expect(sanitized.password).toBe('[REDACTED]')
            expect(sanitized.api_key).toBe('[REDACTED]')
            expect(sanitized.status).toBe('SUCCESS')
        })

        it('should not modify original object', () => {
            const response = {
                store_passwd: 'secret',
            }

            sanitizeSSLCommerzResponse(response)

            expect(response.store_passwd).toBe('secret')
        })
    })

    describe('generateSecureTransactionId', () => {
        it('should generate ID with default prefix', () => {
            const id = generateSecureTransactionId()
            expect(id).toMatch(/^SP-PAY-\d+-[a-f0-9]{16}$/)
        })

        it('should generate ID with custom prefix', () => {
            const id = generateSecureTransactionId('CUSTOM')
            expect(id).toMatch(/^CUSTOM-\d+-[a-f0-9]{16}$/)
        })

        it('should generate unique IDs', () => {
            const ids = new Set()
            for (let i = 0; i < 100; i++) {
                ids.add(generateSecureTransactionId())
            }
            expect(ids.size).toBe(100)
        })
    })

    describe('getStorePassword', () => {
        it('should throw error if environment variable not set', () => {
            delete process.env.SSLCOMMERZ_STORE_PASS

            expect(() => getStorePassword()).toThrow(
                'SSLCOMMERZ_STORE_PASS environment variable not set'
            )
        })

        it('should return password if set', () => {
            process.env.SSLCOMMERZ_STORE_PASS = 'test_password'

            expect(getStorePassword()).toBe('test_password')
        })
    })
})
