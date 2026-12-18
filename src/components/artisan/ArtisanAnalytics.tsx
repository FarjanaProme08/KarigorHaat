"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export interface ArtisanChartData {
  name: string;
  revenue: number;
  orders: number;
}

interface ArtisanAnalyticsProps {
  data: ArtisanChartData[];
}

export function ArtisanAnalytics({ data }: ArtisanAnalyticsProps) {
  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
      <Card className="col-span-4 border-border/50 bg-card/50 backdrop-blur-sm shadow-sm overflow-hidden">
        <CardHeader className="border-b border-border/10 pb-4">
          <CardTitle className="text-foreground flex items-center gap-2">
            <div className="w-1.5 h-5 bg-amber-500 rounded-full" />
            Revenue Overview
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <Tabs defaultValue="revenue" className="space-y-4">
            <TabsList className="bg-muted/50 p-1">
              <TabsTrigger value="revenue" className="data-[state=active]:bg-background data-[state=active]:text-amber-600 dark:data-[state=active]:text-amber-400">Total Revenue</TabsTrigger>
            </TabsList>
            <TabsContent value="revenue">
              <div className="h-[300px] w-full pt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border/50" vertical={false} />
                    <XAxis
                      dataKey="name"
                      stroke="currentColor"
                      className="text-muted-foreground"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      dy={10}
                    />
                    <YAxis
                      stroke="currentColor"
                      className="text-muted-foreground"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(value) => `৳${value}`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--popover))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "12px",
                        boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                      }}
                      itemStyle={{ color: "hsl(var(--foreground))" }}
                      labelStyle={{
                        color: "hsl(var(--amber-500, #f59e0b))",
                        fontWeight: "600",
                        marginBottom: "4px",
                      }}
                      cursor={{ fill: "hsl(var(--muted)/0.3)" }}
                    />
                    <Bar
                      dataKey="revenue"
                      fill="#f59e0b"
                      radius={[6, 6, 0, 0]}
                      name="Revenue"
                      barSize={40}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <div className="col-span-3">
        <Card className="h-full border-border/50 bg-card/50 backdrop-blur-sm shadow-sm overflow-hidden">
          <CardHeader className="border-b border-border/10 pb-4">
            <CardTitle className="text-foreground flex items-center gap-2">
              <div className="w-1.5 h-5 bg-blue-500 rounded-full" />
              Order Volume
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="h-[280px] w-full pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border/50" vertical={false} />
                  <XAxis
                    dataKey="name"
                    stroke="currentColor"
                    className="text-muted-foreground"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    dy={10}
                  />
                  <YAxis
                    stroke="currentColor"
                    className="text-muted-foreground"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--popover))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "12px",
                      boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                    }}
                    labelStyle={{
                      color: "hsl(var(--blue-500, #3b82f6))",
                      fontWeight: "600",
                      marginBottom: "4px",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="orders"
                    stroke="#3b82f6"
                    strokeWidth={3}
                    dot={{ fill: "#3b82f6", r: 4, strokeWidth: 2, stroke: "white" }}
                    activeDot={{ r: 6, strokeWidth: 0 }}
                    name="Orders"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
