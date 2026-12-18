import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { dbConnect } from "@/lib/db";
import { UserInteractionModel } from "@/model/UserInteraction";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { cookies } from "next/headers";
import crypto from "crypto";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    await dbConnect();

    // Manage anonymous session IDs for non-logged-in users
    let sessionId = request.cookies.get("sampurna_session_id")?.value;

    if (!sessionId) {
      sessionId = crypto.randomUUID();
      // In Next.js App Router, cookies() is read-only in route handlers unless you use it in Server Actions or Middleware.
      // So we set it in the response instead.
    }

    const body = await request.json();
    const { actionType, targetId, metadata } = body;

    if (!actionType) {
      return errorResponse("actionType is required", 400);
    }

    const validActions = [
      "SEARCH",
      "VIEW_PRODUCT",
      "VIEW_CATEGORY",
      "VIEW_ARTISAN",
    ];
    if (!validActions.includes(actionType)) {
      return errorResponse("Invalid actionType", 400);
    }

    const interactionData: any = {
      actionType,
      sessionId,
      metadata: metadata || {},
    };

    if (session?.user?.id) {
      interactionData.userId = session.user.id;
    }

    if (targetId) {
      interactionData.targetId = targetId;
    }

    // Fire & Forget: We don't necessarily need to wait for DB save for tracking
    // But since it's serverless Next.js, we await to make sure it writes before execution ends
    const interaction = await UserInteractionModel.create(interactionData);

    const response = successResponse(
      { id: interaction._id },
      "Tracked successfully",
      201,
    );

    // Set cookie on response if it was newly generated
    if (!request.cookies.has("sampurna_session_id")) {
      response.cookies.set("sampurna_session_id", sessionId, {
        maxAge: 60 * 60 * 24 * 365, // 1 year
        path: "/",
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
      });
    }

    return response;
  } catch (error: any) {
    console.error("Tracking API Error:", error);
    // Don't leak DB errors to the client on tracking failures
    return errorResponse("Failed to track event", 500);
  }
}
