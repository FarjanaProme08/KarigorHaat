
import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { PayoutModel } from "@/model/Payout";
import { UserModel } from "@/model/User";
import { requireRole, validateObjectId } from "@/lib/api-utils";

// GET /api/payouts/[id]/invoice - Generate payout invoice (Admin only)
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        await requireRole(request, ["ADMIN"]);
        await dbConnect();

        if (!validateObjectId(id)) {
            return NextResponse.json({ error: "Invalid payout ID" }, { status: 400 });
        }

        const payout = await PayoutModel.findById(id)
            .populate("artisanId", "firstName lastName email phone profile.avatar artisanMetadata.displayName artisanMetadata.bankDetails")
            .lean() as any;

        if (!payout) {
            return NextResponse.json({ error: "Payout not found" }, { status: 404 });
        }

        const artisan = payout.artisanId;
        const artisanName = artisan.artisanMetadata?.displayName ||
            `${artisan.firstName} ${artisan.lastName}`;

        const bankDetails = artisan.artisanMetadata?.bankDetails;
        const invoiceDate = payout.completedAt ? new Date(payout.completedAt) : new Date();
        const invoiceNumber = `PAY-${invoiceDate.getFullYear()}${String(invoiceDate.getMonth() + 1).padStart(2, "0")}${String(invoiceDate.getDate()).padStart(2, "0")}-${id.slice(-6).toUpperCase()}`;

        const ordersHtml = payout.orders.map((order: any) => `
            <tr>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">${order.orderCode}</td>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">${new Date(order.deliveredAt).toLocaleDateString()}</td>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right;">৳${order.orderTotal.amount.toLocaleString()}</td>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right; color: #dc2626;">-৳${order.platformFee.amount.toLocaleString()}</td>
                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right; font-weight: 600; color: #059669;">৳${order.artisanEarning.amount.toLocaleString()}</td>
            </tr>
        `).join("");

        const html = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Payout Invoice - ${invoiceNumber}</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #374151; line-height: 1.6; }
        .invoice { max-width: 800px; margin: 0 auto; padding: 40px; }
        .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 40px; border-bottom: 2px solid #4f46e5; padding-bottom: 20px; }
        .logo { display: flex; align-items: center; gap: 12px; }
        .logo img { height: 50px; }
        .logo-text { font-size: 24px; font-weight: 700; color: #4f46e5; }
        .invoice-info { text-align: right; }
        .invoice-number { font-size: 20px; font-weight: 700; color: #1f2937; }
        .invoice-date { color: #6b7280; margin-top: 4px; }
        .status-badge { display: inline-block; padding: 4px 12px; border-radius: 9999px; font-size: 12px; font-weight: 600; margin-top: 8px; }
        .status-completed { background: #dcfce7; color: #166534; }
        .status-processing { background: #e9d5ff; color: #7c3aed; }
        .status-pending { background: #fef3c7; color: #92400e; }
        .parties { display: flex; justify-content: space-between; margin-bottom: 40px; }
        .party { flex: 1; }
        .party-title { font-size: 12px; text-transform: uppercase; color: #6b7280; margin-bottom: 8px; font-weight: 600; }
        .party-name { font-size: 18px; font-weight: 600; color: #1f2937; }
        .party-details { color: #6b7280; font-size: 14px; margin-top: 4px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
        th { background: #f3f4f6; padding: 12px; text-align: left; font-weight: 600; color: #374151; }
        th:nth-child(3), th:nth-child(4), th:nth-child(5) { text-align: right; }
        .totals { margin-left: auto; width: 300px; }
        .total-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb; }
        .total-row.final { border-bottom: 2px solid #8b5cf6; font-weight: 700; font-size: 18px; }
        .total-label { color: #6b7280; }
        .total-value { color: #1f2937; }
        .total-value.earnings { color: #059669; }
        .total-value.fee { color: #dc2626; }
        .bank-details { background: #f9fafb; padding: 20px; border-radius: 8px; margin-top: 30px; }
        .bank-title { font-weight: 600; color: #374151; margin-bottom: 12px; }
        .bank-row { display: flex; justify-content: space-between; padding: 4px 0; font-size: 14px; }
        .transaction-ref { background: #ede9fe; padding: 16px; border-radius: 8px; margin-top: 20px; }
        .transaction-label { font-size: 12px; text-transform: uppercase; color: #7c3aed; font-weight: 600; }
        .transaction-value { font-size: 18px; font-weight: 700; color: #5b21b6; margin-top: 4px; }
        .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e7eb; text-align: center; color: #6b7280; font-size: 12px; }
        .notes { background: #fef3c7; padding: 16px; border-radius: 8px; margin-top: 20px; font-size: 14px; }
        .notes-title { font-weight: 600; color: #92400e; margin-bottom: 8px; }
        .notes-content { color: #78350f; }
        @media print { .invoice { padding: 20px; } }
    </style>
</head>
<body>
    <div class="invoice">
        <div class="header">
            <div class="logo">
                <div class="logo-text">Karigor<span style="color: #ea580c;">Haat</span></div>
            </div>
            <div class="invoice-info">
                <div class="invoice-number">${invoiceNumber}</div>
                <div class="invoice-date">${invoiceDate.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</div>
                <span class="status-badge ${payout.status === "COMPLETED" ? "status-completed" : payout.status === "PROCESSING" ? "status-processing" : "status-pending"}">
                    ${payout.status}
                </span>
            </div>
        </div>

        <div class="parties">
            <div class="party">
                <div class="party-title">From</div>
                <div class="party-name">KarigorHaat Ltd.</div>
                <div class="party-details">
                    BRAC University<br>
                    Kha 224 Pragati Sarani<br>
                    Merul Badda, Dhaka 1212<br>
                    Bangladesh
                </div>
            </div>
            <div class="party" style="text-align: right;">
                <div class="party-title">Payee (Artisan)</div>
                <div class="party-name">${artisanName}</div>
                <div class="party-details">
                    ${artisan.email || ""}<br>
                    ${artisan.phone || ""}
                </div>
            </div>
        </div>

        <h3 style="margin-bottom: 16px; color: #374151;">Order Earnings Breakdown</h3>
        <table>
            <thead>
                <tr>
                    <th>Order Code</th>
                    <th>Delivered</th>
                    <th>Order Total</th>
                    <th>Platform Fee</th>
                    <th>Net Earning</th>
                </tr>
            </thead>
            <tbody>
                ${ordersHtml}
            </tbody>
        </table>

        <div class="totals">
            <div class="total-row">
                <span class="total-label">Total Earnings</span>
                <span class="total-value">৳${payout.totalEarnings.amount.toLocaleString()}</span>
            </div>
            <div class="total-row">
                <span class="total-label">Platform Fee (10%)</span>
                <span class="total-value fee">-৳${payout.totalPlatformFee.amount.toLocaleString()}</span>
            </div>
            <div class="total-row final">
                <span class="total-label">Net Payout</span>
                <span class="total-value earnings">৳${payout.netAmount.amount.toLocaleString()}</span>
            </div>
        </div>

        ${bankDetails ? `
        <div class="bank-details">
            <div class="bank-title">Bank Details</div>
            ${bankDetails.bankName ? `<div class="bank-row"><span>Bank Name:</span><span>${bankDetails.bankName}</span></div>` : ""}
            ${bankDetails.accountNumber ? `<div class="bank-row"><span>Account Number:</span><span>${bankDetails.accountNumber}</span></div>` : ""}
            ${bankDetails.branchName ? `<div class="bank-row"><span>Branch:</span><span>${bankDetails.branchName}</span></div>` : ""}
            ${bankDetails.routingNumber ? `<div class="bank-row"><span>Routing Number:</span><span>${bankDetails.routingNumber}</span></div>` : ""}
        </div>
        ` : ""}

        ${payout.transactionRef ? `
        <div class="transaction-ref">
            <div class="transaction-label">Transaction Reference</div>
            <div class="transaction-value">${payout.transactionRef}</div>
        </div>
        ` : ""}

        ${payout.adminNote ? `
        <div class="notes">
            <div class="notes-title">Admin Notes</div>
            <div class="notes-content">${payout.adminNote}</div>
        </div>
        ` : ""}

        <div class="footer">
            <p><strong>KarigorHaat Ltd.</strong> - Multi-Vendor Handicraft & Custom Order Marketplace</p>
            <p>BRAC University, Kha 224 Pragati Sarani, Merul Badda, Dhaka 1212, Bangladesh</p>
            <p style="margin-top: 10px;">Payout ID: ${id}</p>
        </div>
    </div>
</body>
</html>
        `;

        return new NextResponse(html, {
            headers: {
                "Content-Type": "text/html; charset=utf-8",
            },
        });
    } catch (error: any) {
        console.error("Payout invoice error:", error);
        return NextResponse.json(
            { error: error.message || "Failed to generate invoice" },
            { status: 500 }
        );
    }
}
