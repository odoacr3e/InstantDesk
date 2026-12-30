import { Suspense } from "react";
import { redirect } from "next/navigation";
import { checkJwt } from "@/lib/auth";
import { getUserProfile } from "@/lib/query";
import Navbar from "@/components/navbar/navbar";
import ApiKeyField from "@/components/account/apykeyfield";
import styles from "./page.module.css";

export default function MePage() {
    return (
        <Suspense fallback={null}>
            <MeContent />
        </Suspense>
    );
}

async function MeContent() {
    const auth = await checkJwt();
    if (!auth.ok) redirect("/login");

    const profile = await getUserProfile(auth.user.id);
    if (!profile) redirect("/login");

    const fullName =
        [profile.nome, profile.cognome].filter(Boolean).join(" ") || "—";

    const rows = [
        { label: "Nome completo", value: fullName },
        { label: "Email", value: profile.email },
        { label: "Tipo agente", value: profile.agentType ?? "—" },
        { label: "ID agente Freshdesk", value: profile.freshdeskAgentId ?? "—" },
    ];

    return (
        <>
            <Navbar />

            <main className={styles.container}>
                <section className={styles.card}>
                    <h1 className={styles.title}>Il mio profilo</h1>
                    <p className={styles.subtitle}>
                        Dati del tuo account e dell&apos;agente Freshdesk collegato.
                    </p>

                    <dl className={styles.list}>
                        {rows.map(({ label, value }) => (
                            <div key={label} className={styles.row}>
                                <dt className={styles.label}>{label}</dt>
                                <dd className={styles.value}>{value}</dd>
                            </div>
                        ))}

                        <div className={styles.row}>
                            <dt className={styles.label}>Chiave API Freshdesk</dt>
                            <dd className={styles.value}>
                                {profile.apiKey ? (
                                    <ApiKeyField apiKey={profile.apiKey} />
                                ) : (
                                    "Nessuna chiave configurata"
                                )}
                            </dd>
                        </div>
                    </dl>
                </section>
            </main>
        </>
    );
}