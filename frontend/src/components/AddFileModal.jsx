import {X, UploadCloud, Search, User} from "lucide-react";
import {useState} from "react";
import Button from "./Button.jsx";
import {usePopup} from "../context/PopupContext.jsx";



export default function AddFileModal({onClose, isOpen, onSubmit, groups}) {
    const [selectedFile, setSelectedFile] = useState(null);
    const [isUploading, setIsUploading] = useState(false);
    const [fileName, setFileName] = useState('');
    const [fileDescription, setFileDescription] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [selectedTags, setSelectedTags] = useState([]);

    const {addPopup} = usePopup();

    if (!isOpen) return null;

    const handleUpload = async () => {
        try{
            setIsUploading(true);

            const formData = new FormData();
            formData.append("file", selectedFile);

            if (fileName.trim()) {
                formData.append("name", fileName.trim());
            }

            if(fileDescription.trim()) {
                formData.append("description", fileDescription.trim());
            }

            selectedTags.forEach((tag) => {
                formData.append("tags", tag);
            });

            const res = await fetch("http://localhost:8080/api/addFile/", {
                method: 'POST',
                body: formData,
                credentials: "include",
            })

            if (res.ok) {
                if (onSubmit) onSubmit();
                addPopup(`Pomyślnie dodano plik: ${fileName}.`, "success");
                onClose();
            } else {
                addPopup("Wystąpił błąd podczas dodawania pliku.", "error")
                console.error(res.statusText);
            }
        }catch(err){
            console.error(err);
        }finally {
            setIsUploading(false);
        }
    }

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        setSelectedFile(file);

        if (file && !fileName) {
            setFileName(file.name);
        }
    };


    const handleSearch = (value) => {
        setSearchTerm(value);
        if (!value.trim()) {
            setSearchResults([]);
            return;
        }
        const filtered = (groups || []).filter(
            (g) =>
                g.toLowerCase().includes(value.toLowerCase()) &&
                !selectedTags.includes(g)
        );
        setSearchResults(filtered);
    };

    const handleSelectTag = (tag) => {
        setSelectedTags((prev) => [...prev, tag]);
        setSearchTerm('');
        setSearchResults([]);
    };

    const handleRemoveTag = (tag) => {
        setSelectedTags((prev) => prev.filter((t) => t !== tag));
    };


    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 relative">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 transition-colors"
                >
                    <X size={20} />
                </button>

                <h2 className="text-xl font-semibold text-gray-800 mb-6">Dodaj nowy plik</h2>

                <div className="mb-4">
                    <label htmlFor="fileName" className="block text-sm font-medium text-gray-700 mb-1">
                        Nazwa pliku
                    </label>
                    <input
                        type="text"
                        id="fileName"
                        className="w-full border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={fileName}
                        onChange={(e) => setFileName(e.target.value)}
                        placeholder="Wpisz nazwę..."
                    />
                </div>

                <div className="mb-4">
                    <label htmlFor="fileName" className="block text-sm font-medium text-gray-700 mb-1">
                        Opis
                    </label>
                    <textarea
                        id="fileDescription"
                        className="w-full border border-gray-300 rounded-lg p-2 pb-10 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={fileDescription}
                        onChange={(e) => setFileDescription(e.target.value)}
                        placeholder="Podaj opis dla pliku..."
                    />
                </div>

                <div className="relative mb-6">
                    {/* Selected tags */}
                    {selectedTags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-2">
                            {selectedTags.map((tag) => (
                                <span
                                    key={tag}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200"
                                >
                    {tag}
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveTag(tag)}
                                        className="hover:text-blue-900"
                                    >
                        <X size={12} />
                    </button>
                </span>
                            ))}
                        </div>
                    )}

                    <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Search size={18} className="text-gray-400" />
                        </div>
                        <input
                            type="text"
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                            placeholder="Szukaj tagów..."
                            value={searchTerm}
                            onChange={(e) => handleSearch(e.target.value)}
                        />
                    </div>

                    {searchResults.length > 0 && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                            {searchResults.map((group) => (
                                <button
                                    key={group}
                                    type="button"
                                    onClick={() => handleSelectTag(group)}
                                    className="w-full text-left px-4 py-2 hover:bg-gray-50 flex items-center gap-3 border-b border-gray-50 last:border-0"
                                >
                                    <span className="text-sm font-medium text-gray-700">{group}</span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 flex flex-col items-center justify-center mb-6 bg-gray-50">
                    <UploadCloud className="text-gray-400 mb-3" size={32} />

                    <input
                        type="file"
                        id="fileInput"
                        className="hidden"
                        onChange={handleFileChange}
                    />
                    <label
                        htmlFor="fileInput"
                        className="cursor-pointer text-blue-600 hover:text-blue-700 font-medium"
                    >
                        {selectedFile ? selectedFile.name : "Wybierz plik z dysku"}
                    </label>
                </div>

                <div className="flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors font-medium"
                    >
                        Anuluj
                    </button>
                    <Button
                        color={`text-white ${!selectedFile || isUploading ? 'bg-blue-300 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}`}
                        text={isUploading ? "Przesyłanie..." : "Wyślij"}
                        action={handleUpload}
                    />
                </div>
            </div>
        </div>
    );

}