"use client";

import { useState, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Eye, EyeOff, ArrowLeft, ChevronDown } from "lucide-react";
import styles from "./apikeymodal.module.css";

type Props = {
    reconnect?: boolean; // true = la chiave salvata non funziona più e va sostituita
};

export default function ApiKeyModal({ reconnect = false }: Props) {

    const router = useRouter();

    const [apiKey, setApiKey] = useState("");
    const [showApiKey, setShowApiKey] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [loggingOut, setLoggingOut] = useState(false);
    const [showHelp, setShowHelp] = useState(false);

    async function handleBack() {
        setLoggingOut(true);
        setError("");

        try {
            const res = await fetch("/api/auth/logout", { method: "POST" });
            if (!res.ok) throw new Error();

            router.replace("/login");
            router.refresh();
        } catch {
            setError("Impossibile uscire. Riprova.");
        } finally {
            setLoggingOut(false);
        }
    }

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
                    apiKey: apiKey.trim(),
                    replace: reconnect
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

                <button
                    type="button"
                    className={styles.backLink}
                    onClick={handleBack}
                    disabled={loggingOut || loading}
                >
                    <ArrowLeft size={16} />
                    <span>{loggingOut ? "Uscita..." : "Indietro"}</span>
                </button>

                <div className={styles.iconWrapper}>
                    <KeyRound size={28} />
                </div>

                <div className={styles.header}>
                    <h2
                        id="api-modal-title"
                        className={styles.title}
                    >
                        {reconnect
                            ? "Chiave API non più valida"
                            : "Configura API Key Freshdesk"}
                    </h2>

                    <p
                        id="api-modal-description"
                        className={styles.description}
                    >
                        {reconnect
                            ? "La chiave API salvata non funziona più: forse è stata reimpostata su Freshdesk. Inserisci la nuova chiave per continuare."
                            : "Per utilizzare InstantDesk devi collegare il tuo account Freshdesk. Inserisci la tua chiave API personale per accedere ai ticket e alle informazioni del tuo account."}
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
                            : reconnect
                                ? "Verifica e aggiorna chiave"
                                : "Verifica e collega account"
                        }
                    </button>

                </form>

                {/* ---------- Guida: dove trovare la chiave ---------- */}
                <div className={styles.help}>
                    <button
                        type="button"
                        className={styles.helpToggle}
                        onClick={() => setShowHelp(!showHelp)}
                        aria-expanded={showHelp}
                        aria-controls="api-key-help"
                    >
                        <span>Dove trovo la chiave API?</span>
                        <ChevronDown
                            size={16}
                            className={`${styles.helpChevron} ${
                                showHelp ? styles.helpChevronOpen : ""
                            }`}
                        />
                    </button>

                    {showHelp && (
                        <div id="api-key-help" className={styles.helpBox}>
                            <ol className={styles.helpSteps}>
                                <li>Accedi al tuo account Freshdesk.</li>
                                <li>
                                    Clicca sulla tua{" "}
                                    <strong>immagine del profilo</strong> in alto a
                                    destra e scegli{" "}
                                    <strong>Impostazioni profilo</strong>{" "}
                                    (<em>Profile Settings</em>).
                                </li>
                                <li>
                                    Nel pannello a destra clicca{" "}
                                    <strong>Visualizza chiave API</strong>{" "}
                                    (<em>View API key</em>) e completa la verifica
                                    captcha.
                                </li>
                                <li>
                                    Copia la chiave e incollala nel campo qui sopra.
                                </li>
                            </ol>

                            <p className={styles.helpNote}>
                                Usa la chiave dell&apos;account Freshdesk con la
                                stessa email con cui ti sei registrato. Non cliccare
                                &quot;Reset&quot; se non serve: disconnette tutte le
                                altre app che usano quella chiave.
                            </p>
                        </div>
                    )}
                </div>

                <p className={styles.footer}>
                    La chiave API è necessaria per utilizzare
                    le funzionalità Freshdesk di InstantDesk.
                </p>

            </div>
        </div>
    );
}