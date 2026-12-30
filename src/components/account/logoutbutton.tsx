
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import styles from "./logoutbutton.module.css";

export default function LogoutButton() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);

    async function handleLogout() {
        setLoading(true);

        try {
            const res = await fetch("/api/auth/logout", { method: "POST" });
            if (!res.ok) throw new Error();

            router.replace("/login");
            router.refresh();
        } catch {
            setLoading(false);
        }
    }

    return (
        <button
            type="button"
            className={styles.button}
            onClick={handleLogout}
            disabled={loading}
        >
            <LogOut size={16} />
            <span>{loading ? "Uscita in corso..." : "Esci"}</span>
        </button>
    );
}