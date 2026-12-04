import type { Metadata } from "next";
import { SessionsClient } from "@/app/components/sessions/SessionsClient";

export const metadata: Metadata = {
    title: "Sessions",
    description: "First-party ColorWall session replay and interaction telemetry.",
};

export default function SessionsPage() {
    return <SessionsClient />;
}
