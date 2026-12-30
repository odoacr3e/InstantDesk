import { NextResponse, type NextRequest } from "next/server";
import jwt from "jsonwebtoken";
import { verifyToken } from "@/lib/auth";

export async function proxy(req: NextRequest) {
    const token = req.cookies.get("jwt_token")?.value;
    const auth = await verifyToken(token);

    // console.log("PROXY →", {
    //     token: token ? "presente" : "ASSENTE",
    //     payload: token ? jwt.decode(token) : null,
    //     auth,
    // });

    if (!auth.ok)
        return NextResponse.redirect(new URL("/login", req.url));

    return NextResponse.next();
}

export const config = {
    matcher: ["/", "/me"],
};