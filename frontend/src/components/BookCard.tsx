import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Star } from "lucide-react";
import type { Book } from "../types";
import StarRating from "./StarRating";

const STATUS_LABELS: Record<string, string> = {
  want_to_read: "Want to Read",
  reading: "Reading",
  completed: "Completed",
};

const STATUS_COLORS: Record<string, string> = {
  want_to_read: "bg-blue-500/20 text-blue-300 border border-blue-500/30",
  reading: "bg-amber-500/20 text-amber-300 border border-amber-500/30",
  completed: "bg-green-500/20 text-green-300 border border-green-500/30",
};

const COVER_GRADIENTS = [
  "from-purple-600 to-blue-600",
  "from-pink-600 to-purple-600",
  "from-blue-600 to-cyan-600",
  "from-emerald-600 to-teal-600",
  "from-orange-600 to-red-600",
  "from-indigo-600 to-purple-600",
];

interface BookCardProps {
  book: Book;
}

export default function BookCard({ book }: BookCardProps) {
  const navigate = useNavigate();

  const avgRating =
    book.reviews.length > 0
      ? book.reviews.reduce((s, r) => s + r.rating, 0) / book.reviews.length
      : null;

  const gradientIndex = book.id % COVER_GRADIENTS.length;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ y: -4, scale: 1.02 }}
      transition={{ duration: 0.2 }}
      onClick={() => navigate(`/book/${book.id}`)}
      className="glass-card rounded-2xl overflow-hidden cursor-pointer group hover:glow hover:border-primary/40 transition-all duration-300"
    >
      {/* Cover */}
      <div className="relative aspect-[2/3] overflow-hidden">
        {book.cover_url ? (
          <img
            src={book.cover_url}
            alt={book.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
              const parent = (e.target as HTMLImageElement).parentElement;
              if (parent) {
                parent.classList.add(
                  `bg-gradient-to-br`,
                  COVER_GRADIENTS[gradientIndex].split(" ")[0],
                  COVER_GRADIENTS[gradientIndex].split(" ")[1]
                );
              }
            }}
          />
        ) : (
          <div
            className={`w-full h-full bg-gradient-to-br ${COVER_GRADIENTS[gradientIndex]} flex items-center justify-center p-4`}
          >
            <div className="text-center">
              <div className="text-4xl mb-2">📖</div>
              <p className="text-white/80 text-xs font-medium text-center leading-tight">
                {book.title}
              </p>
            </div>
          </div>
        )}
        {/* Status badge overlay */}
        <div className="absolute top-2 left-2">
          <span
            className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_COLORS[book.status]}`}
          >
            {STATUS_LABELS[book.status]}
          </span>
        </div>
      </div>

      {/* Info */}
      <div className="p-3">
        <h3 className="font-semibold text-sm text-white leading-tight line-clamp-2 mb-1">
          {book.title}
        </h3>
        <p className="text-white/50 text-xs mb-2 truncate">{book.author}</p>
        {avgRating !== null ? (
          <StarRating rating={Math.round(avgRating * 10) / 10} size="sm" />
        ) : (
          <div className="flex items-center gap-1 text-xs text-white/30">
            <Star className="w-3 h-3" />
            <span>No reviews</span>
          </div>
        )}
      </div>
    </motion.div>
  );
}
