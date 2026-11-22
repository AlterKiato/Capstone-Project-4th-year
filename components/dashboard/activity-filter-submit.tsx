"use client";

import { useFormStatus } from "react-dom";

export default function ActivityFilterSubmit() {
    const { pending } = useFormStatus();
    return <button type="submit" disabled={pending} aria-busy={pending}>
        {pending ? "Updating activity..." : "Apply filters"}
    </button>;
}
