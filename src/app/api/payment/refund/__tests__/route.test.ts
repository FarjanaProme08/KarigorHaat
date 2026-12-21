import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'

// Mock modules
vi.mock('next-auth', () => ({
    getServerSession: vi.fn(),
}))

vi.mock('@/app/api/auth/[...nextauth]/route', () => ({
    authOptions: {},
}))

vi.mock('@/lib/db', () => ({
    dbConnect: vi.fn().mockResolvedValue(undefined),
}))

const createMockPayment = () => ({
    _id: 'payment123',
    type: 'ORDER_PAYMENT',
    status: 'PAID',
    amount: { amount: 5000, currency: 'BDT' },
    payerId: 'user123',
    orderId: 'order123',
    gateway: 'SSLCOMMERZ',
    gatewaySessionId: 'SP-PAY-123',
    gatewayPaymentId: 'bank_tran_123',
    gatewayRawPayload: {
        validation: {
            bank_tran_id: 'bank_tran_123',
            tran_id: 'SP-PAY-123',
        },
    },
    isRefund: false,
    refundedPaymentId: null,
    save: vi.fn().mockResolvedValue(undefined),
})

vi.mock('@/model/Payment', () => ({
    PaymentModel: {
        findById: vi.fn(),
        create: vi.fn(),
    },
}))

vi.mock('@/model/Order', () => ({
    OrderModel: {
        findById: vi.fn(),
    },
}))

vi.mock('@/lib/sslcommerz', () => ({
    sslCommerz: {
        initiateRefund: vi.fn(),
    },
}))

import { POST } from '@/app/api/payment/refund/route'
import { PaymentModel } from '@/model/Payment'
import { sslCommerz } from '@/lib/sslcommerz'

describe('POST /api/payment/refund - Security Tests', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    describe('ADMIN Role Authorization', () => {
        it('should reject refund request from unauthenticated user', async () => {
            vi.mocked(getServerSession).mockResolvedValueOnce(null)

            const req = new NextRequest('http://localhost:3000/api/payment/refund', {
                method: 'POST',
                body: JSON.stringify({
                    paymentId: 'payment123',
                    refundAmount: 1000,
                    refundReason: 'Test refund',
                }),
            })

            const response = await POST(req)
            const data = await response.json()

            expect(response.status).toBe(401)
            expect(data.message).toBe('Unauthorized')
        })

        it('should reject refund request from user without ADMIN role', async () => {
            vi.mocked(getServerSession).mockResolvedValueOnce({
                user: {
                    id: 'user123',
                    email: 'user@example.com',
                    roles: ['BUYER'], // Not an ADMIN
                },
            })

            const req = new NextRequest('http://localhost:3000/api/payment/refund', {
                method: 'POST',
                body: JSON.stringify({
                    paymentId: 'payment123',
                    refundAmount: 1000,
                    refundReason: 'Test refund',
                }),
            })

            const response = await POST(req)
            const data = await response.json()

            expect(response.status).toBe(403)
            expect(data.message).toContain('Admin access required')
        })

        it('should reject refund request from user with no roles array', async () => {
            vi.mocked(getServerSession).mockResolvedValueOnce({
                user: {
                    id: 'user123',
                    email: 'user@example.com',
                    // No roles property
                },
            })

            const req = new NextRequest('http://localhost:3000/api/payment/refund', {
                method: 'POST',
                body: JSON.stringify({
                    paymentId: 'payment123',
                    refundAmount: 1000,
                    refundReason: 'Test refund',
                }),
            })

            const response = await POST(req)
            const data = await response.json()

            expect(response.status).toBe(403)
            expect(data.message).toContain('Admin access required')
        })

        it('should allow refund request from user with ADMIN role', async () => {
            vi.mocked(getServerSession).mockResolvedValueOnce({
                user: {
                    id: 'admin123',
                    email: 'admin@example.com',
                    roles: ['ADMIN'],
                },
            })

            vi.mocked(PaymentModel.findById).mockResolvedValueOnce(createMockPayment())
            vi.mocked(sslCommerz.initiateRefund).mockResolvedValueOnce({
                status: 'success',
                APIConnect: 'SUCCESS',
                refund_ref_id: 'REF123',
                trans_id: 'TRANS123',
                errorReason: '',
            })

            vi.mocked(PaymentModel.create).mockResolvedValueOnce({
                _id: 'refund_payment123',
                save: vi.fn(),
            } as any)

            const req = new NextRequest('http://localhost:3000/api/payment/refund', {
                method: 'POST',
                body: JSON.stringify({
                    paymentId: 'payment123',
                    refundAmount: 1000,
                    refundReason: 'Customer request',
                }),
            })

            const response = await POST(req)
            const data = await response.json()

            expect(response.status).toBe(200)
            expect(data.success).toBe(true)
            expect(PaymentModel.findById).toHaveBeenCalledWith('payment123')
        })

        it('should allow refund from user with multiple roles including ADMIN', async () => {
            vi.mocked(getServerSession).mockResolvedValueOnce({
                user: {
                    id: 'admin123',
                    email: 'admin@example.com',
                    roles: ['BUYER', 'ADMIN', 'ARTISAN'],
                },
            })

            vi.mocked(PaymentModel.findById).mockResolvedValueOnce(createMockPayment())
            vi.mocked(sslCommerz.initiateRefund).mockResolvedValueOnce({
                status: 'success',
                APIConnect: 'SUCCESS',
                refund_ref_id: 'REF123',
                trans_id: 'TRANS123',
                errorReason: '',
            })

            vi.mocked(PaymentModel.create).mockResolvedValueOnce({
                _id: 'refund_payment123',
                save: vi.fn(),
            } as any)

            const req = new NextRequest('http://localhost:3000/api/payment/refund', {
                method: 'POST',
                body: JSON.stringify({
                    paymentId: 'payment123',
                    refundAmount: 1000,
                }),
            })

            const response = await POST(req)

            expect(response.status).toBe(200)
        })
    })

    describe('Existing Refund Validations', () => {
        beforeEach(() => {
            // Setup ADMIN user for these tests
            vi.mocked(getServerSession).mockResolvedValue({
                user: {
                    id: 'admin123',
                    email: 'admin@example.com',
                    roles: ['ADMIN'],
                },
            })
        })

        it('should reject refund for non-existent payment', async () => {
            vi.mocked(PaymentModel.findById).mockResolvedValueOnce(null)

            const req = new NextRequest('http://localhost:3000/api/payment/refund', {
                method: 'POST',
                body: JSON.stringify({
                    paymentId: 'nonexistent',
                    refundAmount: 1000,
                }),
            })

            const response = await POST(req)
            const data = await response.json()

            expect(response.status).toBe(404)
            expect(data.message).toBe('Payment not found')
        })

        it('should reject refund for payment that is not PAID', async () => {
            vi.mocked(PaymentModel.findById).mockResolvedValueOnce({
                ...createMockPayment(),
                status: 'PENDING',
            })

            const req = new NextRequest('http://localhost:3000/api/payment/refund', {
                method: 'POST',
                body: JSON.stringify({
                    paymentId: 'payment123',
                    refundAmount: 1000,
                }),
            })

            const response = await POST(req)
            const data = await response.json()

            expect(response.status).toBe(400)
            expect(data.message).toContain('not eligible for refund')
        })

        it('should reject refund when amount exceeds original', async () => {
            vi.mocked(PaymentModel.findById).mockResolvedValueOnce(createMockPayment())

            const req = new NextRequest('http://localhost:3000/api/payment/refund', {
                method: 'POST',
                body: JSON.stringify({
                    paymentId: 'payment123',
                    refundAmount: 10000, // More than original 5000
                }),
            })

            const response = await POST(req)
            const data = await response.json()

            expect(response.status).toBe(400)
            expect(data.message).toContain('exceeds original payment amount')
        })
    })
})
