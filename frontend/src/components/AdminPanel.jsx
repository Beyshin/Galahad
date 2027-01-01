import {Files, ShieldCheck, Users} from "lucide-react";

const baseClass = "w-full text-left px-3 py-2 rounded-lg text-sm flex items-center gap-2 transition-colors";
const inactiveClass = `${baseClass} text-gray-600 hover:bg-gray-100`;
const activeClass = `${baseClass} bg-blue-50 text-blue-700 font-medium`;

export default function AdminPanel({onManageUsers, isManagingUsers}) {
    return (
        <section className="mx-4 mb-4 p-3 border border-gray-200 rounded-lg">
            <h2 className="flex items-center gap-2 px-3 mb-2 text-sm font-semibold text-gray-800">
                <ShieldCheck size={18} className="text-blue-600 shrink-0"/>
                Panel Administratora
            </h2>
            <button type="button" onClick={onManageUsers}
                    className={isManagingUsers ? activeClass : inactiveClass}>
                <Users size={16} className="shrink-0"/>
                Zarządzaj użytkownikami
            </button>
            {/* TODO: obsługa przycisku */}
            <button type="button" className={inactiveClass}>
                <Files size={16} className="shrink-0"/>
                Wyświetl wszystkie pliki
            </button>
        </section>
    );
}
