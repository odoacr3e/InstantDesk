import "server-only";

export type FreshdeskTicket = {
    id: number;
    subject: string;
    status: number;
    priority: number;
    created_at: string;
    updated_at: string;
};

export type WaitingTicket = FreshdeskTicket & {
    customer_replied_at: string; // data dell'ultimo messaggio del cliente
};

type Conversation = {
    id: number;
    incoming: boolean;
    private: boolean;
    from_email: string | null;
    created_at: string;
};

export const PAGE_SIZE = 30;
export const MAX_PAGES = 10; // limite della ricerca Freshdesk

// Stati "attivi": 2 = Aperto, 3 = In attesa, 6 = In attesa del cliente, 7 = In attesa di terzi.
// Risolto (4) e Chiuso (5) sono esclusi.
export const ACTIVE_STATUSES = [2, 3, 6, 7];

// Indirizzo con cui rispondiamo noi: i messaggi inviati da qui NON sono del cliente
const SUPPORT_EMAIL = (
    process.env.SUPPORT_EMAIL ?? "assistenza@e-vt.it"
).toLowerCase();

export class FreshdeskError extends Error {
    constructor(public status: number) {
        super(`Freshdesk ${status}`);
    }
}

function getDomain() {
    return process.env.FRESHDESK_DOMAIN
        ?.trim()
        .replace(/^https?:\/\//i, "")
        .replace(/\/.*$/, "");
}

export async function freshdeskFetch(path: string, apiKey: string) {
    const domain = getDomain();
    if (!domain) throw new Error("FRESHDESK_DOMAIN non configurato");

    const credentials = Buffer.from(`${apiKey}:X`).toString("base64");

    return fetch(`https://${domain}/api/v2${path}`, {
        headers: {
            Authorization: `Basic ${credentials}`,
            Accept: "application/json",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
    });
}

// Link al ticket su Freshdesk
export function ticketUrl(id: number) {
    return `https://${getDomain()}/a/tickets/${id}`;
}

// ---------- Assegnati a me (una pagina) ----------

export async function getAssignedTickets(
    apiKey: string,
    agentId: number,
    page = 1
): Promise<{ tickets: FreshdeskTicket[]; total: number }> {
    const statuses = ACTIVE_STATUSES.map((s) => `status:${s}`).join(" OR ");
    const query = `"agent_id:${agentId} AND (${statuses})"`;

    const res = await freshdeskFetch(
        `/search/tickets?query=${encodeURIComponent(query)}&page=${page}`,
        apiKey
    );

    if (!res.ok) throw new FreshdeskError(res.status);

    const data = await res.json();

    return {
        total: data.total ?? 0,
        tickets: (data.results as FreshdeskTicket[]).map((t) => ({
            id: t.id,
            subject: t.subject,
            status: t.status,
            priority: t.priority,
            created_at: t.created_at,
            updated_at: t.updated_at,
        })),
    };
}

// ---------- Assegnati a me (tutte le pagine) ----------

async function getAllAssignedTickets(apiKey: string, agentId: number) {
    const first = await getAssignedTickets(apiKey, agentId, 1);
    const pages = Math.min(Math.ceil(first.total / PAGE_SIZE), MAX_PAGES);

    const all = [...first.tickets];
    for (let p = 2; p <= pages; p++) {
        const next = await getAssignedTickets(apiKey, agentId, p);
        all.push(...next.tickets);
    }
    return all;
}

// ---------- Conversazioni di un ticket ----------

async function getConversations(
    apiKey: string,
    ticketId: number
): Promise<Conversation[]> {
    const all: Conversation[] = [];

    for (let page = 1; page <= 5; page++) {
        const res = await freshdeskFetch(
            `/tickets/${ticketId}/conversations?per_page=100&page=${page}`,
            apiKey
        );

        if (!res.ok) throw new FreshdeskError(res.status);

        const data = (await res.json()) as Conversation[];
        all.push(...data);

        if (data.length < 100) break;
    }

    return all;
}

// true se il messaggio è del cliente, false se è nostro
function isFromCustomer(c: Conversation) {
    const from = c.from_email?.toLowerCase();
    if (from) return !from.includes(SUPPORT_EMAIL);
    return c.incoming; // se manca l'indirizzo mi affido al flag di Freshdesk
}

// Esegue fn su tutti gli elementi, al massimo `limit` richieste alla volta
async function mapLimit<T, R>(
    items: T[],
    limit: number,
    fn: (item: T) => Promise<R>
): Promise<R[]> {
    const results: R[] = new Array(items.length);
    let next = 0;

    async function worker() {
        while (next < items.length) {
            const i = next++;
            results[i] = await fn(items[i]);
        }
    }

    await Promise.all(
        Array.from({ length: Math.min(limit, items.length) }, worker)
    );

    return results;
}

// ---------- Da rispondere: ultimo messaggio pubblico del cliente ----------

export async function getTicketsAwaitingReply(
    apiKey: string,
    agentId: number
): Promise<WaitingTicket[]> {
    const tickets = await getAllAssignedTickets(apiKey, agentId);

    const checked = await mapLimit(tickets, 5, async (t) => {
        const conversations = (await getConversations(apiKey, t.id))
            .filter((c) => !c.private) // le note private non contano
            .sort(
                (a, b) =>
                    new Date(a.created_at).getTime() -
                    new Date(b.created_at).getTime()
            );

        const last = conversations[conversations.length - 1];

        // Nessuna risposta pubblica: l'ultimo messaggio è la richiesta del cliente
        if (!last) return { ...t, customer_replied_at: t.created_at };

        return isFromCustomer(last)
            ? { ...t, customer_replied_at: last.created_at }
            : null;
    });

    return checked
        .filter((t): t is WaitingTicket => t !== null)
        .sort(
            (a, b) =>
                new Date(a.customer_replied_at).getTime() -
                new Date(b.customer_replied_at).getTime()
        ); // i più vecchi prima
}