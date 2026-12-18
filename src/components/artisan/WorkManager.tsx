// components/artisan/WorkManager.tsx
"use client";

import { useState, useEffect } from "react";
import { Plus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import AddWorkForm from "@/components/artisan/AddWorkForm";
import EditWorkForm from "@/components/artisan/EditWorkForm";
import WorksList from "@/components/artisan/WorksList";

interface WorkManagerProps {
    portfolio: any;
    onUpdate: () => void;
}

export default function WorkManager({ portfolio, onUpdate }: WorkManagerProps) {
    const [works, setWorks] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [showAddForm, setShowAddForm] = useState(false);
    const [editingWork, setEditingWork] = useState<any>(null);
    const [showEditForm, setShowEditForm] = useState(false);

    useEffect(() => {
        fetchWorks();
    }, []);

    const fetchWorks = async () => {
        try {
            const res = await fetch("/api/portfolio/works");
            const data = await res.json();

            if (data.success) {
                setWorks(data.data.items);
            }
        } catch (error) {
            console.error("Failed to fetch works:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleWorkAdded = () => {
        setShowAddForm(false);
        fetchWorks();
        onUpdate();
    };

    const handleWorkDeleted = () => {
        fetchWorks();
        onUpdate();
    };

    const handleEdit = (work: any) => {
        setEditingWork(work);
        setShowEditForm(true);
    };

    const handleWorkEdited = () => {
        setShowEditForm(false);
        setEditingWork(null);
        fetchWorks();
        onUpdate();
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-amber-600" />
            </div>
        );
    }

    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h2 className="text-2xl font-bold text-foreground">My Works</h2>
                    <p className="text-muted-foreground mt-1">{works.length} total works</p>
                </div>
                <Button onClick={() => setShowAddForm(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add New Work
                </Button>
            </div>

            {works.length === 0 ? (
                <div className="text-center py-16 bg-card rounded-xl border border-border shadow-sm">
                    <p className="text-muted-foreground font-medium mb-6">No works yet. Add your first work!</p>
                    <Button onClick={() => setShowAddForm(true)} className="bg-amber-600 hover:bg-amber-700 text-white">
                        <Plus className="w-4 h-4 mr-2" />
                        Add Work
                    </Button>
                </div>
            ) : (
                <WorksList
                    works={works}
                    onReorder={setWorks}
                    onDelete={handleWorkDeleted}
                    onEdit={handleEdit}
                />
            )}

            {/* Add Work Dialog */}
            <Dialog open={showAddForm} onOpenChange={setShowAddForm}>
                <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Add New Work</DialogTitle>
                    </DialogHeader>
                    <AddWorkForm
                        onSuccess={handleWorkAdded}
                        onCancel={() => setShowAddForm(false)}
                    />
                </DialogContent>
            </Dialog>

            {/* Edit Work Dialog */}
            <Dialog open={showEditForm} onOpenChange={setShowEditForm}>
                <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Edit Work</DialogTitle>
                    </DialogHeader>
                    {editingWork && (
                        <EditWorkForm
                            work={editingWork}
                            onSuccess={handleWorkEdited}
                            onCancel={() => {
                                setShowEditForm(false);
                                setEditingWork(null);
                            }}
                        />
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}