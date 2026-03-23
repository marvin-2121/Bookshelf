import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  Flame,
  BookOpen,
  Clock,
  Calendar,
  Plus,
  Trash2,
  TrendingUp,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { format, getDaysInMonth, startOfMonth, getDay, parseISO, isToday, isSameMonth } from "date-fns";
import { getHabits, getHabitStats, deleteHabitEntry } from "../api/client";
import HabitEntryForm from "../components/HabitEntryForm";
import type { HabitEntry } from "../types";

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  color,
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  sub?: string;
  color: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card rounded-2xl p-5"
    >
      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${color}`}
      >
        <Icon className="w-5 h-5" />
      </div>
      <p className="text-white/50 text-xs uppercase tracking-wider mb-1">
        {label}
      </p>
      <p className="text-2xl font-bold text-white">{value}</p>
      {sub && <p className="text-white/40 text-xs mt-1">{sub}</p>}
    </motion.div>
  );
}

// Calendar heatmap
function CalendarHeatmap({
  entries,
  year,
  month,
}: {
  entries: HabitEntry[];
  year: number;
  month: number;
}) {
  const daysInMonth = getDaysInMonth(new Date(year, month - 1));
  const firstDayOfWeek = getDay(startOfMonth(new Date(year, month - 1)));

  // Build a map of date -> pages
  const dateMap: Record<string, number> = {};
  entries.forEach((e) => {
    const key = e.date;
    dateMap[key] = (dateMap[key] || 0) + e.pages_read;
  });

  const maxPages = Math.max(...Object.values(dateMap), 1);

  const getIntensity = (pages: number) => {
    if (pages === 0) return 0;
    const ratio = pages / maxPages;
    if (ratio < 0.25) return 1;
    if (ratio < 0.5) return 2;
    if (ratio < 0.75) return 3;
    return 4;
  };

  const intensityClasses = [
    "bg-white/5 border border-white/10",
    "bg-primary/20 border border-primary/30",
    "bg-primary/40 border border-primary/50",
    "bg-primary/60 border border-primary/70",
    "bg-primary border border-primary",
  ];

  const weekDays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

  return (
    <div>
      {/* Week day labels */}
      <div className="grid grid-cols-7 gap-1 mb-1">
        {weekDays.map((d) => (
          <div key={d} className="text-center text-white/30 text-xs py-1">
            {d}
          </div>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-7 gap-1">
        {/* Empty cells for first week offset */}
        {Array.from({ length: firstDayOfWeek }).map((_, i) => (
          <div key={`empty-${i}`} />
        ))}

        {/* Day cells */}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const day = i + 1;
          const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          const pages = dateMap[dateStr] || 0;
          const intensity = getIntensity(pages);
          const todayFlag = isToday(parseISO(dateStr));

          return (
            <motion.div
              key={day}
              whileHover={{ scale: 1.1 }}
              title={
                pages > 0
                  ? `${format(parseISO(dateStr), "MMM d")}: ${pages} pages`
                  : format(parseISO(dateStr), "MMM d")
              }
              className={`aspect-square rounded-md flex items-center justify-center text-xs cursor-default transition-all ${
                intensityClasses[intensity]
              } ${todayFlag ? "ring-2 ring-secondary ring-offset-0" : ""}`}
            >
              <span
                className={`${pages > 0 ? "text-white font-medium" : "text-white/30"} text-[10px]`}
              >
                {day}
              </span>
            </motion.div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-1 mt-3 justify-end">
        <span className="text-white/30 text-xs mr-1">Less</span>
        {intensityClasses.map((cls, i) => (
          <div key={i} className={`w-3 h-3 rounded-sm ${cls}`} />
        ))}
        <span className="text-white/30 text-xs ml-1">More</span>
      </div>
    </div>
  );
}

function SkeletonStats() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8 animate-pulse">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="glass-card rounded-2xl p-5 h-32" />
      ))}
    </div>
  );
}

export default function HabitsPage() {
  const [showForm, setShowForm] = useState(false);
  const [editingEntry, setEditingEntry] = useState<HabitEntry | null>(null);

  const today = new Date();
  const [calYear, setCalYear] = useState(today.getFullYear());
  const [calMonth, setCalMonth] = useState(today.getMonth() + 1);

  const queryClient = useQueryClient();

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["habitStats"],
    queryFn: getHabitStats,
  });

  const { data: allEntries = [], isLoading: entriesLoading } = useQuery({
    queryKey: ["habits"],
    queryFn: () => getHabits(),
  });

  const { data: monthEntries = [] } = useQuery({
    queryKey: ["habits", calYear, calMonth],
    queryFn: () => getHabits({ year: calYear, month: calMonth }),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteHabitEntry,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["habits"] });
      queryClient.invalidateQueries({ queryKey: ["habitStats"] });
    },
  });

  const prevMonth = () => {
    if (calMonth === 1) {
      setCalYear((y) => y - 1);
      setCalMonth(12);
    } else {
      setCalMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (calMonth === 12) {
      setCalYear((y) => y + 1);
      setCalMonth(1);
    } else {
      setCalMonth((m) => m + 1);
    }
  };

  const recentEntries = [...allEntries].slice(0, 20);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8"
      >
        <div>
          <h1 className="text-3xl font-bold text-gradient">Reading Habits</h1>
          <p className="text-white/50 text-sm mt-1">
            Track your daily reading progress
          </p>
        </div>
        <motion.button
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => {
            setEditingEntry(null);
            setShowForm(true);
          }}
          className="flex items-center gap-2 px-5 py-3 bg-primary hover:bg-primary/90 rounded-xl font-medium text-sm transition-colors glow"
        >
          <Plus className="w-4 h-4" />
          Log Reading
        </motion.button>
      </motion.div>

      {/* Stats cards */}
      {statsLoading ? (
        <SkeletonStats />
      ) : stats ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <StatCard
            icon={BookOpen}
            label="Total Pages"
            value={stats.total_pages.toLocaleString()}
            color="bg-primary/20 text-primary"
          />
          <StatCard
            icon={Clock}
            label="Total Minutes"
            value={stats.total_minutes.toLocaleString()}
            sub={`≈ ${Math.round(stats.total_minutes / 60)} hours`}
            color="bg-secondary/20 text-secondary"
          />
          <StatCard
            icon={Flame}
            label="Current Streak"
            value={`${stats.current_streak} days`}
            sub={`Longest: ${stats.longest_streak} days`}
            color="bg-orange-500/20 text-orange-400"
          />
          <StatCard
            icon={TrendingUp}
            label="This Month"
            value={stats.entries_this_month}
            sub={`${stats.entries_this_week} this week`}
            color="bg-green-500/20 text-green-400"
          />
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Calendar heatmap */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="lg:col-span-3 glass-card rounded-2xl p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary" />
              <h2 className="font-bold text-white">Reading Calendar</h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={prevMonth}
                className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
              >
                <ChevronLeft className="w-4 h-4 text-white/60" />
              </button>
              <span className="text-white/70 text-sm font-medium w-28 text-center">
                {format(new Date(calYear, calMonth - 1), "MMMM yyyy")}
              </span>
              <button
                onClick={nextMonth}
                className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
              >
                <ChevronRight className="w-4 h-4 text-white/60" />
              </button>
            </div>
          </div>

          <CalendarHeatmap
            entries={monthEntries}
            year={calYear}
            month={calMonth}
          />
        </motion.div>

        {/* Log form / recent entries */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="lg:col-span-2 space-y-4"
        >
          {/* Form panel */}
          <AnimatePresence>
            {showForm && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="glass-card rounded-2xl p-6 overflow-hidden"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-white">
                    {editingEntry ? "Edit Entry" : "Log Reading Session"}
                  </h3>
                  <button
                    onClick={() => {
                      setShowForm(false);
                      setEditingEntry(null);
                    }}
                    className="text-white/30 hover:text-white transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <HabitEntryForm
                  existing={editingEntry ?? undefined}
                  onDone={() => {
                    setShowForm(false);
                    setEditingEntry(null);
                  }}
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Recent entries */}
          <div className="glass-card rounded-2xl p-6">
            <h3 className="font-bold text-white mb-4">Recent Sessions</h3>
            {entriesLoading ? (
              <div className="space-y-3 animate-pulse">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-14 bg-white/5 rounded-xl" />
                ))}
              </div>
            ) : recentEntries.length === 0 ? (
              <div className="text-center py-8">
                <BookOpen className="w-8 h-8 text-white/20 mx-auto mb-2" />
                <p className="text-white/40 text-sm">No sessions logged yet.</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {recentEntries.map((entry) => (
                  <EntryRow
                    key={entry.id}
                    entry={entry}
                    onEdit={() => {
                      setEditingEntry(entry);
                      setShowForm(true);
                    }}
                    onDelete={() => deleteMutation.mutate(entry.id)}
                  />
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function EntryRow({
  entry,
  onEdit,
  onDelete,
}: {
  entry: HabitEntry;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <motion.div
      layout
      className="flex items-center gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/8 border border-white/5 group transition-all"
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-white/80 text-xs font-medium">
            {format(parseISO(entry.date), "MMM d, yyyy")}
          </span>
          {entry.book && (
            <span className="text-primary text-xs truncate max-w-[120px]">
              · {entry.book.title}
            </span>
          )}
        </div>
        <div className="flex gap-3 mt-0.5">
          {entry.pages_read > 0 && (
            <span className="text-white/40 text-xs">
              {entry.pages_read} pages
            </span>
          )}
          {entry.minutes_read > 0 && (
            <span className="text-white/40 text-xs">
              {entry.minutes_read} min
            </span>
          )}
          {entry.notes && (
            <span className="text-white/30 text-xs truncate max-w-[100px]">
              {entry.notes}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        {confirmDelete ? (
          <>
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
          </>
        ) : (
          <>
            <button
              onClick={onDelete}
              className="p-1 rounded hover:bg-red-500/10 text-white/30 hover:text-red-400 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </>
        )}
      </div>
    </motion.div>
  );
}
