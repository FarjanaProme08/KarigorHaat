
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { Types } from "mongoose";

export async function requireAuth(req: Request) {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
        throw new Error("Unauthorized");
    }
    return session;
}

export async function requireArtisan(req: Request) {
    const session = await requireAuth(req);
    if (session.user.role !== "ARTISAN") {
        throw new Error("Forbidden: Artisan access required");
    }
    return session;
}

export async function requireBuyer(req: Request) {
    const session = await requireAuth(req);
    if (session.user.role !== "BUYER") {
        throw new Error("Forbidden: Buyer access required");
    }
    return session;
}

export async function requireAdmin(req: Request) {
    const session = await requireAuth(req);
    if (session.user.role !== "ADMIN") {
        throw new Error("Forbidden: Admin access required");
    }
    return session;
}


export async function requireRole(req: Request, allowedRoles: string[]) {
    const session = await requireAuth(req);
    if (!allowedRoles.includes(session.user.role)) {
        throw new Error(`Forbidden: ${allowedRoles.join(' or ')} role required`);
    }
    return session;
}

export function validateObjectId(id: string): boolean {
    return Types.ObjectId.isValid(id);
}

export function parseQueryInt(
    value: string | null,
    defaultValue: number,
    min?: number,
    max?: number
): number {
    if (!value) return defaultValue;
    const parsed = parseInt(value, 10);
    if (isNaN(parsed)) return defaultValue;
    if (min !== undefined && parsed < min) return min;
    if (max !== undefined && parsed > max) return max;
    return parsed;
}

export function errorResponse(
    message: string | ZodError,
    status: number = 500,
    details?: any
) {
    let errorMessage: any = message;
    if (message instanceof ZodError) {
        errorMessage = message.issues.reduce((acc, curr) => {
            acc[curr.path[0] as string] = curr.message;
            return acc;
        }, {} as { [key: string]: string });
    }

    const body: any = { error: errorMessage };
    if (details) {
        body.details = details;
    }

    return new NextResponse(JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json" },
    });
}

export function successResponse(
    data: any,
    message: string = "Success",
    status: number = 200
) {
    return new NextResponse(
        JSON.stringify({
            success: true,
            message,
            data,
        }),
        {
            status,
            headers: { "Content-Type": "application/json" },
        }
    );
}
