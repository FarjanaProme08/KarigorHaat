import { describe, it, expect, vi, beforeEach } from "vitest";
import { sslCommerz } from "../sslcommerz";

// Mock fetch
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe("SSLCommerzService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.SSLCOMMERZ_STORE_ID = "test_store";
    process.env.SSLCOMMERZ_STORE_PASS = "test_pass";
    process.env.SSLCOMMERZ_IS_SANDBOX = "true";
  });

  describe("initPayment", () => {
    it("should initialize payment successfully", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          status: "SUCCESS",
          GatewayPageURL: "https://sandbox.sslcommerz.com/gateway/123",
          sessionkey: "session123",
        }),
      });

      const result = await sslCommerz.initPayment({
        total_amount: 1000,
        currency: "BDT",
        tran_id: "TEST-001",
        success_url: "http://localhost:3000/api/payment/success",
        fail_url: "http://localhost:3000/api/payment/fail",
        cancel_url: "http://localhost:3000/api/payment/cancel",
        ipn_url: "http://localhost:3000/api/payment/ipn",
        cus_name: "Test User",
        cus_email: "test@example.com",
        cus_add1: "Test Address",
        cus_city: "Dhaka",
        cus_postcode: "1205",
        cus_country: "Bangladesh",
        cus_phone: "01700000000",
        product_name: "Test Product",
        product_category: "Test",
        product_profile: "general",
        shipping_method: "NO",
        num_of_item: 1,
      });

      expect(result.status).toBe("SUCCESS");
      expect(result.GatewayPageURL).toBe(
        "https://sandbox.sslcommerz.com/gateway/123",
      );
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it("should handle initialization failure", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          status: "FAILED",
          failedreason: "Invalid credentials",
        }),
      });

      const result = await sslCommerz.initPayment({
        total_amount: 1000,
        currency: "BDT",
        tran_id: "TEST-002",
        success_url: "http://localhost:3000/api/payment/success",
        fail_url: "http://localhost:3000/api/payment/fail",
        cancel_url: "http://localhost:3000/api/payment/cancel",
        ipn_url: "http://localhost:3000/api/payment/ipn",
        cus_name: "Test User",
        cus_email: "test@example.com",
        cus_add1: "Test Address",
        cus_city: "Dhaka",
        cus_postcode: "1205",
        cus_country: "Bangladesh",
        cus_phone: "01700000000",
        product_name: "Test Product",
        product_category: "Test",
        product_profile: "general",
        shipping_method: "NO",
        num_of_item: 1,
      });

      expect(result.status).toBe("FAILED");
      expect(result.failedreason).toBe("Invalid credentials");
    });

    it("should throw error on network failure", async () => {
      mockFetch.mockRejectedValueOnce(new Error("Network error"));

      await expect(
        sslCommerz.initPayment({
          total_amount: 1000,
          currency: "BDT",
          tran_id: "TEST-003",
          success_url: "http://localhost:3000/api/payment/success",
          fail_url: "http://localhost:3000/api/payment/fail",
          cancel_url: "http://localhost:3000/api/payment/cancel",
          ipn_url: "http://localhost:3000/api/payment/ipn",
          cus_name: "Test User",
          cus_email: "test@example.com",
          cus_add1: "Test Address",
          cus_city: "Dhaka",
          cus_postcode: "1205",
          cus_country: "Bangladesh",
          cus_phone: "01700000000",
          product_name: "Test Product",
          product_category: "Test",
          product_profile: "general",
          shipping_method: "NO",
          num_of_item: 1,
        }),
      ).rejects.toThrow("Network error");
    });
  });

  describe("validatePayment", () => {
    it("should validate payment successfully", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          status: "VALID",
          tran_id: "TEST-001",
          val_id: "VAL-001",
          amount: "1000.00",
          currency: "BDT",
        }),
      });

      const result = await sslCommerz.validatePayment("VAL-001");

      expect(result.status).toBe("VALID");
      expect(result.tran_id).toBe("TEST-001");
    });

    it("should handle invalid payment", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          status: "INVALID_TRANSACTION",
          tran_id: "TEST-001",
        }),
      });

      const result = await sslCommerz.validatePayment("INVALID-VAL");

      expect(result.status).toBe("INVALID_TRANSACTION");
    });
  });
});
