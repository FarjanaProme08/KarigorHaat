/**
 * Type definitions for sslcommerz-lts package
 * Since the official package doesn't include TypeScript definitions,
 * we declare the module here to prevent TypeScript errors.
 */

declare module "sslcommerz-lts" {
    export interface SSLCommerzConfig {
        store_id: string;
        store_passwd: string;
        is_live: boolean;
    }

    export interface SSLCommerzInitData {
        total_amount: number;
        currency: string;
        tran_id: string;
        success_url: string;
        fail_url: string;
        cancel_url: string;
        ipn_url?: string;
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
        product_name: string;
        product_category: string;
        product_profile: string;
        shipping_method?: string;
        num_of_item?: number;
        emi_option?: number;
        value_a?: string;
        value_b?: string;
        value_c?: string;
        value_d?: string;
    }

    export interface SSLCommerzInitResponse {
        status: string;
        failedreason?: string;
        sessionkey?: string;
        gw?: any;
        redirectGatewayURL?: string;
        directPaymentURLBank?: string;
        directPaymentURLCard?: string;
        directPaymentURL?: string;
        redirectGatewayURLFailed?: string;
        GatewayPageURL?: string;
        storeBanner?: string;
        storeLogo?: string;
        store_name?: string;
        desc?: string;
        is_direct_pay_enable?: string;
    }

    export interface SSLCommerzValidateData {
        val_id: string;
    }

    export interface SSLCommerzValidationResponse {
        status: string;
        tran_date?: string;
        tran_id?: string;
        val_id?: string;
        amount?: string;
        store_amount?: string;
        currency?: string;
        bank_tran_id?: string;
        card_type?: string;
        card_no?: string;
        card_issuer?: string;
        card_brand?: string;
        card_issuer_country?: string;
        card_issuer_country_code?: string;
        currency_type?: string;
        currency_amount?: string;
        currency_rate?: string;
        base_fair?: string;
        value_a?: string;
        value_b?: string;
        value_c?: string;
        value_d?: string;
        risk_level?: string;
        risk_title?: string;
        error?: string;
    }

    export default class SSLCommerzPayment {
        constructor(store_id: string, store_passwd: string, is_live: boolean);

        init(data: SSLCommerzInitData): Promise<SSLCommerzInitResponse>;

        validate(data: SSLCommerzValidateData): Promise<SSLCommerzValidationResponse>;

        initiateRefund(data: {
            refund_amount: number;
            refund_remarks?: string;
            bank_tran_id: string;
            refe_id: string;
        }): Promise<any>;

        refundQuery(data: { refund_ref_id: string }): Promise<any>;

        transactionQueryByTransactionId(data: { tran_id: string }): Promise<any>;

        transactionQueryBySessionId(data: { sessionkey: string }): Promise<any>;
    }
}
