"use client";

import { Check, Clock, Loader2, Paintbrush, Package, CheckCircle2 } from "lucide-react";

export type ProductionStage = "DESIGN_REVIEW" | "DESIGN_APPROVED" | "IN_PRODUCTION" | "COMPLETED";

interface MilestoneTrackerProps {
    currentStage?: ProductionStage;
    stageHistory?: { stage: string; updatedAt: string; note?: string }[];
    userRole: "BUYER" | "ARTISAN";
    onUpdateStage?: (stage: ProductionStage) => void;
    isUpdating?: boolean;
}

const STAGES: { key: ProductionStage; label: string; icon: any; description: string }[] = [
    {
        key: "DESIGN_REVIEW",
        label: "Design Review",
        icon: Paintbrush,
        description: "Buyer reviewing design"
    },
    {
        key: "DESIGN_APPROVED",
        label: "Design Approved",
        icon: Check,
        description: "Ready for production"
    },
    {
        key: "IN_PRODUCTION",
        label: "In Production",
        icon: Package,
        description: "Artisan working"
    },
    {
        key: "COMPLETED",
        label: "Completed",
        icon: CheckCircle2,
        description: "Ready for checkout"
    },
];

export default function MilestoneTracker({
    currentStage,
    stageHistory = [],
    userRole,
    onUpdateStage,
    isUpdating = false,
}: MilestoneTrackerProps) {
    const currentIndex = currentStage
        ? STAGES.findIndex(s => s.key === currentStage)
        : -1;

    const getNextAction = (): { stage: ProductionStage; label: string } | null => {
        if (!currentStage) return null;

        // Buyer can approve design
        if (currentStage === "DESIGN_REVIEW" && userRole === "BUYER") {
            return { stage: "DESIGN_APPROVED", label: "Approve Design" };
        }

        // Artisan can start production or mark completed
        if (userRole === "ARTISAN") {
            if (currentStage === "DESIGN_APPROVED") {
                return { stage: "IN_PRODUCTION", label: "Start Production" };
            }
            if (currentStage === "IN_PRODUCTION") {
                return { stage: "COMPLETED", label: "Mark Completed" };
            }
        }

        return null;
    };

    const nextAction = getNextAction();

    return (
        <div className="bg-white rounded-lg border border-gray-200 p-4">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">Production Progress</h3>

            {/* Progress Bar */}
            <div className="relative mb-6">
                <div className="flex justify-between">
                    {STAGES.map((stage, index) => {
                        const isCompleted = index < currentIndex;
                        const isCurrent = index === currentIndex;
                        const isPending = index > currentIndex;
                        const Icon = stage.icon;

                        return (
                            <div key={stage.key} className="flex flex-col items-center flex-1">
                                {/* Line before */}
                                {index > 0 && (
                                    <div
                                        className={`absolute top-4 h-0.5 -translate-y-1/2 ${isCompleted || isCurrent ? "bg-emerald-500" : "bg-gray-200"
                                            }`}
                                        style={{
                                            left: `${(index - 1) * 25 + 12.5}%`,
                                            width: "25%",
                                        }}
                                    />
                                )}

                                {/* Icon */}
                                <div
                                    className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center ${isCompleted
                                        ? "bg-emerald-500 text-white"
                                        : isCurrent
                                            ? "bg-emerald-100 text-emerald-600 ring-2 ring-emerald-500"
                                            : "bg-gray-100 text-gray-400"
                                        }`}
                                >
                                    {isCompleted ? (
                                        <Check className="h-4 w-4" />
                                    ) : isCurrent ? (
                                        <Clock className="h-4 w-4" />
                                    ) : (
                                        <Icon className="h-4 w-4" />
                                    )}
                                </div>

                                {/* Label */}
                                <span
                                    className={`mt-1 text-[10px] leading-tight font-medium text-center max-w-[60px] ${isCurrent ? "text-emerald-600" : isCompleted ? "text-gray-700" : "text-gray-400"
                                        }`}
                                >
                                    {stage.label}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Current Status */}
            {currentStage && (
                <div className="bg-gray-50 rounded-lg p-4 mb-4">
                    <p className="text-sm text-gray-600">
                        <span className="font-medium">Current Stage:</span>{" "}
                        <span className="text-emerald-600 font-semibold">
                            {STAGES.find(s => s.key === currentStage)?.label}
                        </span>
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                        {STAGES.find(s => s.key === currentStage)?.description}
                    </p>
                </div>
            )}

            {/* Action Button */}
            {nextAction && onUpdateStage && (
                <button
                    onClick={() => onUpdateStage(nextAction.stage)}
                    disabled={isUpdating}
                    className={`w-full py-3 px-4 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors ${userRole === "BUYER"
                        ? "bg-blue-600 text-white hover:bg-blue-700 disabled:bg-blue-300"
                        : "bg-emerald-600 text-white hover:bg-emerald-700 disabled:bg-emerald-300"
                        }`}
                >
                    {isUpdating ? (
                        <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Updating...
                        </>
                    ) : (
                        nextAction.label
                    )}
                </button>
            )}

            {/* Waiting Message */}
            {!nextAction && currentStage && currentStage !== "COMPLETED" && (
                <div className="text-center py-3 px-4 bg-amber-50 rounded-lg">
                    <p className="text-sm text-amber-700">
                        {currentStage === "DESIGN_REVIEW" && userRole === "ARTISAN" &&
                            "Waiting for buyer to approve design..."}
                        {currentStage === "DESIGN_APPROVED" && userRole === "BUYER" &&
                            "Artisan will start production soon..."}
                        {currentStage === "IN_PRODUCTION" && userRole === "BUYER" &&
                            "Artisan is working on your order..."}
                    </p>
                </div>
            )}

            {/* History */}
            {stageHistory.length > 0 && (
                <div className="mt-6 pt-6 border-t border-gray-100">
                    <h4 className="text-sm font-medium text-gray-700 mb-3">Stage History</h4>
                    <div className="space-y-2">
                        {stageHistory.map((entry, i) => (
                            <div key={i} className="flex items-center gap-2 text-xs text-gray-500">
                                <Check className="h-3 w-3 text-emerald-500" />
                                <span className="font-medium text-gray-700">
                                    {STAGES.find(s => s.key === entry.stage)?.label || entry.stage}
                                </span>
                                <span>•</span>
                                <span>{new Date(entry.updatedAt).toLocaleDateString()}</span>
                                {entry.note && <span className="text-gray-400">- {entry.note}</span>}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
