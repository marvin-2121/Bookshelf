import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Search, Plus, Loader2, BookOpen } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { searchOpenLibrary, createBook } from "../api/client";
import type { OpenLibraryBook, BookStatus } from "../types";

interface SearchModalProps {
  onClose: () => void;
}

const STATUS_OPTIONS: { value: BookStatus; label: string }[] = [
  { value: "want_to_read", label: "Want to Read" },
  { value: "reading", label: "Currently Reading" },
  { value: "completed", label: "Completed" },
];

export default function SearchModal({ onClose }: SearchModalProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<OpenLibraryBook[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<BookStatus>(
    "want_to_read"
  );
  const [addedKeys, setAddedKeys] = useState<Set<string>>(new Set());

  const queryClient = useQueryClient();

  const addMutation = useMutation({
    mutationFn: createBook,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["books"] });
    },
  });

  const handleSearch = useCallback(async () => {
    if (!query.trim()) return;
    setSearching(true);
    try {
      const data = await searchOpenLibrary(query.trim());
      setResults(data);
    } catch {
      // silently fail
    } finally {
      setSearching(false);
    }
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSearch();
  };

  const handleAdd = async (book: OpenLibraryBook) => {
    await addMutation.mutateAsync({
      title: book.title,
      author: book.author,
      isbn: book.isbn,
      cover_url: book.cover_url,
      open_library_key: book.key,
      status: selectedStatus,
    });
    setAddedKeys((prev) => new Set(prev).add(book.key));
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        style={{ backgroundColor: "rgba(0,0,0,0.7)" }}
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="glass-card rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-white/10">
            <div>
              <h2 className="text-xl font-bold text-white">Add Book</h2>
              <p className="text-white/50 text-sm mt-0.5">
                Search the Open Library catalogue
              </p>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Search bar */}
          <div className="p-6 pb-4 space-y-4">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                <input
                  autoFocus
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Search by title, author, ISBN…"
                  className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-primary/50 focus:bg-white/8 transition-all text-sm"
                />
              </div>
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={handleSearch}
                disabled={searching || !query.trim()}
                className="px-5 py-3 bg-primary hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl font-medium text-sm transition-colors flex items-center gap-2"
              >
                {searching ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
                Search
              </motion.button>
            </div>

            {/* Status selector */}
            <div className="flex items-center gap-2">
              <span className="text-white/50 text-xs">Add as:</span>
              <div className="flex gap-1">
                {STATUS_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setSelectedStatus(opt.value)}
                    className={`text-xs px-3 py-1.5 rounded-lg transition-colors ${
                      selectedStatus === opt.value
                        ? "bg-primary text-white"
                        : "bg-white/5 text-white/50 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Results */}
          <div className="flex-1 overflow-y-auto px-6 pb-6 space-y-3">
            {searching && (
              <div className="flex items-center justify-center py-12">
                <div className="text-center">
                  <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-3" />
                  <p className="text-white/50 text-sm">Searching…</p>
                </div>
              </div>
            )}

            {!searching && results.length === 0 && query && (
              <div className="flex items-center justify-center py-12">
                <div className="text-center">
                  <BookOpen className="w-12 h-12 text-white/20 mx-auto mb-3" />
                  <p className="text-white/50 text-sm">
                    No results found. Try different keywords.
                  </p>
                </div>
              </div>
            )}

            {!searching &&
              results.map((book) => {
                const added = addedKeys.has(book.key);
                return (
                  <motion.div
                    key={book.key}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex gap-4 p-3 rounded-xl bg-white/5 hover:bg-white/8 border border-white/5 hover:border-primary/20 transition-all group"
                  >
                    {/* Cover thumbnail */}
                    <div className="w-12 h-16 rounded-lg overflow-hidden flex-shrink-0 bg-white/10">
                      {book.cover_url ? (
                        <img
                          src={book.cover_url.replace("-L.jpg", "-M.jpg")}
                          alt={book.title}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display =
                              "none";
                          }}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <BookOpen className="w-5 h-5 text-white/30" />
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-white text-sm leading-tight line-clamp-2">
                        {book.title}
                      </p>
                      <p className="text-white/50 text-xs mt-0.5 truncate">
                        {book.author}
                      </p>
                      {book.isbn && (
                        <p className="text-white/30 text-xs mt-0.5">
                          ISBN: {book.isbn}
                        </p>
                      )}
                    </div>

                    {/* Add button */}
                    <div className="flex items-center">
                      <motion.button
                        whileTap={{ scale: 0.9 }}
                        onClick={() => !added && handleAdd(book)}
                        disabled={added || addMutation.isPending}
                        className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                          added
                            ? "bg-green-500/20 text-green-400 border border-green-500/30"
                            : "bg-primary/20 text-primary border border-primary/30 hover:bg-primary hover:text-white"
                        }`}
                      >
                        {added ? (
                          <>✓ Added</>
                        ) : (
                          <>
                            <Plus className="w-3 h-3" />
                            Add
                          </>
                        )}
                      </motion.button>
                    </div>
                  </motion.div>
                );
              })}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
