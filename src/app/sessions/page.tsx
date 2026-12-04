import type { Metadata } from "next";
import { Suspense } from "react";
import { SessionsClient } from "@/app/components/sessions/SessionsClient";

export const metadata: Metadata = {
    title: "Sessions",
    description: "Private ColorWall session replay telemetry.",
    robots: {
        index: false,
        follow: false,
        nocache: true,
    },
};

export default function SessionsPage() {
    return (
        <Suspense fallback={null}>
            <SessionsClient />
        </Suspense>
    );
}
