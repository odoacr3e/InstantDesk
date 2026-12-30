
// import { Suspense } from "react";
// import Link from "next/link";
// import { redirect } from "next/navigation";
// import { ChevronLeft, ChevronRight, Inbox } from "lucide-react";
// import { checkJwt } from "@/lib/auth";
// import { getFreshdeskCredentials } from "@/lib/query";
// import {
//     getAssignedTickets,
//     ticketUrl,
//     FreshdeskError,
//     PAGE_SIZE,
//     MAX_PAGES,
//     type FreshdeskTicket,
// } from "@/lib/freshdesk";
// import Navbar from "@/components/navbar/navbar";
// import styles from "./page.module.css";

// const STATUS: Record<number, string> = {
//     2: "Aperto",
//     3: "In attesa",
//     6: "In attesa del cliente",
//     7: "In attesa di terzi",
// };

// const PRIORITY: Record<number, string> = {
//     1: "Bassa",
//     2: "Media",
//     3: "Alta",
//     4: "Urgente",
// };

// const dateFormat = new Intl.DateTimeFormat("it-IT", {
//     dateStyle: "short",
//     timeStyle: "short",
//     timeZone: "Europe/Rome",
// });

// type Props = {
//     searchParams: Promise<{ page?: string }>;
// };

// export default function AssignedPage({ searchParams }: Props) {
//     return (
//         <Suspense fallback={null}>
//             <AssignedContent searchParams={searchParams} />
//         </Suspense>
//     );
// }

// async function AssignedContent({ searchParams }: Props) {
//     const auth = await checkJwt();
//     if (!auth.ok) redirect("/login");

//     const sp = await searchParams;
//     const page = Math.min(
//         Math.max(parseInt(sp.page ?? "1", 10) || 1, 1),
//         MAX_PAGES
//     );

//     const creds = await getFreshdeskCredentials(auth.user.id);

//     let tickets: FreshdeskTicket[] = [];
//     let total = 0;
//     let error = "";

//     if (!creds) {
//         error = "Account Freshdesk non configurato.";
//     } else {
//         try {
//             ({ tickets, total } = await getAssignedTickets(
//                 creds.apiKey,
//                 creds.agentId,
//                 page
//             ));
//         } catch (e) {
//             console.error("Errore ticket assegnati:", e);
//             error =
//                 e instanceof FreshdeskError && e.status === 401
//                     ? "La chiave API Freshdesk non è più valida."
//                     : "Impossibile recuperare i ticket da Freshdesk.";
//         }
//     }

//     const totalPages = Math.min(Math.ceil(total / PAGE_SIZE), MAX_PAGES);

//     return (
//         <>
//             <Navbar />

//             <main className={styles.container}>

//                 <header>
// 					<div className={styles.titleRow}>
// 						<Inbox size={24} />
// 						<h1 className={styles.title}>Assegnati a me</h1>
// 						{!error && (
// 							<span
// 								className={styles.count}
// 								title="Numero totale di ticket da gestire"
// 							>
// 								{total}
// 							</span>
// 						)}
// 					</div>
// 					<p className={styles.subtitle}>
// 						I ticket Freshdesk assegnati a te che sono ancora da gestire, cioè né
// 						risolti né chiusi. Il numero accanto al titolo è il totale. Clicca su
// 						un ticket per aprirlo in Freshdesk.
// 					</p>
// 				</header>

//                 {error ? (
//                     <p className={styles.error} role="alert">{error}</p>
//                 ) : tickets.length === 0 ? (
//                     <p className={styles.empty}>Nessun ticket da gestire.</p>
//                 ) : (
//                     <ul className={styles.list}>
//                         {tickets.map((t) => (
//                             <li key={t.id}>
//                                 <a
//                                     href={ticketUrl(t.id)}
//                                     target="_blank"
//                                     rel="noopener noreferrer"
//                                     className={styles.row}
//                                 >
//                                     <span className={styles.id}>#{t.id}</span>

//                                     <span className={styles.subject}>{t.subject}</span>

//                                     <span className={styles.meta}>
//                                         <span className={`${styles.badge} ${styles[`status${t.status}`] ?? ""}`}>
//                                             {STATUS[t.status] ?? `Stato ${t.status}`}
//                                         </span>
//                                         <span className={`${styles.badge} ${styles[`priority${t.priority}`] ?? ""}`}>
//                                             {PRIORITY[t.priority] ?? `Priorità ${t.priority}`}
//                                         </span>
//                                     </span>

//                                     <span className={styles.date}>
//                                         {dateFormat.format(new Date(t.updated_at))}
//                                     </span>
//                                 </a>
//                             </li>
//                         ))}
//                     </ul>
//                 )}

//                 {!error && totalPages > 1 && (
//                     <nav className={styles.pagination} aria-label="Paginazione">
//                         {page > 1 ? (
//                             <Link
//                                 href={`/tickets/assigned?page=${page - 1}`}
//                                 className={styles.pageButton}
//                             >
//                                 <ChevronLeft size={16} /> Precedente
//                             </Link>
//                         ) : (
//                             <span className={`${styles.pageButton} ${styles.pageDisabled}`}>
//                                 <ChevronLeft size={16} /> Precedente
//                             </span>
//                         )}

//                         <span className={styles.pageInfo}>
//                             Pagina {page} di {totalPages}
//                         </span>

//                         {page < totalPages ? (
//                             <Link
//                                 href={`/tickets/assigned?page=${page + 1}`}
//                                 className={styles.pageButton}
//                             >
//                                 Successiva <ChevronRight size={16} />
//                             </Link>
//                         ) : (
//                             <span className={`${styles.pageButton} ${styles.pageDisabled}`}>
//                                 Successiva <ChevronRight size={16} />
//                             </span>
//                         )}
//                     </nav>
//                 )}

//                 {!error && total > MAX_PAGES * PAGE_SIZE && (
//                     <p className={styles.note}>
//                         Freshdesk consente di consultare al massimo{" "}
//                         {MAX_PAGES * PAGE_SIZE} risultati per ricerca.
//                     </p>
//                 )}

//             </main>
//         </>
//     );
// }

import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, ChevronRight, Inbox } from "lucide-react";
import { checkJwt } from "@/lib/auth";
import { getFreshdeskCredentials } from "@/lib/query";
import {
    getAssignedTickets,
    ticketUrl,
    FreshdeskError,
    PAGE_SIZE,
    MAX_PAGES,
    type FreshdeskTicket,
} from "@/lib/freshdesk";
import Navbar from "@/components/navbar/navbar";
import styles from "./page.module.css";

const STATUS: Record<number, string> = {
    2: "Aperto",
    3: "In attesa",
    6: "In attesa del cliente",
    7: "In attesa di terzi",
};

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

type Props = {
    searchParams: Promise<{ page?: string }>;
};

export default function AssignedPage({ searchParams }: Props) {
    return (
        <Suspense fallback={null}>
            <AssignedContent searchParams={searchParams} />
        </Suspense>
    );
}

async function AssignedContent({ searchParams }: Props) {
    const auth = await checkJwt();
    if (!auth.ok) redirect("/login");

    const sp = await searchParams;
    const page = Math.min(
        Math.max(parseInt(sp.page ?? "1", 10) || 1, 1),
        MAX_PAGES
    );

    const creds = await getFreshdeskCredentials(auth.user.id);

    let tickets: FreshdeskTicket[] = [];
    let total = 0;
    let error = "";

    if (!creds) {
        error = "Account Freshdesk non configurato.";
    } else {
        try {
            ({ tickets, total } = await getAssignedTickets(
                creds.apiKey,
                creds.agentId,
                page
            ));
        } catch (e) {
            console.error("Errore ticket assegnati:", e);
            if (e instanceof FreshdeskError && e.status === 401)
                error = "La chiave API Freshdesk non è più valida.";
            else if (e instanceof FreshdeskError && e.status === 429)
                error = "Troppe richieste a Freshdesk. Riprova tra qualche minuto.";
            else
                error = "Impossibile recuperare i ticket da Freshdesk.";
        }
    }

    const totalPages = Math.min(Math.ceil(total / PAGE_SIZE), MAX_PAGES);

    return (
        <>
            <Navbar />

            <main className={styles.container}>

                {/* ---------- Intestazione ---------- */}
                <header>
                    <div className={styles.titleRow}>
                        <Inbox size={24} />
                        <h1 className={styles.title}>Assegnati a me</h1>
                        {!error && (
                            <span
                                className={styles.count}
                                title="Numero totale di ticket da gestire"
                            >
                                {total}
                            </span>
                        )}
                    </div>
                    <p className={styles.subtitle}>
                        I ticket Freshdesk assegnati a te che sono ancora da
                        gestire, cioè né risolti né chiusi. Il numero accanto
                        al titolo è il totale. Clicca su un ticket per aprirlo
                        in Freshdesk.
                    </p>
                </header>

                {/* ---------- Contenuto ---------- */}
                {error ? (
                    <p className={styles.error} role="alert">{error}</p>
                ) : tickets.length === 0 ? (
                    <p className={styles.empty}>Nessun ticket da gestire.</p>
                ) : (
                    <>
                        <div className={styles.listHeader} aria-hidden="true">
                            <span title="Numero identificativo del ticket in Freshdesk">
                                Ticket
                            </span>
                            <span title="Titolo del ticket">Oggetto</span>
                            <span title="Stato: fase di lavorazione. Priorità: urgenza impostata sul ticket">
                                Stato e priorità
                            </span>
                            <span
                                className={styles.headerDate}
                                title="Data e ora dell'ultima modifica del ticket"
                            >
                                Ultimo aggiornamento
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

                                        <span className={styles.subject}>
                                            {t.subject}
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
                                            {dateFormat.format(new Date(t.updated_at))}
                                        </span>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </>
                )}

                {/* ---------- Paginazione ---------- */}
                {!error && totalPages > 1 && (
                    <nav className={styles.pagination} aria-label="Paginazione">
                        {page > 1 ? (
                            <Link
                                href={`/tickets/assigned?page=${page - 1}`}
                                className={styles.pageButton}
                            >
                                <ChevronLeft size={16} /> Precedente
                            </Link>
                        ) : (
                            <span className={`${styles.pageButton} ${styles.pageDisabled}`}>
                                <ChevronLeft size={16} /> Precedente
                            </span>
                        )}

                        <span className={styles.pageInfo}>
                            Pagina {page} di {totalPages}
                        </span>

                        {page < totalPages ? (
                            <Link
                                href={`/tickets/assigned?page=${page + 1}`}
                                className={styles.pageButton}
                            >
                                Successiva <ChevronRight size={16} />
                            </Link>
                        ) : (
                            <span className={`${styles.pageButton} ${styles.pageDisabled}`}>
                                Successiva <ChevronRight size={16} />
                            </span>
                        )}
                    </nav>
                )}

                {!error && total > MAX_PAGES * PAGE_SIZE && (
                    <p className={styles.note}>
                        Freshdesk consente di consultare al massimo{" "}
                        {MAX_PAGES * PAGE_SIZE} risultati per ricerca.
                    </p>
                )}

            </main>
        </>
    );
}