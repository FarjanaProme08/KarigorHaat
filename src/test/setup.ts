/**
 * Test setup file for Vitest
 * Provides global mocks for Next.js, fetch, and authentication
 */

import { vi } from 'vitest'

// Mock fetch globally
global.fetch = vi.fn()

// Mock Next.js router
vi.mock('next/navigation', () => ({
    useRouter: () => ({
        push: vi.fn(),
        replace: vi.fn(),
        back: vi.fn(),
    }),
    useSearchParams: () => new URLSearchParams(),
    usePathname: () => '/',
}))

// Mock next-auth
vi.mock('next-auth', () => ({
    getServerSession: vi.fn(),
}))

// Mock next-auth route
vi.mock('@/app/api/auth/[...nextauth]/route', () => ({
    authOptions: {},
}))
