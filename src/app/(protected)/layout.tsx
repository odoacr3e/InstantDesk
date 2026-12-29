import { Suspense } from "react";
import ProtectedContent from "@/components/protectedcontent";

export default function ProtectedLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <Suspense fallback={<div>Caricamento...</div>}>
            <ProtectedContent>
                {children}
            </ProtectedContent>
        </Suspense>
    );
}