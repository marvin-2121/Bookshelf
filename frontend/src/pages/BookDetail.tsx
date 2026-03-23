import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Trash2,
  Edit3,
  BookOpen,
  Star,
  MessageSquare,
  Check,
  X,
} from "lucide-react";
import { format } from "date-fns";
import { getBook, updateBook, deleteBook, deleteReview } from "../api/client";
import ReviewForm from "../components/ReviewForm";
import StarRating from "../components/StarRating";
import type { BookStatus, Review } from "../types";

const STATUS_OPTIONS: { value: BookStatus; label: string; color: string }[] = [
  {
    value: "want_to_read",
    label: "Want to Read",
    color: "bg-blue-500/20 text-blue-300 border-blue-500/30",
  },
  {
    value: "reading",
    label: "Reading",
    color: "bg-amber-500/20 text-amber-300 border-amber-500/30",
  },
  {
    value: "completed",
    label: "Completed",
    color: "bg-green-500/20 text-green-300 border-green-500/30",
  },
];

const COVER_GRADIENTS = [
  "from-purple-600 to-blue-600",
  "from-pink-600 to-purple-600",
  "from-blue-600 to-cyan-600",
  "from-emerald-600 to-teal-600",
  "from-orange-600 to-red-600",
  "from-indigo-600 to-purple-600",
];

function SkeletonDetail() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-pulse">
      <div className="h-8 w-32 bg-white/10 rounded mb-8" />
      <div className="flex gap-8">
        <div className="w-48 aspect-[2/3] bg-white/10 rounded-2xl flex-shrink-0" />
        <div className="flex-1 space-y-4">
          <div className="h-8 bg-white/10 rounded w-3/4" />
          <div className="h-5 bg-white/10 rounded w-1/2" />
          <div className="h-10 bg-white/10 rounded w-40" />
        </div>
      </div>
    </div>
  );
}

export default function BookDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const bookId = Number(id);

  const [editingReviewId, setEditingReviewId] = useState<number | null>(null);
  const [showAddReview, setShowAddReview] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const queryClient = useQueryClient();

  const { data: book, isLoading } = useQuery({
    queryKey: ["book", bookId],
    queryFn: () => getBook(bookId),
  });

  const statusMutation = useMutation({
    mutationFn: (status: BookStatus) => updateBook(bookId, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["book", bookId] });
      queryClient.invalidateQueries({ queryKey: ["books"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteBook(bookId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["books"] });
      navigate("/");
    },
  });

  const deleteReviewMutation = useMutation({
    mutationFn: (reviewId: number) => deleteReview(reviewId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["book", bookId] });
      queryClient.invalidateQueries({ queryKey: ["books"] });
    },
  });

  if (isLoading) return <SkeletonDetail />;
  if (!book)
    return (
      <div className="max-w-5xl mx-auto px-8 py-16 text-center text-white/50">
        Book not found.
      </div>
    );

  const avgRating =
    book.reviews.length > 0
      ? book.reviews.reduce((s, r) => s + r.rating, 0) / book.reviews.length
      : null;

  const gradientIndex = book.id % COVER_GRADIENTS.length;
  const currentStatusOpt =
    STATUS_OPTIONS.find((o) => o.value === book.status) ?? STATUS_OPTIONS[0];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Back button */}
      <motion.button
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-white/50 hover:text-white mb-8 transition-colors group"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        Back to Library
      </motion.button>

      {/* Book hero */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row gap-8 mb-10"
      >
        {/* Cover */}
        <div className="flex-shrink-0 mx-auto sm:mx-0">
          <div className="w-44 sm:w-52 aspect-[2/3] rounded-2xl overflow-hidden shadow-2xl shadow-black/50">
            {book.cover_url ? (
              <img
                src={book.cover_url}
                alt={book.title}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = "none";
                }}
              />
            ) : (
              <div
                className={`w-full h-full bg-gradient-to-br ${COVER_GRADIENTS[gradientIndex]} flex items-center justify-center p-6`}
              >
                <div className="text-center">
                  <div className="text-5xl mb-3">📖</div>
                  <p className="text-white/80 text-sm font-medium leading-tight">
                    {book.title}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold text-white leading-tight mb-2">
            {book.title}
          </h1>
          <p className="text-white/60 text-lg mb-1">{book.author}</p>
          {book.isbn && (
            <p className="text-white/30 text-sm mb-4">ISBN: {book.isbn}</p>
          )}

          {/* Status dropdown */}
          <div className="mb-4">
            <p className="text-white/40 text-xs uppercase tracking-wider mb-2">
              Status
            </p>
            <div className="flex flex-wrap gap-2">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => statusMutation.mutate(opt.value)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium border transition-all ${
                    book.status === opt.value
                      ? opt.color + " ring-2 ring-offset-0 ring-white/20"
                      : "bg-white/5 text-white/40 border-white/10 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Stats */}
          <div className="flex flex-wrap gap-4 mt-4">
            {avgRating !== null && (
              <div className="glass rounded-xl px-4 py-3">
                <p className="text-white/40 text-xs uppercase tracking-wider mb-1">
                  Avg Rating
                </p>
                <StarRating
                  rating={Math.round(avgRating * 10) / 10}
                  size="md"
                />
              </div>
            )}
            <div className="glass rounded-xl px-4 py-3">
              <p className="text-white/40 text-xs uppercase tracking-wider mb-1">
                Reviews
              </p>
              <p className="text-white font-bold text-lg">
                {book.reviews.length}
              </p>
            </div>
            <div className="glass rounded-xl px-4 py-3">
              <p className="text-white/40 text-xs uppercase tracking-wider mb-1">
                Added
              </p>
              <p className="text-white font-medium text-sm">
                {format(new Date(book.date_added), "MMM d, yyyy")}
              </p>
            </div>
          </div>

          {/* Delete */}
          <div className="mt-6">
            {confirmDelete ? (
              <div className="flex items-center gap-2">
                <span className="text-white/60 text-sm">Are you sure?</span>
                <button
                  onClick={() => deleteMutation.mutate()}
                  className="flex items-center gap-1 px-3 py-1.5 bg-red-500/20 text-red-400 border border-red-500/30 rounded-lg text-sm hover:bg-red-500/30 transition-colors"
                >
                  <Check className="w-3 h-3" /> Yes, delete
                </button>
                <button
                  onClick={() => setConfirmDelete(false)}
                  className="flex items-center gap-1 px-3 py-1.5 bg-white/5 text-white/50 rounded-lg text-sm hover:bg-white/10 transition-colors"
                >
                  <X className="w-3 h-3" /> Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmDelete(true)}
                className="flex items-center gap-2 text-red-400/60 hover:text-red-400 text-sm transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Remove from library
              </button>
            )}
          </div>
        </div>
      </motion.div>

      {/* Reviews section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="glass-card rounded-2xl p-6"
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-bold text-white">Reviews</h2>
            {book.reviews.length > 0 && (
              <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full">
                {book.reviews.length}
              </span>
            )}
          </div>
          {!showAddReview && (
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => setShowAddReview(true)}
              className="flex items-center gap-2 px-4 py-2 bg-primary/20 text-primary border border-primary/30 hover:bg-primary hover:text-white rounded-xl text-sm font-medium transition-all"
            >
              <Edit3 className="w-4 h-4" />
              Write Review
            </motion.button>
          )}
        </div>

        {/* Add review form */}
        <AnimatePresence>
          {showAddReview && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-6 pb-6 border-b border-white/10"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-white">New Review</h3>
                <button
                  onClick={() => setShowAddReview(false)}
                  className="text-white/30 hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ReviewForm
                bookId={bookId}
                onDone={() => setShowAddReview(false)}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Reviews list */}
        {book.reviews.length === 0 && !showAddReview ? (
          <div className="text-center py-12">
            <Star className="w-10 h-10 text-white/20 mx-auto mb-3" />
            <p className="text-white/40 text-sm">
              No reviews yet. Be the first to review this book!
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {book.reviews.map((review) => (
              <ReviewItem
                key={review.id}
                review={review}
                bookId={bookId}
                isEditing={editingReviewId === review.id}
                onEdit={() => setEditingReviewId(review.id)}
                onCancelEdit={() => setEditingReviewId(null)}
                onDelete={() => deleteReviewMutation.mutate(review.id)}
              />
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}

interface ReviewItemProps {
  review: Review;
  bookId: number;
  isEditing: boolean;
  onEdit: () => void;
  onCancelEdit: () => void;
  onDelete: () => void;
}

function ReviewItem({
  review,
  bookId,
  isEditing,
  onEdit,
  onCancelEdit,
  onDelete,
}: ReviewItemProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <motion.div
      layout
      className="p-4 rounded-xl bg-white/5 border border-white/5 hover:border-white/10 transition-colors"
    >
      {isEditing ? (
        <div>
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-white/70">
              Editing review
            </span>
            <button
              onClick={onCancelEdit}
              className="text-white/30 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <ReviewForm bookId={bookId} existing={review} onDone={onCancelEdit} />
        </div>
      ) : (
        <div>
          <div className="flex items-start justify-between gap-4 mb-2">
            <StarRating rating={review.rating} size="sm" />
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <button
                onClick={onEdit}
                className="p-1.5 rounded-lg hover:bg-white/10 text-white/30 hover:text-white transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              {confirmDelete ? (
                <div className="flex items-center gap-1">
                  <button
                    onClick={onDelete}
                    className="px-2 py-1 bg-red-500/20 text-red-400 rounded text-xs hover:bg-red-500/30 transition-colors"
                  >
                    Delete
                  </button>
                  <button
                    onClick={() => setConfirmDelete(false)}
                    className="px-2 py-1 bg-white/5 text-white/40 rounded text-xs hover:bg-white/10 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setConfirmDelete(true)}
                  className="p-1.5 rounded-lg hover:bg-red-500/10 text-white/30 hover:text-red-400 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
          {review.comment && (
            <p className="text-white/70 text-sm leading-relaxed mt-2">
              {review.comment}
            </p>
          )}
          <p className="text-white/30 text-xs mt-2">
            {format(new Date(review.created_at), "MMM d, yyyy")}
          </p>
        </div>
      )}
    </motion.div>
  );
}
