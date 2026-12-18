/**
 * Comprehensive TypeScript types for SSLCommerz Payment Gateway
 * Based on official documentation: https://developer.sslcommerz.com/
 */

// ============================================================
// Configuration Interface
// ============================================================

export interface SSLCommerzConfig {
    storeId: string;
    storePassword: string;
    isSandbox: boolean;
}

// ============================================================
// Payment Initialization Payload
// ============================================================

export interface SSLCommerzInitPayload {
    total_amount: number;
    currency: string;
    tran_id: string;
    success_url: string;
    fail_url: string;
    cancel_url: string;
    ipn_url?: string;

    // Customer Info
    cus_name: string;
    cus_email: string;
    cus_add1: string;
    cus_add2?: string;
    cus_city: string;
    cus_state?: string;
    cus_postcode?: string;
    cus_country: string;
    cus_phone: string;
    cus_fax?: string;

    // Shipment Info
    shipping_method: string;
    num_of_item: number;
    ship_name?: string;
    ship_add1?: string;
    ship_add2?: string;
    ship_city?: string;
    ship_state?: string;
    ship_postcode?: string;
    ship_country?: string;

    // Product Info
    product_name: string;
    product_category: string;
    product_profile: string;
    product_type?: string;

    // Optional parameters
    value_a?: string;
    value_b?: string;
    value_c?: string;
    value_d?: string;
}

export interface SSLCommerzInitResponse {
    status: string;
    failedreason: string;
    sessionkey: string;
    gw: {
        visa: string;
        master: string;
        amex: string;
        othercards: string;
        internetbanking: string;
        mobilebanking: string;
    };
    redirectGatewayURL: string;
    redirectGatewayURLFailed: string;
    GatewayPageURL: string;
    storeBanner: string;
    storeLogo: string;
    desc: unknown[];
    is_direct_pay_enable: string;
}


export interface SSLCommerzCallbackData {
    status: string;
    tran_date: string;
    tran_id: string;
    val_id: string;
    amount: string;
    store_amount: string;
    currency: string;
    bank_tran_id: string;
    card_type: string;
    card_no: string;
    card_issuer: string;
    card_brand: string;
    card_issuer_country: string;
    card_issuer_country_code: string;
    currency_type: string;
    currency_amount: string;
    currency_rate: string;
    base_fair: string;
    value_a?: string;
    value_b?: string;
    value_c?: string;
    value_d?: string;
    verify_sign: string;
    verify_key: string;
    verify_sign_sha2: string;
    currency_exchange_rate?: string;
    risk_level?: string;
    risk_title?: string;
}

// ============================================================
// Success Callback
// ============================================================

export interface SSLCommerzSuccessCallback extends SSLCommerzCallbackData {
    status: "VALID" | "VALIDATED";
    error?: never;
}

// ============================================================
// Fail Callback
// ============================================================

export interface SSLCommerzFailCallback {
    status: "FAILED";
    tran_id: string;
    error: string;
    failedreason?: string;
}

// ============================================================
// Cancel Callback
// ============================================================

export interface SSLCommerzCancelCallback {
    status: "CANCELLED";
    tran_id: string;
    error?: string;
}

// ============================================================
// IPN (Instant Payment Notification)
// ============================================================

export interface SSLCommerzIPNData extends SSLCommerzCallbackData {
    status: "VALID" | "VALIDATED" | "FAILED" | "CANCELLED";
}

// ============================================================
// Validation Response
// ============================================================

export interface SSLCommerzValidationResponse {
    status: "VALID" | "VALIDATED" | "INVALID" | "FAILED";
    tran_date: string;
    tran_id: string;
    val_id: string;
    amount: string;
    store_amount: string;
    currency: string;
    bank_tran_id: string;
    card_type: string;
    card_no: string;
    card_issuer: string;
    card_brand: string;
    card_issuer_country: string;
    card_issuer_country_code: string;
    currency_type: string;
    currency_amount: string;
    currency_rate: string;
    base_fair: string;
    value_a?: string;
    value_b?: string;
    value_c?: string;
    value_d?: string;
    risk_level: string;
    risk_title: string;
    error?: string;
}

// ============================================================
// Refund Types
// ============================================================

export interface SSLCommerzRefundRequest {
    refund_amount: number;
    refund_remarks?: string;
    bank_tran_id: string;
    refe_id: string;
}

export interface SSLCommerzRefundResponse {
    APIConnect: string;
    status: string;
    trans_id: string;
    refund_ref_id: string;
    bank_tran_id?: string;
    errorReason?: string;
}

export interface SSLCommerzRefundQueryRequest {
    refund_ref_id: string;
}

export interface SSLCommerzRefundQueryResponse {
    refund_ref_id: string;
    status: string;
    bank_status: string;
    refunded_amount?: string;
    refund_date?: string;
    errorReason?: string;
}

// ============================================================
// Transaction Query Types
// ============================================================

export interface SSLCommerzTransactionQueryByIdRequest {
    tran_id: string;
}

export interface SSLCommerzTransactionQueryBySessionRequest {
    sessionkey: string;
}

export interface SSLCommerzTransactionQueryResponse {
    status: string;
    sessionkey?: string;
    tran_date?: string;
    tran_id?: string;
    val_id?: string;
    amount?: string;
    store_amount?: string;
    bank_tran_id?: string;
    card_type?: string;
    error?: string;
    element?: Array<{
        tran_id: string;
        amount: string;
        status: string;
    }>;
}

// ============================================================
// Helper Types
// ============================================================

/**
 * Type guard to check if callback is successful
 */
export function isSuccessCallback(
    data: SSLCommerzCallbackData | SSLCommerzFailCallback | SSLCommerzCancelCallback
): data is SSLCommerzSuccessCallback {
    return data.status === "VALID" || data.status === "VALIDATED";
}

/**
 * Type guard to check if callback is failed
 */
export function isFailCallback(
    data: SSLCommerzCallbackData | SSLCommerzFailCallback | SSLCommerzCancelCallback
): data is SSLCommerzFailCallback {
    return data.status === "FAILED";
}

/**
 * Type guard to check if callback is cancelled
 */
export function isCancelCallback(
    data: SSLCommerzCallbackData | SSLCommerzFailCallback | SSLCommerzCancelCallback
): data is SSLCommerzCancelCallback {
    return data.status === "CANCELLED";
}

/**
 * Type guard to check if validation is successful
 */
export function isValidationSuccessful(
    data: SSLCommerzValidationResponse
): boolean {
    return data.status === "VALID" || data.status === "VALIDATED";
}
