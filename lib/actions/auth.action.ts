"use server";

import { redirect } from "next/navigation";

import { createSession, deleteSession,} from "@/lib/auth/session";

import { registerUser, loginUser,} from "@/lib/services/auth.service";

import { registerSchema, loginSchema,} from "@/lib/validations/auth";

import type { AuthUser, ServiceResult, RegistrationFormState, RegistrationErrors, RegistrationField } from "@/types/auth";
import { createPendingVerification, deletePendingVerification } from "@/lib/auth/pending-verification";
import { requestVerificationAction } from "./email-verification.action";

/**
 * Handles registration form submissions.
 *
 * Responsibilities:
 * - Receive the previous form state and submitted form data.
 * - Validate the registration data using Zod.
 * - Register the user through the service layer.
 * - Establish restricted verification identity and attempt OTP delivery.
 * - Redirect to verification without creating a normal session.
 *
 * The user's role is intentionally not received from
 * the client. The service layer securely assigns the
 * Student role for public registration.
 */
export async function registerAction(
    previousState: RegistrationFormState,
    formData: FormData
): Promise<RegistrationFormState> {
    // Prevent TypeScript from reporting the parameter as unused.
    void previousState;

    // Only non-sensitive, bounded text may be returned to the browser.
    const text = (name: string, limit: number) => {
        const value = formData.get(name);
        return typeof value === "string" ? value.slice(0, limit) : "";
    };
    const values = { firstName: text("firstName", 100), lastName: text("lastName", 100), email: text("email", 320) };

    // Validate the submitted registration data.
    // Role assignment is intentionally excluded.
    const parsed = registerSchema.safeParse({
        firstName: formData.get("firstName"),
        lastName: formData.get("lastName"),
        email: formData.get("email"),
        password: formData.get("password"),
        confirmPassword: formData.get("confirmPassword"),
    });

    // Return a validation error to the client form.
    if (!parsed.success) {
        const fieldErrors: RegistrationErrors = {};
        for (const issue of parsed.error.issues) {
            const field = issue.path[0] as RegistrationField;
            if (field && !fieldErrors[field]) fieldErrors[field] = issue.message;
        }
        return {
            success: false,
            message: "Check the highlighted fields and try again.",
            fieldErrors,
            values,
        };
    }

    // Register the user through the authentication service.
    // The service determines the correct role for public users.
    const result = await registerUser(parsed.data);

    // Return the error state if registration fails.
    if (!result.success || !result.data) {
        return { ...result, values };
    }

    await deleteSession();
    await createPendingVerification({ userId: result.data.id, email: result.data.email });
    // A failed send retains the pending cookie/account and server-side resend quota.
    const delivery = await requestVerificationAction({ success: false, message: "" }, new FormData());
    redirect(delivery.success ? "/verify-email" : "/verify-email?delivery=unconfirmed");
}

/**
 * Handles login form submissions.
 *
 * Responsibilities:
 * - Receive the previous form state and submitted form data.
 * - Validate login credentials using Zod.
 * - Authenticate the user through the service layer.
 * - Create a session after successful authentication.
 * - Return errors to the form or redirect on success.
 */
export async function loginAction(
    previousState: ServiceResult<AuthUser>,
    formData: FormData
): Promise<ServiceResult<AuthUser>> {
    // Prevent TypeScript from reporting the parameter as unused.
    void previousState;

    // Validate the submitted login data.
    const parsed = loginSchema.safeParse({
        email: formData.get("email"),
        password: formData.get("password"),
    });

    // Return a validation error to the client form.
    if (!parsed.success) {
        return {
            success: false,
            message:
                parsed.error.issues[0]?.message ??
                "Invalid login information.",
        };
    }

    // Authenticate the user through the authentication service.
    const result = await loginUser(parsed.data);

    if (result.verificationRequired && result.data) {
        try {
            await deleteSession();
            await createPendingVerification({ userId: result.data.id, email: result.data.email });
        } catch { return { success: false, message: "Unable to resume verification. Please try again later." }; }
        redirect("/verify-email");
    }

    // Return the error state if authentication fails.
    if (!result.success || !result.data) {
        return result;
    }

    // Create an authenticated session.
    await createSession({
        userId: result.data.id,
        email: result.data.email,
        roleId: result.data.roleId,
    });
    await deletePendingVerification();

    // Redirect after successful login.
    redirect("/dashboard");
}

/**
 * Logs the current user out.
 *
 * Deletes the authentication session.
 * The client then redirects the user to the login page.
 */
export async function logoutAction() {
    await deleteSession();
    await deletePendingVerification();
}
