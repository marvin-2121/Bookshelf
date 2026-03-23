import { useState } from "react";
import { motion } from "framer-motion";
import { Loader2, Save } from "lucide-react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { createHabitEntry, updateHabitEntry, getBooks } from "../api/client";
import type { HabitEntry } from "../types";
import { format } from "date-fns";


interface HabitEntryFormProps {
  existing?: HabitEntry;
  onDone?: () => void;
}

export default function HabitEntryForm({
  existing,
  onDone,
}: HabitEntryFormProps) {
  const today = format(new Date(), "yyyy-MM-dd");

  const [date, setDate] = useState(existing?.date ?? today);
  const [pagesRead, setPagesRead] = useState(existing?.pages_read ?? 0);
  const [minutesRead, setMinutesRead] = useState(existing?.minutes_read ?? 0);
  const [bookId, setBookId] = useState<number | "">(existing?.book_id ?? "");
  const [notes, setNotes] = useState(existing?.notes ?? "");

  const queryClient = useQueryClient();

  const { data: books = [] } = useQuery({
    queryKey: ["books"],
    queryFn: getBooks,
  });

  const mutation = useMutation({
    mutationFn: existing
      ? (data: Parameters<typeof updateHabitEntry>[1]) =>
          updateHabitEntry(existing.id, data)
      : (data: Parameters<typeof createHabitEntry>[0]) =>
          createHabitEntry(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["habits"] });
      queryClient.invalidateQueries({ queryKey: ["habitStats"] });
      if (!existing) {
        setDate(today);
        setPagesRead(0);
        setMinutesRead(0);
        setBookId("");
        setNotes("");
      }
      onDone?.();
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate({
      date,
      pages_read: pagesRead,
      minutes_read: minutesRead,
      book_id: bookId !== "" ? bookId : null,
      notes: notes || null,
    });
  };

  return (
    <motion.form
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      onSubmit={handleSubmit}
      className="space-y-4"
    >
      {/* Date */}
      <div>
        <label className="block text-sm font-medium text-white/70 mb-1.5">
          Date
        </label>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
          className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary/50 transition-all text-sm [color-scheme:dark]"
        />
      </div>

      {/* Pages & Minutes */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-white/70 mb-1.5">
            Pages Read
          </label>
          <input
            type="number"
            min={0}
            value={pagesRead}
            onChange={(e) => setPagesRead(Number(e.target.value))}
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary/50 transition-all text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-white/70 mb-1.5">
            Minutes Read
          </label>
          <input
            type="number"
            min={0}
            value={minutesRead}
            onChange={(e) => setMinutesRead(Number(e.target.value))}
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary/50 transition-all text-sm"
          />
        </div>
      </div>

      {/* Book selector */}
      <div>
        <label className="block text-sm font-medium text-white/70 mb-1.5">
          Book <span className="text-white/30">(optional)</span>
        </label>
        <select
          value={bookId}
          onChange={(e) =>
            setBookId(e.target.value !== "" ? Number(e.target.value) : "")
          }
          className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary/50 transition-all text-sm [color-scheme:dark]"
        >
          <option value="">— No specific book —</option>
          {books.map((b) => (
            <option key={b.id} value={b.id}>
              {b.title}
            </option>
          ))}
        </select>
      </div>

      {/* Notes */}
      <div>
        <label className="block text-sm font-medium text-white/70 mb-1.5">
          Notes <span className="text-white/30">(optional)</span>
        </label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder="What did you read? Any thoughts?"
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
          <Save className="w-4 h-4" />
        )}
        {existing ? "Update Entry" : "Log Reading"}
      </motion.button>
    </motion.form>
  );
}
