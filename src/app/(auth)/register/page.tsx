"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import styles from "./page.module.css";

export default function Register() {
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const passwordsMatch = password === confirmPassword;

    return (
        <main className={styles.container}>
            <div className={styles.registrationCard}>

                <div className={styles.header}>
                    <h1 className={styles.title}>InstantDesk</h1>
                    <p className={styles.subtitle}>
                        Crea il tuo account per iniziare
                    </p>
                </div>

                <form className={styles.form}>

                    {/* EMAIL */}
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

                    {/* PASSWORD */}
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

                    {/* CONFERMA PASSWORD */}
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

                    {/* ERRORE PASSWORD */}
                    {confirmPassword.length > 0 && !passwordsMatch && (
                        <p className={styles.passwordError}>
                            Le password non coincidono
                        </p>
                    )}

                    {/* REGISTRAZIONE */}
                    <button
                        type="button"
                        className={styles.submitButton}
                    >
                        Crea account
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