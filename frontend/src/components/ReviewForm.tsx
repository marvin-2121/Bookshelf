import { useState } from "react";
import { motion } from "framer-motion";
import { Loader2, Send } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createReview, updateReview } from "../api/client";
import type { Review } from "../types";

interface ReviewFormProps {
  bookId: number;
  existing?: Review;
  onDone?: () => void;
}

export default function ReviewForm({
  bookId,
  existing,
  onDone,
}: ReviewFormProps) {
  const [rating, setRating] = useState(existing?.rating ?? 7);
  const [comment, setComment] = useState(existing?.comment ?? "");
  const [hovered, setHovered] = useState<number | null>(null);

  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: existing
      ? (data: { rating: number; comment: string }) =>
          updateReview(existing.id, data)
      : (data: { rating: number; comment: string }) =>
          createReview({ book_id: bookId, ...data }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["book", bookId] });
      queryClient.invalidateQueries({ queryKey: ["books"] });
      if (!existing) {
        setRating(7);
        setComment("");
      }
      onDone?.();
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate({ rating, comment });
  };

  const displayRating = hovered ?? rating;

  return (
    <motion.form
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      onSubmit={handleSubmit}
      className="space-y-4"
    >
      {/* Rating */}
      <div>
        <label className="block text-sm font-medium text-white/70 mb-2">
          Rating:{" "}
          <span className="text-primary font-bold text-base">
            {displayRating}/10
          </span>
        </label>

        {/* Dot-based rating selector */}
        <div className="flex gap-1.5 flex-wrap">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((val) => (
            <motion.button
              key={val}
              type="button"
              whileHover={{ scale: 1.2 }}
              whileTap={{ scale: 0.9 }}
              onMouseEnter={() => setHovered(val)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => setRating(val)}
              className={`w-7 h-7 rounded-full text-xs font-bold transition-all ${
                val <= displayRating
                  ? "bg-primary text-white shadow-lg shadow-primary/30"
                  : "bg-white/10 text-white/40 hover:bg-white/20"
              }`}
            >
              {val}
            </motion.button>
          ))}
        </div>

        {/* Slider fallback */}
        <input
          type="range"
          min={1}
          max={10}
          value={rating}
          onChange={(e) => setRating(Number(e.target.value))}
          className="w-full mt-3 accent-primary cursor-pointer"
        />
      </div>

      {/* Comment */}
      <div>
        <label className="block text-sm font-medium text-white/70 mb-2">
          Review <span className="text-white/30">(optional)</span>
        </label>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={4}
          placeholder="Share your thoughts about this book…"
          className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-primary/50 resize-none transition-all text-sm"
        />
      </div>

      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        type="submit"
        disabled={mutation.isPending}
        className="flex items-center gap-2 px-6 py-3 bg-primary hover:bg-primary/90 disabled:opacity-50 rounded-xl font-medium transition-colors text-sm"
      >
        {mutation.isPending ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Send className="w-4 h-4" />
        )}
        {existing ? "Update Review" : "Submit Review"}
      </motion.button>
    </motion.form>
  );
}
