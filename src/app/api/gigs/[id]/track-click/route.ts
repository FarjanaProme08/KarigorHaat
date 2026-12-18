import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { GigModel } from "@/model/Gig";
import { Types } from "mongoose";

// POST — Track a click on a gig (lightweight, no auth required)
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await dbConnect();
    const { id } = await params;
    
    if (!Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid Gig ID" }, { status: 400 });
    }

    await GigModel.updateOne({ _id: id }, { $inc: { clickCount: 1 } });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
