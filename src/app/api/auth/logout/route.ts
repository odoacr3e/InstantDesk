
import { NextRequest, NextResponse } from "next/server";
import { logout } from "@/lib/auth";

export async function POST(req: NextRequest) {
    const origin = req.headers.get("origin");

    if (!origin || origin !== req.nextUrl.origin)
        return NextResponse.json({ error: "Richiesta non autorizzata" }, { status: 403 });

    try {
        await logout();
        return NextResponse.json({ ok: true });
    } catch (error) {
        console.error("Errore logout:", error);
        return NextResponse.json({ error: "Errore durante il logout" }, { status: 500 });
    }
}