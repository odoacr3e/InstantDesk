import { Suspense, cache } from "react";
import {
    ExternalLink,
    Inbox,
    MessageSquareReply,
    StickyNote,
} from "lucide-react";
import { checkJwt } from "@/lib/auth";
import { getCurrentUser, getFreshdeskCredentials } from "@/lib/query";
import { portalUrl } from "@/lib/freshdesk";
import Navbar from "@/components/navbar/navbar";
import { StatCardSkeleton } from "@/components/home/statcard";
import {
    AssignedStat,
    UnansweredStat,
    NotesStat,
} from "@/components/home/homestats";
import styles from "./home.module.css";

// Credenziali Freshdesk dell'utente loggato (null se mancano)
const getHomeCreds = cache(async () => {
    const auth = await checkJwt();
    if (!auth.ok) return null;
    return getFreshdeskCredentials(auth.user.id);
});

export default function Home() {
    const portal = portalUrl();

    return (
        <>
            <Suspense fallback={null}>
                <Navbar />
            </Suspense>

            <main className={styles.container}>

                {/* ---------- Intestazione ---------- */}
                <header className={styles.hero}>
                    <div>
                        <h1 className={styles.title}>
                            <Suspense fallback="Ciao">
                                <Greeting />
                            </Suspense>
                        </h1>
                        <p className={styles.subtitle}>
                            Ecco cosa richiede la tua attenzione su Freshdesk.
                        </p>
                    </div>

                    {portal && (
                        <a
                            href={portal}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={styles.portalButton}
                        >
                            <ExternalLink size={16} />
                            <span>Apri Freshdesk</span>
                        </a>
                    )}
                </header>

                {/* ---------- Riepilogo ---------- */}
                <Suspense fallback={<StatsSkeleton />}>
                    <StatsSection />
                </Suspense>

            </main>
        </>
    );
}

// Saluto con il nome: legge l'utente, quindi sta nel suo Suspense
async function Greeting() {
    const user = await getCurrentUser();
    return <>{user?.nome ? `Ciao ${user.nome}` : "Ciao"}</>;
}

// Le tre schede: ognuna calcola il proprio numero senza bloccare le altre
async function StatsSection() {
    const creds = await getHomeCreds();

    if (!creds) {
        return (
            <p className={styles.notice}>
                Collega il tuo account Freshdesk per vedere il riepilogo dei ticket.
            </p>
        );
    }

    return (
        <section className={styles.stats} aria-label="Riepilogo ticket">
            <Suspense
                fallback={<StatCardSkeleton title="Assegnati a me" icon={Inbox} />}
            >
                <AssignedStat creds={creds} />
            </Suspense>

            <Suspense
                fallback={
                    <StatCardSkeleton title="Da rispondere" icon={MessageSquareReply} />
                }
            >
                <UnansweredStat creds={creds} />
            </Suspense>

            <Suspense
                fallback={<StatCardSkeleton title="Note in attesa" icon={StickyNote} />}
            >
                <NotesStat creds={creds} />
            </Suspense>
        </section>
    );
}

// Mostrato mentre si leggono le credenziali: stessa griglia delle schede vere
function StatsSkeleton() {
    return (
        <section className={styles.stats} aria-busy="true">
            <StatCardSkeleton title="Assegnati a me" icon={Inbox} />
            <StatCardSkeleton title="Da rispondere" icon={MessageSquareReply} />
            <StatCardSkeleton title="Note in attesa" icon={StickyNote} />
        </section>
    );
}