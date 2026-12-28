"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useCartStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { BD_DISTRICTS, getShippingFee } from "@/lib/constants";
import {
  Loader2,
  ArrowLeft,
  Truck,
  CreditCard,
  Package,
  Wallet,
  Ticket,
  X,
  MapPin,
  AlertCircle,
} from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { resolveProductImage } from "@/lib/media";

type PaymentMethod = "COD" | "ONLINE";

interface SavedAddress {
  label?: string;
  line1: string;
  line2?: string;
  city?: string;
  district: string;
  postalCode?: string;
  country: string;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const { items, clearCart, getTotalPrice } = useCartStore();
  const [mounted, setMounted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD");
  const [profileLoading, setProfileLoading] = useState(true);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressIdx, setSelectedAddressIdx] = useState<string>("new");
  const [saveAddress, setSaveAddress] = useState(false);

  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    address: "",
    city: "",
    district: "",
  });

  // Validation errors
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Coupon state
  const [couponCode, setCouponCode] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [availableCoupons, setAvailableCoupons] = useState<any[]>([]);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount: number;
    message: string;
  } | null>(null);
  const [couponError, setCouponError] = useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

  // Fetch profile to auto-fill address and phone
  useEffect(() => {
    if (status === "authenticated") {
      fetchProfile();
    }
  }, [status]);

  const fetchProfile = async () => {
    try {
      setProfileLoading(true);
      const res = await fetch("/api/profile");
      const data = await res.json();
      if (res.ok && data.data) {
        const profile = data.data;
        // Auto-fill name
        setFormData((prev) => ({
          ...prev,
          fullName:
            `${profile.firstName || ""} ${profile.lastName || ""}`.trim() ||
            prev.fullName,
          phone: profile.mobile || prev.phone,
        }));
        // Save addresses for picker
        if (
          profile.profile?.addresses &&
          profile.profile.addresses.length > 0
        ) {
          setSavedAddresses(profile.profile.addresses);
          // Auto-select first address
          const addr = profile.profile.addresses[0];
          setSelectedAddressIdx("0");
          setFormData((prev) => ({
            ...prev,
            address: addr.line1 || "",
            city: addr.city || "",
            district: addr.district || "",
          }));
        }
      }
    } catch {
      // Silent fail — user can type manually
    } finally {
      setProfileLoading(false);
    }
  };

  useEffect(() => {
    if (mounted) {
      if (items.length === 0) {
        router.replace("/products");
      } else if (status === "unauthenticated") {
        toast.error("Please login to proceed with checkout");
        router.push("/login?callbackUrl=/checkout");
      } else if ((session?.user as any)?.role?.toUpperCase() === "ARTISAN") {
        toast.error("Artisans cannot access the checkout page. Please log in as a Buyer.");
        router.replace("/products");
      }
    }
  }, [mounted, items.length, status, router]);

  const total = getTotalPrice();
  const shippingFee = getShippingFee(formData.district, total);
  const discount = appliedCoupon?.discount || 0;
  const grandTotal = Math.max(0, total + shippingFee - discount);

  // Phone validation — Bangladesh format
  const validatePhone = (phone: string): boolean => {
    const cleaned = phone.trim().replace(/\s/g, "");
    return /^(\+?880|0)?1[3-9]\d{8}$/.test(cleaned);
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = "Full name is required";
    }
    if (!formData.phone.trim()) {
      newErrors.phone = "Phone number is required";
    } else if (!validatePhone(formData.phone)) {
      newErrors.phone = "Enter a valid Bangladesh phone number (01XXXXXXXXX)";
    }
    if (!formData.address.trim()) {
      newErrors.address = "Address is required";
    }
    if (!formData.district) {
      newErrors.district = "District is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const applyCoupon = async (overrideCode?: string) => {
    const codeToUse = (overrideCode ?? couponCode).trim();
    if (!codeToUse) return;
    if (overrideCode) setCouponCode(overrideCode);
    setCouponLoading(true);
    setCouponError("");
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: codeToUse,
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCouponError(data.error || "Invalid coupon");
        setAppliedCoupon(null);
        return;
      }
      setAppliedCoupon({
        code: data.data.code,
        discount: data.data.discount.amount,
        message: data.data.message,
      });
      toast.success(data.data.message);
    } catch {
      setCouponError("Failed to validate coupon");
    } finally {
      setCouponLoading(false);
    }
  };

  // Auto-apply ?coupon= passed from cart & fetch available coupons for cart artisans
  useEffect(() => {
    if (!mounted || items.length === 0) return;

    const artisanIds = Array.from(
      new Set(items.map((i) => i.artisanId).filter(Boolean)),
    );
    if (artisanIds.length > 0) {
      fetch(`/api/coupons/public?artisanIds=${artisanIds.join(",")}`, {
        cache: "no-store",
      })
        .then((r) => r.json())
        .then((data) => {
          if (data.success && Array.isArray(data.data?.coupons)) {
            setAvailableCoupons(data.data.coupons);
          }
        })
        .catch(() => {});
    }

    if (status === "authenticated" && !appliedCoupon) {
      const paramCode = new URLSearchParams(window.location.search).get("coupon");
      if (paramCode) {
        applyCoupon(paramCode.toUpperCase());
      }
    }
  }, [mounted, status, items.length]);

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode("");
    setCouponError("");
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear error on change
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleDistrictChange = (value: string) => {
    setFormData((prev) => ({ ...prev, district: value }));
    if (errors.district) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.district;
        return next;
      });
    }
  };

  const handleAddressSelect = (idx: string) => {
    setSelectedAddressIdx(idx);
    if (idx === "new") {
      setFormData((prev) => ({
        ...prev,
        address: "",
        city: "",
        district: "",
      }));
    } else {
      const addr = savedAddresses[parseInt(idx)];
      if (addr) {
        setFormData((prev) => ({
          ...prev,
          address: addr.line1 || "",
          city: addr.city || "",
          district: addr.district || "",
        }));
      }
    }
    // Clear address errors
    setErrors((prev) => {
      const next = { ...prev };
      delete next.address;
      delete next.district;
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error("Please fill in all required fields correctly");
      return;
    }

    setIsSubmitting(true);

    try {
      // Step 0: Save address if checked
      if (selectedAddressIdx === "new" && saveAddress) {
        try {
          const newAddress = {
            label: formData.fullName,
            line1: formData.address,
            city: formData.city,
            district: formData.district,
            country: "Bangladesh",
          };
          const updatedAddresses = [...savedAddresses, newAddress];
          await fetch("/api/profile", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ addresses: updatedAddresses }),
          });
        } catch (err) {
          console.error("Failed to save address:", err);
        }
      }

      // Step 1: Create order
      const orderResponse = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
          shippingAddress: {
            label: formData.fullName,
            line1: formData.address,
            city: formData.city,
            district: formData.district,
            country: "Bangladesh",
          },
          buyerPhone: formData.phone,
          shippingFee,
          paymentMethod,
          ...(appliedCoupon && { couponCode: appliedCoupon.code }),
        }),
      });

      const orderData = await orderResponse.json();

      if (!orderResponse.ok) {
        throw new Error(orderData.error || "Failed to place order");
      }

      // Check if this is a duplicate order (existing pending order found)
      if (orderData.data?.isDuplicate) {
        toast.info(orderData.data.message || "You have a pending order");
        const existingOrderId = orderData.data.order._id;

        if (paymentMethod === "ONLINE") {
          const paymentResponse = await fetch("/api/payment/init", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ orderId: existingOrderId }),
          });

          const paymentData = await paymentResponse.json();
          if (paymentResponse.ok) {
            window.location.href = paymentData.gatewayUrl;
            return;
          }
        }
      }

      // Step 2: Handle based on payment method
      if (paymentMethod === "COD") {
        clearCart();
        toast.success(`Order ${orderData.data.orderCode} placed successfully!`);
        router.push("/buyer/orders");
      } else {
        toast.success("Order created! Redirecting to payment gateway...");

        const paymentResponse = await fetch("/api/payment/init", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: orderData.data.order._id,
          }),
        });

        const paymentData = await paymentResponse.json();

        if (!paymentResponse.ok) {
          throw new Error(
            paymentData.message || "Failed to initialize payment",
          );
        }

        window.location.href = paymentData.gatewayUrl;
      }
    } catch (error: any) {
      console.error("Checkout error:", error);
      toast.error(error.message || "Failed to place order. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Check if form is complete enough to submit
  const isFormValid =
    formData.fullName.trim() &&
    formData.phone.trim() &&
    validatePhone(formData.phone) &&
    formData.address.trim() &&
    formData.district;

  if (!mounted || status === "loading") {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (items.length === 0 || (session?.user as any)?.role?.toUpperCase() === "ARTISAN") return null;

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="mb-8 pl-0 hover:pl-2 transition-all"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>

        <div className="lg:grid lg:grid-cols-12 lg:gap-x-12 lg:items-start">
          <div className="lg:col-span-7 space-y-8">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Truck className="h-5 w-5 text-indigo-600" />
                  Shipping Information
                </CardTitle>
              </CardHeader>
              <CardContent>
                {profileLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                    <span className="ml-2 text-gray-500 text-sm">
                      Loading your saved info...
                    </span>
                  </div>
                ) : (
                  <form
                    id="checkout-form"
                    onSubmit={handleSubmit}
                    className="space-y-4"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="fullName">
                          Full Name <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          id="fullName"
                          name="fullName"
                          value={formData.fullName}
                          onChange={handleInputChange}
                          placeholder="Your full name"
                          className={cn(
                            errors.fullName &&
                              "border-red-500 focus-visible:ring-red-500",
                          )}
                        />
                        {errors.fullName && (
                          <p className="text-xs text-red-500 flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" />
                            {errors.fullName}
                          </p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="phone">
                          Phone Number <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          id="phone"
                          name="phone"
                          value={formData.phone}
                          onChange={handleInputChange}
                          placeholder="01XXXXXXXXX"
                          className={cn(
                            errors.phone &&
                              "border-red-500 focus-visible:ring-red-500",
                          )}
                        />
                        {errors.phone && (
                          <p className="text-xs text-red-500 flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" />
                            {errors.phone}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Saved Address Picker */}
                    {savedAddresses.length > 0 && (
                      <div className="space-y-2">
                        <Label>
                          <MapPin className="h-4 w-4 inline mr-1" />
                          Saved Addresses
                        </Label>
                        <Select
                          value={selectedAddressIdx}
                          onValueChange={handleAddressSelect}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select an address" />
                          </SelectTrigger>
                          <SelectContent>
                            {savedAddresses.map((addr, idx) => (
                              <SelectItem key={idx} value={idx.toString()}>
                                {addr.label
                                  ? `${addr.label} — ${addr.line1}, ${addr.district}`
                                  : `${addr.line1}, ${addr.district}`}
                              </SelectItem>
                            ))}
                            <SelectItem value="new">
                              + Enter new address
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    <div className="space-y-2">
                      <Label htmlFor="address">
                        Address <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="address"
                        name="address"
                        value={formData.address}
                        onChange={handleInputChange}
                        placeholder="House, Road, Area"
                        className={cn(
                          errors.address &&
                            "border-red-500 focus-visible:ring-red-500",
                        )}
                      />
                      {errors.address && (
                        <p className="text-xs text-red-500 flex items-center gap-1">
                          <AlertCircle className="h-3 w-3" />
                          {errors.address}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="city">City/Upazila</Label>
                        <Input
                          id="city"
                          name="city"
                          value={formData.city}
                          onChange={handleInputChange}
                          placeholder="City name"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="district">
                          District <span className="text-red-500">*</span>
                        </Label>
                        <Select
                          value={formData.district}
                          onValueChange={handleDistrictChange}
                        >
                          <SelectTrigger
                            className={cn(errors.district && "border-red-500")}
                          >
                            <SelectValue placeholder="Select District" />
                          </SelectTrigger>
                          <SelectContent>
                            {BD_DISTRICTS.map((dist) => (
                              <SelectItem key={dist} value={dist}>
                                {dist}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {errors.district && (
                          <p className="text-xs text-red-500 flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" />
                            {errors.district}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Checkbox for saving address */}
                    {selectedAddressIdx === "new" &&
                      status === "authenticated" && (
                        <div className="flex items-start space-x-2 pt-2 pb-2">
                          <Checkbox
                            id="saveAddress"
                            checked={saveAddress}
                            onCheckedChange={(checked) =>
                              setSaveAddress(checked as boolean)
                            }
                            className="mt-1"
                          />
                          <div className="space-y-1 leading-none">
                            <label
                              htmlFor="saveAddress"
                              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                            >
                              Save this address for future orders
                            </label>
                            <p className="text-xs text-gray-500">
                              It will be added to your profile addresses.
                            </p>
                          </div>
                        </div>
                      )}

                    {/* Missing info warning */}
                    {!isFormValid && (
                      <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                        <p className="text-sm text-amber-700">
                          Please fill in your <strong>phone number</strong> and{" "}
                          <strong>delivery address</strong> to proceed with
                          checkout.
                        </p>
                      </div>
                    )}
                  </form>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-indigo-600" />
                  Payment Method
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Cash on Delivery */}
                <div
                  className={cn(
                    "border rounded-lg p-4 cursor-pointer transition-all",
                    paymentMethod === "COD"
                      ? "border-indigo-600 bg-indigo-50 ring-2 ring-indigo-600 ring-opacity-50"
                      : "border-gray-200 hover:border-indigo-300 hover:bg-gray-50",
                  )}
                  onClick={() => setPaymentMethod("COD")}
                >
                  <div className="flex items-start gap-4">
                    <div className="h-5 w-5 rounded-full border-2 border-current flex items-center justify-center mt-0.5">
                      {paymentMethod === "COD" && (
                        <div className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Wallet className="h-5 w-5 text-indigo-600" />
                        <p className="font-medium text-gray-900">
                          Cash on Delivery
                        </p>
                      </div>
                      <p className="text-sm text-gray-500 mt-1">
                        Pay when you receive your order
                      </p>
                    </div>
                  </div>
                </div>

                {/* Online Payment */}
                <div
                  className={cn(
                    "border rounded-lg p-4 cursor-pointer transition-all",
                    paymentMethod === "ONLINE"
                      ? "border-indigo-600 bg-indigo-50 ring-2 ring-indigo-600 ring-opacity-50"
                      : "border-gray-200 hover:border-indigo-300 hover:bg-gray-50",
                  )}
                  onClick={() => setPaymentMethod("ONLINE")}
                >
                  <div className="flex items-start gap-4">
                    <div className="h-5 w-5 rounded-full border-2 border-current flex items-center justify-center mt-0.5">
                      {paymentMethod === "ONLINE" && (
                        <div className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <CreditCard className="h-5 w-5 text-indigo-600" />
                        <p className="font-medium text-gray-900">
                          Online Payment
                        </p>
                      </div>
                      <p className="text-sm text-gray-500 mt-1">
                        Pay securely with bKash, Nagad, card, or mobile banking
                      </p>
                      <div className="flex flex-wrap gap-2 mt-3">
                        <div className="px-2 py-1 bg-pink-100 text-pink-700 text-xs font-medium rounded">
                          bKash
                        </div>
                        <div className="px-2 py-1 bg-orange-100 text-orange-700 text-xs font-medium rounded">
                          Nagad
                        </div>
                        <div className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded">
                          Cards
                        </div>
                        <div className="px-2 py-1 bg-purple-100 text-purple-700 text-xs font-medium rounded">
                          Banking
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-5 mt-8 lg:mt-0">
            <Card className="sticky top-24">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="h-5 w-5 text-indigo-600" />
                  Order Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4 max-h-64 overflow-y-auto">
                  {items.map((item) => (
                    <div key={item.id} className="flex gap-4">
                      <div className="h-16 w-16 relative rounded-md overflow-hidden bg-gray-100 shrink-0">
                        <Image
                          src={resolveProductImage(item.image, undefined, item.title)}
                          alt={item.title}
                          fill
                          className="object-cover"
                          unoptimized
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-medium text-gray-900 truncate">
                          {item.title}
                        </h4>
                        <p className="text-xs text-gray-500">
                          Qty: {item.quantity} × ৳{item.price.toLocaleString()}
                        </p>
                        <p className="text-sm font-medium text-indigo-600 mt-1">
                          ৳{(item.price * item.quantity).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t pt-4 space-y-2">
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Subtotal</span>
                    <span>৳{total.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Shipping</span>
                    <span>৳{shippingFee}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-sm text-green-600 font-medium">
                      <span>Discount ({appliedCoupon?.code})</span>
                      <span>-৳{discount.toLocaleString()}</span>
                    </div>
                  )}

                  {/* Coupon Input */}
                  <div className="pt-2">
                    {appliedCoupon ? (
                      <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg p-2.5">
                        <div className="flex items-center gap-2">
                          <Ticket className="h-4 w-4 text-green-600" />
                          <span className="font-mono text-sm font-medium text-green-700">
                            {appliedCoupon.code}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={removeCoupon}
                          className="text-green-600 hover:text-red-500 transition-colors"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <div className="flex gap-2">
                          <Input
                            placeholder="Coupon code"
                            value={couponCode}
                            onChange={(e) => {
                              setCouponCode(e.target.value.toUpperCase());
                              setCouponError("");
                            }}
                            onKeyDown={(e) =>
                              e.key === "Enter" &&
                              (e.preventDefault(), applyCoupon())
                            }
                            className="font-mono text-sm text-black bg-white placeholder:text-gray-500"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => applyCoupon()}
                            disabled={couponLoading || !couponCode.trim()}
                            className="shrink-0"
                          >
                            {couponLoading ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              "Apply"
                            )}
                          </Button>
                        </div>
                        {couponError && (
                          <p className="text-xs text-red-500">{couponError}</p>
                        )}
                        {availableCoupons.length > 0 && (
                          <div className="pt-2 space-y-1.5">
                            <p className="text-xs font-medium text-gray-600">
                              Available coupons:
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {availableCoupons.map((c) => (
                                <button
                                  key={c._id}
                                  type="button"
                                  onClick={() => applyCoupon(c.code)}
                                  className="text-xs px-2 py-1 rounded border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-mono transition-colors"
                                  title={
                                    c.minOrderAmount
                                      ? `Min order ৳${c.minOrderAmount}`
                                      : undefined
                                  }
                                >
                                  {c.code} (
                                  {c.type === "PERCENTAGE"
                                    ? `${c.value}%`
                                    : `৳${c.value}`}
                                  )
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex justify-between text-lg font-bold text-gray-900 pt-2 border-t mt-2">
                    <span>Total</span>
                    <span className="text-indigo-600">
                      ৳{grandTotal.toLocaleString()}
                    </span>
                  </div>
                </div>

                <Button
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  size="lg"
                  type="submit"
                  form="checkout-form"
                  disabled={isSubmitting || !isFormValid}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {paymentMethod === "ONLINE"
                        ? "Redirecting to Payment..."
                        : "Placing Order..."}
                    </>
                  ) : (
                    <>
                      {paymentMethod === "ONLINE"
                        ? "Proceed to Payment"
                        : "Place Order"}
                    </>
                  )}
                </Button>

                {!isFormValid && (
                  <p className="text-xs text-center text-amber-600">
                    Fill in all required fields to enable ordering
                  </p>
                )}

                {paymentMethod === "ONLINE" && (
                  <p className="text-xs text-center text-gray-500">
                    You will be redirected to a secure payment gateway
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
