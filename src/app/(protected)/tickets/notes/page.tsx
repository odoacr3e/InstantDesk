import { Suspense } from "react";
import { redirect } from "next/navigation";
import { StickyNote } from "lucide-react";
import { checkJwt } from "@/lib/auth";
import { getFreshdeskCredentials } from "@/lib/query";
import {
    getTicketsWithPendingNotes,
    ticketUrl,
    FreshdeskError,
    NOTES_SCAN_DAYS,
    type NoteTicket,
} from "@/lib/freshdesk";
import Navbar from "@/components/navbar/navbar";
import ApiKeyModal from "@/components/auth/apikeymodal";
import styles from "../assigned/page.module.css"; // stessa grafica delle altre pagine

const STATUS: Record<number, string> = {
    2: "Aperto",
    3: "In attesa",
    6: "In attesa del cliente",
    7: "In attesa di terzi",
    8: "In lavorazione",
};;

const PRIORITY: Record<number, string> = {
    1: "Bassa",
    2: "Media",
    3: "Alta",
    4: "Urgente",
};

const dateFormat = new Intl.DateTimeFormat("it-IT", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Europe/Rome",
});

function daysAgo(iso: string) {
    const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
    if (days <= 0) return "oggi";
    if (days === 1) return "1 giorno fa";
    return `${days} giorni fa`;
}

export default function NotesPage() {
    return (
        <Suspense fallback={null}>
            <NotesContent />
        </Suspense>
    );
}

async function NotesContent() {
    const auth = await checkJwt();
    if (!auth.ok) redirect("/login");

    const creds = await getFreshdeskCredentials(auth.user.id);

    let tickets: NoteTicket[] = [];
    let error = "";
    let invalidKey = false; // chiave API rifiutata da Freshdesk (401)

    if (!creds) {
        error = "Account Freshdesk non configurato.";
    } else {
        try {
            tickets = await getTicketsWithPendingNotes(
                creds.apiKey,
                creds.agentId,
                creds.email
            );
            tickets.sort(
                (a, b) =>
                    new Date(b.note_at).getTime() - new Date(a.note_at).getTime()
            );
        } catch (e) {
            console.error("Errore note in attesa:", e);

            if (e instanceof FreshdeskError && e.status === 401) {
                invalidKey = true;
                error = "La chiave API Freshdesk non è più valida.";
            } else if (e instanceof FreshdeskError && e.status === 429)
                error = "Troppe richieste a Freshdesk. Riprova tra qualche minuto.";
            else
                error = "Impossibile recuperare i ticket da Freshdesk.";
        }
    }

    return (
        <>
            <Navbar />

            {invalidKey && <ApiKeyModal reconnect />}

            <main className={styles.container}>

                {/* ---------- Intestazione ---------- */}
                <header>
                    <div className={styles.titleRow}>
                        <StickyNote size={24} />
                        <h1 className={styles.title}>Note in attesa</h1>
                        {!error && (
                            <span
                                className={styles.count}
                                title="Numero di ticket con una nota in attesa di una tua risposta"
                            >
                                {tickets.length}
                            </span>
                        )}
                    </div>
                    <p className={styles.subtitle}>
                        I ticket assegnati a te ancora da gestire in cui
                        l&apos;ultimo messaggio è del cliente, cioè non è stato
                        inviato da{" "}
                        <strong className={styles.highlight}>
                            assistenza@e-vt.it
                        </strong>
                        .
                        <br />
                        Le note private non vengono considerate. Un ticket unito
                        a un altro dopo l&apos;ultimo messaggio del cliente non è
                        considerato in attesa.
                        <br/>
                        Per i ticket di altri vengono controllati solo quelli aggiornati
                        negli ultimi <strong className={styles.highlight}>{NOTES_SCAN_DAYS} giorni</strong>.
                        <br/>
                        I più recenti sono in cima.
                    </p>
                </header>

                {/* ---------- Contenuto ---------- */}
                {error ? (
                    <p className={styles.error} role="alert">{error}</p>
                ) : tickets.length === 0 ? (
                    <p className={styles.empty}>
                        Nessuna nota in attesa di una tua risposta.
                    </p>
                ) : (
                    <>
                        <div className={styles.listHeader} aria-hidden="true">
                            <span title="Numero identificativo del ticket in Freshdesk">
                                Ticket
                            </span>
                            <span title="Titolo del ticket, con autore e inizio dell'ultima nota">
                                Oggetto e nota
                            </span>
                            <span title="Stato: fase di lavorazione. Priorità: urgenza impostata sul ticket">
                                Stato e priorità
                            </span>
                            <span
                                className={styles.headerDate}
                                title="Data e ora dell'ultima nota di un collega"
                            >
                                Data della nota
                            </span>
                        </div>

                        <ul className={styles.list}>
                            {tickets.map((t) => (
                                <li key={t.id}>
                                    <a
                                        href={ticketUrl(t.id)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={styles.row}
                                    >
                                        <span className={styles.id}>#{t.id}</span>

                                        <span className={styles.subjectCell}>
                                            <span className={styles.subject}>
                                                {t.subject}
                                            </span>
                                            <span className={styles.notePreview}>
                                                {!t.assigned_to_me && (
                                                    <span className={styles.tag}>
                                                        Non assegnato a te
                                                    </span>
                                                )}
                                                {t.note_author && (
                                                    <strong>{t.note_author}: </strong>
                                                )}
                                                {t.note_preview || "Nota senza testo"}
                                            </span>
                                        </span>

                                        <span className={styles.meta}>
                                            <span
                                                className={`${styles.badge} ${styles[`status${t.status}`] ?? ""}`}
                                            >
                                                {STATUS[t.status] ?? `Stato ${t.status}`}
                                            </span>
                                            <span
                                                className={`${styles.badge} ${styles[`priority${t.priority}`] ?? ""}`}
                                            >
                                                {PRIORITY[t.priority] ?? `Priorità ${t.priority}`}
                                            </span>
                                        </span>

                                        <span className={styles.date}>
                                            {dateFormat.format(new Date(t.note_at))}
                                            <span className={styles.dateSub}>
                                                {daysAgo(t.note_at)}
                                            </span>
                                        </span>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </>
                )}

            </main>
        </>
    );
}