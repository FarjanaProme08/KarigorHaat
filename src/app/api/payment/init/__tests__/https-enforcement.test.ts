import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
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

const mockOrder = {
    _id: 'order123',
    code: 'SP-001',
    buyerId: { toString: () => 'user123' },
    paymentStatus: 'UNPAID',
    status: 'PENDING',
    paymentMethod: 'ONLINE',
    totals: {
        grandTotal: { amount: 5000, currency: 'BDT' },
    },
    shippingAddress: {
        line1: 'Test Address',
        line2: '',
        city: 'Dhaka',
        district: 'Dhaka',
        postalCode: '1205',
        country: 'Bangladesh',
    },
    buyerName: 'Test User',
    buyerPhone: '01700000000',
    items: [{ name: 'Test Product' }],
    paymentIds: [],
    save: vi.fn().mockResolvedValue(undefined),
}

vi.mock('@/model/Order', () => ({
    OrderModel: {
        findById: vi.fn(),
    },
}))

vi.mock('@/model/Payment', () => ({
    PaymentModel: {
        create: vi.fn().mockResolvedValue({
            _id: 'payment123',
            gatewayRawPayload: {},
            save: vi.fn(),
        }),
    },
}))

vi.mock('@/lib/sslcommerz', () => ({
    sslCommerz: {
        initPayment: vi.fn(),
    },
}))

import { POST } from '@/app/api/payment/init/route'
import { OrderModel } from '@/model/Order'
import { sslCommerz } from '@/lib/sslcommerz'

describe('POST /api/payment/init - HTTPS Enforcement Tests', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        vi.unstubAllEnvs()

        // Setup authenticated user and valid order by default
        vi.mocked(getServerSession).mockResolvedValue({
            user: { id: 'user123', email: 'test@example.com', name: 'Test User' },
        })
        vi.mocked(OrderModel.findById).mockResolvedValue(mockOrder)
    })

    afterEach(() => {
        vi.unstubAllEnvs()
    })

    describe('Production Mode - HTTPS Enforcement', () => {
        it('should reject HTTP URLs in production mode', async () => {
            vi.stubEnv('NODE_ENV', 'production')
            vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://example.com') // HTTP, not HTTPS

            const req = new NextRequest('http://localhost:3000/api/payment/init', {
                method: 'POST',
                body: JSON.stringify({ orderId: 'order123' }),
            })

            const response = await POST(req)
            const data = await response.json()

            expect(response.status).toBe(500)
            expect(data.message).toContain('HTTPS')
            expect(sslCommerz.initPayment).not.toHaveBeenCalled()
        })

        it('should accept HTTPS URLs in production mode', async () => {
            vi.stubEnv('NODE_ENV', 'production')
            vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://example.com') // HTTPS

            vi.mocked(sslCommerz.initPayment).mockResolvedValueOnce({
                status: 'SUCCESS',
                failedreason: '',
                sessionkey: 'session123',
                gw: { visa: '', master: '', amex: '', othercards: '', internetbanking: '', mobilebanking: '' },
                redirectGatewayURL: '',
                redirectGatewayURLFailed: '',
                GatewayPageURL: 'https://sandbox.sslcommerz.com/gateway/123',
                storeBanner: '',
                storeLogo: '',
                desc: [],
                is_direct_pay_enable: 'Y',
            })

            const req = new NextRequest('http://localhost:3000/api/payment/init', {
                method: 'POST',
                body: JSON.stringify({ orderId: 'order123' }),
            })

            const response = await POST(req)
            const data = await response.json()

            expect(response.status).toBe(200)
            expect(data.success).toBe(true)
            expect(sslCommerz.initPayment).toHaveBeenCalled()
        })

        it('should reject localhost HTTP in production mode', async () => {
            vi.stubEnv('NODE_ENV', 'production')
            vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://localhost:3000')

            const req = new NextRequest('http://localhost:3000/api/payment/init', {
                method: 'POST',
                body: JSON.stringify({ orderId: 'order123' }),
            })

            const response = await POST(req)
            const data = await response.json()

            expect(response.status).toBe(500)
            expect(data.message).toContain('HTTPS')
        })
    })

    describe('Development Mode - HTTP Allowed', () => {
        it('should allow HTTP URLs in development mode', async () => {
            vi.stubEnv('NODE_ENV', 'development')
            vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://localhost:3000')

            vi.mocked(sslCommerz.initPayment).mockResolvedValueOnce({
                status: 'SUCCESS',
                failedreason: '',
                sessionkey: 'session123',
                gw: { visa: '', master: '', amex: '', othercards: '', internetbanking: '', mobilebanking: '' },
                redirectGatewayURL: '',
                redirectGatewayURLFailed: '',
                GatewayPageURL: 'https://sandbox.sslcommerz.com/gateway/123',
                storeBanner: '',
                storeLogo: '',
                desc: [],
                is_direct_pay_enable: 'Y',
            })

            const req = new NextRequest('http://localhost:3000/api/payment/init', {
                method: 'POST',
                body: JSON.stringify({ orderId: 'order123' }),
            })

            const response = await POST(req)
            const data = await response.json()

            expect(response.status).toBe(200)
            expect(data.success).toBe(true)
        })

        it('should use default localhost URL if NEXT_PUBLIC_APP_URL not set in development', async () => {
            vi.stubEnv('NODE_ENV', 'development')
            // Don't set NEXT_PUBLIC_APP_URL

            vi.mocked(sslCommerz.initPayment).mockResolvedValueOnce({
                status: 'SUCCESS',
                failedreason: '',
                sessionkey: 'session123',
                gw: { visa: '', master: '', amex: '', othercards: '', internetbanking: '', mobilebanking: '' },
                redirectGatewayURL: '',
                redirectGatewayURLFailed: '',
                GatewayPageURL: 'https://sandbox.sslcommerz.com/gateway/123',
                storeBanner: '',
                storeLogo: '',
                desc: [],
                is_direct_pay_enable: 'Y',
            })

            const req = new NextRequest('http://localhost:3000/api/payment/init', {
                method: 'POST',
                body: JSON.stringify({ orderId: 'order123' }),
            })

            const response = await POST(req)

            expect(response.status).toBe(200)
            expect(sslCommerz.initPayment).toHaveBeenCalledWith(
                expect.objectContaining({
                    success_url: 'http://localhost:3000/api/payment/success',
                })
            )
        })
    })

    describe('Test Mode - Behavior', () => {
        it('should allow HTTP URLs in test mode', async () => {
            vi.stubEnv('NODE_ENV', 'test')
            vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://test.example.com')

            vi.mocked(sslCommerz.initPayment).mockResolvedValueOnce({
                status: 'SUCCESS',
                failedreason: '',
                sessionkey: 'session123',
                gw: { visa: '', master: '', amex: '', othercards: '', internetbanking: '', mobilebanking: '' },
                redirectGatewayURL: '',
                redirectGatewayURLFailed: '',
                GatewayPageURL: 'https://sandbox.sslcommerz.com/gateway/123',
                storeBanner: '',
                storeLogo: '',
                desc: [],
                is_direct_pay_enable: 'Y',
            })

            const req = new NextRequest('http://localhost:3000/api/payment/init', {
                method: 'POST',
                body: JSON.stringify({ orderId: 'order123' }),
            })

            const response = await POST(req)

            expect(response.status).toBe(200)
        })
    })

    describe('Edge Cases', () => {
        it('should handle HTTPS URLs with ports in production', async () => {
            vi.stubEnv('NODE_ENV', 'production')
            vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://example.com:8443')

            vi.mocked(sslCommerz.initPayment).mockResolvedValueOnce({
                status: 'SUCCESS',
                failedreason: '',
                sessionkey: 'session123',
                gw: { visa: '', master: '', amex: '', othercards: '', internetbanking: '', mobilebanking: '' },
                redirectGatewayURL: '',
                redirectGatewayURLFailed: '',
                GatewayPageURL: 'https://sandbox.sslcommerz.com/gateway/123',
                storeBanner: '',
                storeLogo: '',
                desc: [],
                is_direct_pay_enable: 'Y',
            })

            const req = new NextRequest('http://localhost:3000/api/payment/init', {
                method: 'POST',
                body: JSON.stringify({ orderId: 'order123' }),
            })

            const response = await POST(req)

            expect(response.status).toBe(200)
        })

        it('should reject mixed case http in production', async () => {
            vi.stubEnv('NODE_ENV', 'production')
            vi.stubEnv('NEXT_PUBLIC_APP_URL', 'HTTP://example.com')

            const req = new NextRequest('http://localhost:3000/api/payment/init', {
                method: 'POST',
                body: JSON.stringify({ orderId: 'order123' }),
            })

            const response = await POST(req)
            const data = await response.json()

            expect(response.status).toBe(500)
            expect(data.message).toContain('HTTPS')
        })
    })
})
