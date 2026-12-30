import "server-only";

import { cache } from "react";
import redis from "./redis";

export type FreshdeskTicket = {
    id: number;
    subject: string;
    status: number;
    priority: number;
    responder_id?: number | null;
    created_at: string;
    updated_at: string;
};

export type WaitingTicket = FreshdeskTicket & {
    customer_replied_at: string; // data dell'ultimo messaggio del cliente
};

export type NoteTicket = FreshdeskTicket & {
    assigned_to_me: boolean; // false = ticket di un collega in cui sei destinatario della nota
    note_at: string; // data dell'ultima nota di un collega
    note_author: string | null; // nome di chi l'ha scritta
    note_preview: string; // primi caratteri della nota
};

export type FreshdeskStatus = {
    id: number;
    label: string; // nome come lo vede l'agente, ad esempio "In lavorazione"
    active: boolean; // false per Risolto (4) e Chiuso (5)
};

type Conversation = {
    id: number;
    incoming: boolean;
    private: boolean;
    source?: number;
    from_email: string | null;
    to_emails?: string[] | null;
    cc_emails?: string[] | null;
    bcc_emails?: string[] | null;
    support_email?: string | null;
    user_id?: number;
    body_text?: string | null; // testo del messaggio, senza HTML
    body?: string | null; // versione HTML, usata se body_text è vuoto
    created_at: string;
};

export const PAGE_SIZE = 30;
export const MAX_PAGES = 10; // limite della ricerca Freshdesk

// Stati "attivi": 2 = Aperto, 3 = In attesa, 6 = In attesa del cliente,
// 7 = In attesa di terzi, 8 = In lavorazione.
// Risolto (4) e Chiuso (5) sono esclusi.
export const ACTIVE_STATUSES = [2, 3, 6, 7, 8];
const CLOSED_STATUSES = [4, 5];

// Note in attesa: oltre ai ticket assegnati a me, si controllano anche i ticket
// aggiornati negli ultimi N giorni, per trovare le note in cui sono destinatario.
export const NOTES_SCAN_DAYS = Number(process.env.NOTES_SCAN_DAYS ?? 30);
const NOTES_SCAN_MAX_TICKETS = Number(process.env.NOTES_SCAN_MAX_TICKETS ?? 150);

// Sui ticket assegnati a me conta qualsiasi nota di un collega.
// Metti true per richiedere che io sia tra i destinatari anche lì.
const ASSIGNED_NEEDS_RECIPIENT = false;

// Indirizzo con cui rispondiamo noi: i messaggi inviati da qui NON sono del cliente
const SUPPORT_EMAIL = (
    process.env.SUPPORT_EMAIL ?? "assistenza@e-vt.it"
).toLowerCase();

export class FreshdeskError extends Error {
    constructor(public status: number) {
        super(`Freshdesk ${status}`);
    }
}

// true se l'errore è l'interruzione che Next.js genera quando finisce il prerender.
// Non è un errore vero: va rilanciato, non gestito.
export function isPrerenderAbort(e: unknown) {
    return (
        typeof e === "object" &&
        e !== null &&
        (e as { digest?: unknown }).digest === "HANGING_PROMISE_REJECTION"
    );
}

function getDomain() {
    return process.env.FRESHDESK_DOMAIN
        ?.trim()
        .replace(/^https?:\/\//i, "")
        .replace(/\/.*$/, "");
}

// ---------- Richieste a Freshdesk (con nuovo tentativo sul 429) ----------

const MAX_RETRIES = 2;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function freshdeskFetch(path: string, apiKey: string) {
    const domain = getDomain();
    if (!domain) throw new Error("FRESHDESK_DOMAIN non configurato");

    const credentials = Buffer.from(`${apiKey}:X`).toString("base64");

    for (let attempt = 0; ; attempt++) {
        const res = await fetch(`https://${domain}/api/v2${path}`, {
            headers: {
                Authorization: `Basic ${credentials}`,
                Accept: "application/json",
            },
            cache: "no-store",
            signal: AbortSignal.timeout(10000),
        });

        if (res.status !== 429 || attempt >= MAX_RETRIES) return res;

        // Attende il tempo indicato da Freshdesk (o 5 secondi), al massimo 15
        const retryAfter = Number(res.headers.get("retry-after"));
        await sleep(Math.min(retryAfter > 0 ? retryAfter : 5, 15) * 1000);
    }
}

// Link al ticket su Freshdesk
export function ticketUrl(id: number) {
    return `https://${getDomain()}/a/tickets/${id}`;
}

// Pagina iniziale del portale Freshdesk (null se il dominio non è configurato)
export function portalUrl() {
    const domain = getDomain();
    return domain ? `https://${domain}` : null;
}

// ---------- Stati dei ticket (letti da Freshdesk) ----------

const STATUS_CACHE_TTL = 60 * 60; // gli stati cambiano di rado

export async function getAllStatus(apiKey: string): Promise<FreshdeskStatus[]> {
    const key = `fd:status:${getDomain()}`;

    try {
        const hit = await redis.get(key);
        if (hit) return JSON.parse(hit) as FreshdeskStatus[];
    } catch {
        // Redis non raggiungibile: si continua senza cache
    }

    const res = await freshdeskFetch("/ticket_fields", apiKey);
    if (!res.ok) throw new FreshdeskError(res.status);

    const fields = (await res.json()) as { name: string; choices?: unknown }[];
    const choices = fields.find((f) => f.name === "status")?.choices;

    const statuses: FreshdeskStatus[] = [];

    // Formato che ricordo: { "2": ["Open", "Open"], "8": ["In lavorazione", "..."] }
    // dove il primo testo è il nome per l'agente.
    if (choices && typeof choices === "object" && !Array.isArray(choices)) {
        for (const [rawId, value] of Object.entries(choices as Record<string, unknown>)) {
            const id = Number(rawId);
            const label = Array.isArray(value) ? value[0] : value;

            if (Number.isInteger(id) && typeof label === "string")
                statuses.push({ id, label, active: !CLOSED_STATUSES.includes(id) });
        }
    }

    if (statuses.length === 0)
        throw new Error("Stati non trovati nella risposta di ticket_fields");

    statuses.sort((a, b) => a.id - b.id);

    try {
        await redis.set(key, JSON.stringify(statuses), "EX", STATUS_CACHE_TTL);
    } catch {
        // la cache è solo un'ottimizzazione
    }

    return statuses;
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
// cache(): nella stessa richiesta la ricerca parte una volta sola,
// anche se la chiamano sia "Da rispondere" sia "Note in attesa".

const getAllAssignedTickets = cache(
    async (apiKey: string, agentId: number): Promise<FreshdeskTicket[]> => {
        const first = await getAssignedTickets(apiKey, agentId, 1);
        const pages = Math.min(Math.ceil(first.total / PAGE_SIZE), MAX_PAGES);

        const all = [...first.tickets];
        for (let p = 2; p <= pages; p++) {
            const next = await getAssignedTickets(apiKey, agentId, p);
            all.push(...next.tickets);
        }
        return all;
    }
);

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

// ---------- Cache delle conversazioni ----------
// Le conversazioni di un ticket cambiano solo quando cambia updated_at:
// la chiave contiene entrambi, quindi un ticket modificato viene riletto da solo.

const CONV_CACHE_TTL = 60 * 60; // secondi: rete di sicurezza
const TEXT_LIMIT = 2000; // caratteri di testo salvati per messaggio

function slimConversation(c: Conversation): Conversation {
    return {
        id: c.id,
        incoming: c.incoming,
        private: c.private,
        source: c.source,
        from_email: c.from_email,
        to_emails: c.to_emails,
        cc_emails: c.cc_emails,
        bcc_emails: c.bcc_emails,
        user_id: c.user_id,
        created_at: c.created_at,
        body_text: conversationText(c).slice(0, TEXT_LIMIT),
    };
}

async function getConversationsCached(
    apiKey: string,
    ticket: { id: number; updated_at: string }
): Promise<Conversation[]> {
    const key = `fd:conv:${getDomain()}:${ticket.id}:${ticket.updated_at}`;

    try {
        const hit = await redis.get(key);
        if (hit) return JSON.parse(hit) as Conversation[];
    } catch {
        // Redis non raggiungibile: si continua senza cache
    }

    const slim = (await getConversations(apiKey, ticket.id)).map(slimConversation);

    try {
        await redis.set(key, JSON.stringify(slim), "EX", CONV_CACHE_TTL);
    } catch {
        // la cache è solo un'ottimizzazione
    }

    return slim;
}

// ---------- Riconoscimento dei messaggi ----------

// Nota privata creata da Freshdesk quando un altro ticket viene unito a questo:
// "I ticket con ID 4783 sono stati uniti in questo ticket."
const MERGE_NOTE = /\bunit[oi]\s+in\s+questo\s+ticket\b/i;

// Contenuto del ticket assorbito, anch'esso salvato come nota privata:
// "Unito dal ticket 4783 ..."
const MERGED_CONTENT = /^\s*unito\s+dal\s+ticket\b/i;

function conversationText(c: Conversation) {
    return c.body_text ?? c.body?.replace(/<[^>]*>/g, " ") ?? "";
}

// Solo la nota "...uniti in questo ticket": usata da "Da rispondere".
// Conta solo se è PRIVATA: un cliente non può far sparire un ticket
// scrivendo quella frase in un messaggio pubblico.
function isMergeNote(c: Conversation) {
    return c.private && MERGE_NOTE.test(conversationText(c));
}

// Entrambe le note create dall'unione: usata da "Note in attesa"
function isMergeArtifact(c: Conversation) {
    const text = conversationText(c);
    return c.private && (MERGE_NOTE.test(text) || MERGED_CONTENT.test(text));
}

// true se il messaggio è del cliente, false se è nostro
function isFromCustomer(c: Conversation) {
    if (!c.incoming) return false; // inviato da un agente

    const from = c.from_email?.toLowerCase();
    if (from?.includes(SUPPORT_EMAIL)) return false;

    return true;
}

function byDate(a: Conversation, b: Conversation) {
    return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
}

// "Nome Cognome" <mail@dominio.it> → mail@dominio.it
function extractEmail(value: string) {
    const match = value.match(/<([^>]+)>/);
    return (match ? match[1] : value).trim().toLowerCase();
}

// Nota = solo nota privata. I messaggi pubblici non contano.
function isNote(c: Conversation) {
    return c.private;
}

// Sono tra i destinatari? Guardo to/cc/bcc e, per le menzioni, anche il testo della nota.
function isAddressedTo(c: Conversation, email: string) {
    const recipients = [
        ...(c.to_emails ?? []),
        ...(c.cc_emails ?? []),
        ...(c.bcc_emails ?? []),
    ].map(extractEmail);

    return (
        recipients.includes(email) ||
        conversationText(c).toLowerCase().includes(email)
    );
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
        const all = await getConversationsCached(apiKey, t);

        // Debug temporaneo (togli DEBUG_TICKET dal .env.local a test finiti)
        if (process.env.DEBUG_TICKET === String(t.id)) {
            console.log(
                `DEBUG #${t.id}`,
                all.map((c) => ({
                    private: c.private,
                    incoming: c.incoming,
                    from: c.from_email,
                    at: c.created_at,
                    merge: isMergeNote(c),
                    text: conversationText(c).slice(0, 80),
                }))
            );
        }

        // Messaggi pubblici in ordine di data (le note private non contano)
        const publicMessages = all.filter((c) => !c.private).sort(byDate);

        const last = publicMessages[publicMessages.length - 1];

        // Se l'ultimo messaggio pubblico è nostro, il ticket non è in attesa
        if (last && !isFromCustomer(last)) return null;

        // Data dell'ultimo messaggio del cliente (o apertura del ticket se non ci sono risposte)
        const customerAt = last ? last.created_at : t.created_at;

        // Un'unione avvenuta DOPO il messaggio del cliente vale come "gestito"
        const lastMergeAt = all
            .filter(isMergeNote)
            .reduce((max, c) => Math.max(max, new Date(c.created_at).getTime()), 0);

        if (lastMergeAt > new Date(customerAt).getTime()) return null;

        return { ...t, customer_replied_at: customerAt };
    });

    return checked
        .filter((t): t is WaitingTicket => t !== null)
        .sort(
            (a, b) =>
                new Date(a.customer_replied_at).getTime() -
                new Date(b.customer_replied_at).getTime()
        ); // i più vecchi prima
}

// ---------- Note in attesa: nota privata di un collega senza mia risposta ----------

async function getAgentName(apiKey: string, id: number): Promise<string | null> {
    try {
        const res = await freshdeskFetch(`/agents/${id}`, apiKey);
        if (!res.ok) return null;

        const data = await res.json();
        return typeof data?.contact?.name === "string" ? data.contact.name : null;
    } catch {
        return null; // il nome è solo un'informazione in più: non blocca la pagina
    }
}

// Ticket attivi aggiornati negli ultimi giorni, di chiunque
async function getRecentActiveTickets(apiKey: string): Promise<FreshdeskTicket[]> {
    const since = new Date(Date.now() - NOTES_SCAN_DAYS * 86_400_000)
        .toISOString()
        .replace(/\.\d{3}Z$/, "Z");

    const found: FreshdeskTicket[] = [];

    for (let page = 1; page <= 10; page++) {
        const res = await freshdeskFetch(
            `/tickets?updated_since=${encodeURIComponent(since)}` +
                `&order_by=updated_at&order_type=desc&per_page=100&page=${page}`,
            apiKey
        );

        if (!res.ok) throw new FreshdeskError(res.status);

        const data = (await res.json()) as FreshdeskTicket[];
        found.push(...data.filter((t) => ACTIVE_STATUSES.includes(t.status)));

        if (data.length < 100 || found.length >= NOTES_SCAN_MAX_TICKETS) break;
    }

    return found.slice(0, NOTES_SCAN_MAX_TICKETS);
}

type NoteCheck = {
    ticket: FreshdeskTicket;
    assignedToMe: boolean;
    reason: string; // "ok" oppure il motivo per cui il ticket è escluso
    note?: Conversation;
    sample?: unknown; // solo per il debug
};

export async function getTicketsWithPendingNotes(
    apiKey: string,
    agentId: number,
    myEmail: string
): Promise<NoteTicket[]> {
    const me = myEmail.trim().toLowerCase();

    const [assigned, recent] = await Promise.all([
        getAllAssignedTickets(apiKey, agentId),
        getRecentActiveTickets(apiKey),
    ]);

    const assignedIds = new Set(assigned.map((t) => t.id));

    // Unione senza doppioni: assegnati a me + recenti di tutti
    const unique = new Map<number, FreshdeskTicket>();
    for (const t of [...recent, ...assigned]) unique.set(t.id, t);

    const checked: NoteCheck[] = await mapLimit(
        [...unique.values()],
        5,
        async (t): Promise<NoteCheck> => {
            const all = await getConversationsCached(apiKey, t);
            const assignedToMe = assignedIds.has(t.id);

            // Debug di un singolo ticket (DEBUG_NOTES=<id>)
            if (process.env.DEBUG_NOTES === String(t.id)) {
                console.log(
                    `DEBUG NOTE #${t.id}`,
                    all.map((c) => ({
                        private: c.private,
                        user_id: c.user_id,
                        to: c.to_emails,
                        cc: c.cc_emails,
                        bcc: c.bcc_emails,
                        at: c.created_at,
                        merge: isMergeArtifact(c),
                        addressed: isAddressedTo(c, me),
                        text: conversationText(c).slice(0, 80),
                    }))
                );
            }

            // Note private di colleghi, escluse quelle di unione
            const foreign = all
                .filter(
                    (c) =>
                        isNote(c) &&
                        !isMergeArtifact(c) &&
                        c.user_id !== agentId
                )
                .sort(byDate);

            if (foreign.length === 0)
                return { ticket: t, assignedToMe, reason: "nessuna nota di colleghi" };

            // Quali mi riguardano?
            const relevant = foreign.filter(
                (c) =>
                    (assignedToMe && !ASSIGNED_NEEDS_RECIPIENT) ||
                    isAddressedTo(c, me)
            );

            const lastNote = relevant[relevant.length - 1];

            if (!lastNote) {
                const last = foreign[foreign.length - 1];
                return {
                    ticket: t,
                    assignedToMe,
                    reason: "nota non indirizzata a me",
                    sample: {
                        author: last.user_id,
                        to: last.to_emails,
                        cc: last.cc_emails,
                        bcc: last.bcc_emails,
                        at: last.created_at,
                    },
                };
            }

            // Ho scritto qualcosa (risposta o nota) dopo la nota?
            const noteTime = new Date(lastNote.created_at).getTime();
            const replied = all.some(
                (c) =>
                    c.user_id === agentId &&
                    new Date(c.created_at).getTime() > noteTime
            );

            if (replied)
                return { ticket: t, assignedToMe, reason: "ho scritto dopo la nota" };

            return { ticket: t, assignedToMe, reason: "ok", note: lastNote };
        }
    );

    // Riepilogo (DEBUG_NOTES=all): perché i ticket vengono scartati
    if (process.env.DEBUG_NOTES === "all") {
        const counts: Record<string, number> = {};
        for (const x of checked) {
            const key = `${x.assignedToMe ? "assegnato a me" : "di altri"} · ${x.reason}`;
            counts[key] = (counts[key] ?? 0) + 1;
        }

        console.log(
            `DEBUG NOTE riepilogo: ${checked.length} ticket controllati ` +
                `(${recent.length} recenti, ${assigned.length} assegnati)`,
            counts
        );

        console.log(
            "DEBUG NOTE non indirizzate a me:",
            checked
                .filter((x) => x.sample)
                .slice(0, 10)
                .map((x) => ({ id: x.ticket.id, ...(x.sample as object) }))
        );
    }

    const found = checked.filter(
        (x): x is NoteCheck & { note: Conversation } =>
            x.reason === "ok" && !!x.note
    );

    // Nome degli autori delle note (una richiesta per autore)
    const authorIds = [
        ...new Set(
            found
                .map((x) => x.note.user_id)
                .filter((id): id is number => typeof id === "number")
        ),
    ];

    const names = new Map<number, string | null>();
    await mapLimit(authorIds, 5, async (id) => {
        names.set(id, await getAgentName(apiKey, id));
    });

    return found
        .map(({ ticket, note, assignedToMe }) => ({
            ...ticket,
            assigned_to_me: assignedToMe,
            note_at: note.created_at,
            note_author:
                note.user_id !== undefined ? names.get(note.user_id) ?? null : null,
            note_preview: conversationText(note)
                .replace(/\s+/g, " ")
                .trim()
                .slice(0, 160),
        }))
        .sort(
            (a, b) =>
                new Date(a.note_at).getTime() - new Date(b.note_at).getTime()
        ); // le più vecchie prima
}