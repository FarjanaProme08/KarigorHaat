import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dashboard | KarigorHaat",
};

export default async function DashboardRedirect() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  const role = session.user.role.toLowerCase();
  redirect(`/${role}`);
}
