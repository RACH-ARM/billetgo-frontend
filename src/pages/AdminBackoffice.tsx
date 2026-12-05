import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, CalendarDays, TrendingUp, Clock, CheckCircle, XCircle,
  ShieldAlert, LayoutDashboard, ListChecks, X, LogOut, Banknote,
  Star, Flame, Ban, Sparkles, ScanLine, Plus, Eye, EyeOff, Pencil, MessageSquare, FileSearch, RotateCcw, ScrollText, Settings,
  Square, CheckSquare, BadgeCheck, MapPin, QrCode, Download, ShoppingCart, UserCheck,
  ChevronDown, ChevronLeft, ChevronRight, Search, AlertCircle, Heart, Ticket, Link2, ShoppingBag,
  Megaphone, Copy, Check, Target, Phone, Instagram, Trash2, Bell, Palette, CreditCard,
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import api from '../services/api';
import { useAuthStore } from '../stores/authStore';
import Button from '../components/common/Button';
import { SkeletonKpiGrid, SkeletonCard, SkeletonTable } from '../components/common/Skeleton';
import { formatPrice } from '../utils/formatPrice';
import { formatEventDate } from '../utils/formatDate';
import toast from 'react-hot-toast';

type TabType = 'dashboard' | 'events' | 'vitrine' | 'users' | 'retraits' | 'scanners' | 'agents' | 'refunds' | 'audit' | 'paiements' | 'settings' | 'influenceurs' | 'communication' | 'prospection' | 'charte';

// ── Types ─────────────────────────────────────────────────────
interface AuditLogEntry {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  newData: unknown;
  oldData: unknown;
  ipAddress: string | null;
  createdAt: string;
  user: { id: string; firstName: string; lastName: string; role: string } | null;
}

interface PayoutHistoryEntry {
  id: string;
  amountSent: number;
  mobileMoney: string;
  operator: string;
  transactionRef: string | null;
  noteAdmin: string | null;
  processedAt: string;
  processedBy: string;
  pvitStatus: string;
}
interface AdminPayoutOrganizer {
  organizerId: string;
  companyName: string;
  mobileMoneyNumber: string | null;
  airtelNumber: string | null;
  moovNumber: string | null;
  airtelBalance: number;
  moovBalance: number;
  airtelNet: number;
  moovNet: number;
  cashNet: number;
  airtelCollected: number;
  moovCollected: number;
  airtelPlatformFee: number;
  moovPlatformFee: number;
  airtelPaid: number;
  moovPaid: number;
  airtelCount: number;
  moovCount: number;
  cashCount: number;
  user: { firstName: string; lastName: string; email: string; phone: string };
  events: { id: string; title: string; eventDate: string }[];
  totalCollected: number;
  totalPlatformFee: number;
  totalNetAmount: number;
  totalPaid: number;
  balanceDue: number;
  payoutHistory: PayoutHistoryEntry[];
  isApproved?: boolean;
  isCertified?: boolean;
  isPremium?: boolean;
}

// ── Event Preview ─────────────────────────────────────────────
interface PreviewEventData {
  id?: string;
  title?: string;
  subtitle?: string;
  category?: string;
  description?: string;
  coverImageUrl?: string;
  galleryUrls?: string[];
  eventDate?: string;
  doorsOpenAt?: string;
  venueName?: string;
  venueAddress?: string;
  venueCity?: string;
  isFeatured?: boolean;
  isCertified?: boolean;
  organizer?: {
    companyName?: string;
    businessName?: string;
    logoUrl?: string;
    isCertified?: boolean;
    description?: string;
    user?: { firstName?: string; lastName?: string };
  };
  ticketCategories?: Array<{
    name: string;
    price: number;
    quantityTotal: number;
    quantitySold?: number;
    description?: string;
    isVisible?: boolean;
    sortOrder?: number;
  }>;
}

function EventPreviewModal({ event, onClose }: { event: PreviewEventData; onClose: () => void }) {
  const allImages = [
    ...(event.coverImageUrl ? [event.coverImageUrl] : []),
    ...(event.galleryUrls ?? []),
  ];
  const orgName = event.organizer?.companyName
    ?? event.organizer?.businessName
    ?? [event.organizer?.user?.firstName, event.organizer?.user?.lastName].filter(Boolean).join(' ')
    ?? 'Organisateur';
  const visibleCats = (event.ticketCategories ?? [])
    .filter(c => c.isVisible !== false)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm overflow-y-auto"
      onClick={onClose}
    >
      <div className="min-h-screen py-6 px-4 flex flex-col items-center">
        {/* Barre d'outils */}
        <div className="w-full max-w-4xl flex items-center justify-between mb-4 flex-shrink-0">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-violet-neon/15 border border-violet-neon/30 text-violet-neon text-sm">
            <Eye className="w-4 h-4" />
            Prévisualisation — vue acheteur
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 text-white/60 hover:bg-white/20 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cadre de prévisualisation */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="w-full max-w-4xl bg-bg rounded-2xl overflow-hidden border border-white/10 shadow-2xl"
          onClick={e => e.stopPropagation()}
        >
          {/* Hero banner */}
          <div className="relative h-64 md:h-96 overflow-hidden">
            {event.coverImageUrl ? (
              <img src={event.coverImageUrl} alt={event.title} className="w-full h-full object-cover object-top" />
            ) : (
              <div className="w-full h-full" style={{ background: 'linear-gradient(135deg, #2D1060 0%, #0D0D1A 60%, #003060 100%)' }} />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/50 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-bg/40 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6">
              <div className="flex flex-wrap gap-2 mb-2">
                {event.category && (
                  <span className="text-xs px-2.5 py-1 rounded-full bg-violet-neon/25 border border-violet-neon/40 text-violet-neon font-semibold">
                    {event.category}
                  </span>
                )}
                {event.isFeatured && (
                  <span className="text-xs px-2.5 py-1 rounded-full bg-rose-neon/25 border border-rose-neon/40 text-rose-neon font-semibold">
                    À LA UNE
                  </span>
                )}
              </div>
              <h1 className="font-bebas text-4xl md:text-6xl tracking-wider text-white drop-shadow-2xl leading-none">
                {event.title}
              </h1>
              {event.subtitle && (
                <p className="text-white/70 mt-1.5 text-base">{event.subtitle}</p>
              )}
            </div>
          </div>

          {/* Corps */}
          <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Colonne principale */}
            <div className="lg:col-span-2 space-y-4">

              {/* Date */}
              {event.eventDate && (
                <div className="glass-card p-4 flex flex-wrap gap-6 items-center">
                  <div>
                    <p className="text-xs text-white/40 uppercase tracking-widest mb-1">Date</p>
                    <p className="text-white font-semibold">{formatEventDate(event.eventDate)}</p>
                  </div>
                  {event.doorsOpenAt && (
                    <>
                      <div className="w-px h-8 bg-white/10" />
                      <div>
                        <p className="text-xs text-white/40 uppercase tracking-widest mb-1">Ouverture des portes</p>
                        <p className="text-white/70 font-mono text-sm">
                          {new Date(event.doorsOpenAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Description */}
              {event.description && (
                <div className="glass-card p-5">
                  <h2 className="font-bebas text-lg tracking-wider text-white mb-3">À propos</h2>
                  <p className="text-white/60 text-sm leading-relaxed whitespace-pre-line">{event.description}</p>
                </div>
              )}

              {/* Galerie */}
              {allImages.length > 1 && (
                <div className="glass-card p-4">
                  <h2 className="font-bebas text-lg tracking-wider text-white mb-3">Galerie</h2>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {allImages.slice(0, 8).map((url, i) => (
                      <div key={i} className="aspect-square rounded-xl overflow-hidden">
                        <img src={url} alt={`Photo ${i + 1}`} className="w-full h-full object-cover opacity-80" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Lieu */}
              {event.venueName && (
                <div className="glass-card p-5">
                  <h2 className="font-bebas text-lg tracking-wider text-white mb-3">Lieu</h2>
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-violet-neon/20 flex items-center justify-center flex-shrink-0">
                      <MapPin className="w-4 h-4 text-violet-neon" />
                    </div>
                    <div>
                      <p className="text-white font-semibold">{event.venueName}</p>
                      {event.venueAddress && <p className="text-white/50 text-sm mt-0.5">{event.venueAddress}</p>}
                      {event.venueCity && <p className="text-white/50 text-sm">{event.venueCity}</p>}
                    </div>
                  </div>
                </div>
              )}

              {/* Organisateur */}
              <div className="glass-card p-5">
                <h2 className="font-bebas text-lg tracking-wider text-white mb-3">Organisateur</h2>
                <div className="flex items-center gap-3">
                  {event.organizer?.logoUrl ? (
                    <img src={event.organizer.logoUrl} alt={orgName} className="w-12 h-12 rounded-xl object-cover flex-shrink-0" />
                  ) : (
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bebas text-xl flex-shrink-0"
                      style={{ background: 'linear-gradient(135deg, #7B2FBE, #00E5FF)' }}
                    >
                      {orgName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-white font-semibold">{orgName}</p>
                      {(event.isCertified || event.organizer?.isCertified) && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-cyan-neon/15 text-cyan-neon border border-cyan-neon/30 font-semibold">
                          ✓ Certifié
                        </span>
                      )}
                    </div>
                    {event.organizer?.description && (
                      <p className="text-white/50 text-sm mt-0.5 line-clamp-2">{event.organizer.description}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Colonne billets */}
            <div className="space-y-3">
              <h2 className="font-bebas text-xl tracking-wider text-white">Billets disponibles</h2>
              {visibleCats.length === 0 ? (
                <div className="glass-card p-5 text-center text-white/30 text-sm border border-dashed border-white/10">
                  Aucune catégorie de billet définie
                </div>
              ) : visibleCats.map((cat, i) => (
                <div key={i} className="glass-card p-4 border border-violet-neon/20">
                  <div className="flex justify-between items-start mb-1">
                    <h3 className="font-semibold text-white">{cat.name}</h3>
                    <span className="font-mono font-bold text-cyan-neon text-sm">{formatPrice(cat.price)}</span>
                  </div>
                  {cat.description && <p className="text-xs text-white/50 mb-2">{cat.description}</p>}
                  <p className="text-xs text-white/30 mb-3">{cat.quantityTotal} places disponibles</p>
                  <div className="w-full py-2 rounded-xl text-sm font-semibold text-center bg-violet-neon/10 border border-violet-neon/20 text-violet-neon/60 cursor-default select-none">
                    Ajouter au panier
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        <p className="text-white/20 text-xs mt-4 mb-2">Cliquez en dehors pour fermer</p>
      </div>
    </motion.div>
  );
}

// ── Role badge ────────────────────────────────────────────────
const ROLE_STYLE: Record<string, string> = {
  ADMIN:     'bg-rose-neon/20 text-rose-neon',
  ORGANIZER: 'bg-violet-neon/20 text-violet-neon',
  BUYER:     'bg-cyan-neon/20 text-cyan-neon',
  SCANNER:   'bg-yellow-500/20 text-yellow-400',
};

function RoleBadge({ role }: { role: string }) {
  return (
    <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${ROLE_STYLE[role] ?? 'bg-white/10 text-white/50'}`}>
      {role}
    </span>
  );
}

// ── KPI Card ──────────────────────────────────────────────────
function KpiCard({ title, value, subtitle, Icon, color }: {
  title: string; value: string | number; subtitle?: string;
  Icon: React.ComponentType<{ className?: string }>;
  color: 'violet' | 'rose' | 'cyan' | 'green';
}) {
  const colors = {
    violet: { text: 'text-violet-neon', bg: 'bg-violet-neon/10', border: 'border-violet-neon/20' },
    rose:   { text: 'text-rose-neon',   bg: 'bg-rose-neon/10',   border: 'border-rose-neon/20' },
    cyan:   { text: 'text-cyan-neon',   bg: 'bg-cyan-neon/10',   border: 'border-cyan-neon/20' },
    green:  { text: 'text-green-400',   bg: 'bg-green-500/10',   border: 'border-green-500/20' },
  };
  const c = colors[color];
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className={`glass-card p-5 border ${c.border}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-white/50 uppercase tracking-widest mb-1">{title}</p>
          <p className={`font-bebas text-3xl sm:text-4xl ${c.text}`}>{value}</p>
          {subtitle && <p className="text-xs text-white/30 mt-1">{subtitle}</p>}
        </div>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${c.bg}`}>
          <Icon className={`w-5 h-5 ${c.text}`} />
        </div>
      </div>
    </motion.div>
  );
}

// ── Reject modal ──────────────────────────────────────────────
function RejectModal({ eventTitle, onConfirm, onCancel }: {
  eventTitle: string;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}) {
  const [reason, setReason] = useState('');
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      onClick={onCancel}
    >
      <motion.div
        initial={{ scale: 0.95, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 20 }}
        onClick={(e) => e.stopPropagation()}
        className="glass-card p-6 w-full max-w-md border border-rose-neon/30 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bebas text-xl tracking-wider text-rose-neon">REFUSER L'ÉVÉNEMENT</h3>
          <button onClick={onCancel} className="text-white/40 hover:text-white"><X className="w-5 h-5" /></button>
        </div>
        <p className="text-white/60 text-sm mb-4">« {eventTitle} »</p>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Motif de refus (obligatoire)..."
          rows={3}
          className="w-full bg-bg-secondary border border-rose-neon/20 rounded-xl px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-rose-neon transition-colors text-sm resize-none mb-4"
        />
        <div className="flex gap-3">
          <Button variant="secondary" size="sm" onClick={onCancel} className="flex-1">Annuler</Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => reason.trim() && onConfirm(reason)}
            disabled={!reason.trim()}
            className="flex-1"
          >
            Confirmer le refus
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Revision modal ────────────────────────────────────────────
function RevisionModal({ eventTitle, onConfirm, onCancel }: {
  eventTitle: string;
  onConfirm: (comment: string) => void;
  onCancel: () => void;
}) {
  const [comment, setComment] = useState('');
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      onClick={onCancel}
    >
      <motion.div
        initial={{ scale: 0.95, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 20 }}
        onClick={(e) => e.stopPropagation()}
        className="glass-card p-6 w-full max-w-md border border-yellow-400/30 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bebas text-xl tracking-wider text-yellow-400">DEMANDER UNE RÉVISION</h3>
          <button onClick={onCancel} className="text-white/40 hover:text-white"><X className="w-5 h-5" /></button>
        </div>
        <p className="text-white/60 text-sm mb-4">« {eventTitle} »</p>
        <p className="text-xs text-white/40 mb-2">Précisez les modifications attendues. L'organisateur recevra ce message.</p>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Ex: Veuillez corriger l'adresse du lieu et ajouter une image de couverture..."
          rows={4}
          className="w-full bg-bg-secondary border border-yellow-400/20 rounded-xl px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-yellow-400 transition-colors text-sm resize-none mb-4"
        />
        <div className="flex gap-3">
          <Button variant="secondary" size="sm" onClick={onCancel} className="flex-1">Annuler</Button>
          <Button
            size="sm"
            onClick={() => comment.trim() && onConfirm(comment)}
            disabled={!comment.trim()}
            className="flex-1 bg-yellow-400/20 border border-yellow-400/40 text-yellow-400 hover:bg-yellow-400/30"
          >
            Envoyer la demande
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Edit scanner modal ─────────────────────────────────────────
interface ScannerRow {
  id: string;
  isActive: boolean;
  createdAt: string;
  scanCount: number;
  validScanCount: number;
  lastScanAt: string | null;
  user: { id: string; firstName: string; lastName: string; phone: string | null; email: string | null; isActive: boolean; createdAt: string; scannerPassword: string | null };
  events: { id: string; title: string; eventDate: string; venueCity?: string; organizer?: { companyName: string } }[];
  assignedByUser?: { firstName: string; lastName: string };
}

function EditScannerModal({
  scanner,
  events,
  onClose,
  onSave,
  isLoading,
}: {
  scanner: ScannerRow;
  events: { id: string; title: string }[];
  onClose: () => void;
  onSave: (id: string, data: Record<string, unknown>) => void;
  isLoading: boolean;
}) {
  const currentEventIds = scanner.events.map((e) => e.id);

  const [firstName, setFirstName] = useState(scanner.user.firstName);
  const [lastName, setLastName] = useState(scanner.user.lastName);
  const [selectedEventIds, setSelectedEventIds] = useState<string[]>(currentEventIds);
  const [newPassword, setNewPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);

  const allSelected = selectedEventIds.length === events.length;
  const toggleAll = () => setSelectedEventIds(allSelected ? [] : events.map((e) => e.id));
  const toggleEvent = (id: string) => setSelectedEventIds((prev) =>
    prev.includes(id) ? prev.filter((eid) => eid !== id) : [...prev, id]
  );

  const inputCls = 'w-full bg-bg-secondary border border-violet-neon/20 rounded-xl px-3 py-2.5 text-white text-sm placeholder-white/20 focus:outline-none focus:border-violet-neon transition-colors';
  const labelCls = 'text-xs text-white/40 uppercase tracking-widest block mb-1.5';
  const infoLabelCls = 'text-[10px] text-white/30 uppercase tracking-widest mb-0.5';
  const infoValueCls = 'text-sm text-white/80';

  const handleSave = () => {
    const payload: Record<string, unknown> = {};
    if (firstName !== scanner.user.firstName) payload.firstName = firstName;
    if (lastName !== scanner.user.lastName) payload.lastName = lastName;
    if (newPassword.trim()) payload.newPassword = newPassword;
    payload.eventIds = selectedEventIds;
    onSave(scanner.id, payload);
  };

  const successRate = scanner.scanCount > 0
    ? Math.round((scanner.validScanCount / scanner.scanCount) * 100)
    : null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 20 }}
        onClick={(e) => e.stopPropagation()}
        className="glass-card w-full max-w-lg border border-violet-neon/30 flex flex-col max-h-[90vh]"
      >
        {/* Header — fixe */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-white/5 flex-shrink-0">
          <div>
            <h3 className="font-bebas text-xl tracking-wider text-white">
              {scanner.user.firstName} {scanner.user.lastName}
            </h3>
            <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${scanner.user.isActive ? 'bg-green-500/20 text-green-400' : 'bg-rose-neon/20 text-rose-neon'}`}>
              {scanner.user.isActive ? 'Actif' : 'Bloqué'}
            </span>
          </div>
          <button onClick={onClose} className="text-white/40 hover:text-white"><X className="w-5 h-5" /></button>
        </div>

        {/* Contenu scrollable */}
        <div className="px-6 py-5 space-y-5 overflow-y-auto flex-1">

          {/* ── Infos lecture seule ── */}
          <div className="bg-white/[0.03] rounded-xl p-4 grid grid-cols-2 gap-4">
            <div>
              <p className={infoLabelCls}>Téléphone</p>
              <p className={`${infoValueCls} font-mono`}>{scanner.user.phone ?? '—'}</p>
            </div>
            <div>
              <p className={infoLabelCls}>Mot de passe</p>
              <p className={`${infoValueCls} font-mono tracking-wider`}>{scanner.user.scannerPassword ?? '—'}</p>
            </div>
            <div>
              <p className={infoLabelCls}>Email</p>
              <p className={infoValueCls}>{scanner.user.email ?? '—'}</p>
            </div>
            <div>
              <p className={infoLabelCls}>Compte créé le</p>
              <p className={infoValueCls}>{new Date(scanner.user.createdAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
            </div>
            <div className="col-span-2">
              <p className={infoLabelCls}>Assigné par</p>
              <p className={infoValueCls}>{scanner.assignedByUser ? `${scanner.assignedByUser.firstName} ${scanner.assignedByUser.lastName}` : '—'}</p>
            </div>
          </div>

          {/* ── Stats scans ── */}
          <div className="bg-white/[0.03] rounded-xl p-4">
            <p className="text-xs text-white/30 uppercase tracking-widest mb-3">Activité de scan</p>
            <div className="grid grid-cols-3 gap-3">
              <div className="text-center">
                <p className="font-bebas text-2xl text-white">{scanner.scanCount}</p>
                <p className="text-[10px] text-white/30 uppercase tracking-widest">Total scans</p>
              </div>
              <div className="text-center">
                <p className="font-bebas text-2xl text-green-400">{scanner.validScanCount}</p>
                <p className="text-[10px] text-white/30 uppercase tracking-widest">Valides</p>
              </div>
              <div className="text-center">
                <p className={`font-bebas text-2xl ${successRate !== null ? (successRate >= 90 ? 'text-green-400' : successRate >= 70 ? 'text-yellow-400' : 'text-rose-neon') : 'text-white/20'}`}>
                  {successRate !== null ? `${successRate}%` : '—'}
                </p>
                <p className="text-[10px] text-white/30 uppercase tracking-widest">Taux succès</p>
              </div>
            </div>
            {scanner.lastScanAt && (
              <p className="text-xs text-white/30 mt-3 text-center">
                Dernier scan : {new Date(scanner.lastScanAt).toLocaleString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </p>
            )}
            {!scanner.scanCount && (
              <p className="text-xs text-white/20 text-center mt-1">Aucun scan effectué pour l'instant</p>
            )}
          </div>

          {/* ── Champs modifiables ── */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Prénom</label>
              <input value={firstName} onChange={(e) => setFirstName(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Nom</label>
              <input value={lastName} onChange={(e) => setLastName(e.target.value)} className={inputCls} />
            </div>
          </div>

          {/* Événements */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs text-white/40 uppercase tracking-widest">
                Événements assignés
                {selectedEventIds.length > 0 && (
                  <span className="ml-2 text-cyan-neon normal-case tracking-normal">{selectedEventIds.length} sélectionné{selectedEventIds.length > 1 ? 's' : ''}</span>
                )}
              </label>
              <button type="button" onClick={toggleAll} className="text-xs text-violet-neon hover:text-white transition-colors">
                {allSelected ? 'Désélectionner tout' : 'Tout'}
              </button>
            </div>
            <div className="border border-violet-neon/20 rounded-xl overflow-hidden max-h-40 overflow-y-auto bg-bg-secondary">
              {events.map((ev) => {
                const checked = selectedEventIds.includes(ev.id);
                return (
                  <label key={ev.id} className={`flex items-center gap-3 px-3 py-2.5 cursor-pointer transition-colors hover:bg-white/5 ${checked ? 'bg-violet-neon/10' : ''}`}>
                    <input type="checkbox" checked={checked} onChange={() => toggleEvent(ev.id)} className="accent-violet-neon w-4 h-4 flex-shrink-0" />
                    <span className="text-sm text-white/80 truncate">{ev.title}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Nouveau mot de passe */}
          <div>
            <label className={labelCls}>Nouveau mot de passe <span className="text-white/20">(laisser vide = inchangé)</span></label>
            <div className="relative">
              <input
                type={showPwd ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min. 6 caractères"
                autoComplete="new-password"
                className={`${inputCls} pr-10`}
              />
              <button type="button" onClick={() => setShowPwd((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white">
                {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Footer — fixe */}
        <div className="flex gap-3 px-6 py-4 border-t border-white/5 flex-shrink-0">
          <Button variant="secondary" size="sm" onClick={onClose} className="flex-1">Annuler</Button>
          <Button variant="primary" size="sm" onClick={handleSave} isLoading={isLoading} disabled={selectedEventIds.length === 0} className="flex-1">
            Enregistrer
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Prospection CRM ──────────────────────────────────────────

type ProspectStatus = 'TO_CONTACT' | 'CONTACTED' | 'REPLIED' | 'INFO_SENT' | 'MEETING_PLANNED' | 'DEMO_DONE' | 'PROPOSAL_SENT' | 'NEGOTIATION' | 'SIGNED' | 'LOST' | 'TO_FOLLOW_UP';
type ProspectPotential = 'LOW' | 'MEDIUM' | 'HIGH';

interface Prospect {
  id: string;
  firstName: string;
  lastName?: string | null;
  structure?: string | null;
  phone?: string | null;
  instagram?: string | null;
  eventCategory: string;
  currentPlatform?: string | null;
  status: ProspectStatus;
  potential: ProspectPotential;
  notes?: string | null;
  lastContactAt?: string | null;
  nextContactAt?: string | null;
  createdAt: string;
}

const PROSPECT_STATUSES: { value: ProspectStatus; label: string; color: string }[] = [
  { value: 'TO_CONTACT',      label: 'À contacter',       color: 'bg-white/10 text-white/50' },
  { value: 'CONTACTED',       label: 'Contacté',          color: 'bg-blue-500/20 text-blue-300' },
  { value: 'REPLIED',         label: 'A répondu',         color: 'bg-cyan-500/20 text-cyan-300' },
  { value: 'INFO_SENT',       label: 'Infos envoyées',    color: 'bg-violet-500/20 text-violet-300' },
  { value: 'MEETING_PLANNED', label: 'RDV planifié',      color: 'bg-yellow-500/20 text-yellow-300' },
  { value: 'DEMO_DONE',       label: 'Démo effectuée',    color: 'bg-orange-500/20 text-orange-300' },
  { value: 'PROPOSAL_SENT',   label: 'Proposition envoyée', color: 'bg-pink-500/20 text-pink-300' },
  { value: 'NEGOTIATION',     label: 'Négociation',       color: 'bg-amber-500/20 text-amber-300' },
  { value: 'SIGNED',          label: 'Signé ✓',           color: 'bg-green-500/20 text-green-300' },
  { value: 'LOST',            label: 'Perdu',             color: 'bg-rose-500/20 text-rose-400' },
  { value: 'TO_FOLLOW_UP',    label: 'À relancer',        color: 'bg-teal-500/20 text-teal-300' },
];

const EVENT_CATEGORIES = ['Miss / Beauté', 'Concert / DJ', 'Mode / Fashion', 'Religieux', 'Randonnée', 'Scolaire', 'Festival', 'Sport', 'Littéraire', 'Autre'];

const PITCH_SCRIPTS = [
  {
    id: 'principal', title: 'Pitch principal',
    content: `BilletGab est une plateforme gabonaise de billetterie événementielle qui permet aux organisateurs de vendre leurs billets en ligne, de suivre leurs ventes en temps réel et de contrôler les entrées grâce aux QR codes. Nous intégrons Airtel Money et Moov Money, mais aussi des outils comme les codes promo et les campagnes influenceurs pour aider les organisateurs à vendre davantage. Notre différence, c'est qu'on combine une technologie moderne avec un accompagnement très proche des organisateurs et une plateforme qui évolue rapidement selon leurs besoins.`,
  },
  {
    id: 'gros-orga', title: 'Version gros organisateur',
    content: `BilletGab est une solution de billetterie événementielle conçue pour les organisateurs au Gabon. Nous prenons en charge toute la chaîne : vente en ligne, paiements Mobile Money, billets QR, contrôle des accès et suivi des ventes. Là où nous voulons nous différencier, c'est par notre réactivité : nous travaillons directement avec les organisateurs et faisons évoluer rapidement la plateforme en fonction de leurs besoins. Je ne vous demande pas de changer de solution simplement pour changer, mais de regarder ce que BilletGab pourrait apporter à vos prochains événements.`,
  },
  {
    id: 'informel', title: 'Version courte (rencontre informelle)',
    content: `J'ai créé BilletGab, une plateforme de billetterie événementielle au Gabon. Les organisateurs peuvent vendre leurs billets en ligne, recevoir les paiements Mobile Money, suivre leurs ventes en temps réel et contrôler les entrées avec des QR codes. On développe aussi des outils comme les codes promo et les campagnes influenceurs pour les aider à vendre davantage.`,
  },
];

const WHATSAPP_TEMPLATES: { id: string; title: string; category: string; content: string }[] = [
  {
    id: 'principal', title: 'Message principal', category: 'Général',
    content: `Bonjour [Prénom],

Je me permets de vous contacter au nom de BilletGab, une plateforme gabonaise de billetterie événementielle.

Nous accompagnons aujourd'hui plusieurs organisateurs dans la commercialisation et le contrôle de leurs billets, avec une solution qui permet notamment :
• Vente de billets numériques via Airtel Money et Moov Money
• QR codes sécurisés et contrôle des entrées
• Tableau de bord des ventes en temps réel
• Export des données acheteurs
• Codes promo et campagnes influenceurs
• Reversements directement sur Mobile Money
• Support technique avant et pendant l'événement
• Aucun abonnement ni frais d'installation
• Commission sur les ventes (conditions sur demande)

J'ai vu que vous êtes actifs dans [type d'événement] et je souhaiterais vous présenter BilletGab afin de voir si nous pouvons vous accompagner sur vos prochains événements.

Seriez-vous disponible pour un court échange cette semaine ?`,
  },
  {
    id: 'miss', title: 'Accroche Miss / Beauté', category: 'Segmenté',
    content: `Bonjour [Prénom], je me permets de vous contacter car nous suivons votre travail autour des concours et événements de beauté au Gabon. Je souhaiterais vous présenter BilletGab, une solution de billetterie que nous développons spécifiquement pour les organisateurs événementiels.`,
  },
  {
    id: 'concert', title: 'Accroche Concert / DJ', category: 'Segmenté',
    content: `Bonjour [Prénom], je vois que vous êtes actifs dans l'organisation de shows et événements musicaux. Je souhaiterais vous présenter BilletGab, une plateforme conçue pour gérer les ventes de billets, les promotions et le contrôle des entrées.`,
  },
  {
    id: 'mode', title: 'Accroche Mode / Fashion', category: 'Segmenté',
    content: `Bonjour [Prénom], je suis votre travail dans l'univers de la mode et de l'événementiel et je souhaiterais vous présenter BilletGab, notre solution de billetterie événementielle.`,
  },
  {
    id: 'religieux', title: 'Accroche Religieux', category: 'Segmenté',
    content: `Bonjour [Prénom], je me permets de vous contacter concernant vos événements et activités. Nous avons développé BilletGab, une plateforme gabonaise permettant notamment de gérer simplement les ventes de billets et le contrôle des participants.`,
  },
  {
    id: 'relance1', title: 'Relance 1 (2-3 jours)', category: 'Relance',
    content: `Bonjour [Prénom], je me permets de revenir vers vous concernant mon précédent message. Je serais ravi de pouvoir vous présenter BilletGab et voir simplement si notre solution pourrait être intéressante pour vos prochains événements. Même un court échange de quelques minutes me conviendrait.`,
  },
  {
    id: 'relance2', title: 'Relance finale', category: 'Relance',
    content: `Bonjour [Prénom], je vous laisse ce dernier message afin de ne pas vous solliciter inutilement. Si vous avez prochainement un événement pour lequel vous souhaitez comparer les solutions de billetterie, je reste directement disponible. Bonne continuation pour vos prochains événements.`,
  },
];

const OBJECTIONS = [
  { q: '« Je travaille déjà avec Tikerama. »', r: `Je comprends parfaitement. Si votre solution actuelle vous convient, je ne vous demanderai pas de changer simplement pour changer. L'idée est de vous présenter BilletGab et de voir si nous pouvons vous apporter quelque chose de supplémentaire. Vous pourrez ensuite comparer tranquillement.` },
  { q: "« C'est trop cher. »", r: `Je comprends. Par rapport à quelle solution comparez-vous ? Notre commission couvre la billetterie, le paiement Mobile Money, les QR codes, le contrôle des entrées, le tableau de bord, les outils promo et le support technique — sans abonnement. Regardons ce que vous obtenez pour cette commission.` },
  { q: '« Votre plateforme est nouvelle. »', r: `Oui, BilletGab est plus récent. Mais cette jeunesse nous donne une grande capacité d'évolution. Nous développons rapidement les fonctionnalités demandées par les organisateurs. Et surtout, BilletGab est déjà opérationnel sur des événements réels.` },
  { q: '« Je veux réfléchir. »', r: `Bien sûr. Pour que je puisse vous accompagner correctement, qu'est-ce qui vous fait principalement hésiter : le tarif, le fonctionnement, le fait que BilletGab soit récent, ou simplement le besoin de comparer ?` },
  { q: '« Envoyez-moi vos tarifs. »', r: `Avec plaisir. Mais avant, j'aimerais connaître votre prochain événement : date, nombre de personnes attendu et catégories de billets. Cela me permettra de vous présenter l'offre qui correspond réellement à votre événement.` },
  { q: '« Et si votre plateforme tombe ? »', r: `Aucun système ne peut garantir zéro incident. Ce que nous garantissons : nous prenons la disponibilité au sérieux, nous surveillons l'infrastructure et nous avons un accompagnement technique autour des événements. C'est aussi pour ça que nous préparons chaque événement en amont.` },
];

function ProspectionTab() {
  const qc = useQueryClient();
  const [activeSection, setActiveSection] = useState<'crm' | 'scripts' | 'objections'>('crm');
  const [showForm, setShowForm] = useState(false);
  const [editingProspect, setEditingProspect] = useState<Prospect | null>(null);
  const [filterStatus, setFilterStatus] = useState<ProspectStatus | 'ALL'>('ALL');
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [scriptTab, setScriptTab] = useState<'pitchs' | 'whatsapp'>('pitchs');
  const [searchQuery, setSearchQuery] = useState('');
  const [copyModal, setCopyModal] = useState<{ text: string; id: string } | null>(null);
  const [copyModalPrenom, setCopyModalPrenom] = useState('');
  const [planProspect, setPlanProspect] = useState<Prospect | null>(null);
  const [aiMessage, setAiMessage] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiCopied, setAiCopied] = useState(false);

  const emptyForm = { firstName: '', lastName: '', structure: '', phone: '', instagram: '', eventCategory: 'Miss / Beauté', currentPlatform: '', status: 'TO_CONTACT' as ProspectStatus, potential: 'MEDIUM' as ProspectPotential, notes: '', nextContactAt: '' };
  const [form, setForm] = useState(emptyForm);

  const { data: prospects = [], isLoading } = useQuery<Prospect[]>(
    'admin-prospects',
    async () => { const { data } = await api.get('/admin/prospects'); return data.data; },
    { enabled: true }
  );

  const saveMutation = useMutation(
    async (payload: typeof form & { id?: string }) => {
      if (payload.id) {
        await api.patch(`/admin/prospects/${payload.id}`, payload);
      } else {
        await api.post('/admin/prospects', payload);
      }
    },
    {
      onSuccess: () => {
        qc.invalidateQueries('admin-prospects');
        setShowForm(false);
        setEditingProspect(null);
        setForm(emptyForm);
        toast.success(editingProspect ? 'Prospect mis à jour' : 'Prospect ajouté');
      },
      onError: () => { toast.error('Erreur lors de la sauvegarde'); },
    }
  );

  const deleteMutation = useMutation(
    (id: string) => api.delete(`/admin/prospects/${id}`),
    {
      onSuccess: () => { qc.invalidateQueries('admin-prospects'); toast.success('Prospect supprimé'); },
    }
  );

  const statusMutation = useMutation(
    ({ id, status }: { id: string; status: ProspectStatus }) => api.patch(`/admin/prospects/${id}`, { status }),
    { onSuccess: () => qc.invalidateQueries('admin-prospects') }
  );

  const contactedMutation = useMutation(
    (id: string) => api.patch(`/admin/prospects/${id}`, { status: 'CONTACTED', lastContactAt: new Date().toISOString() }),
    { onSuccess: () => { qc.invalidateQueries('admin-prospects'); toast.success('Marqué comme contacté'); } }
  );

  const today = new Date().toISOString().slice(0, 10);
  const todayReminders = prospects.filter(p => p.nextContactAt && p.nextContactAt.slice(0, 10) <= today && p.status !== 'SIGNED' && p.status !== 'LOST');

  const filtered = prospects
    .filter(p =>
      (filterStatus === 'ALL' || p.status === filterStatus) &&
      (filterCategory === 'ALL' || p.eventCategory === filterCategory) &&
      (searchQuery === '' || `${p.firstName} ${p.lastName ?? ''} ${p.structure ?? ''}`.toLowerCase().includes(searchQuery.toLowerCase()))
    )
    .sort((a, b) => {
      const aT = a.nextContactAt ? new Date(a.nextContactAt).getTime() : Infinity;
      const bT = b.nextContactAt ? new Date(b.nextContactAt).getTime() : Infinity;
      if (aT !== bT) return aT - bT;
      const pot: Record<ProspectPotential, number> = { HIGH: 0, MEDIUM: 1, LOW: 2 };
      return pot[a.potential] - pot[b.potential];
    });

  const funnelStages: { label: string; statuses: ProspectStatus[]; color: string }[] = [
    { label: 'À contacter', statuses: ['TO_CONTACT'],                                        color: 'bg-white/20' },
    { label: 'Contacté',    statuses: ['CONTACTED', 'REPLIED'],                              color: 'bg-blue-400' },
    { label: 'Avancement',  statuses: ['INFO_SENT', 'MEETING_PLANNED', 'DEMO_DONE'],         color: 'bg-violet-400' },
    { label: 'Proposition', statuses: ['PROPOSAL_SENT', 'NEGOTIATION'],                      color: 'bg-orange-400' },
    { label: 'Signé',       statuses: ['SIGNED'],                                            color: 'bg-green-400' },
  ];
  const funnelTotal = Math.max(prospects.filter(p => p.status !== 'LOST').length, 1);

  const getStatusMeta = (s: ProspectStatus) => PROSPECT_STATUSES.find(x => x.value === s) ?? PROSPECT_STATUSES[0];

  const copyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const openCopyModal = (text: string, id: string) => {
    setCopyModal({ text, id });
    setCopyModalPrenom('');
  };

  const copyPersonalized = () => {
    if (!copyModal) return;
    const out = copyModal.text.replace(/\[Prénom\]/g, copyModalPrenom.trim() || '[Prénom]');
    navigator.clipboard.writeText(out).then(() => {
      setCopiedId(copyModal.id);
      setTimeout(() => setCopiedId(null), 2000);
      setCopyModal(null);
    });
  };

  const waLink = (phone: string) => {
    const digits = phone.replace(/\D/g, '');
    const number = digits.startsWith('241') ? digits : `241${digits}`;
    return `https://wa.me/${number}`;
  };

  const addDaysLabel = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  };
  const addDaysISO = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  };

  type Plan = {
    urgency: 'critical' | 'normal' | 'wait';
    badge: string; badgeColor: string;
    actionTitle: string; actionDescription: string;
    templateId?: string; templateLabel?: string;
    steps: string[];
    nextStatus: ProspectStatus; nextStatusLabel: string;
    suggestedDays: number;
  };

  const generatePlan = (p: Prospect): Plan => {
    const daysSince = p.lastContactAt
      ? Math.floor((Date.now() - new Date(p.lastContactAt).getTime()) / 86400000)
      : 999;
    const catTpl: Record<string, string> = {
      'Miss / Beauté': 'miss', 'Concert / DJ': 'concert',
      'Mode / Fashion': 'mode', 'Religieux': 'religieux',
    };
    const segTpl = catTpl[p.eventCategory] ?? 'principal';
    const segLabel = WHATSAPP_TEMPLATES.find(t => t.id === segTpl)?.title ?? 'Message principal';

    switch (p.status) {
      case 'TO_CONTACT': return {
        urgency: 'normal', badge: 'Premier contact', badgeColor: 'text-white/60 bg-white/10',
        actionTitle: "Envoyer le premier message WhatsApp",
        actionDescription: `C'est le premier contact avec ${p.firstName}. Utilise le message d'accroche adapté à la catégorie ${p.eventCategory}.`,
        templateId: segTpl, templateLabel: segLabel,
        steps: ["Envoyer le message WhatsApp ci-dessous", "Attendre 3 jours — si pas de réponse → Relance 1", "Si réponse → passer à 'A répondu' et envoyer les infos"],
        nextStatus: 'CONTACTED', nextStatusLabel: 'Contacté', suggestedDays: 3,
      };
      case 'CONTACTED': return daysSince < 3 ? {
        urgency: 'wait', badge: 'En attente', badgeColor: 'text-blue-300 bg-blue-500/10',
        actionTitle: `Patienter encore ${3 - daysSince} jour${3 - daysSince > 1 ? 's' : ''}`,
        actionDescription: `Tu as contacté ${p.firstName} il y a ${daysSince} jour${daysSince > 1 ? 's' : ''}. Attends 3 jours avant de relancer pour ne pas paraître insistant.`,
        steps: [`Patienter jusqu'au ${addDaysLabel(3 - daysSince)}`, "Si toujours pas de réponse → envoyer Relance 1", "Si réponse → passer à 'A répondu'"],
        nextStatus: 'CONTACTED', nextStatusLabel: 'Relance 1 dans quelques jours', suggestedDays: 3 - daysSince,
      } : {
        urgency: 'normal', badge: 'Relance 1', badgeColor: 'text-cyan-300 bg-cyan-500/10',
        actionTitle: "Envoyer la Relance 1",
        actionDescription: `${p.firstName} n'a pas répondu depuis ${daysSince} jours. Une relance légère et amicale est le bon geste maintenant.`,
        templateId: 'relance1', templateLabel: 'Relance 1 (2-3 jours)',
        steps: ["Envoyer le message de relance 1", "Si réponse → passer à 'A répondu'", "Toujours rien dans 5 jours → Relance finale, puis Perdu"],
        nextStatus: 'REPLIED', nextStatusLabel: 'A répondu', suggestedDays: 5,
      };
      case 'REPLIED': return {
        urgency: 'normal', badge: 'Envoyer les infos', badgeColor: 'text-violet-300 bg-violet-500/10',
        actionTitle: "Envoyer la présentation complète",
        actionDescription: `${p.firstName} a répondu — c'est le bon moment d'envoyer les informations complètes sur BilletGab et de proposer un échange.`,
        templateId: 'principal', templateLabel: 'Message principal (complet)',
        steps: ["Envoyer le message principal complet", "Proposer un appel court ou une démo en direct", "Passer à 'Infos envoyées' + programmer la relance"],
        nextStatus: 'INFO_SENT', nextStatusLabel: 'Infos envoyées', suggestedDays: 3,
      };
      case 'INFO_SENT': return {
        urgency: daysSince > 5 ? 'critical' : 'normal', badge: 'Proposer une démo', badgeColor: 'text-orange-300 bg-orange-500/10',
        actionTitle: "Proposer un appel ou une démonstration",
        actionDescription: "Les infos ont été envoyées. L'étape suivante : un appel de 10 min pour montrer la plateforme en direct et répondre aux questions.",
        steps: ["Appeler ou envoyer un message vocal", "Proposer une date précise ('Tu es disponible jeudi ?')", "Montrer le dashboard et le QR code en direct", "Après l'échange → passer à 'RDV planifié'"],
        nextStatus: 'MEETING_PLANNED', nextStatusLabel: 'RDV planifié', suggestedDays: 3,
      };
      case 'MEETING_PLANNED': return {
        urgency: 'normal', badge: 'Préparer le RDV', badgeColor: 'text-yellow-300 bg-yellow-500/10',
        actionTitle: "Confirmer et préparer le rendez-vous",
        actionDescription: `Un RDV est planifié avec ${p.firstName}. Confirme 24h avant, prépare le pitch ${p.eventCategory} et anticipe les objections.`,
        steps: ["Confirmer la date/heure 24h avant par message", `Préparer le pitch adapté à ${p.eventCategory}`, "Avoir les réponses aux objections courantes prêtes", "Après le RDV → passer à 'Démo effectuée'"],
        nextStatus: 'DEMO_DONE', nextStatusLabel: 'Démo effectuée', suggestedDays: 1,
      };
      case 'DEMO_DONE': return {
        urgency: 'critical', badge: 'Envoyer la proposition', badgeColor: 'text-pink-300 bg-pink-500/10',
        actionTitle: "Envoyer la proposition commerciale",
        actionDescription: `La démo est faite — agis vite pendant que l'intérêt est maximal. Envoie une proposition claire et concrète avec les conditions.`,
        steps: ["Envoyer un message récapitulatif : conditions de commission, Mobile Money, QR codes, dashboard temps réel", "Proposer de commencer avec un premier événement test", "Préciser que l'inscription est gratuite et sans engagement", "Relancer dans 2 jours si pas de retour"],
        nextStatus: 'PROPOSAL_SENT', nextStatusLabel: 'Proposition envoyée', suggestedDays: 2,
      };
      case 'PROPOSAL_SENT': return {
        urgency: daysSince > 3 ? 'critical' : 'normal', badge: 'Suivi proposition', badgeColor: 'text-amber-300 bg-amber-500/10',
        actionTitle: "Relancer sur la proposition",
        actionDescription: `La proposition est envoyée${daysSince < 999 ? ` depuis ${daysSince} jour${daysSince > 1 ? 's' : ''}` : ''}. Demande un retour et réponds aux objections éventuelles.`,
        steps: ["Demander un retour ('Tu as pu regarder ma proposition ?')", "Répondre aux objections — voir section Objections", "Proposer de commencer par un petit événement pour tester", "Si accord → Négociation puis Signé"],
        nextStatus: 'NEGOTIATION', nextStatusLabel: 'Négociation', suggestedDays: 2,
      };
      case 'NEGOTIATION': return {
        urgency: 'critical', badge: 'Conclure maintenant', badgeColor: 'text-green-300 bg-green-500/10',
        actionTitle: "Conclure le partenariat",
        actionDescription: `Tu es en phase finale avec ${p.firstName}. Propose un démarrage concret et rapide pour transformer l'intérêt en signature.`,
        steps: ["Proposer une date de début concrète ('On peut commencer lundi ?')", "Offrir un accompagnement renforcé pour le premier événement", "Faire créer le compte organisateur maintenant : billetgab.com/register", "Passer à 'Signé' dès confirmation"],
        nextStatus: 'SIGNED', nextStatusLabel: 'Signé ✓', suggestedDays: 1,
      };
      case 'TO_FOLLOW_UP': return {
        urgency: 'normal', badge: 'Relance finale', badgeColor: 'text-teal-300 bg-teal-500/10',
        actionTitle: "Envoyer la relance finale",
        actionDescription: `${p.firstName} doit être relancé une dernière fois. Si pas de réponse après ça, passe à 'Perdu' et concentre-toi ailleurs.`,
        templateId: 'relance2', templateLabel: 'Relance finale',
        steps: ["Envoyer le message de relance finale", "Attendre 5 à 7 jours", "Toujours rien → passer à 'Perdu'", "Si réponse → reprendre depuis 'A répondu'"],
        nextStatus: 'REPLIED', nextStatusLabel: 'A répondu', suggestedDays: 7,
      };
      default: return {
        urgency: 'wait', badge: 'Terminé', badgeColor: 'text-white/30 bg-white/5',
        actionTitle: "Aucune action requise",
        actionDescription: "Ce prospect est signé ou perdu.",
        steps: [], nextStatus: p.status, nextStatusLabel: p.status, suggestedDays: 0,
      };
    }
  };

  const openEdit = (p: Prospect) => {
    setEditingProspect(p);
    setForm({
      firstName: p.firstName, lastName: p.lastName ?? '', structure: p.structure ?? '',
      phone: p.phone ?? '', instagram: p.instagram ?? '', eventCategory: p.eventCategory,
      currentPlatform: p.currentPlatform ?? '', status: p.status, potential: p.potential,
      notes: p.notes ?? '', nextContactAt: p.nextContactAt ? p.nextContactAt.slice(0, 10) : '',
    });
    setShowForm(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="font-bebas text-2xl tracking-wider text-white">PROSPECTION COMMERCIALE</h2>
          <p className="text-white/40 text-sm">CRM · Scripts · Objections</p>
        </div>
        <div className="flex gap-2">
          {(['crm', 'scripts', 'objections'] as const).map((s) => (
            <button key={s} onClick={() => setActiveSection(s)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${activeSection === s ? 'bg-violet-neon/20 text-violet-neon border border-violet-neon/30' : 'text-white/40 hover:text-white border border-white/10 hover:border-white/20'}`}>
              {s === 'crm' ? 'CRM' : s === 'scripts' ? 'Scripts' : 'Objections'}
            </button>
          ))}
        </div>
      </div>

      {/* ── SECTION CRM ── */}
      {activeSection === 'crm' && (
        <div className="space-y-4">
          {/* Rappels du jour */}
          {todayReminders.length > 0 && (
            <div className="glass-card p-4 border border-yellow-500/30 bg-yellow-500/5">
              <div className="flex items-center gap-2 mb-3">
                <Bell className="w-4 h-4 text-yellow-400" />
                <p className="text-yellow-400 font-semibold text-sm">{todayReminders.length} relance{todayReminders.length > 1 ? 's' : ''} à faire aujourd'hui</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {todayReminders.map(p => (
                  <span key={p.id} className="text-xs bg-yellow-500/10 border border-yellow-500/20 text-yellow-300 px-2 py-1 rounded-lg">
                    {p.firstName} {p.lastName} · {p.eventCategory}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Stats pipeline */}
          <div className="grid grid-cols-4 gap-3">
            {[
              { label: 'Total', count: prospects.length, color: 'text-white' },
              { label: 'Actifs', count: prospects.filter(p => !['SIGNED','LOST'].includes(p.status)).length, color: 'text-violet-neon' },
              { label: 'Signés', count: prospects.filter(p => p.status === 'SIGNED').length, color: 'text-green-400' },
              { label: 'Relances', count: todayReminders.length, color: 'text-yellow-400' },
            ].map(s => (
              <div key={s.label} className="glass-card p-4 text-center">
                <p className={`font-bebas text-3xl ${s.color}`}>{s.count}</p>
                <p className="text-white/30 text-xs uppercase tracking-wider">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Funnel */}
          {prospects.length > 0 && (
            <div className="glass-card p-4">
              <p className="text-xs text-white/30 uppercase tracking-wider mb-3">Pipeline de conversion</p>
              <div className="space-y-2">
                {funnelStages.map(stage => {
                  const count = prospects.filter(p => (stage.statuses as string[]).includes(p.status)).length;
                  const pct = Math.round((count / funnelTotal) * 100);
                  return (
                    <div key={stage.label} className="flex items-center gap-3">
                      <p className="text-white/40 text-xs w-24 shrink-0">{stage.label}</p>
                      <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${stage.color} transition-all`} style={{ width: `${pct}%` }} />
                      </div>
                      <p className="text-white/50 text-xs w-10 text-right">{count}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Recherche + filtres + bouton ajouter */}
          <div className="flex flex-wrap items-center gap-2 justify-between">
            <div className="flex flex-wrap gap-2 flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/30" />
                <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Rechercher..."
                  className="bg-bg-card border border-white/10 rounded-xl pl-8 pr-3 py-2 text-white text-xs focus:outline-none focus:border-violet-neon w-40" />
              </div>
              <select value={filterStatus} onChange={e => setFilterStatus(e.target.value as ProspectStatus | 'ALL')}
                className="bg-bg-card border border-white/10 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-violet-neon">
                <option value="ALL">Tous les statuts</option>
                {PROSPECT_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
              <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)}
                className="bg-bg-card border border-white/10 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-violet-neon">
                <option value="ALL">Toutes les catégories</option>
                {EVENT_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <button onClick={() => { setEditingProspect(null); setForm(emptyForm); setShowForm(true); }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-neon/20 text-violet-neon border border-violet-neon/30 text-sm font-semibold hover:bg-violet-neon/30 transition-colors">
              <Plus className="w-4 h-4" /> Nouveau prospect
            </button>
          </div>

          {/* Liste prospects */}
          {isLoading ? (
            <div className="text-center py-12 text-white/30">Chargement...</div>
          ) : filtered.length === 0 ? (
            <div className="glass-card p-12 text-center">
              <Target className="w-12 h-12 text-white/10 mx-auto mb-3" />
              <p className="text-white/30">Aucun prospect — commence à prospecter !</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {filtered.map(p => {
                const sm = getStatusMeta(p.status);
                const isOverdue = p.nextContactAt && p.nextContactAt.slice(0, 10) < today && p.status !== 'SIGNED' && p.status !== 'LOST';
                return (
                  <div key={p.id} className={`glass-card p-4 ${isOverdue ? 'border border-yellow-500/30' : ''}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <p className="font-semibold text-white">{p.firstName} {p.lastName}</p>
                          {p.structure && <span className="text-white/40 text-xs">· {p.structure}</span>}
                          <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${sm.color}`}>{sm.label}</span>
                          {p.potential === 'HIGH' && <span className="text-[11px] px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-300">⭐ Fort potentiel</span>}
                        </div>
                        <div className="flex flex-wrap gap-3 text-xs text-white/40">
                          <span className="bg-white/5 px-2 py-0.5 rounded-full">{p.eventCategory}</span>
                          {p.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{p.phone}</span>}
                          {p.instagram && <span className="flex items-center gap-1"><Instagram className="w-3 h-3" />{p.instagram}</span>}
                          {p.currentPlatform && <span>Plateforme actuelle : {p.currentPlatform}</span>}
                        </div>
                        {p.notes && <p className="text-white/30 text-xs mt-1.5 italic line-clamp-2">{p.notes}</p>}
                        <div className="flex gap-3 mt-1.5 text-[11px]">
                          {p.lastContactAt && <span className="text-white/25">Dernier contact : {new Date(p.lastContactAt).toLocaleDateString('fr-FR')}</span>}
                          {p.nextContactAt && (
                            <span className={isOverdue ? 'text-yellow-400 font-semibold' : 'text-white/25'}>
                              Relance : {new Date(p.nextContactAt).toLocaleDateString('fr-FR')} {isOverdue && '⚠️'}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col gap-2 flex-shrink-0">
                        <select value={p.status}
                          onChange={e => statusMutation.mutate({ id: p.id, status: e.target.value as ProspectStatus })}
                          className="bg-bg border border-white/10 rounded-lg px-2 py-1 text-white text-xs focus:outline-none">
                          {PROSPECT_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                        </select>
                        <div className="flex gap-1 justify-end">
                          {p.status !== 'CONTACTED' && p.status !== 'SIGNED' && p.status !== 'LOST' && (
                            <button title="Marquer comme contacté aujourd'hui"
                              onClick={() => contactedMutation.mutate(p.id)}
                              className="p-1.5 rounded-lg hover:bg-blue-500/10 text-white/30 hover:text-blue-300 transition-colors">
                              <UserCheck className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {p.phone && (
                            <a href={waLink(p.phone)} target="_blank" rel="noopener noreferrer" title="Ouvrir WhatsApp"
                              className="p-1.5 rounded-lg hover:bg-[#25D366]/10 text-white/30 hover:text-[#25D366] transition-colors">
                              <MessageSquare className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <button onClick={() => { setPlanProspect(p); setAiMessage(null); setAiCopied(false); }} title="Plan de prospection"
                            className="p-1.5 rounded-lg hover:bg-violet-neon/10 text-white/30 hover:text-violet-neon transition-colors"><Sparkles className="w-3.5 h-3.5" /></button>
                          <button onClick={() => openEdit(p)} className="p-1.5 rounded-lg hover:bg-white/5 text-white/30 hover:text-white transition-colors"><Pencil className="w-3.5 h-3.5" /></button>
                          <button onClick={() => { if (confirm('Supprimer ce prospect ?')) deleteMutation.mutate(p.id); }} className="p-1.5 rounded-lg hover:bg-rose-neon/10 text-white/30 hover:text-rose-neon transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Modal ajout / édition */}
          {showForm && (
            <div className="fixed inset-0 z-50 bg-bg/95 backdrop-blur-md flex items-center justify-center p-4">
              <div className="bg-bg-card border border-violet-neon/20 rounded-2xl w-full max-w-lg p-6 overflow-y-auto max-h-[90vh]">
                <div className="flex items-center justify-between mb-5">
                  <h3 className="font-bebas text-xl tracking-wider text-white">{editingProspect ? 'Modifier le prospect' : 'Nouveau prospect'}</h3>
                  <button onClick={() => { setShowForm(false); setEditingProspect(null); }} className="text-white/40 hover:text-white"><X className="w-5 h-5" /></button>
                </div>
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-white/40 uppercase tracking-wider">Prénom *</label>
                      <input value={form.firstName} onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))}
                        className="w-full mt-1 bg-bg border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-violet-neon" placeholder="Prénom" />
                    </div>
                    <div>
                      <label className="text-xs text-white/40 uppercase tracking-wider">Nom</label>
                      <input value={form.lastName} onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))}
                        className="w-full mt-1 bg-bg border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-violet-neon" placeholder="Nom" />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-white/40 uppercase tracking-wider">Structure / Organisation</label>
                    <input value={form.structure} onChange={e => setForm(f => ({ ...f, structure: e.target.value }))}
                      className="w-full mt-1 bg-bg border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-violet-neon" placeholder="Nom de l'organisation" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-white/40 uppercase tracking-wider">Téléphone</label>
                      <input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                        className="w-full mt-1 bg-bg border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-violet-neon" placeholder="06 XX XX XX" />
                    </div>
                    <div>
                      <label className="text-xs text-white/40 uppercase tracking-wider">Instagram</label>
                      <input value={form.instagram} onChange={e => setForm(f => ({ ...f, instagram: e.target.value }))}
                        className="w-full mt-1 bg-bg border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-violet-neon" placeholder="@compte" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-white/40 uppercase tracking-wider">Catégorie d'événement *</label>
                      <select value={form.eventCategory} onChange={e => setForm(f => ({ ...f, eventCategory: e.target.value }))}
                        className="w-full mt-1 bg-bg border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-violet-neon">
                        {EVENT_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-white/40 uppercase tracking-wider">Plateforme actuelle</label>
                      <input value={form.currentPlatform} onChange={e => setForm(f => ({ ...f, currentPlatform: e.target.value }))}
                        className="w-full mt-1 bg-bg border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-violet-neon" placeholder="Tikerama, aucune..." />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-white/40 uppercase tracking-wider">Statut</label>
                      <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as ProspectStatus }))}
                        className="w-full mt-1 bg-bg border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-violet-neon">
                        {PROSPECT_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-white/40 uppercase tracking-wider">Potentiel</label>
                      <select value={form.potential} onChange={e => setForm(f => ({ ...f, potential: e.target.value as ProspectPotential }))}
                        className="w-full mt-1 bg-bg border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-violet-neon">
                        <option value="LOW">Faible</option>
                        <option value="MEDIUM">Moyen</option>
                        <option value="HIGH">Fort ⭐</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-white/40 uppercase tracking-wider">Date de prochaine relance</label>
                    <input type="date" value={form.nextContactAt} onChange={e => setForm(f => ({ ...f, nextContactAt: e.target.value }))}
                      className="w-full mt-1 bg-bg border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-violet-neon" />
                  </div>
                  <div>
                    <label className="text-xs text-white/40 uppercase tracking-wider">Notes</label>
                    <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={3}
                      className="w-full mt-1 bg-bg border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-violet-neon resize-none" placeholder="Notes, contexte, prochaines étapes..." />
                  </div>
                  <button onClick={() => saveMutation.mutate({ ...form, ...(editingProspect ? { id: editingProspect.id } : {}) })}
                    disabled={!form.firstName || !form.eventCategory || saveMutation.isLoading}
                    className="w-full py-3 rounded-xl bg-neon-gradient font-semibold text-white disabled:opacity-40 mt-2">
                    {saveMutation.isLoading ? 'Enregistrement...' : editingProspect ? 'Enregistrer' : 'Ajouter le prospect'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── SECTION SCRIPTS ── */}
      {activeSection === 'scripts' && (
        <div className="space-y-4">
          <div className="flex gap-2">
            {(['pitchs', 'whatsapp'] as const).map(t => (
              <button key={t} onClick={() => setScriptTab(t)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${scriptTab === t ? 'bg-violet-neon/20 text-violet-neon border border-violet-neon/30' : 'text-white/40 border border-white/10 hover:text-white hover:border-white/20'}`}>
                {t === 'pitchs' ? 'Pitchs' : 'Messages WhatsApp'}
              </button>
            ))}
          </div>

          {scriptTab === 'pitchs' && (
            <div className="flex flex-col gap-4">
              {PITCH_SCRIPTS.map(p => (
                <div key={p.id} className="glass-card p-5 border border-violet-neon/10">
                  <div className="flex items-center justify-between mb-3">
                    <p className="font-semibold text-white">{p.title}</p>
                    <button onClick={() => copyText(p.content, p.id)} className="flex items-center gap-1.5 text-xs text-violet-neon hover:text-violet-neon/70 transition-colors">
                      {copiedId === p.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedId === p.id ? 'Copié !' : 'Copier'}
                    </button>
                  </div>
                  <p className="text-white/60 text-sm leading-relaxed">{p.content}</p>
                </div>
              ))}
            </div>
          )}

          {scriptTab === 'whatsapp' && (
            <div className="flex flex-col gap-4">
              {['Général', 'Segmenté', 'Relance'].map(cat => (
                <div key={cat}>
                  <p className="text-xs text-white/40 uppercase tracking-wider mb-2">{cat}</p>
                  <div className="flex flex-col gap-3">
                    {WHATSAPP_TEMPLATES.filter(t => t.category === cat).map(t => (
                      <div key={t.id} className="glass-card p-4 border border-[#25D366]/10">
                        <div className="flex items-center justify-between mb-2">
                          <p className="font-medium text-white text-sm">{t.title}</p>
                          <button onClick={() => openCopyModal(t.content, t.id)} className="flex items-center gap-1.5 text-xs text-[#25D366] hover:text-[#25D366]/70 transition-colors">
                            {copiedId === t.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                            {copiedId === t.id ? 'Copié !' : 'Personnaliser & copier'}
                          </button>
                        </div>
                        <pre className="text-white/50 text-xs leading-relaxed whitespace-pre-wrap font-sans">{t.content}</pre>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── SECTION OBJECTIONS ── */}
      {activeSection === 'objections' && (
        <div className="flex flex-col gap-3">
          {OBJECTIONS.map((o, i) => (
            <div key={i} className="glass-card p-5 border border-violet-neon/10">
              <p className="font-semibold text-white mb-2">{o.q}</p>
              <p className="text-white/60 text-sm leading-relaxed">{o.r}</p>
              <button onClick={() => copyText(`${o.q}\n\nRéponse :\n${o.r}`, `obj-${i}`)} className="flex items-center gap-1.5 text-xs text-violet-neon/60 hover:text-violet-neon mt-3 transition-colors">
                {copiedId === `obj-${i}` ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                {copiedId === `obj-${i}` ? 'Copié !' : 'Copier'}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Modal plan de prospection */}
      {planProspect && (() => {
        const plan = generatePlan(planProspect);
        const suggestedTemplate = plan.templateId ? WHATSAPP_TEMPLATES.find(t => t.id === plan.templateId) : null;
        const urgencyBorder = plan.urgency === 'critical' ? 'border-rose-neon/30' : plan.urgency === 'wait' ? 'border-white/10' : 'border-violet-neon/20';
        return (
          <div className="fixed inset-0 z-50 bg-bg/90 backdrop-blur-md flex items-center justify-center p-4">
            <div className={`bg-bg-card border ${urgencyBorder} rounded-2xl w-full max-w-lg overflow-y-auto max-h-[90vh]`}>
              {/* Header */}
              <div className="flex items-center justify-between p-5 border-b border-white/5">
                <div>
                  <p className="text-xs text-white/30 uppercase tracking-wider mb-1">Plan de prospection</p>
                  <p className="font-bebas text-lg tracking-wider text-white">{planProspect.firstName} {planProspect.lastName ?? ''}</p>
                  <p className="text-white/30 text-xs">{planProspect.eventCategory}{planProspect.structure ? ` · ${planProspect.structure}` : ''}</p>
                </div>
                <button onClick={() => setPlanProspect(null)} className="text-white/40 hover:text-white p-1"><X className="w-5 h-5" /></button>
              </div>

              <div className="p-5 space-y-4">
                {/* Action principale */}
                <div className={`rounded-xl p-4 ${plan.urgency === 'critical' ? 'bg-rose-neon/5 border border-rose-neon/20' : plan.urgency === 'wait' ? 'bg-white/5 border border-white/10' : 'bg-violet-neon/5 border border-violet-neon/15'}`}>
                  <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${plan.badgeColor} mb-2 inline-block`}>{plan.badge}</span>
                  <p className="font-semibold text-white text-sm mb-1">{plan.actionTitle}</p>
                  <p className="text-white/50 text-xs leading-relaxed">{plan.actionDescription}</p>
                </div>

                {/* Message recommandé */}
                {suggestedTemplate && (
                  <div className="rounded-xl border border-[#25D366]/15 overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-2.5 bg-[#25D366]/5 border-b border-[#25D366]/10">
                      <div>
                        <p className="text-xs text-white/30 uppercase tracking-wider">Message recommandé</p>
                        <p className="text-[#25D366] text-sm font-medium">{suggestedTemplate.title}</p>
                      </div>
                      <button onClick={() => { setPlanProspect(null); openCopyModal(suggestedTemplate.content, suggestedTemplate.id); }}
                        className="flex items-center gap-1.5 text-xs text-[#25D366] hover:text-[#25D366]/70 transition-colors px-3 py-1.5 rounded-lg bg-[#25D366]/10">
                        <Copy className="w-3.5 h-3.5" /> Personnaliser & copier
                      </button>
                    </div>
                    <pre className="text-white/30 text-xs leading-relaxed whitespace-pre-wrap font-sans p-4 max-h-36 overflow-y-auto">{suggestedTemplate.content}</pre>
                  </div>
                )}

                {/* Générer un message IA */}
                {(() => {
                  const statusToMsgType: Record<string, string> = {
                    TO_CONTACT: 'premier_contact',
                    CONTACTED: 'relance',
                    TO_FOLLOW_UP: 'relance',
                    REPLIED: 'relance',
                    INFO_SENT: 'relance',
                    MEETING_PLANNED: 'relance',
                    DEMO_DONE: 'apres_demo',
                    PROPOSAL_SENT: 'apres_demo',
                    NEGOTIATION: 'cloture',
                  };
                  const msgType = statusToMsgType[planProspect.status] ?? 'premier_contact';
                  const msgTypeLabel: Record<string, string> = {
                    premier_contact: 'Premier contact',
                    relance: 'Relance',
                    apres_demo: 'Après démo',
                    cloture: 'Clôture',
                  };
                  const generateAI = async () => {
                    setAiLoading(true);
                    setAiMessage(null);
                    setAiCopied(false);
                    try {
                      const { data } = await api.post(`/admin/prospects/${planProspect.id}/generate-message`, { messageType: msgType });
                      setAiMessage(data.data.message);
                    } catch {
                      toast.error('Erreur lors de la génération du message IA');
                    } finally {
                      setAiLoading(false);
                    }
                  };
                  return (
                    <div className="rounded-xl border border-violet-neon/15 overflow-hidden">
                      <div className="flex items-center justify-between px-4 py-2.5 bg-violet-neon/5 border-b border-violet-neon/10">
                        <div>
                          <p className="text-xs text-white/30 uppercase tracking-wider">Message IA personnalisé</p>
                          <p className="text-violet-neon text-sm font-medium">{msgTypeLabel[msgType]}</p>
                        </div>
                        <button onClick={generateAI} disabled={aiLoading}
                          className="flex items-center gap-1.5 text-xs text-violet-neon hover:text-violet-neon/70 disabled:opacity-50 disabled:cursor-not-allowed transition-colors px-3 py-1.5 rounded-lg bg-violet-neon/10 font-semibold">
                          <Sparkles className={`w-3.5 h-3.5 ${aiLoading ? 'animate-pulse' : ''}`} />
                          {aiLoading ? 'Génération...' : aiMessage ? 'Regénérer' : 'Générer'}
                        </button>
                      </div>
                      {aiLoading && (
                        <div className="p-4 text-center text-white/30 text-sm">
                          <div className="inline-block w-4 h-4 border-2 border-violet-neon/30 border-t-violet-neon rounded-full animate-spin mr-2" />
                          Claude rédige votre message...
                        </div>
                      )}
                      {!aiLoading && aiMessage && (
                        <div className="p-4">
                          <pre className="text-white/70 text-xs leading-relaxed whitespace-pre-wrap font-sans mb-3 max-h-40 overflow-y-auto">{aiMessage}</pre>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(aiMessage);
                              setAiCopied(true);
                              setTimeout(() => setAiCopied(false), 2000);
                            }}
                            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-[#25D366]/10 text-[#25D366] hover:bg-[#25D366]/20 transition-colors font-semibold w-full justify-center">
                            {aiCopied ? <><Check className="w-3.5 h-3.5" /> Copié !</> : <><Copy className="w-3.5 h-3.5" /> Copier le message</>}
                          </button>
                        </div>
                      )}
                      {!aiLoading && !aiMessage && (
                        <p className="p-4 text-white/20 text-xs text-center">Cliquez sur "Générer" pour créer un message personnalisé avec l'IA</p>
                      )}
                    </div>
                  );
                })()}

                {/* Étapes */}
                {plan.steps.length > 0 && (
                  <div>
                    <p className="text-xs text-white/30 uppercase tracking-wider mb-2">Étapes à suivre</p>
                    <div className="space-y-2">
                      {plan.steps.map((step, i) => (
                        <div key={i} className="flex items-start gap-3">
                          <span className="flex-shrink-0 w-5 h-5 rounded-full bg-violet-neon/20 text-violet-neon text-[10px] font-bold flex items-center justify-center mt-0.5">{i + 1}</span>
                          <p className="text-white/60 text-sm leading-relaxed">{step}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Actions rapides */}
                {plan.suggestedDays > 0 && (
                  <div className="flex flex-col gap-2 pt-2 border-t border-white/5">
                    <p className="text-xs text-white/30 uppercase tracking-wider">Actions rapides</p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => {
                          statusMutation.mutate({ id: planProspect.id, status: plan.nextStatus });
                          setPlanProspect(null);
                          toast.success(`Statut → ${plan.nextStatusLabel}`);
                        }}
                        className="flex-1 py-2 px-3 rounded-xl bg-violet-neon/10 border border-violet-neon/20 text-violet-neon text-xs font-semibold hover:bg-violet-neon/20 transition-colors">
                        Passer à "{plan.nextStatusLabel}"
                      </button>
                      <button
                        onClick={() => {
                          saveMutation.mutate({
                            firstName: planProspect.firstName,
                            lastName: planProspect.lastName ?? '',
                            structure: planProspect.structure ?? '',
                            phone: planProspect.phone ?? '',
                            instagram: planProspect.instagram ?? '',
                            eventCategory: planProspect.eventCategory,
                            currentPlatform: planProspect.currentPlatform ?? '',
                            status: planProspect.status,
                            potential: planProspect.potential,
                            notes: planProspect.notes ?? '',
                            nextContactAt: addDaysISO(plan.suggestedDays),
                            id: planProspect.id,
                          });
                          setPlanProspect(null);
                        }}
                        className="flex-1 py-2 px-3 rounded-xl bg-white/5 border border-white/10 text-white/60 text-xs font-semibold hover:bg-white/10 transition-colors">
                        Relance dans {plan.suggestedDays}j ({addDaysLabel(plan.suggestedDays)})
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Modal personnalisation prénom */}
      {copyModal && (
        <div className="fixed inset-0 z-50 bg-bg/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-bg-card border border-[#25D366]/20 rounded-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-white">Personnaliser le message</h3>
              <button onClick={() => setCopyModal(null)} className="text-white/40 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <div className="mb-4">
              <label className="text-xs text-white/40 uppercase tracking-wider">Prénom du prospect</label>
              <input autoFocus value={copyModalPrenom} onChange={e => setCopyModalPrenom(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') copyPersonalized(); }}
                placeholder="Ex : Arouna"
                className="w-full mt-1 bg-bg border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-[#25D366]" />
            </div>
            <div className="bg-bg rounded-xl p-3 mb-4 max-h-40 overflow-y-auto">
              <pre className="text-white/40 text-xs whitespace-pre-wrap font-sans leading-relaxed">
                {copyModalPrenom
                  ? copyModal.text.replace(/\[Prénom\]/g, copyModalPrenom)
                  : copyModal.text}
              </pre>
            </div>
            <button onClick={copyPersonalized}
              className="w-full py-3 rounded-xl bg-[#25D366]/20 border border-[#25D366]/30 text-[#25D366] font-semibold text-sm hover:bg-[#25D366]/30 transition-colors flex items-center justify-center gap-2">
              <Copy className="w-4 h-4" /> Copier le message
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────
const CHARTE_CSS = `
#charte-gfx *,#charte-gfx *::before,#charte-gfx *::after{box-sizing:border-box;margin:0;padding:0;}
#charte-gfx{--ink:#0D0D1A;--ink2:#13132A;--card:#1A1A35;--v:#7B2FBE;--v2:#9B4FDE;--r:#E040FB;--r2:#F060FF;--c:#00E5FF;--c2:#40F0FF;--w:rgba(255,255,255,1);--w70:rgba(255,255,255,.7);--w50:rgba(255,255,255,.5);--w30:rgba(255,255,255,.3);--w10:rgba(255,255,255,.1);--w05:rgba(255,255,255,.05);--gn:linear-gradient(135deg,#7B2FBE,#E040FB);--gc:linear-gradient(135deg,#00E5FF,#7B2FBE);--fd:'Impact','Arial Narrow',sans-serif;--fb:system-ui,-apple-system,sans-serif;--fm:'Courier New',monospace;background:var(--ink);color:var(--w);font-family:var(--fb);font-size:15px;line-height:1.6;-webkit-font-smoothing:antialiased;background-image:radial-gradient(ellipse at 15% 30%,rgba(123,47,190,.15) 0%,transparent 55%),radial-gradient(ellipse at 85% 10%,rgba(0,229,255,.08) 0%,transparent 50%),radial-gradient(ellipse at 55% 90%,rgba(224,64,251,.07) 0%,transparent 45%);border-radius:20px;overflow:hidden;padding-bottom:100px;}
#charte-gfx .wrap{max-width:1040px;margin:0 auto;padding:0 24px 100px;}
#charte-gfx .hero{padding:72px 0 60px;border-bottom:1px solid var(--w10);margin-bottom:64px;position:relative;}
#charte-gfx .hero-eyebrow{font-family:var(--fm);font-size:11px;letter-spacing:4px;text-transform:uppercase;color:var(--v2);margin-bottom:14px;}
#charte-gfx .hero-title{font-family:var(--fd);font-size:clamp(48px,9vw,100px);letter-spacing:.05em;text-transform:uppercase;line-height:.92;margin-bottom:24px;}
#charte-gfx .hero-title span{background:var(--gn);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;}
#charte-gfx .hero-desc{font-size:16px;color:var(--w50);max-width:560px;line-height:1.75;margin-bottom:32px;}
#charte-gfx .hero-pills{display:flex;flex-wrap:wrap;gap:8px;}
#charte-gfx .hero-pill{font-family:var(--fm);font-size:10px;letter-spacing:.08em;text-transform:uppercase;padding:5px 14px;border:1px solid var(--w10);border-radius:999px;color:var(--w30);}
#charte-gfx .sec{margin-bottom:80px;}
#charte-gfx .sec-eye{font-family:var(--fm);font-size:10px;letter-spacing:3px;text-transform:uppercase;color:var(--v2);margin-bottom:8px;}
#charte-gfx .sec-title{font-family:var(--fd);font-size:38px;letter-spacing:.05em;text-transform:uppercase;color:var(--w);margin-bottom:6px;padding-bottom:16px;border-bottom:1px solid var(--w10);}
#charte-gfx .sec-sub{font-size:13px;color:var(--w30);margin-bottom:32px;margin-top:4px;}
#charte-gfx .divider{height:1px;background:linear-gradient(to right,transparent,rgba(123,47,190,.4),transparent);margin:0 0 80px;}
#charte-gfx .palette-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px;margin-bottom:20px;}
#charte-gfx .swatch{border-radius:16px;overflow:hidden;border:1px solid var(--w10);cursor:pointer;}
#charte-gfx .swatch-blob{height:100px;display:flex;align-items:flex-end;justify-content:flex-end;padding:10px;}
#charte-gfx .swatch-copy{font-family:var(--fm);font-size:9px;color:rgba(255,255,255,.5);background:rgba(0,0,0,.4);backdrop-filter:blur(4px);padding:3px 8px;border-radius:6px;cursor:pointer;user-select:all;}
#charte-gfx .swatch-info{background:var(--card);padding:12px 14px;}
#charte-gfx .swatch-name{font-size:13px;font-weight:700;color:var(--w70);display:block;margin-bottom:2px;}
#charte-gfx .swatch-hex{font-family:var(--fm);font-size:12px;color:var(--c);display:block;margin-bottom:4px;letter-spacing:.04em;}
#charte-gfx .swatch-role{font-size:11px;color:var(--w30);line-height:1.4;}
#charte-gfx .canva-tip{background:rgba(0,229,255,.05);border:1px solid rgba(0,229,255,.2);border-radius:14px;padding:16px 20px;display:flex;gap:14px;align-items:flex-start;margin-top:4px;}
#charte-gfx .canva-tip-icon{font-size:20px;flex-shrink:0;margin-top:2px;}
#charte-gfx .canva-tip-text{font-size:13px;color:var(--w50);line-height:1.6;}
#charte-gfx .canva-tip-text strong{color:var(--c);}
#charte-gfx .font-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px;}
#charte-gfx .font-card{background:var(--card);border:1px solid var(--w10);border-radius:20px;padding:24px 28px;overflow:hidden;}
#charte-gfx .font-tag{font-family:var(--fm);font-size:10px;color:var(--v2);letter-spacing:.08em;text-transform:uppercase;margin-bottom:10px;}
#charte-gfx .font-name{font-size:14px;font-weight:700;color:var(--w70);margin-bottom:4px;}
#charte-gfx .font-sample-bebas{font-family:var(--fd);font-size:52px;letter-spacing:.06em;text-transform:uppercase;background:var(--gn);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;line-height:1;margin-bottom:14px;}
#charte-gfx .font-sample-sora{font-size:20px;font-weight:600;color:var(--w70);margin-bottom:14px;line-height:1.3;font-family:'Poppins',system-ui,sans-serif;}
#charte-gfx .font-sample-mono{font-family:var(--fm);font-size:22px;font-weight:700;color:var(--c);margin-bottom:14px;}
#charte-gfx .font-specs{display:flex;flex-direction:column;gap:6px;}
#charte-gfx .font-spec-row{display:flex;justify-content:space-between;align-items:baseline;padding:6px 0;border-top:1px solid var(--w05);}
#charte-gfx .font-spec-label{font-size:11px;color:var(--w30);}
#charte-gfx .font-spec-val{font-family:var(--fm);font-size:11px;color:var(--w50);}
#charte-gfx .font-canva-badge{display:inline-flex;align-items:center;gap:6px;background:rgba(74,222,128,.1);border:1px solid rgba(74,222,128,.25);border-radius:8px;padding:4px 10px;font-size:11px;font-weight:600;color:#4ade80;margin-top:12px;}
#charte-gfx .platform-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:16px;}
#charte-gfx .platform-card{background:var(--card);border:1px solid var(--w10);border-radius:20px;padding:22px 24px;}
#charte-gfx .platform-icon-row{display:flex;align-items:center;gap:12px;margin-bottom:18px;}
#charte-gfx .platform-icon{width:44px;height:44px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:22px;flex-shrink:0;}
#charte-gfx .platform-name{font-size:15px;font-weight:700;color:var(--w);}
#charte-gfx .platform-handle{font-size:11px;color:var(--w30);}
#charte-gfx .format-list{display:flex;flex-direction:column;gap:8px;}
#charte-gfx .format-item{display:flex;flex-direction:column;gap:3px;padding:10px 12px;background:rgba(255,255,255,.03);border:1px solid var(--w05);border-radius:10px;}
#charte-gfx .format-label{font-size:12px;font-weight:600;color:var(--w70);}
#charte-gfx .format-dim{font-family:var(--fm);font-size:11px;color:var(--c);letter-spacing:.03em;}
#charte-gfx .format-note{font-size:10px;color:var(--w30);}
#charte-gfx .mockup-section-intro{font-size:14px;color:var(--w50);margin-bottom:28px;line-height:1.7;}
#charte-gfx .mockup-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:20px;align-items:end;}
#charte-gfx .mock-sq{width:100%;aspect-ratio:1/1;border-radius:16px;overflow:hidden;position:relative;display:flex;flex-direction:column;}
#charte-gfx .mock-pt{width:100%;aspect-ratio:4/5;border-radius:16px;overflow:hidden;position:relative;display:flex;flex-direction:column;}
#charte-gfx .mock-st{width:100%;aspect-ratio:9/16;border-radius:16px;overflow:hidden;position:relative;display:flex;flex-direction:column;max-height:360px;}
#charte-gfx .mock-ls{width:100%;aspect-ratio:16/9;border-radius:16px;overflow:hidden;position:relative;display:flex;flex-direction:column;}
#charte-gfx .mock-bg-event{background:linear-gradient(160deg,#2D1060 0%,#0D0D1A 50%,#003060 100%);}
#charte-gfx .mock-bg-promo{background:linear-gradient(145deg,#1a0230 0%,#0D0D1A 60%,#001a30 100%);}
#charte-gfx .mock-overlay{position:absolute;inset:0;background:linear-gradient(to top,rgba(13,13,26,.95) 0%,rgba(13,13,26,.3) 60%,transparent 100%);}
#charte-gfx .mock-content{position:relative;z-index:2;margin-top:auto;padding:14px;}
#charte-gfx .mock-content-top{position:relative;z-index:2;padding:12px;margin-bottom:auto;}
#charte-gfx .mock-label{font-family:var(--fm);font-size:8px;letter-spacing:.1em;text-transform:uppercase;color:var(--r);margin-bottom:4px;}
#charte-gfx .mock-title{font-family:var(--fd);font-size:clamp(14px,3.5vw,22px);letter-spacing:.06em;text-transform:uppercase;color:var(--w);line-height:1.05;}
#charte-gfx .mock-price{font-family:var(--fm);font-size:11px;font-weight:700;color:var(--c);margin-top:4px;}
#charte-gfx .mock-date{font-size:9px;color:var(--w50);margin-top:2px;}
#charte-gfx .mock-cta{display:inline-block;margin-top:8px;padding:5px 12px;background:var(--gn);border-radius:8px;font-size:9px;font-weight:700;color:var(--w);}
#charte-gfx .mock-logo{font-family:var(--fd);font-size:11px;letter-spacing:.15em;text-transform:uppercase;color:var(--w50);}
#charte-gfx .mock-badge{display:inline-flex;align-items:center;gap:4px;background:rgba(224,64,251,.15);border:1px solid rgba(224,64,251,.4);border-radius:999px;padding:2px 8px;font-size:8px;font-weight:700;color:var(--r);margin-bottom:6px;}
#charte-gfx .mock-badge-dot{width:5px;height:5px;border-radius:50%;background:var(--r);}
#charte-gfx .mock-name-label{font-size:11px;font-weight:600;color:var(--w50);text-align:center;}
#charte-gfx .mock-card-label{text-align:center;margin-top:10px;}
#charte-gfx .mock-platform-tag{font-family:var(--fm);font-size:9px;color:var(--w30);letter-spacing:.05em;margin-top:4px;}
#charte-gfx .mock-ls-inner{display:flex;height:100%;width:100%;}
#charte-gfx .mock-ls-left{flex:1;display:flex;flex-direction:column;justify-content:flex-end;padding:16px;}
#charte-gfx .mock-ls-right{width:40%;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:6px;padding:16px;}
#charte-gfx .mock-ls-stat{text-align:center;}
#charte-gfx .mock-ls-num{font-family:var(--fd);font-size:22px;letter-spacing:.05em;color:var(--c);}
#charte-gfx .mock-ls-label{font-size:8px;color:var(--w30);text-transform:uppercase;letter-spacing:.06em;}
#charte-gfx .mock-ls-div{width:1px;height:60%;background:var(--w10);}
#charte-gfx .rules-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;}
@media(max-width:600px){#charte-gfx .rules-grid{grid-template-columns:1fr;}}
#charte-gfx .rules-col{background:var(--card);border:1px solid var(--w10);border-radius:20px;padding:22px 24px;}
#charte-gfx .rules-col-title{font-size:13px;font-weight:700;margin-bottom:16px;display:flex;align-items:center;gap:8px;}
#charte-gfx .rules-col.do .rules-col-title{color:#4ade80;}
#charte-gfx .rules-col.dont .rules-col-title{color:var(--r);}
#charte-gfx .rules-col.do{border-color:rgba(74,222,128,.2);}
#charte-gfx .rules-col.dont{border-color:rgba(224,64,251,.2);}
#charte-gfx .rule-row{display:flex;gap:10px;margin-bottom:12px;align-items:flex-start;font-size:13px;color:var(--w70);}
#charte-gfx .rule-row:last-child{margin-bottom:0;}
#charte-gfx .rule-icon{flex-shrink:0;margin-top:2px;font-size:14px;}
#charte-gfx .combo-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px;}
#charte-gfx .combo-card{border-radius:14px;overflow:hidden;border:1px solid var(--w10);}
#charte-gfx .combo-preview{height:70px;display:flex;align-items:center;justify-content:center;}
#charte-gfx .combo-preview-text{font-family:var(--fd);font-size:20px;letter-spacing:.08em;text-transform:uppercase;}
#charte-gfx .combo-info{background:var(--card);padding:12px 14px;}
#charte-gfx .combo-name{font-size:12px;font-weight:600;color:var(--w70);margin-bottom:2px;}
#charte-gfx .combo-desc{font-size:10px;color:var(--w30);}
#charte-gfx .footer{margin-top:80px;padding-top:32px;border-top:1px solid var(--w10);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:16px;}
#charte-gfx .footer-brand{font-family:var(--fd);font-size:28px;letter-spacing:.08em;text-transform:uppercase;background:var(--gn);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;}
#charte-gfx .footer-meta{font-family:var(--fm);font-size:10px;color:var(--w30);text-align:right;line-height:1.8;}
@media(max-width:640px){#charte-gfx .palette-grid{grid-template-columns:repeat(2,1fr);}#charte-gfx .font-grid{grid-template-columns:1fr;}#charte-gfx .platform-grid{grid-template-columns:1fr 1fr;}#charte-gfx .mockup-grid{grid-template-columns:1fr 1fr;}}
`;

const CHARTE_HTML = `
<div class="wrap">

<!-- ── HERO ── -->
<header class="hero">
  <p class="hero-eyebrow">Guide de marque · Réseaux Sociaux · Canva</p>
  <h1 class="hero-title">BilletGab<br><span>Canva Kit</span></h1>
  <p class="hero-desc">Tous les éléments pour créer des visuels cohérents sur Instagram, Facebook, TikTok et LinkedIn — couleurs, polices, formats et règles de mise en page, prêts à utiliser dans Canva.</p>
  <div class="hero-pills">
    <span class="hero-pill">Instagram</span>
    <span class="hero-pill">Facebook</span>
    <span class="hero-pill">TikTok</span>
    <span class="hero-pill">LinkedIn</span>
    <span class="hero-pill">Canva compatible</span>
    <span class="hero-pill">Août 2026</span>
  </div>
</header>

<!-- ─────── 01 · PALETTE ─────── -->
<section class="sec" id="palette">
  <p class="sec-eye">01</p>
  <h2 class="sec-title">Palette de couleurs</h2>
  <p class="sec-sub">Copie chaque code HEX dans Canva → Couleurs de la marque pour l’enregistrer une fois pour toutes.</p>

  <div class="palette-grid">
    <div class="swatch">
      <div class="swatch-blob" style="background:#7B2FBE;box-shadow:0 0 30px rgba(123,47,190,.6)">
        <span class="swatch-copy">#7B2FBE</span>
      </div>
      <div class="swatch-info">
        <span class="swatch-name">Violet Neon</span>
        <span class="swatch-hex">#7B2FBE</span>
        <span class="swatch-role">Couleur principale. Boutons, titres, cadres.</span>
      </div>
    </div>
    <div class="swatch">
      <div class="swatch-blob" style="background:#E040FB;box-shadow:0 0 30px rgba(224,64,251,.6)">
        <span class="swatch-copy">#E040FB</span>
      </div>
      <div class="swatch-info">
        <span class="swatch-name">Rose Neon</span>
        <span class="swatch-hex">#E040FB</span>
        <span class="swatch-role">Accents chauds. Urgence, live, HOT.</span>
      </div>
    </div>
    <div class="swatch">
      <div class="swatch-blob" style="background:#00E5FF;box-shadow:0 0 30px rgba(0,229,255,.6)">
        <span class="swatch-copy">#00E5FF</span>
      </div>
      <div class="swatch-info">
        <span class="swatch-name">Cyan Neon</span>
        <span class="swatch-hex">#00E5FF</span>
        <span class="swatch-role">Prix, données, informations clés.</span>
      </div>
    </div>
    <div class="swatch">
      <div class="swatch-blob" style="background:#0D0D1A;border:1px solid rgba(255,255,255,.1)">
        <span class="swatch-copy">#0D0D1A</span>
      </div>
      <div class="swatch-info">
        <span class="swatch-name">Fond Nuit</span>
        <span class="swatch-hex">#0D0D1A</span>
        <span class="swatch-role">Fond principal de tous les visuels.</span>
      </div>
    </div>
    <div class="swatch">
      <div class="swatch-blob" style="background:#1A1A35;border:1px solid rgba(255,255,255,.1)">
        <span class="swatch-copy">#1A1A35</span>
      </div>
      <div class="swatch-info">
        <span class="swatch-name">Fond Carte</span>
        <span class="swatch-hex">#1A1A35</span>
        <span class="swatch-role">Encadrés, sections, zones texte.</span>
      </div>
    </div>
    <div class="swatch">
      <div class="swatch-blob" style="background:#FFFFFF">
        <span class="swatch-copy" style="color:#0D0D1A;background:rgba(0,0,0,.1)">#FFFFFF</span>
      </div>
      <div class="swatch-info">
        <span class="swatch-name">Blanc</span>
        <span class="swatch-hex">#FFFFFF</span>
        <span class="swatch-role">Texte principal sur fond sombre.</span>
      </div>
    </div>
  </div>

  <div class="canva-tip">
    <span class="canva-tip-icon">🎨</span>
    <div class="canva-tip-text">
      <strong>Comment ajouter dans Canva :</strong> Ouvre un design → clique sur un élément → sélectionne une couleur → en bas de la palette, clique sur <strong>« + Ajouter une couleur de la marque »</strong> → colle le code HEX. Répète pour les 6 couleurs. Elles seront disponibles dans tous tes futurs designs.
    </div>
  </div>

  <div style="margin-top:20px;">
    <p style="font-family:var(--fm);font-size:10px;color:var(--w30);letter-spacing:.08em;text-transform:uppercase;margin-bottom:14px">Dégradés — à reproduire dans Canva avec « Dégradé personnalisé »</p>
    <div class="combo-grid">
      <div class="combo-card">
        <div class="combo-preview" style="background:linear-gradient(135deg,#7B2FBE,#E040FB)">
          <span class="combo-preview-text" style="color:#fff">BILLETGAB</span>
        </div>
        <div class="combo-info">
          <div class="combo-name">Dégradé Principal</div>
          <div class="combo-desc">#7B2FBE → #E040FB · 135° · Titres, boutons CTA</div>
        </div>
      </div>
      <div class="combo-card">
        <div class="combo-preview" style="background:linear-gradient(135deg,#00E5FF,#7B2FBE)">
          <span class="combo-preview-text" style="color:#fff">5 000 XAF</span>
        </div>
        <div class="combo-info">
          <div class="combo-name">Dégradé Cyan</div>
          <div class="combo-desc">#00E5FF → #7B2FBE · 135° · Prix, chiffres</div>
        </div>
      </div>
      <div class="combo-card">
        <div class="combo-preview" style="background:linear-gradient(135deg,#2D1060,#0D0D1A,#003060)">
          <span class="combo-preview-text" style="color:rgba(255,255,255,.3)">ÉVÉNEMENT</span>
        </div>
        <div class="combo-info">
          <div class="combo-name">Fond Événement</div>
          <div class="combo-desc">#2D1060 → #0D0D1A → #003060 · Fond quand pas de photo</div>
        </div>
      </div>
    </div>
  </div>
</section>

<div class="divider"></div>

<!-- ─────── 02 · POLICES ─────── -->
<section class="sec" id="polices">
  <p class="sec-eye">02</p>
  <h2 class="sec-title">Polices</h2>
  <p class="sec-sub">Les 3 polices disponibles directement dans Canva — recherche-les dans la barre de polices.</p>

  <div class="font-grid">
    <div class="font-card">
      <div class="font-tag">Titres · Noms d’événements</div>
      <div class="font-name">Bebas Neue</div>
      <div class="font-sample-bebas">CONCERT</div>
      <div class="font-specs">
        <div class="font-spec-row"><span class="font-spec-label">Poids</span><span class="font-spec-val">Regular (le seul)</span></div>
        <div class="font-spec-row"><span class="font-spec-label">Casse</span><span class="font-spec-val">MAJUSCULES uniquement</span></div>
        <div class="font-spec-row"><span class="font-spec-label">Espacement</span><span class="font-spec-val">+50 à +100 dans Canva</span></div>
        <div class="font-spec-row"><span class="font-spec-label">Usage</span><span class="font-spec-val">Nom d’événement, slogan, H1</span></div>
      </div>
      <div class="font-canva-badge">✓ Disponible dans Canva</div>
    </div>

    <div class="font-card">
      <div class="font-tag">Corps · Descriptions · UI</div>
      <div class="font-name">Poppins</div>
      <div class="font-sample-sora" style="color:rgba(255,255,255,.7)">Réservez en ligne, vite et simplement.</div>
      <div class="font-specs">
        <div class="font-spec-row"><span class="font-spec-label">Poids</span><span class="font-spec-val">Regular · SemiBold · Bold</span></div>
        <div class="font-spec-row"><span class="font-spec-label">Casse</span><span class="font-spec-val">Normale ou Majuscules</span></div>
        <div class="font-spec-row"><span class="font-spec-label">Espacement</span><span class="font-spec-val">0 à +20 dans Canva</span></div>
        <div class="font-spec-row"><span class="font-spec-label">Usage</span><span class="font-spec-val">Descriptions, sous-titres, infos</span></div>
      </div>
      <div class="font-canva-badge">✓ Disponible dans Canva</div>
    </div>

    <div class="font-card">
      <div class="font-tag">Prix · Codes · Données</div>
      <div class="font-name">Space Mono</div>
      <div class="font-sample-mono">15 000 XAF</div>
      <div class="font-specs">
        <div class="font-spec-row"><span class="font-spec-label">Poids</span><span class="font-spec-val">Regular · Bold</span></div>
        <div class="font-spec-row"><span class="font-spec-label">Casse</span><span class="font-spec-val">Mixte</span></div>
        <div class="font-spec-row"><span class="font-spec-label">Espacement</span><span class="font-spec-val">0 par défaut</span></div>
        <div class="font-spec-row"><span class="font-spec-label">Usage</span><span class="font-spec-val">Prix, dates, codes billets</span></div>
      </div>
      <div class="font-canva-badge">✓ Disponible dans Canva</div>
    </div>
  </div>

  <div class="canva-tip" style="margin-top:20px">
    <span class="canva-tip-icon">✏️</span>
    <div class="canva-tip-text">
      <strong>Dans Canva :</strong> clique sur une zone de texte → barre d’outils → champ police → tape le nom (<em>Bebas Neue</em>, <em>Poppins</em>, <em>Space Mono</em>) → sélectionne-la. Pour l’enregistrer comme police de marque : Paramètres → Kit de marque → Polices.
    </div>
  </div>
</section>

<div class="divider"></div>

<!-- ─────── 03 · FORMATS ─────── -->
<section class="sec" id="formats">
  <p class="sec-eye">03</p>
  <h2 class="sec-title">Formats par réseau</h2>
  <p class="sec-sub">Crée un design Canva séparé pour chaque format. Dans Canva : « Créer un design » → « Dimensions personnalisées » → entre les valeurs en px.</p>

  <div class="platform-grid">

    <div class="platform-card">
      <div class="platform-icon-row">
        <div class="platform-icon" style="background:linear-gradient(135deg,#f09433,#e6683c,#dc2743,#cc2366,#bc1888)">📷</div>
        <div><div class="platform-name">Instagram</div><div class="platform-handle">@billetgab</div></div>
      </div>
      <div class="format-list">
        <div class="format-item">
          <div class="format-label">Post carré</div>
          <div class="format-dim">1080 × 1080 px</div>
          <div class="format-note">Format principal · Feed · ratio 1:1</div>
        </div>
        <div class="format-item">
          <div class="format-label">Post portrait</div>
          <div class="format-dim">1080 × 1350 px</div>
          <div class="format-note">Prend plus de place dans le feed · ratio 4:5</div>
        </div>
        <div class="format-item">
          <div class="format-label">Story / Reels</div>
          <div class="format-dim">1080 × 1920 px</div>
          <div class="format-note">Plein écran vertical · ratio 9:16</div>
        </div>
      </div>
    </div>

    <div class="platform-card">
      <div class="platform-icon-row">
        <div class="platform-icon" style="background:#1877F2">📘</div>
        <div><div class="platform-name">Facebook</div><div class="platform-handle">BilletGab</div></div>
      </div>
      <div class="format-list">
        <div class="format-item">
          <div class="format-label">Post paysage</div>
          <div class="format-dim">1200 × 630 px</div>
          <div class="format-note">Format recommandé · ratio 1.91:1</div>
        </div>
        <div class="format-item">
          <div class="format-label">Post carré</div>
          <div class="format-dim">1080 × 1080 px</div>
          <div class="format-note">Partageable · même que Instagram</div>
        </div>
        <div class="format-item">
          <div class="format-label">Story</div>
          <div class="format-dim">1080 × 1920 px</div>
          <div class="format-note">Même que Instagram Story</div>
        </div>
        <div class="format-item">
          <div class="format-label">Couverture page</div>
          <div class="format-dim">851 × 315 px</div>
          <div class="format-note">Photo de couverture de la page</div>
        </div>
      </div>
    </div>

    <div class="platform-card">
      <div class="platform-icon-row">
        <div class="platform-icon" style="background:#000">🎵</div>
        <div><div class="platform-name">TikTok</div><div class="platform-handle">@billetgab</div></div>
      </div>
      <div class="format-list">
        <div class="format-item">
          <div class="format-label">Vidéo / Photo</div>
          <div class="format-dim">1080 × 1920 px</div>
          <div class="format-note">Format unique · ratio 9:16 · même que Story</div>
        </div>
        <div class="format-item">
          <div class="format-label">Miniature</div>
          <div class="format-dim">1080 × 1920 px</div>
          <div class="format-note">Visible sur le profil · zone centrale importante</div>
        </div>
      </div>
    </div>

    <div class="platform-card">
      <div class="platform-icon-row">
        <div class="platform-icon" style="background:#0A66C2">💼</div>
        <div><div class="platform-name">LinkedIn</div><div class="platform-handle">BilletGab</div></div>
      </div>
      <div class="format-list">
        <div class="format-item">
          <div class="format-label">Post paysage</div>
          <div class="format-dim">1200 × 627 px</div>
          <div class="format-note">Format principal · ratio ~1.91:1</div>
        </div>
        <div class="format-item">
          <div class="format-label">Post portrait</div>
          <div class="format-dim">1080 × 1350 px</div>
          <div class="format-note">Occupe plus d’espace dans le feed</div>
        </div>
        <div class="format-item">
          <div class="format-label">Bannière entreprise</div>
          <div class="format-dim">1128 × 191 px</div>
          <div class="format-note">En-tête de la page entreprise</div>
        </div>
      </div>
    </div>

  </div>

  <div class="canva-tip" style="margin-top:20px">
    <span class="canva-tip-icon">💡</span>
    <div class="canva-tip-text">
      <strong>Astuce Canva :</strong> Une fois un design terminé, utilise <strong>« Redimensionner »</strong> (fonctionnalité Pro) pour adapter le même visuel à tous les formats. Sinon, duplique le design et ajuste manuellement à chaque format.
    </div>
  </div>
</section>

<div class="divider"></div>

<!-- ─────── 04 · MODÈLES VISUELS ─────── -->
<section class="sec" id="modeles">
  <p class="sec-eye">04</p>
  <h2 class="sec-title">Modèles visuels</h2>
  <p class="sec-sub">Ces maquettes illustrent la structure à reproduire dans Canva selon le type de post. La photo de l’événement remplace le fond coloré.</p>

  <div class="mockup-grid" style="grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:20px;align-items:end;">

    <div>
      <div class="mock-sq mock-bg-event" style="border:1px solid rgba(255,255,255,.08)">
        <div class="mock-overlay"></div>
        <div class="mock-content-top" style="z-index:2;position:relative">
          <div class="mock-logo" style="font-family:var(--fd);font-size:9px;letter-spacing:.18em;color:rgba(255,255,255,.4)">BILLETGAB</div>
        </div>
        <div class="mock-content">
          <div class="mock-badge"><span class="mock-badge-dot"></span>SAMEDI 23 AOÛT</div>
          <div class="mock-title">Nuit Électro<br>Libreville</div>
          <div class="mock-price">À partir de 5 000 XAF</div>
          <div class="mock-cta">Réserver →</div>
        </div>
      </div>
      <div class="mock-card-label">
        <div class="mock-name-label">Annonce événement</div>
        <div class="mock-platform-tag">Instagram 1080×1080</div>
      </div>
    </div>

    <div>
      <div class="mock-st mock-bg-event" style="border:1px solid rgba(255,255,255,.08)">
        <div class="mock-overlay"></div>
        <div class="mock-content-top" style="z-index:2;position:relative;display:flex;justify-content:space-between;align-items:center">
          <div style="font-family:var(--fd);font-size:8px;letter-spacing:.15em;color:rgba(255,255,255,.4)">BILLETGAB</div>
          <div class="mock-badge" style="margin-bottom:0;font-size:7px;padding:2px 6px"><span class="mock-badge-dot" style="width:4px;height:4px"></span>LIVE</div>
        </div>
        <div class="mock-content">
          <div class="mock-label" style="color:var(--r)">ÉVÉNEMENT</div>
          <div class="mock-title" style="font-size:18px">Nuit Électro<br>Libreville</div>
          <div class="mock-price">5 000 XAF — Cat. Standard</div>
          <div class="mock-date">Sam 23 Août · Centre-ville LBV</div>
          <div class="mock-cta" style="font-size:8px;display:block;text-align:center;margin-top:10px">billetgab.com</div>
        </div>
      </div>
      <div class="mock-card-label">
        <div class="mock-name-label">Story / TikTok</div>
        <div class="mock-platform-tag">1080×1920 · 9:16</div>
      </div>
    </div>

    <div>
      <div class="mock-pt mock-bg-promo" style="border:1px solid rgba(255,255,255,.08)">
        <div class="mock-overlay"></div>
        <div class="mock-content-top" style="z-index:2;position:relative">
          <div style="font-family:var(--fd);font-size:8px;letter-spacing:.15em;color:rgba(255,255,255,.35)">BILLETGAB</div>
        </div>
        <div class="mock-content">
          <div class="mock-label" style="font-size:7px">PROMO LIMITÉE</div>
          <div class="mock-title" style="font-size:16px">–20% sur les<br>premières places</div>
          <div class="mock-price" style="font-size:9px">Code : EARLY20</div>
          <div class="mock-cta" style="font-size:8px;margin-top:6px">Profiter de l’offre →</div>
        </div>
      </div>
      <div class="mock-card-label">
        <div class="mock-name-label">Promo portrait</div>
        <div class="mock-platform-tag">Instagram 1080×1350 · 4:5</div>
      </div>
    </div>

    <div>
      <div class="mock-ls mock-bg-event" style="border:1px solid rgba(255,255,255,.08)">
        <div style="position:absolute;inset:0;background:linear-gradient(to right,rgba(13,13,26,.95) 0%,rgba(13,13,26,.2) 60%,transparent 100%);z-index:1"></div>
        <div class="mock-ls-inner" style="position:relative;z-index:2">
          <div class="mock-ls-left">
            <div style="font-family:var(--fd);font-size:7px;letter-spacing:.15em;color:rgba(255,255,255,.35);margin-bottom:6px">BILLETGAB</div>
            <div class="mock-title" style="font-size:14px">Festival<br>Gabon 2026</div>
            <div class="mock-price" style="font-size:9px;margin-top:4px">Dès 10 000 XAF</div>
            <div class="mock-cta" style="font-size:7px;margin-top:6px;display:inline-block">Réserver →</div>
          </div>
          <div class="mock-ls-div"></div>
          <div class="mock-ls-right">
            <div class="mock-ls-stat"><div class="mock-ls-num" style="font-size:16px">3</div><div class="mock-ls-label">Jours</div></div>
            <div style="width:30px;height:1px;background:var(--w10);margin:4px 0"></div>
            <div class="mock-ls-stat"><div class="mock-ls-num" style="font-size:16px">12</div><div class="mock-ls-label">Artistes</div></div>
          </div>
        </div>
      </div>
      <div class="mock-card-label">
        <div class="mock-name-label">Post paysage</div>
        <div class="mock-platform-tag">Facebook / LinkedIn · 1200×630</div>
      </div>
    </div>

  </div>
</section>

<div class="divider"></div>

<!-- ─────── 05 · RÈGLES ─────── -->
<section class="sec" id="regles">
  <p class="sec-eye">05</p>
  <h2 class="sec-title">Règles de design</h2>
  <p class="sec-sub">À respecter pour maintenir une identité cohérente sur tous les réseaux.</p>

  <div class="rules-grid">
    <div class="rules-col do">
      <div class="rules-col-title"><span>✓</span> À faire</div>
      <div class="rule-row"><span class="rule-icon">🎨</span><span>Utiliser toujours le fond noir <strong style="color:var(--c)">#0D0D1A</strong> ou une photo sombre comme base.</span></div>
      <div class="rule-row"><span class="rule-icon">✏️</span><span>Écrire les noms d’événements en <strong>Bebas Neue, majuscules, espacées</strong>.</span></div>
      <div class="rule-row"><span class="rule-icon">💰</span><span>Afficher le prix en <strong>Space Mono, couleur cyan</strong> — c’est l’information clé.</span></div>
      <div class="rule-row"><span class="rule-icon">📐</span><span>Laisser des marges généreuses (minimum 60px sur chaque côté pour le carré).</span></div>
      <div class="rule-row"><span class="rule-icon">🌟</span><span>Mettre le logo <strong>BilletGab</strong> en haut à gauche, petit, discret.</span></div>
      <div class="rule-row"><span class="rule-icon">🔗</span><span>Inclure <strong>billetgab.com</strong> ou un lien court en bas de chaque visuel.</span></div>
      <div class="rule-row"><span class="rule-icon">📸</span><span>Si photo : assombrir avec un calque noir à 50-70% pour que le texte reste lisible.</span></div>
    </div>
    <div class="rules-col dont">
      <div class="rules-col-title"><span>✗</span> À éviter</div>
      <div class="rule-row"><span class="rule-icon">⚪</span><span>Ne jamais utiliser un fond blanc ou gris clair — ça casse l’identité de marque.</span></div>
      <div class="rule-row"><span class="rule-icon">🔡</span><span>Ne pas mélanger plusieurs polices différentes dans un même visuel.</span></div>
      <div class="rule-row"><span class="rule-icon">🌈</span><span>Ne pas utiliser des couleurs qui ne sont pas dans la palette (rose bonbon, orange, jaune…).</span></div>
      <div class="rule-row"><span class="rule-icon">📝</span><span>Ne pas surcharger : maximum 2-3 informations par visuel (événement, prix, date).</span></div>
      <div class="rule-row"><span class="rule-icon">🔤</span><span>Ne pas écrire Bebas Neue en minuscules — cette police est conçue pour les majuscules.</span></div>
      <div class="rule-row"><span class="rule-icon">📵</span><span>Ne pas recadrer les visuels autrement qu’aux formats prévus — les proportions doivent être respectées.</span></div>
      <div class="rule-row"><span class="rule-icon">💧</span><span>Ne pas utiliser de watermarks ou filtres Instagram sur les visuels de marque.</span></div>
    </div>
  </div>
</section>

<div class="divider"></div>

<!-- ─────── 06 · RECAP CANVA ─────── -->
<section class="sec" id="recap">
  <p class="sec-eye">06</p>
  <h2 class="sec-title">Récap Canva</h2>
  <p class="sec-sub">Tout ce qu’il faut configurer dans ton kit de marque Canva une seule fois.</p>

  <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px">

    <div style="background:var(--card);border:1px solid var(--w10);border-radius:20px;padding:22px 24px">
      <div style="font-family:var(--fm);font-size:10px;color:var(--v2);letter-spacing:.08em;text-transform:uppercase;margin-bottom:16px">🎨 Couleurs de marque</div>
      <div style="display:flex;flex-direction:column;gap:8px">
        <div style="display:flex;align-items:center;gap:10px"><div style="width:32px;height:32px;border-radius:8px;background:#7B2FBE;flex-shrink:0"></div><div><div style="font-size:12px;font-weight:600;color:var(--w70)">Violet Neon</div><div style="font-family:var(--fm);font-size:11px;color:var(--c)">#7B2FBE</div></div></div>
        <div style="display:flex;align-items:center;gap:10px"><div style="width:32px;height:32px;border-radius:8px;background:#E040FB;flex-shrink:0"></div><div><div style="font-size:12px;font-weight:600;color:var(--w70)">Rose Neon</div><div style="font-family:var(--fm);font-size:11px;color:var(--c)">#E040FB</div></div></div>
        <div style="display:flex;align-items:center;gap:10px"><div style="width:32px;height:32px;border-radius:8px;background:#00E5FF;flex-shrink:0"></div><div><div style="font-size:12px;font-weight:600;color:var(--w70)">Cyan Neon</div><div style="font-family:var(--fm);font-size:11px;color:var(--c)">#00E5FF</div></div></div>
        <div style="display:flex;align-items:center;gap:10px"><div style="width:32px;height:32px;border-radius:8px;background:#0D0D1A;border:1px solid rgba(255,255,255,.15);flex-shrink:0"></div><div><div style="font-size:12px;font-weight:600;color:var(--w70)">Fond Nuit</div><div style="font-family:var(--fm);font-size:11px;color:var(--c)">#0D0D1A</div></div></div>
        <div style="display:flex;align-items:center;gap:10px"><div style="width:32px;height:32px;border-radius:8px;background:#1A1A35;border:1px solid rgba(255,255,255,.15);flex-shrink:0"></div><div><div style="font-size:12px;font-weight:600;color:var(--w70)">Fond Carte</div><div style="font-family:var(--fm);font-size:11px;color:var(--c)">#1A1A35</div></div></div>
        <div style="display:flex;align-items:center;gap:10px"><div style="width:32px;height:32px;border-radius:8px;background:#FFFFFF;flex-shrink:0"></div><div><div style="font-size:12px;font-weight:600;color:var(--w70)">Blanc</div><div style="font-family:var(--fm);font-size:11px;color:var(--c)">#FFFFFF</div></div></div>
      </div>
    </div>

    <div style="background:var(--card);border:1px solid var(--w10);border-radius:20px;padding:22px 24px">
      <div style="font-family:var(--fm);font-size:10px;color:var(--v2);letter-spacing:.08em;text-transform:uppercase;margin-bottom:16px">✏️ Polices de marque</div>
      <div style="display:flex;flex-direction:column;gap:14px">
        <div style="padding:12px;background:rgba(255,255,255,.03);border-radius:10px;border:1px solid var(--w05)"><div style="font-family:var(--fd);font-size:24px;letter-spacing:.06em;text-transform:uppercase;background:var(--gn);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;margin-bottom:4px">Bebas Neue</div><div style="font-size:11px;color:var(--w30)">Titres · Majuscules · Espacé</div></div>
        <div style="padding:12px;background:rgba(255,255,255,.03);border-radius:10px;border:1px solid var(--w05)"><div style="font-size:17px;font-weight:600;color:var(--w70);margin-bottom:4px">Poppins SemiBold</div><div style="font-size:11px;color:var(--w30)">Corps · Descriptions · Infos</div></div>
        <div style="padding:12px;background:rgba(255,255,255,.03);border-radius:10px;border:1px solid var(--w05)"><div style="font-family:var(--fm);font-size:16px;font-weight:700;color:var(--c);margin-bottom:4px">Space Mono</div><div style="font-size:11px;color:var(--w30)">Prix · Codes · Chiffres</div></div>
      </div>
    </div>

    <div style="background:var(--card);border:1px solid var(--w10);border-radius:20px;padding:22px 24px">
      <div style="font-family:var(--fm);font-size:10px;color:var(--v2);letter-spacing:.08em;text-transform:uppercase;margin-bottom:16px">📐 Formats à créer</div>
      <div style="display:flex;flex-direction:column;gap:6px">
        <div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--w05);font-size:12px"><span style="color:var(--w70)">Post carré</span><span style="font-family:var(--fm);color:var(--c);font-size:11px">1080 × 1080</span></div>
        <div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--w05);font-size:12px"><span style="color:var(--w70)">Post portrait 4:5</span><span style="font-family:var(--fm);color:var(--c);font-size:11px">1080 × 1350</span></div>
        <div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--w05);font-size:12px"><span style="color:var(--w70)">Story / Reels / TikTok</span><span style="font-family:var(--fm);color:var(--c);font-size:11px">1080 × 1920</span></div>
        <div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--w05);font-size:12px"><span style="color:var(--w70)">Facebook / LinkedIn</span><span style="font-family:var(--fm);color:var(--c);font-size:11px">1200 × 630</span></div>
        <div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--w05);font-size:12px"><span style="color:var(--w70)">Couverture Facebook</span><span style="font-family:var(--fm);color:var(--c);font-size:11px">851 × 315</span></div>
        <div style="display:flex;justify-content:space-between;padding:7px 0;font-size:12px"><span style="color:var(--w70)">Bannière LinkedIn</span><span style="font-family:var(--fm);color:var(--c);font-size:11px">1128 × 191</span></div>
      </div>
    </div>

  </div>
</section>

<!-- ── FOOTER ── -->
<footer class="footer">
  <div class="footer-brand">BilletGab</div>
  <div class="footer-meta">Guide Canva Réseaux Sociaux · v1.5<br>Usage interne · Gabon · Août 2026</div>
</footer>

</div>
`;

function CharteGraphique() {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CHARTE_CSS }} />
      <div id="charte-gfx" dangerouslySetInnerHTML={{ __html: CHARTE_HTML }} />
    </>
  );
}

export default function AdminBackoffice() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [tab, setTab] = useState<TabType>('dashboard');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };
  const [calMonth, setCalMonth] = useState(() => new Date(2026, 7, 1));
  const [calMode, setCalMode] = useState<'standard' | 'event'>('standard');
  const [calEvents, setCalEvents] = useState<Array<{ id: string; name: string; date: string }>>([]);
  const [calSelectedDay, setCalSelectedDay] = useState<string | null>(null);
  const [calShowAdd, setCalShowAdd] = useState(false);
  const [calNewEvent, setCalNewEvent] = useState({ name: '', date: '' });
  type StrategyMonth = { month: string; label: string; theme: string; formats: string[]; pillar: string };
  type WeekPost = { date: string; day: string; platform: string; type: string; angle: string; text: string };
  const [comStrategy, setComStrategy] = useState<StrategyMonth[] | null>(null);
  const [comStrategyLoading, setComStrategyLoading] = useState(false);
  const [comWeekPlan, setComWeekPlan] = useState<WeekPost[] | null>(null);
  const [comWeekPlanLoading, setComWeekPlanLoading] = useState(false);
  const [comWeekContext, setComWeekContext] = useState('');
  const [comWeekStart, setComWeekStart] = useState<string>(() => {
    const d = new Date();
    const diff = d.getDay() === 0 ? -6 : 1 - d.getDay();
    d.setDate(d.getDate() + diff);
    return d.toISOString().slice(0, 10);
  });
  const [comCopiedId, setComCopiedId] = useState<string | null>(null);
  const [dashPeriod, setDashPeriod] = useState<'week' | 'month' | 'year' | 'all'>('month');

  // Onglet retraits
  const [orgSearch,    setOrgSearch]    = useState('');
  const [expandedOrg,  setExpandedOrg]  = useState<string | null>(null);
  const [journalPage,  setJournalPage]  = useState(1);

  // Actions en masse — Users
  const [selectedUserIds, setSelectedUserIds] = useState<Set<string>>(new Set());
  const [expandedUserId,  setExpandedUserId]  = useState<string | null>(null);

  // Actions en masse — Remboursements commandes
  const [selectedRefundIds, setSelectedRefundIds] = useState<Set<string>>(new Set());

  // Actions en masse — Remboursements billets
  const [selectedTicketRefundIds, setSelectedTicketRefundIds] = useState<Set<string>>(new Set());

  const [rejectTarget, setRejectTarget] = useState<{ id: string; title: string } | null>(null);
  const [revisionTarget, setRevisionTarget] = useState<{ id: string; title: string } | null>(null);
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [scannerForm, setScannerForm] = useState({ firstName: '', lastName: '', phone: '', password: '', confirmPassword: '', eventIds: [] as string[] });
  const [showScannerForm, setShowScannerForm] = useState(false);
  const [showScannerPassword, setShowScannerPassword] = useState(false);
  const [showScannerConfirmPassword, setShowScannerConfirmPassword] = useState(false);
  const [createdScannerCreds, setCreatedScannerCreds] = useState<{ phone: string; password: string } | null>(null);
  const [editingScanner, setEditingScanner] = useState<ScannerRow | null>(null);

  const [agentForm, setAgentForm] = useState({ firstName: '', eventIds: [] as string[] });
  const [showAgentForm, setShowAgentForm] = useState(false);
  const [createdAgentCode, setCreatedAgentCode] = useState<string | null>(null);
  const [copiedAgentCode, setCopiedAgentCode] = useState(false);
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [selectedAgentName, setSelectedAgentName] = useState<string>('');
  const [posReportOrganizerId, setPosReportOrganizerId] = useState<string>('');
  const [editingCommission, setEditingCommission] = useState<{ id: string; value: string } | null>(null);
  const [reportEventId, setReportEventId] = useState<string | null>(null);
  const [deleteEventTarget, setDeleteEventTarget] = useState<{ id: string; title: string } | null>(null);
  const [qrDownloading, setQrDownloading] = useState<string | null>(null);
  const qc = useQueryClient();

  const downloadEventQR = async (eventId: string, title: string) => {
    setQrDownloading(eventId);
    try {
      const eventUrl = `https://billetgab.com/events/${eventId}`;
      const { data: blob } = await api.get(`/utils/qr?url=${encodeURIComponent(eventUrl)}`, { responseType: 'blob' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([blob], { type: 'image/png' }));
      link.download = `qr-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.png`;
      link.click();
      URL.revokeObjectURL(link.href);
    } catch {
      toast.error('Erreur téléchargement QR code');
    } finally {
      setQrDownloading(null);
    }
  };

  const { data: dashboard, isLoading: dashLoading } = useQuery(
    ['admin-dashboard', dashPeriod],
    async () => {
      const { data } = await api.get(`/admin/dashboard?period=${dashPeriod}`);
      return data.data;
    },
    { enabled: tab === 'dashboard', staleTime: 60_000 }
  );

  const [eventsStatsSearch, setEventsStatsSearch] = useState('');
  const [eventsStatsStatus, setEventsStatsStatus] = useState('');
  const [eventsStatsSortKey, setEventsStatsSortKey] = useState<'eventDate' | 'volume' | 'commission' | 'totalSold' | 'cashCommission'>('eventDate');
  const [eventsStatsSortDir, setEventsStatsSortDir] = useState<'asc' | 'desc'>('desc');

  const { data: eventsStatsData, isLoading: eventsStatsLoading } = useQuery(
    ['admin-events-stats', eventsStatsStatus],
    async () => {
      const params = new URLSearchParams();
      if (eventsStatsStatus) params.set('status', eventsStatsStatus);
      const { data } = await api.get(`/admin/events/stats?${params}`);
      return data.data as Array<{
        id: string; title: string; eventDate: string; status: string;
        organizerName: string; ordersCount: number; totalSold: number;
        totalCapacity: number; volume: number; commission: number;
        cashOrderCount: number; cashAmount: number; cashCommission: number;
      }>;
    },
    { enabled: tab === 'dashboard', staleTime: 60_000 }
  );

  const { data: eventsData, isLoading: eventsLoading } = useQuery('admin-events', async () => {
    const { data } = await api.get('/admin/events?status=PENDING_REVIEW');
    return data.data;
  }, { enabled: tab === 'events' });

  const { data: approvedEventsData, isLoading: approvedEventsLoading } = useQuery('admin-events-approved', async () => {
    const { data } = await api.get('/admin/events?status=APPROVED');
    return data.data;
  }, { enabled: tab === 'events' || tab === 'vitrine', staleTime: 0 });

  const { data: pendingChangesData, isLoading: pendingChangesLoading } = useQuery('admin-events-pending-changes', async () => {
    const { data } = await api.get('/admin/events?pendingStatus=PENDING');
    return data.data;
  }, { enabled: tab === 'events', staleTime: 0 });

  const { data: completedEventsData, isLoading: completedEventsLoading } = useQuery('admin-events-completed', async () => {
    const { data } = await api.get('/admin/events?status=COMPLETED&limit=50');
    return data.data;
  }, { enabled: tab === 'events' || tab === 'vitrine', staleTime: 0 });

  const approveEventChanges = useMutation(
    async (eventId: string) => { await api.patch(`/admin/events/${eventId}/approve-changes`); },
    {
      onSuccess: () => {
        qc.invalidateQueries('admin-events-pending-changes');
        qc.invalidateQueries('admin-dashboard'); qc.invalidateQueries('admin-counts');
        toast.success('Modifications approuvées et appliquées');
      },
      onError: () => { toast.error('Erreur lors de l\'approbation'); },
    }
  );

  const rejectEventChanges = useMutation(
    async ({ eventId, adminNote }: { eventId: string; adminNote?: string }) => {
      await api.patch(`/admin/events/${eventId}/reject-changes`, { adminNote });
    },
    {
      onSuccess: () => {
        qc.invalidateQueries('admin-events-pending-changes');
        qc.invalidateQueries('admin-counts');
        toast.success('Modifications refusées');
      },
      onError: () => { toast.error('Erreur lors du refus'); },
    }
  );

  const [rejectChangesTarget, setRejectChangesTarget] = useState<{ id: string; title: string } | null>(null);
  const [previewEvent, setPreviewEvent] = useState<PreviewEventData | null>(null);

  const { data: payoutsData, isLoading: payoutsLoading, refetch: refetchPayouts } = useQuery(
    'admin-payouts',
    async () => {
      const { data } = await api.get('/admin/payouts');
      return data.data as AdminPayoutOrganizer[];
    },
    { enabled: tab === 'retraits', staleTime: 0 }
  );

  // ── Bénéfices plateforme (distincts des versements organisateurs ci-dessus) ──
  const { data: platformBalanceData } = useQuery(
    'admin-platform-balance',
    async () => {
      const { data } = await api.get('/admin/platform-balance');
      return data.data as {
        totalEarned: number; totalWithdrawn: number; available: number; cashEarned: number;
        byOperator: Record<'AIRTEL_MONEY' | 'MOOV_MONEY', { earned: number; withdrawn: number; available: number }>;
        poolCoverage: {
          airtel: { totalDue: number; poolBalance: number; coverage: number; organizerDue: number };
          moov: { totalDue: number; poolBalance: number; coverage: number; organizerDue: number };
          updatedAt: string | null;
        };
      };
    },
    { enabled: tab === 'retraits', staleTime: 0 }
  );

  const [editingPoolBalance, setEditingPoolBalance] = useState(false);
  const [poolBalanceForm, setPoolBalanceForm] = useState({ airtelPoolBalance: '', moovPoolBalance: '' });

  const updatePoolBalance = useMutation(
    async () => {
      await api.patch('/admin/settings', {
        airtelPoolBalance: Number(poolBalanceForm.airtelPoolBalance),
        moovPoolBalance: Number(poolBalanceForm.moovPoolBalance),
      });
    },
    {
      onSuccess: () => {
        toast.success('Solde du pool mis à jour');
        qc.invalidateQueries('admin-platform-balance');
        setEditingPoolBalance(false);
      },
      onError: () => { toast.error('Erreur lors de la mise à jour'); },
    }
  );

  const { data: platformWithdrawalsData, isLoading: platformWithdrawalsLoading } = useQuery(
    'admin-platform-withdrawals',
    async () => {
      const { data } = await api.get('/admin/platform-withdrawals');
      return data.data as Array<{
        id: string; amountSent: number; mobileMoney: string; operator: string;
        transactionRef: string | null; noteAdmin: string | null; processedAt: string;
        processedByUser: { firstName: string; lastName: string } | null;
      }>;
    },
    { enabled: tab === 'retraits', staleTime: 0 }
  );

  const [showPlatformWithdrawForm, setShowPlatformWithdrawForm] = useState(false);
  const [platformWithdrawForm, setPlatformWithdrawForm] = useState({
    amountSent: '', mobileMoney: '', operator: 'AIRTEL_MONEY', noteAdmin: '',
  });

  const createPlatformWithdrawal = useMutation(
    async () => {
      const { data } = await api.post('/admin/platform-withdrawals', {
        amountSent: Number(platformWithdrawForm.amountSent),
        mobileMoney: platformWithdrawForm.mobileMoney,
        operator: platformWithdrawForm.operator,
        noteAdmin: platformWithdrawForm.noteAdmin || undefined,
      });
      return data as { message: string };
    },
    {
      onSuccess: (data) => {
        toast.success(data.message ?? 'Argent envoyé');
        qc.invalidateQueries('admin-platform-balance');
        qc.invalidateQueries('admin-platform-withdrawals');
        setPlatformWithdrawForm({ amountSent: '', mobileMoney: '', operator: 'AIRTEL_MONEY', noteAdmin: '' });
        setShowPlatformWithdrawForm(false);
      },
      onError: (err: unknown) => {
        const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
        toast.error(msg ?? 'Erreur lors de l\'envoi');
      },
    }
  );

  const updateOrgTier = useMutation(
    async ({ organizerId, ...flags }: { organizerId: string; isApproved?: boolean; isCertified?: boolean; isPremium?: boolean }) => {
      const { data } = await api.patch(`/admin/organizers/${organizerId}/tier`, flags);
      return data;
    },
    {
      onSuccess: (data) => {
        refetchPayouts();
        toast.success(data.message ?? 'Tier mis à jour');
      },
      onError: () => { toast.error('Erreur lors de la mise à jour du tier'); },
    }
  );

  const { data: usersData, isLoading: usersLoading } = useQuery(
    ['admin-users', userRoleFilter],
    async () => {
      const { data } = await api.get(`/admin/users${userRoleFilter ? `?role=${userRoleFilter}` : ''}`);
      return data.data;
    },
    { enabled: tab === 'users' }
  );

  const updateStatus = useMutation(
    async ({ id, status, reason, adminNote }: { id: string; status: string; reason?: string; adminNote?: string }) => {
      await api.patch(`/admin/events/${id}/status`, { status, rejectionReason: reason, adminNote });
    },
    {
      onSuccess: () => { qc.invalidateQueries('admin-events'); qc.invalidateQueries('admin-events-approved'); qc.invalidateQueries('admin-events-completed'); qc.invalidateQueries('admin-vitrine'); qc.invalidateQueries('admin-dashboard'); qc.invalidateQueries('admin-counts'); toast.success('Statut mis à jour'); },
      onError: () => { toast.error('Erreur lors de la mise à jour'); },
    }
  );

  // Pour les événements approuvés avant l'ajout de l'envoi automatique du QR
  // flyer, ou si l'organisateur ne retrouve pas le premier email.
  const resendQrFlyer = useMutation(
    async (id: string) => { await api.post(`/admin/events/${id}/resend-qr-flyer`); },
    {
      onSuccess: () => { toast.success('QR flyer renvoyé par email à l\'organisateur'); },
      onError: () => { toast.error('Erreur lors de l\'envoi du QR flyer'); },
    }
  );

  const toggleUser = useMutation(
    async ({ id, isActive }: { id: string; isActive: boolean }) => {
      await api.patch(`/admin/users/${id}`, { isActive });
    },
    {
      onSuccess: () => { qc.invalidateQueries(['admin-users', userRoleFilter]); toast.success('Utilisateur mis à jour'); },
      onError: () => { toast.error('Erreur'); },
    }
  );

  const approveOrganizer = useMutation(
    async ({ organizerId, isApproved, skipKycCheck }: { organizerId: string; isApproved: boolean; skipKycCheck?: boolean }) => {
      await api.patch(`/admin/organizers/${organizerId}/approve`, { isApproved, skipKycCheck });
    },
    {
      onSuccess: () => { qc.invalidateQueries(['admin-users', userRoleFilter]); qc.invalidateQueries('admin-payouts'); toast.success('Statut organisateur mis à jour'); },
      onError: (err: unknown) => {
        const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
        toast.error(msg || 'Erreur lors de la mise à jour');
      },
    }
  );

  const certifyOrganizer = useMutation(
    async ({ organizerId, isCertified }: { organizerId: string; isCertified: boolean }) => {
      await api.patch(`/admin/organizers/${organizerId}/certify`, { isCertified });
    },
    {
      onSuccess: (_, { isCertified }) => { qc.invalidateQueries(['admin-users', userRoleFilter]); toast.success(isCertified ? 'Organisateur certifié' : 'Certification retirée'); },
      onError: () => { toast.error('Erreur'); },
    }
  );

  const certifyEvent = useMutation(
    async ({ eventId, isCertified }: { eventId: string; isCertified: boolean }) => {
      await api.patch(`/admin/events/${eventId}/certify`, { isCertified });
    },
    {
      onSuccess: (_, { isCertified }) => { qc.invalidateQueries('admin-events'); toast.success(isCertified ? 'Événement certifié' : 'Certification retirée'); },
      onError: () => { toast.error('Erreur'); },
    }
  );

  const { data: vitrineData, isLoading: vitrineLoading } = useQuery('admin-vitrine', async () => {
    const { data } = await api.get('/admin/events?status=PUBLISHED&limit=50');
    return data.data;
  }, { enabled: tab === 'vitrine' });

  const updateFlags = useMutation(
    async ({ id, isFeatured, isHot, promoEnabled, operatorFeeMode }: { id: string; isFeatured?: boolean; isHot?: boolean; promoEnabled?: boolean; operatorFeeMode?: 'ABSORB' | 'TRANSPARENT' }) => {
      await api.patch(`/admin/events/${id}/flags`, { isFeatured, isHot, promoEnabled, operatorFeeMode });
    },
    {
      onSuccess: () => { qc.invalidateQueries('admin-vitrine'); toast.success('Mise en avant mise à jour'); },
      onError: () => { toast.error('Erreur'); },
    }
  );

  const cancelEvent = useMutation(
    async (id: string) => {
      await api.patch(`/admin/events/${id}/status`, { status: 'CANCELLED' });
    },
    {
      onSuccess: () => { qc.invalidateQueries('admin-vitrine'); qc.invalidateQueries('admin-dashboard'); qc.invalidateQueries('admin-counts'); toast.success('Événement retiré de la vitrine'); },
      onError: () => { toast.error('Erreur'); },
    }
  );

  const { data: scannersData, isLoading: scannersLoading } = useQuery('admin-scanners', async () => {
    const { data } = await api.get('/admin/scanners');
    return data.data as ScannerRow[];
  });

  const { data: publishedEventsData } = useQuery('admin-published-events', async () => {
    const { data } = await api.get('/admin/events?limit=200');
    return data.data?.events ?? [];
  });

  type CalendarPostDB = { id: string; date: string; platform: string; type: string; angle: string | null; text: string; published: boolean };
  const calMonthKey = `${calMonth.getFullYear()}-${String(calMonth.getMonth() + 1).padStart(2, '0')}`;
  const { data: savedCalPosts = [], refetch: refetchCalPosts } = useQuery<CalendarPostDB[]>(
    ['calendar-posts', calMonthKey],
    async () => {
      const yr = calMonth.getFullYear();
      const mo = String(calMonth.getMonth() + 1).padStart(2, '0');
      const { data } = await api.get(`/admin/communication/calendar-posts?from=${yr}-${mo}-01&to=${yr}-${mo}-31`);
      return data.data;
    },
    { enabled: tab === 'communication', staleTime: 30000 }
  );

  const savePostsBatchMutation = useMutation(
    async (posts: Array<{ date: string; platform: string; type: string; angle?: string; text: string }>) => {
      await api.post('/admin/communication/calendar-posts/batch', { posts });
    },
    { onSuccess: () => { refetchCalPosts(); setComWeekPlan(null); toast.success('Semaine sauvegardée dans le calendrier'); }, onError: () => { toast.error('Erreur lors de la sauvegarde'); } }
  );

  const deleteCalPostMutation = useMutation(
    async (id: string) => { await api.delete(`/admin/communication/calendar-posts/${id}`); },
    { onSuccess: () => { refetchCalPosts(); toast.success('Post supprimé'); } }
  );

  const updateScannerMutation = useMutation(
    async ({ id, payload }: { id: string; payload: Record<string, unknown> }) => {
      await api.patch(`/admin/scanners/${id}`, payload);
    },
    {
      onSuccess: () => {
        qc.invalidateQueries('admin-scanners');
        setEditingScanner(null);
        toast.success('Scanner mis à jour');
      },
      onError: (err: unknown) => {
        const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
        toast.error(msg || 'Erreur');
      },
    }
  );

  const toggleScannerMutation = useMutation(
    async ({ id, isActive }: { id: string; isActive: boolean }) => {
      await api.patch(`/admin/scanners/${id}`, { isActive });
    },
    {
      onSuccess: () => { qc.invalidateQueries('admin-scanners'); toast.success('Statut mis à jour'); },
      onError: () => { toast.error('Erreur'); },
    }
  );

  const createScanner = useMutation(
    async (payload: typeof scannerForm) => {
      const { confirmPassword: _cp, ...body } = payload;
      const { data } = await api.post('/admin/scanners/create-account', { ...body, eventIds: body.eventIds });
      return data.data;
    },
    {
      onSuccess: (result) => {
        qc.invalidateQueries('admin-scanners');
        if (result.isNew) {
          setCreatedScannerCreds({ phone: scannerForm.phone, password: scannerForm.password });
        } else {
          toast.success('Scanner assigné à l\'événement');
        }
        setScannerForm({ firstName: '', lastName: '', phone: '', password: '', confirmPassword: '', eventIds: [] });
        setShowScannerForm(false);
      },
      onError: (err: unknown) => {
        const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
        toast.error(msg || 'Erreur lors de la création');
      },
    }
  );

  type AgentSalesSummary = {
    CASH: { count: number; totalAmount: number };
    AIRTEL_MONEY: { count: number; totalAmount: number };
    MOOV_MONEY: { count: number; totalAmount: number };
    totalCount: number; totalAmount: number;
  };

  const { data: agentsData, isLoading: agentsLoading } = useQuery(
    'admin-agents',
    async () => {
      const { data } = await api.get('/admin/agents');
      return data.data as {
        id: string; firstName: string; lastName: string; phone: string | null;
        isActive: boolean; scannerPassword: string | null; accessCode: string | null; createdAt: string;
        agentAssignments: { id: string; event: { id: string; title: string; eventDate: string; status: string; organizer: { id: string; companyName: string } | null } }[];
        _count: { agentOrders: number };
        sales: AgentSalesSummary;
      }[];
    },
    { enabled: tab === 'agents' }
  );

  // Organisateurs distincts trouvés parmi les agents chargés — sert de filtre pour le rapport plateforme
  const posReportOrganizers = (() => {
    const map = new Map<string, string>();
    for (const a of agentsData ?? []) {
      for (const asg of a.agentAssignments) {
        if (asg.event.organizer) map.set(asg.event.organizer.id, asg.event.organizer.companyName);
      }
    }
    return Array.from(map, ([id, companyName]) => ({ id, companyName })).sort((x, y) => x.companyName.localeCompare(y.companyName));
  })();

  const { data: posReport } = useQuery(
    ['admin-pos-report', posReportOrganizerId],
    async () => {
      const { data } = await api.get('/admin/pos-report', { params: posReportOrganizerId ? { organizerId: posReportOrganizerId } : {} });
      return data.data as {
        breakdown: {
          CASH: { count: number; totalAmount: number };
          AIRTEL_MONEY: { count: number; totalAmount: number };
          MOOV_MONEY: { count: number; totalAmount: number };
        };
        totalCount: number;
        totalAmount: number;
      };
    },
    { enabled: tab === 'agents' }
  );

  type AgentOrder = {
    id: string; buyerName: string; totalAmount: number; organizerAmount: number;
    serviceFee: number; createdAt: string;
    event: { title: string };
    orderItems: { quantity: number; unitPrice: number; category: { name: string } }[];
    payments: { provider: string }[];
  };

  const { data: agentOrdersData, isLoading: agentOrdersLoading } = useQuery<AgentOrder[]>(
    ['admin-agent-orders', selectedAgentId],
    async () => {
      const { data } = await api.get(`/admin/agents/${selectedAgentId}/orders`);
      return data.data;
    },
    { enabled: !!selectedAgentId }
  );

  const createAgent = useMutation(
    async (payload: typeof agentForm) => {
      const { data } = await api.post('/admin/agents/create-account', payload);
      return data.data;
    },
    {
      onSuccess: (result) => {
        qc.invalidateQueries('admin-agents');
        setCreatedAgentCode(result.agent?.accessCode ?? null);
        setAgentForm({ firstName: '', eventIds: [] });
        setShowAgentForm(false);
      },
      onError: (err: unknown) => {
        const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
        toast.error(msg || 'Erreur lors de la création');
      },
    }
  );

  const toggleAgentMutation = useMutation(
    ({ id, isActive }: { id: string; isActive: boolean }) =>
      api.patch(`/admin/users/${id}`, { isActive }),
    {
      onSuccess: () => { qc.invalidateQueries('admin-agents'); },
      onError: () => { toast.error('Erreur lors de la mise à jour'); },
    }
  );

  const removeAgentEventMutation = useMutation(
    ({ agentId, eventId }: { agentId: string; eventId: string }) =>
      api.delete(`/admin/agents/${agentId}/events/${eventId}`),
    {
      onSuccess: () => {
        qc.invalidateQueries('admin-agents');
        toast.success('Agent retiré de l\'événement');
      },
      onError: () => { toast.error('Erreur lors de la mise à jour'); },
    }
  );

  const regenerateAgentCodeMutation = useMutation(
    (agentId: string) => api.patch(`/admin/agents/${agentId}/regenerate-code`).then((r) => r.data.data),
    {
      onSuccess: (data) => {
        qc.invalidateQueries('admin-agents');
        setCreatedAgentCode(data.accessCode);
        toast.success('Code régénéré — l\'ancien code ne fonctionne plus');
      },
      onError: () => { toast.error('Erreur lors de la régénération'); },
    }
  );

  const { data: refundsData, isLoading: refundsLoading } = useQuery(
    'admin-refunds',
    () => api.get('/admin/refunds').then((r) => r.data.data),
    { enabled: tab === 'refunds', staleTime: 0 }
  );

  const { data: ticketRefundsData, isLoading: ticketRefundsLoading } = useQuery(
    'admin-ticket-refunds',
    () => api.get('/admin/ticket-refunds').then((r) => r.data.data),
    { enabled: tab === 'refunds', staleTime: 0 }
  );

  const processTicketRefundMutation = useMutation(
    ({ ticketId, action, adminNote }: { ticketId: string; action: 'approve' | 'reject'; adminNote?: string }) =>
      api.patch(`/admin/ticket-refunds/${ticketId}`, { action, adminNote }).then((r) => r.data),
    {
      onSuccess: (_d, vars) => {
        toast.success(vars.action === 'approve' ? 'Remboursement approuvé' : 'Demande rejetée');
        qc.invalidateQueries('admin-ticket-refunds');
      },
      onError: () => { toast.error('Erreur lors du traitement'); },
    }
  );

  const [auditPage, setAuditPage] = useState(1);
  const [auditActionFilter, setAuditActionFilter] = useState('');
  const [auditEntityFilter, setAuditEntityFilter] = useState('');
  const { data: auditData, isLoading: auditLoading } = useQuery(
    ['admin-audit', auditPage, auditActionFilter, auditEntityFilter],
    () => {
      const params = new URLSearchParams({ page: String(auditPage), limit: '50' });
      if (auditActionFilter) params.set('action', auditActionFilter);
      if (auditEntityFilter) params.set('entity', auditEntityFilter);
      return api.get(`/admin/audit-logs?${params.toString()}`).then((r) => r.data.data as { logs: AuditLogEntry[]; total: number });
    },
    { enabled: tab === 'audit', staleTime: 0, keepPreviousData: true }
  );

  const { data: platformConfig, isLoading: configLoading } = useQuery(
    'admin-platform-config',
    () => api.get('/admin/settings').then((r) => r.data.data as {
      freeTicketFee: number; updatedAt: string;
      airtelPayinRate?: number; moovPayinRate?: number;
      airtelPayoutRate?: number; moovPayoutRate?: number;
    }),
    { enabled: tab === 'settings', staleTime: 0 }
  );
  const [freeTicketFeeInput, setFreeTicketFeeInput] = useState('');
  const [rateInputs, setRateInputs] = useState({ airtelPayinRate: '', moovPayinRate: '', airtelPayoutRate: '', moovPayoutRate: '' });
  const [siteQrObjectUrl, setSiteQrObjectUrl] = useState<string | null>(null);

  useEffect(() => {
    if (tab !== 'settings' || siteQrObjectUrl) return;
    let objectUrl: string | null = null;
    api.get(`/utils/qr?url=${encodeURIComponent('https://billetgab.com')}`, { responseType: 'blob' })
      .then(({ data }) => {
        objectUrl = URL.createObjectURL(new Blob([data], { type: 'image/png' }));
        setSiteQrObjectUrl(objectUrl);
      })
      .catch(() => {});
    return () => { if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [tab, siteQrObjectUrl]);

  const updateConfigMutation = useMutation(
    (payload: Record<string, number>) => api.patch('/admin/settings', payload).then((r) => r.data),
    {
      onSuccess: () => {
        toast.success('Configuration mise à jour');
        qc.invalidateQueries('admin-platform-config');
        setFreeTicketFeeInput('');
        setRateInputs({ airtelPayinRate: '', moovPayinRate: '', airtelPayoutRate: '', moovPayoutRate: '' });
      },
      onError: (err: { response?: { data?: { message?: string } } }) => {
        toast.error(err?.response?.data?.message || 'Erreur lors de la mise à jour');
      },
    }
  );

  const anonymizeUserMutation = useMutation(
    (userId: string) => api.delete(`/admin/users/${userId}`).then((r) => r.data),
    {
      onSuccess: () => {
        toast.success('Données personnelles anonymisées');
        qc.invalidateQueries('admin-users');
      },
      onError: () => { toast.error('Erreur lors de l\'anonymisation'); },
    }
  );

  const processRefund = useMutation(
    ({ orderId, action, adminNote }: { orderId: string; action: 'approve' | 'reject'; adminNote?: string }) =>
      api.patch(`/admin/refunds/${orderId}`, { action, adminNote }).then((r) => r.data),
    {
      onSuccess: (_d, vars) => {
        toast.success(vars.action === 'approve' ? 'Remboursement approuvé' : 'Demande rejetée');
        qc.invalidateQueries('admin-refunds');
      },
      onError: () => { toast.error('Erreur lors du traitement'); },
    }
  );

  const bulkToggleUsersMutation = useMutation(
    async ({ action, ids }: { action: 'activate' | 'deactivate'; ids: string[] }) => {
      const { data } = await api.post('/admin/users/bulk', { action, ids });
      return data;
    },
    {
      onSuccess: (data) => {
        qc.invalidateQueries(['admin-users', userRoleFilter]);
        setSelectedUserIds(new Set());
        toast.success(data.message);
      },
      onError: () => { toast.error('Erreur lors de l\'action en masse'); },
    }
  );

  const bulkRefundsMutation = useMutation(
    async ({ action, ids, adminNote }: { action: 'approve' | 'reject'; ids: string[]; adminNote?: string }) => {
      const { data } = await api.post('/admin/refunds/bulk', { action, ids, adminNote });
      return data;
    },
    {
      onSuccess: (data) => {
        qc.invalidateQueries('admin-refunds');
        setSelectedRefundIds(new Set());
        toast.success(data.message);
      },
      onError: () => { toast.error('Erreur lors de l\'action en masse'); },
    }
  );

  const bulkTicketRefundsMutation = useMutation(
    async ({ action, ids, adminNote }: { action: 'approve' | 'reject'; ids: string[]; adminNote?: string }) => {
      const { data } = await api.post('/admin/ticket-refunds/bulk', { action, ids, adminNote });
      return data;
    },
    {
      onSuccess: (data) => {
        qc.invalidateQueries('admin-ticket-refunds');
        setSelectedTicketRefundIds(new Set());
        toast.success(data.message);
      },
      onError: () => { toast.error('Erreur lors de l\'action en masse'); },
    }
  );

  const updateCommissionMutation = useMutation(
    async ({ id, commissionRate }: { id: string; commissionRate: number }) => {
      await api.patch(`/admin/events/${id}/commission`, { commissionRate });
    },
    {
      onSuccess: () => {
        qc.invalidateQueries('admin-events-approved');
        qc.invalidateQueries('admin-events-completed');
        qc.invalidateQueries('admin-events');
        qc.invalidateQueries('admin-vitrine');
        setEditingCommission(null);
        toast.success('Taux de commission mis à jour');
      },
      onError: () => { toast.error('Erreur lors de la mise à jour du taux'); },
    }
  );

  const deleteEventMutation = useMutation(
    async (id: string) => { await api.delete(`/admin/events/${id}`); },
    {
      onSuccess: () => {
        qc.invalidateQueries('admin-events-completed');
        qc.invalidateQueries('admin-events');
        setDeleteEventTarget(null);
        toast.success('Événement supprimé');
      },
      onError: () => { toast.error('Erreur lors de la suppression'); },
    }
  );

  const { data: influencerPayoutsData, isLoading: influencerPayoutsLoading } = useQuery(
    'admin-influencer-payouts',
    () => api.get('/influencer/admin/payouts').then((r) => r.data.data as Array<{
      id: string;
      amount: string;
      operator: string;
      phoneNumber: string;
      status: string;
      adminNote: string | null;
      createdAt: string;
      influencer: { id: string; firstName: string; lastName: string; email: string };
    }>),
    { enabled: tab === 'influenceurs', staleTime: 0 }
  );

  const updateInfluencerPayoutMutation = useMutation(
    ({ payoutId, status, adminNote }: { payoutId: string; status: 'PAID' | 'REJECTED'; adminNote?: string }) =>
      api.patch(`/influencer/admin/payouts/${payoutId}`, { status, adminNote }).then((r) => r.data),
    {
      onSuccess: (_d, vars) => {
        toast.success(vars.status === 'PAID' ? 'Versement marqué comme payé' : 'Demande rejetée');
        qc.invalidateQueries('admin-influencer-payouts');
      },
      onError: () => { toast.error('Erreur lors du traitement'); },
    }
  );

  const { data: adminCounts } = useQuery(
    'admin-counts',
    () => api.get('/admin/counts').then((r) => r.data.data as { pendingEvents: number; pendingChanges: number; pendingPayouts: number; pendingRefunds: number }),
    { refetchInterval: 30_000, staleTime: 0 }
  );

  const { data: stalePaymentsData, isLoading: stalePaymentsLoading } = useQuery(
    'admin-stale-payments',
    () => api.get('/admin/payments/stale').then((r) => r.data.data as {
      payments: Array<{
        id: string; pvitMerchantRef: string | null; providerReference: string | null;
        amount: string; phoneNumber: string | null; provider: string; initiatedAt: string;
        order: { id: string; buyerName: string; buyerEmail: string | null; buyerWhatsApp: string | null; status: string; event: { title: string } } | null;
      }>;
      total: number;
      auditRunning: boolean;
    }),
    { enabled: tab === 'paiements', staleTime: 0, refetchInterval: tab === 'paiements' ? 5000 : false }
  );

  const recheckStalePayment = useMutation(
    async (id: string) => {
      const { data } = await api.post(`/admin/payments/stale/${id}/recheck`);
      return data.data as { result: 'recovered' | 'confirmed_failed' | 'still_pending' | 'error'; detail?: string };
    },
    {
      onSuccess: (outcome) => {
        qc.invalidateQueries('admin-stale-payments');
        if (outcome.result === 'recovered') toast.success('Paiement récupéré — billets générés et envoyés');
        else if (outcome.result === 'confirmed_failed') toast('Échec confirmé auprès de PVit', { icon: '✔️' });
        else if (outcome.result === 'still_pending') toast('Toujours en cours côté PVit — réessaie plus tard', { icon: '⏳' });
        else toast.error(outcome.detail ?? 'Erreur lors de la vérification');
      },
      onError: () => { toast.error('Erreur lors de la vérification'); },
    }
  );

  const recheckAllStalePayments = useMutation(
    async () => { await api.post('/admin/payments/stale/recheck-all'); },
    {
      onSuccess: () => { toast.success('Audit lancé en arrière-plan — la liste se mettra à jour au fil de l\'avancement'); qc.invalidateQueries('admin-stale-payments'); },
      onError: (err: unknown) => {
        const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
        toast.error(msg ?? 'Erreur lors du lancement de l\'audit');
      },
    }
  );

  const TABS = [
    { key: 'dashboard' as TabType, label: 'Dashboard', Icon: LayoutDashboard },
    { key: 'events' as TabType, label: 'Validation', Icon: ListChecks, badge: (adminCounts?.pendingEvents ?? 0) + (adminCounts?.pendingChanges ?? 0) || undefined },
    { key: 'vitrine' as TabType, label: 'Vitrine', Icon: Sparkles },
    { key: 'scanners' as TabType, label: 'Scanners', Icon: ScanLine },
    { key: 'agents' as TabType, label: 'Agents POS', Icon: ShoppingBag },
    { key: 'users' as TabType, label: 'Utilisateurs', Icon: Users },
    { key: 'retraits' as TabType, label: 'Retraits', Icon: Banknote, badge: adminCounts?.pendingPayouts || undefined },
    { key: 'audit' as TabType, label: 'Audit', Icon: ScrollText },
    { key: 'paiements' as TabType, label: 'Paiements', Icon: CreditCard, badge: stalePaymentsData?.total || undefined },
    { key: 'settings' as TabType, label: 'Paramètres', Icon: Settings },
    { key: 'communication' as TabType, label: 'Communication', Icon: Megaphone },
    { key: 'prospection' as TabType, label: 'Prospection', Icon: Target },
    { key: 'charte' as TabType, label: 'Charte', Icon: Palette },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-12">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-5 sm:mb-8">
        <div className="flex items-center justify-between mb-3 sm:mb-4">
          <div>
            <h1 className="font-bebas text-3xl sm:text-5xl tracking-wider text-gradient leading-none">BACK-OFFICE ADMIN</h1>
            <p className="text-white/40 text-xs mt-1">{user?.firstName} {user?.lastName}</p>
          </div>
          <button
            onClick={async () => { await logout(); navigate('/login'); }}
            className="flex items-center gap-2 px-3 py-2 rounded-xl border border-white/10 text-white/40 hover:text-rose-neon hover:border-rose-neon/30 transition-colors text-sm flex-shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Déconnexion</span>
          </button>
        </div>
        <p className="text-white/40 mt-1 text-sm hidden sm:block">Gestion de la plateforme BilletGab</p>
      </motion.div>

      {/* Tabs */}
      <div className="flex gap-1 sm:gap-2 mb-6 sm:mb-8 border-b border-violet-neon/20 pb-3 sm:pb-4 overflow-x-auto scrollbar-hide">
        {TABS.map(({ key, label, Icon, badge }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            title={label}
            className={`flex-shrink-0 flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-5 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              tab === key ? 'bg-neon-gradient text-white shadow-neon' : 'text-white/50 hover:text-white hover:bg-white/5'
            }`}
          >
            <Icon className="w-4 h-4 flex-shrink-0" />
            <span className="hidden sm:inline">{label}</span>
            {(badge ?? 0) > 0 && (
              <span className="min-w-4 h-4 sm:min-w-5 sm:h-5 px-1 bg-rose-neon rounded-full text-[10px] sm:text-xs flex items-center justify-center text-white font-bold">
                {(badge ?? 0) > 99 ? '99+' : badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ── Dashboard tab ── */}
      {tab === 'dashboard' && (
        <div className="space-y-6">

          {/* Sélecteur de période */}
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-bebas text-2xl tracking-wider text-white/80 leading-none">Vue d'ensemble</h2>
            <div className="flex gap-1 p-1 rounded-xl bg-white/5 border border-white/[0.06]">
              {([
                { key: 'week',  label: '7 J'  },
                { key: 'month', label: '30 J' },
                { key: 'year',  label: '1 AN' },
                { key: 'all',   label: 'TOUT' },
              ] as const).map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => setDashPeriod(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold tracking-wider transition-all ${
                    dashPeriod === key
                      ? 'bg-violet-neon/20 text-violet-neon border border-violet-neon/30'
                      : 'text-white/30 hover:text-white/60'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {dashLoading ? (
            <div className="space-y-6">
              <SkeletonKpiGrid count={3} />
              <div className="glass-card h-56 animate-pulse border border-white/[0.06]" />
              <SkeletonKpiGrid count={4} />
            </div>
          ) : (
            <>
              {/* KPIs période */}
              <div>
                <p className="text-[10px] text-white/25 uppercase tracking-widest mb-3">
                  {dashPeriod === 'week' ? '7 derniers jours' : dashPeriod === 'month' ? '30 derniers jours' : dashPeriod === 'year' ? 'Depuis le 1er janvier' : 'Depuis le début'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <KpiCard title="Volume de transactions" value={formatPrice(dashboard?.periodVolume ?? 0, 'FCFA', '0 FCFA')} subtitle="Total brut encaissé" Icon={TrendingUp} color="cyan" />
                  <KpiCard title="Revenus plateforme" value={formatPrice(dashboard?.periodRevenue ?? 0, 'FCFA', '0 FCFA')} subtitle="Commission BilletGab" Icon={Banknote} color="violet" />
                  <KpiCard title="Commandes" value={(dashboard?.periodOrders ?? 0).toLocaleString('fr-FR')} subtitle="Paiements confirmés" Icon={ShoppingCart} color="green" />
                </div>
              </div>

              {/* Graphe */}
              {(dashboard?.chartData?.length ?? 0) > 0 && (() => {
                const maxVol = Math.max(...(dashboard!.chartData.map((d: { volume: number }) => d.volume)), 1);
                const formatK = (v: number) => v >= 1_000_000 ? `${(v/1_000_000).toFixed(1)}M` : v >= 1_000 ? `${(v/1_000).toFixed(0)}k` : String(v);
                const fmtDate = (str: string) => {
                  const d = new Date(str);
                  return dashPeriod === 'year'
                    ? d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })
                    : d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
                };
                return (
                  <div className="glass-card border border-white/[0.06] p-5">
                    <p className="text-xs text-white/40 uppercase tracking-widest mb-4">Évolution sur la période</p>
                    <ResponsiveContainer width="100%" height={200}>
                      <AreaChart data={dashboard!.chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="gradVol" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%"  stopColor="#00FFFF" stopOpacity={0.15} />
                            <stop offset="95%" stopColor="#00FFFF" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="gradRev" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%"  stopColor="#9B5CF6" stopOpacity={0.2} />
                            <stop offset="95%" stopColor="#9B5CF6" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                        <XAxis
                          dataKey="date"
                          tickFormatter={fmtDate}
                          tick={{ fill: 'rgba(255,255,255,0.25)', fontSize: 10 }}
                          axisLine={false}
                          tickLine={false}
                          interval="preserveStartEnd"
                        />
                        <YAxis
                          tickFormatter={formatK}
                          tick={{ fill: 'rgba(255,255,255,0.25)', fontSize: 10 }}
                          axisLine={false}
                          tickLine={false}
                          width={44}
                          domain={[0, maxVol * 1.1]}
                        />
                        <Tooltip
                          contentStyle={{ background: '#1A1A2E', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, fontSize: 12 }}
                          labelStyle={{ color: 'rgba(255,255,255,0.5)', marginBottom: 4 }}
                          labelFormatter={fmtDate}
                          formatter={(value: number, name: string) => [
                            formatPrice(value, 'FCFA', '0 FCFA'),
                            name === 'volume' ? 'Volume' : 'Revenus',
                          ]}
                        />
                        <Legend
                          formatter={(value) => value === 'volume' ? 'Volume transactions' : 'Revenus plateforme'}
                          wrapperStyle={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', paddingTop: 8 }}
                        />
                        <Area type="monotone" dataKey="volume"  stroke="#00FFFF" strokeWidth={1.5} fill="url(#gradVol)" dot={false} activeDot={{ r: 4, fill: '#00FFFF' }} />
                        <Area type="monotone" dataKey="revenue" stroke="#9B5CF6" strokeWidth={1.5} fill="url(#gradRev)" dot={false} activeDot={{ r: 4, fill: '#9B5CF6' }} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                );
              })()}

              {/* KPIs globaux (toujours all-time) */}
              <div>
                <p className="text-[10px] text-white/25 uppercase tracking-widest mb-3">Totaux globaux</p>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                  <KpiCard title="Acheteurs" value={(dashboard?.buyerCount ?? 0).toLocaleString('fr-FR')} subtitle="Comptes enregistrés" Icon={UserCheck} color="green" />
                  <KpiCard title="Organisateurs" value={(dashboard?.totalOrganizers ?? 0).toLocaleString('fr-FR')} subtitle="Comptes actifs" Icon={ShieldAlert} color="cyan" />
                  <KpiCard title="Événements actifs" value={(dashboard?.totalEvents ?? 0).toLocaleString('fr-FR')} subtitle="Publiés en ce moment" Icon={CalendarDays} color="violet" />
                  <KpiCard title="En attente" value={(dashboard?.pendingEvents ?? 0).toLocaleString('fr-FR')} subtitle="Validation requise" Icon={Clock} color="rose" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <KpiCard title="Total likes" value={(dashboard?.totalLikes ?? 0).toLocaleString('fr-FR')} subtitle="Likes sur tous les événements" Icon={Heart} color="rose" />
                  <KpiCard title="Abonnés organisateurs" value={(dashboard?.totalFollows ?? 0).toLocaleString('fr-FR')} subtitle="Follows sur la plateforme" Icon={Users} color="violet" />
                </div>
              </div>
            </>
          )}

          {/* ── Vue par événement ── */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <h2 className="font-bebas text-xl tracking-wider text-white flex items-center gap-2">
                <Ticket className="w-5 h-5 text-cyan-neon" />
                Vue par événement
              </h2>
              <div className="flex flex-wrap gap-2">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/30" />
                  <input
                    type="text"
                    placeholder="Rechercher…"
                    value={eventsStatsSearch}
                    onChange={(e) => setEventsStatsSearch(e.target.value)}
                    className="pl-8 pr-3 py-1.5 text-xs bg-white/5 border border-white/10 rounded-lg text-white placeholder-white/25 focus:outline-none focus:border-violet-neon/40 w-44"
                  />
                </div>
                <select
                  value={eventsStatsStatus}
                  onChange={(e) => setEventsStatsStatus(e.target.value)}
                  className="px-3 py-1.5 text-xs bg-white/5 border border-white/10 rounded-lg text-white/70 focus:outline-none focus:border-violet-neon/40"
                >
                  <option value="">Tous les statuts</option>
                  <option value="PUBLISHED">Publiés</option>
                  <option value="COMPLETED">Terminés</option>
                  <option value="PENDING_REVIEW">En attente</option>
                  <option value="CANCELLED">Annulés</option>
                </select>
              </div>
            </div>

            {eventsStatsLoading ? (
              <SkeletonCard lines={5} />
            ) : (() => {
              const q = eventsStatsSearch.toLowerCase();
              const filtered = (eventsStatsData ?? []).filter((ev) =>
                !q || ev.title.toLowerCase().includes(q) || ev.organizerName.toLowerCase().includes(q)
              );
              const sorted = [...filtered].sort((a, b) => {
                const dir = eventsStatsSortDir === 'asc' ? 1 : -1;
                if (eventsStatsSortKey === 'eventDate') return dir * (new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime());
                return dir * (a[eventsStatsSortKey] - b[eventsStatsSortKey]);
              });
              const SortBtn = ({ k, label }: { k: typeof eventsStatsSortKey; label: string }) => (
                <button
                  onClick={() => { if (eventsStatsSortKey === k) setEventsStatsSortDir((d) => d === 'asc' ? 'desc' : 'asc'); else { setEventsStatsSortKey(k); setEventsStatsSortDir('desc'); } }}
                  className={`flex items-center gap-1 whitespace-nowrap ${eventsStatsSortKey === k ? 'text-violet-neon' : 'text-white/40 hover:text-white/70'}`}
                >
                  {label}
                  {eventsStatsSortKey === k ? (eventsStatsSortDir === 'desc' ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3 rotate-[-90deg]" />) : null}
                </button>
              );
              return sorted.length === 0 ? (
                <div className="glass-card p-8 text-center border border-white/5">
                  <p className="text-white/30 text-sm">Aucun événement trouvé</p>
                </div>
              ) : (
                <div className="glass-card border border-white/[0.06] overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-white/[0.06]">
                        <th className="text-left px-4 py-3 text-white/40 font-semibold uppercase tracking-wider">Événement</th>
                        <th className="text-left px-4 py-3 text-white/40 font-semibold uppercase tracking-wider hidden md:table-cell">Organisateur</th>
                        <th className="text-left px-4 py-3 font-semibold uppercase tracking-wider"><SortBtn k="eventDate" label="Date" /></th>
                        <th className="text-right px-4 py-3 font-semibold uppercase tracking-wider"><SortBtn k="totalSold" label="Billets" /></th>
                        <th className="text-right px-4 py-3 font-semibold uppercase tracking-wider hidden sm:table-cell"><SortBtn k="volume" label="Volume" /></th>
                        <th className="text-right px-4 py-3 font-semibold uppercase tracking-wider"><SortBtn k="commission" label="Commission" /></th>
                        <th className="text-right px-4 py-3 font-semibold uppercase tracking-wider hidden lg:table-cell"><SortBtn k="cashCommission" label="Comm. espèces" /></th>
                        <th className="text-right px-4 py-3 text-white/40 font-semibold uppercase tracking-wider hidden sm:table-cell">Statut</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sorted.map((ev, i) => {
                        const fillPct = ev.totalCapacity > 0 ? Math.round((ev.totalSold / ev.totalCapacity) * 100) : 0;
                        const statusColor: Record<string, string> = {
                          PUBLISHED: 'text-cyan-neon', COMPLETED: 'text-white/40',
                          PENDING_REVIEW: 'text-yellow-400', CANCELLED: 'text-rose-neon', APPROVED: 'text-violet-neon',
                        };
                        const statusLabel: Record<string, string> = {
                          PUBLISHED: 'Publié', COMPLETED: 'Terminé', PENDING_REVIEW: 'En attente',
                          CANCELLED: 'Annulé', APPROVED: 'Approuvé',
                        };
                        return (
                          <tr key={ev.id} className={`border-b border-white/[0.04] hover:bg-white/[0.03] transition-colors ${i % 2 === 0 ? '' : 'bg-white/[0.015]'}`}>
                            <td className="px-4 py-3">
                              <p className="font-semibold text-white line-clamp-1">{ev.title}</p>
                              <p className="text-white/30 mt-0.5">{ev.ordersCount} commande{ev.ordersCount !== 1 ? 's' : ''}</p>
                            </td>
                            <td className="px-4 py-3 text-white/50 hidden md:table-cell">{ev.organizerName}</td>
                            <td className="px-4 py-3 text-white/50 whitespace-nowrap">{formatEventDate(ev.eventDate)}</td>
                            <td className="px-4 py-3 text-right">
                              <span className="text-white font-mono font-bold">{ev.totalSold}</span>
                              <span className="text-white/30">/{ev.totalCapacity}</span>
                              <div className="mt-1 h-1 bg-white/10 rounded-full w-16 ml-auto">
                                <div className="h-1 rounded-full bg-cyan-neon/70" style={{ width: `${fillPct}%` }} />
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right font-mono text-cyan-neon font-bold hidden sm:table-cell whitespace-nowrap">{formatPrice(ev.volume, 'FCFA', '0')}</td>
                            <td className="px-4 py-3 text-right font-mono text-violet-neon font-bold whitespace-nowrap">{formatPrice(ev.commission, 'FCFA', '0')}</td>
                            <td className="px-4 py-3 text-right font-mono hidden lg:table-cell whitespace-nowrap">
                              {ev.cashOrderCount > 0 ? (
                                <>
                                  <span className="text-emerald-400 font-bold">{formatPrice(ev.cashCommission, 'FCFA', '0')}</span>
                                  <span className="text-white/25 ml-1">({ev.cashOrderCount})</span>
                                </>
                              ) : (
                                <span className="text-white/20">—</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right hidden sm:table-cell">
                              <span className={`font-semibold ${statusColor[ev.status] ?? 'text-white/40'}`}>{statusLabel[ev.status] ?? ev.status}</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot className="border-t border-white/10">
                      <tr>
                        <td colSpan={3} className="px-4 py-3 text-white/40 text-xs">{sorted.length} événement{sorted.length !== 1 ? 's' : ''}</td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-white">{sorted.reduce((s, e) => s + e.totalSold, 0)}</td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-cyan-neon hidden sm:table-cell whitespace-nowrap">{formatPrice(sorted.reduce((s, e) => s + e.volume, 0), 'FCFA', '0')}</td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-violet-neon whitespace-nowrap">{formatPrice(sorted.reduce((s, e) => s + e.commission, 0), 'FCFA', '0')}</td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-emerald-400 hidden lg:table-cell whitespace-nowrap">{formatPrice(sorted.reduce((s, e) => s + e.cashCommission, 0), 'FCFA', '0')}</td>
                        <td className="hidden sm:table-cell" />
                      </tr>
                    </tfoot>
                  </table>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* ── Events validation tab ── */}
      {tab === 'events' && (
        <div className="space-y-8">

          {/* ── File d'attente : APPROVED (publication programmée) ── */}
          <div>
            <h2 className="font-bebas text-xl tracking-wider text-white mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-cyan-neon" />
              Publication programmée
              {(approvedEventsData?.events?.length ?? 0) > 0 && (
                <span className="min-w-5 h-5 px-1 bg-cyan-neon/20 text-cyan-neon rounded-full text-xs flex items-center justify-center font-bold border border-cyan-neon/30">
                  {approvedEventsData.events.length}
                </span>
              )}
            </h2>
            {approvedEventsLoading ? (
              <SkeletonCard lines={3} />
            ) : !approvedEventsData?.events?.length ? (
              <div className="glass-card p-8 text-center border border-white/5">
                <p className="text-white/30 text-sm">Aucun événement approuvé en attente de publication</p>
              </div>
            ) : (
              <div className="space-y-3">
                {approvedEventsData.events.map((event: Record<string, unknown>) => (
                  <motion.div
                    key={event.id as string}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass-card p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center border border-cyan-neon/10"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <h3 className="font-bebas text-lg tracking-wide text-white">{event.title as string}</h3>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-cyan-neon/20 text-cyan-neon font-semibold border border-cyan-neon/30">APPROUVÉ</span>
                      </div>
                      <div className="flex flex-wrap gap-4 text-xs text-white/40">
                        <span className="flex items-center gap-1"><CalendarDays className="w-3 h-3" />{formatEventDate(event.eventDate as string)}</span>
                        {(event.scheduledPublishAt as string) && (
                          <span className="flex items-center gap-1 text-cyan-neon">
                            <Clock className="w-3 h-3" />
                            Publication le {new Date(event.scheduledPublishAt as string).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </span>
                        )}
                        {editingCommission?.id === event.id ? (
                          <span className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                            <span className="text-white/50">Commission :</span>
                            <input
                              type="number" min="0" max="50" step="0.5"
                              value={editingCommission!.value}
                              onChange={(e) => setEditingCommission({ id: event.id as string, value: e.target.value })}
                              className="w-16 text-xs px-1.5 py-0.5 rounded bg-white/10 border border-violet-neon/40 text-white text-center focus:outline-none focus:border-violet-neon"
                              autoFocus
                            />
                            <span className="text-white/40">%</span>
                            <button onClick={() => updateCommissionMutation.mutate({ id: event.id as string, commissionRate: Number(editingCommission!.value) / 100 })} disabled={updateCommissionMutation.isLoading} className="text-xs px-2 py-0.5 rounded bg-violet-neon/20 text-violet-neon hover:bg-violet-neon/30 transition-colors disabled:opacity-40">OK</button>
                            <button onClick={() => setEditingCommission(null)} className="text-xs px-2 py-0.5 rounded bg-white/5 text-white/40 hover:text-white hover:bg-white/10 transition-colors">✕</button>
                          </span>
                        ) : (
                          <button
                            onClick={() => setEditingCommission({ id: event.id as string, value: String(Math.round(Number(event.commissionRate) * 100)) })}
                            className="flex items-center gap-1 hover:text-white transition-colors group"
                            title="Modifier le taux de commission"
                          >
                            <span className="font-mono">{Math.round(Number(event.commissionRate) * 100)}% commission</span>
                            <Pencil className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity text-violet-neon" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2 flex-shrink-0">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => updateStatus.mutate({ id: event.id as string, status: 'PUBLISHED' })}
                        isLoading={updateStatus.isLoading}
                      >
                        <CheckCircle className="w-4 h-4" /> Publier maintenant
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => resendQrFlyer.mutate(event.id as string)}
                        isLoading={resendQrFlyer.isLoading}
                        title="Renvoyer l'email avec le QR flyer à l'organisateur"
                      >
                        <QrCode className="w-4 h-4" /> Renvoyer QR flyer
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => setRejectTarget({ id: event.id as string, title: event.title as string })}
                      >
                        <XCircle className="w-4 h-4" /> Annuler
                      </Button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          {/* ── En attente de validation : PENDING_REVIEW ── */}
          <div>
            <h2 className="font-bebas text-xl tracking-wider text-white mb-4 flex items-center gap-2">
              <ListChecks className="w-5 h-5 text-yellow-400" />
              En attente de validation
              {(eventsData?.events?.length ?? 0) > 0 && (
                <span className="min-w-5 h-5 px-1 bg-yellow-400/20 text-yellow-400 rounded-full text-xs flex items-center justify-center font-bold border border-yellow-400/30">
                  {eventsData.events.length}
                </span>
              )}
            </h2>
            {eventsLoading ? (
              <div className="space-y-4">
                {[1,2,3].map((i) => <SkeletonCard key={i} lines={4} />)}
              </div>
            ) : !eventsData?.events?.length ? (
              <div className="glass-card p-16 text-center">
                <CheckCircle className="w-12 h-12 text-green-400/40 mx-auto mb-3" />
                <p className="text-white/40">Aucun événement en attente de validation</p>
              </div>
            ) : (
              <div className="space-y-4">
          {eventsData.events.map((event: Record<string, unknown>) => {
            const org = event.organizer as Record<string, unknown>;
            const orgUser = (org?.user as Record<string, unknown>) ?? {};
            return (
              <motion.div
                key={event.id as string}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card p-5 flex flex-col md:flex-row gap-4 border border-yellow-500/10"
              >
                {(event.coverImageUrl as string) ? (
                  <img src={event.coverImageUrl as string} alt="" className="w-full md:w-32 h-24 object-cover rounded-xl flex-shrink-0" />
                ) : (
                  <div
                    className="w-full md:w-32 h-24 rounded-xl flex-shrink-0 flex items-center justify-center"
                    style={{ background: 'linear-gradient(135deg, #2D1060 0%, #0D0D1A 60%, #003060 100%)' }}
                  >
                    <span className="text-white/20 text-xs text-center px-2">Pas d'affiche</span>
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <h3 className="font-bebas text-xl tracking-wide text-white">{event.title as string}</h3>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-500/20 text-yellow-400 font-semibold">EN RÉVISION</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-white/10 text-white/50">{event.category as string}</span>
                  </div>
                  <p className="text-sm text-white/50 line-clamp-2 mb-2">{event.description as string}</p>
                  <div className="flex flex-wrap gap-4 text-xs text-white/40 mb-3">
                    <span className="flex items-center gap-1">
                      <CalendarDays className="w-3 h-3" />
                      {formatEventDate(event.eventDate as string)}
                    </span>
                    {(event.scheduledPublishAt as string) && (
                      <span className="flex items-center gap-1 text-cyan-neon">
                        <Clock className="w-3 h-3" />
                        Publication programmée : {new Date(event.scheduledPublishAt as string).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    )}
                    <span>Par : <span className="text-white/60">{orgUser.firstName as string} {orgUser.lastName as string}</span></span>
                    <span className="text-violet-neon">{orgUser.email as string}</span>
                    {Boolean(event.offer) && (
                      <span className="flex items-center gap-1">
                        Forfait :
                        <span className={`font-semibold ${event.offer === 'PREMIUM' ? 'text-rose-neon' : event.offer === 'INTERMEDIAIRE' ? 'text-yellow-400' : 'text-cyan-neon'}`}>
                          {event.offer as string}
                        </span>
                      </span>
                    )}
                    {editingCommission?.id === event.id ? (
                      <span className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <span className="text-white/50">Commission :</span>
                        <input
                          type="number"
                          min="0"
                          max="50"
                          step="0.5"
                          value={editingCommission!.value}
                          onChange={(e) => setEditingCommission({ id: event.id as string, value: e.target.value })}
                          className="w-16 text-xs px-1.5 py-0.5 rounded bg-white/10 border border-violet-neon/40 text-white text-center focus:outline-none focus:border-violet-neon"
                          autoFocus
                        />
                        <span className="text-white/40 text-xs">%</span>
                        <button
                          onClick={() => updateCommissionMutation.mutate({ id: event.id as string, commissionRate: Number(editingCommission!.value) / 100 })}
                          disabled={updateCommissionMutation.isLoading}
                          className="text-xs px-2 py-0.5 rounded bg-violet-neon/20 text-violet-neon hover:bg-violet-neon/30 transition-colors disabled:opacity-40"
                        >
                          OK
                        </button>
                        <button
                          onClick={() => setEditingCommission(null)}
                          className="text-xs px-2 py-0.5 rounded bg-white/5 text-white/40 hover:text-white hover:bg-white/10 transition-colors"
                        >
                          ✕
                        </button>
                      </span>
                    ) : (
                      <button
                        onClick={(e) => { e.stopPropagation(); setEditingCommission({ id: event.id as string, value: String(Math.round(Number(event.commissionRate) * 100)) }); }}
                        className="flex items-center gap-1 text-white/60 font-mono hover:text-white transition-colors group"
                        title="Modifier le taux de commission"
                      >
                        ({Math.round(Number(event.commissionRate) * 100)}% commission)
                        <Pencil className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity text-violet-neon" />
                      </button>
                    )}
                  </div>
                  {/* Catégories de billets */}
                  {Array.isArray(event.ticketCategories) && (event.ticketCategories as Array<{name:string;price:number;quantityTotal:number}>).length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {(event.ticketCategories as Array<{name:string;price:number;quantityTotal:number}>).map((cat, i) => (
                        <span key={i} className="text-xs px-2 py-1 rounded-lg bg-violet-neon/10 text-violet-neon border border-violet-neon/20">
                          {cat.name} · {formatPrice(cat.price)} · {cat.quantityTotal} places
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap md:flex-col gap-2 flex-shrink-0 mt-1">
                  <Button
                    variant="secondary"
                    size="sm"
                    className="flex items-center gap-1.5 border-violet-neon/30 text-violet-neon hover:bg-violet-neon/10"
                    onClick={() => setPreviewEvent(event as PreviewEventData)}
                  >
                    <Eye className="w-4 h-4" /> Prévisualiser
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="flex items-center gap-1.5"
                    onClick={() => downloadEventQR(event.id as string, event.title as string)}
                    isLoading={qrDownloading === event.id}
                    title="Télécharger le QR code de l'événement (quel que soit son statut actuel)"
                  >
                    <Download className="w-4 h-4" /> Télécharger QR
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    className="flex items-center gap-1.5"
                    onClick={() => updateStatus.mutate({ id: event.id as string, status: 'APPROVED' })}
                    isLoading={updateStatus.isLoading}
                  >
                    <CheckCircle className="w-4 h-4" /> Approuver
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="flex items-center gap-1.5 border-yellow-400/40 text-yellow-400 hover:bg-yellow-400/10"
                    onClick={() => setRevisionTarget({ id: event.id as string, title: event.title as string })}
                  >
                    <MessageSquare className="w-4 h-4" /> Révision
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    className="flex items-center gap-1.5"
                    onClick={() => setRejectTarget({ id: event.id as string, title: event.title as string })}
                  >
                    <XCircle className="w-4 h-4" /> Refuser
                  </Button>
                </div>
              </motion.div>
            );
          })}
              </div>
            )}
          </div>

          {/* ── Modifications en attente ── */}
          <div>
            <h2 className="font-bebas text-xl tracking-wider text-white mb-4 flex items-center gap-2">
              <Pencil className="w-5 h-5 text-violet-neon" />
              Modifications en attente
              {(pendingChangesData?.events?.length ?? 0) > 0 && (
                <span className="min-w-5 h-5 px-1 bg-violet-neon/20 text-violet-neon rounded-full text-xs flex items-center justify-center font-bold border border-violet-neon/30">
                  {pendingChangesData.events.length}
                </span>
              )}
            </h2>
            {pendingChangesLoading ? (
              <div className="space-y-4">{[1,2].map((i) => <SkeletonCard key={i} lines={4} />)}</div>
            ) : !pendingChangesData?.events?.length ? (
              <div className="glass-card p-10 text-center">
                <CheckCircle className="w-10 h-10 text-green-400/30 mx-auto mb-3" />
                <p className="text-white/30 text-sm">Aucune modification en attente</p>
              </div>
            ) : (
              <div className="space-y-4">
                {pendingChangesData.events.map((event: Record<string, unknown>) => {
                  const pending = event.pendingChanges as Record<string, unknown> | null;
                  const org = event.organizer as Record<string, unknown>;
                  const orgUser = (org?.user as Record<string, unknown>) ?? {};
                  const cats = event.ticketCategories as Array<{id:string;name:string;price:number;quantityTotal:number;quantitySold:number}>;

                  // Champs qui ont changé
                  const LABELS: Record<string, string> = {
                    title: 'Titre', subtitle: 'Sous-titre', description: 'Description',
                    category: 'Catégorie', eventDate: 'Date', doorsOpenAt: 'Ouverture',
                    endDate: 'Fin', venueName: 'Lieu', venueAddress: 'Adresse',
                    venueCity: 'Ville', maxTicketsPerOrder: 'Max billets/commande',
                    coverImageUrl: 'Affiche',
                  };
                  const changes = pending ? Object.entries(pending).filter(([k]) => k !== 'ticketCategories') : [];

                  return (
                    <motion.div
                      key={event.id as string}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="glass-card p-5 border border-violet-neon/20"
                    >
                      <div className="flex flex-wrap items-center gap-2 mb-3">
                        <h3 className="font-bebas text-xl tracking-wide text-white">{event.title as string}</h3>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-violet-neon/20 text-violet-neon font-semibold border border-violet-neon/30">
                          MODIFICATIONS EN ATTENTE
                        </span>
                        <span className="text-xs text-white/40">
                          Par {orgUser.firstName as string} {orgUser.lastName as string} · {orgUser.email as string}
                        </span>
                      </div>

                      {/* Diff des champs modifiés */}
                      {changes.length > 0 && (
                        <div className="mb-3 space-y-1.5">
                          <p className="text-xs text-white/30 uppercase tracking-widest mb-2">Modifications proposées</p>
                          {changes.map(([key, newVal]) => {
                            const oldVal = event[key];
                            const label = LABELS[key] || key;
                            const fmt = (v: unknown) => {
                              if (v === null || v === undefined || v === '') return <span className="text-white/20 italic">vide</span>;
                              if (key.toLowerCase().includes('date')) return new Date(v as string).toLocaleString('fr-FR');
                              return String(v);
                            };
                            return (
                              <div key={key} className="flex items-start gap-2 text-xs">
                                <span className="text-white/40 w-28 flex-shrink-0">{label}</span>
                                <span className="text-rose-neon/70 line-through">{fmt(oldVal)}</span>
                                <span className="text-white/20">→</span>
                                <span className="text-green-400">{fmt(newVal)}</span>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Catégories modifiées */}
                      {Array.isArray(pending?.ticketCategories) && (
                        <div className="mb-3">
                          <p className="text-xs text-white/30 uppercase tracking-widest mb-2">Catégories proposées</p>
                          <div className="flex flex-wrap gap-2">
                            {(pending!.ticketCategories as Array<{id?:string;name:string;price:number;quantityTotal:number}>).map((cat, i) => {
                              const existing = cats?.find(c => c.id === cat.id);
                              return (
                                <span key={i} className={`text-xs px-2.5 py-1 rounded-lg border ${existing ? 'bg-yellow-400/5 border-yellow-400/20 text-yellow-400' : 'bg-green-500/10 border-green-500/20 text-green-400'}`}>
                                  {cat.name} · {formatPrice(cat.price)} · {cat.quantityTotal} places
                                  {existing ? ' (modif.)' : ' (nouveau)'}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2 mt-4 pt-3 border-t border-white/5">
                        <Button
                          variant="secondary"
                          size="sm"
                          className="flex items-center gap-1.5 border-violet-neon/30 text-violet-neon hover:bg-violet-neon/10"
                          onClick={() => {
                            const merged = {
                              ...event,
                              ...(pending ?? {}),
                              ticketCategories: Array.isArray(pending?.ticketCategories)
                                ? pending!.ticketCategories
                                : event.ticketCategories,
                            };
                            setPreviewEvent(merged as PreviewEventData);
                          }}
                        >
                          <Eye className="w-4 h-4" /> Prévisualiser (après modif.)
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          className="flex items-center gap-1.5"
                          onClick={() => approveEventChanges.mutate(event.id as string)}
                          isLoading={approveEventChanges.isLoading}
                        >
                          <CheckCircle className="w-4 h-4" /> Approuver les modifications
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          className="flex items-center gap-1.5"
                          onClick={() => setRejectChangesTarget({ id: event.id as string, title: event.title as string })}
                        >
                          <XCircle className="w-4 h-4" /> Refuser
                        </Button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>

          {/* ── Événements terminés ── */}
          <div>
            <h2 className="font-bebas text-xl tracking-wider text-white mb-4 flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-white/30" />
              Terminés
              {(completedEventsData?.events?.length ?? 0) > 0 && (
                <span className="min-w-5 h-5 px-1 bg-white/10 text-white/50 rounded-full text-xs flex items-center justify-center font-bold border border-white/10">
                  {completedEventsData.events.length}
                </span>
              )}
            </h2>
            {completedEventsLoading ? (
              <div className="space-y-3">{[1,2,3].map((i) => <SkeletonCard key={i} lines={3} />)}</div>
            ) : !completedEventsData?.events?.length ? (
              <div className="glass-card p-10 text-center">
                <p className="text-white/20">Aucun événement terminé</p>
              </div>
            ) : (
              <div className="space-y-3">
                {completedEventsData.events.map((event: Record<string, unknown>) => {
                  const org = event.organizer as Record<string, unknown>;
                  const orgUser = (org?.user as Record<string, unknown>) ?? {};
                  const cats = (event.ticketCategories as { quantityTotal: number; quantitySold: number }[]) ?? [];
                  const totalSold = cats.reduce((s, c) => s + c.quantitySold, 0);
                  const totalQty = cats.reduce((s, c) => s + c.quantityTotal, 0);
                  return (
                    <motion.div
                      key={event.id as string}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="glass-card p-4 flex flex-col md:flex-row gap-4 border border-white/5 opacity-70 hover:opacity-100 transition-opacity"
                    >
                      {(event.coverImageUrl as string) ? (
                        <img src={event.coverImageUrl as string} alt="" className="w-full md:w-20 h-16 object-cover rounded-lg flex-shrink-0" />
                      ) : (
                        <div className="w-full md:w-20 h-16 rounded-lg flex-shrink-0 bg-white/5 flex items-center justify-center">
                          <span className="text-white/20 text-xs">—</span>
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <h3 className="font-bebas text-lg tracking-wide text-white/80">{event.title as string}</h3>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-white/10 text-white/40">TERMINÉ</span>
                          <span className="text-xs text-white/30">{event.category as string}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-4 text-xs text-white/30">
                          <span className="flex items-center gap-1">
                            <CalendarDays className="w-3 h-3" />
                            {formatEventDate(event.eventDate as string)}
                          </span>
                          <span>{(orgUser.firstName as string) ?? ''} {(orgUser.lastName as string) ?? ''}</span>
                          <span>{totalSold}/{totalQty} billets vendus</span>
                        </div>
                      </div>
                      <button
                        onClick={() => setDeleteEventTarget({ id: event.id as string, title: event.title as string })}
                        className="flex-shrink-0 text-xs px-2 py-1 rounded bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors border border-red-500/20"
                      >
                        Supprimer
                      </button>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>

        </div>
      )}

      {/* ── Vitrine tab ── */}
      {tab === 'vitrine' && (
        vitrineLoading ? (
          <div className="space-y-3">
            {[1,2,3,4].map((i) => <SkeletonCard key={i} lines={3} />)}
          </div>
        ) :
        <div className="space-y-3">
          <div className="mb-6 p-4 glass-card border border-violet-neon/20">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-xs text-white/50">
              <span className="flex items-center gap-1.5"><Star className="w-3.5 h-3.5 text-yellow-400 flex-shrink-0" /> À la une — apparaît en hero (1 seul à la fois)</span>
              <span className="flex items-center gap-1.5"><Flame className="w-3.5 h-3.5 text-rose-neon flex-shrink-0" /> HOT — badge flamme + section Tendances</span>
              <span className="flex items-center gap-1.5"><Ban className="w-3.5 h-3.5 text-white/30 flex-shrink-0" /> Retirer — masque l'événement du site</span>
            </div>
          </div>

          {(approvedEventsData?.events?.length ?? 0) > 0 && (
            <div className="mb-6">
              <h3 className="font-bebas text-lg tracking-wider text-white mb-3 flex items-center gap-2">
                <Clock className="w-4 h-4 text-cyan-neon" />
                Programmés — publication automatique
                <span className="min-w-5 h-5 px-1 bg-cyan-neon/20 text-cyan-neon rounded-full text-xs flex items-center justify-center font-bold border border-cyan-neon/30">
                  {approvedEventsData.events.length}
                </span>
              </h3>
              <div className="space-y-3">
                {approvedEventsData.events.map((event: Record<string, unknown>) => {
                  const eOrg = event.organizer as Record<string, unknown>;
                  return (
                    <motion.div
                      key={event.id as string}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="glass-card p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center border border-cyan-neon/10"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <h3 className="font-bebas text-lg tracking-wide text-white truncate">{event.title as string}</h3>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-cyan-neon/20 text-cyan-neon font-semibold border border-cyan-neon/30">APPROUVÉ</span>
                        </div>
                        <p className="text-white/40 text-xs mb-1">{(eOrg?.companyName as string) ?? ''}</p>
                        <div className="flex flex-wrap gap-4 text-xs text-white/40">
                          <span className="flex items-center gap-1"><CalendarDays className="w-3 h-3" />{formatEventDate(event.eventDate as string)}</span>
                          {(event.scheduledPublishAt as string) && (
                            <span className="flex items-center gap-1 text-cyan-neon">
                              <Clock className="w-3 h-3" />
                              Publication le {new Date(event.scheduledPublishAt as string).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2 flex-shrink-0">
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => updateStatus.mutate({ id: event.id as string, status: 'PUBLISHED' })}
                          isLoading={updateStatus.isLoading}
                        >
                          <CheckCircle className="w-4 h-4" /> Publier maintenant
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => resendQrFlyer.mutate(event.id as string)}
                          isLoading={resendQrFlyer.isLoading}
                          title="Renvoyer l'email avec le QR flyer à l'organisateur"
                        >
                          <QrCode className="w-4 h-4" /> Renvoyer QR flyer
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => downloadEventQR(event.id as string, event.title as string)}
                          isLoading={qrDownloading === event.id}
                          title="Télécharger le QR code de l'événement"
                        >
                          <Download className="w-4 h-4" /> Télécharger QR
                        </Button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}

          {!vitrineData?.events?.length ? (
            <div className="glass-card p-16 text-center">
              <Sparkles className="w-12 h-12 text-violet-neon/30 mx-auto mb-3" />
              <p className="text-white/40">Aucun événement publié</p>
            </div>
          ) : vitrineData.events.map((ev: Record<string, unknown>) => {
            const org = ev.organizer as Record<string, unknown>;
            const isFeatured = ev.isFeatured as boolean;
            const isHot = ev.isHot as boolean;
            const isEventCertified = ev.isCertified as boolean;
            const cats = (ev.ticketCategories as Array<{ name: string; price: number; quantityTotal: number; quantitySold: number }>) ?? [];
            const totalSold = cats.reduce((s, c) => s + c.quantitySold, 0);
            const totalCap = cats.reduce((s, c) => s + c.quantityTotal, 0);
            const grossRevenue = cats.reduce((s, c) => s + Number(c.price) * c.quantitySold, 0);
            const netRevenue = Math.floor(grossRevenue / 1.025);
            const commRate = Number(ev.commissionRate ?? 0.07);
            const platformCommission = Math.round(netRevenue * commRate);
            const organizerAmt = netRevenue - platformCommission;
            const soldPct = totalCap > 0 ? Math.round((totalSold / totalCap) * 100) : 0;
            return (

              <motion.div
                key={ev.id as string}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card p-4 flex flex-col gap-3"
              >
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                {/* Cover */}
                <div className="w-full sm:w-20 h-20 flex-shrink-0 rounded-xl overflow-hidden">
                  {(ev.coverImageUrl as string) ? (
                    <img src={ev.coverImageUrl as string} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full" style={{ background: 'linear-gradient(135deg, #2D1060 0%, #0D0D1A 60%, #003060 100%)' }} />
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <h3 className="font-bebas text-lg tracking-wide text-white truncate">{ev.title as string}</h3>
                    {isFeatured && (
                      <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-yellow-400/20 text-yellow-400 font-semibold border border-yellow-400/30">
                        <Star className="w-3 h-3" /> À la une
                      </span>
                    )}
                    {isHot && (
                      <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-rose-neon/20 text-rose-neon font-semibold border border-rose-neon/30">
                        <Flame className="w-3 h-3" /> HOT
                      </span>
                    )}
                    {isEventCertified && (
                      <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-cyan-neon/10 text-cyan-neon font-semibold border border-cyan-neon/30">
                        <BadgeCheck className="w-3 h-3" /> Certifié
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                  <p className="text-white/40 text-xs">{org?.companyName as string} · {formatEventDate(ev.eventDate as string)}</p>
                  <button
                    onClick={(e) => { e.stopPropagation(); setReportEventId(reportEventId === (ev.id as string) ? null : (ev.id as string)); }}
                    className="flex items-center gap-1 text-xs text-white/30 hover:text-violet-neon transition-colors flex-shrink-0"
                  >
                    <TrendingUp className="w-3 h-3" />
                    Rapport
                    <ChevronDown className={`w-3 h-3 transition-transform ${reportEventId === ev.id ? 'rotate-180' : ''}`} />
                  </button>
                  </div>
                  {editingCommission?.id === ev.id ? (
                    <span className="flex items-center gap-1 mt-1.5" onClick={(e) => e.stopPropagation()}>
                      <span className="text-white/50 text-xs">Commission :</span>
                      <input
                        type="number" min="0" max="50" step="0.5"
                        value={editingCommission!.value}
                        onChange={(e) => setEditingCommission({ id: ev.id as string, value: e.target.value })}
                        className="w-16 text-xs px-1.5 py-0.5 rounded bg-white/10 border border-violet-neon/40 text-white text-center focus:outline-none focus:border-violet-neon"
                        autoFocus
                      />
                      <span className="text-white/40 text-xs">%</span>
                      <button onClick={() => updateCommissionMutation.mutate({ id: ev.id as string, commissionRate: Number(editingCommission!.value) / 100 })} disabled={updateCommissionMutation.isLoading} className="text-xs px-2 py-0.5 rounded bg-violet-neon/20 text-violet-neon hover:bg-violet-neon/30 transition-colors disabled:opacity-40">OK</button>
                      <button onClick={() => setEditingCommission(null)} className="text-xs px-2 py-0.5 rounded bg-white/5 text-white/40 hover:text-white hover:bg-white/10 transition-colors">✕</button>
                    </span>
                  ) : (
                    <button
                      onClick={(e) => { e.stopPropagation(); setEditingCommission({ id: ev.id as string, value: String(Math.round(Number(ev.commissionRate) * 100)) }); }}
                      className="flex items-center gap-1 text-white/40 text-xs font-mono hover:text-white transition-colors group mt-1"
                      title="Modifier le taux de commission"
                    >
                      ({Math.round(Number(ev.commissionRate) * 100)}% commission)
                      <Pencil className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity text-violet-neon" />
                    </button>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-2 w-full sm:w-auto sm:flex-shrink-0">
                  <Button
                    variant={isFeatured ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => updateFlags.mutate({ id: ev.id as string, isFeatured: !isFeatured })}
                    isLoading={updateFlags.isLoading}
                  >
                    <Star className="w-3.5 h-3.5" />
                    {isFeatured ? 'Retirer vedette' : 'À la une'}
                  </Button>
                  <Button
                    variant={isHot ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => updateFlags.mutate({ id: ev.id as string, isHot: !isHot })}
                    isLoading={updateFlags.isLoading}
                  >
                    <Flame className="w-3.5 h-3.5" />
                    {isHot ? 'Retirer HOT' : 'HOT'}
                  </Button>
                  <Button
                    variant={isEventCertified ? 'danger' : 'secondary'}
                    size="sm"
                    onClick={() => certifyEvent.mutate({ eventId: ev.id as string, isCertified: !isEventCertified })}
                    isLoading={certifyEvent.isLoading}
                  >
                    <BadgeCheck className="w-3.5 h-3.5" />
                    {isEventCertified ? 'Retirer certif.' : 'Certifier'}
                  </Button>
                  <Button
                    variant={(ev.promoEnabled as boolean) ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => updateFlags.mutate({ id: ev.id as string, promoEnabled: !(ev.promoEnabled as boolean) })}
                    isLoading={updateFlags.isLoading}
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    {(ev.promoEnabled as boolean) ? 'Promo ON' : 'Promo OFF'}
                  </Button>
                  <Button
                    variant={(ev.operatorFeeMode as string) === 'TRANSPARENT' ? 'danger' : 'secondary'}
                    size="sm"
                    onClick={() => updateFlags.mutate({ id: ev.id as string, operatorFeeMode: (ev.operatorFeeMode as string) === 'TRANSPARENT' ? 'ABSORB' : 'TRANSPARENT' })}
                    isLoading={updateFlags.isLoading}
                    title={(ev.operatorFeeMode as string) === 'TRANSPARENT' ? 'Acheteur paie les frais — cliquer pour basculer en Absorbés' : 'Frais absorbés par l\'organisateur — cliquer pour basculer en Répercutés'}
                  >
                    {(ev.operatorFeeMode as string) === 'TRANSPARENT' ? '2,5% → Acheteur' : '2,5% → Organisateur'}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => downloadEventQR(ev.id as string, ev.title as string)}
                    isLoading={qrDownloading === ev.id}
                    title="Télécharger le QR code de l'événement"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Télécharger QR
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => cancelEvent.mutate(ev.id as string)}
                    isLoading={cancelEvent.isLoading}
                  >
                    <Ban className="w-3.5 h-3.5" />
                    Retirer
                  </Button>
                </div>
                </div>

                {/* ── Panneau Rapport ── */}
                {reportEventId === (ev.id as string) && (
                  <div className="pt-3 border-t border-white/10 space-y-3">
                    {/* Progression globale */}
                    <div>
                      <div className="flex justify-between text-xs text-white/50 mb-1.5">
                        <span>Billets vendus</span>
                        <span><span className="text-white font-semibold">{totalSold}</span> / {totalCap} places — <span className="text-violet-neon font-semibold">{soldPct}%</span></span>
                      </div>
                      <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div className="h-full bg-violet-neon rounded-full transition-all" style={{ width: `${soldPct}%` }} />
                      </div>
                    </div>
                    {/* KPIs revenus */}
                    <div className="grid grid-cols-3 gap-2">
                      <div className="bg-white/5 rounded-xl p-2.5 text-center">
                        <p className="text-white/40 text-xs mb-1">Revenus bruts</p>
                        <p className="text-white text-sm font-bold">{formatPrice(grossRevenue, 'FCFA', '0 FCFA')}</p>
                      </div>
                      <div className="bg-rose-neon/5 rounded-xl p-2.5 text-center border border-rose-neon/10">
                        <p className="text-white/40 text-xs mb-1">Commission ({Math.round(commRate * 100)}%)</p>
                        <p className="text-rose-neon text-sm font-bold">{formatPrice(platformCommission, 'FCFA', '0 FCFA')}</p>
                      </div>
                      <div className="bg-cyan-neon/5 rounded-xl p-2.5 text-center border border-cyan-neon/10">
                        <p className="text-white/40 text-xs mb-1">Organisateur</p>
                        <p className="text-cyan-neon text-sm font-bold">{formatPrice(organizerAmt, 'FCFA', '0 FCFA')}</p>
                      </div>
                    </div>
                    {/* Détail par catégorie */}
                    {cats.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-white/30 text-xs uppercase tracking-widest font-semibold">Par catégorie</p>
                        {cats.map((cat, i) => {
                          const catPct = cat.quantityTotal > 0 ? Math.round((cat.quantitySold / cat.quantityTotal) * 100) : 0;
                          return (
                            <div key={i} className="flex items-center gap-2 text-xs">
                              <span className="text-white/70 flex-1 truncate">{cat.name}</span>
                              <span className="text-white/40 whitespace-nowrap">{cat.quantitySold} / {cat.quantityTotal}</span>
                              <div className="w-20 h-1.5 bg-white/10 rounded-full overflow-hidden flex-shrink-0">
                                <div className="h-full bg-violet-neon/60 rounded-full" style={{ width: `${catPct}%` }} />
                              </div>
                              <span className="text-white/60 w-20 text-right flex-shrink-0">{formatPrice(Number(cat.price) * cat.quantitySold, 'FCFA', '0 FCFA')}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    <p className="text-white/20 text-xs">* Estimations calculées sur montant net après frais opérateur (2,5%)</p>
                  </div>
                )}
              </motion.div>
            );
          })}

          {/* ── Événements terminés ── */}
          {(completedEventsData?.events?.length ?? 0) > 0 && (
            <div className="mt-6">
              <h2 className="font-bebas text-xl tracking-wider text-white/50 mb-4 flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-white/20" />
                Événements terminés
                <span className="min-w-5 h-5 px-1 bg-white/10 text-white/40 rounded-full text-xs flex items-center justify-center font-bold border border-white/10">
                  {completedEventsData.events.length}
                </span>
              </h2>
              {completedEventsLoading ? (
                <div className="space-y-3">{[1,2].map((i) => <SkeletonCard key={i} lines={3} />)}</div>
              ) : (
                <div className="space-y-3">
                  {completedEventsData.events.map((ev: Record<string, unknown>) => {
                    const org = ev.organizer as Record<string, unknown>;
                    const cats = (ev.ticketCategories as Array<{ name: string; price: number; quantityTotal: number; quantitySold: number }>) ?? [];
                    const totalSold = cats.reduce((s, c) => s + c.quantitySold, 0);
                    const totalCap  = cats.reduce((s, c) => s + c.quantityTotal, 0);
                    const grossRevenue = cats.reduce((s, c) => s + Number(c.price) * c.quantitySold, 0);
                    const netRevenue = Math.floor(grossRevenue / 1.025);
                    const commRate = Number(ev.commissionRate ?? 0.07);
                    const platformCommission = Math.round(netRevenue * commRate);
                    const organizerAmt = netRevenue - platformCommission;
                    const soldPct = totalCap > 0 ? Math.round((totalSold / totalCap) * 100) : 0;
                    return (
                      <motion.div
                        key={ev.id as string}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="glass-card p-4 flex flex-col gap-3 border border-white/5 opacity-80"
                      >
                        {/* Header */}
                        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                          <div className="w-full sm:w-20 h-20 flex-shrink-0 rounded-xl overflow-hidden">
                            {(ev.coverImageUrl as string) ? (
                              <img src={ev.coverImageUrl as string} alt="" className="w-full h-full object-cover grayscale opacity-60" />
                            ) : (
                              <div className="w-full h-full bg-white/5 flex items-center justify-center">
                                <span className="text-white/20 text-xs">—</span>
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <h3 className="font-bebas text-lg tracking-wide text-white/70 truncate">{ev.title as string}</h3>
                              <span className="text-xs px-2 py-0.5 rounded-full bg-white/10 text-white/40">TERMINÉ</span>
                            </div>
                            <p className="text-white/30 text-xs">{org?.companyName as string} · {formatEventDate(ev.eventDate as string)}</p>
                            <p className="text-white/20 text-xs font-mono mt-0.5">({Math.round(Number(ev.commissionRate) * 100)}% commission)</p>
                          </div>
                        </div>

                        {/* Rapport toujours visible */}
                        <div className="pt-3 border-t border-white/10 space-y-3">
                          <div>
                            <div className="flex justify-between text-xs text-white/50 mb-1.5">
                              <span>Billets vendus</span>
                              <span><span className="text-white font-semibold">{totalSold}</span> / {totalCap} places — <span className="text-violet-neon font-semibold">{soldPct}%</span></span>
                            </div>
                            <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                              <div className="h-full bg-violet-neon/50 rounded-full" style={{ width: `${soldPct}%` }} />
                            </div>
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <div className="bg-white/5 rounded-xl p-2.5 text-center">
                              <p className="text-white/40 text-xs mb-1">Revenus bruts</p>
                              <p className="text-white text-sm font-bold">{formatPrice(grossRevenue, 'FCFA', '0 FCFA')}</p>
                            </div>
                            <div className="bg-rose-neon/5 rounded-xl p-2.5 text-center border border-rose-neon/10">
                              <p className="text-white/40 text-xs mb-1">Commission ({Math.round(commRate * 100)}%)</p>
                              <p className="text-rose-neon text-sm font-bold">{formatPrice(platformCommission, 'FCFA', '0 FCFA')}</p>
                            </div>
                            <div className="bg-cyan-neon/5 rounded-xl p-2.5 text-center border border-cyan-neon/10">
                              <p className="text-white/40 text-xs mb-1">Organisateur</p>
                              <p className="text-cyan-neon text-sm font-bold">{formatPrice(organizerAmt, 'FCFA', '0 FCFA')}</p>
                            </div>
                          </div>
                          {cats.length > 0 && (
                            <div className="space-y-2">
                              <p className="text-white/30 text-xs uppercase tracking-widest font-semibold">Par catégorie</p>
                              {cats.map((cat, i) => {
                                const catPct = cat.quantityTotal > 0 ? Math.round((cat.quantitySold / cat.quantityTotal) * 100) : 0;
                                return (
                                  <div key={i} className="flex items-center gap-2 text-xs">
                                    <span className="text-white/70 flex-1 truncate">{cat.name}</span>
                                    <span className="text-white/40 whitespace-nowrap">{cat.quantitySold} / {cat.quantityTotal}</span>
                                    <div className="w-20 h-1.5 bg-white/10 rounded-full overflow-hidden flex-shrink-0">
                                      <div className="h-full bg-violet-neon/60 rounded-full" style={{ width: `${catPct}%` }} />
                                    </div>
                                    <span className="text-white/60 w-20 text-right flex-shrink-0">{formatPrice(Number(cat.price) * cat.quantitySold, 'FCFA', '0 FCFA')}</span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                          <p className="text-white/20 text-xs">* Estimations calculées sur montant net après frais opérateur (2,5%)</p>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── Users tab ── */}
      {tab === 'users' && (
        <div>
          {/* Role filter */}
          <div className="flex gap-1.5 mb-4 flex-wrap">
            {['', 'BUYER', 'ORGANIZER', 'SCANNER', 'ADMIN'].map((r) => (
              <button
                key={r}
                onClick={() => setUserRoleFilter(r)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                  userRoleFilter === r
                    ? 'bg-neon-gradient text-white'
                    : 'bg-bg-card border border-violet-neon/20 text-white/50 hover:text-white'
                }`}
              >
                {r || 'Tous'}
              </button>
            ))}
          </div>

          {usersLoading ? (
            <SkeletonTable rows={6} />
          ) : (
            <div className="glass-card overflow-hidden">
              <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/5 text-white/30 text-[10px] uppercase tracking-widest">
                    <th className="px-4 py-2.5 w-9">
                      <button
                        onClick={() => {
                          const allIds = (usersData?.users ?? [])
                            .filter((u: Record<string, unknown>) => (u.role as string) !== 'ADMIN')
                            .map((u: Record<string, unknown>) => u.id as string);
                          const allSelected = allIds.every((id: string) => selectedUserIds.has(id));
                          setSelectedUserIds(allSelected ? new Set() : new Set(allIds));
                        }}
                        className="text-white/30 hover:text-violet-neon transition-colors"
                      >
                        {(usersData?.users ?? [])
                          .filter((u: Record<string, unknown>) => (u.role as string) !== 'ADMIN')
                          .every((u: Record<string, unknown>) => selectedUserIds.has(u.id as string)) && selectedUserIds.size > 0
                          ? <CheckSquare className="w-3.5 h-3.5 text-violet-neon" />
                          : <Square className="w-3.5 h-3.5" />
                        }
                      </button>
                    </th>
                    <th className="text-left px-4 py-2.5">Utilisateur</th>
                    <th className="text-center px-4 py-2.5 w-14">Statut</th>
                    <th className="px-3 py-2.5 w-8" />
                  </tr>
                </thead>
                <tbody>
                  {(usersData?.users ?? []).map((u: Record<string, unknown>) => {
                    const uid = u.id as string;
                    const isExpanded = expandedUserId === uid;
                    const org = (u.role as string) === 'ORGANIZER' ? (u as Record<string, unknown>).organizer as Record<string, unknown> | null : null;
                    return (
                      <React.Fragment key={uid}>
                        <tr
                          className={`border-b border-white/5 transition-colors ${(u.role as string) !== 'ADMIN' ? 'cursor-pointer' : ''} ${isExpanded ? 'bg-white/[0.03]' : 'hover:bg-white/[0.02]'}`}
                          onClick={() => { if ((u.role as string) !== 'ADMIN') setExpandedUserId(isExpanded ? null : uid); }}
                        >
                          <td className="px-4 py-3 w-9" onClick={(e) => e.stopPropagation()}>
                            {(u.role as string) !== 'ADMIN' && (
                              <button
                                onClick={() => {
                                  setSelectedUserIds((prev) => {
                                    const next = new Set(prev);
                                    next.has(uid) ? next.delete(uid) : next.add(uid);
                                    return next;
                                  });
                                }}
                                className="text-white/30 hover:text-violet-neon transition-colors"
                              >
                                {selectedUserIds.has(uid)
                                  ? <CheckSquare className="w-3.5 h-3.5 text-violet-neon" />
                                  : <Square className="w-3.5 h-3.5" />
                                }
                              </button>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <span className="text-white text-sm font-medium">{u.firstName as string} {u.lastName as string}</span>
                              <RoleBadge role={u.role as string} />
                            </div>
                            <p className="text-white/35 text-xs mt-0.5">{(u.email as string) || (u.phone as string)}</p>
                            {org && <p className="text-violet-neon/60 text-[11px] mt-0.5">{org.companyName as string}</p>}
                          </td>
                          <td className="px-4 py-3 text-center">
                            {u.isActive
                              ? <span className="inline-block w-2 h-2 rounded-full bg-green-400" />
                              : <span className="inline-block w-2 h-2 rounded-full bg-rose-500" />
                            }
                          </td>
                          <td className="px-4 py-3 text-right">
                            {(u.role as string) !== 'ADMIN' && (
                              <ChevronDown className={`w-4 h-4 text-white/35 transition-transform duration-200 inline-block ${isExpanded ? 'rotate-180' : ''}`} />
                            )}
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr className="border-b border-white/5 bg-white/[0.015]">
                            <td colSpan={4} className="px-5 py-3">
                              <div className="flex flex-wrap items-center gap-2">
                                <Button
                                  variant={u.isActive ? 'danger' : 'secondary'}
                                  size="sm"
                                  onClick={() => toggleUser.mutate({ id: uid, isActive: !u.isActive })}
                                  isLoading={toggleUser.isLoading}
                                >
                                  {u.isActive ? 'Bloquer' : 'Activer'}
                                </Button>
                                {org && (
                                  <>
                                    {org.kycDocumentUrl ? (
                                      <a
                                        href={/\.(jpg|jpeg|png|webp)$/i.test(org.kycDocumentUrl as string) || (org.kycDocumentUrl as string).includes('/image/upload/')
                                          ? (org.kycDocumentUrl as string)
                                          : `https://docs.google.com/viewer?url=${encodeURIComponent(org.kycDocumentUrl as string)}&embedded=true`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-violet-neon/10 text-violet-neon text-xs font-semibold border border-violet-neon/20 hover:bg-violet-neon/20 transition-colors"
                                      >
                                        <FileSearch className="w-3.5 h-3.5" />
                                        KYC
                                      </a>
                                    ) : (
                                      <span className="text-xs text-white/25 italic">Pas de KYC</span>
                                    )}
                                    <Button
                                      variant={org.isApproved ? 'danger' : 'primary'}
                                      size="sm"
                                      onClick={() => approveOrganizer.mutate({ organizerId: org.id as string, isApproved: !org.isApproved, skipKycCheck: true })}
                                      isLoading={approveOrganizer.isLoading}
                                    >
                                      {org.isApproved ? 'Désapprouver' : 'Approuver'}
                                    </Button>
                                    <Button
                                      variant={org.isCertified ? 'danger' : 'secondary'}
                                      size="sm"
                                      onClick={() => certifyOrganizer.mutate({ organizerId: org.id as string, isCertified: !org.isCertified })}
                                      isLoading={certifyOrganizer.isLoading}
                                    >
                                      {org.isCertified ? 'Retirer certif.' : 'Certifier'}
                                    </Button>
                                  </>
                                )}
                                {(u.firstName as string) !== 'Compte' && (
                                  <button
                                    onClick={() => {
                                      if (window.confirm(`Anonymiser ${u.firstName} ${u.lastName} ? Cette action est irréversible.`)) {
                                        anonymizeUserMutation.mutate(uid);
                                      }
                                    }}
                                    className="text-xs text-white/25 hover:text-rose-neon transition-colors ml-1"
                                  >
                                    Anonymiser (RGPD)
                                  </button>
                                )}
                                <span className="ml-auto text-[11px] text-white/25 font-mono">
                                  {(u.phone as string) || '—'} · {new Date(u.createdAt as string).toLocaleDateString('fr-FR')}
                                </span>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
              </div>
              <div className="px-4 py-2.5 border-t border-white/5 text-xs text-white/30">
                {usersData?.total ?? 0} utilisateur{(usersData?.total ?? 0) > 1 ? 's' : ''}
              </div>
            </div>
          )}

          {/* Barre d'actions en masse */}
          {selectedUserIds.size > 0 && (
            <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex flex-wrap items-center gap-2 sm:gap-3 glass-card px-4 sm:px-5 py-3 border border-violet-neon/30 shadow-neon rounded-2xl max-w-[calc(100vw-2rem)]">
              <span className="text-sm text-white/60 font-semibold whitespace-nowrap">
                {selectedUserIds.size} sélectionné{selectedUserIds.size > 1 ? 's' : ''}
              </span>
              <div className="w-px h-5 bg-white/10" />
              <button
                onClick={() => bulkToggleUsersMutation.mutate({ action: 'activate', ids: Array.from(selectedUserIds) })}
                disabled={bulkToggleUsersMutation.isLoading}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-green-500/10 border border-green-500/30 text-green-400 text-xs font-semibold hover:bg-green-500/20 transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                Activer ({selectedUserIds.size})
              </button>
              <button
                onClick={() => bulkToggleUsersMutation.mutate({ action: 'deactivate', ids: Array.from(selectedUserIds) })}
                disabled={bulkToggleUsersMutation.isLoading}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-rose-neon/10 border border-rose-neon/30 text-rose-neon text-xs font-semibold hover:bg-rose-neon/20 transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                <Ban className="w-3.5 h-3.5" />
                Désactiver ({selectedUserIds.size})
              </button>
              <button
                onClick={() => setSelectedUserIds(new Set())}
                className="text-white/30 hover:text-white transition-colors ml-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}


      {/* ── Scanners tab ── */}
      {tab === 'scanners' && (
        <div>
          <div className="flex items-center justify-between gap-3 mb-5">
            <p className="text-white/40 text-sm">Créez des comptes scanner et assignez-les à un événement.</p>
            <Button variant="secondary" size="sm" className="flex-shrink-0" onClick={() => { setShowScannerForm((v) => !v); setCreatedScannerCreds(null); }}>
              {showScannerForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {showScannerForm ? 'Annuler' : 'Nouveau scanner'}
            </Button>
          </div>

          {/* Credentials block */}
          <AnimatePresence>
            {createdScannerCreds && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden mb-4"
              >
                <div className="p-4 bg-green-500/10 border border-green-500/30 rounded-xl">
                  <div className="flex items-center gap-2 mb-3">
                    <CheckCircle className="w-5 h-5 text-green-400" />
                    <p className="text-green-400 font-semibold text-sm">Compte scanner créé — transmettez ces identifiants à l'agent</p>
                  </div>
                  <div className="space-y-1.5 text-sm font-mono">
                    <div className="flex justify-between bg-bg-secondary rounded-lg px-3 py-2">
                      <span className="text-white/40">Téléphone</span>
                      <span className="text-white">{createdScannerCreds.phone}</span>
                    </div>
                    <div className="flex justify-between bg-bg-secondary rounded-lg px-3 py-2">
                      <span className="text-white/40">Mot de passe</span>
                      <div className="flex items-center gap-2">
                        <span className="text-white">{showScannerPassword ? createdScannerCreds.password : '••••••••'}</span>
                        <button onClick={() => setShowScannerPassword((v) => !v)} className="text-white/40 hover:text-white">
                          {showScannerPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  </div>
                  <button onClick={() => setCreatedScannerCreds(null)} className="mt-3 text-xs text-white/30 hover:text-white/60">Masquer</button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Creation form */}
          <AnimatePresence>
            {showScannerForm && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden mb-5"
              >
                <div className="glass-card p-5 border border-cyan-neon/20 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Prénom */}
                  <div>
                    <label className="text-xs text-white/40 uppercase tracking-widest block mb-1.5">Prénom</label>
                    <input
                      type="text"
                      autoComplete="off"
                      value={scannerForm.firstName}
                      onChange={(e) => setScannerForm((f) => ({ ...f, firstName: e.target.value }))}
                      placeholder="Prénom"
                      className="w-full bg-bg-secondary border border-violet-neon/20 rounded-xl px-3 py-2.5 text-white text-sm placeholder-white/20 focus:outline-none focus:border-violet-neon transition-colors"
                    />
                  </div>
                  {/* Nom */}
                  <div>
                    <label className="text-xs text-white/40 uppercase tracking-widest block mb-1.5">Nom</label>
                    <input
                      type="text"
                      autoComplete="off"
                      value={scannerForm.lastName}
                      onChange={(e) => setScannerForm((f) => ({ ...f, lastName: e.target.value }))}
                      placeholder="Nom"
                      className="w-full bg-bg-secondary border border-violet-neon/20 rounded-xl px-3 py-2.5 text-white text-sm placeholder-white/20 focus:outline-none focus:border-violet-neon transition-colors"
                    />
                  </div>
                  {/* Téléphone */}
                  <div className="sm:col-span-2">
                    <label className="text-xs text-white/40 uppercase tracking-widest block mb-1.5">Téléphone</label>
                    <input
                      type="tel"
                      autoComplete="off"
                      value={scannerForm.phone}
                      onChange={(e) => setScannerForm((f) => ({ ...f, phone: e.target.value }))}
                      placeholder="07 00 00 00"
                      className="w-full bg-bg-secondary border border-violet-neon/20 rounded-xl px-3 py-2.5 text-white text-sm placeholder-white/20 focus:outline-none focus:border-violet-neon transition-colors"
                    />
                  </div>
                  {/* Mot de passe */}
                  <div>
                    <label className="text-xs text-white/40 uppercase tracking-widest block mb-1.5">Mot de passe</label>
                    <div className="relative">
                      <input
                        type={showScannerPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={scannerForm.password}
                        onChange={(e) => setScannerForm((f) => ({ ...f, password: e.target.value }))}
                        placeholder="Min. 8 caractères"
                        className="w-full bg-bg-secondary border border-violet-neon/20 rounded-xl px-3 py-2.5 pr-10 text-white text-sm placeholder-white/20 focus:outline-none focus:border-violet-neon transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowScannerPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/70 transition-colors"
                      >
                        {showScannerPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  {/* Confirmer mot de passe */}
                  <div>
                    <label className="text-xs text-white/40 uppercase tracking-widest block mb-1.5">Confirmer le mot de passe</label>
                    <div className="relative">
                      <input
                        type={showScannerConfirmPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={scannerForm.confirmPassword}
                        onChange={(e) => setScannerForm((f) => ({ ...f, confirmPassword: e.target.value }))}
                        placeholder="Répéter le mot de passe"
                        className={`w-full bg-bg-secondary border rounded-xl px-3 py-2.5 pr-10 text-white text-sm placeholder-white/20 focus:outline-none transition-colors ${
                          scannerForm.confirmPassword && scannerForm.confirmPassword !== scannerForm.password
                            ? 'border-rose-neon/60 focus:border-rose-neon'
                            : 'border-violet-neon/20 focus:border-violet-neon'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowScannerConfirmPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/70 transition-colors"
                      >
                        {showScannerConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {scannerForm.confirmPassword && scannerForm.confirmPassword !== scannerForm.password && (
                      <p className="text-xs text-rose-neon mt-1">Les mots de passe ne correspondent pas</p>
                    )}
                  </div>
                  {/* Événements */}
                  <div className="sm:col-span-2">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs text-white/40 uppercase tracking-widest">
                        Événements assignés
                        {scannerForm.eventIds.length > 0 && (
                          <span className="ml-2 text-cyan-neon normal-case tracking-normal">{scannerForm.eventIds.length} sélectionné{scannerForm.eventIds.length > 1 ? 's' : ''}</span>
                        )}
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const allIds = (publishedEventsData ?? []).map((ev: Record<string, unknown>) => ev.id as string);
                          const allSelected = scannerForm.eventIds.length === allIds.length;
                          setScannerForm((f) => ({ ...f, eventIds: allSelected ? [] : allIds }));
                        }}
                        className="text-xs text-violet-neon hover:text-white transition-colors"
                      >
                        {scannerForm.eventIds.length === (publishedEventsData ?? []).length && (publishedEventsData ?? []).length > 0 ? 'Désélectionner tout' : 'Tout'}
                      </button>
                    </div>
                    <div className="border border-violet-neon/20 rounded-xl overflow-hidden max-h-48 overflow-y-auto bg-bg-secondary">
                      {(publishedEventsData ?? []).length === 0 ? (
                        <p className="text-white/30 text-sm px-3 py-3">Aucun événement disponible</p>
                      ) : (
                        (publishedEventsData ?? []).map((ev: Record<string, unknown>) => {
                          const id = ev.id as string;
                          const checked = scannerForm.eventIds.includes(id);
                          return (
                            <label
                              key={id}
                              className={`flex items-center gap-3 px-3 py-2.5 cursor-pointer transition-colors hover:bg-white/5 ${checked ? 'bg-violet-neon/10' : ''}`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => setScannerForm((f) => ({
                                  ...f,
                                  eventIds: checked
                                    ? f.eventIds.filter((eid) => eid !== id)
                                    : [...f.eventIds, id],
                                }))}
                                className="accent-violet-neon w-4 h-4 flex-shrink-0"
                              />
                              <span className="text-sm text-white/80 truncate">{ev.title as string}</span>
                            </label>
                          );
                        })
                      )}
                    </div>
                  </div>
                  <div className="sm:col-span-2 flex justify-end">
                    <Button
                      variant="primary"
                      size="md"
                      onClick={() => createScanner.mutate(scannerForm)}
                      isLoading={createScanner.isLoading}
                      disabled={
                        !scannerForm.firstName ||
                        !scannerForm.lastName ||
                        !scannerForm.phone ||
                        !scannerForm.password ||
                        scannerForm.password !== scannerForm.confirmPassword ||
                        scannerForm.eventIds.length === 0
                      }
                    >
                      <ScanLine className="w-4 h-4" />
                      Créer le compte scanner
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Scanner list */}
          {scannersLoading ? (
            <SkeletonTable rows={4} />
          ) : !scannersData?.length ? (
            <div className="glass-card p-16 text-center">
              <ScanLine className="w-12 h-12 text-white/10 mx-auto mb-3" />
              <p className="text-white/40">Aucun agent de scan créé</p>
            </div>
          ) : (
            <div className="glass-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/5 text-white/40 text-xs uppercase tracking-widest">
                      <th className="text-left px-5 py-3">Agent</th>
                      <th className="text-left px-5 py-3 hidden sm:table-cell">Téléphone</th>
                      <th className="text-left px-5 py-3 hidden md:table-cell">Événements assignés</th>
                      <th className="text-center px-5 py-3 hidden sm:table-cell">Scans</th>
                      <th className="text-center px-5 py-3">Statut</th>
                      <th className="px-5 py-3" />
                    </tr>
                  </thead>
                  <tbody>
                    {scannersData.map((s) => (
                      <tr key={s.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                        <td className="px-4 sm:px-5 py-4">
                          <p className="text-white font-semibold text-sm">{s.user.firstName} {s.user.lastName}</p>
                          {s.user.email && <p className="text-white/30 text-xs mt-0.5 hidden sm:block">{s.user.email}</p>}
                        </td>
                        <td className="px-5 py-4 text-white/60 text-xs font-mono hidden sm:table-cell">{s.user.phone || '—'}</td>
                        <td className="px-5 py-4 hidden md:table-cell">
                          <div className="flex flex-wrap gap-1 max-w-[260px]">
                            {s.events.slice(0, 3).map((ev) => (
                              <span key={ev.id} className="text-[11px] px-2 py-0.5 rounded-full bg-violet-neon/10 text-violet-neon border border-violet-neon/20 truncate max-w-[140px]" title={ev.title}>
                                {ev.title}
                              </span>
                            ))}
                            {s.events.length > 3 && (
                              <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/5 text-white/40">
                                +{s.events.length - 3}
                              </span>
                            )}
                            {s.events.length === 0 && <span className="text-white/20 text-xs">Aucun</span>}
                          </div>
                        </td>
                        <td className="px-5 py-4 text-center hidden sm:table-cell">
                          <p className="text-white font-semibold">{s.scanCount}</p>
                          <p className="text-white/30 text-xs">{s.validScanCount} valides</p>
                        </td>
                        <td className="px-4 sm:px-5 py-4 text-center">
                          {s.user.isActive ? (
                            <span className="text-xs px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-green-500/20 text-green-400 font-semibold whitespace-nowrap">Actif</span>
                          ) : (
                            <span className="text-xs px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-rose-neon/20 text-rose-neon font-semibold whitespace-nowrap">Bloqué</span>
                          )}
                        </td>
                        <td className="px-4 sm:px-5 py-4">
                          <div className="flex items-center gap-1.5 sm:gap-2 justify-end">
                            <Button
                              variant={s.user.isActive ? 'danger' : 'secondary'}
                              size="sm"
                              onClick={() => toggleScannerMutation.mutate({ id: s.id, isActive: !s.user.isActive })}
                              isLoading={toggleScannerMutation.isLoading}
                            >
                              {s.user.isActive ? 'Bloquer' : 'Activer'}
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => setEditingScanner(s)}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-5 py-3 border-t border-white/5 text-xs text-white/30">
                {scannersData.length} agent{scannersData.length > 1 ? 's' : ''} de scan
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Agents POS tab ── */}
      {tab === 'agents' && (
        <div>
          <div className="flex items-center justify-between gap-3 mb-5">
            <p className="text-white/40 text-sm">Créez des points de vente officiels BilletGab (par code d'accès) et assignez-les à des événements — y compris des événements déjà couverts par les vendeurs propres de l'organisateur.</p>
            <Button variant="secondary" size="sm" className="flex-shrink-0" onClick={() => { setShowAgentForm((v) => !v); setCreatedAgentCode(null); }}>
              {showAgentForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {showAgentForm ? 'Annuler' : 'Nouveau point de vente'}
            </Button>
          </div>

          {/* Payment method report — plateforme entière, filtrable par organisateur */}
          {posReport && (
            <div className="glass-card p-4 sm:p-5 mb-5">
              <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
                <p className="text-white/40 text-xs uppercase tracking-widest">Ventes POS — par moyen de paiement</p>
                <select
                  value={posReportOrganizerId}
                  onChange={(e) => setPosReportOrganizerId(e.target.value)}
                  className="bg-bg-secondary border border-violet-neon/20 rounded-lg px-2.5 py-1.5 text-xs text-white/70 focus:outline-none focus:border-violet-neon transition-colors"
                >
                  <option value="">Tous les organisateurs</option>
                  {posReportOrganizers.map((o) => (
                    <option key={o.id} value={o.id}>{o.companyName}</option>
                  ))}
                </select>
              </div>
              {posReport.totalCount === 0 ? (
                <p className="text-white/20 text-sm py-2">Aucune vente POS {posReportOrganizerId ? 'pour cet organisateur' : ''}.</p>
              ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl border border-white/10 p-3 flex items-center gap-3">
                  <Banknote className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-white font-semibold text-sm">{formatPrice(posReport.breakdown.CASH.totalAmount, 'FCFA', '0 FCFA')}</p>
                    <p className="text-white/30 text-xs">Espèces · {posReport.breakdown.CASH.count} vente{posReport.breakdown.CASH.count > 1 ? 's' : ''}</p>
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 p-3 flex items-center gap-3">
                  <CreditCard className="w-5 h-5 text-red-400 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-white font-semibold text-sm">{formatPrice(posReport.breakdown.AIRTEL_MONEY.totalAmount, 'FCFA', '0 FCFA')}</p>
                    <p className="text-white/30 text-xs">Airtel Money · {posReport.breakdown.AIRTEL_MONEY.count} vente{posReport.breakdown.AIRTEL_MONEY.count > 1 ? 's' : ''}</p>
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 p-3 flex items-center gap-3">
                  <CreditCard className="w-5 h-5 text-orange-400 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-white font-semibold text-sm">{formatPrice(posReport.breakdown.MOOV_MONEY.totalAmount, 'FCFA', '0 FCFA')}</p>
                    <p className="text-white/30 text-xs">Moov Money · {posReport.breakdown.MOOV_MONEY.count} vente{posReport.breakdown.MOOV_MONEY.count > 1 ? 's' : ''}</p>
                  </div>
                </div>
              </div>
              )}
              {posReport.totalCount > 0 && (
                <p className="text-white/50 text-xs mt-3 text-right">Total : {formatPrice(posReport.totalAmount, 'FCFA', '0 FCFA')} ({posReport.totalCount} vente{posReport.totalCount > 1 ? 's' : ''})</p>
              )}
            </div>
          )}

          {/* Access code reveal block */}
          <AnimatePresence>
            {createdAgentCode && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden mb-4">
                <div className="p-4 bg-green-500/10 border border-green-500/30 rounded-xl">
                  <div className="flex items-center gap-2 mb-3">
                    <CheckCircle className="w-5 h-5 text-green-400" />
                    <p className="text-green-400 font-semibold text-sm">Point de vente créé — communiquez ce code au vendeur</p>
                  </div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="font-mono text-2xl tracking-widest text-white bg-bg-secondary px-4 py-2.5 rounded-xl border border-green-500/30">{createdAgentCode}</span>
                    <button
                      onClick={() => { navigator.clipboard.writeText(createdAgentCode); setCopiedAgentCode(true); setTimeout(() => setCopiedAgentCode(false), 2000); }}
                      className="flex items-center gap-1.5 text-sm font-semibold text-green-400 hover:text-green-300 transition-colors"
                    >
                      {copiedAgentCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      {copiedAgentCode ? 'Copié !' : 'Copier'}
                    </button>
                  </div>
                  <p className="text-white/40 text-xs mt-2">Connexion : billetgab.com/acces — le code suffit, pas de téléphone ni mot de passe.</p>
                  <button onClick={() => setCreatedAgentCode(null)} className="mt-3 text-xs text-white/30 hover:text-white/60">Masquer</button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Creation form */}
          <AnimatePresence>
            {showAgentForm && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden mb-5">
                <div className="glass-card p-5 border border-violet-neon/20 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="text-xs text-white/40 uppercase tracking-widest block mb-1.5">Nom du point de vente</label>
                    <input type="text" autoComplete="off" value={agentForm.firstName} onChange={(e) => setAgentForm((f) => ({ ...f, firstName: e.target.value }))} placeholder="ex. Kiosque Centre-ville"
                      className="w-full bg-bg-secondary border border-violet-neon/20 rounded-xl px-3 py-2.5 text-white text-sm placeholder-white/20 focus:outline-none focus:border-violet-neon transition-colors" />
                  </div>
                  <div className="sm:col-span-2">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs text-white/40 uppercase tracking-widest">
                        Événements assignés
                        {agentForm.eventIds.length > 0 && <span className="ml-2 text-violet-neon normal-case tracking-normal">{agentForm.eventIds.length} sélectionné{agentForm.eventIds.length > 1 ? 's' : ''}</span>}
                      </label>
                      <button type="button"
                        onClick={() => { const allIds = (publishedEventsData ?? []).map((ev: Record<string, unknown>) => ev.id as string); setAgentForm((f) => ({ ...f, eventIds: f.eventIds.length === allIds.length ? [] : allIds })); }}
                        className="text-xs text-violet-neon hover:text-white transition-colors">
                        {agentForm.eventIds.length === (publishedEventsData ?? []).length && (publishedEventsData ?? []).length > 0 ? 'Désélectionner tout' : 'Tout'}
                      </button>
                    </div>
                    <div className="border border-violet-neon/20 rounded-xl overflow-hidden max-h-48 overflow-y-auto bg-bg-secondary">
                      {(publishedEventsData ?? []).length === 0 ? (
                        <p className="text-white/30 text-sm px-3 py-3">Aucun événement disponible</p>
                      ) : (
                        (publishedEventsData ?? []).map((ev: Record<string, unknown>) => {
                          const id = ev.id as string;
                          const checked = agentForm.eventIds.includes(id);
                          return (
                            <label key={id} className={`flex items-center gap-3 px-3 py-2.5 cursor-pointer transition-colors hover:bg-white/5 ${checked ? 'bg-violet-neon/10' : ''}`}>
                              <input type="checkbox" checked={checked} onChange={() => setAgentForm((f) => ({ ...f, eventIds: checked ? f.eventIds.filter((eid) => eid !== id) : [...f.eventIds, id] }))} className="accent-violet-neon w-4 h-4 flex-shrink-0" />
                              <span className="text-sm text-white/80 truncate">{ev.title as string}</span>
                            </label>
                          );
                        })
                      )}
                    </div>
                  </div>
                  <div className="sm:col-span-2 flex justify-end">
                    <Button variant="primary" size="md" onClick={() => createAgent.mutate(agentForm)} isLoading={createAgent.isLoading}
                      disabled={!agentForm.firstName.trim()}>
                      <ShoppingBag className="w-4 h-4" />
                      Créer le point de vente
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Agents list */}
          {agentsLoading ? (
            <SkeletonTable rows={4} />
          ) : !agentsData?.length ? (
            <div className="glass-card p-16 text-center">
              <ShoppingBag className="w-12 h-12 text-white/10 mx-auto mb-3" />
              <p className="text-white/40">Aucun agent POS créé</p>
            </div>
          ) : (
            <div className="glass-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/5 text-white/40 text-xs uppercase tracking-widest">
                      <th className="text-left px-5 py-3">Agent / Identifiants</th>
                      <th className="text-left px-5 py-3 hidden md:table-cell">Événements assignés</th>
                      <th className="text-center px-5 py-3 hidden sm:table-cell">Ventes</th>
                      <th className="text-center px-5 py-3">Statut</th>
                      <th className="px-5 py-3" />
                    </tr>
                  </thead>
                  <tbody>
                    {agentsData.map((a) => (
                      <tr key={a.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                        <td className="px-4 sm:px-5 py-4">
                          <p className="text-white font-semibold text-sm">{a.firstName} {a.lastName}</p>
                          {a.accessCode ? (
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="text-violet-neon/80 text-xs font-mono">{a.accessCode}</span>
                              <button
                                onClick={() => regenerateAgentCodeMutation.mutate(a.id)}
                                disabled={regenerateAgentCodeMutation.isLoading}
                                className="text-white/20 hover:text-cyan-neon transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                                title="Régénérer le code"
                              >
                                <RotateCcw className={`w-3 h-3 ${regenerateAgentCodeMutation.isLoading && regenerateAgentCodeMutation.variables === a.id ? 'animate-spin' : ''}`} />
                              </button>
                            </div>
                          ) : (
                            <p className="text-white/40 text-xs mt-0.5 font-mono">{a.phone || '—'}</p>
                          )}
                          {a.scannerPassword && (
                            <p className="text-violet-neon/70 text-xs mt-1 font-mono">
                              MDP : <span className="text-white/80">{a.scannerPassword}</span>
                            </p>
                          )}
                          {a.sales.totalCount === 0 ? (
                            <p className="text-white/20 text-xs mt-1.5">Aucune vente</p>
                          ) : (
                            <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                              <span className="text-xs px-1.5 py-0.5 rounded-md bg-white/5 text-white/60 font-semibold">
                                {a.sales.totalCount} vente{a.sales.totalCount > 1 ? 's' : ''} · {formatPrice(a.sales.totalAmount, 'FCFA', '0 FCFA')}
                              </span>
                              {a.sales.CASH.count > 0 && (
                                <span className="text-xs px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400">
                                  {a.sales.CASH.count} Cash · {formatPrice(a.sales.CASH.totalAmount, 'FCFA', '0 FCFA')}
                                </span>
                              )}
                              {a.sales.AIRTEL_MONEY.count > 0 && (
                                <span className="text-xs px-1.5 py-0.5 rounded-md bg-red-500/10 text-red-400">
                                  {a.sales.AIRTEL_MONEY.count} Airtel · {formatPrice(a.sales.AIRTEL_MONEY.totalAmount, 'FCFA', '0 FCFA')}
                                </span>
                              )}
                              {a.sales.MOOV_MONEY.count > 0 && (
                                <span className="text-xs px-1.5 py-0.5 rounded-md bg-orange-500/10 text-orange-400">
                                  {a.sales.MOOV_MONEY.count} Moov · {formatPrice(a.sales.MOOV_MONEY.totalAmount, 'FCFA', '0 FCFA')}
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-4 hidden md:table-cell">
                          <div className="flex flex-wrap gap-1 max-w-[260px]">
                            {a.agentAssignments.slice(0, 3).map((asgn) => (
                              <div key={asgn.id} className="flex items-center gap-1">
                                <span className="text-[11px] px-2 py-0.5 rounded-full bg-violet-neon/10 text-violet-neon border border-violet-neon/20 truncate max-w-[120px]" title={`${asgn.event.title} — ${asgn.event.organizer?.companyName ?? 'organisateur inconnu'}`}>
                                  {asgn.event.title}
                                </span>
                                <button onClick={() => removeAgentEventMutation.mutate({ agentId: a.id, eventId: asgn.event.id })} className="text-white/20 hover:text-rose-neon transition-colors" title="Retirer">
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                            {a.agentAssignments.length > 3 && <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/5 text-white/40">+{a.agentAssignments.length - 3}</span>}
                            {a.agentAssignments.length === 0 && <span className="text-white/20 text-xs">Aucun</span>}
                          </div>
                        </td>
                        <td className="px-5 py-4 text-center hidden sm:table-cell">
                          <button
                            onClick={() => { setSelectedAgentId(a.id); setSelectedAgentName(`${a.firstName} ${a.lastName}`); }}
                            className="hover:text-violet-neon transition-colors group"
                          >
                            <p className="text-white font-semibold group-hover:text-violet-neon">{a._count.agentOrders}</p>
                            <p className="text-white/30 text-xs group-hover:text-violet-neon/60">vente{a._count.agentOrders !== 1 ? 's' : ''} →</p>
                          </button>
                        </td>
                        <td className="px-4 sm:px-5 py-4 text-center">
                          {a.isActive ? (
                            <span className="text-xs px-2.5 py-1 rounded-full bg-green-500/20 text-green-400 font-semibold">Actif</span>
                          ) : (
                            <span className="text-xs px-2.5 py-1 rounded-full bg-rose-neon/20 text-rose-neon font-semibold">Bloqué</span>
                          )}
                        </td>
                        <td className="px-4 sm:px-5 py-4">
                          <Button variant={a.isActive ? 'danger' : 'secondary'} size="sm"
                            onClick={() => toggleAgentMutation.mutate({ id: a.id, isActive: !a.isActive })}
                            isLoading={toggleAgentMutation.isLoading}>
                            {a.isActive ? 'Bloquer' : 'Activer'}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-5 py-3 border-t border-white/5 text-xs text-white/30">
                {agentsData.length} agent{agentsData.length > 1 ? 's' : ''} POS
              </div>
            </div>
          )}
        </div>
      )}

      {/* ══ OVERLAY : Ventes détaillées d'un agent ══ */}
      {selectedAgentId && (
        <div className="fixed inset-0 z-50 bg-bg/95 backdrop-blur-md flex flex-col">
          <div className="sticky top-0 bg-bg/95 backdrop-blur-md border-b border-violet-neon/20 px-6 py-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-white/40 uppercase tracking-wider mb-0.5">Ventes agent</p>
              <p className="font-bebas text-xl tracking-wider text-violet-neon">{selectedAgentName}</p>
            </div>
            <button onClick={() => setSelectedAgentId(null)} className="p-2 rounded-xl hover:bg-white/5 transition-colors">
              <X className="w-5 h-5 text-white/50" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-6 max-w-4xl mx-auto w-full">
            {agentOrdersLoading ? (
              <div className="text-center py-20 text-white/30">Chargement…</div>
            ) : !agentOrdersData?.length ? (
              <div className="text-center py-20 text-white/30">Aucune vente complétée</div>
            ) : (
              <>
                {/* Résumé */}
                <div className="grid grid-cols-3 gap-3 mb-6">
                  <div className="glass-card p-4 text-center">
                    <p className="text-white/40 text-xs mb-1">Ventes</p>
                    <p className="font-bebas text-3xl text-white">{agentOrdersData.length}</p>
                  </div>
                  <div className="glass-card p-4 text-center">
                    <p className="text-white/40 text-xs mb-1">Total encaissé</p>
                    <p className="font-bebas text-2xl text-white">
                      {agentOrdersData.reduce((s, o) => s + Number(o.totalAmount), 0).toLocaleString('fr-FR')} FCFA
                    </p>
                  </div>
                  <div className="glass-card p-4 text-center">
                    <p className="text-white/40 text-xs mb-1">Net organisateur</p>
                    <p className="font-bebas text-2xl text-violet-neon">
                      {agentOrdersData.reduce((s, o) => s + Number(o.organizerAmount), 0).toLocaleString('fr-FR')} FCFA
                    </p>
                  </div>
                </div>

                {/* Liste des ventes */}
                <div className="flex flex-col gap-2">
                  {agentOrdersData.map((order) => (
                    <div key={order.id} className="glass-card p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-white truncate">{order.buyerName}</p>
                          <p className="text-white/40 text-sm truncate">{order.event.title}</p>
                          <p className="text-white/25 text-xs mt-0.5">
                            {order.orderItems.map(i => `${i.quantity}× ${i.category.name}`).join(', ')}
                          </p>
                          <div className="flex items-center gap-2 mt-1.5">
                            {order.payments[0]?.provider && (
                              <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/5 text-white/40 border border-white/10">
                                {order.payments[0].provider.replace('_', ' ')}
                              </span>
                            )}
                            <span className="text-white/25 text-xs">
                              {new Date(order.createdAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className="font-semibold text-white">{Number(order.totalAmount).toLocaleString('fr-FR')} FCFA</p>
                          <p className="text-violet-neon/70 text-xs">→ {Number(order.organizerAmount).toLocaleString('fr-FR')} orga</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── Refunds tab ── */}
      {tab === 'refunds' && (
        <div>
          <p className="text-white/40 text-sm mb-5">Demandes de remboursement soumises par les acheteurs.</p>
          <h3 className="font-bebas text-xl tracking-wider text-white/60 mb-3">Remboursements commande entière</h3>
          {refundsLoading ? (
            <SkeletonTable rows={4} />
          ) : !refundsData?.length ? (
            <div className="glass-card p-16 text-center">
              <RotateCcw className="w-12 h-12 text-white/10 mx-auto mb-3" />
              <p className="text-white/40">Aucune demande de remboursement</p>
            </div>
          ) : (
            <div className="space-y-3">
              {refundsData.map((order: {
                id: string;
                refundStatus: string;
                refundReason: string | null;
                refundAdminNote: string | null;
                refundRequestedAt: string | null;
                totalAmount: number;
                buyer: { firstName: string; lastName: string; email: string | null; phone: string | null };
                event: { title: string; eventDate: string };
              }) => (
                <div key={order.id} className={`glass-card p-5 border transition-colors ${selectedRefundIds.has(order.id) ? 'border-violet-neon/40 bg-violet-neon/[0.03]' : 'border-white/5'}`}>
                  <div className="flex items-start gap-3">
                    {order.refundStatus === 'REQUESTED' && (
                      <button
                        onClick={() => setSelectedRefundIds((prev) => { const next = new Set(prev); next.has(order.id) ? next.delete(order.id) : next.add(order.id); return next; })}
                        className="text-white/30 hover:text-violet-neon transition-colors mt-0.5 flex-shrink-0"
                      >
                        {selectedRefundIds.has(order.id) ? <CheckSquare className="w-4 h-4 text-violet-neon" /> : <Square className="w-4 h-4" />}
                      </button>
                    )}
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 flex-1">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                          order.refundStatus === 'REQUESTED' ? 'bg-yellow-500/20 text-yellow-400' :
                          order.refundStatus === 'APPROVED' ? 'bg-green-500/20 text-green-400' :
                          'bg-white/10 text-white/40'
                        }`}>
                          {order.refundStatus === 'REQUESTED' ? 'En attente' :
                           order.refundStatus === 'APPROVED' ? 'Approuvé' : 'Refusé'}
                        </span>
                        <span className="font-mono text-cyan-neon text-xs">{formatPrice(order.totalAmount, 'FCFA', '0 FCFA')}</span>
                      </div>
                      <p className="text-white font-semibold truncate">{order.event.title}</p>
                      <p className="text-white/40 text-xs">{formatEventDate(order.event.eventDate)}</p>
                      <p className="text-white/50 text-xs mt-1">
                        {order.buyer.firstName} {order.buyer.lastName}
                        {order.buyer.email ? ` — ${order.buyer.email}` : ''}
                        {order.buyer.phone ? ` — ${order.buyer.phone}` : ''}
                      </p>
                      {order.refundReason && (
                        <p className="text-white/40 text-xs mt-1 italic">"{order.refundReason}"</p>
                      )}
                      {order.refundRequestedAt && (
                        <p className="text-white/25 text-xs mt-0.5">
                          Soumis le {new Date(order.refundRequestedAt).toLocaleDateString('fr-FR')}
                        </p>
                      )}
                    </div>
                    {order.refundStatus === 'REQUESTED' && (
                      <div className="flex gap-2 flex-shrink-0">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => processRefund.mutate({ orderId: order.id, action: 'approve' })}
                          isLoading={processRefund.isLoading}
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          Approuver
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            const note = window.prompt('Motif du refus (optionnel) :') ?? undefined;
                            processRefund.mutate({ orderId: order.id, action: 'reject', adminNote: note });
                          }}
                          isLoading={processRefund.isLoading}
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Rejeter
                        </Button>
                      </div>
                    )}
                  </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Barre d'actions en masse remboursements commandes */}
          {selectedRefundIds.size > 0 && (
            <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex flex-wrap items-center gap-2 sm:gap-3 glass-card px-4 sm:px-5 py-3 border border-violet-neon/30 shadow-neon rounded-2xl max-w-[calc(100vw-2rem)]">
              <span className="text-sm text-white/60 font-semibold whitespace-nowrap">
                {selectedRefundIds.size} commande{selectedRefundIds.size > 1 ? 's' : ''}
              </span>
              <div className="w-px h-5 bg-white/10" />
              <button
                onClick={() => bulkRefundsMutation.mutate({ action: 'approve', ids: Array.from(selectedRefundIds) })}
                disabled={bulkRefundsMutation.isLoading}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-green-500/10 border border-green-500/30 text-green-400 text-xs font-semibold hover:bg-green-500/20 transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                Approuver ({selectedRefundIds.size})
              </button>
              <button
                onClick={() => bulkRefundsMutation.mutate({ action: 'reject', ids: Array.from(selectedRefundIds) })}
                disabled={bulkRefundsMutation.isLoading}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-rose-neon/10 border border-rose-neon/30 text-rose-neon text-xs font-semibold hover:bg-rose-neon/20 transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                <XCircle className="w-3.5 h-3.5" />
                Rejeter ({selectedRefundIds.size})
              </button>
              <button onClick={() => setSelectedRefundIds(new Set())} className="text-white/30 hover:text-white transition-colors ml-1">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* ── Ticket-level refunds ── */}
          <h3 className="font-bebas text-xl tracking-wider text-white/60 mt-10 mb-3">Remboursements billet individuel</h3>
          {ticketRefundsLoading ? (
            <SkeletonTable rows={3} />
          ) : !ticketRefundsData?.length ? (
            <div className="glass-card p-10 text-center">
              <p className="text-white/30 text-sm">Aucune demande de remboursement de billet individuel</p>
            </div>
          ) : (
            <div className="space-y-3">
              {ticketRefundsData.map((ticket: {
                id: string;
                refundStatus: string;
                refundReason: string | null;
                refundAdminNote: string | null;
                refundRequestedAt: string | null;
                buyer: { firstName: string; lastName: string; email: string | null; phone: string | null };
                category: { name: string; event: { title: string; eventDate: string } };
                order: { id: string };
              }) => (
                <div key={ticket.id} className={`glass-card p-4 flex items-start gap-3 transition-colors ${selectedTicketRefundIds.has(ticket.id) ? 'border border-violet-neon/40 bg-violet-neon/[0.03]' : 'border border-white/5'}`}>
                  {ticket.refundStatus === 'REQUESTED' && (
                    <button
                      onClick={() => setSelectedTicketRefundIds((prev) => { const next = new Set(prev); next.has(ticket.id) ? next.delete(ticket.id) : next.add(ticket.id); return next; })}
                      className="text-white/30 hover:text-violet-neon transition-colors mt-0.5 flex-shrink-0"
                    >
                      {selectedTicketRefundIds.has(ticket.id) ? <CheckSquare className="w-4 h-4 text-violet-neon" /> : <Square className="w-4 h-4" />}
                    </button>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                        ticket.refundStatus === 'REQUESTED' ? 'bg-yellow-500/20 text-yellow-400' :
                        ticket.refundStatus === 'APPROVED' ? 'bg-green-500/20 text-green-400' :
                        'bg-white/10 text-white/40'
                      }`}>
                        {ticket.refundStatus === 'REQUESTED' ? 'En attente' :
                         ticket.refundStatus === 'APPROVED' ? 'Approuvé' : 'Refusé'}
                      </span>
                      <span className="text-xs text-white/60 font-medium">{ticket.category.event.title}</span>
                      <span className="text-xs text-white/40">— {ticket.category.name}</span>
                    </div>
                    <p className="text-sm text-white/70">
                      {ticket.buyer.firstName} {ticket.buyer.lastName}
                      {ticket.buyer.email ? ` — ${ticket.buyer.email}` : ''}
                      {ticket.buyer.phone ? ` — ${ticket.buyer.phone}` : ''}
                    </p>
                    {ticket.refundReason && (
                      <p className="text-white/40 text-xs mt-1 italic">"{ticket.refundReason}"</p>
                    )}
                    {ticket.refundRequestedAt && (
                      <p className="text-white/25 text-xs mt-0.5">
                        Soumis le {new Date(ticket.refundRequestedAt).toLocaleDateString('fr-FR')}
                        {' — '}Billet <span className="font-mono">{ticket.id.slice(0, 8)}</span>
                      </p>
                    )}
                  </div>
                  {ticket.refundStatus === 'REQUESTED' && (
                    <div className="flex gap-2 flex-shrink-0">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => processTicketRefundMutation.mutate({ ticketId: ticket.id, action: 'approve' })}
                        isLoading={processTicketRefundMutation.isLoading}
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        Approuver
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const note = window.prompt('Motif du refus (optionnel) :') ?? undefined;
                          processTicketRefundMutation.mutate({ ticketId: ticket.id, action: 'reject', adminNote: note });
                        }}
                        isLoading={processTicketRefundMutation.isLoading}
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Rejeter
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Barre d'actions en masse remboursements billets */}
          {selectedTicketRefundIds.size > 0 && (
            <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex flex-wrap items-center gap-2 sm:gap-3 glass-card px-4 sm:px-5 py-3 border border-violet-neon/30 shadow-neon rounded-2xl max-w-[calc(100vw-2rem)]">
              <span className="text-sm text-white/60 font-semibold whitespace-nowrap">
                {selectedTicketRefundIds.size} billet{selectedTicketRefundIds.size > 1 ? 's' : ''}
              </span>
              <div className="w-px h-5 bg-white/10" />
              <button
                onClick={() => bulkTicketRefundsMutation.mutate({ action: 'approve', ids: Array.from(selectedTicketRefundIds) })}
                disabled={bulkTicketRefundsMutation.isLoading}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-green-500/10 border border-green-500/30 text-green-400 text-xs font-semibold hover:bg-green-500/20 transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                Approuver ({selectedTicketRefundIds.size})
              </button>
              <button
                onClick={() => bulkTicketRefundsMutation.mutate({ action: 'reject', ids: Array.from(selectedTicketRefundIds) })}
                disabled={bulkTicketRefundsMutation.isLoading}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-rose-neon/10 border border-rose-neon/30 text-rose-neon text-xs font-semibold hover:bg-rose-neon/20 transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                <XCircle className="w-3.5 h-3.5" />
                Rejeter ({selectedTicketRefundIds.size})
              </button>
              <button onClick={() => setSelectedTicketRefundIds(new Set())} className="text-white/30 hover:text-white transition-colors ml-1">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── Retraits tab ── */}
      {tab === 'retraits' && (() => {
        const allOrgs = payoutsData ?? [];

        const allPayouts = allOrgs
          .flatMap((org) => (org.payoutHistory ?? []).map((p) => ({ ...p, companyName: org.companyName })))
          .sort((a, b) => new Date(b.processedAt).getTime() - new Date(a.processedAt).getTime());

        // Corriger le bug : exclure les FAILED du total versé
        const successPayouts   = allPayouts.filter(p => p.pvitStatus !== 'FAILED');
        const totalVersé       = successPayouts.reduce((s, p) => s + p.amountSent, 0);
        const totalNet         = allOrgs.reduce((s, org) => s + org.totalNetAmount, 0);
        const totalDû          = allOrgs.reduce((s, org) => s + org.balanceDue, 0);
        const orgsWithBalance  = allOrgs.filter(org => (org.airtelBalance ?? 0) > 0 || (org.moovBalance ?? 0) > 0).length;

        const PAYOUT_ST: Record<string, { label: string; color: string; bg: string }> = {
          SUCCESS:      { label: 'Confirmé',  color: 'text-green-400',    bg: 'bg-green-500/10'   },
          PENDING:      { label: 'En cours',  color: 'text-amber-400',    bg: 'bg-amber-400/10'   },
          PENDING_LOCK: { label: 'En cours',  color: 'text-amber-400',    bg: 'bg-amber-400/10'   },
          FAILED:       { label: 'Échoué',    color: 'text-rose-400',     bg: 'bg-rose-500/10'    },
          PARTIAL:      { label: 'Partiel',   color: 'text-orange-400',   bg: 'bg-orange-400/10'  },
          SCHEDULED:    { label: 'Programmé', color: 'text-violet-neon',  bg: 'bg-violet-neon/10' },
        };

        const TIER_CFG: Record<string, { label: string; color: string }> = {
          NEW:       { label: 'Nouveau',  color: 'text-white/30'   },
          APPROVED:  { label: 'Approuvé', color: 'text-cyan-neon'  },
          CERTIFIED: { label: 'Certifié', color: 'text-violet-neon'},
          PREMIUM:   { label: 'Premium',  color: 'text-yellow-400' },
        };

        const filteredOrgs = allOrgs
          .filter(org => {
            const q = orgSearch.toLowerCase();
            return !q || org.companyName.toLowerCase().includes(q)
              || `${org.user.firstName} ${org.user.lastName}`.toLowerCase().includes(q);
          })
          .sort((a, b) => (b.airtelBalance + b.moovBalance) - (a.airtelBalance + a.moovBalance));

        const JPAGE = 15;
        const jTotalPages  = Math.ceil(allPayouts.length / JPAGE);
        const jPaginated   = allPayouts.slice((journalPage - 1) * JPAGE, journalPage * JPAGE);

        return (
          <div className="space-y-8">

            {/* ── Couverture du pool PVit — solde réel vs total dû (orgas + commission) ── */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <h2 className="font-bebas text-xl tracking-wider text-white/70">Couverture du pool PVit</h2>
                <Button variant="secondary" size="sm" onClick={() => {
                  setPoolBalanceForm({
                    airtelPoolBalance: String(platformBalanceData?.poolCoverage?.airtel.poolBalance ?? ''),
                    moovPoolBalance: String(platformBalanceData?.poolCoverage?.moov.poolBalance ?? ''),
                  });
                  setEditingPoolBalance((v) => !v);
                }}>
                  <Pencil className="w-3.5 h-3.5" /> Mettre à jour le solde réel
                </Button>
              </div>
              <p className="text-white/30 text-xs max-w-2xl">
                PVit n'expose pas d'API de solde — colle ici le solde affiché sur son dashboard pour savoir si
                le pool pourra couvrir tous les retraits (organisateurs + ta commission) s'ils arrivent en même temps.
                {platformBalanceData?.poolCoverage?.updatedAt && (
                  <> Dernière saisie : {new Date(platformBalanceData.poolCoverage.updatedAt).toLocaleString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}.</>
                )}
              </p>

              {editingPoolBalance && (
                <div className="glass-card p-4 border border-violet-neon/20 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-white/40 block mb-1">Solde Airtel Money (FCFA)</label>
                      <input
                        type="number" min="0"
                        value={poolBalanceForm.airtelPoolBalance}
                        onChange={(e) => setPoolBalanceForm((f) => ({ ...f, airtelPoolBalance: e.target.value }))}
                        className="w-full bg-bg-card border border-white/10 rounded-xl px-4 py-2 text-white placeholder-white/30 focus:outline-none focus:border-violet-neon transition-colors text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-white/40 block mb-1">Solde Moov Money (FCFA)</label>
                      <input
                        type="number" min="0"
                        value={poolBalanceForm.moovPoolBalance}
                        onChange={(e) => setPoolBalanceForm((f) => ({ ...f, moovPoolBalance: e.target.value }))}
                        className="w-full bg-bg-card border border-white/10 rounded-xl px-4 py-2 text-white placeholder-white/30 focus:outline-none focus:border-violet-neon transition-colors text-sm"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="primary" size="sm"
                      disabled={!poolBalanceForm.airtelPoolBalance || !poolBalanceForm.moovPoolBalance}
                      isLoading={updatePoolBalance.isLoading}
                      onClick={() => updatePoolBalance.mutate()}
                    >
                      Enregistrer
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => setEditingPoolBalance(false)}>Annuler</Button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(['airtel', 'moov'] as const).map((op) => {
                  const d = platformBalanceData?.poolCoverage?.[op] ?? { totalDue: 0, poolBalance: 0, coverage: 0, organizerDue: 0 };
                  const isShort = d.coverage < 0;
                  const label = op === 'airtel' ? 'Airtel Money' : 'Moov Money';
                  const colorText = op === 'airtel' ? 'text-rose-neon' : 'text-cyan-neon';
                  return (
                    <div key={op} className={`glass-card p-4 border ${isShort ? 'border-rose-neon/40' : 'border-green-400/20'}`}>
                      <p className={`text-xs font-semibold mb-2 ${colorText}`}>{label}</p>
                      <div className="space-y-1 text-xs mb-2">
                        <div className="flex justify-between"><span className="text-white/35">Dû organisateurs</span><span className="font-mono text-white/60">{formatPrice(d.organizerDue, 'FCFA', '0')}</span></div>
                        <div className="flex justify-between"><span className="text-white/35">Dû ta commission</span><span className="font-mono text-white/60">{formatPrice(d.totalDue - d.organizerDue, 'FCFA', '0')}</span></div>
                        <div className="flex justify-between border-t border-white/5 pt-1"><span className="text-white/50 font-semibold">Total dû</span><span className="font-mono font-bold text-white/70">{formatPrice(d.totalDue, 'FCFA', '0')}</span></div>
                        <div className="flex justify-between"><span className="text-white/35">Solde réel (saisi)</span><span className="font-mono text-white/60">{formatPrice(d.poolBalance, 'FCFA', '0')}</span></div>
                      </div>
                      <div className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 ${isShort ? 'bg-rose-neon/10' : 'bg-green-400/10'}`}>
                        <span className={`text-xs font-semibold flex items-center gap-1 ${isShort ? 'text-rose-neon' : 'text-green-400'}`}>
                          {isShort ? <AlertCircle className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                          {isShort ? 'Manque' : 'Couvert'}
                        </span>
                        <span className={`font-mono font-bold text-sm ${isShort ? 'text-rose-neon' : 'text-green-400'}`}>
                          {isShort ? '' : '+'}{formatPrice(d.coverage, 'FCFA', '0')}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ── Bénéfices BilletGab — clic sur le disponible pour lancer un retrait ── */}
            <div className="space-y-3">
              <h2 className="font-bebas text-xl tracking-wider text-white/70">Bénéfices BilletGab</h2>
              <p className="text-white/30 text-xs max-w-2xl">
                Chaque opérateur a son propre pool chez PVit, partagé avec les versements organisateurs —
                clique sur le montant disponible pour préparer le retrait de cet opérateur.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(['AIRTEL_MONEY', 'MOOV_MONEY'] as const).map((op) => {
                  const d = platformBalanceData?.byOperator?.[op] ?? { earned: 0, withdrawn: 0, available: 0 };
                  const isActive = showPlatformWithdrawForm && platformWithdrawForm.operator === op;
                  const colorText = op === 'AIRTEL_MONEY' ? 'text-rose-neon' : 'text-cyan-neon';
                  const colorBorder = op === 'AIRTEL_MONEY' ? 'hover:border-rose-neon/40' : 'hover:border-cyan-neon/40';
                  return (
                    <button
                      key={op}
                      onClick={() => {
                        setPlatformWithdrawForm((f) => ({ ...f, operator: op }));
                        setShowPlatformWithdrawForm(true);
                      }}
                      className={`glass-card p-5 text-left border transition-all ${colorBorder} ${isActive ? 'border-violet-neon/50 bg-violet-neon/5' : 'border-white/5'}`}
                    >
                      <p className={`text-xs font-semibold mb-2 ${colorText}/70`}>{op === 'AIRTEL_MONEY' ? 'Airtel Money' : 'Moov Money'}</p>
                      <p className={`font-mono font-bold text-3xl ${d.available > 0 ? 'text-yellow-400' : 'text-white/20'}`}>
                        {formatPrice(d.available, 'FCFA', '0 FCFA')}
                      </p>
                      <p className="text-[11px] text-white/30 mt-1">
                        disponible · {formatPrice(d.earned, 'FCFA', '0')} gagné, {formatPrice(d.withdrawn, 'FCFA', '0')} déjà retiré
                      </p>
                    </button>
                  );
                })}
              </div>
              <p className="text-white/25 text-[11px]">
                Commission espèces (hors PVit, non retirable ici) : {formatPrice(platformBalanceData?.cashEarned ?? 0, 'FCFA', '0 FCFA')}
              </p>

              {showPlatformWithdrawForm && (
                <div className="glass-card p-4 border border-violet-neon/20 space-y-3">
                  <p className="text-sm font-semibold text-white">
                    Retrait {platformWithdrawForm.operator === 'MOOV_MONEY' ? 'Moov Money' : 'Airtel Money'}
                  </p>
                  <p className="text-[11px] text-yellow-400/80 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                    Ceci envoie réellement l'argent sur ce numéro — vérifie-le avant de confirmer.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="number" min="0" placeholder="Montant (FCFA)"
                      value={platformWithdrawForm.amountSent}
                      onChange={(e) => setPlatformWithdrawForm((f) => ({ ...f, amountSent: e.target.value }))}
                      className="bg-bg-card border border-white/10 rounded-xl px-4 py-2 text-white placeholder-white/30 focus:outline-none focus:border-violet-neon transition-colors text-sm"
                      autoFocus
                    />
                    <input
                      placeholder="Numéro destinataire"
                      value={platformWithdrawForm.mobileMoney}
                      onChange={(e) => setPlatformWithdrawForm((f) => ({ ...f, mobileMoney: e.target.value }))}
                      className="bg-bg-card border border-white/10 rounded-xl px-4 py-2 text-white placeholder-white/30 focus:outline-none focus:border-violet-neon transition-colors text-sm"
                    />
                    <select
                      value={platformWithdrawForm.operator}
                      onChange={(e) => setPlatformWithdrawForm((f) => ({ ...f, operator: e.target.value }))}
                      className="bg-bg-card border border-white/10 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-violet-neon transition-colors text-sm"
                    >
                      <option value="AIRTEL_MONEY">Airtel Money</option>
                      <option value="MOOV_MONEY">Moov Money</option>
                    </select>
                    <input
                      placeholder="Note (optionnel)"
                      value={platformWithdrawForm.noteAdmin}
                      onChange={(e) => setPlatformWithdrawForm((f) => ({ ...f, noteAdmin: e.target.value }))}
                      className="bg-bg-card border border-white/10 rounded-xl px-4 py-2 text-white placeholder-white/30 focus:outline-none focus:border-violet-neon transition-colors text-sm"
                    />
                  </div>
                  {(() => {
                    const PAYOUT_FEE_RATES: Record<string, number> = { AIRTEL_MONEY: 0.005, MOOV_MONEY: 0.01 };
                    const opAvailable = platformBalanceData?.byOperator?.[platformWithdrawForm.operator as 'AIRTEL_MONEY' | 'MOOV_MONEY']?.available ?? 0;
                    const net = Number(platformWithdrawForm.amountSent || 0);
                    const fee = Math.round(net * (PAYOUT_FEE_RATES[platformWithdrawForm.operator] ?? 0));
                    const gross = net + fee;
                    const exceeds = gross > opAvailable;
                    return (
                      <div className="space-y-1.5">
                        {net > 0 && (
                          <p className="text-xs text-white/40">
                            Frais PVit estimés : <span className="text-white/60 font-mono">{formatPrice(fee, 'FCFA', '0 FCFA')}</span>
                            {' '}· Total prélevé sur le disponible : <span className="text-white/60 font-mono">{formatPrice(gross, 'FCFA', '0 FCFA')}</span>
                          </p>
                        )}
                        {exceeds && (
                          <p className="text-xs text-rose-neon flex items-center gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                            Montant + frais ({formatPrice(gross, 'FCFA', '0 FCFA')}) dépasse le disponible {platformWithdrawForm.operator === 'MOOV_MONEY' ? 'Moov' : 'Airtel'}
                            {' '}({formatPrice(opAvailable, 'FCFA', '0 FCFA')}) — tu toucherais à l'argent dû aux organisateurs.
                          </p>
                        )}
                      </div>
                    );
                  })()}
                  <div className="flex gap-2">
                    <Button
                      variant="primary" size="sm"
                      disabled={!platformWithdrawForm.amountSent || !platformWithdrawForm.mobileMoney}
                      isLoading={createPlatformWithdrawal.isLoading}
                      onClick={() => createPlatformWithdrawal.mutate()}
                    >
                      Envoyer l'argent
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => setShowPlatformWithdrawForm(false)}>Annuler</Button>
                  </div>
                </div>
              )}

              {/* Historique retraits */}
              {!platformWithdrawalsLoading && (platformWithdrawalsData?.length ?? 0) > 0 && (
                <div>
                  <p className="text-[10px] text-white/25 uppercase tracking-widest mb-2">Retraits effectués</p>
                  <div className="space-y-1.5">
                    {platformWithdrawalsData!.map((w) => (
                      <div key={w.id} className="flex items-center justify-between bg-white/[0.03] rounded-xl px-3 py-2.5 text-xs">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="font-mono font-bold text-white/70">{formatPrice(w.amountSent, 'FCFA')}</span>
                          <span className={w.operator === 'AIRTEL_MONEY' ? 'text-rose-neon/70' : 'text-cyan-neon/70'}>{w.operator === 'AIRTEL_MONEY' ? 'Airtel' : 'Moov'}</span>
                          <span className="text-white/30 font-mono">{w.mobileMoney}</span>
                          {w.transactionRef && <span className="text-white/20 font-mono hidden sm:inline">#{w.transactionRef}</span>}
                          {w.noteAdmin && <span className="text-white/15 hidden lg:inline">— {w.noteAdmin}</span>}
                        </div>
                        <span className="text-white/25 flex-shrink-0 ml-2">
                          {new Date(w.processedAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* ── KPIs ── */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="glass-card p-4 border border-cyan-neon/20">
                <p className="text-[11px] text-white/40 uppercase tracking-widest mb-1">Net total organisateurs</p>
                <p className="font-mono font-bold text-lg text-cyan-neon">{formatPrice(totalNet, 'FCFA', '0 FCFA')}</p>
                <p className="text-[10px] text-white/25 mt-0.5">Montant total à verser</p>
              </div>
              <div className="glass-card p-4 border border-green-500/20">
                <p className="text-[11px] text-white/40 uppercase tracking-widest mb-1">Total versé</p>
                <p className="font-mono font-bold text-lg text-green-400">{formatPrice(totalVersé, 'FCFA', '0 FCFA')}</p>
                <p className="text-[10px] text-white/25 mt-0.5">{successPayouts.length} retrait{successPayouts.length > 1 ? 's' : ''} confirmé{successPayouts.length > 1 ? 's' : ''}</p>
              </div>
              <div className={`glass-card p-4 border ${totalDû > 0 ? 'border-yellow-500/20' : 'border-white/5'}`}>
                <p className="text-[11px] text-white/40 uppercase tracking-widest mb-1">Solde restant dû</p>
                <p className={`font-mono font-bold text-lg ${totalDû > 0 ? 'text-yellow-400' : 'text-white/30'}`}>{formatPrice(totalDû, 'FCFA', '0 FCFA')}</p>
                <p className="text-[10px] text-white/25 mt-0.5">À virer aux organisateurs</p>
              </div>
              <div className={`glass-card p-4 border ${orgsWithBalance > 0 ? 'border-rose-neon/20' : 'border-white/5'}`}>
                <p className="text-[11px] text-white/40 uppercase tracking-widest mb-1">Orgs. en attente</p>
                <p className={`font-mono font-bold text-lg ${orgsWithBalance > 0 ? 'text-rose-neon' : 'text-white/30'}`}>{orgsWithBalance}</p>
                <p className="text-[10px] text-white/25 mt-0.5">Solde non encore retiré</p>
              </div>
            </div>

            {/* ── Tableau organisateurs ── */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <h2 className="font-bebas text-xl tracking-wider text-white/70">
                  Organisateurs <span className="text-white/30 text-base">({allOrgs.length})</span>
                </h2>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-white/25 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    value={orgSearch}
                    onChange={e => setOrgSearch(e.target.value)}
                    placeholder="Rechercher un organisateur…"
                    className="bg-white/5 border border-white/10 rounded-xl pl-8 pr-4 py-2 text-sm text-white placeholder-white/25 focus:outline-none focus:border-violet-neon transition-colors w-56"
                  />
                </div>
              </div>

              {payoutsLoading ? <SkeletonTable rows={5} /> : (
                <div className="glass-card overflow-hidden border border-white/[0.06]">
                  {/* Header desktop */}
                  <div className="hidden md:grid grid-cols-[2fr_1fr_1fr_1fr_1fr_1fr_36px] gap-2 px-4 py-2.5 border-b border-white/5 text-[10px] text-white/25 uppercase tracking-widest bg-white/[0.02]">
                    <span>Société / Tier</span>
                    <span className="text-right">Collecté</span>
                    <span className="text-right">Net org.</span>
                    <span className="text-right">Airtel dû</span>
                    <span className="text-right">Moov dû</span>
                    <span className="text-right">Solde total</span>
                    <span />
                  </div>

                  {filteredOrgs.length === 0 ? (
                    <div className="py-16 text-center text-white/30 text-sm">Aucun résultat</div>
                  ) : filteredOrgs.map((org) => {
                    const isExp  = expandedOrg === org.organizerId;
                    const tier   = org.isPremium ? 'PREMIUM' : org.isCertified ? 'CERTIFIED' : org.isApproved ? 'APPROVED' : 'NEW';
                    const tc     = TIER_CFG[tier];
                    const ab     = org.airtelBalance ?? 0;
                    const mb     = org.moovBalance   ?? 0;
                    const solde  = ab + mb;
                    const hasDue = solde > 0;

                    return (
                      <div key={org.organizerId} className="border-b border-white/[0.04] last:border-0">
                        {/* Row */}
                        <button
                          onClick={() => setExpandedOrg(isExp ? null : org.organizerId)}
                          className="w-full text-left hover:bg-white/[0.02] transition-colors px-4 py-3.5"
                        >
                          {/* Mobile */}
                          <div className="md:hidden flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-white truncate">{org.companyName}</p>
                              <p className={`text-[10px] font-semibold ${tc.color}`}>{tc.label} · {org.user.firstName} {org.user.lastName}</p>
                            </div>
                            <div className="flex items-center gap-3 flex-shrink-0">
                              <div className="text-right">
                                <p className={`font-mono font-bold text-sm ${hasDue ? 'text-yellow-400' : 'text-green-400'}`}>
                                  {hasDue ? formatPrice(solde, 'FCFA') : '✓ Soldé'}
                                </p>
                                {hasDue && <p className="text-[10px] text-white/30">dû</p>}
                              </div>
                              <ChevronDown className={`w-4 h-4 text-white/25 transition-transform flex-shrink-0 ${isExp ? 'rotate-180' : ''}`} />
                            </div>
                          </div>
                          {/* Desktop */}
                          <div className="hidden md:grid grid-cols-[2fr_1fr_1fr_1fr_1fr_1fr_36px] gap-2 items-center">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-white truncate">{org.companyName}</p>
                              <p className={`text-[10px] font-semibold ${tc.color}`}>{tc.label} · {org.user.firstName} {org.user.lastName}</p>
                            </div>
                            <p className="font-mono text-xs text-white/50 text-right">{formatPrice(org.totalCollected, 'FCFA', '0')}</p>
                            <p className="font-mono text-xs text-cyan-neon font-semibold text-right">{formatPrice(org.totalNetAmount, 'FCFA', '0')}</p>
                            <p className={`font-mono text-xs text-right font-semibold ${ab > 0 ? 'text-rose-neon' : 'text-white/20'}`}>{formatPrice(ab, 'FCFA', '—')}</p>
                            <p className={`font-mono text-xs text-right font-semibold ${mb > 0 ? 'text-cyan-neon' : 'text-white/20'}`}>{formatPrice(mb, 'FCFA', '—')}</p>
                            <p className={`font-mono text-xs font-bold text-right ${hasDue ? 'text-yellow-400' : 'text-green-400'}`}>
                              {hasDue ? formatPrice(solde, 'FCFA') : '✓ Soldé'}
                            </p>
                            <div className="flex justify-center">
                              <ChevronDown className={`w-4 h-4 text-white/25 transition-transform ${isExp ? 'rotate-180' : ''}`} />
                            </div>
                          </div>
                        </button>

                        {/* Expanded */}
                        {isExp && (
                          <div className="border-t border-white/[0.04] bg-white/[0.015] px-4 py-4 space-y-4">
                            {/* Tier selector + contacts */}
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                              <div className="flex items-center gap-1.5">
                                <p className="text-xs text-white/25">Tier :</p>
                                {[
                                  { key: 'APPROVED',  label: 'Approuvé', flags: { isApproved: true,  isCertified: false, isPremium: false } },
                                  { key: 'CERTIFIED', label: 'Certifié', flags: { isApproved: true,  isCertified: true,  isPremium: false } },
                                  { key: 'PREMIUM',   label: 'Premium',  flags: { isApproved: true,  isCertified: true,  isPremium: true  } },
                                ].map((t) => {
                                  const isActive = tier === t.key;
                                  return (
                                    <button key={t.key}
                                      onClick={() => !isActive && updateOrgTier.mutate({ organizerId: org.organizerId, ...t.flags })}
                                      className={`text-xs px-2.5 py-1 rounded-lg font-semibold transition-all ${isActive ? 'bg-violet-neon/20 text-violet-neon border border-violet-neon/30' : 'text-white/25 hover:text-white hover:bg-white/5 border border-transparent'}`}
                                    >{t.label}</button>
                                  );
                                })}
                              </div>
                              <div className="flex flex-wrap gap-3 text-xs text-white/35">
                                <span>{org.user.email}</span>
                                {org.user.phone && <span className="font-mono text-cyan-neon/60">{org.user.phone}</span>}
                                {org.airtelNumber && <span className="text-rose-neon/60">Airtel : {org.airtelNumber}</span>}
                                {org.moovNumber   && <span className="text-cyan-neon/60">Moov : {org.moovNumber}</span>}
                              </div>
                            </div>

                            {/* Répartition des paiements par opérateur — réconciliation complète */}
                            {(org.airtelCount > 0 || org.moovCount > 0 || org.cashCount > 0) && (
                              <div>
                                <p className="text-[10px] text-white/25 uppercase tracking-widest mb-2">Détail par opérateur</p>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                  {org.airtelCount > 0 && (
                                    <div className="bg-rose-neon/5 border border-rose-neon/15 rounded-xl px-3 py-2.5">
                                      <p className="text-[10px] text-rose-neon/60 font-semibold uppercase tracking-wider mb-1.5 text-center">Airtel Money</p>
                                      <div className="space-y-1 text-xs">
                                        <div className="flex justify-between"><span className="text-white/35">Collecté brut</span><span className="font-mono text-white/60">{formatPrice(org.airtelCollected, 'FCFA', '0')}</span></div>
                                        <div className="flex justify-between"><span className="text-white/35">Commission BilletGab</span><span className="font-mono text-white/60">{formatPrice(org.airtelPlatformFee, 'FCFA', '0')}</span></div>
                                        <div className="flex justify-between"><span className="text-white/35">Net organisateur</span><span className="font-mono text-rose-neon">{formatPrice(org.airtelNet, 'FCFA', '0')}</span></div>
                                        <div className="flex justify-between border-t border-white/5 pt-1"><span className="text-white/35">Déjà retiré</span><span className="font-mono text-white/60">{formatPrice(org.airtelPaid, 'FCFA', '0')}</span></div>
                                        <div className="flex justify-between"><span className="text-white/50 font-semibold">Disponible</span><span className={`font-mono font-bold ${org.airtelBalance > 0 ? 'text-yellow-400' : 'text-white/30'}`}>{formatPrice(org.airtelBalance, 'FCFA', '0')}</span></div>
                                      </div>
                                      <p className="text-[10px] text-white/20 mt-1.5 text-center">{org.airtelCount} commande{org.airtelCount > 1 ? 's' : ''}</p>
                                    </div>
                                  )}
                                  {org.moovCount > 0 && (
                                    <div className="bg-cyan-neon/5 border border-cyan-neon/15 rounded-xl px-3 py-2.5">
                                      <p className="text-[10px] text-cyan-neon/60 font-semibold uppercase tracking-wider mb-1.5 text-center">Moov Money</p>
                                      <div className="space-y-1 text-xs">
                                        <div className="flex justify-between"><span className="text-white/35">Collecté brut</span><span className="font-mono text-white/60">{formatPrice(org.moovCollected, 'FCFA', '0')}</span></div>
                                        <div className="flex justify-between"><span className="text-white/35">Commission BilletGab</span><span className="font-mono text-white/60">{formatPrice(org.moovPlatformFee, 'FCFA', '0')}</span></div>
                                        <div className="flex justify-between"><span className="text-white/35">Net organisateur</span><span className="font-mono text-cyan-neon">{formatPrice(org.moovNet, 'FCFA', '0')}</span></div>
                                        <div className="flex justify-between border-t border-white/5 pt-1"><span className="text-white/35">Déjà retiré</span><span className="font-mono text-white/60">{formatPrice(org.moovPaid, 'FCFA', '0')}</span></div>
                                        <div className="flex justify-between"><span className="text-white/50 font-semibold">Disponible</span><span className={`font-mono font-bold ${org.moovBalance > 0 ? 'text-yellow-400' : 'text-white/30'}`}>{formatPrice(org.moovBalance, 'FCFA', '0')}</span></div>
                                      </div>
                                      <p className="text-[10px] text-white/20 mt-1.5 text-center">{org.moovCount} commande{org.moovCount > 1 ? 's' : ''}</p>
                                    </div>
                                  )}
                                  {org.cashCount > 0 && (
                                    <div className="bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2.5 text-center">
                                      <p className="text-[10px] text-white/40 font-semibold uppercase tracking-wider mb-1">Espèces POS</p>
                                      <p className="font-mono text-sm font-bold text-white/60">{formatPrice(org.cashNet, 'FCFA', '0')}</p>
                                      <p className="text-[10px] text-white/25 mt-0.5">{org.cashCount} commande{org.cashCount > 1 ? 's' : ''}</p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}

                            {/* Événements */}
                            {org.events.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {org.events.map(ev => (
                                  <span key={ev.id} className="text-[11px] bg-white/[0.04] border border-white/10 rounded-full px-2.5 py-0.5 text-white/40">{ev.title}</span>
                                ))}
                              </div>
                            )}

                            {/* Historique retraits */}
                            {org.payoutHistory.length > 0 ? (
                              <div>
                                <p className="text-[10px] text-white/25 uppercase tracking-widest mb-2">Retraits effectués</p>
                                <div className="space-y-1.5">
                                  {org.payoutHistory.map(p => {
                                    const st = PAYOUT_ST[p.pvitStatus] ?? PAYOUT_ST.PENDING;
                                    return (
                                      <div key={p.id} className="flex items-center justify-between bg-white/[0.03] rounded-xl px-3 py-2.5 text-xs">
                                        <div className="flex items-center gap-2.5 flex-wrap">
                                          <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${st.bg} ${st.color}`}>{st.label}</span>
                                          <span className="font-mono font-bold text-white/70">{formatPrice(p.amountSent, 'FCFA')}</span>
                                          <span className={p.operator === 'AIRTEL_MONEY' ? 'text-rose-neon/70' : 'text-cyan-neon/70'}>{p.operator === 'AIRTEL_MONEY' ? 'Airtel' : 'Moov'}</span>
                                          <span className="text-white/30 font-mono">{p.mobileMoney}</span>
                                          {p.transactionRef && <span className="text-white/20 font-mono hidden sm:inline">#{p.transactionRef}</span>}
                                        </div>
                                        <span className="text-white/25 flex-shrink-0 ml-2">
                                          {new Date(p.processedAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                                        </span>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            ) : (
                              <p className="text-xs text-white/25 italic flex items-center gap-1.5">
                                <AlertCircle className="w-3.5 h-3.5" /> Aucun retrait pour cet organisateur
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* ── Journal global des retraits ── */}
            {allPayouts.length > 0 && (
              <div className="space-y-3">
                <h2 className="font-bebas text-xl tracking-wider text-white/70">
                  Journal des retraits <span className="text-white/30 text-base">({allPayouts.length})</span>
                </h2>
                <div className="glass-card overflow-hidden border border-white/[0.06]">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-white/5 text-[10px] text-white/25 uppercase tracking-widest bg-white/[0.02]">
                          <th className="text-left px-4 py-3">Date</th>
                          <th className="text-left px-4 py-3">Organisateur</th>
                          <th className="text-right px-4 py-3">Montant</th>
                          <th className="text-left px-4 py-3 hidden sm:table-cell">Opérateur</th>
                          <th className="text-left px-4 py-3 hidden md:table-cell">N° Mobile</th>
                          <th className="text-left px-4 py-3">Statut</th>
                          <th className="text-left px-4 py-3 hidden xl:table-cell">Réf.</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.03]">
                        {jPaginated.map((p) => {
                          const st = PAYOUT_ST[p.pvitStatus] ?? PAYOUT_ST.PENDING;
                          return (
                            <tr key={p.id} className="hover:bg-white/[0.02] transition-colors">
                              <td className="px-4 py-3 text-white/40 text-xs whitespace-nowrap">
                                {new Date(p.processedAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                              </td>
                              <td className="px-4 py-3 text-white text-xs font-semibold">{p.companyName}</td>
                              <td className="px-4 py-3 font-mono font-bold text-right whitespace-nowrap text-white/80">{formatPrice(p.amountSent, 'FCFA')}</td>
                              <td className="px-4 py-3 hidden sm:table-cell">
                                <span className={`text-xs font-semibold ${p.operator === 'AIRTEL_MONEY' ? 'text-rose-neon' : 'text-cyan-neon'}`}>
                                  {p.operator === 'AIRTEL_MONEY' ? 'Airtel' : 'Moov'}
                                </span>
                              </td>
                              <td className="px-4 py-3 hidden md:table-cell font-mono text-xs text-white/40">{p.mobileMoney}</td>
                              <td className="px-4 py-3">
                                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${st.bg} ${st.color}`}>{st.label}</span>
                              </td>
                              <td className="px-4 py-3 hidden xl:table-cell font-mono text-xs text-white/25">{p.transactionRef ?? '—'}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <div className="px-4 py-3 border-t border-white/5 flex items-center justify-between gap-4">
                    <p className="text-xs text-white/25">
                      {((journalPage-1)*JPAGE)+1}–{Math.min(journalPage*JPAGE, allPayouts.length)} sur {allPayouts.length}
                    </p>
                    {jTotalPages > 1 && (
                      <div className="flex items-center gap-1">
                        <button onClick={() => setJournalPage(p => p-1)} disabled={journalPage === 1}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-white/30 hover:text-white hover:bg-white/5 disabled:opacity-20 transition-all">
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <span className="text-[11px] text-white/35 px-2 font-mono">{journalPage} / {jTotalPages}</span>
                        <button onClick={() => setJournalPage(p => p+1)} disabled={journalPage === jTotalPages}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-white/30 hover:text-white hover:bg-white/5 disabled:opacity-20 transition-all">
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                    <p className="text-xs font-mono text-green-400 font-bold">Total versé : {formatPrice(totalVersé, 'FCFA')}</p>
                  </div>
                </div>
              </div>
            )}

          </div>
        );
      })()}

      {/* ── Audit logs tab ── */}
      {tab === 'audit' && (
        <div>
          <p className="text-white/40 text-sm mb-5">Journal de toutes les actions administratives effectuées sur la plateforme.</p>

          {/* Filters */}
          <div className="flex flex-wrap gap-3 mb-5">
            <input
              value={auditActionFilter}
              onChange={(e) => { setAuditActionFilter(e.target.value); setAuditPage(1); }}
              placeholder="Filtrer par action..."
              className="bg-bg-card border border-violet-neon/20 rounded-xl px-4 py-2 text-white placeholder-white/30 focus:outline-none focus:border-violet-neon transition-colors text-sm w-full sm:w-52"
            />
            <input
              value={auditEntityFilter}
              onChange={(e) => { setAuditEntityFilter(e.target.value); setAuditPage(1); }}
              placeholder="Filtrer par entité..."
              className="bg-bg-card border border-violet-neon/20 rounded-xl px-4 py-2 text-white placeholder-white/30 focus:outline-none focus:border-violet-neon transition-colors text-sm w-full sm:w-52"
            />
            {(auditActionFilter || auditEntityFilter) && (
              <button
                onClick={() => { setAuditActionFilter(''); setAuditEntityFilter(''); setAuditPage(1); }}
                className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl border border-white/10 text-white/40 hover:text-rose-neon hover:border-rose-neon/30 transition-colors"
              >
                <X className="w-3 h-3" /> Réinitialiser
              </button>
            )}
          </div>

          {auditLoading ? (
            <SkeletonTable rows={8} />
          ) : !auditData?.logs?.length ? (
            <div className="glass-card p-16 text-center">
              <ScrollText className="w-12 h-12 text-white/10 mx-auto mb-3" />
              <p className="text-white/40">Aucune entrée dans le journal d'audit</p>
            </div>
          ) : (
            <>
              <div className="glass-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-white/5 text-white/40 text-xs uppercase tracking-widest">
                        <th className="text-left px-5 py-3">Date</th>
                        <th className="text-left px-5 py-3">Action</th>
                        <th className="text-left px-5 py-3">Entité</th>
                        <th className="text-left px-5 py-3">Acteur</th>
                        <th className="text-left px-5 py-3 hidden lg:table-cell">IP</th>
                        <th className="text-left px-5 py-3 hidden xl:table-cell">Données</th>
                      </tr>
                    </thead>
                    <tbody>
                      {auditData.logs.map((log) => (
                        <tr key={log.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                          <td className="px-5 py-3 text-white/40 text-xs whitespace-nowrap">
                            {new Date(log.createdAt).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' })}
                          </td>
                          <td className="px-5 py-3">
                            <span className={`text-xs px-2.5 py-0.5 rounded-full font-mono font-semibold ${
                              log.action.includes('APPROVE') || log.action.includes('ACTIVATE') ? 'bg-green-500/15 text-green-400' :
                              log.action.includes('REJECT') || log.action.includes('BLOCK') || log.action.includes('ANONYMIZE') ? 'bg-rose-neon/15 text-rose-neon' :
                              log.action.includes('CREATE') || log.action.includes('PAYOUT') ? 'bg-cyan-neon/15 text-cyan-neon' :
                              'bg-white/10 text-white/60'
                            }`}>
                              {log.action}
                            </span>
                          </td>
                          <td className="px-5 py-3">
                            <span className="text-white/70 text-xs">{log.entity}</span>
                            {log.entityId && (
                              <p className="text-white/25 text-xs font-mono">{log.entityId.slice(0, 8)}…</p>
                            )}
                          </td>
                          <td className="px-5 py-3">
                            {log.user ? (
                              <>
                                <p className="text-white text-xs font-semibold">{log.user.firstName} {log.user.lastName}</p>
                                <p className="text-white/30 text-xs">{log.user.role}</p>
                              </>
                            ) : (
                              <span className="text-white/25 text-xs">Système</span>
                            )}
                          </td>
                          <td className="px-5 py-3 hidden lg:table-cell text-white/30 text-xs font-mono">
                            {log.ipAddress ?? '—'}
                          </td>
                          <td className="px-5 py-3 hidden xl:table-cell text-white/30 text-xs font-mono max-w-xs truncate">
                            {log.newData ? JSON.stringify(log.newData) : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="px-5 py-3 border-t border-white/5 flex items-center justify-between text-xs text-white/30">
                  <span>{auditData.total} entrée{auditData.total > 1 ? 's' : ''}</span>
                  <div className="flex items-center gap-2">
                    <button
                      disabled={auditPage === 1}
                      onClick={() => setAuditPage((p) => p - 1)}
                      className="px-3 py-1 rounded-lg border border-white/10 hover:border-violet-neon/30 hover:text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      Précédent
                    </button>
                    <span>{auditPage} / {Math.ceil(auditData.total / 50) || 1}</span>
                    <button
                      disabled={auditPage * 50 >= auditData.total}
                      onClick={() => setAuditPage((p) => p + 1)}
                      className="px-3 py-1 rounded-lg border border-white/10 hover:border-violet-neon/30 hover:text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      Suivant
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ── Paiements tab — audit FAILED:POLLING_TIMEOUT ── */}
      {tab === 'paiements' && (
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <p className="text-white/40 text-sm max-w-2xl">
              Paiements marqués "ratés" après un timeout de vérification PVit — ce n'est pas toujours un vrai échec
              (PVit peut confirmer le succès après coup). Revérifie chaque cas pour récupérer automatiquement
              les commandes réellement payées (billets générés + envoyés).
            </p>
            <Button
              variant="primary"
              size="sm"
              onClick={() => recheckAllStalePayments.mutate()}
              isLoading={recheckAllStalePayments.isLoading}
              disabled={stalePaymentsData?.auditRunning || !stalePaymentsData?.payments?.length}
            >
              <RotateCcw className="w-4 h-4" />
              {stalePaymentsData?.auditRunning ? 'Audit en cours…' : 'Tout vérifier'}
            </Button>
          </div>

          {stalePaymentsLoading ? (
            <SkeletonTable rows={6} />
          ) : !stalePaymentsData?.payments?.length ? (
            <div className="glass-card p-16 text-center">
              <CreditCard className="w-12 h-12 text-green-400/30 mx-auto mb-3" />
              <p className="text-white/40">Aucun paiement à vérifier</p>
            </div>
          ) : (
            <div className="glass-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/5 text-white/40 text-xs uppercase tracking-widest">
                      <th className="text-left px-5 py-3">Date</th>
                      <th className="text-left px-5 py-3">Événement</th>
                      <th className="text-left px-5 py-3">Acheteur</th>
                      <th className="text-left px-5 py-3">Téléphone</th>
                      <th className="text-left px-5 py-3">Montant</th>
                      <th className="text-left px-5 py-3">Réf. PVit</th>
                      <th className="text-right px-5 py-3">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stalePaymentsData.payments.map((p) => (
                      <tr key={p.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                        <td className="px-5 py-3 text-white/40 text-xs whitespace-nowrap">
                          {new Date(p.initiatedAt).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="px-5 py-3 text-white/70 text-xs max-w-[180px] truncate">{p.order?.event.title ?? '—'}</td>
                        <td className="px-5 py-3 text-white/70 text-xs">{p.order?.buyerName ?? '—'}</td>
                        <td className="px-5 py-3 text-white/50 text-xs font-mono">{p.phoneNumber ?? '—'}</td>
                        <td className="px-5 py-3 text-cyan-neon text-xs font-mono">{formatPrice(Number(p.amount))}</td>
                        <td className="px-5 py-3 text-white/30 text-xs font-mono">{p.pvitMerchantRef ?? '—'}</td>
                        <td className="px-5 py-3 text-right">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => recheckStalePayment.mutate(p.id)}
                            isLoading={recheckStalePayment.isLoading && recheckStalePayment.variables === p.id}
                          >
                            <RotateCcw className="w-3.5 h-3.5" /> Vérifier
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-5 py-3 border-t border-white/5 text-xs text-white/30">
                {stalePaymentsData.total} paiement{stalePaymentsData.total > 1 ? 's' : ''} à vérifier
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Settings tab ── */}
      {tab === 'settings' && (
        <div className="max-w-2xl space-y-6">
          {/* Commission tiers — fixed, read-only */}
          <div className="glass-card p-6 border border-white/5">
            <h3 className="font-bebas text-xl tracking-wider text-white/60 mb-1">Taux de commission</h3>
            <p className="text-white/30 text-xs mb-4">Taux fixes appliqués par l'organisateur au moment de la création de l'événement.</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { label: 'Standard', rate: '10 %', color: 'text-violet-neon', border: 'border-violet-neon/20', perks: 'Essentiel' },
                { label: 'Intermédiaire', rate: '15 %', color: 'text-rose-neon', border: 'border-rose-neon/20', perks: 'HOT + WhatsApp' },
                { label: 'Premium', rate: '20 %', color: 'text-cyan-neon', border: 'border-cyan-neon/20', perks: 'Visibilité max' },
              ].map(({ label, rate, color, border, perks }) => (
                <div key={label} className={`bg-white/[0.03] rounded-xl p-4 border ${border}`}>
                  <p className="text-white/40 text-xs uppercase tracking-widest mb-1">{label}</p>
                  <p className={`font-bebas text-3xl ${color}`}>{rate}</p>
                  <p className="text-white/25 text-xs mt-1">{perks}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Free ticket fee — editable */}
          {configLoading ? (
            <SkeletonCard lines={3} />
          ) : (
            <div className="glass-card p-6 border border-violet-neon/20">
              <h3 className="font-bebas text-xl tracking-wider text-white/60 mb-1">Frais billet gratuit</h3>
              <p className="text-white/30 text-xs mb-4">Montant prélevé par billet sur les événements gratuits.</p>
              <div className="flex flex-col sm:flex-row sm:items-end gap-3 sm:gap-4">
                <div className="flex-1">
                  <label className="block text-xs text-white/50 uppercase tracking-widest mb-1.5">Montant (FCFA)</label>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={freeTicketFeeInput}
                    onChange={(e) => setFreeTicketFeeInput(e.target.value)}
                    placeholder={`Actuel : ${platformConfig?.freeTicketFee?.toLocaleString('fr-FR') ?? '500'} FCFA`}
                    className="w-full bg-bg-card border border-violet-neon/20 rounded-xl px-4 py-2.5 text-white placeholder-white/25 focus:outline-none focus:border-violet-neon transition-colors text-sm"
                  />
                </div>
                <Button
                  variant="primary"
                  onClick={() => {
                    if (!freeTicketFeeInput) { toast.error('Aucune valeur à modifier'); return; }
                    updateConfigMutation.mutate({ freeTicketFee: parseInt(freeTicketFeeInput) });
                  }}
                  isLoading={updateConfigMutation.isLoading}
                >
                  <CheckCircle className="w-4 h-4" />
                  Enregistrer
                </Button>
              </div>
              {platformConfig?.updatedAt && (
                <p className="text-white/20 text-xs mt-3">
                  Dernière mise à jour : {new Date(platformConfig.updatedAt).toLocaleString('fr-FR')}
                </p>
              )}
            </div>
          )}

          {/* PayIn / PayOut rates */}
          {configLoading ? (
            <SkeletonCard lines={4} />
          ) : (
            <div className="glass-card p-6 border border-cyan-neon/20 space-y-5">
              <div>
                <h3 className="font-bebas text-xl tracking-wider text-white/60 mb-0.5">Frais opérateurs Mobile Money</h3>
                <p className="text-white/30 text-xs">PayIn = frais à la charge de l'acheteur. PayOut = frais déduits du virement organisateur.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {([
                  { key: 'airtelPayinRate',  label: 'Airtel PayIn (%)',   current: platformConfig?.airtelPayinRate  },
                  { key: 'moovPayinRate',    label: 'Moov PayIn (%)',     current: platformConfig?.moovPayinRate    },
                  { key: 'airtelPayoutRate', label: 'Airtel PayOut (%)',  current: platformConfig?.airtelPayoutRate },
                  { key: 'moovPayoutRate',   label: 'Moov PayOut (%)',    current: platformConfig?.moovPayoutRate   },
                ] as { key: keyof typeof rateInputs; label: string; current?: number }[]).map(({ key, label, current }) => (
                  <div key={key}>
                    <label className="block text-xs text-white/50 uppercase tracking-widest mb-1.5">{label}</label>
                    <input
                      type="number"
                      min="0"
                      max="50"
                      step="0.1"
                      value={rateInputs[key]}
                      onChange={(e) => setRateInputs((r) => ({ ...r, [key]: e.target.value }))}
                      placeholder={current !== undefined ? `Actuel : ${(current * 100).toFixed(1)} %` : 'ex: 2.5'}
                      className="w-full bg-bg-card border border-cyan-neon/20 rounded-xl px-4 py-2.5 text-white placeholder-white/25 focus:outline-none focus:border-cyan-neon transition-colors text-sm"
                    />
                  </div>
                ))}
              </div>
              <Button
                variant="primary"
                onClick={() => {
                  const payload: Record<string, number> = {};
                  for (const [k, v] of Object.entries(rateInputs)) {
                    if (v !== '') payload[k] = parseFloat(v) / 100;
                  }
                  if (Object.keys(payload).length === 0) { toast.error('Aucune valeur à modifier'); return; }
                  updateConfigMutation.mutate(payload);
                }}
                isLoading={updateConfigMutation.isLoading}
              >
                <CheckCircle className="w-4 h-4" /> Enregistrer les taux
              </Button>
            </div>
          )}

          {/* QR Code du site */}
          <div className="glass-card p-6 border border-white/5">
            <div className="flex items-center gap-2 mb-1">
              <QrCode className="w-4 h-4 text-violet-neon" />
              <h3 className="font-bebas text-xl tracking-wider text-white/60">QR Code du site</h3>
            </div>
            <p className="text-white/30 text-xs mb-4">
              Imprimez ce QR code sur vos supports marketing — il redirige vers billetgab.com et est scannable depuis l'appareil photo de tout smartphone.
            </p>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
              <div className="w-32 h-32 rounded-xl overflow-hidden bg-white p-1.5 flex-shrink-0">
                {siteQrObjectUrl ? (
                  <img src={siteQrObjectUrl} alt="QR billetgab.com" className="w-full h-full object-contain" />
                ) : (
                  <div className="w-full h-full bg-white/10 animate-pulse rounded-lg" />
                )}
              </div>
              <div className="space-y-2">
                <p className="text-white font-semibold text-sm">billetgab.com</p>
                <p className="text-white/35 text-xs max-w-xs leading-relaxed">
                  QR haute résolution 500×500 px. Idéal pour flyers, affiches et supports imprimés.
                </p>
                <button
                  onClick={async () => {
                    try {
                      const { data } = await api.get(`/utils/qr?url=${encodeURIComponent('https://billetgab.com')}`, { responseType: 'blob' });
                      const link = document.createElement('a');
                      link.href = URL.createObjectURL(new Blob([data], { type: 'image/png' }));
                      link.download = 'qr-billetgab.png';
                      link.click();
                      URL.revokeObjectURL(link.href);
                    } catch {
                      toast.error('Erreur téléchargement QR code');
                    }
                  }}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-neon/10 border border-violet-neon/30 text-violet-neon hover:bg-violet-neon/20 transition-colors text-sm font-semibold"
                >
                  <Download className="w-4 h-4" /> Télécharger en PNG
                </button>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* ── Influenceurs tab ── */}
      {tab === 'influenceurs' && (
        <div className="space-y-4">
          <div>
            <h2 className="font-bebas text-2xl tracking-wider text-white">VERSEMENTS INFLUENCEURS</h2>
            <p className="text-white/40 text-xs mt-1">Demandes de versement de commission faites par les influenceurs.</p>
          </div>

          {influencerPayoutsLoading ? (
            <SkeletonTable rows={4} />
          ) : !influencerPayoutsData?.length ? (
            <div className="glass-card p-16 text-center">
              <Ticket className="w-12 h-12 text-violet-neon/20 mx-auto mb-3" />
              <p className="text-white/40">Aucune demande de versement</p>
            </div>
          ) : (
            <div className="space-y-3">
              {influencerPayoutsData.map((p) => (
                <div key={p.id} className={`glass-card p-4 flex flex-col sm:flex-row sm:items-center gap-4 ${p.status === 'PENDING' ? 'border border-amber-400/20' : ''}`}>
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                        p.status === 'PENDING' ? 'bg-amber-400/20 text-amber-400' :
                        p.status === 'PAID' ? 'bg-emerald-400/20 text-emerald-400' :
                        'bg-rose-neon/20 text-rose-neon'
                      }`}>
                        {p.status === 'PENDING' ? 'En attente' : p.status === 'PAID' ? 'Versé' : 'Rejeté'}
                      </span>
                      <span className="text-white font-semibold font-mono">{formatPrice(Number(p.amount), 'FCFA', '0 FCFA')}</span>
                      <span className="text-white/40 text-xs">{p.operator === 'AIRTEL_MONEY' ? 'Airtel Money' : 'Moov Money'} · {p.phoneNumber}</span>
                    </div>
                    <p className="text-sm text-white/70">
                      {p.influencer.firstName} {p.influencer.lastName}
                      <span className="text-white/40 text-xs ml-2">{p.influencer.email}</span>
                    </p>
                    <p className="text-xs text-white/30">{new Date(p.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                    {p.adminNote && <p className="text-xs text-white/40 italic">{p.adminNote}</p>}
                  </div>
                  {p.status === 'PENDING' && (
                    <div className="flex gap-2 flex-shrink-0">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => updateInfluencerPayoutMutation.mutate({ payoutId: p.id, status: 'PAID' })}
                        isLoading={updateInfluencerPayoutMutation.isLoading}
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        Marquer payé
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const note = window.prompt('Motif du refus (optionnel) :') ?? undefined;
                          updateInfluencerPayoutMutation.mutate({ payoutId: p.id, status: 'REJECTED', adminNote: note });
                        }}
                        isLoading={updateInfluencerPayoutMutation.isLoading}
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Rejeter
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Communication tab ── */}
      {tab === 'communication' && (() => {
        // ─── Platform config ───
        type Post = { platform: 'Instagram' | 'Facebook' | 'TikTok' | 'LinkedIn'; type: string; templateKey: string };
        const PLAT: Record<string, { color: string; dot: string }> = {
          Instagram: { color: 'text-pink-400', dot: 'bg-pink-400' },
          Facebook:  { color: 'text-blue-400', dot: 'bg-blue-400' },
          TikTok:    { color: 'text-white/70', dot: 'bg-white/60' },
          LinkedIn:  { color: 'text-sky-300',  dot: 'bg-sky-300'  },
        };

        // ─── Weekly schedule 0=Lun…6=Dim ───
        const WEEKLY: Record<number, Post[]> = {
          0: [
            { platform: 'LinkedIn', type: 'B2B organisateur', templateKey: 'linkedin-organizer' },
            { platform: 'Instagram', type: 'Teaser événement', templateKey: 'event-launch' },
          ],
          1: [
            { platform: 'Facebook', type: 'Éducation', templateKey: 'how-to-buy' },
            { platform: 'TikTok', type: 'Tuto vidéo', templateKey: 'how-to-buy' },
          ],
          2: [
            { platform: 'Instagram', type: 'Fonctionnalité', templateKey: 'new-feature' },
          ],
          3: [
            { platform: 'Facebook', type: 'Rappel places', templateKey: 'reminder-j7' },
            { platform: 'Instagram', type: 'Stories urgence', templateKey: 'last-seats' },
          ],
          4: [
            { platform: 'TikTok', type: 'Contenu fun', templateKey: 'how-to-buy' },
            { platform: 'LinkedIn', type: 'Insight marché', templateKey: 'linkedin-organizer' },
          ],
          5: [
            { platform: 'Instagram', type: 'Communauté', templateKey: 'after-event' },
            { platform: 'Facebook', type: 'Communauté', templateKey: 'after-event' },
          ],
          6: [],
        };

        // ─── Event timeline (offset en jours par rapport à la date de l'event) ───
        const EVENT_OFFSETS: Array<{ offset: number; label: string; posts: Post[] }> = [
          { offset: -30, label: 'Annonce J-30', posts: [
            { platform: 'Instagram', type: 'Annonce lancement', templateKey: 'event-launch' },
            { platform: 'Facebook', type: 'Annonce lancement', templateKey: 'event-launch' },
            { platform: 'LinkedIn', type: 'Annonce B2B', templateKey: 'new-partner' },
          ]},
          { offset: -14, label: 'Lancement billetterie', posts: [
            { platform: 'Instagram', type: 'Billets disponibles', templateKey: 'event-launch' },
            { platform: 'Facebook', type: 'Billets disponibles', templateKey: 'event-launch' },
            { platform: 'LinkedIn', type: 'Disponible sur BilletGab', templateKey: 'linkedin-organizer' },
          ]},
          { offset: -7, label: 'Rappel J-7', posts: [
            { platform: 'Instagram', type: 'Rappel + compte à rebours', templateKey: 'reminder-j7' },
            { platform: 'Facebook', type: 'Rappel', templateKey: 'reminder-j7' },
            { platform: 'TikTok', type: 'Teaser vidéo', templateKey: 'reminder-j7' },
          ]},
          { offset: -3, label: 'Urgence J-3', posts: [
            { platform: 'Instagram', type: 'Dernières places', templateKey: 'last-seats' },
            { platform: 'Facebook', type: 'Dernières places', templateKey: 'last-seats' },
          ]},
          { offset: -1, label: 'Dernières heures', posts: [
            { platform: 'Instagram', type: 'Story J-1', templateKey: 'last-seats' },
            { platform: 'Facebook', type: 'Urgence finale', templateKey: 'last-seats' },
          ]},
          { offset: 0, label: '🔴 Jour J', posts: [
            { platform: 'Instagram', type: 'Live / Stories en direct', templateKey: 'event-launch' },
            { platform: 'Facebook', type: 'Post jour J', templateKey: 'event-launch' },
            { platform: 'TikTok', type: 'Vidéo live', templateKey: 'after-event' },
          ]},
          { offset: 1, label: 'After event', posts: [
            { platform: 'Instagram', type: 'Photos after event', templateKey: 'after-event' },
            { platform: 'TikTok', type: 'Vidéo after', templateKey: 'after-event' },
            { platform: 'Facebook', type: 'Merci à tous', templateKey: 'after-event' },
          ]},
          { offset: 7, label: 'Retour J+7', posts: [
            { platform: 'LinkedIn', type: 'Bilan partenariat', templateKey: 'linkedin-organizer' },
            { platform: 'Instagram', type: 'Rétrospective', templateKey: 'after-event' },
          ]},
        ];

        const TEMPLATES = [
          {
            id: 'event-launch',
            title: 'Lancement d\'événement',
            platforms: ['Instagram', 'Facebook'],
            urgency: 'high' as const,
            content: `🎟️ [NOM ÉVÉNEMENT] est disponible sur BilletGab !

📅 [JOUR] [DATE] [HEURE]
📍 [LIEU], Libreville
💰 À partir de [PRIX] FCFA

Réservez vos places avant qu'il ne soit trop tard 👇
🔗 billetgab.com

#BilletGab #Gabon #[NomÉvénement] #Libreville`,
            tip: 'Ajoute la photo ou l\'affiche de l\'événement. Si tu n\'en as pas, demande à l\'organisateur.',
          },
          {
            id: 'reminder-j7',
            title: 'Rappel J-7 (et J-3, J-1)',
            platforms: ['Instagram', 'Facebook'],
            urgency: 'medium' as const,
            content: `⏰ Plus qu'une semaine !

[NOM ÉVÉNEMENT] arrive dans 7 jours. Tu as ton billet ? 🎟️

📅 [DATE] · 📍 [LIEU]

Les places partent vite → billetgab.com

#BilletGab #[NomÉvénement] #Gabon`,
            tip: 'Réutilise ce template en changeant juste le chiffre : J-7, J-3, J-1.',
          },
          {
            id: 'last-seats',
            title: 'Dernières places disponibles',
            platforms: ['Instagram', 'Facebook', 'Stories'],
            urgency: 'high' as const,
            content: `🔴 DERNIÈRES PLACES — [NOM ÉVÉNEMENT]

Les billets se font rares. Il en reste très peu.

Si tu veux être là, c'est maintenant.

👉 billetgab.com

#BilletGab #Gabon #[NomÉvénement]`,
            tip: 'Poste à 18h en semaine. En story : ajoute un compte à rebours.',
          },
          {
            id: 'after-event',
            title: 'Après l\'événement',
            platforms: ['Instagram', 'Facebook', 'TikTok'],
            urgency: 'low' as const,
            content: `✨ [NOM ÉVÉNEMENT], c'est fait !

Merci à tous ceux qui étaient là. Quelle soirée 🔥

Pour ceux qui ont raté ça... restez connectés.
Le prochain événement arrive bientôt sur billetgab.com 👀

#BilletGab #Gabon #[NomÉvénement]`,
            tip: 'Utilise les photos/vidéos de l\'événement. Demande aux participants de te taguer.',
          },
          {
            id: 'new-partner',
            title: 'Nouveau partenaire organisateur',
            platforms: ['Facebook', 'LinkedIn', 'Instagram'],
            urgency: 'medium' as const,
            content: `Bienvenue [NOM ORGANISATEUR] sur BilletGab ! 🤝

Nous sommes fiers de compter [NOM ORGANISATEUR] parmi nos partenaires.
Leurs événements sont désormais disponibles sur notre plateforme.

Tu veux organiser un événement au Gabon ?
On s'occupe des billets. Toi tu t'occupes du show.

📩 billetgab.com

#BilletGab #Gabon #Événement #Partenariat`,
            tip: 'Version LinkedIn : retire les emojis, ajoute des chiffres concrets.',
          },
          {
            id: 'new-feature',
            title: 'Nouvelle fonctionnalité',
            platforms: ['Instagram', 'LinkedIn', 'Facebook'],
            urgency: 'medium' as const,
            content: `🆕 [NOM FONCTIONNALITÉ] est maintenant disponible !

[Une phrase qui explique ce que ça fait pour l'utilisateur]

✅ [Avantage 1]
✅ [Avantage 2]
✅ [Avantage 3]

Disponible dès maintenant sur billetgab.com

#BilletGab #Gabon #Billetterie`,
            tip: 'Exemple : "🆕 Recevez votre billet sur WhatsApp ! Votre QR Code arrive en quelques secondes après l\'achat."',
          },
          {
            id: 'how-to-buy',
            title: 'Comment acheter un billet (éducatif)',
            platforms: ['TikTok', 'Instagram', 'Facebook'],
            urgency: 'low' as const,
            content: `Tu ne sais pas comment acheter ton billet sur BilletGab ?
Voilà comment ça marche 👇

1️⃣ Va sur billetgab.com
2️⃣ Choisis ton événement
3️⃣ Sélectionne le nombre de billets
4️⃣ Paye par Mobile Money (Moov ou Airtel)
5️⃣ Reçois ton QR Code directement sur WhatsApp

C'est tout. 🎟️

#BilletGab #Gabon #Comment #Billetterie`,
            tip: 'En TikTok : filme-toi en train de faire les étapes sur le vrai site.',
          },
          {
            id: 'linkedin-organizer',
            title: 'Cibler les organisateurs (LinkedIn)',
            platforms: ['LinkedIn'],
            urgency: 'medium' as const,
            content: `Organiser un événement au Gabon, ça prend du temps.

La vente de billets ne devrait pas en faire partie.

BilletGab prend en charge :
→ La billetterie en ligne (paiement Mobile Money)
→ Les ventes physiques sur place (agents POS)
→ Le suivi en temps réel de vos ventes
→ L'envoi automatique des billets sur WhatsApp

Commission sur les ventes. Rien à payer d'avance.

Vous gérez l'événement. Nous gérons les billets.

📩 billetgab.com`,
            tip: 'Pas d\'emojis excessifs sur LinkedIn. Ton professionnel, chiffres concrets.',
          },
        ];

        const HASHTAGS_PERMANENT = ['#BilletGab', '#Gabon', '#Libreville', '#Billetterie'];
        const HASHTAGS_SITUATIONAL = ['#Événement', '#Concert', '#Gabon241', '#MoovMoney', '#AirtelMoney', '#StartupGabon', '#AfriqueDigitale', '#TechAfrique'];

        const urgencyLabel = (u: 'high' | 'medium' | 'low') => ({
          high: { label: 'Priorité haute', cls: 'bg-rose-neon/20 text-rose-neon' },
          medium: { label: 'Régulier', cls: 'bg-amber-400/20 text-amber-400' },
          low: { label: 'Ponctuel', cls: 'bg-violet-neon/20 text-violet-neon' },
        }[u]);

        // ─── Calendar helpers ───
        const pad = (n: number) => String(n).padStart(2, '0');
        const toDateStr = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
        const monthLabel = (d: Date) => d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
        const getDow = (dateStr: string) => (new Date(dateStr + 'T12:00:00').getDay() + 6) % 7;

        const getDayPosts = (dateStr: string) => {
          const posts: Array<Post & { eventLabel?: string; eventName?: string }> = [];
          const eventDays: Array<{ label: string; name: string }> = [];
          if (calMode === 'event') {
            calEvents.forEach(ev => {
              const diffDays = Math.round(
                (new Date(dateStr + 'T12:00:00').getTime() - new Date(ev.date + 'T12:00:00').getTime()) / 86400000
              );
              const match = EVENT_OFFSETS.find(o => o.offset === diffDays);
              if (match) {
                eventDays.push({ label: match.label, name: ev.name });
                match.posts.forEach(p => posts.push({ ...p, eventLabel: match.label, eventName: ev.name }));
              }
            });
          }
          if (eventDays.length === 0) {
            (WEEKLY[getDow(dateStr)] || []).forEach(p => posts.push(p));
          }
          return { posts, eventDays };
        };

        const yr = calMonth.getFullYear();
        const mo = calMonth.getMonth();
        const daysInMonth = new Date(yr, mo + 1, 0).getDate();
        const firstDow = (new Date(yr, mo, 1).getDay() + 6) % 7;
        const gridDays: (string | null)[] = [
          ...Array(firstDow).fill(null),
          ...Array.from({ length: daysInMonth }, (_, i) => toDateStr(new Date(yr, mo, i + 1))),
        ];
        while (gridDays.length % 7 !== 0) gridDays.push(null);
        const minMonth = new Date(2026, 7, 1);
        const maxMonth = new Date(2028, 7, 1);
        const canPrevMonth = calMonth > minMonth;
        const canNextMonth = calMonth < maxMonth;
        const todayStr = toDateStr(new Date());
        const selectedData = calSelectedDay ? getDayPosts(calSelectedDay) : null;

        return (
          <div className="space-y-8">

            {/* Header + mode toggle */}
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <h2 className="font-bebas text-2xl tracking-wider text-white">CALENDRIER ÉDITORIAL</h2>
                <p className="text-white/40 text-xs mt-0.5">Planification sur 2 ans · Août 2026 → Août 2028</p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {/* Export buttons */}
                {(() => {
                  const exportCSV = async () => {
                    try {
                      const { data } = await api.get('/admin/communication/calendar-posts');
                      const posts: Array<{ date: string; platform: string; type: string; angle: string | null; text: string }> = data.data;
                      if (!posts.length) { toast.error('Aucun post sauvegardé à exporter'); return; }
                      const escape = (s: string) => `"${(s ?? '').replace(/"/g, '""')}"`;
                      const header = 'Date,Jour,Plateforme,Type,Angle,Texte';
                      const rows = posts.map(p => {
                        const day = new Date(p.date + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long' });
                        return [escape(p.date), escape(day), escape(p.platform), escape(p.type), escape(p.angle ?? ''), escape(p.text)].join(',');
                      });
                      const csv = '﻿' + [header, ...rows].join('\n');
                      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url; a.download = `billetgab-calendrier-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
                      URL.revokeObjectURL(url);
                    } catch { toast.error('Erreur lors de l\'export CSV'); }
                  };

                  const exportPDF = async () => {
                    try {
                      const { data } = await api.get('/admin/communication/calendar-posts');
                      const posts: Array<{ date: string; platform: string; type: string; angle: string | null; text: string }> = data.data;
                      if (!posts.length) { toast.error('Aucun post sauvegardé à exporter'); return; }

                      const byMonth: Record<string, typeof posts> = {};
                      posts.forEach(p => {
                        const month = p.date.slice(0, 7);
                        if (!byMonth[month]) byMonth[month] = [];
                        byMonth[month].push(p);
                      });

                      const platColors: Record<string, string> = { Instagram: '#E1306C', Facebook: '#1877F2', TikTok: '#333', LinkedIn: '#0A66C2' };

                      const monthSections = Object.entries(byMonth).sort(([a], [b]) => a.localeCompare(b)).map(([month, mPosts]) => {
                        const byDay: Record<string, typeof posts> = {};
                        mPosts.forEach(p => { if (!byDay[p.date]) byDay[p.date] = []; byDay[p.date].push(p); });
                        const monthLabel = new Date(month + '-01T12:00:00').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
                        const daySections = Object.entries(byDay).sort(([a], [b]) => a.localeCompare(b)).map(([date, dPosts]) => {
                          const dayLabel = new Date(date + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
                          const postCards = dPosts.map(p => `
                            <div style="margin-bottom:10px;border-left:3px solid ${platColors[p.platform] ?? '#888'};padding:10px 14px;border-radius:0 4px 4px 0;border-top:1px solid #e8e8e8;border-right:1px solid #e8e8e8;border-bottom:1px solid #e8e8e8;">
                              <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
                                <span style="font-weight:700;font-size:10px;color:${platColors[p.platform] ?? '#555'};text-transform:uppercase;letter-spacing:0.8px;">${p.platform}</span>
                                <span style="color:#888;font-size:10px;">· ${p.type}</span>
                                ${p.angle ? `<span style="margin-left:auto;font-size:10px;color:#6b21a8;font-style:italic;max-width:45%;text-align:right;">${p.angle}</span>` : ''}
                              </div>
                              <div style="font-size:12px;line-height:1.7;color:#1a1a1a;white-space:pre-wrap;">${p.text.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</div>
                            </div>`).join('');
                          return `<div style="margin-bottom:22px;">
                            <div style="font-weight:600;font-size:12px;color:#444;padding:5px 0;margin-bottom:8px;border-bottom:1px dashed #ddd;text-transform:capitalize;">${dayLabel}</div>
                            ${postCards}
                          </div>`;
                        }).join('');
                        return `<div style="margin-bottom:36px;page-break-inside:avoid;">
                          <h2 style="font-size:15px;font-weight:800;color:#1a1a1a;text-transform:capitalize;margin:0 0 14px;padding:8px 12px;background:#f5f5f5;border-left:4px solid #7c3aed;letter-spacing:0.3px;">${monthLabel}</h2>
                          ${daySections}
                        </div>`;
                      }).join('');

                      const printContent = `
                        <div style="display:flex;align-items:flex-end;justify-content:space-between;margin-bottom:28px;padding-bottom:14px;border-bottom:2px solid #1a1a1a;">
                          <div>
                            <div style="font-size:11px;font-weight:700;color:#7c3aed;letter-spacing:3px;text-transform:uppercase;margin-bottom:2px;">BilletGab</div>
                            <div style="font-size:20px;font-weight:900;color:#1a1a1a;margin:0;">Calendrier éditorial</div>
                          </div>
                          <div style="text-align:right;font-size:10px;color:#666;line-height:1.6;">
                            ${posts.length} posts · ${Object.keys(byMonth).length} mois<br/>
                            Exporté le ${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                          </div>
                        </div>
                        ${monthSections}`;

                      const printDiv = document.createElement('div');
                      printDiv.id = '__cal-print__';
                      printDiv.style.cssText = 'display:none;font-family:system-ui,sans-serif;color:#1a1a1a;background:#fff;padding:28px;max-width:800px;margin:0 auto;box-sizing:border-box;';
                      printDiv.innerHTML = printContent;
                      document.body.appendChild(printDiv);

                      const style = document.createElement('style');
                      style.id = '__cal-print-style__';
                      style.innerHTML = `@media print{
                        html,body{background:#fff!important;color:#1a1a1a!important;}
                        body>*:not(#__cal-print__){display:none!important;visibility:hidden!important;}
                        #__cal-print__{display:block!important;visibility:visible!important;background:#fff!important;color:#1a1a1a!important;}
                        *{-webkit-print-color-adjust:exact;print-color-adjust:exact;}
                      }`;
                      document.head.appendChild(style);

                      window.print();

                      setTimeout(() => {
                        document.getElementById('__cal-print__')?.remove();
                        document.getElementById('__cal-print-style__')?.remove();
                      }, 2000);
                    } catch { toast.error('Erreur lors de l\'export PDF'); }
                  };

                  return (
                    <div className="flex items-center gap-2">
                      <button onClick={exportCSV} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-white/50 hover:text-white hover:bg-white/10 text-xs font-semibold transition-colors">
                        <Download className="w-3.5 h-3.5" /> CSV
                      </button>
                      <button onClick={exportPDF} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-white/50 hover:text-white hover:bg-white/10 text-xs font-semibold transition-colors">
                        <Download className="w-3.5 h-3.5" /> PDF
                      </button>
                    </div>
                  );
                })()}

                <div className="flex items-center gap-1 bg-white/5 rounded-xl p-1">
                  {(['standard', 'event'] as const).map(m => (
                    <button
                      key={m}
                      onClick={() => setCalMode(m)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${calMode === m ? 'bg-violet-neon text-white shadow' : 'text-white/40 hover:text-white'}`}
                    >
                      {m === 'standard'
                        ? <><CalendarDays className="w-3.5 h-3.5" /> Planning standard</>
                        : <><Ticket className="w-3.5 h-3.5" /> Avec événement</>
                      }
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* ── Planning semaine IA ── */}
            {(() => {
              const pad = (n: number) => String(n).padStart(2, '0');
              const addDays = (dateStr: string, n: number) => {
                const d = new Date(dateStr + 'T12:00:00');
                d.setDate(d.getDate() + n);
                return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
              };
              const weekDays = Array.from({ length: 7 }, (_, i) => {
                const dateStr = addDays(comWeekStart, i);
                const d = new Date(dateStr + 'T12:00:00');
                const dow = (d.getDay() + 6) % 7;
                const dayNames = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
                return { date: dateStr, day: dayNames[dow], posts: WEEKLY[dow] ?? [] };
              });
              const weekEnd = addDays(comWeekStart, 6);
              const fmtShort = (s: string) => new Date(s + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
              const weekLabel = `${new Date(comWeekStart + 'T12:00:00').getDate()} – ${fmtShort(weekEnd)}`;
              const prevWeek = () => { setComWeekStart(addDays(comWeekStart, -7)); setComWeekPlan(null); };
              const nextWeek = () => { setComWeekStart(addDays(comWeekStart, 7)); setComWeekPlan(null); };

              const generateWeek = async () => {
                setComWeekPlanLoading(true);
                setComWeekPlan(null);
                try {
                  const { data } = await api.post('/admin/communication/generate-week', {
                    weekLabel,
                    context: comWeekContext,
                    schedule: weekDays.map(d => ({ date: d.date, day: d.day, posts: d.posts.map(p => ({ platform: p.platform, type: p.type })) })),
                  });
                  setComWeekPlan(data.data.plan);
                } catch {
                  toast.error('Erreur lors de la génération du planning semaine');
                } finally {
                  setComWeekPlanLoading(false);
                }
              };

              const copyPost = (text: string, id: string) => {
                navigator.clipboard.writeText(text);
                setComCopiedId(id);
                setTimeout(() => setComCopiedId(null), 2000);
              };

              return (
                <div className="glass-card p-5 space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <div>
                      <p className="text-xs text-white/30 uppercase tracking-widest mb-0.5">Planning IA</p>
                      <h3 className="font-bebas text-xl tracking-wider text-white flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-violet-neon" /> IDÉES DE LA SEMAINE
                      </h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={prevWeek} className="p-1.5 rounded-lg hover:bg-white/5 text-white/40 hover:text-white transition-colors"><ChevronLeft className="w-4 h-4" /></button>
                      <span className="text-sm text-white/70 font-medium min-w-[200px] text-center capitalize">{weekLabel}</span>
                      <button onClick={nextWeek} className="p-1.5 rounded-lg hover:bg-white/5 text-white/40 hover:text-white transition-colors"><ChevronRight className="w-4 h-4" /></button>
                    </div>
                  </div>

                  <div className="flex gap-3 flex-wrap">
                    <textarea
                      value={comWeekContext}
                      onChange={e => setComWeekContext(e.target.value)}
                      placeholder="Contexte de la semaine (ex: lancement d'un partenariat, événement à venir, promotion spéciale...)"
                      rows={2}
                      className="flex-1 min-w-[240px] bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder-white/20 focus:outline-none focus:border-violet-neon/50 resize-none"
                    />
                    <button
                      onClick={generateWeek}
                      disabled={comWeekPlanLoading}
                      className="flex items-center gap-2 px-5 py-2 rounded-xl bg-violet-neon text-white text-sm font-bold hover:bg-violet-neon/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors self-end"
                    >
                      <Sparkles className={`w-4 h-4 ${comWeekPlanLoading ? 'animate-pulse' : ''}`} />
                      {comWeekPlanLoading ? 'Génération...' : comWeekPlan ? 'Regénérer' : 'Générer les idées'}
                    </button>
                  </div>

                  {comWeekPlanLoading && (
                    <div className="text-center py-8 text-white/30 text-sm">
                      <div className="inline-block w-5 h-5 border-2 border-violet-neon/30 border-t-violet-neon rounded-full animate-spin mr-2" />
                      Claude planifie votre semaine...
                    </div>
                  )}

                  {!comWeekPlanLoading && comWeekPlan && (() => {
                    const byDay = weekDays.map(d => ({
                      ...d,
                      aiPosts: comWeekPlan.filter(p => p.date === d.date),
                    })).filter(d => d.aiPosts.length > 0);

                    const alreadySaved = byDay.every(d =>
                      d.aiPosts.every(p => savedCalPosts.some(s => s.date === p.date && s.platform === p.platform && s.text === p.text))
                    );

                    return (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <p className="text-xs text-white/30">{comWeekPlan.length} posts générés pour cette semaine</p>
                          <button
                            onClick={() => savePostsBatchMutation.mutate(comWeekPlan.map(p => ({ date: p.date, platform: p.platform, type: p.type, angle: p.angle, text: p.text })))}
                            disabled={savePostsBatchMutation.isLoading || alreadySaved}
                            className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/25 text-emerald-400 text-xs font-bold hover:bg-emerald-500/25 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                          >
                            {alreadySaved ? <><Check className="w-3.5 h-3.5" /> Déjà sauvegardé</> : savePostsBatchMutation.isLoading ? 'Sauvegarde...' : <><CheckCircle className="w-3.5 h-3.5" /> Sauvegarder dans le calendrier</>}
                          </button>
                        </div>
                        {byDay.map(d => (
                          <div key={d.date} className="rounded-xl border border-white/8 overflow-hidden">
                            <div className="flex items-center gap-3 px-4 py-2.5 bg-white/3 border-b border-white/5">
                              <span className="font-bebas text-base tracking-wider text-white">{d.day}</span>
                              <span className="text-xs text-white/30">{new Date(d.date + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</span>
                            </div>
                            <div className="divide-y divide-white/5">
                              {d.aiPosts.map((p, pi) => {
                                const pid = `week-${d.date}-${pi}`;
                                return (
                                  <div key={pi} className="p-4">
                                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                                      <span className={`w-2 h-2 rounded-full flex-shrink-0 ${PLAT[p.platform]?.dot ?? 'bg-white/30'}`} />
                                      <span className={`text-xs font-bold ${PLAT[p.platform]?.color ?? 'text-white/50'}`}>{p.platform}</span>
                                      <span className="text-white/20 text-xs">·</span>
                                      <span className="text-xs text-white/40">{p.type}</span>
                                      <span className="ml-auto text-[10px] text-violet-neon/60 italic">{p.angle}</span>
                                    </div>
                                    <div className="relative bg-white/3 rounded-lg p-3">
                                      <pre className="text-xs text-white/75 whitespace-pre-wrap font-sans leading-relaxed pr-8">{p.text}</pre>
                                      <button onClick={() => copyPost(p.text, pid)} className="absolute top-2 right-2 p-1.5 rounded-lg bg-white/5 hover:bg-white/10 transition-colors text-white/40 hover:text-white">
                                        {comCopiedId === pid ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}

                  {!comWeekPlanLoading && !comWeekPlan && (
                    <p className="text-white/20 text-xs text-center py-4">Renseigne le contexte (optionnel) puis clique sur "Générer les idées" — Claude planifie toute la semaine.</p>
                  )}
                </div>
              );
            })()}

            {/* ── Stratégie éditoriale 2 ans ── */}
            {(() => {
              const generateStrategy = async () => {
                setComStrategyLoading(true);
                setComStrategy(null);
                try {
                  const { data } = await api.post('/admin/communication/generate-strategy', { monthCount: 24 });
                  setComStrategy(data.data.strategy);
                } catch {
                  toast.error('Erreur lors de la génération de la stratégie');
                } finally {
                  setComStrategyLoading(false);
                }
              };

              const copyPost = (text: string, id: string) => {
                navigator.clipboard.writeText(text);
                setComCopiedId(id);
                setTimeout(() => setComCopiedId(null), 2000);
              };

              return (
                <div className="glass-card p-5 space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <div>
                      <p className="text-xs text-white/30 uppercase tracking-widest mb-0.5">Planning IA</p>
                      <h3 className="font-bebas text-xl tracking-wider text-white">STRATÉGIE 2 ANS</h3>
                    </div>
                    <button
                      onClick={generateStrategy}
                      disabled={comStrategyLoading}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-sm font-semibold hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <Sparkles className={`w-3.5 h-3.5 text-violet-neon ${comStrategyLoading ? 'animate-pulse' : ''}`} />
                      {comStrategyLoading ? 'Génération en cours...' : comStrategy ? 'Regénérer la stratégie' : 'Générer la stratégie 2 ans'}
                    </button>
                  </div>

                  {comStrategyLoading && (
                    <div className="text-center py-10 text-white/30 text-sm">
                      <div className="inline-block w-5 h-5 border-2 border-violet-neon/30 border-t-violet-neon rounded-full animate-spin mr-2" />
                      Claude planifie vos 24 prochains mois... (15-20 secondes)
                    </div>
                  )}

                  {!comStrategyLoading && !comStrategy && (
                    <p className="text-white/20 text-xs text-center py-6">Génère une ligne éditoriale mois par mois sur 2 ans — thème, formats prioritaires et idée pilier pour chaque mois.</p>
                  )}

                  {!comStrategyLoading && comStrategy && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {comStrategy.map((m, i) => (
                        <div key={m.month} className="rounded-xl border border-white/8 bg-white/2 p-4 space-y-2 hover:border-violet-neon/20 transition-colors group">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-white/25 font-semibold uppercase tracking-widest">{String(i + 1).padStart(2, '0')}</span>
                            <span className="text-xs text-violet-neon/60 font-medium capitalize">{m.label}</span>
                          </div>
                          <p className="text-sm font-semibold text-white leading-snug">{m.theme}</p>
                          <div className="flex flex-wrap gap-1">
                            {m.formats.map((f, fi) => (
                              <span key={fi} className="text-[10px] px-2 py-0.5 rounded-full bg-violet-neon/10 text-violet-neon/70 border border-violet-neon/15">{f}</span>
                            ))}
                          </div>
                          <div className="relative pt-2 border-t border-white/5">
                            <p className="text-[11px] text-white/40 italic leading-relaxed pr-6">💡 {m.pillar}</p>
                            <button onClick={() => copyPost(m.pillar, `str-${m.month}`)} className="absolute top-2 right-0 p-1 text-white/20 hover:text-white/60 transition-colors">
                              {comCopiedId === `str-${m.month}` ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Event mode panel */}
            {calMode === 'event' && (
              <div className="glass-card p-4 space-y-3">
                <p className="text-white/40 text-xs font-semibold uppercase tracking-widest">Événements planifiés</p>
                {calEvents.length === 0 && !calShowAdd && (
                  <p className="text-white/30 text-xs">Aucun événement ajouté — le calendrier affiche le planning standard.</p>
                )}
                {calEvents.map(ev => (
                  <div key={ev.id} className="flex items-center justify-between bg-violet-neon/10 border border-violet-neon/20 rounded-lg px-3 py-2">
                    <div>
                      <p className="text-sm font-semibold text-white">{ev.name}</p>
                      <p className="text-xs text-violet-neon/70">
                        {new Date(ev.date + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                      </p>
                    </div>
                    <button onClick={() => setCalEvents(prev => prev.filter(e => e.id !== ev.id))} className="text-white/30 hover:text-rose-400 transition-colors p-1">
                      <XCircle className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                {calShowAdd ? (
                  <div className="space-y-4">
                    {/* Events from platform DB */}
                    {(() => {
                      const addedIds = new Set(calEvents.map(e => e.id));
                      const platformEvs = ((publishedEventsData ?? []) as Array<{ id: string; title: string; eventDate: string }>)
                        .filter(ev => !addedIds.has(ev.id))
                        .sort((a, b) => new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime());

                      const addFromPlatform = (ev: { id: string; title: string; eventDate: string }) => {
                        const dateStr = ev.eventDate.slice(0, 10);
                        const evDate = new Date(dateStr + 'T12:00:00');
                        setCalEvents(prev => [...prev, { id: ev.id, name: ev.title, date: dateStr }]);
                        setCalMonth(new Date(evDate.getFullYear(), evDate.getMonth(), 1));
                        setCalShowAdd(false);
                      };

                      return (
                        <div>
                          <p className="text-[10px] text-white/30 uppercase tracking-widest mb-2">Événements sur la plateforme</p>
                          {platformEvs.length === 0 ? (
                            <p className="text-white/20 text-xs px-1">Tous les événements sont déjà ajoutés.</p>
                          ) : (
                            <div className="max-h-48 overflow-y-auto space-y-1 pr-1">
                              {platformEvs.map(ev => (
                                <button
                                  key={ev.id}
                                  onClick={() => addFromPlatform(ev)}
                                  className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-white/3 hover:bg-violet-neon/15 border border-white/5 hover:border-violet-neon/30 transition-all text-left group"
                                >
                                  <span className="text-sm text-white/80 group-hover:text-white truncate">{ev.title}</span>
                                  <span className="text-[10px] text-white/30 group-hover:text-violet-neon flex-shrink-0">
                                    {new Date(ev.eventDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Manual fallback */}
                    <div>
                      <p className="text-[10px] text-white/30 uppercase tracking-widest mb-2">Événement non encore sur la plateforme</p>
                      <div className="flex items-end gap-2 flex-wrap">
                        <div className="flex-1 min-w-[180px]">
                          <input
                            type="text"
                            placeholder="Nom de l'événement"
                            value={calNewEvent.name}
                            onChange={e => setCalNewEvent(prev => ({ ...prev, name: e.target.value }))}
                            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-white/20 focus:outline-none focus:border-violet-neon/50"
                          />
                        </div>
                        <div>
                          <input
                            type="date"
                            value={calNewEvent.date}
                            min="2026-08-01"
                            max="2028-08-31"
                            onChange={e => setCalNewEvent(prev => ({ ...prev, date: e.target.value }))}
                            className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-neon/50"
                          />
                        </div>
                        <button
                          onClick={() => {
                            if (calNewEvent.name && calNewEvent.date) {
                              const evDate = new Date(calNewEvent.date + 'T12:00:00');
                              setCalEvents(prev => [...prev, { id: Date.now().toString(), name: calNewEvent.name, date: calNewEvent.date }]);
                              setCalMonth(new Date(evDate.getFullYear(), evDate.getMonth(), 1));
                              setCalNewEvent({ name: '', date: '' });
                              setCalShowAdd(false);
                            }
                          }}
                          className="px-3 py-2 bg-white/10 text-white text-xs font-bold rounded-lg hover:bg-white/15 transition-colors"
                        >
                          Ajouter
                        </button>
                      </div>
                    </div>

                    <button
                      onClick={() => { setCalShowAdd(false); setCalNewEvent({ name: '', date: '' }); }}
                      className="text-xs text-white/30 hover:text-white transition-colors"
                    >
                      Annuler
                    </button>
                  </div>
                ) : (
                  <button onClick={() => setCalShowAdd(true)} className="flex items-center gap-1.5 text-xs text-violet-neon hover:text-white transition-colors">
                    <span className="text-base leading-none">+</span> Ajouter un événement
                  </button>
                )}
              </div>
            )}

            {/* Month calendar */}
            <div className="glass-card overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
                <button
                  onClick={() => { if (canPrevMonth) { const d = new Date(calMonth); d.setMonth(d.getMonth() - 1); setCalMonth(d); setCalSelectedDay(null); } }}
                  disabled={!canPrevMonth}
                  className="p-1.5 rounded-lg hover:bg-white/5 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-4 h-4 text-white" />
                </button>
                <p className="font-semibold text-white capitalize text-sm">{monthLabel(calMonth)}</p>
                <button
                  onClick={() => { if (canNextMonth) { const d = new Date(calMonth); d.setMonth(d.getMonth() + 1); setCalMonth(d); setCalSelectedDay(null); } }}
                  disabled={!canNextMonth}
                  className="p-1.5 rounded-lg hover:bg-white/5 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="w-4 h-4 text-white" />
                </button>
              </div>
              <div className="grid grid-cols-7 border-b border-white/5">
                {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map(d => (
                  <div key={d} className="px-1 py-2 text-center text-[10px] font-bold text-white/30 uppercase tracking-widest">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {gridDays.map((dateStr, idx) => {
                  if (!dateStr) return <div key={`e${idx}`} className="min-h-[76px] border-b border-r border-white/5 bg-white/1" />;
                  const { posts, eventDays } = getDayPosts(dateStr);
                  const daysSaved = savedCalPosts.filter(s => s.date === dateStr);
                  const hasSaved = daysSaved.length > 0;
                  const isSelected = calSelectedDay === dateStr;
                  const hasEvent = eventDays.length > 0;
                  const isWeekend = getDow(dateStr) >= 5;
                  const isToday = dateStr === todayStr;
                  const dayNum = parseInt(dateStr.slice(-2));
                  return (
                    <div
                      key={dateStr}
                      onClick={() => setCalSelectedDay(isSelected ? null : dateStr)}
                      className={`min-h-[76px] p-1.5 border-b border-r border-white/5 cursor-pointer transition-colors ${
                        isSelected ? 'bg-violet-neon/15 ring-1 ring-inset ring-violet-neon/40' :
                        hasSaved ? 'bg-emerald-500/5 hover:bg-emerald-500/10' :
                        hasEvent ? 'bg-amber-400/8 hover:bg-amber-400/12' :
                        isWeekend ? 'bg-white/1 hover:bg-white/4' : 'hover:bg-white/3'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-[11px] font-bold leading-none ${
                          isToday ? 'bg-violet-neon text-white rounded-full w-[18px] h-[18px] flex items-center justify-center text-[9px]' :
                          isWeekend ? 'text-white/30' : 'text-white/50'
                        }`}>{dayNum}</span>
                        <div className="flex items-center gap-0.5">
                          {hasSaved && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0" title="Posts sauvegardés" />}
                          {hasEvent && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 flex-shrink-0" />}
                        </div>
                      </div>
                      <div className="space-y-0.5">
                        {hasSaved ? (
                          <>
                            {daysSaved.slice(0, 3).map((s, si) => (
                              <div key={si} className="flex items-center gap-1">
                                <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${PLAT[s.platform]?.dot || 'bg-emerald-400'}`} />
                                <span className="text-[9px] text-emerald-400/70 truncate leading-tight">{s.platform.slice(0, 2).toUpperCase()}</span>
                              </div>
                            ))}
                            {daysSaved.length > 3 && <span className="text-[9px] text-emerald-400/40">+{daysSaved.length - 3}</span>}
                          </>
                        ) : (
                          <>
                            {posts.slice(0, 3).map((p, pi) => (
                              <div key={pi} className="flex items-center gap-1">
                                <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${PLAT[p.platform]?.dot || 'bg-white/30'}`} />
                                <span className="text-[9px] text-white/40 truncate leading-tight">{p.platform.slice(0, 2).toUpperCase()}</span>
                              </div>
                            ))}
                            {posts.length > 3 && <span className="text-[9px] text-white/25">+{posts.length - 3}</span>}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center gap-4 px-4 py-2.5 border-t border-white/5 flex-wrap">
                {Object.entries(PLAT).map(([name, { dot }]) => (
                  <span key={name} className="flex items-center gap-1.5 text-[10px] text-white/40">
                    <span className={`w-2 h-2 rounded-full ${dot}`} />{name}
                  </span>
                ))}
                <span className="flex items-center gap-1.5 text-[10px] text-emerald-400/70">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />Posts sauvegardés
                </span>
                {calMode === 'event' && (
                  <span className="flex items-center gap-1.5 text-[10px] text-amber-400/70">
                    <span className="w-2 h-2 rounded-full bg-amber-400" />Jour événement
                  </span>
                )}
                <span className="ml-auto text-[10px] text-white/20">Cliquer sur un jour pour voir le post</span>
              </div>
            </div>

            {/* Day detail */}
            {calSelectedDay && selectedData && (
              <div className="glass-card p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-white text-sm">
                      {new Date(calSelectedDay + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                    </p>
                    {(() => {
                      const dayDbPosts = savedCalPosts.filter(s => s.date === calSelectedDay);
                      if (dayDbPosts.length === 0) return null;
                      return <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 mt-1"><CheckCircle className="w-3 h-3" />{dayDbPosts.length} post{dayDbPosts.length > 1 ? 's' : ''} sauvegardé{dayDbPosts.length > 1 ? 's' : ''}</span>;
                    })()}
                    {selectedData.eventDays.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {selectedData.eventDays.map((ed, i) => (
                          <span key={i} className="text-[10px] px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-400 font-semibold">
                            {ed.label} · {ed.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <button onClick={() => setCalSelectedDay(null)} className="text-white/30 hover:text-white p-1 flex-shrink-0">
                    <XCircle className="w-4 h-4" />
                  </button>
                </div>

                {/* Posts sauvegardés pour ce jour */}
                {(() => {
                  const dayDbPosts = savedCalPosts.filter(s => s.date === calSelectedDay);
                  if (dayDbPosts.length === 0) return null;
                  return (
                    <div className="rounded-xl border border-emerald-500/20 overflow-hidden">
                      <div className="flex items-center gap-2 px-4 py-2.5 bg-emerald-500/5 border-b border-emerald-500/10">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                        <p className="text-xs font-semibold text-emerald-400">Posts sauvegardés ({dayDbPosts.length})</p>
                      </div>
                      <div className="divide-y divide-white/5">
                        {dayDbPosts.map(s => (
                          <div key={s.id} className="p-3 space-y-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`w-2 h-2 rounded-full ${PLAT[s.platform]?.dot ?? 'bg-white/30'}`} />
                              <span className={`text-xs font-bold ${PLAT[s.platform]?.color ?? 'text-white/50'}`}>{s.platform}</span>
                              <span className="text-white/20 text-xs">·</span>
                              <span className="text-xs text-white/40">{s.type}</span>
                              {s.angle && <span className="text-[10px] text-violet-neon/50 italic ml-auto">{s.angle}</span>}
                            </div>
                            <pre className="text-xs text-white/70 whitespace-pre-wrap font-sans leading-relaxed bg-white/3 rounded-lg p-3">{s.text}</pre>
                            <div className="flex items-center gap-2">
                              <button onClick={() => { navigator.clipboard.writeText(s.text); setComCopiedId(`db-${s.id}`); setTimeout(() => setComCopiedId(null), 2000); }}
                                className="flex items-center gap-1 text-[10px] px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-white/40 hover:text-white transition-colors">
                                {comCopiedId === `db-${s.id}` ? <><Check className="w-3 h-3 text-emerald-400" /> Copié</> : <><Copy className="w-3 h-3" /> Copier</>}
                              </button>
                              <button onClick={() => { if (confirm('Supprimer ce post ?')) deleteCalPostMutation.mutate(s.id); }}
                                className="flex items-center gap-1 text-[10px] px-2.5 py-1 rounded-lg bg-rose-neon/5 hover:bg-rose-neon/15 text-rose-neon/40 hover:text-rose-neon transition-colors ml-auto">
                                <Trash2 className="w-3 h-3" /> Supprimer
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {savedCalPosts.filter(s => s.date === calSelectedDay).length === 0 && (
                  <p className="text-white/30 text-xs">Aucun post IA sauvegardé pour ce jour. Génère et sauvegarde un planning semaine pour le remplir.</p>
                )}
              </div>
            )}

            {/* Templates library */}
            <div>
              <p className="text-white/40 text-xs font-semibold uppercase tracking-widest mb-3">Bibliothèque de templates</p>
              <div className="space-y-3">
                {TEMPLATES.map((t) => (
                  <div key={t.id} className="glass-card overflow-hidden">
                    <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/5 flex-wrap">
                      <p className="font-semibold text-sm text-white">{t.title}</p>
                      <div className="flex items-center gap-2 flex-wrap">
                        {t.platforms.map((pl) => (
                          <span key={pl} className={`text-xs px-2 py-0.5 rounded bg-white/5 ${PLAT[pl]?.color || 'text-white/50'}`}>{pl}</span>
                        ))}
                        <span className={`text-xs px-2 py-0.5 rounded font-semibold ${urgencyLabel(t.urgency).cls}`}>
                          {urgencyLabel(t.urgency).label}
                        </span>
                      </div>
                    </div>
                    <div className="p-4 space-y-3">
                      <div className="relative">
                        <pre className="bg-white/3 border border-white/8 rounded-lg p-4 text-xs text-white/80 whitespace-pre-wrap font-sans leading-relaxed">{t.content}</pre>
                        <button
                          onClick={() => handleCopy(t.content, t.id)}
                          className="absolute top-2 right-2 p-1.5 rounded-lg bg-white/5 hover:bg-white/10 transition-colors text-white/40 hover:text-white"
                          title="Copier"
                        >
                          {copiedId === t.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                      {t.tip && (
                        <p className="text-xs text-violet-neon/70 bg-violet-neon/5 rounded-lg px-3 py-2">
                          💡 {t.tip}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Tone guide */}
            <div>
              <p className="text-white/40 text-xs font-semibold uppercase tracking-widest mb-3">Guide du ton</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="glass-card p-4">
                  <p className="text-emerald-400 font-bold text-xs uppercase tracking-widest mb-3">Ce qu'on fait ✓</p>
                  <ul className="space-y-2">
                    {['Parler simplement, comme à un ami', 'Être direct — une idée par post', 'Utiliser des chiffres concrets (2 min, 0 FCFA d\'avance...)', 'Montrer la fierté du Gabon', 'Créer l\'urgence sans mentir', 'Répondre aux commentaires'].map((item) => (
                      <li key={item} className="text-xs text-white/60 flex items-start gap-2">
                        <CheckCircle className="w-3 h-3 text-emerald-400 mt-0.5 flex-shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="glass-card p-4">
                  <p className="text-rose-neon font-bold text-xs uppercase tracking-widest mb-3">Ce qu'on évite ✗</p>
                  <ul className="space-y-2">
                    {['Les textes trop longs sans structure', 'Le jargon technique (API, webhook...)', 'Plusieurs messages dans un seul post', 'Poster sans visuel', 'Les fautes d\'orthographe visibles', 'Supprimer les commentaires négatifs'].map((item) => (
                      <li key={item} className="text-xs text-white/60 flex items-start gap-2">
                        <XCircle className="w-3 h-3 text-rose-neon mt-0.5 flex-shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Hashtags */}
            <div>
              <p className="text-white/40 text-xs font-semibold uppercase tracking-widest mb-3">Banque de hashtags</p>
              <div className="space-y-3">
                <div className="glass-card p-4">
                  <p className="text-white/30 text-[10px] font-bold uppercase tracking-widest mb-2">Permanents — dans chaque post</p>
                  <div className="flex flex-wrap gap-2">
                    {HASHTAGS_PERMANENT.map((h) => (
                      <button key={h} onClick={() => handleCopy(h, h)} className="text-xs px-2.5 py-1 rounded-lg bg-violet-neon/10 text-violet-neon hover:bg-violet-neon/20 transition-colors font-mono">
                        {copiedId === h ? '✓ copié' : h}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="glass-card p-4">
                  <p className="text-white/30 text-[10px] font-bold uppercase tracking-widest mb-2">Situationnels — selon le post</p>
                  <div className="flex flex-wrap gap-2">
                    {HASHTAGS_SITUATIONAL.map((h) => (
                      <button key={h} onClick={() => handleCopy(h, h)} className="text-xs px-2.5 py-1 rounded-lg bg-white/5 text-white/50 hover:bg-white/10 hover:text-white transition-colors font-mono">
                        {copiedId === h ? '✓ copié' : h}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

          </div>
        );
      })()}

      {/* ══ ONGLET : Prospection CRM ══ */}
      {tab === 'prospection' && <ProspectionTab />}

      {/* ══ ONGLET : Charte Graphique ══ */}
      {tab === 'charte' && <CharteGraphique />}

      {/* Preview modal */}
      <AnimatePresence>
        {previewEvent && (
          <EventPreviewModal event={previewEvent} onClose={() => setPreviewEvent(null)} />
        )}
      </AnimatePresence>

      {/* Reject modal */}
      <AnimatePresence>
        {rejectTarget && (
          <RejectModal
            eventTitle={rejectTarget.title}
            onConfirm={(reason) => {
              updateStatus.mutate({ id: rejectTarget.id, status: 'REJECTED', reason });
              setRejectTarget(null);
            }}
            onCancel={() => setRejectTarget(null)}
          />
        )}
      </AnimatePresence>

      {/* Reject changes modal */}
      <AnimatePresence>
        {rejectChangesTarget && (
          <RejectModal
            eventTitle={rejectChangesTarget.title}
            onConfirm={(adminNote) => {
              rejectEventChanges.mutate({ eventId: rejectChangesTarget.id, adminNote });
              setRejectChangesTarget(null);
            }}
            onCancel={() => setRejectChangesTarget(null)}
          />
        )}
      </AnimatePresence>

      {/* Revision modal */}
      <AnimatePresence>
        {revisionTarget && (
          <RevisionModal
            eventTitle={revisionTarget.title}
            onConfirm={(adminNote) => {
              updateStatus.mutate({ id: revisionTarget.id, status: 'NEEDS_REVISION', adminNote });
              setRevisionTarget(null);
            }}
            onCancel={() => setRevisionTarget(null)}
          />
        )}
      </AnimatePresence>

      {/* Edit scanner modal */}
      <AnimatePresence>
        {editingScanner && (
          <EditScannerModal
            scanner={editingScanner}
            events={publishedEventsData ?? []}
            onClose={() => setEditingScanner(null)}
            onSave={(id, payload) => updateScannerMutation.mutate({ id, payload })}
            isLoading={updateScannerMutation.isLoading}
          />
        )}
      </AnimatePresence>

      {/* Delete event confirmation modal */}
      <AnimatePresence>
        {deleteEventTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setDeleteEventTarget(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="glass-card p-6 max-w-sm w-full border border-red-500/30"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-bebas text-xl tracking-wider text-white mb-2">Supprimer l'événement ?</h3>
              <p className="text-sm text-white/60 mb-1">
                <span className="text-white font-medium">"{deleteEventTarget.title}"</span>
              </p>
              <p className="text-xs text-white/40 mb-6">
                Cette action est irréversible. Toutes les commandes, billets et paiements liés seront supprimés.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setDeleteEventTarget(null)}
                  className="flex-1 text-sm py-2 rounded-lg border border-white/10 text-white/50 hover:text-white/80 transition-colors"
                >
                  Annuler
                </button>
                <button
                  onClick={() => deleteEventMutation.mutate(deleteEventTarget.id)}
                  disabled={deleteEventMutation.isLoading}
                  className="flex-1 text-sm py-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/30 transition-colors disabled:opacity-40"
                >
                  {deleteEventMutation.isLoading ? 'Suppression…' : 'Supprimer'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
