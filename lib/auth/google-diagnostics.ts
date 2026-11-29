import "server-only";

const stages = ["callback", "attempt_consumption", "session_revalidation", "context_decryption",
    "token_exchange", "identity_validation", "post_exchange_rate_limit", "account_revalidation", "persistence"] as const;
export type GoogleDiagnosticStage = typeof stages[number];
const outcomes = ["exception", "rejected", "limited_or_unavailable", "account_ineligible", "attempt_invalid",
    "link_binding_invalid", "email_mismatch", "login_binding_invalid"] as const;
type Outcome = typeof outcomes[number];
const errorClasses: Readonly<Record<string, string>> = {
    OAUTH_RESPONSE_BODY_ERROR: "provider_rejected", OAUTH_WWW_AUTHENTICATE_CHALLENGE: "provider_rejected",
    OAUTH_AUTHORIZATION_RESPONSE_ERROR: "provider_rejected",
    OAUTH_TIMEOUT: "timeout", OAUTH_ABORT: "aborted",
    OAUTH_JWT_TIMESTAMP_CHECK_FAILED: "identity_validation_failed",
    OAUTH_JWT_CLAIM_COMPARISON_FAILED: "identity_validation_failed",
    OAUTH_KEY_SELECTION_FAILED: "identity_validation_failed",
    OAUTH_INVALID_RESPONSE: "invalid_provider_response", OAUTH_PARSE_ERROR: "invalid_provider_response",
    OAUTH_RESPONSE_IS_NOT_JSON: "invalid_provider_response", OAUTH_RESPONSE_IS_NOT_CONFORM: "invalid_provider_response",
    OAUTH_JSON_ATTRIBUTE_COMPARISON_FAILED: "invalid_provider_response",
    OAUTH_UNSUPPORTED_OPERATION: "unsupported_operation",
    ERR_JWT_EXPIRED: "expired", ERR_JWT_CLAIM_VALIDATION_FAILED: "validation_failed",
    ERR_JWE_DECRYPTION_FAILED: "decryption_failed", ERR_JWE_INVALID: "validation_failed",
    ERR_JWS_SIGNATURE_VERIFICATION_FAILED: "identity_validation_failed",
    ERR_JWS_INVALID: "identity_validation_failed", ERR_JWT_INVALID: "identity_validation_failed",
};
const sqlstates = new Set(["42501", "23505", "23503", "23514", "40001", "40P01", "55P03", "57014",
    "08001", "08003", "08006", "53300", "57P01"]);
const providerErrors = new Set(["invalid_client", "invalid_grant", "invalid_request", "unauthorized_client",
    "unsupported_grant_type", "invalid_scope", "access_denied", "server_error", "temporarily_unavailable"]);

/** Never serialize an exception, message, stack, response body, URL or account/flow identifier. */
export function logGoogleFailure(stage: GoogleDiagnosticStage, outcome: Outcome,
    details: { error?: unknown; httpStatus?: number; endpoint?: "token" | "jwks" } = {}) {
    // Diagnostics must never affect redirects, return values, rollback or exception identity.
    try {
        const record: Record<string, string | number> = {
            event: "google_auth_failure",
            stage: stages.includes(stage) ? stage : "callback",
            outcome: outcomes.includes(outcome) ? outcome : "exception",
        };
        if (details.endpoint === "token" || details.endpoint === "jwks") record.provider_endpoint = details.endpoint;
        if (Number.isInteger(details.httpStatus) && details.httpStatus! >= 100 && details.httpStatus! <= 599)
            record.provider_http_status = details.httpStatus!;
        let current = details.error;
        // Drizzle can wrap the driver's SQLSTATE in cause. Never copy any other cause fields.
        for (let depth = 0; depth < 4 && current && typeof current === "object"; depth++) {
            const error = current as { code?: unknown; name?: unknown; error?: unknown; status?: unknown; cause?: unknown };
            const code = error.code;
            if (typeof code === "string" && Object.hasOwn(errorClasses, code)) {
                record.error_classification = errorClasses[code];
                record.error_code = code;
            } else if (typeof code === "string" && sqlstates.has(code)) {
                record.error_classification = "database_error";
                record.sqlstate = code;
            } else if (!record.error_classification && (error.name === "TimeoutError" || error.name === "AbortError")) {
                record.error_classification = error.name === "TimeoutError" ? "timeout" : "aborted";
            }
            if (code === "OAUTH_RESPONSE_BODY_ERROR") {
                // Installed oauth4webapi ResponseBodyError (re-exported by openid-client):
                // .error is the OAuth identifier; .code is the generic library code.
                // .cause contains the parsed response: never serialize it or its descriptions.
                const identifier = error.error;
                record.provider_error = typeof identifier !== "string" ? "unavailable" :
                    providerErrors.has(identifier) ? identifier : "unrecognized";
                const status = error.status;
                if (!record.provider_http_status && typeof status === "number" && Number.isInteger(status) && status >= 100 && status <= 599)
                    record.provider_http_status = status;
            }
            current = error.cause;
        }
        if (record.outcome === "exception" && !record.error_classification) record.error_classification = "unclassified";
        console.warn(JSON.stringify(record));
    } catch { /* Logging is best effort and never changes authentication behavior. */ }
}
