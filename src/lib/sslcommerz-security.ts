/**
 * SSLCommerz Security Utilities
 *
 * Provides signature verification and request validation
 * for SSLCommerz payment callbacks and IPN notifications.
 */

import crypto from 'crypto';

/**
 * Verify SSLCommerz callback signature
 *
 * SSLCommerz sends verify_sign and verify_key with callbacks.
 * This function validates that the callback data hasn't been tampered with.
 *
 * @param data - The callback data from SSLCommerz
 * @param storePassword - Your SSLCommerz store password
 * @returns boolean - Whether the signature is valid
 */
export function verifySSLCommerzSignature(
    data: Record<string, any>,
    storePassword: string
): boolean {
    const { verify_sign, verify_key } = data;

    // If no signature provided, reject the request
    if (!verify_sign || !verify_key) {
        console.error('❌ SSLCommerz: Missing signature fields (verify_sign or verify_key)');
        return false;
    }

    try {
        // verify_key contains comma-separated field names
        const keys = verify_key.split(',');

        // Concatenate values in the order specified by verify_key
        let signatureString = '';
        for (const key of keys) {
            const value = data[key];
            signatureString += value !== undefined && value !== null ? String(value) : '';
        }

        // Append store password
        signatureString += storePassword;

        // Generate MD5 hash
        const expectedSign = crypto
            .createHash('md5')
            .update(signatureString)
            .digest('hex');

        const isValid = verify_sign === expectedSign;

        if (!isValid) {
            console.error('❌ SSLCommerz: Signature mismatch - REJECTING request', {
                expected: expectedSign,
                received: verify_sign,
                verify_key: verify_key,
            });
        }

        return isValid;
    } catch (error) {
        console.error('❌ SSLCommerz: Signature verification error - REJECTING request', error);
        return false;
    }
}

/**
 * Sanitize SSLCommerz response before logging or returning to client
 * Removes sensitive fields that could expose credentials
 */
export function sanitizeSSLCommerzResponse(response: Record<string, any>): Record<string, any> {
    const sanitized = { ...response };

    const sensitiveFields = [
        'store_passwd',
        'store_password',
        'password',
        'secret',
        'api_key',
        'apikey',
    ];

    for (const field of sensitiveFields) {
        if (field in sanitized) {
            sanitized[field] = '[REDACTED]';
        }
    }

    return sanitized;
}

/**
 * Generate a cryptographically secure transaction ID
 */
export function generateSecureTransactionId(prefix: string = 'SP-PAY'): string {
    const timestamp = Date.now();
    const randomBytes = crypto.randomBytes(8).toString('hex');
    return `${prefix}-${timestamp}-${randomBytes}`;
}

/**
 * Get store password from environment
 */
export function getStorePassword(): string {
    const password = process.env.SSLCOMMERZ_STORE_PASS;
    if (!password) {
        throw new Error('SSLCOMMERZ_STORE_PASS environment variable not set');
    }
    return password;
}
