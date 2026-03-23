import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { BookOpen } from "lucide-react";
import { motion } from "framer-motion";
import { registerUser } from "../api/client";
import { useAuth } from "../context/AuthContext";
import type { AxiosError } from "axios";

export default function RegisterPage() {
  const { login, isAuthenticated } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const mutation = useMutation({
    mutationFn: registerUser,
    onSuccess: (data) => {
      login(data.access_token, data.user);
    },
  });

  if (isAuthenticated) return <Navigate to="/" replace />;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate({ email, display_name: displayName, password });
  };

  const errorMessage = () => {
    if (!mutation.isError) return null;
    const err = mutation.error as AxiosError<{ detail: string }>;
    if (err.response?.status === 409) return "Email already registered.";
    return "Something went wrong. Please try again.";
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md"
      >
        <div className="bg-card border border-white/10 rounded-2xl p-8 shadow-2xl">
          {/* Logo */}
          <div className="flex items-center justify-center gap-2 mb-8">
            <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
              <BookOpen className="w-6 h-6 text-primary" />
            </div>
            <span className="font-bold text-2xl text-gradient">Bookshelf</span>
          </div>

          <h1 className="text-xl font-semibold text-white text-center mb-6">
            Create your account
          </h1>

          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="text"
              placeholder="Display name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10
                         text-white placeholder:text-white/40 focus:outline-none
                         focus:border-primary/60 transition-colors"
            />
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10
                         text-white placeholder:text-white/40 focus:outline-none
                         focus:border-primary/60 transition-colors"
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10
                         text-white placeholder:text-white/40 focus:outline-none
                         focus:border-primary/60 transition-colors"
            />

            {mutation.isError && (
              <p className="text-red-400 text-sm text-center">
                {errorMessage()}
              </p>
            )}

            <motion.button
              type="submit"
              disabled={mutation.isPending}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              className="w-full py-3 rounded-lg bg-primary text-white font-medium
                         hover:bg-primary/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {mutation.isPending ? "Creating account…" : "Create Account"}
            </motion.button>
          </form>

          <p className="text-white/40 text-sm text-center mt-6">
            Already have an account?{" "}
            <Link to="/login" className="text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
