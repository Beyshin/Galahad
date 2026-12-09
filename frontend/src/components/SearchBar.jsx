

export default function SearchBar({setFilter}) {

    return (
        <div className="flex justify-center mx-auto">
            <input className="border-blue-400 border-2 rounded-xl px-6 py-2" type="text" placeholder="Podaj nazwe pliku..." onChange={(e) => setFilter(e.target.value)} />
        </div>
    )
}