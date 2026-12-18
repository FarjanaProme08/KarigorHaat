// app/artisan/portfolio/page.tsx
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import PortfolioDashboard from "@/components/artisan/PortfolioDashboard";

export const metadata = {
    title: "My Portfolio | Artisan Dashboard",
    description: "Manage your portfolio and showcase your work",
};

export default async function ArtisanPortfolioPage() {
    const session = await getServerSession(authOptions);

    if (!session || !session.user.role?.includes("ARTISAN")) {
        redirect("/auth/login");
    }

    return (
        <div className="min-h-screen bg-background text-foreground">
            <div className="container mx-auto px-4 py-8">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-foreground mb-2">
                        My Portfolio
                    </h1>
                    <p className="text-muted-foreground">
                        Manage your portfolio, showcase your work, and track performance
                    </p>
                </div>

                <PortfolioDashboard />
            </div>
        </div>
    );
}