import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { dbConnect } from "@/lib/db";
import { CustomOrderModel, ReviewModel, PortfolioModel, NotificationModel, OrderModel } from "@/model";
import { Types } from "mongoose";

interface CustomOrderLean {
    _id: Types.ObjectId;
    buyerId: Types.ObjectId;
    title: string;
    status: string;
    activeArtisanId?: Types.ObjectId;
    orderId?: Types.ObjectId;
}

// GET /api/custom-orders/[orderId]/review - Get review for a custom order
export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ orderId: string }> }
) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        await dbConnect();
        const { orderId } = await params;

        if (!Types.ObjectId.isValid(orderId)) {
            return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
        }

        // Find the custom order
        const customOrder = await CustomOrderModel.findById(orderId).lean() as CustomOrderLean | null;
        if (!customOrder) {
            return NextResponse.json({ error: "Custom order not found" }, { status: 404 });
        }

        // Find review for this custom order
        const review = await ReviewModel.findOne({
            customOrderId: orderId,
            reviewerId: session.user.id,
        })
            .populate("reviewerId", "firstName lastName profile.avatar")
            .lean();

        return NextResponse.json({
            review,
            canReview: !review && customOrder.buyerId.toString() === session.user.id,
        });
    } catch (error) {
        console.error("Error fetching custom order review:", error);
        return NextResponse.json(
            { error: "Failed to fetch review" },
            { status: 500 }
        );
    }
}

// POST /api/custom-orders/[orderId]/review - Create review for a custom order
export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ orderId: string }> }
) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        await dbConnect();
        const { orderId } = await params;
        const body = await req.json();

        if (!Types.ObjectId.isValid(orderId)) {
            return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
        }

        // Find the custom order
        const customOrder = await CustomOrderModel.findById(orderId).lean() as CustomOrderLean | null;
        if (!customOrder) {
            return NextResponse.json({ error: "Custom order not found" }, { status: 404 });
        }

        // Verify buyer owns this order
        if (customOrder.buyerId.toString() !== session.user.id) {
            return NextResponse.json(
                { error: "Only the buyer can review this order" },
                { status: 403 }
            );
        }

        // Verify order is completed
        if (customOrder.status !== "COMPLETED") {
            return NextResponse.json(
                { error: "Can only review completed custom orders" },
                { status: 400 }
            );
        }

        // Note: We allow reviews for COMPLETED custom orders regardless of regular order delivery status
        // The completion of production is sufficient to review the artisan's work

        // Check for existing review
        const existingReview = await ReviewModel.findOne({
            customOrderId: orderId,
            reviewerId: session.user.id,
        });
        if (existingReview) {
            return NextResponse.json(
                { error: "You have already reviewed this order" },
                { status: 400 }
            );
        }

        // Validate input
        const { rating, title, comment, photos } = body;
        if (!rating || rating < 1 || rating > 5) {
            return NextResponse.json(
                { error: "Rating must be between 1 and 5" },
                { status: 400 }
            );
        }
        if (!comment?.en && !comment?.bn) {
            return NextResponse.json(
                { error: "Please provide a review comment" },
                { status: 400 }
            );
        }

        // Create review
        const review = await ReviewModel.create({
            reviewerId: new Types.ObjectId(session.user.id),
            subjectType: "ARTISAN",
            subjectId: customOrder.activeArtisanId,
            customOrderId: new Types.ObjectId(orderId),
            orderId: customOrder.orderId ? new Types.ObjectId(customOrder.orderId) : undefined,
            rating,
            title,
            comment,
            photos: photos || [],
            isPublic: true,
            isCustomOrderReview: true,
            customOrderTitle: customOrder.title,
        });

        // Update artisan's portfolio stats
        const artisanPortfolio = await PortfolioModel.findOne({
            artisan: customOrder.activeArtisanId,
        });

        if (artisanPortfolio) {
            // Calculate new average rating
            const totalReviews = artisanPortfolio.reviewCount + 1;
            const newAverageRating = (
                (artisanPortfolio.averageRating * artisanPortfolio.reviewCount + rating) /
                totalReviews
            );

            // Update rating distribution
            const ratingDistribution = artisanPortfolio.ratingDistribution || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
            ratingDistribution[rating as 1 | 2 | 3 | 4 | 5] += 1;

            await PortfolioModel.findByIdAndUpdate(artisanPortfolio._id, {
                averageRating: newAverageRating,
                reviewCount: totalReviews,
                ratingDistribution,
            });
        }

        // Notify artisan
        await NotificationModel.create({
            userId: customOrder.activeArtisanId,
            type: "REVIEW_RECEIVED",
            title: "New Review Received!",
            message: `You received a ${rating}-star review for your custom order "${customOrder.title}"`,
            isRead: false,
        });

        return NextResponse.json(
            { review, message: "Review submitted successfully" },
            { status: 201 }
        );
    } catch (error) {
        console.error("Error creating custom order review:", error);
        return NextResponse.json(
            { error: "Failed to submit review" },
            { status: 500 }
        );
    }
}
