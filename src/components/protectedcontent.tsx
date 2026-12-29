import "server-only";

import { redirect } from "next/navigation";
import { checkJwt } from "@/lib/auth";
import { hasApiKey } from "@/lib/query";
import ApiKeyModal from "@/components/auth/apikeymodal";

export default async function ProtectedContent({
    children,
}: {
    children: React.ReactNode;
}) {
    const auth = await checkJwt();

    if (!auth.ok)
        redirect("/login");

    const configured = await hasApiKey(auth.user.id);

    return (
        <>
            {children}
            {!configured && <ApiKeyModal />}
        </>
    );
}