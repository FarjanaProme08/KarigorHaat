import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { NextRequest } from 'next/server'

// Store original env
const originalEnv = process.env

// Mock modules
vi.mock('@/lib/db', () => ({
    dbConnect: vi.fn().mockResolvedValue(undefined),
}))

const createMockPendingPayment = () => ({
    _id: 'payment123',
    type: 'ORDER_PAYMENT',
    status: 'PENDING',
    amount: { amount: 2560, currency: 'BDT' },
    payerId: 'user123',
    orderId: 'order123',
    gateway: 'SSLCOMMERZ',
    gatewaySessionId: 'SP-PAY-123',
    gatewayRawPayload: {},
    createdAt: new Date(),
    save: vi.fn().mockResolvedValue(undefined),
})

const createMockOrder = () => ({
    _id: 'order123',
    code: 'SP-001',
    paymentStatus: 'UNPAID',
    status: 'PENDING',
    items: [
        { productId: 'prod1', quantity: 2 },
        { productId: 'prod2', quantity: 1 },
    ],
    statusHistory: [] as Array<{ status: string; changedAt: Date; note: string }>,
    save: vi.fn().mockResolvedValue(undefined),
})

vi.mock('@/model/Payment', () => ({
    PaymentModel: {
        findOne: vi.fn(),
    },
}))

vi.mock('@/model/Order', () => ({
    OrderModel: {
        findById: vi.fn(),
    },
}))

vi.mock('@/lib/sslcommerz', () => ({
    sslCommerz: {
        validatePayment: vi.fn(),
    },
}))

vi.mock('@/lib/sslcommerz-security', () => ({
    verifySSLCommerzSignature: vi.fn(),
    getStorePassword: vi.fn().mockReturnValue('test_password'),
}))

vi.mock('@/lib/inventory.service', () => ({
    batchConvertToSold: vi.fn().mockResolvedValue(undefined),
}))

import { GET } from '@/app/api/payment/success/route'
import { PaymentModel } from '@/model/Payment'
import { OrderModel } from '@/model/Order'
import { batchConvertToSold } from '@/lib/inventory.service'

const mockFindOneResult = (result: any) => ({
    sort: vi.fn().mockReturnValue({
        limit: vi.fn().mockResolvedValueOnce(result),
    }),
})

describe('GET /api/payment/success - Sandbox Fallback Tests', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        process.env = { ...originalEnv }
    })

    afterEach(() => {
        process.env = originalEnv
    })

    describe('Sandbox Mode - Missing Parameters Fallback', () => {
        beforeEach(() => {
            process.env.SSLCOMMERZ_IS_SANDBOX = 'true'
        })

        it('should find and process recent pending payment when no parameters provided', async () => {
            const recentPayment = createMockPendingPayment()
            vi.mocked(PaymentModel.findOne).mockReturnValueOnce(mockFindOneResult(recentPayment) as any)
            vi.mocked(OrderModel.findById).mockResolvedValueOnce(createMockOrder())

            const req = new NextRequest('http://localhost:3000/api/payment/success', {
                method: 'GET',
            })

            const response = await GET(req)

            expect(response.status).toBe(303) // Redirect
            expect(PaymentModel.findOne).toHaveBeenCalledWith(
                expect.objectContaining({
                    status: 'PENDING',
                    gateway: 'SSLCOMMERZ',
                    createdAt: expect.objectContaining({ $gte: expect.any(Date) }),
                })
            )
            expect(recentPayment.save).toHaveBeenCalled()
            expect(recentPayment.status).toBe('PAID')
        })

        it('should only select payments within 5-minute time window', async () => {
            vi.mocked(PaymentModel.findOne).mockReturnValueOnce(mockFindOneResult(createMockPendingPayment()) as any)
            vi.mocked(OrderModel.findById).mockResolvedValueOnce(createMockOrder())

            const req = new NextRequest('http://localhost:3000/api/payment/success', {
                method: 'GET',
            })

            const beforeTime = Date.now()
            await GET(req)
            const afterTime = Date.now()

            const callArgs = (PaymentModel.findOne as any).mock.calls[0][0]
            const timeWindowStart = callArgs.createdAt.$gte

            // Verify time window is approximately 5 minutes ago (with some tolerance for test execution time)
            const fiveMinutesAgo = beforeTime - 5 * 60 * 1000
            const timeDiff = Math.abs(timeWindowStart.getTime() - fiveMinutesAgo)

            expect(timeDiff).toBeLessThan(1000) // Within 1 second tolerance
        })

        it('should redirect to failure page if no pending payment found', async () => {
            vi.mocked(PaymentModel.findOne).mockReturnValueOnce(mockFindOneResult(null) as any)

            const req = new NextRequest('http://localhost:3000/api/payment/success', {
                method: 'GET',
            })

            const response = await GET(req)

            expect(response.status).toBe(303)
            const location = response.headers.get('Location')
            expect(location).toContain('/checkout/payment-failure')
            expect(location).toContain('error=invalid_callback')
        })

        it('should update order status and convert stock to sold', async () => {
            const recentPayment = createMockPendingPayment()
            const freshOrder = createMockOrder()
            vi.mocked(PaymentModel.findOne).mockReturnValueOnce(mockFindOneResult(recentPayment) as any)
            vi.mocked(OrderModel.findById).mockResolvedValueOnce(freshOrder)

            const req = new NextRequest('http://localhost:3000/api/payment/success', {
                method: 'GET',
            })

            await GET(req)

            expect(freshOrder.paymentStatus).toBe('PAID')
            expect(freshOrder.status).toBe('PROCESSING')
            expect(freshOrder.statusHistory).toHaveLength(1)
            expect(freshOrder.statusHistory[0].note).toContain('Sandbox Test')
            expect(batchConvertToSold).toHaveBeenCalledWith([
                { productId: 'prod1', quantity: 2 },
                { productId: 'prod2', quantity: 1 },
            ])
        })

        it('should mark payment with sandbox test metadata', async () => {
            const recentPayment = createMockPendingPayment()
            vi.mocked(PaymentModel.findOne).mockReturnValueOnce(mockFindOneResult(recentPayment) as any)
            vi.mocked(OrderModel.findById).mockResolvedValueOnce(createMockOrder())

            const req = new NextRequest('http://localhost:3000/api/payment/success', {
                method: 'GET',
            })

            await GET(req)

            expect(recentPayment.gatewayRawPayload).toEqual(
                expect.objectContaining({
                    sandboxTestSuccess: true,
                    note: 'Sandbox test button - no parameters received',
                })
            )
        })

        it('should redirect to success page with correct parameters', async () => {
            const recentPayment = createMockPendingPayment()
            vi.mocked(PaymentModel.findOne).mockReturnValueOnce(mockFindOneResult(recentPayment) as any)
            vi.mocked(OrderModel.findById).mockResolvedValueOnce(createMockOrder())

            const req = new NextRequest('http://localhost:3000/api/payment/success', {
                method: 'GET',
            })

            const response = await GET(req)

            expect(response.status).toBe(303)
            const location = response.headers.get('Location')
            expect(location).toContain('/checkout/payment-success')
            expect(location).toContain('order_id=order123')
            expect(location).toContain('amount=2560')
        })
    })

    describe('Production Mode - Missing Parameters Rejection', () => {
        beforeEach(() => {
            process.env.SSLCOMMERZ_IS_SANDBOX = 'false'
        })

        it('should reject callback without parameters in production mode', async () => {
            const req = new NextRequest('http://localhost:3000/api/payment/success', {
                method: 'GET',
            })

            const response = await GET(req)

            expect(response.status).toBe(303)
            const location = response.headers.get('Location')
            expect(location).toContain('/checkout/payment-failure')
            expect(location).toContain('error=invalid_signature')

            // Should NOT attempt fallback in production
            expect(PaymentModel.findOne).not.toHaveBeenCalled()
        })
    })

    describe('Race Condition Prevention', () => {
        beforeEach(() => {
            process.env.SSLCOMMERZ_IS_SANDBOX = 'true'
        })

        it('should not select payments older than 5 minutes', async () => {
            vi.mocked(PaymentModel.findOne).mockReturnValueOnce(mockFindOneResult(null) as any) // Simulating no recent payment found

            const req = new NextRequest('http://localhost:3000/api/payment/success', {
                method: 'GET',
            })

            const response = await GET(req)

            const location = response.headers.get('Location')
            expect(location).toContain('/checkout/payment-failure')

            // Verify the query had time constraint
            const callArgs = (PaymentModel.findOne as any).mock.calls[0][0]
            expect(callArgs.createdAt).toBeDefined()
            expect(callArgs.createdAt.$gte).toBeInstanceOf(Date)
        })

        it('should select most recent payment when multiple exist', async () => {
            const mockQuery = {
                sort: vi.fn().mockReturnThis(),
                limit: vi.fn().mockResolvedValue(createMockPendingPayment()),
            }

            vi.mocked(PaymentModel.findOne).mockReturnValueOnce(mockQuery as any)
            vi.mocked(OrderModel.findById).mockResolvedValueOnce(createMockOrder())

            const req = new NextRequest('http://localhost:3000/api/payment/success', {
                method: 'GET',
            })

            await GET(req)

            expect(mockQuery.sort).toHaveBeenCalledWith({ createdAt: -1 })
            expect(mockQuery.limit).toHaveBeenCalledWith(1)
        })
    })

    describe('Edge Cases', () => {
        beforeEach(() => {
            process.env.SSLCOMMERZ_IS_SANDBOX = 'true'
        })

        it('should handle payment without order', async () => {
            const paymentWithoutOrder = {
                ...createMockPendingPayment(),
                orderId: null,
            }

            vi.mocked(PaymentModel.findOne).mockReturnValueOnce(mockFindOneResult(paymentWithoutOrder) as any)

            const req = new NextRequest('http://localhost:3000/api/payment/success', {
                method: 'GET',
            })

            const response = await GET(req)

            // Should still mark payment as paid but redirect to failure (no order to update)
            expect(paymentWithoutOrder.save).toHaveBeenCalled()
            expect(response.status).toBe(303)
            expect(response.headers.get('Location')).toContain('/checkout/payment-failure')
        })

        it('should handle already paid order gracefully', async () => {
            const paidOrder = {
                ...createMockOrder(),
                paymentStatus: 'PAID',
            }

            vi.mocked(PaymentModel.findOne).mockReturnValueOnce(mockFindOneResult(createMockPendingPayment()) as any)
            vi.mocked(OrderModel.findById).mockResolvedValueOnce(paidOrder)

            const req = new NextRequest('http://localhost:3000/api/payment/success', {
                method: 'GET',
            })

            await GET(req)

            // Should not update already paid order
            expect(paidOrder.save).not.toHaveBeenCalled()
        })

        it('should continue if stock conversion fails', async () => {
            vi.mocked(PaymentModel.findOne).mockReturnValueOnce(mockFindOneResult(createMockPendingPayment()) as any)
            vi.mocked(OrderModel.findById).mockResolvedValueOnce(createMockOrder())
            vi.mocked(batchConvertToSold).mockRejectedValueOnce(new Error('Stock error'))

            const req = new NextRequest('http://localhost:3000/api/payment/success', {
                method: 'GET',
            })

            const response = await GET(req)

            // Should still redirect to success despite stock error
            expect(response.status).toBe(303)
            const location = response.headers.get('Location')
            expect(location).toContain('/checkout/payment-success')
        })
    })
})
