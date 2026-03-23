import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, BookOpen, Search } from "lucide-react";
import { getBooks } from "../api/client";
import BookCard from "../components/BookCard";
import SearchModal from "../components/SearchModal";
import type { BookStatus } from "../types";

type Filter = "all" | BookStatus;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "want_to_read", label: "Want to Read" },
  { value: "reading", label: "Reading" },
  { value: "completed", label: "Completed" },
];

// Skeleton loader card
function SkeletonCard() {
  return (
    <div className="glass-card rounded-2xl overflow-hidden animate-pulse">
      <div className="aspect-[2/3] bg-white/5" />
      <div className="p-3 space-y-2">
        <div className="h-3 bg-white/5 rounded w-4/5" />
        <div className="h-3 bg-white/5 rounded w-3/5" />
        <div className="h-3 bg-white/5 rounded w-2/5" />
      </div>
    </div>
  );
}

export default function Home() {
  const [showSearch, setShowSearch] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");

  const { data: books = [], isLoading } = useQuery({
    queryKey: ["books"],
    queryFn: getBooks,
  });

  const filtered =
    filter === "all" ? books : books.filter((b) => b.status === filter);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8"
      >
        <div>
          <h1 className="text-3xl font-bold text-gradient">My Library</h1>
          <p className="text-white/50 text-sm mt-1">
            {books.length} {books.length === 1 ? "book" : "books"} in your
            collection
          </p>
        </div>
        <motion.button
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => setShowSearch(true)}
          className="flex items-center gap-2 px-5 py-3 bg-primary hover:bg-primary/90 rounded-xl font-medium text-sm transition-colors glow"
        >
          <Plus className="w-4 h-4" />
          Add Book
        </motion.button>
      </motion.div>

      {/* Filter tabs */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="flex flex-wrap gap-2 mb-8"
      >
        {FILTERS.map(({ value, label }) => {
          const count =
            value === "all"
              ? books.length
              : books.filter((b) => b.status === value).length;
          return (
            <button
              key={value}
              onClick={() => setFilter(value)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                filter === value
                  ? "bg-primary text-white shadow-lg shadow-primary/30"
                  : "bg-white/5 text-white/50 hover:bg-white/10 hover:text-white"
              }`}
            >
              {label}
              <span
                className={`text-xs px-1.5 py-0.5 rounded-full ${
                  filter === value ? "bg-white/20" : "bg-white/10"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </motion.div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : filtered.length > 0 ? (
        <motion.div
          layout
          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4"
        >
          <AnimatePresence mode="popLayout">
            {filtered.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </AnimatePresence>
        </motion.div>
      ) : (
        // Empty state
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center justify-center py-24 text-center"
        >
          <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center mb-6">
            <BookOpen className="w-12 h-12 text-primary/50" />
          </div>
          <h3 className="text-xl font-semibold text-white/70 mb-2">
            {filter === "all"
              ? "Your library is empty"
              : `No books in "${FILTERS.find((f) => f.value === filter)?.label}"`}
          </h3>
          <p className="text-white/40 text-sm mb-6 max-w-sm">
            {filter === "all"
              ? "Search the Open Library catalogue to discover and add books to your collection."
              : "Add some books to this category or switch to a different filter."}
          </p>
          {filter === "all" && (
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => setShowSearch(true)}
              className="flex items-center gap-2 px-6 py-3 bg-primary hover:bg-primary/90 rounded-xl font-medium transition-colors"
            >
              <Search className="w-4 h-4" />
              Search Books
            </motion.button>
          )}
        </motion.div>
      )}

      {/* Search Modal */}
      {showSearch && <SearchModal onClose={() => setShowSearch(false)} />}
    </div>
  );
}
