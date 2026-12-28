"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import styles from "./page.module.css";

export default function Register() {
    const router = useRouter();

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const passwordsMatch = password === confirmPassword;

    async function handleRegister(formData: FormData) {
        setError("");

        if (!passwordsMatch) {
            setError("Le password non coincidono");
            return;
        }

        const email = formData.get("email");

        setIsSubmitting(true);

        try {
            const res = await fetch("/api/auth/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email,
                    inputPassword: password,
                    confirmPassword
                })
            });
            const data = await res.json();

            if (!res.ok) {
                setError(data.error || "Errore durante la registrazione");
                return;
            }

            router.push("/login");
        } catch {
            setError("Impossibile contattare il server");
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <main className={styles.container}>
            <div className={styles.registrationCard}>

                <div className={styles.header}>
                    <h1 className={styles.title}>InstantDesk</h1>
                    <p className={styles.subtitle}>
                        Crea il tuo account per iniziare
                    </p>
                </div>

                <form action={handleRegister} className={styles.form}>

                    <div className={styles.formGroup}>
                        <label htmlFor="email">Email</label>

                        <input
                            type="email"
                            id="email"
                            name="email"
                            placeholder="nome@azienda.it"
                            autoComplete="email"
                            required
                            className={styles.input}
                        />
                    </div>

                    <div className={styles.formGroup}>
                        <label htmlFor="password">Password</label>

                        <div className={styles.passwordWrapper}>
                            <input
                                type={showPassword ? "text" : "password"}
                                id="password"
                                name="password"
                                placeholder="Inserisci la password"
                                autoComplete="new-password"
                                minLength={8}
                                required
                                className={styles.input}
                                value={password}
                                onChange={(p) => setPassword(p.target.value)}
                            />

                            <button
                                type="button"
                                className={styles.eyeButton}
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={
                                    showPassword
                                        ? "Nascondi password"
                                        : "Mostra password"
                                }
                                aria-pressed={showPassword}
                            >
                                {showPassword
                                    ? <EyeOff size={20} />
                                    : <Eye size={20} />
                                }
                            </button>
                        </div>
                    </div>

                    <div className={styles.formGroup}>
                        <label htmlFor="confirmationPassword">
                            Conferma Password
                        </label>

                        <div className={styles.passwordWrapper}>
                            <input
                                type={showConfirmPassword ? "text" : "password"}
                                id="confirmationPassword"
                                name="confirmationPassword"
                                placeholder="Conferma la password"
                                autoComplete="new-password"
                                minLength={8}
                                required
                                className={styles.input}
                                value={confirmPassword}
                                onChange={(p) => setConfirmPassword(p.target.value)}
                            />

                            <button
                                type="button"
                                className={styles.eyeButton}
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                aria-label={
                                    showConfirmPassword
                                        ? "Nascondi password"
                                        : "Mostra password"
                                }
                                aria-pressed={showConfirmPassword}
                            >
                                {showConfirmPassword
                                    ? <EyeOff size={20} />
                                    : <Eye size={20} />
                                }
                            </button>
                        </div>
                    </div>

                    {confirmPassword.length > 0 && !passwordsMatch && (
                        <p className={styles.passwordError}>
                            Le password non coincidono
                        </p>
                    )}

                    {error && (
                        <p className={styles.passwordError} role="alert">
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        className={styles.submitButton}
                        disabled={isSubmitting}
                    >
                        {isSubmitting ? "Creazione in corso..." : "Crea account"}
                    </button>

                </form>

                <div className={styles.footer}>
                    <p>
                        Hai già un account?{" "}
                        <Link href="/login" className={styles.loginLink}>
                            Accedi
                        </Link>
                    </p>
                </div>

            </div>
        </main>
    );
}