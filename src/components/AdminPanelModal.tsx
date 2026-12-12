import React, { useState, useRef, useEffect } from "react";
import {
  X,
  Upload,
  Image as ImageIcon,
  DollarSign,
  Star,
  Type,
  Phone,
  HelpCircle,
  KeyRound,
  RotateCcw,
  Check,
  Plus,
  Trash2,
  Download,
  Layers,
  Megaphone,
  Cloud,
  CloudOff,
  AlertTriangle,
  ExternalLink,
  Save,
} from "lucide-react";
import { useCMS } from "../context/CMSContext";
import { ReviewItem, ProductPackageCMS, FAQItemCMS, ConfirmedSpecCMS } from "../types/cms";

interface AdminPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: string;
}

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  isOpen,
  onClose,
  initialTab = "hero",
}) => {
  const {
    data,
    isCloudAdmin,
    cloudSyncState,
    cloudError,
    adminEmail,
    updateData,
    saveNow,
    resetToDefaults,
    exportJSON,
    importJSON,
    uploadSlotImage,
    restoreSlotImage,
    credentials,
    updateCredentials,
    loginWithGoogle,
    logout,
  } = useCMS();

  const [activeTab, setActiveTab] = useState<string>(initialTab);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [imageUploading, setImageUploading] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Password change states
  const [newUsername, setNewUsername] = useState(credentials.username);
  const [newPassword, setNewPassword] = useState("");
  const [credMessage, setCredMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // File input refs
  const logoFileRef = useRef<HTMLInputElement>(null);
  const heroFileRef = useRef<HTMLInputElement>(null);
  const galleryHeroFileRef = useRef<HTMLInputElement>(null);
  const galleryDetailFileRef = useRef<HTMLInputElement>(null);
  const importFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen && initialTab) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    setNewUsername(credentials.username);
  }, [credentials.username]);

  if (!isOpen) return null;

  const showNotification = (msg?: string) => {
    setSaveSuccess(true);
    if (msg) setStatusMessage(msg);
    setTimeout(() => {
      setSaveSuccess(false);
      setStatusMessage(null);
    }, 2200);
  };

  // Image Upload Handler from PC (saves directly to Firestore site_media when connected)
  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    slot: "logo" | "hero" | "galleryHero" | "galleryDetail"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setImageUploading(slot);
      await uploadSlotImage(slot, file);
      showNotification(isCloudAdmin ? "Imagen guardada en la nube" : "Imagen actualizada localmente");
    } catch (err) {
      setStatusMessage("Error al procesar imagen: " + (err as Error).message);
    } finally {
      setImageUploading(null);
      if (e.target) e.target.value = "";
    }
  };

  const handleRestoreImage = async (slot: "logo" | "hero" | "galleryHero" | "galleryDetail") => {
    await restoreSlotImage(slot);
    showNotification(isCloudAdmin ? "Imagen restablecida en la nube" : "Imagen restablecida");
  };

  // Specs handler
  const handleUpdateSpec = (index: number, field: keyof ConfirmedSpecCMS, value: string) => {
    updateData((prev) => ({
      ...prev,
      presentation: {
        ...prev.presentation,
        specs: prev.presentation.specs.map((s, i) => (i === index ? { ...s, [field]: value } : s)),
      },
    }));
    showNotification();
  };

  const handleAddSpec = () => {
    updateData((prev) => ({
      ...prev,
      presentation: {
        ...prev.presentation,
        specs: [
          ...prev.presentation.specs,
          { label: "Nuevo dato", value: "Valor confirmado", detail: "Detalle de etiqueta" },
        ],
      },
    }));
    showNotification();
  };

  const handleDeleteSpec = (index: number) => {
    updateData((prev) => ({
      ...prev,
      presentation: {
        ...prev.presentation,
        specs: prev.presentation.specs.filter((_, i) => i !== index),
      },
    }));
    showNotification();
  };

  // Package modifications
  const handleUpdatePackagePrice = (pkgId: string, val: string) => {
    const cleaned = val.replace(/\D/g, "");
    const num = cleaned === "" ? null : Number(cleaned);
    updateData((prev) => ({
      ...prev,
      pricing: {
        ...prev.pricing,
        packages: prev.pricing.packages.map((p) =>
          p.id === pkgId ? { ...p, price: num } : p
        ),
      },
    }));
    showNotification();
  };

  const handleUpdatePackageText = (pkgId: string, field: keyof ProductPackageCMS, val: string | number | boolean) => {
    updateData((prev) => ({
      ...prev,
      pricing: {
        ...prev.pricing,
        packages: prev.pricing.packages.map((p) =>
          p.id === pkgId ? { ...p, [field]: val } : p
        ),
      },
    }));
    showNotification();
  };

  // Reviews handlers
  const handleAddReview = () => {
    const newRev: ReviewItem = {
      id: "rev-" + Date.now(),
      name: "Nuevo Cliente",
      city: "Ciudad, Colombia",
      rating: 5,
      date: "Reciente",
      comment: "Excelente experiencia y entrega rápida.",
      verifiedBuyer: true,
    };
    updateData((prev) => ({
      ...prev,
      ratings: {
        ...prev.ratings,
        reviews: [newRev, ...prev.ratings.reviews],
        totalReviews: prev.ratings.totalReviews + 1,
      },
    }));
    showNotification();
  };

  const handleDeleteReview = (id: string) => {
    updateData((prev) => ({
      ...prev,
      ratings: {
        ...prev.ratings,
        reviews: prev.ratings.reviews.filter((r) => r.id !== id),
        totalReviews: Math.max(1, prev.ratings.totalReviews - 1),
      },
    }));
    showNotification();
  };

  const handleUpdateReview = (id: string, field: keyof ReviewItem, val: string | number | boolean) => {
    updateData((prev) => ({
      ...prev,
      ratings: {
        ...prev.ratings,
        reviews: prev.ratings.reviews.map((r) =>
          r.id === id ? { ...r, [field]: val } : r
        ),
      },
    }));
    showNotification();
  };

  // FAQ handlers
  const handleAddFAQ = () => {
    const newFaq: FAQItemCMS = {
      question: "¿Nueva pregunta frecuente?",
      answer: "Respuesta detallada para la pregunta.",
    };
    updateData((prev) => ({
      ...prev,
      faqs: [...prev.faqs, newFaq],
    }));
    showNotification();
  };

  const handleDeleteFAQ = (index: number) => {
    updateData((prev) => ({
      ...prev,
      faqs: prev.faqs.filter((_, i) => i !== index),
    }));
    showNotification();
  };

  const handleUpdateFAQ = (index: number, field: "question" | "answer", val: string) => {
    updateData((prev) => ({
      ...prev,
      faqs: prev.faqs.map((f, i) => (i === index ? { ...f, [field]: val } : f)),
    }));
    showNotification();
  };

  // Password update
  const handleSaveCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim()) {
      setCredMessage({ type: "err", text: "El usuario no puede estar vacío." });
      return;
    }
    if (!newPassword || newPassword.length < 4) {
      setCredMessage({ type: "err", text: "La contraseña debe tener al menos 4 caracteres." });
      return;
    }
    updateCredentials({
      username: newUsername.trim(),
      passwordHash: newPassword,
    });
    setCredMessage({ type: "ok", text: "Credenciales actualizadas exitosamente." });
    setNewPassword("");
    setTimeout(() => setCredMessage(null), 3000);
  };

  // Export / Import
  const handleDownloadJSON = () => {
    const json = exportJSON();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `inkana-borojo-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      const content = event.target?.result as string;
      const success = await importJSON(content);
      if (success) {
        showNotification(isCloudAdmin ? "Configuración publicada en la nube" : "Configuración importada");
      } else {
        setStatusMessage("Archivo JSON inválido");
      }
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-neutral-950 border border-neutral-800 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="p-4 sm:p-5 border-b border-neutral-800 bg-neutral-900/60 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center text-amber-400">
              <Type className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display font-bold text-lg text-white uppercase tracking-wider">
                  Panel de Administración · Landing CMS
                </h2>
                {saveSuccess && (
                  <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] px-2 py-0.5 rounded font-bold flex items-center gap-1 animate-in fade-in">
                    <Check className="w-3 h-3" />
                    {statusMessage || "Guardado"}
                  </span>
                )}
              </div>
              <p className="text-xs text-neutral-400">
                Edita todos los textos, sube fotos desde tu PC, define precios y gestiona valoraciones.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                void logout();
                onClose();
              }}
              className="text-xs px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white border border-neutral-800 cursor-pointer"
            >
              Cerrar Sesión
            </button>
            <button
              onClick={onClose}
              className="p-2 text-neutral-400 hover:text-white rounded-lg bg-neutral-900 border border-neutral-800 cursor-pointer"
              aria-label="Cerrar panel"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Cloud & WhatsApp Status Banners */}
        {(!isCloudAdmin || (data.contact.whatsappNumber || "").replace(/\D/g, "").length < 7) && (
          <div className="px-4 sm:px-6 py-2.5 bg-neutral-900/90 border-b border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            {!isCloudAdmin ? (
              <div className="flex items-center gap-2 text-amber-200">
                <CloudOff className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  Modo local: conecta tu cuenta Google autorizada para que fotos, textos y WhatsApp se guarden en todos los dispositivos.
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-red-300">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                <span>
                  El enlace de WhatsApp aún no tiene número asignado. Configúralo ahora para activar los botones de pedido.
                </span>
              </div>
            )}

            <div className="flex items-center gap-2 shrink-0">
              {!isCloudAdmin && (
                <button
                  onClick={() => void loginWithGoogle()}
                  className="px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider bg-amber-400 hover:bg-amber-300 text-black flex items-center gap-1.5 cursor-pointer"
                >
                  <Cloud className="w-3.5 h-3.5" />
                  <span>Conectar Google (Nube)</span>
                </button>
              )}
              {(data.contact.whatsappNumber || "").replace(/\D/g, "").length < 7 && activeTab !== "whatsapp" && (
                <button
                  onClick={() => setActiveTab("whatsapp")}
                  className="px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider bg-emerald-400 hover:bg-emerald-300 text-black flex items-center gap-1.5 cursor-pointer"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Configurar WhatsApp</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex items-center overflow-x-auto border-b border-neutral-800 bg-neutral-900/40 px-4 gap-1 py-1.5 text-xs shrink-0">
          {[
            { id: "hero", label: "Marca y Hero", icon: ImageIcon },
            { id: "presentation", label: "Presentación y Fotos", icon: Upload },
            { id: "pricing", label: "Precios y Paquetes", icon: DollarSign },
            { id: "ratings", label: "Valoración y Reseñas", icon: Star },
            { id: "howtobuy", label: "Cómo Comprar", icon: Layers },
            { id: "whatsapp", label: "WhatsApp y Envíos", icon: Phone },
            { id: "faq", label: "Preguntas Frecuentes", icon: HelpCircle },
            { id: "ctafooter", label: "CTA Final y Pie", icon: Megaphone },
            { id: "security", label: "Clave y Respaldo", icon: KeyRound },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? "bg-amber-400 text-black font-semibold shadow-sm"
                    : "text-neutral-400 hover:text-white hover:bg-neutral-800/60"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6 text-sm">
          {/* TAB 1: MARCA Y HERO */}
          {activeTab === "hero" && (
            <div className="space-y-6">
              {/* Brand Logo PC Upload */}
              <div className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-5 space-y-4">
                <h3 className="font-display font-bold text-base text-white uppercase tracking-wider flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-amber-400" />
                  <span>Logo Oficial de Cabecera y Pie de Página</span>
                </h3>
                <div className="flex flex-col sm:flex-row items-center gap-5">
                  <div className="h-20 w-36 rounded-xl bg-white border border-neutral-700 overflow-hidden flex items-center justify-center p-2 shrink-0">
                    {data.logoImage ? (
                      <img src={data.logoImage} alt="Logo actual" className="h-full w-auto object-contain" />
                    ) : (
                      <span className="text-xs text-neutral-500">Sin logo</span>
                    )}
                  </div>
                  <div className="space-y-3 flex-1">
                    <p className="text-xs text-neutral-300">
                      Logo oficial cargado sin deformar ni recolorear. Puedes subir otro archivo desde tu PC si lo deseas.
                    </p>
                    <input
                      type="file"
                      ref={logoFileRef}
                      accept="image/*"
                      onChange={(e) => handleFileUpload(e, "logo")}
                      className="hidden"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => logoFileRef.current?.click()}
                        className="px-4 py-2 rounded-xl text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-black flex items-center gap-2 cursor-pointer shadow-md"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Subir Logo desde mi PC</span>
                      </button>
                      <button
                        onClick={() => handleRestoreImage("logo")}
                        className="px-3 py-2 rounded-xl text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 text-neutral-300 flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Restablecer Logo Original</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Brand identity */}
              <div className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-5 space-y-4">
                <h3 className="font-display font-bold text-base text-white uppercase tracking-wider">
                  Datos Base del Producto y Cabecera
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Marca</label>
                    <input
                      type="text"
                      value={data.brand}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, brand: e.target.value, logoText: e.target.value }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Línea</label>
                    <input
                      type="text"
                      value={data.line}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, line: e.target.value }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Nombre Comercial</label>
                    <input
                      type="text"
                      value={data.name}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, name: e.target.value }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Denominación</label>
                    <input
                      type="text"
                      value={data.denomination}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, denomination: e.target.value }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Contenido Neto</label>
                    <input
                      type="text"
                      value={data.size}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, size: e.target.value }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Porciones por envase</label>
                    <input
                      type="number"
                      min={1}
                      value={data.servingsPerContainer}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, servingsPerContainer: Math.max(1, Number(e.target.value)) }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Hero Image PC Upload */}
              <div className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-5 space-y-4">
                <h3 className="font-display font-bold text-base text-white uppercase tracking-wider flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-amber-400" />
                  <span>Imagen Principal del Hero (Subir desde PC)</span>
                </h3>

                <div className="flex flex-col sm:flex-row items-center gap-6">
                  <div className="w-36 h-44 rounded-xl bg-neutral-950 border border-neutral-800 overflow-hidden flex items-center justify-center p-2 relative group shrink-0">
                    <img
                      src={data.hero.image}
                      alt="Hero actual"
                      className="w-full h-full object-contain"
                    />
                    {imageUploading === "hero" && (
                      <div className="absolute inset-0 bg-black/70 flex items-center justify-center text-xs text-amber-400">
                        Cargando...
                      </div>
                    )}
                  </div>

                  <div className="space-y-3 flex-1">
                    <p className="text-xs text-neutral-300">
                      Sube una nueva fotografía del producto desde tu computadora (JPG, PNG o WebP).
                    </p>

                    <input
                      type="file"
                      ref={heroFileRef}
                      accept="image/*"
                      onChange={(e) => handleFileUpload(e, "hero")}
                      className="hidden"
                    />

                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => heroFileRef.current?.click()}
                        className="px-4 py-2 rounded-xl text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-black flex items-center gap-2 cursor-pointer shadow-md"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Subir Foto desde mi PC</span>
                      </button>

                      <button
                        onClick={() => handleRestoreImage("hero")}
                        className="px-3 py-2 rounded-xl text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 text-neutral-300 flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Restablecer Original</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Hero Texts */}
              <div className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-5 space-y-4">
                <h3 className="font-display font-bold text-base text-white uppercase tracking-wider">
                  Textos y Botones del Hero
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">
                      Kicker Superior
                    </label>
                    <input
                      type="text"
                      value={data.hero.kicker}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, hero: { ...p.hero, kicker: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">
                      Línea 1 del Titular
                    </label>
                    <input
                      type="text"
                      value={data.hero.titleLine1}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, hero: { ...p.hero, titleLine1: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">
                      Línea 2 del Titular (Destacada en Dorado)
                    </label>
                    <input
                      type="text"
                      value={data.hero.titleLine2}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, hero: { ...p.hero, titleLine2: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">
                      Párrafo Principal
                    </label>
                    <textarea
                      rows={3}
                      value={data.hero.body}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, hero: { ...p.hero, body: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">
                      Botón Principal (CTA)
                    </label>
                    <input
                      type="text"
                      value={data.hero.ctaPrimary}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, hero: { ...p.hero, ctaPrimary: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">
                      Botón Secundario
                    </label>
                    <input
                      type="text"
                      value={data.hero.ctaSecondary}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, hero: { ...p.hero, ctaSecondary: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">
                      Texto de Apoyo Inferior
                    </label>
                    <input
                      type="text"
                      value={data.hero.reassuranceText}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, hero: { ...p.hero, reassuranceText: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PRESENTACIÓN Y GALERÍA */}
          {activeTab === "presentation" && (
            <div className="space-y-6">
              {/* PC Image upload for Gallery */}
              <div className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-5 space-y-4">
                <h3 className="font-display font-bold text-base text-white uppercase tracking-wider">
                  Imágenes de la Galería (Subir desde PC)
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Photo 1 */}
                  <div className="p-4 bg-neutral-950 rounded-xl border border-neutral-800 space-y-3">
                    <span className="text-xs font-bold uppercase text-amber-400 block">
                      Fotografía 1
                    </span>
                    <div className="h-44 bg-neutral-900 rounded-lg overflow-hidden flex items-center justify-center p-2">
                      <img
                        src={data.presentation.imageHero}
                        alt="Foto 1"
                        className="h-full object-contain"
                      />
                    </div>
                    <input
                      type="file"
                      ref={galleryHeroFileRef}
                      accept="image/*"
                      onChange={(e) => handleFileUpload(e, "galleryHero")}
                      className="hidden"
                    />
                    <input
                      type="text"
                      placeholder="Título foto 1"
                      value={data.presentation.imageHeroTitle}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, presentation: { ...p.presentation, imageHeroTitle: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2 text-xs text-white"
                    />
                    <input
                      type="text"
                      placeholder="Descripción foto 1"
                      value={data.presentation.imageHeroDesc}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, presentation: { ...p.presentation, imageHeroDesc: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2 text-xs text-neutral-300"
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => galleryHeroFileRef.current?.click()}
                        className="flex-1 py-2 px-3 rounded-lg text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-black flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Subir desde PC</span>
                      </button>
                      <button
                        onClick={() => handleRestoreImage("galleryHero")}
                        className="py-2 px-3 rounded-lg text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 text-neutral-300 cursor-pointer"
                        title="Restablecer original"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Photo 2 */}
                  <div className="p-4 bg-neutral-950 rounded-xl border border-neutral-800 space-y-3">
                    <span className="text-xs font-bold uppercase text-amber-400 block">
                      Fotografía 2
                    </span>
                    <div className="h-44 bg-neutral-900 rounded-lg overflow-hidden flex items-center justify-center p-2">
                      <img
                        src={data.presentation.imageDetail}
                        alt="Foto 2"
                        className="h-full object-contain"
                      />
                    </div>
                    <input
                      type="file"
                      ref={galleryDetailFileRef}
                      accept="image/*"
                      onChange={(e) => handleFileUpload(e, "galleryDetail")}
                      className="hidden"
                    />
                    <input
                      type="text"
                      placeholder="Título foto 2"
                      value={data.presentation.imageDetailTitle}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, presentation: { ...p.presentation, imageDetailTitle: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2 text-xs text-white"
                    />
                    <input
                      type="text"
                      placeholder="Descripción foto 2"
                      value={data.presentation.imageDetailDesc}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, presentation: { ...p.presentation, imageDetailDesc: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2 text-xs text-neutral-300"
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => galleryDetailFileRef.current?.click()}
                        className="flex-1 py-2 px-3 rounded-lg text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-black flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Subir desde PC</span>
                      </button>
                      <button
                        onClick={() => handleRestoreImage("galleryDetail")}
                        className="py-2 px-3 rounded-lg text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 text-neutral-300 cursor-pointer"
                        title="Restablecer original"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Presentation Texts */}
              <div className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-5 space-y-4">
                <h3 className="font-display font-bold text-base text-white uppercase tracking-wider">
                  Títulos y Textos de Presentación
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Kicker</label>
                    <input
                      type="text"
                      value={data.presentation.kicker}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, presentation: { ...p.presentation, kicker: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Título Línea 1</label>
                    <input
                      type="text"
                      value={data.presentation.titleLine1}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, presentation: { ...p.presentation, titleLine1: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Título Línea 2 (Dorado)</label>
                    <input
                      type="text"
                      value={data.presentation.titleLine2}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, presentation: { ...p.presentation, titleLine2: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Descripción</label>
                    <textarea
                      rows={2}
                      value={data.presentation.body}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, presentation: { ...p.presentation, body: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Specs Editor */}
              <div className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-base text-white uppercase tracking-wider">
                    Ficha Técnica del Producto
                  </h3>
                  <button
                    onClick={handleAddSpec}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-black flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar Dato</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {data.presentation.specs.map((spec, idx) => (
                    <div key={idx} className="p-3 bg-neutral-950 rounded-xl border border-neutral-800 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        value={spec.label}
                        onChange={(e) => handleUpdateSpec(idx, "label", e.target.value)}
                        placeholder="Etiqueta"
                        className="sm:col-span-3 bg-neutral-900 border border-neutral-700 rounded-lg p-2 text-xs text-neutral-300"
                      />
                      <input
                        type="text"
                        value={spec.value}
                        onChange={(e) => handleUpdateSpec(idx, "value", e.target.value)}
                        placeholder="Valor"
                        className="sm:col-span-4 bg-neutral-900 border border-neutral-700 rounded-lg p-2 text-xs text-white font-semibold"
                      />
                      <input
                        type="text"
                        value={spec.detail}
                        onChange={(e) => handleUpdateSpec(idx, "detail", e.target.value)}
                        placeholder="Detalle"
                        className="sm:col-span-4 bg-neutral-900 border border-neutral-700 rounded-lg p-2 text-xs text-neutral-400"
                      />
                      <button
                        onClick={() => handleDeleteSpec(idx)}
                        className="sm:col-span-1 p-2 text-neutral-500 hover:text-red-400 justify-self-end cursor-pointer"
                        title="Eliminar dato"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: PRECIOS Y PAQUETES */}
          {activeTab === "pricing" && (
            <div className="space-y-6">
              <div className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-5 space-y-4">
                <h3 className="font-display font-bold text-base text-white uppercase tracking-wider">
                  Títulos de la Sección Precios
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Kicker</label>
                    <input
                      type="text"
                      value={data.pricing.kicker}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, pricing: { ...p.pricing, kicker: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Título Línea 1</label>
                    <input
                      type="text"
                      value={data.pricing.titleLine1}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, pricing: { ...p.pricing, titleLine1: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Título Línea 2 (Dorado)</label>
                    <input
                      type="text"
                      value={data.pricing.titleLine2}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, pricing: { ...p.pricing, titleLine2: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Subtítulo</label>
                    <textarea
                      rows={2}
                      value={data.pricing.subtitle}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, pricing: { ...p.pricing, subtitle: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Nota inferior de distribuidores</label>
                    <input
                      type="text"
                      value={data.pricing.wholesaleNote}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, pricing: { ...p.pricing, wholesaleNote: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-base text-white uppercase tracking-wider">
                    Tarifas y Precios de Paquetes
                  </h3>
                  <span className="text-[11px] text-neutral-400">
                    Deja el precio vacío para mostrar "Consulta por WhatsApp"
                  </span>
                </div>

                <div className="space-y-4">
                  {data.pricing.packages.map((pkg) => (
                    <div
                      key={pkg.id}
                      className="p-4 bg-neutral-950 rounded-xl border border-neutral-800 space-y-3"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                        <div className="sm:col-span-5">
                          <label className="block text-xs font-bold text-white uppercase">Nombre del Paquete</label>
                          <input
                            type="text"
                            value={pkg.name}
                            onChange={(e) => handleUpdatePackageText(pkg.id, "name", e.target.value)}
                            className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2 text-xs text-white mt-1"
                          />
                        </div>

                        <div className="sm:col-span-3">
                          <label className="block text-xs font-bold text-neutral-300 uppercase">Unidades</label>
                          <input
                            type="number"
                            min={1}
                            value={pkg.units}
                            onChange={(e) => handleUpdatePackageText(pkg.id, "units", Math.max(1, Number(e.target.value)))}
                            className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2 text-xs text-white font-mono mt-1"
                          />
                        </div>

                        <div className="sm:col-span-4">
                          <label className="block text-xs font-bold text-amber-400 uppercase">Precio COP</label>
                          <div className="relative mt-1">
                            <span className="absolute left-2.5 top-2 text-neutral-500 text-xs">$</span>
                            <input
                              type="text"
                              placeholder="Vacío = Pendiente"
                              value={pkg.price !== null ? pkg.price : ""}
                              onChange={(e) => handleUpdatePackagePrice(pkg.id, e.target.value)}
                              className="w-full bg-neutral-900 border border-neutral-700 rounded-lg pl-6 pr-2 py-2 text-xs text-white font-mono"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <div>
                          <label className="text-neutral-400 block mb-1">Subtítulo</label>
                          <input
                            type="text"
                            value={pkg.subtitle}
                            onChange={(e) => handleUpdatePackageText(pkg.id, "subtitle", e.target.value)}
                            className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="text-neutral-400 block mb-1">Etiqueta (badge)</label>
                          <input
                            type="text"
                            value={pkg.badge}
                            onChange={(e) => handleUpdatePackageText(pkg.id, "badge", e.target.value)}
                            className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="text-neutral-400 block mb-1">Descripción</label>
                          <input
                            type="text"
                            value={pkg.description}
                            onChange={(e) => handleUpdatePackageText(pkg.id, "description", e.target.value)}
                            className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2 text-xs text-white"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: VALORACIONES Y RESEÑAS */}
          {activeTab === "ratings" && (
            <div className="space-y-6">
              <div className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-base text-white uppercase tracking-wider flex items-center gap-2">
                    <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                    <span>Configuración General de Valoración</span>
                  </h3>

                  <label className="flex items-center gap-2 text-xs text-neutral-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={data.ratings.enabled}
                      onChange={(e) => {
                        updateData((p) => ({
                          ...p,
                          ratings: { ...p.ratings, enabled: e.target.checked },
                        }));
                        showNotification();
                      }}
                      className="accent-amber-400 rounded"
                    />
                    <span>Mostrar bloque de valoraciones</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Kicker</label>
                    <input
                      type="text"
                      value={data.ratings.kicker}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, ratings: { ...p.ratings, kicker: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Título Principal</label>
                    <input
                      type="text"
                      value={data.ratings.title}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, ratings: { ...p.ratings, title: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Subtítulo</label>
                    <input
                      type="text"
                      value={data.ratings.subtitle}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, ratings: { ...p.ratings, subtitle: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">
                      Calificación Promedio (1 a 5)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="1"
                      max="5"
                      value={data.ratings.averageScore}
                      onChange={(e) => {
                        updateData((p) => ({
                          ...p,
                          ratings: { ...p.ratings, averageScore: Number(e.target.value) },
                        }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">
                      Número Total de Reseñas
                    </label>
                    <input
                      type="number"
                      value={data.ratings.totalReviews}
                      onChange={(e) => {
                        updateData((p) => ({
                          ...p,
                          ratings: { ...p.ratings, totalReviews: Number(e.target.value) },
                        }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">
                      Tasa de Satisfacción (%)
                    </label>
                    <input
                      type="number"
                      min="50"
                      max="100"
                      value={data.ratings.satisfactionRate}
                      onChange={(e) => {
                        updateData((p) => ({
                          ...p,
                          ratings: { ...p.ratings, satisfactionRate: Number(e.target.value) },
                        }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Individual reviews editor */}
              <div className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-base text-white uppercase tracking-wider">
                    Reseñas de Clientes ({data.ratings.reviews.length})
                  </h3>

                  <button
                    onClick={handleAddReview}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar Reseña</span>
                  </button>
                </div>

                <div className="space-y-4">
                  {data.ratings.reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-4 bg-neutral-950 rounded-xl border border-neutral-800 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 flex-1">
                          <input
                            type="text"
                            placeholder="Nombre cliente"
                            value={rev.name}
                            onChange={(e) => handleUpdateReview(rev.id, "name", e.target.value)}
                            className="bg-neutral-900 border border-neutral-700 rounded-lg p-2 text-xs text-white"
                          />
                          <input
                            type="text"
                            placeholder="Ciudad"
                            value={rev.city}
                            onChange={(e) => handleUpdateReview(rev.id, "city", e.target.value)}
                            className="bg-neutral-900 border border-neutral-700 rounded-lg p-2 text-xs text-white"
                          />
                          <input
                            type="text"
                            placeholder="Fecha"
                            value={rev.date}
                            onChange={(e) => handleUpdateReview(rev.id, "date", e.target.value)}
                            className="bg-neutral-900 border border-neutral-700 rounded-lg p-2 text-xs text-neutral-300"
                          />
                          <select
                            value={rev.rating}
                            onChange={(e) => handleUpdateReview(rev.id, "rating", Number(e.target.value))}
                            className="bg-neutral-900 border border-neutral-700 rounded-lg p-2 text-xs text-white"
                          >
                            <option value={5}>5 Estrellas</option>
                            <option value={4}>4 Estrellas</option>
                            <option value={3}>3 Estrellas</option>
                            <option value={2}>2 Estrellas</option>
                            <option value={1}>1 Estrella</option>
                          </select>
                        </div>

                        <button
                          onClick={() => handleDeleteReview(rev.id)}
                          className="p-2 text-neutral-500 hover:text-red-400 rounded-lg hover:bg-neutral-900 cursor-pointer"
                          title="Eliminar reseña"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <textarea
                        rows={2}
                        placeholder="Comentario de la reseña..."
                        value={rev.comment}
                        onChange={(e) => handleUpdateReview(rev.id, "comment", e.target.value)}
                        className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2 text-xs text-white"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: CÓMO COMPRAR */}
          {activeTab === "howtobuy" && (
            <div className="space-y-6">
              <div className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-5 space-y-4">
                <h3 className="font-display font-bold text-base text-white uppercase tracking-wider">
                  Encabezado de Cómo Comprar
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Kicker</label>
                    <input
                      type="text"
                      value={data.howToBuy.kicker}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, howToBuy: { ...p.howToBuy, kicker: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Título Línea 1</label>
                    <input
                      type="text"
                      value={data.howToBuy.titleLine1}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, howToBuy: { ...p.howToBuy, titleLine1: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Título Línea 2 (Dorado)</label>
                    <input
                      type="text"
                      value={data.howToBuy.titleLine2}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, howToBuy: { ...p.howToBuy, titleLine2: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Subtítulo</label>
                    <textarea
                      rows={2}
                      value={data.howToBuy.subtitle}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, howToBuy: { ...p.howToBuy, subtitle: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-5 space-y-4">
                <h3 className="font-display font-bold text-base text-white uppercase tracking-wider">
                  Pasos del Proceso
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {data.howToBuy.steps.map((step, idx) => (
                    <div key={idx} className="p-4 bg-neutral-950 rounded-xl border border-neutral-800 space-y-2">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={step.number}
                          onChange={(e) => {
                            updateData((p) => ({
                              ...p,
                              howToBuy: {
                                ...p.howToBuy,
                                steps: p.howToBuy.steps.map((s, i) => (i === idx ? { ...s, number: e.target.value } : s)),
                              },
                            }));
                            showNotification();
                          }}
                          className="w-16 bg-neutral-900 border border-neutral-700 rounded-lg p-2 text-xs text-amber-400 font-mono text-center"
                        />
                        <input
                          type="text"
                          value={step.title}
                          onChange={(e) => {
                            updateData((p) => ({
                              ...p,
                              howToBuy: {
                                ...p.howToBuy,
                                steps: p.howToBuy.steps.map((s, i) => (i === idx ? { ...s, title: e.target.value } : s)),
                              },
                            }));
                            showNotification();
                          }}
                          className="flex-1 bg-neutral-900 border border-neutral-700 rounded-lg p-2 text-xs text-white font-semibold"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={step.description}
                        onChange={(e) => {
                          updateData((p) => ({
                            ...p,
                            howToBuy: {
                              ...p.howToBuy,
                              steps: p.howToBuy.steps.map((s, i) => (i === idx ? { ...s, description: e.target.value } : s)),
                            },
                          }));
                          showNotification();
                        }}
                        className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2 text-xs text-neutral-300"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-5 space-y-4">
                <h3 className="font-display font-bold text-base text-white uppercase tracking-wider">
                  Banner de Medios de Pago y Logística
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Etiqueta superior</label>
                    <input
                      type="text"
                      value={data.howToBuy.paymentBannerSubtitle}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, howToBuy: { ...p.howToBuy, paymentBannerSubtitle: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Texto del botón</label>
                    <input
                      type="text"
                      value={data.howToBuy.paymentBannerCta}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, howToBuy: { ...p.howToBuy, paymentBannerCta: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Título del banner</label>
                    <input
                      type="text"
                      value={data.howToBuy.paymentBannerTitle}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, howToBuy: { ...p.howToBuy, paymentBannerTitle: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Descripción</label>
                    <input
                      type="text"
                      value={data.howToBuy.paymentBannerText}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, howToBuy: { ...p.howToBuy, paymentBannerText: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: WHATSAPP Y DESPACHO */}
          {activeTab === "whatsapp" && (
            <div className="space-y-6">
              <div className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-5 space-y-4">
                <h3 className="font-display font-bold text-base text-white uppercase tracking-wider flex items-center gap-2">
                  <Phone className="w-4 h-4 text-green-400" />
                  <span>Datos Comerciales, Envíos y Pagos</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-300 mb-1">
                      Número de WhatsApp Oficial (Formato Internacional)
                    </label>
                    <input
                      type="text"
                      placeholder="Ej: 573001234567"
                      value={data.contact.whatsappNumber}
                      onChange={(e) => {
                        updateData((p) => ({
                          ...p,
                          contact: { ...p.contact, whatsappNumber: e.target.value.replace(/\D/g, "") },
                        }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white font-mono"
                    />
                    <span className="block text-[11px] text-neutral-500 mt-1">
                      Solo dígitos sin '+' ni espacios (Colombia: 57 seguido de tu móvil de 10 dígitos).
                    </span>
                    {(data.contact.whatsappNumber || "").replace(/\D/g, "").length >= 7 && (
                      <div className="mt-2 flex items-center gap-2">
                        <a
                          href={`https://wa.me/${data.contact.whatsappNumber.replace(/\D/g, "")}?text=${encodeURIComponent("¡Hola! Prueba de enlace oficial Inkana Borojó Rhino.")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Probar enlace wa.me/+{data.contact.whatsappNumber.replace(/\D/g, "")}</span>
                        </a>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-300 mb-1">
                      Tiempos Estimados de Entrega
                    </label>
                    <input
                      type="text"
                      value={data.contact.estimatedDeliveryTime}
                      onChange={(e) => {
                        updateData((p) => ({
                          ...p,
                          contact: { ...p.contact, estimatedDeliveryTime: e.target.value },
                        }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-300 mb-1">
                      Ciudad Base / Cobertura
                    </label>
                    <input
                      type="text"
                      value={data.contact.salesCity}
                      onChange={(e) => {
                        updateData((p) => ({
                          ...p,
                          contact: { ...p.contact, salesCity: e.target.value },
                        }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-300 mb-1">
                      Detalle de Cobertura
                    </label>
                    <input
                      type="text"
                      value={data.contact.deliveryCoverage}
                      onChange={(e) => {
                        updateData((p) => ({
                          ...p,
                          contact: { ...p.contact, deliveryCoverage: e.target.value },
                        }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-neutral-300 mb-1">
                      Medios de Pago (separados por coma)
                    </label>
                    <input
                      type="text"
                      value={data.contact.paymentMethods.join(", ")}
                      onChange={(e) => {
                        const list = e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean);
                        updateData((p) => ({
                          ...p,
                          contact: { ...p.contact, paymentMethods: list },
                        }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: PREGUNTAS FRECUENTES */}
          {activeTab === "faq" && (
            <div className="space-y-6">
              <div className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-base text-white uppercase tracking-wider">
                    Editar Preguntas Frecuentes ({data.faqs.length})
                  </h3>

                  <button
                    onClick={handleAddFAQ}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar Pregunta</span>
                  </button>
                </div>

                <div className="space-y-4">
                  {data.faqs.map((faq, idx) => (
                    <div
                      key={idx}
                      className="p-4 bg-neutral-950 rounded-xl border border-neutral-800 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <input
                          type="text"
                          value={faq.question}
                          onChange={(e) => handleUpdateFAQ(idx, "question", e.target.value)}
                          className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2 text-xs font-semibold text-white"
                        />
                        <button
                          onClick={() => handleDeleteFAQ(idx)}
                          className="p-2 text-neutral-500 hover:text-red-400 rounded-lg hover:bg-neutral-900 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <textarea
                        rows={2}
                        value={faq.answer}
                        onChange={(e) => handleUpdateFAQ(idx, "answer", e.target.value)}
                        className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2 text-xs text-neutral-300"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 8: CTA FINAL Y PIE DE PÁGINA */}
          {activeTab === "ctafooter" && (
            <div className="space-y-6">
              <div className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-5 space-y-4">
                <h3 className="font-display font-bold text-base text-white uppercase tracking-wider">
                  Bloque CTA Final
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Insignia superior</label>
                    <input
                      type="text"
                      value={data.finalCTA.badge}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, finalCTA: { ...p.finalCTA, badge: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Texto del botón</label>
                    <input
                      type="text"
                      value={data.finalCTA.buttonText}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, finalCTA: { ...p.finalCTA, buttonText: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Título Línea 1</label>
                    <input
                      type="text"
                      value={data.finalCTA.titleLine1}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, finalCTA: { ...p.finalCTA, titleLine1: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Título Línea 2 (Dorado)</label>
                    <input
                      type="text"
                      value={data.finalCTA.titleLine2}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, finalCTA: { ...p.finalCTA, titleLine2: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Subtítulo</label>
                    <textarea
                      rows={2}
                      value={data.finalCTA.subtitle}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, finalCTA: { ...p.finalCTA, subtitle: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-5 space-y-4">
                <h3 className="font-display font-bold text-base text-white uppercase tracking-wider">
                  Pie de Página y Avisos Legales
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Descripción de marca</label>
                    <textarea
                      rows={2}
                      value={data.footer.description}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, footer: { ...p.footer, description: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Aviso legal y regulatorio</label>
                    <textarea
                      rows={3}
                      value={data.footer.legalNotice}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, footer: { ...p.footer, legalNotice: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-400 mb-1">Texto de derechos</label>
                    <input
                      type="text"
                      value={data.footer.rightsText}
                      onChange={(e) => {
                        updateData((p) => ({ ...p, footer: { ...p.footer, rightsText: e.target.value } }));
                        showNotification();
                      }}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 9: SEGURIDAD Y RESPALDO */}
          {activeTab === "security" && (
            <div className="space-y-6">
              <div className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-5 space-y-4">
                <h3 className="font-display font-bold text-base text-white uppercase tracking-wider flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-amber-400" />
                  <span>Cambiar Credenciales de Administrador</span>
                </h3>

                {credMessage && (
                  <div
                    className={`p-3 rounded-lg border text-xs ${
                      credMessage.type === "ok"
                        ? "bg-emerald-950/40 border-emerald-500/30 text-emerald-300"
                        : "bg-red-950/40 border-red-500/30 text-red-300"
                    }`}
                  >
                    {credMessage.text}
                  </div>
                )}

                <form onSubmit={handleSaveCredentials} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-300 mb-1">
                      Nuevo Usuario
                    </label>
                    <input
                      type="text"
                      value={newUsername}
                      onChange={(e) => setNewUsername(e.target.value)}
                      required
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-300 mb-1">
                      Nueva Contraseña
                    </label>
                    <input
                      type="password"
                      placeholder="Mínimo 4 caracteres"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2.5 text-xs text-white"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-amber-400 hover:bg-amber-300 text-black cursor-pointer shadow-md"
                    >
                      Guardar Nuevas Credenciales
                    </button>
                  </div>
                </form>
              </div>

              <div className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-5 space-y-4">
                <h3 className="font-display font-bold text-base text-white uppercase tracking-wider">
                  Copia de Seguridad y Restauración
                </h3>

                <p className="text-xs text-neutral-400">
                  Descarga una copia completa de todos los textos, imágenes y precios en formato JSON o restablécelos a los valores iniciales.
                </p>

                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={handleDownloadJSON}
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-white flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-amber-400" />
                    <span>Descargar Backup JSON</span>
                  </button>

                  <input
                    type="file"
                    ref={importFileRef}
                    accept="application/json"
                    onChange={handleImportFile}
                    className="hidden"
                  />

                  <button
                    onClick={() => importFileRef.current?.click()}
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-white flex items-center gap-2 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-blue-400" />
                    <span>Restaurar desde JSON</span>
                  </button>

                  <button
                    onClick={async () => {
                      await resetToDefaults();
                      showNotification("Restablecido a fábrica");
                    }}
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-red-950/40 hover:bg-red-900/60 border border-red-500/30 text-red-300 flex items-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restablecer Todo a Valores de Fábrica</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-neutral-800 bg-neutral-900/60 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            {isCloudAdmin ? (
              <span className="flex items-center gap-1.5 text-emerald-400">
                <Cloud className="w-4 h-4" />
                <span>
                  {cloudSyncState === "saving"
                    ? "Sincronizando con la nube..."
                    : cloudSyncState === "error"
                    ? cloudError || "Error al guardar en la nube"
                    : `Sincronizado en la nube (${adminEmail}) · Visible en todos los dispositivos`}
                </span>
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-amber-300">
                <CloudOff className="w-4 h-4" />
                <span>Modo local únicamente · Conecta Google arriba para guardar en la nube</span>
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {isCloudAdmin && (
              <button
                onClick={async () => {
                  const ok = await saveNow();
                  if (ok) showNotification("Publicado en todos los dispositivos");
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-amber-400 hover:bg-amber-300 text-black flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Guardar y Publicar</span>
              </button>
            )}
            <button
              onClick={async () => {
                if (isCloudAdmin) {
                  await saveNow();
                }
                onClose();
              }}
              className="px-6 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-neutral-800 hover:bg-neutral-700 text-white cursor-pointer"
            >
              Listo, Volver a la Landing
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
