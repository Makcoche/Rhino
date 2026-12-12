import React from "react";
import { MessageSquare, ShieldCheck, FileText, Lock, Settings, Truck, CreditCard } from "lucide-react";
import { useCMS } from "../context/CMSContext";

interface FooterProps {
  onOpenChecklist: () => void;
  onOrderClick: () => void;
  onOpenLogin: () => void;
  onOpenAdminPanel: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenChecklist,
  onOrderClick,
  onOpenLogin,
  onOpenAdminPanel,
}) => {
  const { data, isAdmin } = useCMS();

  return (
    <footer className="bg-[#050507] border-t border-neutral-800 text-neutral-400 text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 mb-12">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              {data.logoImage ? (
                <div className="h-12 bg-white rounded-lg px-2.5 py-1 flex items-center justify-center shadow-sm shrink-0">
                  <img
                    src={data.logoImage}
                    alt={`${data.brand} ${data.line} - Logo oficial`}
                    className="h-full w-auto object-contain"
                    referrerPolicy="no-referrer"
                  />
                </div>
              ) : (
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500 to-red-600 flex items-center justify-center font-display font-bold text-black text-lg">
                  IK
                </div>
              )}
              <span className="font-display font-bold text-lg text-white uppercase tracking-wider">
                {data.brand} · {data.line}
              </span>
            </div>
            <p className="text-neutral-400 text-xs leading-relaxed max-w-sm">
              {data.footer.description}
            </p>
            <div className="pt-2 text-[11px] text-neutral-500 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{data.officialWarning}</span>
            </div>
          </div>

          {/* Navigation Links */}
          <div className="md:col-span-3 space-y-3">
            <span className="block font-display font-bold text-xs uppercase tracking-wider text-white">
              Navegación
            </span>
            <ul className="space-y-2 text-xs">
              <li>
                <a href="#presentacion" className="hover:text-amber-400 transition-colors">
                  Presentación y Empaque
                </a>
              </li>
              <li>
                <a href="#detalles" className="hover:text-amber-400 transition-colors">
                  Ficha Técnica Verificada
                </a>
              </li>
              <li>
                <a href="#precios" className="hover:text-amber-400 transition-colors">
                  Precios y Paquetes
                </a>
              </li>
              {data.ratings.enabled && (
                <li>
                  <a href="#valoraciones" className="hover:text-amber-400 transition-colors">
                    Valoraciones de Clientes
                  </a>
                </li>
              )}
              <li>
                <a href="#como-comprar" className="hover:text-amber-400 transition-colors">
                  Cómo Comprar por WhatsApp
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-amber-400 transition-colors">
                  Preguntas Frecuentes
                </a>
              </li>
            </ul>
          </div>

          {/* Customer-Facing Attention & Logistics */}
          <div className="md:col-span-4 space-y-3">
            <span className="block font-display font-bold text-xs uppercase tracking-wider text-white">
              Atención y Envíos
            </span>
            <div className="space-y-2 text-xs text-neutral-400">
              <div className="flex items-start gap-2">
                <Truck className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>{data.contact.salesCity} · {data.contact.estimatedDeliveryTime}</span>
              </div>
              <div className="flex items-start gap-2">
                <CreditCard className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>{data.contact.paymentMethods.join(" · ")}</span>
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <button
                onClick={onOrderClick}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-200 border border-neutral-800 text-xs transition-colors cursor-pointer text-left"
              >
                <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                <span>Consultar Disponibilidad por WhatsApp</span>
              </button>

              {isAdmin && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    onClick={onOpenAdminPanel}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 text-black font-semibold text-xs transition-colors cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>Panel Admin</span>
                  </button>
                  <button
                    onClick={onOpenChecklist}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-300 border border-neutral-800 text-xs transition-colors cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-amber-400" />
                    <span>Checklist</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Legal Disclaimer Box */}
        <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800/80 text-[11px] text-neutral-400 leading-relaxed space-y-1 mb-8">
          <span className="font-semibold text-neutral-300 block uppercase tracking-wider text-[10px]">
            Aviso de Transparencia Comercial y Regulatorio
          </span>
          <p>{data.footer.legalNotice}</p>
        </div>

        {/* Copyright & Discreet Admin Link */}
        <div className="pt-6 border-t border-neutral-900 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-neutral-500">
          <div>
            © {new Date().getFullYear()} {data.brand} · Línea {data.line}. {data.footer.rightsText}
          </div>
          <div className="flex items-center gap-4">
            <span>{data.denomination}</span>
            <span>·</span>
            <span>{data.size}</span>
            {!isAdmin && (
              <>
                <span>·</span>
                <button
                  onClick={onOpenLogin}
                  className="inline-flex items-center gap-1 text-neutral-600 hover:text-amber-400 transition-colors cursor-pointer"
                  title="Acceso administrativo"
                >
                  <Lock className="w-3 h-3" />
                  <span>Admin</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
};
