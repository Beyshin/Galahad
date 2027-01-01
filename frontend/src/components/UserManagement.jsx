import {useCallback, useEffect, useState} from "react";
import {Pencil, UserPlus} from "lucide-react";
import {usePopup} from "../context/PopupContext.jsx";

const API_URL = "http://localhost:8080/api/adminUsers/";
const EMPTY_FORM = {username: "", password: "", passwordConfirm: "", groups: []};

const inputClass = "w-full border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-blue-500";
const labelClass = "block text-sm font-medium text-gray-700 mb-1";

function FieldError({messages}) {
    if (!messages) return null;
    return <p className="mt-1 text-sm text-red-600">{messages.join(" ")}</p>;
}

export default function UserManagement() {
    const [users, setUsers] = useState([]);
    const [groups, setGroups] = useState([]);
    const [status, setStatus] = useState("loading");
    const [form, setForm] = useState(EMPTY_FORM);
    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    const {addPopup} = usePopup();

    const fetchUsers = useCallback(async () => {
        try {
            const res = await fetch(API_URL, {credentials: "include"});
            if (!res.ok) throw new Error(`HTTP ${res.status}`);

            const data = await res.json();
            setUsers(data.users);
            setGroups(data.groups);
            setStatus("ready");
        } catch (err) {
            console.error(err);
            setStatus("error");
        }
    }, []);

    useEffect(() => {
        fetchUsers();
    }, [fetchUsers]);

    const updateField = (field, value) => {
        setForm((prev) => ({...prev, [field]: value}));
        setErrors((prev) => ({...prev, [field]: undefined}));
    };

    const toggleGroup = (id) => {
        updateField("groups", form.groups.includes(id)
            ? form.groups.filter((groupId) => groupId !== id)
            : [...form.groups, id]);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (form.password !== form.passwordConfirm) {
            setErrors({passwordConfirm: ["Hasła nie są takie same."]});
            return;
        }

        setIsSubmitting(true);
        setErrors({});
        try {
            const res = await fetch(API_URL, {
                method: "POST",
                credentials: "include",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({
                    username: form.username,
                    password: form.password,
                    groups: form.groups,
                }),
            });
            const data = await res.json();

            if (res.ok) {
                addPopup(`Utworzono użytkownika ${data.user.username}.`, "success");
                setForm(EMPTY_FORM);
                await fetchUsers();
            } else {
                setErrors(data.errors || {});
                addPopup("Nie udało się utworzyć użytkownika.", "error");
            }
        } catch (err) {
            console.error(err);
            addPopup("Błąd połączenia z serwerem.", "error");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <>
            <header className="px-8 py-6 bg-white shadow-sm z-10">
                <h2 className="text-xl font-semibold text-gray-800">Zarządzanie użytkownikami</h2>
            </header>

            <div className="flex-1 p-8 overflow-y-auto space-y-8">
                <form onSubmit={handleSubmit}
                      className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm max-w-3xl">
                    <h3 className="text-lg font-semibold text-gray-800 mb-4">Dodaj pracownika</h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2">
                            <label htmlFor="newUsername" className={labelClass}>Nazwa użytkownika</label>
                            <input id="newUsername" type="text" required maxLength={150} autoComplete="off"
                                   className={inputClass} value={form.username}
                                   onChange={(e) => updateField("username", e.target.value)}/>
                            <FieldError messages={errors.username}/>
                        </div>
                        <div>
                            <label htmlFor="newPassword" className={labelClass}>Hasło</label>
                            <input id="newPassword" type="password" required autoComplete="new-password"
                                   className={inputClass} value={form.password}
                                   onChange={(e) => updateField("password", e.target.value)}/>
                            <FieldError messages={errors.password}/>
                        </div>
                        <div>
                            <label htmlFor="newPasswordConfirm" className={labelClass}>Potwierdź hasło</label>
                            <input id="newPasswordConfirm" type="password" required autoComplete="new-password"
                                   className={inputClass} value={form.passwordConfirm}
                                   onChange={(e) => updateField("passwordConfirm", e.target.value)}/>
                            <FieldError messages={errors.passwordConfirm}/>
                        </div>
                    </div>

                    <fieldset className="mt-4">
                        <legend className={labelClass}>Grupy</legend>
                        {groups.length === 0 ? (
                            <p className="text-sm text-gray-500">Brak grup do wyboru.</p>
                        ) : (
                            <div className="flex flex-wrap gap-x-5 gap-y-2 max-h-40 overflow-y-auto">
                                {groups.map((group) => (
                                    <label key={group.id}
                                           className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                                        <input type="checkbox" checked={form.groups.includes(group.id)}
                                               onChange={() => toggleGroup(group.id)}/>
                                        {group.name}
                                    </label>
                                ))}
                            </div>
                        )}
                        <FieldError messages={errors.groups}/>
                    </fieldset>

                    <button type="submit" disabled={isSubmitting}
                            className="mt-6 px-4 py-2 flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-medium rounded-lg transition-colors">
                        <UserPlus size={18}/>
                        {isSubmitting ? "Zapisywanie..." : "Dodaj pracownika"}
                    </button>
                </form>

                <section className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-x-auto">
                    <h3 className="text-lg font-semibold text-gray-800 p-6 pb-4">Użytkownicy</h3>
                    {status === "loading" && <p className="px-6 pb-6 text-gray-500">Ładowanie...</p>}
                    {status === "error" && (
                        <p className="px-6 pb-6 text-red-600">Nie udało się pobrać użytkowników.</p>
                    )}
                    {status === "ready" && (
                        <table className="w-full text-sm text-left">
                            <thead className="bg-gray-50 text-gray-600">
                            <tr>
                                <th className="px-6 py-3 font-medium">Nazwa</th>
                                <th className="px-6 py-3 font-medium">Rola</th>
                                <th className="px-6 py-3 font-medium">Grupy</th>
                                <th className="px-6 py-3 font-medium text-right">Akcje</th>
                            </tr>
                            </thead>
                            <tbody>
                            {users.map((user) => (
                                <tr key={user.id} className="border-t border-gray-100 text-gray-700">
                                    <td className="px-6 py-3 font-medium text-gray-900">{user.username}</td>
                                    <td className="px-6 py-3">{user.is_admin ? "Administrator" : "Pracownik"}</td>
                                    <td className="px-6 py-3">{user.groups.join(", ") || "—"}</td>
                                    <td className="px-6 py-3">
                                        {/* TODO: edycja użytkownika */}
                                        <button type="button"
                                                className="ml-auto px-3 py-1.5 flex items-center gap-2 text-blue-700 hover:bg-blue-50 rounded-lg transition-colors">
                                            <Pencil size={16}/>
                                            Edytuj
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    )}
                </section>
            </div>
        </>
    );
}
