"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { X, Clock, Calendar } from "lucide-react";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { CRAFT_CATEGORIES } from "@/lib/constants";
import { useState, useEffect } from "react";

type AvailabilityStatus = "AVAILABLE" | "UNAVAILABLE" | "AVAILABLE_SOON";

interface ArtisanMetadataFormProps {
    displayName: string;
    headline: string;
    craftsmanshipCategories: string[];
    craftsmanshipSubCategories?: string[];
    yearsOfExperience: number;
    isCustomOrderAvailable: boolean;
    customOrderMinBudget?: { amount: number; currency: string };
    availabilityStatus: AvailabilityStatus;
    availableFrom?: string;
    onDisplayNameChange: (value: string) => void;
    onHeadlineChange: (value: string) => void;
    onCategoriesChange: (categories: string[]) => void;
    onSubCategoriesChange?: (subCategories: string[]) => void;
    onExperienceChange: (years: number) => void;
    onCustomOrderToggle: (enabled: boolean) => void;
    onMinBudgetChange: (budget: { amount: number; currency: string }) => void;
    onAvailabilityStatusChange: (status: AvailabilityStatus) => void;
    onAvailableFromChange: (date: string) => void;
}

export default function ArtisanMetadataForm({
    displayName,
    headline,
    craftsmanshipCategories,
    craftsmanshipSubCategories = [],
    yearsOfExperience,
    isCustomOrderAvailable,
    customOrderMinBudget,
    availabilityStatus,
    availableFrom,
    onDisplayNameChange,
    onHeadlineChange,
    onCategoriesChange,
    onSubCategoriesChange,
    onExperienceChange,
    onCustomOrderToggle,
    onMinBudgetChange,
    onAvailabilityStatusChange,
    onAvailableFromChange,
}: ArtisanMetadataFormProps) {
    // Dynamic category data from DB
    const [dbCategories, setDbCategories] = useState<{_id: string; name: string; slug: string}[]>([]);
    const [dbSubCategories, setDbSubCategories] = useState<{_id: string; name: string; slug: string}[]>([]);

    useEffect(() => {
      fetch("/api/categories?type=ARTISAN&parentId=root")
        .then(r => r.json())
        .then(d => setDbCategories(d.categories || []))
        .catch(() => {});
    }, []);

    // Load subcategories when any category is selected
    useEffect(() => {
      if (craftsmanshipCategories.length === 0) { setDbSubCategories([]); return; }
      const lastAdded = craftsmanshipCategories[craftsmanshipCategories.length - 1];
      const parent = dbCategories.find(c => c.slug === lastAdded || c.name === lastAdded);
      if (!parent) { setDbSubCategories([]); return; }
      fetch(`/api/categories?type=ARTISAN&parentId=${parent._id}`)
        .then(r => r.json())
        .then(d => setDbSubCategories(d.categories || []))
        .catch(() => {});
    }, [craftsmanshipCategories, dbCategories]);

    const handleAddCategory = (category: string) => {
        if (!craftsmanshipCategories.includes(category)) {
            onCategoriesChange([...craftsmanshipCategories, category]);
        }
    };

    const handleRemoveCategory = (category: string) => {
        onCategoriesChange(craftsmanshipCategories.filter((c) => c !== category));
    };

    const handleToggleSubCategory = (slug: string) => {
        if (!onSubCategoriesChange) return;
        if (craftsmanshipSubCategories.includes(slug)) {
            onSubCategoriesChange(craftsmanshipSubCategories.filter(s => s !== slug));
        } else {
            onSubCategoriesChange([...craftsmanshipSubCategories, slug]);
        }
    };

    // Use DB categories if available, fall back to constants
    const allTopCategoryNames: string[] = dbCategories.length > 0
        ? dbCategories.map(c => c.name)
        : [...CRAFT_CATEGORIES];

    const availableCategories = allTopCategoryNames.filter(
        (cat) => !craftsmanshipCategories.includes(cat)
    );

    const getCategoryName = (nameOrSlug: string) => {
        const found = dbCategories.find(c => c.slug === nameOrSlug || c.name === nameOrSlug);
        return found?.name || nameOrSlug;
    };

    return (
        <div className="space-y-6">
            {/* Display Name */}
            <div>
                <Label htmlFor="displayName">
                    Public Display Name <span className="text-red-500">*</span>
                </Label>
                <Input
                    id="displayName"
                    value={displayName}
                    onChange={(e) => onDisplayNameChange(e.target.value)}
                    placeholder="How you want to be known publicly"
                    required
                />
                <p className="text-xs text-muted-foreground mt-1">
                    This name will be displayed on your public profile
                </p>
            </div>

            {/* Headline */}
            <div>
                <Label htmlFor="headline">Headline (Optional)</Label>
                <Textarea
                    id="headline"
                    value={headline}
                    onChange={(e) => onHeadlineChange(e.target.value)}
                    placeholder="e.g., Master Jamdani Weaver | 20+ Years Experience"
                    rows={2}
                    maxLength={200}
                />
                <p className="text-xs text-muted-foreground mt-1">
                    {headline.length}/200 characters
                </p>
            </div>

            {/* Craftsmanship Categories */}
            <div>
                <Label>
                    Craftsmanship Categories <span className="text-red-500">*</span>
                </Label>
                <div className="mt-2 space-y-3">
                    {/* Selected Categories */}
                    {craftsmanshipCategories.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                            {craftsmanshipCategories.map((category) => (
                                <Badge
                                    key={category}
                                    variant="outline"
                                    className="px-3 py-1 cursor-pointer hover:bg-muted bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20"
                                >
                                    {getCategoryName(category)}
                                    <X
                                        className="ml-2 h-3 w-3"
                                        onClick={() => handleRemoveCategory(category)}
                                    />
                                </Badge>
                            ))}
                        </div>
                    )}

                    {/* Add Category Selector */}
                    {availableCategories.length > 0 && (
                        <Select onValueChange={handleAddCategory} value="">
                            <SelectTrigger>
                                <SelectValue placeholder="Add a category..." />
                            </SelectTrigger>
                            <SelectContent>
                                {availableCategories.map((categoryName) => (
                                    <SelectItem key={categoryName} value={categoryName}>
                                        {categoryName}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    )}

                    {/* Subcategories — shown when parent selected and subcats available */}
                    {dbSubCategories.length > 0 && onSubCategoriesChange && (
                        <div className="border border-border rounded-lg p-3 space-y-2 bg-muted/30">
                            <p className="text-xs font-semibold text-muted-foreground">Specializations / Subcategories</p>
                            <div className="flex flex-wrap gap-2">
                                {dbSubCategories.map(sub => (
                                    <button
                                        key={sub._id}
                                        type="button"
                                        onClick={() => handleToggleSubCategory(sub.slug)}
                                        className={`px-3 py-1 text-xs rounded-full border transition-all ${
                                            craftsmanshipSubCategories.includes(sub.slug)
                                                ? "bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/10"
                                                : "border-border bg-background text-muted-foreground hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400"
                                        }`}
                                    >
                                        {sub.name}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {craftsmanshipCategories.length === 0 && (
                        <p className="text-sm text-muted-foreground italic">
                            Please select at least one category
                        </p>
                    )}
                </div>
            </div>

            {/* Years of Experience */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <Label htmlFor="yearsOfExperience">Years of Experience</Label>
                    <Input
                        id="yearsOfExperience"
                        type="number"
                        min="0"
                        max="100"
                        value={yearsOfExperience}
                        onChange={(e) =>
                            onExperienceChange(parseInt(e.target.value) || 0)
                        }
                    />
                </div>
            </div>

            {/* Availability Status Section */}
            <div className="border-t pt-6 space-y-4">
                <div className="flex items-center gap-2 mb-4">
                    <Clock className="h-5 w-5 text-amber-600" />
                    <h3 className="font-bold text-foreground">Availability Status</h3>
                </div>

                <div className="space-y-3">
                    {/* Available Now */}
                    <label className="flex items-center gap-3 p-3 border border-border rounded-xl cursor-pointer hover:bg-muted/50 transition-all">
                        <input
                            type="radio"
                            name="availabilityStatus"
                            value="AVAILABLE"
                            checked={availabilityStatus === "AVAILABLE"}
                            onChange={() => onAvailabilityStatusChange("AVAILABLE")}
                            className="w-4 h-4 text-emerald-600 cursor-pointer"
                        />
                        <div className="flex-1">
                            <span className="font-bold text-foreground">Available Now</span>
                            <p className="text-sm text-muted-foreground">You are currently available to take orders</p>
                        </div>
                        <span className="w-3 h-3 rounded-full bg-emerald-500 shadow-md shadow-emerald-500/20"></span>
                    </label>

                    {/* Unavailable */}
                    <label className="flex items-center gap-3 p-3 border border-border rounded-xl cursor-pointer hover:bg-muted/50 transition-all">
                        <input
                            type="radio"
                            name="availabilityStatus"
                            value="UNAVAILABLE"
                            checked={availabilityStatus === "UNAVAILABLE"}
                            onChange={() => onAvailabilityStatusChange("UNAVAILABLE")}
                            className="w-4 h-4 text-red-600 cursor-pointer"
                        />
                        <div className="flex-1">
                            <span className="font-bold text-foreground">Currently Unavailable</span>
                            <p className="text-sm text-muted-foreground">You are not accepting orders at this time</p>
                        </div>
                        <span className="w-3 h-3 rounded-full bg-red-500 shadow-md shadow-red-500/20"></span>
                    </label>

                    {/* Available Soon */}
                    <label className="flex items-center gap-3 p-3 border border-border rounded-xl cursor-pointer hover:bg-muted/50 transition-all">
                        <input
                            type="radio"
                            name="availabilityStatus"
                            value="AVAILABLE_SOON"
                            checked={availabilityStatus === "AVAILABLE_SOON"}
                            onChange={() => onAvailabilityStatusChange("AVAILABLE_SOON")}
                            className="w-4 h-4 text-amber-600 cursor-pointer"
                        />
                        <div className="flex-1">
                            <span className="font-bold text-foreground">Available Soon</span>
                            <p className="text-sm text-muted-foreground">Set a date when you will be available again</p>
                        </div>
                        <span className="w-3 h-3 rounded-full bg-amber-500 shadow-md shadow-amber-500/20"></span>
                    </label>

                    {/* Date Picker for Available Soon */}
                    {availabilityStatus === "AVAILABLE_SOON" && (
                        <div className="ml-7 mt-3">
                            <Label htmlFor="availableFrom" className="flex items-center gap-2 text-foreground font-medium">
                                <Calendar className="h-4 w-4 text-amber-600" />
                                Available From Date
                            </Label>
                             <Input
                                id="availableFrom"
                                type="date"
                                value={availableFrom || ""}
                                onChange={(e) => onAvailableFromChange(e.target.value)}
                                min={new Date().toISOString().split("T")[0]}
                                className="mt-2 max-w-xs bg-background border-border"
                            />
                        </div>
                    )}
                </div>
            </div>

            {/* Custom Orders Section */}
            <div className="border-t pt-6 space-y-4">
                <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                        <Label htmlFor="customOrders">Custom Order Availability</Label>
                        <p className="text-sm text-muted-foreground">
                            Allow customers to request custom work from you
                        </p>
                    </div>
                    <Switch
                        id="customOrders"
                        checked={isCustomOrderAvailable}
                        onCheckedChange={onCustomOrderToggle}
                    />
                </div>

                {isCustomOrderAvailable && (
                    <div>
                        <Label htmlFor="minBudget">Minimum Budget for Custom Orders</Label>
                        <div className="flex flex-col sm:flex-row gap-2 mt-2">
                            <Input
                                id="minBudget"
                                type="number"
                                min="0"
                                placeholder="Amount"
                                value={customOrderMinBudget?.amount || ""}
                                onChange={(e) =>
                                    onMinBudgetChange({
                                        amount: parseInt(e.target.value) || 0,
                                        currency: customOrderMinBudget?.currency || "BDT",
                                    })
                                }
                                className="flex-1 w-full"
                            />
                            <Select
                                value={customOrderMinBudget?.currency || "BDT"}
                                onValueChange={(currency) =>
                                    onMinBudgetChange({
                                        amount: customOrderMinBudget?.amount || 0,
                                        currency,
                                    })
                                }
                            >
                                <SelectTrigger className="w-full sm:w-24">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="BDT">BDT</SelectItem>
                                    <SelectItem value="USD">USD</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 italic">
                            Set the minimum project budget you're comfortable with
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
