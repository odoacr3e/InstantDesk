
"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import styles from "./apikeyfield.module.css";

export default function ApiKeyField({ apiKey }: { apiKey: string }) {
    const [visible, setVisible] = useState(false);

    return (
        <div className={styles.field}>
            <span className={styles.value}>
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