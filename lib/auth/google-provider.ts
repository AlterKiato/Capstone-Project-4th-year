import "server-only";
import * as oidc from "openid-client";
import { z } from "zod";
import type { GoogleAuthConfiguration } from "./google-config";
import { googleSubjectSchema } from "./google-flow";
import { logGoogleFailure, type GoogleDiagnosticStage } from "./google-diagnostics";

const issuer = "https://accounts.google.com";
const endpoints = { issuer, authorization_endpoint: `${issuer}/o/oauth2/v2/auth`,
    token_endpoint: "https://oauth2.googleapis.com/token", jwks_uri: "https://www.googleapis.com/oauth2/v3/certs" };
function configuration(settings: GoogleAuthConfiguration, observe?: (endpoint: "token" | "jwks", status?: number) => void) {
    const config = new oidc.Configuration(endpoints, settings.clientId,
        { client_secret: settings.clientSecret, id_token_signed_response_alg: "RS256" }, oidc.ClientSecretPost(settings.clientSecret));
    oidc.enableNonRepudiationChecks(config);
    config.timeout = 5;
    config[oidc.customFetch] = async (url, options) => {
        if (![endpoints.token_endpoint, endpoints.jwks_uri].includes(String(url))) throw new Error("Google unavailable.");
        const endpoint = String(url) === endpoints.token_endpoint ? "token" : "jwks";
        observe?.(endpoint);
        const response = await fetch(url, { ...options, body: options.body instanceof Uint8Array ? new Uint8Array(options.body).buffer : options.body,
            redirect: "error", cache: "no-store",
            signal: options?.signal ? AbortSignal.any([options.signal, AbortSignal.timeout(5000)]) : AbortSignal.timeout(5000) });
        observe?.(endpoint, response.status);
        return response;
    };
    return config;
}
export async function googleAuthorizationUrl(settings: GoogleAuthConfiguration, context: { state: string; nonce: string; verifier: string }) {
    return oidc.buildAuthorizationUrl(configuration(settings), { redirect_uri: settings.redirectUri,
        response_type: "code", scope: "openid email", state: context.state, nonce: context.nonce,
        code_challenge: await oidc.calculatePKCECodeChallenge(context.verifier), code_challenge_method: "S256", prompt: "select_account" }).href;
}
export async function exchangeGoogleIdentity(settings: GoogleAuthConfiguration, callback: URL,
    context: { state: string; nonce: string; verifier: string }) {
    let stage: GoogleDiagnosticStage = "token_exchange";
    let endpoint: "token" | "jwks" | undefined;
    let httpStatus: number | undefined;
    try {
        const config = configuration(settings, (requestEndpoint, status) => {
            endpoint = requestEndpoint;
            httpStatus = status;
            stage = requestEndpoint === "jwks" || status === 200 ? "identity_validation" : "token_exchange";
        });
        const tokens = await oidc.authorizationCodeGrant(config, callback, {
            expectedState: context.state, expectedNonce: context.nonce, pkceCodeVerifier: context.verifier, idTokenExpected: true,
        });
        const claims = tokens.claims();
        if (!claims || (claims.azp !== undefined && claims.azp !== settings.clientId) ||
            (Array.isArray(claims.aud) && claims.aud.length > 1 && claims.azp !== settings.clientId)) throw new Error("Google unavailable.");
        const subject = googleSubjectSchema.parse(claims.sub);
        // Email is used only for deliberate linking. Subsequent login uses the stable subject.
        const email = claims.email_verified === true && z.email().max(255).safeParse(claims.email).success ? String(claims.email) : undefined;
        return { subject, email };
    } catch (error) {
        logGoogleFailure(stage, "exception", { error, endpoint, httpStatus });
        throw error;
    }
}
