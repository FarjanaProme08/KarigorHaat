import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

// Mock dependencies
vi.mock('@/lib/db', () => ({
    dbConnect: vi.fn(),
}))

vi.mock('@/lib/api-utils', () => ({
    requireBuyer: vi.fn(),
    requireAuth: vi.fn(),
    errorResponse: vi.fn((message, status, data) =>
        new Response(JSON.stringify({ error: message, ...data }), { status })
    ),
    successResponse: vi.fn((data, message, status = 200) =>
        new Response(JSON.stringify({ data, message }), { status })
    ),
    parseQueryInt: vi.fn((val, def) => val ? parseInt(val) : def),
}))

vi.mock('@/lib/validation', () => ({
    CreateOrderSchema: {
        parse: vi.fn((data) => data),
    },
}))

vi.mock('@/model/Product', () => ({
    ProductModel: {
        find: vi.fn(),
    },
}))

vi.mock('@/model/Order', () => ({
    OrderModel: {
        findOne: vi.fn(),
        create: vi.fn(),
    },
}))

vi.mock('@/model/Notification', () => ({
    NotificationModel: {
        create: vi.fn(),
    },
}))

vi.mock('@/lib/inventory.service', () => ({
    batchReserveStock: vi.fn(),
}))

import { requireBuyer } from '@/lib/api-utils'
import { OrderModel } from '@/model/Order'
import { ProductModel } from '@/model/Product'
import { POST } from '../route'

describe('POST /api/orders', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    const createRequest = (body: object) => {
        return new NextRequest('http://localhost:3000/api/orders', {
            method: 'POST',
            body: JSON.stringify(body),
        })
    }

    const mockProduct = {
        _id: { toString: () => 'product123' },
        title: 'Test Product',
        category: 'Crafts',
        price: { amount: 10000, currency: 'BDT' },
        manageStock: false,
        stockQuantity: 10,
        artisan: {
            _id: { toString: () => 'artisan123' },
            firstName: 'Test',
            lastName: 'Artisan',
        },
    }

    const mockOrderBody = {
        items: [{ productId: 'product123', quantity: 1 }],
        shippingAddress: {
            label: 'Home',
            line1: 'Street 1',
            city: 'Dhaka',
            district: 'Dhaka',
            country: 'Bangladesh',
        },
        buyerPhone: '01700000000',
        shippingFee: 60,
    }

    it('should create order with COD payment method by default', async () => {
        vi.mocked(requireBuyer).mockResolvedValueOnce({
            user: { id: 'user123', name: 'Test User' },
        } as any)

        vi.mocked(ProductModel.find).mockReturnValue({
            populate: vi.fn().mockResolvedValueOnce([mockProduct]),
        } as any)

        vi.mocked(OrderModel.findOne).mockReturnValue({
            sort: vi.fn().mockReturnValue({
                select: vi.fn().mockReturnValue({
                    lean: vi.fn().mockResolvedValueOnce(null),
                }),
            }),
        } as any)

        vi.mocked(OrderModel.create).mockResolvedValueOnce({
            _id: 'order123',
            code: 'SP-241218-000001',
            paymentMethod: 'COD',
        } as any)

        const response = await POST(createRequest(mockOrderBody))

        expect(OrderModel.create).toHaveBeenCalledWith(
            expect.objectContaining({
                paymentMethod: 'COD',
            })
        )
    })

    it('should create order with ONLINE payment method when specified', async () => {
        vi.mocked(requireBuyer).mockResolvedValueOnce({
            user: { id: 'user123', name: 'Test User' },
        } as any)

        vi.mocked(ProductModel.find).mockReturnValue({
            populate: vi.fn().mockResolvedValueOnce([mockProduct]),
        } as any)

        vi.mocked(OrderModel.findOne)
            .mockReturnValueOnce({
                sort: vi.fn().mockResolvedValueOnce(null),
            } as any)
            .mockReturnValueOnce({
                sort: vi.fn().mockReturnValue({
                    select: vi.fn().mockReturnValue({
                        lean: vi.fn().mockResolvedValueOnce(null),
                    }),
                }),
            } as any)

        vi.mocked(OrderModel.create).mockResolvedValueOnce({
            _id: 'order123',
            code: 'SP-241218-000001',
            paymentMethod: 'ONLINE',
        } as any)

        const response = await POST(
            createRequest({ ...mockOrderBody, paymentMethod: 'ONLINE' })
        )

        expect(OrderModel.create).toHaveBeenCalledWith(
            expect.objectContaining({
                paymentMethod: 'ONLINE',
            })
        )
    })

    it('should set correct status history note for COD orders', async () => {
        vi.mocked(requireBuyer).mockResolvedValueOnce({
            user: { id: 'user123', name: 'Test User' },
        } as any)

        vi.mocked(ProductModel.find).mockReturnValue({
            populate: vi.fn().mockResolvedValueOnce([mockProduct]),
        } as any)

        vi.mocked(OrderModel.findOne).mockReturnValue({
            sort: vi.fn().mockReturnValue({
                select: vi.fn().mockReturnValue({
                    lean: vi.fn().mockResolvedValueOnce(null),
                }),
            }),
        } as any)

        vi.mocked(OrderModel.create).mockResolvedValueOnce({
            _id: 'order123',
            code: 'SP-241218-000001',
        } as any)

        await POST(createRequest(mockOrderBody))

        expect(OrderModel.create).toHaveBeenCalledWith(
            expect.objectContaining({
                statusHistory: expect.arrayContaining([
                    expect.objectContaining({
                        note: 'Order placed - Cash on Delivery',
                    }),
                ]),
            })
        )
    })

    it('should set correct status history note for ONLINE orders', async () => {
        vi.mocked(requireBuyer).mockResolvedValueOnce({
            user: { id: 'user123', name: 'Test User' },
        } as any)

        vi.mocked(ProductModel.find).mockReturnValue({
            populate: vi.fn().mockResolvedValueOnce([mockProduct]),
        } as any)

        vi.mocked(OrderModel.findOne)
            .mockReturnValueOnce({
                sort: vi.fn().mockResolvedValueOnce(null),
            } as any)
            .mockReturnValueOnce({
                sort: vi.fn().mockReturnValue({
                    select: vi.fn().mockReturnValue({
                        lean: vi.fn().mockResolvedValueOnce(null),
                    }),
                }),
            } as any)

        vi.mocked(OrderModel.create).mockResolvedValueOnce({
            _id: 'order123',
            code: 'SP-241218-000001',
        } as any)

        await POST(createRequest({ ...mockOrderBody, paymentMethod: 'ONLINE' }))

        expect(OrderModel.create).toHaveBeenCalledWith(
            expect.objectContaining({
                statusHistory: expect.arrayContaining([
                    expect.objectContaining({
                        note: 'Order placed - Awaiting online payment',
                    }),
                ]),
            })
        )
    })
})
