
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Inbox, MessageSquareReply, StickyNote } from "lucide-react";
import styles from "./navbar.module.css";

const links = [
    { href: "/tickets/assigned",   label: "Assegnati a me", icon: Inbox },
    { href: "/tickets/unanswered", label: "Da rispondere",  icon: MessageSquareReply },
    { href: "/tickets/notes",      label: "Note in attesa", icon: StickyNote },
];

export default function NavLinks() {
    const pathname = usePathname();

    return (
        <nav className={styles.menu} aria-label="Sezioni ticket">
            {links.map(({ href, label, icon: Icon }) => {
                const active = pathname.startsWith(href);
                return (
                    <Link
                        key={href}
                        href={href}
                        className={`${styles.menuItem} ${active ? styles.active : ""}`}
                        aria-current={active ? "page" : undefined}
                    >
                        <Icon size={16} />
                        <span className={styles.menuLabel}>{label}</span>
                    </Link>
                );
            })}
        </nav>
    );
}