import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
    BadgeCheck,
    Hash,
    KeyRound,
    Inbox,
    MessageSquareReply,
    StickyNote,
    ArrowRight,
} from "lucide-react";
import LogoutButton from "@/components/account/logoutbutton";
import { checkJwt } from "@/lib/auth";
import { getUserProfile } from "@/lib/query";
import Navbar from "@/components/navbar/navbar";
import ApiKeyField from "@/components/account/apykeyfield";
import styles from "./page.module.css";

// Sezioni sotto il profilo: per ora segnaposto, da riempire con i dati reali
const sections = [
    {
        title: "Assegnati a me",
        description: "I ticket aperti o in attesa assegnati a te.",
        href: "/tickets/assigned",
        icon: Inbox,
    },
    {
        title: "Da rispondere",
        description: "I ticket ai quali non hai ancora risposto.",
        href: "/tickets/unanswered",
        icon: MessageSquareReply,
    },
    {
        title: "Note in attesa",
        description: "Le note a te dirette che aspettano una risposta.",
        href: "/tickets/notes",
        icon: StickyNote,
    },
];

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

    const fullName = [profile.nome, profile.cognome].filter(Boolean).join(" ");
    const displayName = fullName || profile.email;
    const initial = displayName.charAt(0).toUpperCase();
    const agentType = profile.agentType?.replace(/_/g, " ");

    return (
        <>
            <Navbar minimal />

            <main className={styles.container}>

                {/* ---------- Profilo ---------- */}
                <section className={styles.profileCard}>

                    <div className={styles.identity}>
                        <span className={styles.avatar} aria-hidden="true">
                            {initial}
                        </span>

                        <div className={styles.identityText}>
                            <h1 className={styles.name}>{displayName}</h1>
                            <p className={styles.email}>{profile.email}</p>

                            {agentType && (
                                <span className={styles.badge}>{agentType}</span>
                            )}
                        </div>
                    </div>

                    <div className={styles.vDivider} />

                    <dl className={styles.infoGrid}>
                        <div className={styles.infoItem}>
                            <dt className={styles.infoLabel}>
                                <Hash size={15} />
                                <span>ID agente Freshdesk</span>
                            </dt>
                            <dd className={styles.infoValue}>
                                {profile.freshdeskAgentId ?? "—"}
                            </dd>
                        </div>

                        <div className={styles.infoItem}>
                            <dt className={styles.infoLabel}>
                                <KeyRound size={15} />
                                <span>Chiave API Freshdesk</span>
                            </dt>
                            <dd className={styles.infoValue}>
                                {profile.apiKey ? (
                                    <ApiKeyField apiKey={profile.apiKey} />
                                ) : (
                                    "Nessuna chiave configurata"
                                )}
                            </dd>
                        </div>
                    </dl>

                </section>

                {/* ---------- Sezioni ---------- */}
               <div className={styles.sections}>
                {sections.map(({ title, description, href, icon: Icon }) => (
                    <Link key={href} href={href} className={styles.sectionCard}>
                        <header className={styles.sectionHeader}>
                            <Icon size={18} />
                            <h2 className={styles.sectionTitle}>{title}</h2>
                        </header>

                        <p className={styles.sectionDescription}>{description}</p>

                        <span className={styles.sectionLink}>
                            Apri
                            <ArrowRight size={16} />
                        </span>
                    </Link>
                ))}
            </div>

            <div className={styles.actions}>
                <LogoutButton />
            </div>

            </main>
        </>
    );
}