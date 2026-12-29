
"use client";

import { useState, useRef, useEffect } from "react";
import { UserRound, KeyRound, ChevronDown, Settings } from "lucide-react";
import styles from "./usermenu.module.css";

type UserMenuProps = {
    email: string;
    nome?: string | null;
    cognome?: string | null;
    apiKey?: string | null;
};

export default function UserMenu({
    email,
    nome,
    cognome,
    apiKey
}: UserMenuProps) {

    const [isOpen, setIsOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [newApiKey, setNewApiKey] = useState("");

    const menuRef = useRef<HTMLDivElement>(null);

    const initial = email.charAt(0).toUpperCase();

    // Chiude il menu cliccando fuori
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
                <span className={styles.triggerEmail}>
                    {email}
                </span>

                <span className={styles.avatar}>
                    {initial}
                </span>

                <ChevronDown
                    size={15}
                    className={`${styles.chevron} ${
                        isOpen ? styles.rotated : ""
                    }`}
                />
            </button>

            {/* Dropdown */}
            {isOpen && (
                <div
                    id="user-dropdown"
                    className={styles.dropdown}
                >

                    {/* Profilo */}
                    <div className={styles.profile}>
                        <span className={styles.profileAvatar}>
                            {initial}
                        </span>

                        <div className={styles.profileInfo}>
                            <span className={styles.name}>
                                {[nome, cognome].filter(Boolean).join(" ") || "Utente " }
                            </span>

                            <span className={styles.profileEmail}>
                                {email}
                            </span>
                        </div>
                    </div>

                    <div className={styles.divider} />

                    {/* Account */}
                    <div className={styles.sectionTitle}>
                        <Settings size={16} />
                        <span>Account</span>
                    </div>

                    <div className={styles.accountInfo}>
                        <UserRound size={15} />
                        <span>Profilo personale</span>
                    </div>

                    <div className={styles.divider} />

                    {/* API Key */}
                    <div className={styles.sectionTitle}>
                        <KeyRound size={16} />
                        <span>Chiave API Freshdesk</span>
                    </div>

                    {apiKey ? (
                        <div className={styles.apiSection}>
                            <span className={styles.apiStatus}>
                                Chiave configurata
                            </span>

                            <input
                                type="password"
                                value={apiKey}
                                readOnly
                                aria-label="Chiave API configurata"
                                className={styles.apiInput}
                            />
                        </div>
                    ) : (
                        <div className={styles.apiSection}>

                            {!isEditing ? (
                                <button
                                    type="button"
                                    className={styles.insertButton}
                                    onClick={() => setIsEditing(true)}
                                >
                                    <KeyRound size={15} />
                                    Inserisci
                                </button>
                            ) : (
                                <div className={styles.editSection}>
                                    <input
                                        type="password"
                                        placeholder="Inserisci API Key"
                                        value={newApiKey}
                                        onChange={(e) =>
                                            setNewApiKey(e.target.value)
                                        }
                                        className={styles.apiInput}
                                        aria-label="Nuova chiave API"
                                    />

                                    <button
                                        type="button"
                                        className={styles.saveButton}
                                        disabled={!newApiKey.trim()}
                                    >
                                        Salva
                                    </button>
                                </div>
                            )}

                        </div>
                    )}

                </div>
            )}

        </div>
    );
}