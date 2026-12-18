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

const mockOrder = {
    _id: 'order123',
    code: 'SP-001',
    buyerId: { toString: () => 'user123' },
    paymentStatus: 'UNPAID',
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

describe('POST /api/payment/init', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('should return 401 if user is not authenticated', async () => {
        vi.mocked(getServerSession).mockResolvedValueOnce(null)

        const req = new NextRequest('http://localhost:3000/api/payment/init', {
            method: 'POST',
            body: JSON.stringify({ orderId: 'order123' }),
        })

        const response = await POST(req)
        const data = await response.json()

        expect(response.status).toBe(401)
        expect(data.message).toBe('Unauthorized')
    })

    it('should return 400 if orderId is missing', async () => {
        vi.mocked(getServerSession).mockResolvedValueOnce({
            user: { id: 'user123', email: 'test@example.com' },
        })

        const req = new NextRequest('http://localhost:3000/api/payment/init', {
            method: 'POST',
            body: JSON.stringify({}),
        })

        const response = await POST(req)
        expect(response.status).toBe(400)
    })

    it('should return 404 if order not found', async () => {
        vi.mocked(getServerSession).mockResolvedValueOnce({
            user: { id: 'user123', email: 'test@example.com' },
        })
        vi.mocked(OrderModel.findById).mockResolvedValueOnce(null)

        const req = new NextRequest('http://localhost:3000/api/payment/init', {
            method: 'POST',
            body: JSON.stringify({ orderId: 'nonexistent' }),
        })

        const response = await POST(req)
        const data = await response.json()

        expect(response.status).toBe(404)
        expect(data.message).toBe('Order not found')
    })

    it('should return 403 if order does not belong to user', async () => {
        vi.mocked(getServerSession).mockResolvedValueOnce({
            user: { id: 'different_user', email: 'test@example.com' },
        })
        vi.mocked(OrderModel.findById).mockResolvedValueOnce(mockOrder)

        const req = new NextRequest('http://localhost:3000/api/payment/init', {
            method: 'POST',
            body: JSON.stringify({ orderId: 'order123' }),
        })

        const response = await POST(req)
        const data = await response.json()

        expect(response.status).toBe(403)
        expect(data.message).toContain('Unauthorized')
    })

    it('should return 400 if order is already paid', async () => {
        vi.mocked(getServerSession).mockResolvedValueOnce({
            user: { id: 'user123', email: 'test@example.com' },
        })
        vi.mocked(OrderModel.findById).mockResolvedValueOnce({
            ...mockOrder,
            paymentStatus: 'PAID',
        })

        const req = new NextRequest('http://localhost:3000/api/payment/init', {
            method: 'POST',
            body: JSON.stringify({ orderId: 'order123' }),
        })

        const response = await POST(req)
        const data = await response.json()

        expect(response.status).toBe(400)
        expect(data.message).toBe('Order is already paid')
    })

    it('should return 400 if SSLCommerz returns FAILED status', async () => {
        vi.mocked(getServerSession).mockResolvedValueOnce({
            user: { id: 'user123', email: 'test@example.com' },
        })
        vi.mocked(OrderModel.findById).mockResolvedValueOnce(mockOrder)
        vi.mocked(sslCommerz.initPayment).mockResolvedValueOnce({
            status: 'FAILED',
            failedreason: 'Invalid store credentials',
            sessionkey: '',
            gw: { visa: '', master: '', amex: '', othercards: '', internetbanking: '', mobilebanking: '' },
            redirectGatewayURL: '',
            redirectGatewayURLFailed: '',
            GatewayPageURL: '',
            storeBanner: '',
            storeLogo: '',
            desc: [],
            is_direct_pay_enable: 'N',
        })

        const req = new NextRequest('http://localhost:3000/api/payment/init', {
            method: 'POST',
            body: JSON.stringify({ orderId: 'order123' }),
        })

        const response = await POST(req)
        const data = await response.json()

        expect(response.status).toBe(400)
        expect(data.message).toBe('Payment initialization failed')
    })

    it('should return gateway URL on successful initialization', async () => {
        vi.mocked(getServerSession).mockResolvedValueOnce({
            user: { id: 'user123', email: 'test@example.com', name: 'Test User' },
        })
        vi.mocked(OrderModel.findById).mockResolvedValueOnce(mockOrder)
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
        expect(data.gatewayUrl).toBe('https://sandbox.sslcommerz.com/gateway/123')
    })
})
