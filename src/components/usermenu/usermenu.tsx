"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
    UserRound,
    KeyRound,
    ChevronDown,
    Settings,
    Eye,
    EyeOff,
    LogOut
} from "lucide-react";
import styles from "./usermenu.module.css";
import Link from "next/link";

type UserMenuProps = {
    email: string;
    nome?: string | null;
    cognome?: string | null;
    apiKey?: string | null;
};

function ApiKeyField({ apiKey }: { apiKey: string }) {
    const [visible, setVisible] = useState(false);

    return (
        <div className={styles.apiField}>
            <span className={styles.apiValue}>
                {visible ? apiKey : "•".repeat(20)}
            </span>

            <button
                type="button"
                className={styles.eyeButton}
                onClick={() => setVisible(!visible)}
                aria-label={visible ? "Nascondi chiave API" : "Mostra chiave API"}
                aria-pressed={visible}
            >
                {visible ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
        </div>
    );
}

export default function UserMenu({
    email,
    nome,
    cognome,
    apiKey
}: UserMenuProps) {

    const router = useRouter();

    const [isOpen, setIsOpen] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);

    const menuRef = useRef<HTMLDivElement>(null);

    const initial = email.charAt(0).toUpperCase();

    // Chiude il menu cliccando fuori o premendo Esc
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (
                menuRef.current &&
                !menuRef.current.contains(event.target as Node)
            ) {
                setIsOpen(false);
            }
        }

        function handleEscape(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setIsOpen(false);
            }
        }

        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleEscape);
        };
    }, []);

    async function handleLogout() {
        setLoggingOut(true);

        try {
            const res = await fetch("/api/auth/logout", { method: "POST" });
            if (!res.ok) throw new Error();

            router.replace("/login");
            router.refresh();
        } catch {
            setLoggingOut(false);
        }
    }

    return (
        <div className={styles.wrapper} ref={menuRef}>

            {/* Pulsante navbar */}
            <button
                type="button"
                className={styles.trigger}
                onClick={() => setIsOpen(!isOpen)}
                aria-expanded={isOpen}
                aria-haspopup="true"
                aria-controls="user-dropdown"
            >
                <span className={styles.triggerEmail}>{email}</span>

                <span className={styles.avatar}>{initial}</span>

                <ChevronDown
                    size={15}
                    className={`${styles.chevron} ${isOpen ? styles.rotated : ""}`}
                />
            </button>

            {/* Dropdown */}
            {isOpen && (
                <div id="user-dropdown" className={styles.dropdown}>

                    {/* Profilo */}
                    <div className={styles.profile}>
                        <span className={styles.profileAvatar}>{initial}</span>

                        <div className={styles.profileInfo}>
                            <span className={styles.name}>
                                {[nome, cognome].filter(Boolean).join(" ") || "Utente"}
                            </span>

                            <span className={styles.profileEmail}>{email}</span>
                        </div>
                    </div>

                    <div className={styles.divider} />

                    {/* Account */}
                   <div className={styles.sectionTitle}>
                        <Settings size={16} />
                        <span>Account</span>
                    </div>

                    <Link
                        href="/me"
                        className={styles.menuLink}
                        onClick={() => setIsOpen(false)}
                    >
                        <UserRound size={15} />
                        <span>Il mio profilo</span>
                    </Link>
                    
                    <div className={styles.divider} />

                    {/* API Key */}
                    <div className={styles.sectionTitle}>
                        <KeyRound size={16} />
                        <span>Chiave API Freshdesk</span>
                    </div>

                    <div className={styles.apiSection}>
                        {apiKey ? (
                            <>
                                <span className={styles.apiStatus}>
                                    Chiave configurata
                                </span>
                                <ApiKeyField apiKey={apiKey} />
                            </>
                        ) : (
                            <span className={styles.apiMissing}>
                                Nessuna chiave configurata
                            </span>
                        )}
                    </div>

                    <div className={styles.divider} />

                    {/* Logout */}
                    <button
                        type="button"
                        className={styles.logoutButton}
                        onClick={handleLogout}
                        disabled={loggingOut}
                    >
                        <LogOut size={16} />
                        <span>{loggingOut ? "Uscita in corso..." : "Esci"}</span>
                    </button>

                </div>
            )}

        </div>
    );
}