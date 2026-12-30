
import "server-only";

import { Inbox, MessageSquareReply, StickyNote } from "lucide-react";
import {
    getAssignedTickets,
    getTicketsAwaitingReply,
    getTicketsWithPendingNotes,
    FreshdeskError,
} from "@/lib/freshdesk";
import StatCard from "./statcard";

type Creds = {
    apiKey: string;
    agentId: number;
    email: string;
};

function errorMessage(e: unknown) {
    if (e instanceof FreshdeskError && e.status === 401)
        return "La chiave API non è più valida: apri la sezione per aggiornarla.";
    if (e instanceof FreshdeskError && e.status === 429)
        return "Troppe richieste a Freshdesk. Riprova tra poco.";
    return "Dato non disponibile al momento.";
}

function logError(label: string, e: unknown) {
    // Una chiave non valida è un caso gestito: non serve stampare lo stack
    if (e instanceof FreshdeskError && e.status === 401) return;
    console.error(label, e);
}

function daysSince(iso: string) {
    return Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
}

function plural(days: number) {
    return `${days} ${days === 1 ? "giorno" : "giorni"}`;
}

export async function AssignedStat({ creds }: { creds: Creds }) {
    try {
        const { total } = await getAssignedTickets(creds.apiKey, creds.agentId, 1);

        return (
            <StatCard
                href="/tickets/assigned"
                title="Assegnati a me"
                description="Ticket assegnati a te ancora da gestire, esclusi risolti e chiusi."
                icon={Inbox}
                value={total}
            />
        );
    } catch (e) {
        logError("Home: assegnati", e);

        return (
            <StatCard
                href="/tickets/assigned"
                title="Assegnati a me"
                description=""
                icon={Inbox}
                value={null}
                error={errorMessage(e)}
            />
        );
    }
}

export async function UnansweredStat({ creds }: { creds: Creds }) {
    try {
        const tickets = await getTicketsAwaitingReply(creds.apiKey, creds.agentId);

        // La lista è ordinata dal più vecchio: il primo è quello che aspetta da più tempo
        let hint: string | undefined;
        if (tickets.length > 0) {
            const days = daysSince(tickets[0].customer_replied_at);
            hint =
                days <= 0
                    ? "Il più vecchio è arrivato oggi"
                    : `Il più vecchio aspetta da ${plural(days)}`;
        }

        return (
            <StatCard
                href="/tickets/unanswered"
                title="Da rispondere"
                description="Ticket in cui l'ultimo messaggio è del cliente."
                icon={MessageSquareReply}
                value={tickets.length}
                hint={hint}
                highlight
            />
        );
    } catch (e) {
        logError("Home: da rispondere", e);

        return (
            <StatCard
                href="/tickets/unanswered"
                title="Da rispondere"
                description=""
                icon={MessageSquareReply}
                value={null}
                error={errorMessage(e)}
            />
        );
    }
}

export async function NotesStat({ creds }: { creds: Creds }) {
    try {
        const tickets = await getTicketsWithPendingNotes(
            creds.apiKey,
            creds.agentId,
            creds.email
        );

        let hint: string | undefined;
        if (tickets.length > 0) {
            const days = daysSince(tickets[0].note_at);
            hint =
                days <= 0
                    ? "La più vecchia è di oggi"
                    : `La più vecchia risale a ${plural(days)} fa`;
        }

        return (
            <StatCard
                href="/tickets/notes"
                title="Note in attesa"
                description="Note private dei colleghi a cui non hai ancora risposto."
                icon={StickyNote}
                value={tickets.length}
                hint={hint}
            />
        );
    } catch (e) {
        logError("Home: note in attesa", e);

        return (
            <StatCard
                href="/tickets/notes"
                title="Note in attesa"
                description=""
                icon={StickyNote}
                value={null}
                error={errorMessage(e)}
            />
        );
    }
}