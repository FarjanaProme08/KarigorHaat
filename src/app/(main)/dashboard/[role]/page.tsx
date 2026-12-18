"use client";

import { useSession, signOut } from "next-auth/react";
import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function RoleDashboard() {
  const { data: session, status } = useSession();
  const params = useParams();
  const router = useRouter();
  const [freshKycStatus, setFreshKycStatus] = useState<"NONE" | "PENDING" | "VERIFIED" | "REJECTED" | null>(null);

  // Fetch fresh KYC status from database on mount
  useEffect(() => {
    if (session?.user?.role === "ARTISAN") {
      fetch("/api/user/kyc-status")
        .then(res => res.json())
        .then(data => {
          if (data.kycStatus) {
            setFreshKycStatus(data.kycStatus);
          }
        })
        .catch(err => console.error("Failed to fetch KYC status:", err));
    }
  }, [session?.user?.role]);

  if (status === "loading") {
    return <div className="p-8">Loading...</div>;
  }

  if (status === "unauthenticated") {
    router.push("/login");
    return null;
  }

  const role = session?.user?.role;
  const paramRole = params.role;

  // Basic check if user is in correct dashboard
  // Middleware handles security, this is just for UX
  if (role?.toLowerCase() !== paramRole) {
    // Ideally redirect to correct dashboard
    // router.push(`/dashboard/${role?.toLowerCase()}`);
    // But for now let's just show what we have
  }

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="mx-auto max-w-4xl space-y-8">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <Button variant="destructive" onClick={() => signOut({ callbackUrl: "/login" })}>
            Sign Out
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Welcome, {session?.user?.name}!</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-lg bg-blue-50 p-4">
                <p className="text-sm text-blue-600">Role</p>
                <p className="text-lg font-semibold">{role}</p>
              </div>
              <div className="rounded-lg bg-green-50 p-4">
                <p className="text-sm text-green-600">Email Status</p>
                <p className="text-lg font-semibold">
                  {session?.user?.isEmailVerified ? "Verified" : "Unverified"}
                </p>
              </div>
              <div className="rounded-lg bg-teal-50 p-4">
                <p className="text-sm text-teal-600">Phone Status</p>
                <div className="flex items-center gap-2">
                  <p className="text-lg font-semibold">
                    {session?.user?.isMobileVerified ? "Verified" : "Unverified"}
                  </p>
                  {!session?.user?.isMobileVerified && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => router.push("/verify-phone")}
                    >
                      Verify
                    </Button>
                  )}
                </div>
              </div>
              <div className="rounded-lg bg-purple-50 p-4">
                <p className="text-sm text-purple-600">User ID</p>
                <p className="text-xs font-mono">{session?.user?.id}</p>
              </div>
              <div className="rounded-lg bg-orange-50 p-4">
                <p className="text-sm text-orange-600">Email</p>
                <p className="text-lg">{session?.user?.email}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Role specific content placeholders */}
        {role === "BUYER" && (
          <Card>
            <CardHeader>
              <CardTitle>Buyer Area</CardTitle>
            </CardHeader>
            <CardContent>
              <p>Your recent orders and wishlist will appear here.</p>
            </CardContent>
          </Card>
        )}

        {role === "ARTISAN" && (
          <>
            {/* KYC Verification Status */}
            <Card>
              <CardHeader>
                <CardTitle>KYC Verification</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {(() => {
                      const kycStatus = freshKycStatus || session?.user?.kycStatus;

                      if (kycStatus === "VERIFIED") {
                        return (
                          <>
                            <div className="h-10 w-10 rounded-full bg-emerald-100 flex items-center justify-center">
                              <svg className="h-5 w-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                            </div>
                            <div>
                              <p className="text-lg font-semibold text-emerald-700">Verified</p>
                              <p className="text-sm text-gray-500">Your identity has been verified</p>
                            </div>
                          </>
                        );
                      } else if (kycStatus === "PENDING") {
                        return (
                          <>
                            <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                              <svg className="h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                            </div>
                            <div>
                              <p className="text-lg font-semibold text-blue-700">Pending Verification</p>
                              <p className="text-sm text-gray-500">Wait till admin verifies your KYC information</p>
                            </div>
                          </>
                        );
                      } else if (kycStatus === "REJECTED") {
                        return (
                          <>
                            <div className="h-10 w-10 rounded-full bg-red-100 flex items-center justify-center">
                              <svg className="h-5 w-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </div>
                            <div>
                              <p className="text-lg font-semibold text-red-700">Rejected</p>
                              <p className="text-sm text-gray-500">Your KYC was rejected. Please resubmit</p>
                            </div>
                          </>
                        );
                      } else {
                        return (
                          <>
                            <div className="h-10 w-10 rounded-full bg-amber-100 flex items-center justify-center">
                              <svg className="h-5 w-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                              </svg>
                            </div>
                            <div>
                              <p className="text-lg font-semibold text-amber-700">Not Submitted</p>
                              <p className="text-sm text-gray-500">Complete KYC to start selling</p>
                            </div>
                          </>
                        );
                      }
                    })()}
                  </div>
                  {(() => {
                    const kycStatus = freshKycStatus || session?.user?.kycStatus;
                    if (!kycStatus || kycStatus === "NONE" || kycStatus === "REJECTED") {
                      return (
                        <Button
                          onClick={() => router.push(`/kyc-verification?userId=${session?.user?.id}`)}
                          className="bg-amber-500 hover:bg-amber-600"
                        >
                          {kycStatus === "REJECTED" ? "Resubmit KYC" : "Complete KYC"}
                        </Button>
                      );
                    } else if (kycStatus === "PENDING") {
                      return (
                        <Button
                          variant="outline"
                          onClick={() => router.push(`/kyc-verification?userId=${session?.user?.id}`)}
                          className="border-blue-300 text-blue-700 hover:bg-blue-50"
                        >
                          Update KYC Info
                        </Button>
                      );
                    }
                    return null;
                  })()}
                </div>
              </CardContent>
            </Card>

            {/* Artisan Workspace */}
            <Card>
              <CardHeader>
                <CardTitle>Artisan Workspace</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-gray-600">Manage your products, orders, and portfolio here.</p>
                <div className="flex flex-wrap gap-3">
                  <Button
                    onClick={() => router.push("/portfolio")}
                    className="bg-emerald-600 hover:bg-emerald-700"
                  >
                    <svg className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                    </svg>
                    My Portfolio
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => router.push("/artisan")}
                  >
                    <svg className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                    </svg>
                    Artisan Dashboard
                  </Button>
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {role === "ADMIN" && (
          <Card>
            <CardHeader>
              <CardTitle>Admin Control Panel</CardTitle>
            </CardHeader>
            <CardContent>
              <p>System stats and user management.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
