import React, { useState } from "react";
import { Lock, X, KeyRound, User, AlertCircle, Cloud, Loader2 } from "lucide-react";
import { useCMS } from "../context/CMSContext";

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: () => void;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
}) => {
  const { login, loginWithGoogle } = useCMS();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);

  if (!isOpen) return null;

  const handleGoogleLogin = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const res = await loginWithGoogle();
      if (res.ok) {
        onLoginSuccess();
        onClose();
      } else {
        setError(res.error || "No se pudo autenticar con Google.");
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const success = login(username, password);
    if (success) {
      setPassword("");
      onLoginSuccess();
      onClose();
    } else {
      setError("Usuario o contraseña incorrectos. Verifica tus credenciales.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-neutral-950 border border-neutral-700 rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-neutral-400 hover:text-white rounded-lg bg-neutral-900 border border-neutral-800 cursor-pointer"
          aria-label="Cerrar ventana"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center text-amber-400 shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display font-bold text-xl uppercase tracking-wider text-white">
              Acceso Administrador
            </h3>
            <p className="text-xs text-neutral-400 mt-0.5">
              Edita textos, fotos, precios, valoraciones y número de WhatsApp para todos los dispositivos.
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-red-950/40 border border-red-500/30 rounded-xl text-xs text-red-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Primary Cloud Admin Auth (Google) */}
        <div className="p-4 rounded-xl bg-amber-400/5 border border-amber-400/25 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
            <Cloud className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Guardar en la nube (todos los dispositivos)</span>
          </div>
          <p className="text-[11px] text-neutral-400 leading-relaxed">
            Inicia sesión con tu cuenta Google autorizada para que tus cambios, imágenes y WhatsApp queden publicados permanentemente.
          </p>
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={googleLoading}
            className="w-full py-3 px-4 rounded-xl font-display font-bold text-xs uppercase tracking-wider text-black bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-500 hover:brightness-110 active:scale-[0.99] transition-all shadow-md shadow-amber-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {googleLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Conectando con Google...</span>
              </>
            ) : (
              <>
                <Cloud className="w-4 h-4" />
                <span>Continuar con Google (Nube)</span>
              </>
            )}
          </button>
        </div>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-neutral-800" />
          <span className="shrink mx-3 text-[10px] uppercase tracking-widest text-neutral-500">
            o acceso local con clave
          </span>
          <div className="flex-grow border-t border-neutral-800" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label htmlFor="admin-user" className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
              Usuario
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-neutral-500 absolute left-3.5 top-3" />
              <input
                id="admin-user"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Usuario administrador"
                required
                autoComplete="username"
                className="w-full bg-neutral-900 border border-neutral-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div>
            <label htmlFor="admin-pass" className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1.5">
              Contraseña
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-neutral-500 absolute left-3.5 top-3" />
              <input
                id="admin-pass"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                autoComplete="current-password"
                className="w-full bg-neutral-900 border border-neutral-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl font-semibold text-xs uppercase tracking-wider text-neutral-200 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 transition-all cursor-pointer"
          >
            Entrar en Modo Local
          </button>
        </form>
      </div>
    </div>
  );
};
