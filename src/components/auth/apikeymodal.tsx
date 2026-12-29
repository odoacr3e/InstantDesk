
"use client";

import { useState, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Eye, EyeOff } from "lucide-react";
import styles from "./apikeymodal.module.css";

export default function ApiKeyModal() {

    const router = useRouter();

    const [apiKey, setApiKey] = useState("");
    const [showApiKey, setShowApiKey] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

   async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault();

        if (!apiKey.trim()) {
            setError("Inserisci una chiave API.");
            return;
        }

        setLoading(true);
        setError("");

        try {
            const response = await fetch("/api/freshdesk/connect", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    apiKey: apiKey.trim()
                })
            });

            const data = await response.json();

            if (!response.ok) {
                setError(data.error || "Errore durante la configurazione.");
                return;
            }

            setApiKey("");

            // Aggiorna i Server Components
            router.refresh();

        } catch {
            setError("Impossibile contattare il server.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className={styles.overlay}>

            <div
                className={styles.modal}
                role="dialog"
                aria-modal="true"
                aria-labelledby="api-modal-title"
                aria-describedby="api-modal-description"
            >

                <div className={styles.iconWrapper}>
                    <KeyRound size={28} />
                </div>

                <div className={styles.header}>
                    <h2
                        id="api-modal-title"
                        className={styles.title}
                    >
                        Configura Freshdesk
                    </h2>

                    <p
                        id="api-modal-description"
                        className={styles.description}
                    >
                        Per utilizzare InstantDesk devi collegare
                        il tuo account Freshdesk.

                        Inserisci la tua chiave API personale
                        per accedere ai ticket e alle informazioni
                        del tuo account.
                    </p>
                </div>

                <form
                    className={styles.form}
                    onSubmit={handleSubmit}
                >

                    <div className={styles.formGroup}>

                        <label htmlFor="apiKey">
                            Chiave API Freshdesk
                        </label>

                        <div className={styles.inputWrapper}>

                            <input
                                id="apiKey"
                                type={showApiKey ? "text" : "password"}
                                value={apiKey}
                                onChange={(e) => setApiKey(e.target.value)}
                                placeholder="Inserisci la tua API Key"
                                className={styles.input}
                                autoComplete="off"
                                autoFocus
                                required
                            />

                            <button
                                type="button"
                                className={styles.eyeButton}
                                onClick={() => setShowApiKey(!showApiKey)}
                                aria-label={
                                    showApiKey
                                        ? "Nascondi chiave API"
                                        : "Mostra chiave API"
                                }
                            >
                                {showApiKey
                                    ? <EyeOff size={18} />
                                    : <Eye size={18} />
                                }
                            </button>

                        </div>

                    </div>

                    {error && (
                        <p className={styles.error} role="alert">
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        className={styles.submitButton}
                        disabled={loading || !apiKey.trim()}
                    >
                        {loading
                            ? "Verifica in corso..."
                            : "Verifica e collega account"
                        }
                    </button>

                </form>

                <p className={styles.footer}>
                    La chiave API è necessaria per utilizzare
                    le funzionalità Freshdesk di InstantDesk.
                </p>

            </div>

        </div>
    );
}