import { Suspense } from "react";
import Navbar from "@/components/navbar/navbar";

export default function Home() {
    return (
        <main>
            <Suspense fallback={null}>
                <Navbar />
            </Suspense>
            <h1>InstantDesk</h1>
        </main>
    );
}