"use client";

import { useState, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import PortfolioAnalytics from "./PortfolioAnalytics";
import WorkManager from "./WorkManager";
import PortfolioSettings from "@/components/artisan/PortfolioSettings";
import { Loader2 } from "lucide-react";

export default function PortfolioDashboard() {
    const [portfolio, setPortfolio] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchPortfolio();
    }, []);

    const fetchPortfolio = async () => {
        try {
            const res = await fetch("/api/portfolio");
            const data = await res.json();

            if (data.success) {
                setPortfolio(data.data);
            }
        } catch (error) {
            console.error("Failed to fetch portfolio:", error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-amber-600" />
            </div>
        );
    }

    if (!portfolio) {
        return (
            <div className="text-center py-12">
                <p className="text-muted-foreground font-medium">Failed to load portfolio</p>
            </div>
        );
    }

    return (
        <Tabs defaultValue="analytics" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3 lg:w-auto bg-muted/50 border border-border p-1">
                <TabsTrigger value="analytics" className="data-[state=active]:bg-background data-[state=active]:text-amber-600 dark:data-[state=active]:text-amber-400">Analytics</TabsTrigger>
                <TabsTrigger value="works" className="data-[state=active]:bg-background data-[state=active]:text-amber-600 dark:data-[state=active]:text-amber-400">Works</TabsTrigger>
                <TabsTrigger value="settings" className="data-[state=active]:bg-background data-[state=active]:text-amber-600 dark:data-[state=active]:text-amber-400">Settings</TabsTrigger>
            </TabsList>

            <TabsContent value="analytics">
                <PortfolioAnalytics portfolio={portfolio} />
            </TabsContent>

            <TabsContent value="works">
                <WorkManager portfolio={portfolio} onUpdate={fetchPortfolio} />
            </TabsContent>

            <TabsContent value="settings">
                <PortfolioSettings portfolio={portfolio} onUpdate={fetchPortfolio} />
            </TabsContent>
        </Tabs>
    );
}
