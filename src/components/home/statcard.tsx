
import Link from "next/link";
import { ArrowRight, type LucideIcon } from "lucide-react";
import styles from "./statcard.module.css";

type Props = {
    href: string;
    title: string;
    description: string;
    icon: LucideIcon;
    value: number | null; // null = dato non disponibile
    hint?: string;        // riga in più, ad esempio "Il più vecchio aspetta da 5 giorni"
    error?: string;       // se presente sostituisce la descrizione
    highlight?: boolean;  // evidenzia la scheda quando il numero è maggiore di zero
};

export default function StatCard({
    href,
    title,
    description,
    icon: Icon,
    value,
    hint,
    error,
    highlight = false,
}: Props) {
    const hot = highlight && value !== null && value > 0;

    return (
        <Link
            href={href}
            prefetch={false}
            className={`${styles.card} ${styles.interactive} ${hot ? styles.hot : ""}`}
        >
            <header className={styles.header}>
                <Icon size={18} />
                <h2 className={styles.title}>{title}</h2>
            </header>

            <div className={styles.valueRow}>
                {value === null ? (
                    <span className={styles.unavailable}>—</span>
                ) : (
                    <span className={styles.value}>{value}</span>
                )}
            </div>

            <p className={error ? styles.error : styles.description}>
                {error ?? description}
            </p>

            {hint && !error && <p className={styles.hint}>{hint}</p>}

            <span className={styles.link}>
                Apri
                <ArrowRight size={16} />
            </span>
        </Link>
    );
}

// Scheletro mostrato mentre il numero viene calcolato
export function StatCardSkeleton({
    title,
    icon: Icon,
}: {
    title: string;
    icon: LucideIcon;
}) {
    return (
        <div
            className={styles.card}
            aria-busy="true"
            aria-label={`${title}: caricamento`}
        >
            <header className={styles.header}>
                <Icon size={18} />
                <h2 className={styles.title}>{title}</h2>
            </header>

            <div className={styles.valueRow}>
                <span className={styles.skeletonValue} />
            </div>

            <span className={styles.skeletonLine} />
            <span className={`${styles.skeletonLine} ${styles.skeletonShort}`} />
        </div>
    );
}