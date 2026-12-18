// components/artisan/WorksList.tsx
"use client";

import { useState } from "react";
import Image from "next/image";
import { GripVertical, Eye, EyeOff, Edit, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";

interface WorksListProps {
    works: any[];
    onReorder: (works: any[]) => void;
    onDelete: () => void;
    onEdit: (work: any) => void;
}

export default function WorksList({ works, onReorder, onDelete, onEdit }: WorksListProps) {
    const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
    const [deleteWorkId, setDeleteWorkId] = useState<string | null>(null);
    const [deleting, setDeleting] = useState(false);

    const handleDragStart = (index: number) => {
        setDraggedIndex(index);
    };

    const handleDragOver = (e: React.DragEvent, index: number) => {
        e.preventDefault();

        if (draggedIndex === null || draggedIndex === index) return;

        const newWorks = [...works];
        const draggedWork = newWorks[draggedIndex];

        newWorks.splice(draggedIndex, 1);
        newWorks.splice(index, 0, draggedWork);

        onReorder(newWorks);
        setDraggedIndex(index);
    };

    const handleDragEnd = async () => {
        if (draggedIndex !== null) {
            // Save new order to backend
            try {
                const workIds = works.map(w => w._id);
                await fetch("/api/portfolio/works/reorder", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ workIds }),
                });
            } catch (error) {
                console.error("Failed to save order:", error);
            }
        }
        setDraggedIndex(null);
    };

    const handleDelete = async () => {
        if (!deleteWorkId) return;

        setDeleting(true);
        try {
            const res = await fetch(`/api/portfolio/works/${deleteWorkId}`, {
                method: "DELETE",
            });

            if (res.ok) {
                onDelete();
                setDeleteWorkId(null);
            }
        } catch (error) {
            console.error("Failed to delete work:", error);
        } finally {
            setDeleting(false);
        }
    };

    const togglePublish = async (workId: string, isPublished: boolean) => {
        try {
            await fetch(`/api/portfolio/works/${workId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ isPublished: !isPublished }),
            });

            onReorder(
                works.map(w =>
                    w._id === workId ? { ...w, isPublished: !isPublished } : w
                )
            );
        } catch (error) {
            console.error("Failed to toggle publish:", error);
        }
    };

    return (
        <div className="space-y-3">
            {works.map((work, index) => (
                <div
                    key={work._id}
                    draggable
                    onDragStart={() => handleDragStart(index)}
                    onDragOver={(e) => handleDragOver(e, index)}
                    onDragEnd={handleDragEnd}
                    className={`bg-card border border-border rounded-xl p-4 flex items-center gap-4 cursor-move hover:shadow-lg transition-all ${draggedIndex === index ? "opacity-50 scale-95" : ""
                        }`}
                >
                    {/* Drag Handle */}
                    <div className="cursor-grab active:cursor-grabbing p-1 hover:bg-muted rounded transition-colors">
                        <GripVertical className="w-5 h-5 text-muted-foreground" />
                    </div>

                    <div className="relative w-24 h-24 rounded-lg overflow-hidden shrink-0 border border-border">
                        <Image
                            src={work.images[0]?.thumbnailUrl || work.images[0]?.url}
                            alt={work.title?.en || "Work"}
                            fill
                            className="object-cover hover:scale-105 transition-transform"
                            unoptimized
                        />
                    </div>

                    {/* Info */}
                    <div className="grow min-w-0">
                        <h3 className="font-bold text-foreground text-lg truncate">
                            {work.title?.en}
                        </h3>
                        <div className="flex items-center gap-2 mt-1">
                            {work.category && (
                                <Badge variant="secondary" className="text-xs bg-muted text-foreground border-border">
                                    {work.category}
                                </Badge>
                            )}
                            <span className="text-xs text-muted-foreground font-medium">
                                {work.images.length} {work.images.length === 1 ? "image" : "images"}
                            </span>
                        </div>
                    </div>

                    {/* Status */}
                    <div>
                        {work.isPublished ? (
                            <Badge variant="default" className="bg-emerald-600 hover:bg-emerald-700 text-white">
                                Published
                            </Badge>
                        ) : (
                            <Badge variant="secondary" className="bg-muted text-muted-foreground border-border">Draft</Badge>
                        )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => togglePublish(work._id, work.isPublished)}
                            title={work.isPublished ? "Unpublish" : "Publish"}
                        >
                            {work.isPublished ? (
                                <EyeOff className="w-4 h-4" />
                            ) : (
                                <Eye className="w-4 h-4" />
                            )}
                        </Button>

                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => onEdit(work)}
                            title="Edit"
                        >
                            <Edit className="w-4 h-4" />
                        </Button>

                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setDeleteWorkId(work._id)}
                        >
                            <Trash2 className="w-4 h-4 text-red-600" />
                        </Button>
                    </div>
                </div>
            ))}

            {/* Delete Confirmation */}
            <AlertDialog open={!!deleteWorkId} onOpenChange={() => setDeleteWorkId(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Work?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will permanently delete this work and all its images. This action
                            cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDelete}
                            disabled={deleting}
                            className="bg-red-600 hover:bg-red-700"
                        >
                            {deleting ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Deleting...
                                </>
                            ) : (
                                "Delete"
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}