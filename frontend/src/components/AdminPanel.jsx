import {Files, ShieldCheck, Users} from "lucide-react";

const buttonClass = "w-full text-left px-3 py-2 rounded-lg text-sm text-gray-600 hover:bg-gray-100 flex items-center gap-2 transition-colors";

export default function AdminPanel() {
    return (
        <section className="mx-4 mb-4 p-3 border border-gray-200 rounded-lg">
            <h2 className="flex items-center gap-2 px-3 mb-2 text-sm font-semibold text-gray-800">
                <ShieldCheck size={18} className="text-blue-600 shrink-0"/>
                Panel Administratora
            </h2>
            {/* TODO: obsługa przycisków */}
            <button type="button" className={buttonClass}>
                <Users size={16} className="shrink-0"/>
                Zarządzaj użytkownikami
            </button>
            <button type="button" className={buttonClass}>
                <Files size={16} className="shrink-0"/>
                Wyświetl wszystkie pliki
            </button>
        </section>
    );
}
