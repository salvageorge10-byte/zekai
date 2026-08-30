"use client";

import {
  Briefcase,
  Building2,
  Coffee,
  Dumbbell,
  PawPrint,
  Scissors,
  Sparkles,
  Store,
  Stethoscope,
  UtensilsCrossed,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { urlFotoProspecto as urlFoto } from "@/lib/prospectos/fotos";
import { ETIQUETAS_NIVEL } from "@/lib/prospectos/scoring";
import { ETIQUETAS_ESTADO_PROSPECTO, ORDEN_ESTADOS_PROSPECTO } from "@/lib/prospectos/storage";
import type { EstadoProspecto, NivelPotencial, Prospecto, Rubro } from "@/lib/prospectos/types";

/** Piezas chicas reutilizadas entre la tarjeta, el panel y el historial. */

export { urlFoto };

const ICONO_RUBRO: Record<Rubro, LucideIcon> = {
  restaurante: UtensilsCrossed,
  cafeteria: Coffee,
  veterinaria: PawPrint,
  peluqueria: Scissors,
  gimnasio: Dumbbell,
  inmobiliaria: Building2,
  estetica: Sparkles,
  odontologia: Stethoscope,
  hotel: Building2,
  taller: Wrench,
  tienda: Store,
  estudio: Briefcase,
  otro: Store,
};

interface AvatarNegocioProps {
  prospecto: Prospecto;
  variante: "tarjeta" | "panel";
}

/**
 * Foto real si hay (Google Places u og:image); si no, un placeholder con el
 * ícono del rubro — nunca una imagen inventada ni de stock.
 */
export function AvatarNegocio({ prospecto, variante }: AvatarNegocioProps) {
  const [rota, setRota] = useState(false);
  const foto = urlFoto(prospecto);
  const Icono = ICONO_RUBRO[prospecto.rubro];

  const claseFoto = variante === "tarjeta" ? "tarjeta-prospecto-foto" : "panel-avatar";
  const claseVacio = variante === "tarjeta" ? "avatar-negocio" : "panel-avatar panel-avatar-inicial";
  const tamanoIcono = variante === "tarjeta" ? 26 : 18;

  if (foto && !rota) {
    return <img className={claseFoto} src={foto} alt="" loading="lazy" onError={() => setRota(true)} />;
  }

  return (
    <div className={claseVacio} aria-hidden="true">
      <Icono size={tamanoIcono} />
    </div>
  );
}

export const COLOR_ESTADO_PROSPECTO: Record<EstadoProspecto, string> = {
  nuevo: "var(--e-nuevo)",
  "para-contactar": "var(--e-para-contactar)",
  contactado: "var(--e-contactado)",
  respondio: "var(--e-respondio)",
  cliente: "var(--e-cliente)",
};

export function InsigniaScore({ puntaje, nivel }: { puntaje: number; nivel: NivelPotencial }) {
  const { texto } = ETIQUETAS_NIVEL[nivel];
  return (
    <span className={`insignia-score ${nivel}`} title={texto}>
      <span className="punto-nivel" aria-hidden="true" />
      {puntaje}
    </span>
  );
}

export function SelectorEstadoProspecto({
  valor,
  onCambiar,
}: {
  valor: EstadoProspecto;
  onCambiar: (estado: EstadoProspecto) => void;
}) {
  return (
    <span className="pastilla-estado">
      <span className="punto-estado" style={{ background: COLOR_ESTADO_PROSPECTO[valor] }} aria-hidden="true" />
      {ETIQUETAS_ESTADO_PROSPECTO[valor]}
      <select
        value={valor}
        onChange={(e) => onCambiar(e.target.value as EstadoProspecto)}
        onClick={(e) => e.stopPropagation()}
        aria-label="Cambiar estado del prospecto"
      >
        {ORDEN_ESTADOS_PROSPECTO.map((estado) => (
          <option key={estado} value={estado}>
            {ETIQUETAS_ESTADO_PROSPECTO[estado]}
          </option>
        ))}
      </select>
    </span>
  );
}

/** Muestra el valor o "No encontrado". Nunca inventa un placeholder. */
export function Dato({ valor }: { valor: string | null | undefined }) {
  if (!valor) return <span className="dato-vacio">No encontrado</span>;
  return <>{valor}</>;
}
