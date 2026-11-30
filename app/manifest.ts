import type { MetadataRoute } from "next";
import { THEME_COLORS } from "@/lib/theme";

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: "ThesiSHS AI",
        short_name: "ThesiSHS",
        description: "Senior High School research management system.",
        start_url: "/dashboard",
        scope: "/",
        display: "standalone",
        // Installation metadata is static; in-page chrome follows the resolved theme.
        theme_color: THEME_COLORS.light,
        background_color: THEME_COLORS.light,
        icons: [
            { src: "/icons/thesishs-192.png?v=2", sizes: "192x192", type: "image/png" },
            { src: "/icons/thesishs-512.png?v=2", sizes: "512x512", type: "image/png" },
        ],
    };
}
