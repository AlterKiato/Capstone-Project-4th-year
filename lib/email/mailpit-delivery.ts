import "server-only";
import nodemailer from "nodemailer";
import { z } from "zod";
import { createDevelopmentVerificationDelivery, type VerificationCodeDelivery } from "./verification-delivery";

/** Opt-in local capture only. No generic SMTP URL, auth, external host or fallback. */
export function createMailpitVerificationDelivery(): VerificationCodeDelivery {
    const assertAvailable = () => {
        if (process.env.NODE_ENV !== "development" || process.env.VERCEL || process.env.THESISHS_LOCAL_MAILPIT !== "enabled")
            throw new Error("Local verification delivery is unavailable.");
    };
    assertAvailable();
    const configuredRecipient = process.env.THESISHS_LOCAL_MAILPIT_TEST_EMAIL;
    const parsedRecipient = configuredRecipient === undefined || configuredRecipient === "" ? undefined :
        z.email().max(255).safeParse(configuredRecipient.trim().toLowerCase());
    if (parsedRecipient && !parsedRecipient.success) throw new Error("Local Mailpit test-recipient configuration is unavailable.");
    const testEmail = parsedRecipient?.data;
    const origin = new URL(process.env.THESISHS_VERIFICATION_ORIGIN ?? "");
    if (origin.protocol !== "http:" || !["127.0.0.1", "localhost", "[::1]"].includes(origin.hostname) ||
        origin.username || origin.password || origin.search || origin.hash || origin.pathname !== "/")
        throw new Error("A local verification origin is required.");
    const smtp = nodemailer.createTransport({
        host: "127.0.0.1", port: 1025, secure: false, ignoreTLS: true,
        connectionTimeout: 3000, greetingTimeout: 3000, socketTimeout: 5000,
        disableFileAccess: true, disableUrlAccess: true, logger: false, debug: false,
    });
    const delivery = createDevelopmentVerificationDelivery(new URL("/verify-email", origin).href, async message => {
        assertAvailable();
        // One explicit local test identity is captured here, never forwarded externally.
        if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.invalid$/i.test(message.to) &&
            message.to.toLowerCase() !== testEmail)
            throw new Error("Local delivery requires an approved test recipient.");
        await smtp.sendMail({ from: "ThesiSHS AI <verification@thesishs.invalid>", ...message });
    });
    return { assertAvailable, sendVerificationCode: (email, code) => delivery.sendVerificationCode(email, code) };
}
