import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { OrderModel } from "@/model/Order";
import { errorResponse } from "@/lib/api-utils";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "ADMIN") {
      return errorResponse("Unauthorized", 403);
    }

    await dbConnect();

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const paymentStatus = searchParams.get("paymentStatus");
    const search = searchParams.get("search");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    const filter: any = { isDeleted: false };

    // Apply filters
    if (status && status !== "all") {
      filter.status = status;
    }
    if (paymentStatus && paymentStatus !== "all") {
      filter.paymentStatus = paymentStatus;
    }
    if (search) {
      filter.$or = [
        { code: { $regex: search, $options: "i" } },
        { "items.productTitle": { $regex: search, $options: "i" } },
        { buyerName: { $regex: search, $options: "i" } },
      ];
    }
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) {
        filter.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    // Fetch all matching orders for export
    const orders = await OrderModel.find(filter)
      .populate("buyerId", "email mobile")
      .populate("items.artisanId", "firstName lastName")
      .sort({ createdAt: -1 })
      .lean();

    // Create CSV header
    let csvContent =
      "Order Code,Date,Buyer Name,Buyer Email,Buyer Phone,Status,Payment Status,Total (BDT),Items Count,Products,Artisans\n";

    // Format orders into CSV rows
    for (const order of orders as any[]) {
      const code = `"${order.code}"`;
      const date = `"${new Date(order.createdAt).toLocaleString()}"`;
      const buyerName = `"${(order.buyerName || "").replace(/"/g, '""')}"`;
      const buyerEmail = `"${(order.buyerId?.email || "").replace(/"/g, '""')}"`;
      const buyerPhone = `"${order.buyerPhone || order.buyerId?.mobile || ""}"`;
      const orderStatus = `"${order.status}"`;
      const payment = `"${order.paymentStatus}"`;
      const total = order.totals?.grandTotal?.amount || 0;

      const itemsCount = order.items?.length || 0;

      // Combine product titles
      const products = `"${(order.items || [])
        .map((item: any) => `${item.productTitle} (x${item.quantity})`)
        .join("; ")
        .replace(/"/g, '""')}"`;

      // Combine artisan names
      const artisanNames = [
        ...new Set(
          (order.items || []).map((item: any) =>
            item.artisanId
              ? `${item.artisanId.firstName} ${item.artisanId.lastName}`
              : "Unknown",
          ),
        ),
      ];
      const artisans = `"${artisanNames.join("; ").replace(/"/g, '""')}"`;

      csvContent += `${code},${date},${buyerName},${buyerEmail},${buyerPhone},${orderStatus},${payment},${total},${itemsCount},${products},${artisans}\n`;
    }

    const dateStr = new Date().toISOString().split("T")[0];
    const fileName = `karigorhaat_orders_export_${dateStr}.csv`;

    return new Response(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${fileName}"`,
      },
    });
  } catch (error: any) {
    console.error("Admin order export error:", error);
    return errorResponse(error.message || "Failed to generate export", 500);
  }
}
