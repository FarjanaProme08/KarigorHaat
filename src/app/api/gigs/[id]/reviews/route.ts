import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { dbConnect } from "@/lib/db";
import { ReviewModel } from "@/model/Review";
import { CustomOrderModel } from "@/model/CustomOrder";
import { GigModel } from "@/model/Gig";
import { Types } from "mongoose";

// GET — Get reviews for a specific gig
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await dbConnect();
    const { id } = await params;
    
    if (!Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid Gig ID" }, { status: 400 });
    }

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const skip = (page - 1) * limit;

    const [reviews, total] = await Promise.all([
      ReviewModel.find({
        subjectType: "GIG",
        subjectId: id,
        isPublic: true,
      })
        .populate("reviewerId", "firstName lastName profile.avatar")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ReviewModel.countDocuments({
        subjectType: "GIG",
        subjectId: id,
        isPublic: true,
      }),
    ]);

    return NextResponse.json({
      reviews,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Gig reviews list error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}

// POST — Leave a review for a completed gig order
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { id: gigId } = await params;

    if (!Types.ObjectId.isValid(gigId)) {
      return NextResponse.json({ message: "Invalid Gig ID" }, { status: 400 });
    }

    const body = await req.json();
    const { customOrderId, rating, title, comment, photos } = body;

    if (!customOrderId || !rating) {
      return NextResponse.json(
        { message: "customOrderId and rating are required" },
        { status: 400 },
      );
    }

    // Verify the buyer owns this completed order
    const customOrder = await CustomOrderModel.findById(customOrderId);
    if (!customOrder) {
      return NextResponse.json(
        { message: "Custom order not found" },
        { status: 404 },
      );
    }
    if (customOrder.buyerId.toString() !== session.user.id) {
      return NextResponse.json(
        { message: "Only the buyer can review" },
        { status: 403 },
      );
    }
    if (customOrder.status !== "COMPLETED") {
      return NextResponse.json(
        { message: "Can only review completed orders" },
        { status: 400 },
      );
    }
    // Verify it belongs to this gig
    if (customOrder.referenceGigId?.toString() !== gigId) {
       return NextResponse.json(
        { message: "This order doesn't belong to this gig" },
        { status: 400 },
      );
    }

    // Check if already reviewed
    const existingReview = await ReviewModel.findOne({
      reviewerId: session.user.id,
      subjectType: "GIG",
      subjectId: gigId,
      orderId: customOrderId,
    });
    if (existingReview) {
      return NextResponse.json(
        { message: "You already reviewed this order" },
        { status: 409 },
      );
    }

    const review = await ReviewModel.create({
      reviewerId: session.user.id,
      subjectType: "GIG",
      subjectId: gigId,
      orderId: customOrderId,
      rating,
      title: title || undefined,
      comment: comment || undefined,
      photos: photos || [],
      isPublic: true,
    });

    // Update custom order with review reference
    await CustomOrderModel.updateOne(
      { _id: customOrderId },
      { reviewId: review._id },
    );

    // Recalculate gig averageRating and reviewCount
    const ratingAgg = await ReviewModel.aggregate([
      { $match: { subjectType: "GIG", subjectId: new Types.ObjectId(gigId) } },
      {
        $group: {
          _id: null,
          avg: { $avg: "$rating" },
          count: { $sum: 1 },
        },
      },
    ]);

    if (ratingAgg.length > 0) {
      await GigModel.updateOne(
        { _id: gigId },
        {
          averageRating: Math.round(ratingAgg[0].avg * 10) / 10,
          reviewCount: ratingAgg[0].count,
        },
      );
    }

    return NextResponse.json({ review }, { status: 201 });
  } catch (error) {
    console.error("Gig review create error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
