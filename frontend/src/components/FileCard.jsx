import {useState, useRef, useEffect} from "react";
import {FileText, MoreVertical, Share2, Trash2} from "lucide-react";

const FileCard = ({name, s3Url, onShare, onDelete, description, extension, s3Key, isOwner}) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setIsMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return (
        <div
            className="relative bg-white border border-gray-200 rounded-xl p-5 h-fit shadow-sm hover:shadow-md transition-all flex flex-col gap-3">
            <div className="flex flex-row gap-2 ml-auto items-center">
                <div className="px-2 py-1 bg-gradient-to-br text-white font-bold from-slate-300 to-cyan-300 rounded-lg flex justify-center">
                    <p className="text-[11px]">Muzyka</p>
                </div>
                <div className="px-2 py-1 bg-gradient-to-br text-white font-bold from-slate-300 to-lime-500 rounded-lg flex justify-center">
                    <p className="text-[11px]">Książki</p>
                </div>
                <div className="px-2 py-1 bg-gradient-to-br text-white font-bold from-slate-300 to-rose-500 rounded-lg flex justify-center">
                    <p className="text-[11px]">Gry</p>
                </div>

                <div className="relative" ref={menuRef}>
                    {isOwner ? (<button
                        onClick={() => setIsMenuOpen(!isMenuOpen)}
                        className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors focus:outline-none"
                    >
                        <MoreVertical size={20}/>
                    </button>) : null}


                    {isMenuOpen && (
                        <div
                            className="absolute right-0 mt-1 w-40 bg-white border border-gray-100 rounded-lg shadow-lg z-10 py-1">
                            <button
                                onClick={() => {
                                    setIsMenuOpen(false);
                                    if (onShare) onShare();
                                }}
                                className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 transition-colors"
                            >
                                <Share2 size={16}/> Udostępnij
                            </button>

                            <button
                                className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors"
                                onClick={() => {
                                    setIsMenuOpen(false);
                                    if (onDelete) onDelete();
                                }}
                            >
                                <Trash2 size={16}/> Usuń
                            </button>
                        </div>
                    )}
                </div>
            </div>


            <div className="flex justify-between items-start w-full mb-3">
                <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
                    <FileText size={28}/>
                </div>

            </div>


            <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-start justify-between gap-2">
                    <h3
                        className="font-semibold text-gray-900 text-sm line-clamp-2 break-words"
                        title={name}
                    >
                        {name}
                    </h3>
                    {extension && (
                        <span
                            className="shrink-0 inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold uppercase bg-blue-50 text-blue-700 border border-blue-200">
                            {extension}
                      </span>
                    )}
                </div>


                {description && (
                    <p className="text-xs text-gray-600 line-clamp-2 break-words">
                        <span className="font-medium text-gray-700">Opis:</span> {description}
                    </p>
                )}

                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                    <span className="font-medium shrink-0">Nazwa pliku:</span>
                    <code
                        className="px-1.5 py-0.5 bg-gray-100 text-gray-700 rounded font-mono text-[11px] truncate"
                        title={s3Key}
                    >
                        {s3Key}
                    </code>
                </div>
            </div>

            <div className="mt-4">
                <a
                    href={s3Url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block w-full py-2 bg-blue-600 hover:bg-blue-700 text-white text-center text-sm font-medium rounded-lg transition-colors"
                >
                    Otwórz
                </a>
            </div>
        </div>
    );
};

export default FileCard;