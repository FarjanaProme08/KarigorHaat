
export interface PaginatedResponse<T> {
    items: T[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
        hasMore: boolean;
    };
}

export interface ReviewsSummary {
    averageRating: number;
    totalReviews: number;
    ratingDistribution: {
        1: number;
        2: number;
        3: number;
        4: number;
        5: number;
    };
    verifiedPurchaseCount: number;
}

export interface PortfolioStats {
    totalWorks: number;
    publishedWorks: number;
    totalViews: number;
    totalClicks: number;
    averageRating: number;
    totalReviews: number;
}
