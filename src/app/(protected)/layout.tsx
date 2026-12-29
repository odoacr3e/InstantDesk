import { Suspense } from "react";
import ProtectedContent from "@/components/protectedcontent";

export default function ProtectedLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <Suspense fallback={null}>
            <ProtectedContent>{children}</ProtectedContent>
        </Suspense>
    );
}