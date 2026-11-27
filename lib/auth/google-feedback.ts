/** Fixed public messages only: query parameters never become displayed provider text. */
export function googleFeedback(value: string | string[] | undefined, context: "login" | "settings" = "login") {
    if (value === "email_mismatch" && context === "settings") {
        return "Google account email does not match.\nUse the same email as your registered account.";
    }
    return value === "linked" ? "Google connected. Your password still works." : value === "cancelled" ? "Google sign-in was cancelled. Your account was not changed." :
        value === "failed" || value === "email_mismatch" ? "Google request could not be completed. Use your password or try again from Settings." : "";
}
