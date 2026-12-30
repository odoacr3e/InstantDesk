import { NextResponse, type NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth";

export async function proxy(req: NextRequest) {
    const token = req.cookies.get("jwt_token")?.value;
    const auth = await verifyToken(token);

    if (!auth.ok)
        return NextResponse.redirect(new URL("/login", req.url));

    return NextResponse.next();
}

export const config = {
    matcher: [
        "/((?!login|register|api|_next/static|_next/image|favicon.ico|.*\\..*).*)",
    ],
};