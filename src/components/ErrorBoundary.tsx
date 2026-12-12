import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || "Ocurrió un error inesperado.",
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("Application ErrorBoundary caught:", error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendlyMsg = "Ocurrió un problema inesperado al cargar o guardar los datos.";
      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed?.error) {
          if (String(parsed.error).toLowerCase().includes("permission")) {
            friendlyMsg =
              "No tienes permisos para realizar esta acción en la nube. Verifica que hayas iniciado sesión con la cuenta de Google autorizada.";
          } else {
            friendlyMsg = String(parsed.error);
          }
        }
      } catch {
        if (this.state.errorMessage) {
          friendlyMsg = this.state.errorMessage;
        }
      }

      return (
        <div className="min-h-screen bg-[#070709] text-neutral-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-neutral-950 border border-neutral-800 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="font-display font-bold text-xl uppercase tracking-wider text-white">
              Error de Sincronización
            </h2>
            <p className="text-xs text-neutral-300 leading-relaxed">{friendlyMsg}</p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-amber-400 hover:bg-amber-300 text-black cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Recargar Página</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
