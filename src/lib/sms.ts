/**
 * SMS Service using SendMySMS.net Gateway
 *
 * Required environment variables:
 * - SMS_API_USER: Your sendmysms.net username
 * - SMS_API_KEY: Your API key
 * - SMS_API_URL: API endpoint (default: https://sendmysms.net/api.php)
 */

interface SMSResponse {
    status: "OK" | "ERROR";
    response: string;
}

interface SendSMSResult {
    success: boolean;
    message: string;
}

/**
 * Send an SMS message using SendMySMS.net API
 */
export async function sendSMS(to: string, message: string): Promise<SendSMSResult> {
    const apiUser = process.env.SMS_API_USER;
    const apiKey = process.env.SMS_API_KEY;
    const apiUrl = process.env.SMS_API_URL || "https://sendmysms.net/api.php";

    if (!apiUser || !apiKey) {
        console.error("SMS API credentials not configured");
        return {
            success: false,
            message: "SMS service not configured",
        };
    }

    try {
        // Normalize phone number (remove +88 prefix if present, ensure it starts with 0)
        let normalizedPhone = to.replace(/\s/g, "").replace(/^\+88/, "");
        if (!normalizedPhone.startsWith("0")) {
            normalizedPhone = "0" + normalizedPhone;
        }

        // Build query parameters
        const params = new URLSearchParams({
            user: apiUser,
            key: apiKey,
            to: normalizedPhone,
            msg: message,
        });

        const response = await fetch(`${apiUrl}?${params.toString()}`, {
            method: "GET",
        });

        const data: SMSResponse = await response.json();

        if (data.status === "OK") {
            return {
                success: true,
                message: data.response,
            };
        } else {
            console.error("SMS sending failed:", data.response);
            return {
                success: false,
                message: data.response || "Failed to send SMS",
            };
        }
    } catch (error) {
        console.error("SMS API error:", error);
        return {
            success: false,
            message: "Failed to connect to SMS service",
        };
    }
}

/**
 * Generate a 6-digit OTP
 */
export function generateOTP(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Send OTP via SMS
 */
export async function sendOTP(phoneNumber: string, otp: string): Promise<SendSMSResult> {
    const message = `Your KarigorHaat verification code is: ${otp}. This code expires in 10 minutes.`;
    return sendSMS(phoneNumber, message);
}
