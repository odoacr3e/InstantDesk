import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth";
import {
    getCurrentUser,
    hasApiKey,
    connectFreshdeskAgent
} from "@/lib/query";

type FreshdeskAgent = {
    id: number;
    type: string;
    contact: {
        name: string;
        email: string;
    };
};

// Verifica la struttura della risposta Freshdesk
function isFreshdeskAgent(data: unknown): data is FreshdeskAgent {

    if (typeof data !== "object" || data === null)
        return false;

    if (!("id" in data) ||
        typeof data.id !== "number" ||
        !Number.isSafeInteger(data.id) ||
        data.id <= 0)
        return false;

    if (!("type" in data) ||
        typeof data.type !== "string" ||
        !data.type.trim())
        return false;

    if (!("contact" in data) ||
        typeof data.contact !== "object" ||
        data.contact === null)
        return false;

    const contact = data.contact;

    if (!("name" in contact) ||
        typeof contact.name !== "string" ||
        !contact.name.trim())
        return false;

    if (!("email" in contact) ||
        typeof contact.email !== "string" ||
        !contact.email.trim())
        return false;

    return true;
}

export const POST = withAuth(async (req, _ctx, user) => {

    // ---------- Configurazione ----------

    const domain = process.env.FRESHDESK_DOMAIN;

    if (!domain || !/^[a-z0-9-]+\.freshdesk\.com$/i.test(domain)) {
        return NextResponse.json(
            { error: "Dominio Freshdesk non configurato correttamente" },
            { status: 500 }
        );
    }

    // ---------- Controllo origine ----------

    const origin = req.headers.get("origin");

    if (!origin || origin !== req.nextUrl.origin) {
        return NextResponse.json(
            { error: "Richiesta non autorizzata" },
            { status: 403 }
        );
    }

    // ---------- Lettura body ----------

    let body: unknown;

    try {
        body = await req.json();
    } catch {
        return NextResponse.json(
            { error: "JSON non valido" },
            { status: 400 }
        );
    }

    if (
        typeof body !== "object" ||
        body === null ||
        !("apiKey" in body) ||
        typeof body.apiKey !== "string"
    ) {
        return NextResponse.json(
            { error: "Chiave API mancante o non valida" },
            { status: 400 }
        );
    }

    const apiKey = body.apiKey.trim();

    if (!apiKey || apiKey.length > 512) {
        return NextResponse.json(
            { error: "Chiave API non valida" },
            { status: 400 }
        );
    }

    // true = sostituisce una chiave già salvata (ad esempio dopo un reset su Freshdesk)
    const replace = "replace" in body && body.replace === true;

    try {

        const currentUser = await getCurrentUser();

        if (!currentUser) {
            return NextResponse.json(
                { error: "Utente non trovato" },
                { status: 404 }
            );
        }

        // ---------- Chiave già presente ----------

        const configured = await hasApiKey(user.id);

        if (configured && !replace) {
            return NextResponse.json(
                { error: "Account Freshdesk già configurato" },
                { status: 409 }
            );
        }

        // ---------- Verifica della chiave su Freshdesk ----------

        const credentials = Buffer
            .from(`${apiKey}:X`)
            .toString("base64");

        const response = await fetch(
            `https://${domain}/api/v2/agents/me`,
            {
                method: "GET",
                headers: {
                    Authorization: `Basic ${credentials}`,
                    Accept: "application/json"
                },
                cache: "no-store",
                signal: AbortSignal.timeout(10000)
            }
        );

        if (response.status === 401) {
            return NextResponse.json(
                { error: "Chiave API Freshdesk non valida" },
                { status: 400 }
            );
        }

        if (response.status === 403) {
            return NextResponse.json(
                { error: "Accesso Freshdesk non autorizzato" },
                { status: 403 }
            );
        }

        if (response.status === 429) {
            return NextResponse.json(
                { error: "Limite richieste Freshdesk raggiunto. Riprova più tardi." },
                { status: 429 }
            );
        }

        if (!response.ok) {
            return NextResponse.json(
                { error: "Impossibile recuperare i dati da Freshdesk" },
                { status: 502 }
            );
        }

        const agent: unknown = await response.json();

        if (!isFreshdeskAgent(agent)) {
            return NextResponse.json(
                { error: "Dati agente Freshdesk non validi" },
                { status: 502 }
            );
        }

        // ---------- La chiave deve essere dello stesso account ----------

        const freshdeskEmail = agent.contact.email
            .trim()
            .toLowerCase();

        const instantdeskEmail = currentUser.email
            .trim()
            .toLowerCase();

        if (freshdeskEmail !== instantdeskEmail) {
            return NextResponse.json(
                {
                    error: "La chiave API appartiene a un account Freshdesk con email diversa da quella utilizzata su InstantDesk"
                },
                { status: 403 }
            );
        }

        // ---------- Salvataggio ----------

        const updatedUser = await connectFreshdeskAgent(
            user.id,
            apiKey,
            {
                id: agent.id,
                name: agent.contact.name,
                type: agent.type
            }
        );

        return NextResponse.json(
            {
                message: replace
                    ? "Chiave API aggiornata correttamente"
                    : "Account Freshdesk collegato correttamente",
                user: updatedUser,
                freshdeskAgentId: agent.id
            },
            { status: 200 }
        );

    } catch (error) {

        if (
            error instanceof Error &&
            error.name === "TimeoutError"
        ) {
            return NextResponse.json(
                { error: "Freshdesk non ha risposto entro il tempo previsto" },
                { status: 504 }
            );
        }

        console.error(
            "Errore collegamento Freshdesk:",
            error instanceof Error ? error.name : "Unknown error"
        );

        return NextResponse.json(
            { error: "Errore interno durante il collegamento Freshdesk" },
            { status: 500 }
        );
    }
});