"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import type { Address } from "@/model/shared";

interface Division { id: string; name: string; bn_name: string; }
interface District { id: string; division_id: string; name: string; bn_name: string; }
interface Upazila { id: string; district_id: string; name: string; bn_name: string; }
interface DhakaCityArea { division_id: string; district_id: string; city_corporation: string; name: string; bn_name: string; }
interface PostCode { division_id: string; district_id: string; upazila: string; postOffice: string; postCode: string; }

interface AddressFormProps {
    addresses: Address[];
    onChange: (addresses: Address[]) => void;
}

export default function AddressForm({ addresses, onChange }: AddressFormProps) {
    const [divisions, setDivisions] = useState<Division[]>([]);
    const [allDistricts, setAllDistricts] = useState<District[]>([]);
    const [allUpazilas, setAllUpazilas] = useState<Upazila[]>([]);
    const [dhakaCityAreas, setDhakaCityAreas] = useState<DhakaCityArea[]>([]);
    const [allPostcodes, setAllPostcodes] = useState<PostCode[]>([]);

    // Track selected division per address
    const [selectedDivisions, setSelectedDivisions] = useState<Record<number, string>>({});

    useEffect(() => {
        fetch("/bd-geo/bd-divisions.json").then(r => r.json()).then(d => setDivisions(d.divisions || [])).catch(() => {});
        fetch("/bd-geo/bd-districts.json").then(r => r.json()).then(d => setAllDistricts(d.districts || [])).catch(() => {});
        fetch("/bd-geo/bd-upazilas.json").then(r => r.json()).then(d => setAllUpazilas(d.upazilas || [])).catch(() => {});
        fetch("/bd-geo/dhaka-city.json").then(r => r.json()).then(d => setDhakaCityAreas(d.dhaka || [])).catch(() => {});
        fetch("/bd-geo/bd-postcodes.json").then(r => r.json()).then(d => setAllPostcodes(d.postcodes || [])).catch(() => {});
    }, []);

    // Auto-detect division from existing district
    useEffect(() => {
        if (allDistricts.length === 0) return;
        const updatedDivisions: Record<number, string> = {};
        addresses.forEach((addr, i) => {
            if (addr.district) {
                const d = allDistricts.find(d => d.name === addr.district);
                if (d) updatedDivisions[i] = d.division_id;
            }
        });
        if (Object.keys(updatedDivisions).length > 0) {
            setSelectedDivisions(prev => ({ ...prev, ...updatedDivisions }));
        }
    }, [allDistricts, addresses.length]);

    const getDistrictsForDivision = useCallback((divisionId: string) =>
        allDistricts.filter(d => d.division_id === divisionId),
    [allDistricts]);

    const getUpazilasForDistrict = useCallback((districtId: string) =>
        allUpazilas.filter(u => u.district_id === districtId),
    [allUpazilas]);

    const isDhaka = (districtName: string) => districtName === "Dhaka";

    // Get unique Dhaka City areas sorted alphabetically
    const getUniqueDhakaAreas = useCallback(() =>
        Array.from(new Map(dhakaCityAreas.map(a => [a.name, a])).values())
            .sort((a, b) => a.name.localeCompare(b.name)),
    [dhakaCityAreas]);

    // Get postal codes for a given district and upazila/area
    const getPostalCode = useCallback((districtId: string, upazilaOrArea: string): string => {
        if (!upazilaOrArea || !districtId) return "";
        const match = allPostcodes.find(
            p => p.district_id === districtId &&
                 p.upazila.toLowerCase() === upazilaOrArea.toLowerCase()
        );
        if (match) return match.postCode;
        // Try partial match on post office name
        const partial = allPostcodes.find(
            p => p.district_id === districtId &&
                 p.postOffice.toLowerCase() === upazilaOrArea.toLowerCase()
        );
        return partial?.postCode || "";
    }, [allPostcodes]);

    const handleAddAddress = () => {
        onChange([
            ...addresses,
            {
                label: "",
                line1: "",
                line2: "",
                city: "",
                district: "",
                postalCode: "",
                country: "Bangladesh",
            },
        ]);
    };

    const handleRemoveAddress = (index: number) => {
        onChange(addresses.filter((_, i) => i !== index));
        setSelectedDivisions(prev => {
            const next = { ...prev };
            delete next[index];
            return next;
        });
    };

    // Update a single address field — single field at a time to avoid stale state
    const updateAddressField = (index: number, updates: Partial<Address>) => {
        onChange(addresses.map((addr, i) =>
            i === index ? { ...addr, ...updates } : addr
        ));
    };

    const handleDivisionChange = (index: number, divisionId: string) => {
        setSelectedDivisions(prev => ({ ...prev, [index]: divisionId }));
        // Clear district, city, and postal code in one update
        updateAddressField(index, { district: "", city: "", postalCode: "" });
    };

    const handleDistrictChange = (index: number, districtName: string) => {
        // Clear city and postal code when district changes
        updateAddressField(index, { district: districtName, city: "", postalCode: "" });
    };

    const handleCityChange = (index: number, cityName: string, districtId: string) => {
        // Auto-fill postal code if available
        const autoPostal = getPostalCode(districtId, cityName);
        updateAddressField(index, {
            city: cityName,
            ...(autoPostal ? { postalCode: autoPostal } : {}),
        });
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <Label className="text-base font-semibold">Addresses</Label>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddAddress}
                >
                    <Plus className="mr-2 h-4 w-4" />
                    Add Address
                </Button>
            </div>

            {addresses.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground border-2 border-dashed border-border rounded-lg">
                    <p>No addresses added yet.</p>
                    <p className="text-sm mt-1">Click &quot;Add Address&quot; to get started.</p>
                </div>
            ) : (
                <div className="space-y-6">
                    {addresses.map((address, index) => {
                        const divisionId = selectedDivisions[index] || "";
                        const districtsForDiv = divisionId ? getDistrictsForDivision(divisionId) : [];
                        const selectedDistrict = allDistricts.find(d => d.name === address.district);
                        const showDhakaAreas = isDhaka(address.district);
                        const upazilas = selectedDistrict && !showDhakaAreas
                            ? getUpazilasForDistrict(selectedDistrict.id)
                            : [];
                        const uniqueDhakaAreas = showDhakaAreas ? getUniqueDhakaAreas() : [];

                        return (
                            <div
                                key={index}
                                className="border border-border rounded-lg p-4 space-y-4 relative bg-muted/30"
                            >
                                <div className="flex items-center justify-between mb-2">
                                    <h4 className="font-bold text-foreground">Address {index + 1}</h4>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => handleRemoveAddress(index)}
                                        className="text-red-500 hover:text-red-600 hover:bg-red-500/10"
                                    >
                                        <X className="h-4 w-4" />
                                    </Button>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <Label htmlFor={`label-${index}`}>
                                            Label (Optional)
                                        </Label>
                                        <Input
                                            id={`label-${index}`}
                                            placeholder="e.g., Home, Workshop"
                                            value={address.label || ""}
                                            onChange={(e) =>
                                                updateAddressField(index, { label: e.target.value })
                                            }
                                        />
                                    </div>

                                    <div>
                                        <Label htmlFor={`division-${index}`}>
                                            Division <span className="text-red-500">*</span>
                                        </Label>
                                        <Select
                                            value={divisionId}
                                            onValueChange={(value) => handleDivisionChange(index, value)}
                                        >
                                            <SelectTrigger id={`division-${index}`}>
                                                <SelectValue placeholder="Select division" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {divisions.map((div) => (
                                                    <SelectItem key={div.id} value={div.id}>
                                                        {div.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <Label htmlFor={`district-${index}`}>
                                            District <span className="text-red-500">*</span>
                                        </Label>
                                        <Select
                                            value={address.district || ""}
                                            onValueChange={(value) => handleDistrictChange(index, value)}
                                            disabled={!divisionId}
                                        >
                                            <SelectTrigger id={`district-${index}`}>
                                                <SelectValue placeholder={divisionId ? "Select district" : "Select division first"} />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {districtsForDiv.map((district) => (
                                                    <SelectItem key={district.id} value={district.name}>
                                                        {district.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div>
                                        <Label htmlFor={`city-${index}`}>
                                            {showDhakaAreas ? "Area" : "Upazila / Sub-district"} (Optional)
                                        </Label>
                                        {(showDhakaAreas && uniqueDhakaAreas.length > 0) ? (
                                            <Select
                                                value={address.city || ""}
                                                onValueChange={(value) =>
                                                    handleCityChange(index, value, selectedDistrict?.id || "")
                                                }
                                            >
                                                <SelectTrigger id={`city-${index}`}>
                                                    <SelectValue placeholder="Select area" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {uniqueDhakaAreas.map((area) => (
                                                        <SelectItem key={area.name} value={area.name}>
                                                            {area.name} ({area.city_corporation})
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        ) : upazilas.length > 0 ? (
                                            <Select
                                                value={address.city || ""}
                                                onValueChange={(value) =>
                                                    handleCityChange(index, value, selectedDistrict?.id || "")
                                                }
                                            >
                                                <SelectTrigger id={`city-${index}`}>
                                                    <SelectValue placeholder="Select upazila" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {upazilas.map((uz) => (
                                                        <SelectItem key={uz.id} value={uz.name}>
                                                            {uz.name}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        ) : (
                                            <Input
                                                id={`city-${index}`}
                                                placeholder="City / Area"
                                                value={address.city || ""}
                                                onChange={(e) =>
                                                    updateAddressField(index, { city: e.target.value })
                                                }
                                            />
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <Label htmlFor={`line1-${index}`}>
                                        Address Line 1 <span className="text-red-500">*</span>
                                    </Label>
                                    <Input
                                        id={`line1-${index}`}
                                        placeholder="Street address, P.O. Box, company name"
                                        value={address.line1}
                                        onChange={(e) =>
                                            updateAddressField(index, { line1: e.target.value })
                                        }
                                        required
                                    />
                                </div>

                                <div>
                                    <Label htmlFor={`line2-${index}`}>
                                        Address Line 2 (Optional)
                                    </Label>
                                    <Input
                                        id={`line2-${index}`}
                                        placeholder="Apartment, suite, unit, building, floor, etc."
                                        value={address.line2 || ""}
                                        onChange={(e) =>
                                            updateAddressField(index, { line2: e.target.value })
                                        }
                                    />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <Label htmlFor={`postalCode-${index}`}>
                                            Postal Code {address.postalCode ? "" : "(Optional)"}
                                        </Label>
                                        <Input
                                            id={`postalCode-${index}`}
                                            placeholder={address.postalCode ? "" : "Auto-filled or enter manually"}
                                            value={address.postalCode || ""}
                                            onChange={(e) =>
                                                updateAddressField(index, { postalCode: e.target.value })
                                            }
                                        />
                                        {address.postalCode && (
                                            <p className="text-xs text-muted-foreground mt-1 italic">
                                                Auto-filled — you can edit if needed
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <Label htmlFor={`country-${index}`}>Country</Label>
                                        <Input
                                            id={`country-${index}`}
                                            value={address.country}
                                            onChange={(e) =>
                                                updateAddressField(index, { country: e.target.value })
                                            }
                                            disabled
                                            className="bg-muted text-muted-foreground cursor-not-allowed"
                                        />
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
