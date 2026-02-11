"use client";

import { useEffect, useMemo, useState } from "react";
import { useAccount, useSignMessage } from "wagmi";
import { CheckCircle2, Loader2, AlertTriangle } from "lucide-react";

type ProfileResponse = { username: string | null } | { error: string };

export default function ProfileClient() {
  const { address, isConnected } = useAccount();
  const { signMessageAsync } = useSignMessage();
  const [username, setUsername] = useState("");
  const [currentUsername, setCurrentUsername] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "saving" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  const canSave = useMemo(() => {
    const v = username.trim();
    return v.length >= 3 && v.length <= 24;
  }, [username]);

  useEffect(() => {
    if (!isConnected || !address) return;
    let cancelled = false;
    (async () => {
      setStatus("loading");
      setError(null);
      try {
        const res = await fetch(`/api/user/profile?address=${address}`, { cache: "no-store" });
        const data = (await res.json().catch(() => null)) as ProfileResponse | null;
        if (cancelled) return;
        const name =
          data && "username" in data && typeof data.username === "string" ? data.username.trim() : "";
        setCurrentUsername(name || null);
        setUsername(name || "");
        setStatus("idle");
      } catch (e) {
        if (cancelled) return;
        setStatus("error");
        setError(e instanceof Error ? e.message : "Failed to load profile");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [address, isConnected]);

  const ensureSession = async () => {
    if (!address) throw new Error("No wallet connected");
    const meRes = await fetch("/api/auth/me", { cache: "no-store" });
    const me = (await meRes.json().catch(() => null)) as { address: string | null } | null;
    if (me?.address && me.address.toLowerCase() === address.toLowerCase()) return;

    const nonceRes = await fetch("/api/auth/nonce", { cache: "no-store" });
    const nonceBody = (await nonceRes.json().catch(() => null)) as { nonce?: string } | null;
    const nonce = nonceBody?.nonce;
    if (!nonce) throw new Error("Missing nonce");

    const message = `Block21 wants you to sign in with your Ethereum account:\n${address}\n\nNonce: ${nonce}\nIssued At: ${new Date().toISOString()}`;
    const signature = await signMessageAsync({ message });

    const loginRes = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ address, message, signature }),
    });
    if (!loginRes.ok) {
      const body = (await loginRes.json().catch(() => null)) as { error?: string } | null;
      throw new Error(body?.error || "Login failed");
    }
  };

  const save = async () => {
    setStatus("saving");
    setError(null);
    try {
      await ensureSession();
      const res = await fetch("/api/user/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });
      const data = (await res.json().catch(() => null)) as any;
      if (!res.ok) throw new Error(data?.error || "Failed to save");
      setCurrentUsername((data?.username as string | undefined) ?? username.trim());
      setStatus("success");
      window.dispatchEvent(new Event("b21_profile_updated"));
      setTimeout(() => setStatus("idle"), 1500);
    } catch (e) {
      setStatus("error");
      setError(e instanceof Error ? e.message : "Failed to save profile");
    }
  };

  if (!isConnected || !address) {
    return (
      <div className="glass-card p-8 rounded-2xl">
        <h1 className="text-3xl font-heading font-black text-white mb-3">Profile</h1>
        <p className="text-gray-400 text-sm">Connect your wallet, then click “Set Username” again.</p>
      </div>
    );
  }

  return (
    <div className="glass-card p-8 rounded-2xl">
      <h1 className="text-3xl font-heading font-black text-white mb-2">Profile</h1>
      <p className="text-gray-400 text-sm mb-6">
        Wallet: <span className="font-mono text-gray-300">{address}</span>
      </p>

      <div className="space-y-3">
        <label className="block text-sm text-gray-400 font-bold uppercase tracking-wide">Username</label>
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-gold-500/50 transition-colors font-mono"
          placeholder="your_name"
          maxLength={24}
        />
        <div className="text-xs text-gray-500">
          3–24 chars, letters/numbers/underscore. Current: {currentUsername ?? "—"}
        </div>
      </div>

      {error && (
        <div className="mt-5 p-4 rounded-lg flex items-start gap-3 bg-red-500/10 text-red-400 border border-red-500/20">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      <button
        type="button"
        onClick={save}
        disabled={!canSave || status === "saving" || status === "loading"}
        className="mt-6 w-full px-6 py-3 bg-gold-500 hover:bg-gold-700 text-black font-black uppercase tracking-wider rounded-xl transition-all shadow-[0_0_20px_rgba(212,175,55,0.4)] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {status === "saving" || status === "loading" ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" /> Saving...
          </>
        ) : status === "success" ? (
          <>
            <CheckCircle2 className="w-4 h-4" /> Saved
          </>
        ) : (
          "Set Username"
        )}
      </button>
    </div>
  );
}

