/**
 * SSLCommerz Payment Gateway Integration
 * Direct implementation using fetch API (replaces sslcommerz-lts)
 * Documentation: https://developer.sslcommerz.com/
 */

import {
    SSLCommerzConfig,
    SSLCommerzInitPayload,
    SSLCommerzInitResponse,
    SSLCommerzValidationResponse,
    SSLCommerzRefundRequest,
    SSLCommerzRefundResponse,
    SSLCommerzRefundQueryRequest,
    SSLCommerzRefundQueryResponse,
    SSLCommerzTransactionQueryByIdRequest,
    SSLCommerzTransactionQueryBySessionRequest,
    SSLCommerzTransactionQueryResponse,
} from "./sslcommerz-types";

class SSLCommerzService {
    private config: SSLCommerzConfig;
    private baseURL: string;
    private apiUrls: {
        init: string;
        validate: string;
        transaction: string;
    };

    constructor() {
        // Load configuration from environment variables
        this.config = {
            storeId: process.env.SSLCOMMERZ_STORE_ID || "",
            storePassword: process.env.SSLCOMMERZ_STORE_PASS || "",
            isSandbox: process.env.SSLCOMMERZ_IS_SANDBOX === "true",
        };

        // Validate configuration
        if (!this.config.storeId || !this.config.storePassword) {
            console.warn(
                "⚠️ SSLCommerz credentials missing in environment variables"
            );
        }

        // Set up API URLs based on environment
        this.baseURL = this.config.isSandbox
            ? "https://sandbox.sslcommerz.com"
            : "https://securepay.sslcommerz.com";

        this.apiUrls = {
            init: `${this.baseURL}/gwprocess/v4/api.php`,
            validate: `${this.baseURL}/validator/api/validationserverAPI.php`,
            transaction: `${this.baseURL}/validator/api/merchantTransIDvalidationAPI.php`,
        };

        console.log(
            `🔧 SSLCommerz initialized in ${this.config.isSandbox ? "SANDBOX" : "LIVE"
            } mode`
        );
    }

    /**
     * Initialize a payment session
     */
    async initPayment(payload: SSLCommerzInitPayload): Promise<SSLCommerzInitResponse> {
        try {
            // Add store credentials to payload
            const data: Record<string, string> = {
                store_id: this.config.storeId,
                store_passwd: this.config.storePassword,
                ...payload as any // Cast to any to iterate
            };

            // Convert to URLSearchParams for x-www-form-urlencoded
            const formData = new URLSearchParams();
            for (const key in data) {
                // Check for null or undefined explicitly
                if (data[key] !== undefined && data[key] !== null) {
                    // Type assertion or safe string conversion
                    const value = data[key];
                    formData.append(key, String(value));
                }
            }

            console.log("🚀 Initializing SSLCommerz payment:", {
                tran_id: payload.tran_id,
                amount: payload.total_amount,
                currency: payload.currency,
                url: this.apiUrls.init
            });

            const response = await fetch(this.apiUrls.init, {
                method: "POST",
                body: formData,
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded",
                },
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const result = await response.json();
            return result as SSLCommerzInitResponse;
        } catch (error) {
            console.error("❌ SSLCommerz init error:", error);
            throw error;
        }
    }

    /**
     * Validate a payment using validation ID (val_id)
     */
    async validatePayment(valId: string): Promise<SSLCommerzValidationResponse> {
        try {
            const url = new URL(this.apiUrls.validate);
            url.searchParams.append("val_id", valId);
            url.searchParams.append("store_id", this.config.storeId);
            url.searchParams.append("store_passwd", this.config.storePassword);
            url.searchParams.append("v", "1");
            url.searchParams.append("format", "json");

            const response = await fetch(url.toString(), { method: "GET" });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            return await response.json() as SSLCommerzValidationResponse;
        } catch (error) {
            console.error("❌ SSLCommerz validation error:", error);
            throw error;
        }
    }

    /**
     * Initiate a refund
     */
    async initiateRefund(data: SSLCommerzRefundRequest): Promise<SSLCommerzRefundResponse> {
        try {
            const url = new URL(this.apiUrls.transaction);
            url.searchParams.append("store_id", this.config.storeId);
            url.searchParams.append("store_passwd", this.config.storePassword);
            url.searchParams.append("bank_tran_id", data.bank_tran_id);
            url.searchParams.append("refund_amount", data.refund_amount.toString());
            url.searchParams.append("refund_remarks", data.refund_remarks || "");
            url.searchParams.append("refe_id", data.refe_id || "");
            url.searchParams.append("v", "1");
            url.searchParams.append("format", "json");

            const response = await fetch(url.toString(), { method: "GET" });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            return await response.json() as SSLCommerzRefundResponse;
        } catch (error) {
            console.error("❌ SSLCommerz refund error:", error);
            throw error;
        }
    }

    /**
     * Query refund status
     */
    async refundQuery(data: SSLCommerzRefundQueryRequest): Promise<SSLCommerzRefundQueryResponse> {
        try {
            const url = new URL(this.apiUrls.transaction);
            url.searchParams.append("store_id", this.config.storeId);
            url.searchParams.append("store_passwd", this.config.storePassword);
            url.searchParams.append("refund_ref_id", data.refund_ref_id);
            url.searchParams.append("v", "1");
            url.searchParams.append("format", "json");

            const response = await fetch(url.toString(), { method: "GET" });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            return await response.json() as SSLCommerzRefundQueryResponse;
        } catch (error) {
            console.error("❌ SSLCommerz refund query error:", error);
            throw error;
        }
    }

    /**
     * Query transaction by Transaction ID
     */
    async transactionQueryByTransactionId(data: SSLCommerzTransactionQueryByIdRequest): Promise<SSLCommerzTransactionQueryResponse> {
        try {
            const url = new URL(this.apiUrls.transaction);
            url.searchParams.append("store_id", this.config.storeId);
            url.searchParams.append("store_passwd", this.config.storePassword);
            url.searchParams.append("tran_id", data.tran_id);
            url.searchParams.append("v", "1");
            url.searchParams.append("format", "json");

            const response = await fetch(url.toString(), { method: "GET" });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            return await response.json() as SSLCommerzTransactionQueryResponse;
        } catch (error) {
            console.error("❌ SSLCommerz transaction query error:", error);
            throw error;
        }
    }

    /**
     * Query transaction by Session ID
     */
    async transactionQueryBySessionId(data: SSLCommerzTransactionQueryBySessionRequest): Promise<SSLCommerzTransactionQueryResponse> {
        try {
            const url = new URL(this.apiUrls.transaction);
            url.searchParams.append("store_id", this.config.storeId);
            url.searchParams.append("store_passwd", this.config.storePassword);
            url.searchParams.append("sessionkey", data.sessionkey);
            url.searchParams.append("v", "1");
            url.searchParams.append("format", "json");

            const response = await fetch(url.toString(), { method: "GET" });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            return await response.json() as SSLCommerzTransactionQueryResponse;
        } catch (error) {
            console.error("❌ SSLCommerz transaction query error:", error);
            throw error;
        }
    }
}

// Export singleton instance
export const sslCommerz = new SSLCommerzService();
