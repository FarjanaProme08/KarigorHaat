import { DollarSign, Calendar, FileText } from "lucide-react";

interface QuoteCardProps {
  proposal: {
    _id?: string;
    price: {
      amount: number;
      currency: string;
    };
    estimatedDeliveryAt?: Date | string;
    message?: string;
    status: "PENDING" | "ACCEPTED" | "REJECTED" | "EXPIRED";
    createdAt?: Date | string;
  };
  artisan?: {
    _id: string;
    name: string;
    avatar?: { url: string };
  };
  onAccept?: () => void;
  onReject?: () => void;
  userRole?: "BUYER" | "ARTISAN";
}

export default function QuoteCard({
  proposal,
  artisan,
  onAccept,
  onReject,
  userRole,
}: QuoteCardProps) {
  const isBuyer = userRole === "BUYER";
  const isPending = proposal.status === "PENDING";

  const formatDelivery = (date?: Date | string) => {
    if (!date) return "To be discussed";
    const d = new Date(date);
    const weeks = Math.ceil(
      (d.getTime() - Date.now()) / (1000 * 60 * 60 * 24 * 7)
    );
    return weeks > 0 ? `${weeks} week${weeks > 1 ? "s" : ""}` : "ASAP";
  };

  const statusColors = {
    PENDING: "bg-yellow-100 text-yellow-800 border-yellow-200",
    ACCEPTED: "bg-green-100 text-green-800 border-green-200",
    REJECTED: "bg-red-100 text-red-800 border-red-200",
    EXPIRED: "bg-gray-100 text-gray-800 border-gray-200",
  };

  return (
    <div className="border-2 border-emerald-200 bg-emerald-50 rounded-lg p-4 my-4">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center">
            <DollarSign className="h-4 w-4 text-white" />
          </div>
          <div>
            <h4 className="font-semibold text-gray-900">Quote Proposal</h4>
            {proposal.createdAt && (
              <p className="text-xs text-gray-500">
                Sent {new Date(proposal.createdAt).toLocaleDateString()}
              </p>
            )}
          </div>
        </div>
        <span
          className={`px-3 py-1 rounded-full text-xs font-medium border ${
            statusColors[proposal.status]
          }`}
        >
          {proposal.status}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="bg-white rounded-lg p-3">
          <p className="text-sm text-gray-600 mb-1">Price Offered</p>
          <p className="text-2xl font-bold text-emerald-600">
            ৳{proposal.price.amount.toLocaleString()}
          </p>
        </div>

        <div className="bg-white rounded-lg p-3">
          <p className="text-sm text-gray-600 mb-1 flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            Estimated Delivery
          </p>
          <p className="text-lg font-semibold text-gray-900">
            {formatDelivery(proposal.estimatedDeliveryAt)}
          </p>
        </div>
      </div>

      {proposal.message && (
        <div className="bg-white rounded-lg p-3 mb-4">
          <p className="text-sm text-gray-600 mb-1 flex items-center gap-1">
            <FileText className="h-3 w-3" />
            Artisan Notes
          </p>
          <p className="text-sm text-gray-700 whitespace-pre-wrap">
            {proposal.message}
          </p>
        </div>
      )}

      {isBuyer && isPending && (
        <div className="flex gap-2">
          <button
            onClick={onAccept}
            className="flex-1 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-colors"
          >
            Accept Quote
          </button>
          <button
            onClick={onReject}
            className="px-4 py-2 border border-gray-300 hover:bg-gray-50 text-gray-700 font-medium rounded-lg transition-colors"
          >
            Reject
          </button>
        </div>
      )}

      {!isBuyer && isPending && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2">
          <p className="text-sm text-blue-800">
            Waiting for buyer's response...
          </p>
        </div>
      )}
    </div>
  );
}
