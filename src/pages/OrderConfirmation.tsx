import { useEffect, useRef, useState } from 'react';
import { useParams, useLocation, useNavigate, Link, Navigate } from 'react-router-dom';
// useLocation est utilisé uniquement dans le guard OrderConfirmation (résolution sessionStorage)
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2, XCircle, Clock, Ticket,
  CalendarDays, MapPin, HelpCircle, RefreshCw, Share2, Mail,
  Smartphone, AlertCircle, Check, ImageDown,
} from 'lucide-react';
import { paymentService } from '../services/paymentService';
import { NGROK_SKIP_HEADER } from '../services/api';
import { useQueryClient } from 'react-query';
import { formatEventDate } from '../utils/formatDate';
import { useAuthStore } from '../stores/authStore';
import { playPaymentSuccess } from '../utils/sounds';
import { formatPrice } from '../utils/formatPrice';
import { normalizeGabonPhone, isValidGabonPhone, isPhoneMatchingProvider } from '../utils/phone';
import Button from '../components/common/Button';
import type { PaymentProvider } from '../types/ticket';
import { blobToBase64 } from '../utils/ticketCanvas';

// ─── Types ─────────────────────────────────────────────────────────────────────
type ConfirmationState = 'WAITING' | 'SUCCESS' | 'FAILURE' | 'RETRYABLE_FAILURE' | 'TIMEOUT' | 'UNAUTHORIZED';

type FailureType = 'insufficient_funds' | 'user_cancelled' | 'other';

function classifyClientFailure(failureReason: string | null): FailureType {
  if (!failureReason) return 'other';
  const r = failureReason.toUpperCase();
  if (r.includes('INSUFFI') || r.includes('SOLDE') || r.includes('BALANCE')) return 'insufficient_funds';
  if (r.includes('CANCEL') || r.includes('ANNUL')) return 'user_cancelled';
  return 'other';
}

const PROVIDERS = [
  { id: 'AIRTEL_MONEY' as const, name: 'Airtel Money', color: 'text-rose-neon', border: 'border-rose-neon', bg: 'bg-rose-neon/10' },
  { id: 'MOOV_MONEY' as const, name: 'Moov Money', color: 'text-cyan-neon', border: 'border-cyan-neon', bg: 'bg-cyan-neon/10' },
];

interface OrderItem {
  name: string;
  quantity: number;
  price: number;
}

interface NavState {
  paymentId: string | null;
  eventName: string;
  eventDate: string;
  venueName: string;
  coverImageUrl: string | null;
  amount: number;
  baseAmount?: number;
  ticketsCount: number;
  provider: PaymentProvider;
  orderItems: OrderItem[];
}

// ─── Config ───────────────────────────────────────────────────────────────────
const MAX_WAIT_MS = 8 * 60 * 1000; // 8 minutes — USSD coupe les données mobiles le temps de la saisie du PIN
const POLL_INTERVAL_MS = 5000;     // 5s — réduit la charge serveur sans dégradation UX
const SUPPORT_EMAIL = import.meta.env.VITE_SUPPORT_EMAIL || 'billetgab01@gmail.com';

// ─── Waiting animation ────────────────────────────────────────────────────────
function WaitingRings() {
  return (
    <div className="relative w-36 h-36 mx-auto flex items-center justify-center">
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          className="absolute inset-0 rounded-full border border-violet-neon/25"
          animate={{ scale: [1, 1.45 + i * 0.22], opacity: [0.5, 0] }}
          transition={{ duration: 2.5, delay: i * 0.85, repeat: Infinity, ease: 'easeOut' }}
        />
      ))}
      <motion.div
        className="relative w-20 h-20 bg-neon-gradient rounded-full flex items-center justify-center shadow-neon"
        animate={{ scale: [1, 1.07, 1] }}
        transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <Ticket className="w-9 h-9 text-white" />
      </motion.div>
    </div>
  );
}

// ─── Success icon ─────────────────────────────────────────────────────────────
function SuccessIcon() {
  return (
    <motion.div
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 18 }}
      className="relative w-24 h-24 mx-auto"
    >
      {[0, 1].map((i) => (
        <motion.div
          key={i}
          className="absolute inset-0 rounded-full bg-neon-gradient"
          animate={{ scale: [1, 1.7 + i * 0.3], opacity: [0.25, 0] }}
          transition={{ duration: 1.2, delay: 0.4 + i * 0.3, ease: 'easeOut' }}
        />
      ))}
      <div className="w-24 h-24 bg-neon-gradient rounded-full flex items-center justify-center shadow-neon">
        <CheckCircle2 className="w-11 h-11 text-white" />
      </div>
    </motion.div>
  );
}

// ─── Info block — utilisateur connecté ───────────────────────────────────────
function InfoBlock() {
  return (
    <div className="glass-card p-5 border border-violet-neon/15 space-y-4">
      <h3 className="font-bebas text-lg tracking-wider text-violet-neon flex items-center gap-2">
        <HelpCircle className="w-5 h-5" />
        Où et comment utiliser vos billets ?
      </h3>
      <div className="space-y-4 text-sm">
        {[
          {
            n: '1',
            title: 'Retrouver vos billets',
            body: "Sur mobile : appuyez sur l'icône billet dans la barre de navigation en haut. Sur ordinateur : cliquez sur \"Mes billets\" dans le menu de votre compte.",
          },
          {
            n: '2',
            title: "Le jour de l'événement",
            body: "Allez dans \"Mes billets\", affichez votre QR code et présentez votre écran à l'entrée. Vous pouvez aussi l'enregistrer en image dans votre galerie pour un accès hors connexion.",
          },
          {
            n: '3',
            title: 'Durée d\'accès',
            body: "Vos billets restent disponibles dans votre compte sans limite de temps, tant que votre compte BilletGab existe.",
          },
        ].map(({ n, title, body }) => (
          <div key={n} className="flex gap-3">
            <div className="w-5 h-5 rounded-full bg-violet-neon/20 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-violet-neon text-[10px] font-bold">{n}</span>
            </div>
            <div>
              <p className="text-white/80 font-semibold">{title}</p>
              <p className="text-white/50 mt-0.5 leading-relaxed">{body}</p>
            </div>
          </div>
        ))}
      </div>
      <Link
        to="/comment-ca-marche"
        className="inline-flex items-center gap-1.5 text-violet-neon text-sm font-semibold hover:underline mt-1"
      >
        <HelpCircle className="w-4 h-4" />
        Guide complet — Comment utiliser mes billets ?
      </Link>
    </div>
  );
}

// ─── Info block — guest (sans compte) ────────────────────────────────────────
function GuestInfoBlock() {
  return (
    <div className="glass-card p-5 border border-violet-neon/15 space-y-4">
      <h3 className="font-bebas text-lg tracking-wider text-violet-neon flex items-center gap-2">
        <Mail className="w-5 h-5" />
        Où trouver votre QR code ?
      </h3>
      <div className="space-y-4 text-sm">
        {[
          {
            n: '1',
            title: 'Vérifiez votre email et WhatsApp',
            body: "Vous allez recevoir votre QR code d'entrée par email et/ou WhatsApp. Vérifiez aussi votre dossier spam si vous ne le voyez pas dans les prochaines minutes.",
          },
          {
            n: '2',
            title: "Le jour de l'événement",
            body: "Ouvrez le message BilletGab, affichez votre QR code et présentez votre écran à l'entrée. Vous pouvez aussi l'enregistrer dans votre galerie pour un accès hors connexion.",
          },
          {
            n: '3',
            title: 'Retrouver vos billets',
            body: "Saisissez votre numéro WhatsApp sur billetgab.com/retrouver-mes-billets pour accéder à vos billets à tout moment, sans compte.",
          },
        ].map(({ n, title, body }) => (
          <div key={n} className="flex gap-3">
            <div className="w-5 h-5 rounded-full bg-violet-neon/20 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-violet-neon text-[10px] font-bold">{n}</span>
            </div>
            <div>
              <p className="text-white/80 font-semibold">{title}</p>
              <p className="text-white/50 mt-0.5 leading-relaxed">{body}</p>
            </div>
          </div>
        ))}
      </div>
      <Link
        to="/retrouver-mes-billets"
        className="inline-flex items-center gap-1.5 text-violet-neon text-sm font-semibold hover:underline mt-1"
      >
        <Ticket className="w-4 h-4" />
        Retrouver mes billets →
      </Link>
    </div>
  );
}

// ─── Guard : accès direct à l'URL sans passer par le checkout ────────────────
// Persiste le NavState dans sessionStorage pour survivre à un F5.
// sessionStorage est isolé par onglet et effacé à la fermeture — pas de fuite cross-session.
export default function OrderConfirmation() {
  const { orderId } = useParams<{ orderId: string }>();
  const location = useLocation();
  const storageKey = `confirm-${orderId}`;

  const resolvedState: NavState | null = (() => {
    if (location.state) {
      try { sessionStorage.setItem(storageKey, JSON.stringify(location.state)); } catch {}
      return location.state as NavState;
    }
    try {
      const saved = sessionStorage.getItem(storageKey);
      return saved ? (JSON.parse(saved) as NavState) : null;
    } catch { return null; }
  })();

  if (!resolvedState) return <Navigate to="/" replace />;
  return <OrderConfirmationInner initialState={resolvedState} />;
}

// ─── Main page ────────────────────────────────────────────────────────────────
function OrderConfirmationInner({ initialState }: { initialState: NavState }) {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuthStore();

  const state = initialState;

  const [confirmationState, setConfirmationState] = useState<ConfirmationState>('WAITING');
  const [failureType, setFailureType] = useState<FailureType>('other');
  const [currentPaymentId, setCurrentPaymentId] = useState<string | null>(state?.paymentId ?? null);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  // Refs pour l'accès async (online handler)
  const confirmationStateRef = useRef<ConfirmationState>('WAITING');
  const currentPaymentIdRef = useRef<string | null>(state?.paymentId ?? null);
  const [qrImageUrl, setQrImageUrl] = useState<string | null>(null);
  const [ticketDataUrl, setTicketDataUrl] = useState<string | null>(null);
  const [ticketError, setTicketError] = useState(false);
  const [ticketRetryCount, setTicketRetryCount] = useState(0);
  const [qrSaving, setQrSaving] = useState(false);
  // Même rendu backend (pdfService.generateTicketPNG) que le billet envoyé sur WhatsApp —
  // dérivé de qrImageUrl pour réutiliser le même token HMAC sans aller-retour serveur.
  const ticketImageUrl = qrImageUrl ? qrImageUrl.replace('/qr-public?', '/ticket-image-public?') : null;

  // Fetch le billet complet en base64 dès que l'URL est connue — sert à la fois
  // l'aperçu à l'écran et l'enregistrement (CSP-safe, un seul aller-retour serveur).
  // Vérifie le statut HTTP avant d'utiliser la réponse : sans ça, une erreur serveur
  // (JSON) était silencieusement traitée comme si c'était l'image du billet —
  // aperçu cassé à l'écran et téléchargement d'un fichier .png invalide, sans
  // aucun moyen de réessayer.
  useEffect(() => {
    if (!ticketImageUrl) return;
    let cancelled = false;
    setTicketError(false);
    fetch(ticketImageUrl, { headers: NGROK_SKIP_HEADER })
      .then(r => {
        if (!r.ok || !r.headers.get('content-type')?.startsWith('image/')) {
          throw new Error('Réponse invalide');
        }
        return r.blob();
      })
      .then(blob => blobToBase64(blob))
      .then(b64 => { if (!cancelled) setTicketDataUrl(b64); })
      .catch(() => { if (!cancelled) setTicketError(true); });
    return () => { cancelled = true; };
  }, [ticketImageUrl, ticketRetryCount]);

  // Retry form state
  const [retryProvider, setRetryProvider] = useState<'AIRTEL_MONEY' | 'MOOV_MONEY' | null>(state?.provider ?? null);
  const [retryPhone, setRetryPhone] = useState('');
  const [retryLoading, setRetryLoading] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync refs
  useEffect(() => { confirmationStateRef.current = confirmationState; }, [confirmationState]);
  useEffect(() => { currentPaymentIdRef.current = currentPaymentId; }, [currentPaymentId]);

  // Détection online/offline — le USSD coupe les données mobiles pendant la saisie du PIN.
  // Dès que la connexion revient, on poll immédiatement sans attendre le prochain tick.
  useEffect(() => {
    const handleOffline = () => setIsOffline(true);
    const handleOnline = async () => {
      setIsOffline(false);
      const pid = currentPaymentIdRef.current;
      if (!pid || confirmationStateRef.current !== 'WAITING') return;
      try {
        const result = await paymentService.getPaymentStatus(pid);
        if (result.status === 'SUCCESS') {
          clearInterval(pollRef.current!);
          setQrImageUrl(result.qrImageUrl ?? null);
          setConfirmationState('SUCCESS');
          playPaymentSuccess();
          queryClient.invalidateQueries('my-tickets');
        }
      } catch {}
    };
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Polling loop
  useEffect(() => {
    if (confirmationState !== 'WAITING') return;

    // No paymentId — fallback to 2-min timer
    if (!currentPaymentId) {
      timeoutRef.current = setTimeout(() => setConfirmationState('TIMEOUT'), MAX_WAIT_MS);
      return () => { if (timeoutRef.current) clearTimeout(timeoutRef.current); };
    }

    const paymentId = currentPaymentId;
    let attempts = 0;
    let cancelled = false;
    const MAX_ATTEMPTS = Math.floor(MAX_WAIT_MS / POLL_INTERVAL_MS);

    const checkStatus = async () => {
      attempts++;
      try {
        const result = await paymentService.getPaymentStatus(paymentId);
        if (cancelled) return;
        if (result.status === 'SUCCESS') {
          if (pollRef.current) clearInterval(pollRef.current);
          setQrImageUrl(result.qrImageUrl ?? null);
          setConfirmationState('SUCCESS');
          playPaymentSuccess();
          queryClient.invalidateQueries('my-tickets');
        } else if (result.status === 'FAILED' || result.status === 'CANCELLED') {
          if (pollRef.current) clearInterval(pollRef.current);
          const ft = classifyClientFailure(result.failureReason);
          setFailureType(ft);
          // Retryable = order still PENDING (pas POLLING_TIMEOUT) + pas expiré
          const isRetryable =
            result.orderStatus === 'PENDING' &&
            !result.failureReason?.includes('POLLING_TIMEOUT') &&
            (result.orderExpiresAt ? new Date(result.orderExpiresAt) > new Date() : false);
          setConfirmationState(isRetryable ? 'RETRYABLE_FAILURE' : 'FAILURE');
        } else if (attempts >= MAX_ATTEMPTS) {
          if (pollRef.current) clearInterval(pollRef.current);
          setConfirmationState('TIMEOUT');
        }
      } catch {
        // ignore transient network errors
      }
    };

    // Vérification immédiate — en DEV le paiement est déjà terminé au moment
    // du montage (auto-pay synchrone côté Checkout), inutile d'attendre le
    // premier tick de l'intervalle (5s) pour le découvrir.
    checkStatus();
    pollRef.current = setInterval(checkStatus, POLL_INTERVAL_MS);

    return () => { cancelled = true; if (pollRef.current) clearInterval(pollRef.current); };
  }, [confirmationState, currentPaymentId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleRetry = async () => {
    if (!orderId || !retryProvider || !isValidGabonPhone(retryPhone) || !isPhoneMatchingProvider(retryPhone, retryProvider)) return;
    setRetryLoading(true);
    setRetryError(null);
    try {
      const result = await paymentService.initiatePayment({
        orderId,
        method: retryProvider,
        phone: normalizeGabonPhone(retryPhone) ?? retryPhone,
      });
      setCurrentPaymentId(result?.paymentId ?? null);
      setConfirmationState('WAITING');
    } catch (err: unknown) {
      const errData = (err as { response?: { data?: { message?: string; code?: string } } })?.response?.data;
      if (errData?.code === 'NO_STOCK') {
        // Plus de places disponibles — rediriger vers la liste des événements
        navigate('/evenements', { replace: true });
        return;
      }
      setRetryError(errData?.message || 'Erreur lors du paiement. Réessayez.');
    } finally {
      setRetryLoading(false);
    }
  };

  const supportUrl = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`Problème commande ${orderId ?? ''}`)}&body=${encodeURIComponent(`Bonjour BilletGab,\n\nJ'ai un problème avec ma commande ${orderId ?? ''}.\n\nPouvez-vous m'aider ?\n\nMerci`)}`;


  return (
    <div className="min-h-screen bg-bg flex flex-col items-center justify-center px-4 py-16">
      <div className="w-full max-w-lg">
        <AnimatePresence mode="wait">

          {/* ── WAITING ── */}
          {confirmationState === 'WAITING' && (
            <motion.div
              key="waiting"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              className="text-center space-y-7"
            >
              <WaitingRings />

              <div>
                <h1 className="font-bebas text-3xl sm:text-4xl tracking-wide text-white mb-2">
                  Traitement en cours…
                </h1>
                <p className="text-white/55 text-sm max-w-xs mx-auto leading-relaxed">
                  {state?.provider === 'AIRTEL_MONEY' ? 'Airtel Money' : 'Moov Money'} traite votre paiement.
                </p>
              </div>

              {/* Guide étapes USSD */}
              <div className="glass-card p-5 border border-violet-neon/25 space-y-3 text-left">
                <p className="text-xs text-white/40 uppercase tracking-widest font-semibold">Que faire maintenant ?</p>
                {[
                  {
                    icon: <Smartphone className="w-4 h-4 flex-shrink-0" />,
                    label: 'Regardez votre téléphone',
                    desc: `Une demande de confirmation ${state?.provider === 'AIRTEL_MONEY' ? 'Airtel Money' : 'Moov Money'} va apparaître sous forme de popup ou de message USSD.`,
                    color: 'text-violet-neon',
                  },
                  {
                    icon: <Check className="w-4 h-4 flex-shrink-0" />,
                    label: 'Confirmez avec votre PIN',
                    desc: 'Saisissez votre code PIN Mobile Money pour valider le paiement.',
                    color: 'text-cyan-neon',
                  },
                  {
                    icon: <Clock className="w-4 h-4 flex-shrink-0" />,
                    label: 'Restez sur cette page',
                    desc: 'La confirmation est automatique — vos billets s\'afficheront dès que le paiement sera validé.',
                    color: 'text-white/50',
                  },
                ].map((step, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className={`w-7 h-7 rounded-full bg-white/[0.06] flex items-center justify-center flex-shrink-0 mt-0.5 ${step.color}`}>
                      {step.icon}
                    </div>
                    <div>
                      <p className={`text-sm font-semibold ${step.color}`}>{step.label}</p>
                      <p className="text-white/40 text-xs mt-0.5 leading-relaxed">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Récapitulatif rassurant */}
              {state && (
                <div className="glass-card p-4 border border-white/10 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-white/40">Événement</span>
                    <span className="text-white font-semibold line-clamp-1 max-w-[60%] text-right">
                      {state.eventName}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/40">Montant débité</span>
                    <span className="text-cyan-neon font-mono font-bold">{formatPrice(state.amount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/40">Billets</span>
                    <span className="text-white">
                      {state.ticketsCount} billet{state.ticketsCount > 1 ? 's' : ''}
                    </span>
                  </div>
                </div>
              )}

              {isOffline ? (
                <div className="flex items-center justify-center gap-2 text-amber-400/80 text-sm animate-pulse">
                  <Smartphone className="w-4 h-4 flex-shrink-0" />
                  <span>Saisissez votre code PIN sur votre téléphone…</span>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-2 text-white/25 text-xs">
                  <Clock className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>Ne fermez pas cette page — la confirmation peut prendre jusqu'à 4 minutes</span>
                </div>
              )}

              {orderId && (
                <p className="text-white/15 font-mono text-xs">Réf : {orderId}</p>
              )}

              {/* Lien discret vers "Mes billets" pendant l'attente */}
              <p className="text-white/20 text-xs">
                Vous avez déjà un SMS de confirmation ?{' '}
                <Link
                  to={isAuthenticated ? '/mes-billets' : '/retrouver-mes-billets'}
                  className="text-violet-neon/60 hover:text-violet-neon underline transition-colors"
                >
                  Vérifier mes billets
                </Link>
              </p>
            </motion.div>
          )}

          {/* ── SUCCESS ── */}
          {confirmationState === 'SUCCESS' && (
            <motion.div
              key="success"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              <div className="text-center space-y-4">
                <SuccessIcon />
                <div>
                  <h1 className="font-bebas text-4xl sm:text-5xl tracking-wide text-gradient mb-1">
                    Paiement confirmé !
                  </h1>
                  <p className="text-white/55 text-sm">
                    Vos billets sont prêts. Bon événement !
                  </p>
                </div>
              </div>

              {/* Récapitulatif complet */}
              {state && (
                <div className="glass-card p-5 border border-violet-neon/20 space-y-3">
                  {state.coverImageUrl && (
                    <img
                      src={state.coverImageUrl}
                      alt={state.eventName}
                      className="w-full h-32 object-cover object-top rounded-xl opacity-80"
                    />
                  )}
                  <h2 className="font-bebas text-xl tracking-wider text-white">{state.eventName}</h2>
                  <div className="flex items-center gap-1.5 text-white/50 text-sm">
                    <CalendarDays className="w-4 h-4 flex-shrink-0" />
                    {formatEventDate(state.eventDate)}
                  </div>
                  <div className="flex items-center gap-1.5 text-white/50 text-sm">
                    <MapPin className="w-4 h-4 flex-shrink-0" />
                    {state.venueName}
                  </div>

                  <div className="border-t border-white/5 pt-3 space-y-1.5">
                    {state.orderItems.map((item, i) => (
                      <div key={i} className="flex justify-between text-sm">
                        <span className="text-white/60">{item.name} ×{item.quantity}</span>
                        <span className="font-mono text-white/80">
                          {formatPrice(item.price * item.quantity)}
                        </span>
                      </div>
                    ))}
                    <div className="flex justify-between text-sm font-semibold pt-1.5 border-t border-white/5">
                      <span className="text-white">Total payé</span>
                      <span className="font-mono text-cyan-neon">{formatPrice(state.amount)}</span>
                    </div>
                  </div>

                  {orderId && (
                    <p className="text-white/20 font-mono text-xs pt-1">Réf : {orderId}</p>
                  )}
                </div>
              )}

              {/* Billet — même rendu que WhatsApp, téléchargeable dans la galerie */}
              {qrImageUrl && (
                <div className="glass-card p-5 border border-violet-neon/20 space-y-4">
                  <h3 className="font-bebas text-lg tracking-wider text-violet-neon text-center flex items-center justify-center gap-2">
                    <Ticket className="w-5 h-5" />
                    Mon billet
                  </h3>
                  <div className="flex flex-col items-center gap-4">
                    {ticketDataUrl
                      ? <img src={ticketDataUrl} alt="Billet BilletGab" className="w-full max-w-sm rounded-2xl border border-violet-neon/20" />
                      : ticketError
                        ? (
                          <div className="w-full max-w-sm aspect-[900/380] rounded-2xl border border-rose-neon/30 bg-rose-neon/5 flex flex-col items-center justify-center gap-3 p-4 text-center">
                            <p className="text-sm text-rose-neon/80">Impossible de charger l'aperçu du billet pour le moment.</p>
                            <button
                              onClick={() => { setTicketError(false); setTicketRetryCount(n => n + 1); }}
                              className="px-4 py-2 rounded-xl border border-violet-neon/40 bg-violet-neon/10 text-violet-neon text-xs font-semibold hover:bg-violet-neon/20 transition-colors"
                            >
                              Réessayer
                            </button>
                          </div>
                        )
                        : <div className="w-full max-w-sm aspect-[900/380] bg-white/5 rounded-2xl animate-pulse" />
                    }
                    <button
                      disabled={!ticketDataUrl}
                      onClick={async () => {
                        if (qrSaving || !ticketDataUrl) return;
                        setQrSaving(true);
                        try {
                          // Déjà en mémoire (même image que l'aperçu ci-dessus) — pas
                          // besoin d'un second aller-retour serveur pour l'enregistrer.
                          const res = await fetch(ticketDataUrl);
                          const blob = await res.blob();
                          const file = new File([blob], 'billet-billetgab.png', { type: 'image/png' });
                          if (navigator.share && navigator.canShare?.({ files: [file] })) {
                            await navigator.share({ files: [file], title: 'Mon billet BilletGab' });
                          } else {
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url; a.download = 'billet-billetgab.png';
                            document.body.appendChild(a); a.click(); document.body.removeChild(a);
                            setTimeout(() => URL.revokeObjectURL(url), 2000);
                          }
                        } catch (err) {
                          if (err instanceof Error && err.name !== 'AbortError') {
                            import('react-hot-toast').then(({ default: toast }) => toast.error('Erreur lors de la génération'));
                          }
                        } finally {
                          setQrSaving(false);
                        }
                      }}
                      className={`flex items-center gap-2 px-5 py-2.5 rounded-xl border transition-all text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed ${
                        qrSaving
                          ? 'bg-violet-neon/30 border-violet-neon/60 text-violet-neon cursor-wait'
                          : 'bg-violet-neon/20 border-violet-neon/40 text-violet-neon hover:bg-violet-neon/30'
                      }`}
                    >
                      {qrSaving
                        ? <><span className="w-4 h-4 border-2 border-violet-neon/40 border-t-violet-neon rounded-full animate-spin flex-shrink-0" />Préparation…</>
                        : <><ImageDown className="w-4 h-4" />Télécharger mon billet</>
                      }
                    </button>
                  </div>
                  <p className="text-center text-xs text-white/30 leading-relaxed">
                    QR code unique — présentez-le à l'entrée de l'événement
                  </p>
                </div>
              )}

              {/* Action principale */}
              <Button
                variant="primary"
                size="lg"
                className="w-full"
                onClick={() => navigate(isAuthenticated ? '/mes-billets' : '/retrouver-mes-billets', { replace: true })}
              >
                <Ticket className="w-4 h-4" />
                {isAuthenticated ? 'Voir mes billets' : 'Retrouver mes billets'}
              </Button>

              {/* Calendrier + partage */}
              {state && (
                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={() => {
                      const start = new Date(state.eventDate);
                      const end = new Date(start.getTime() + 4 * 3600_000);
                      const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
                      const ics = [
                        'BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT',
                        `SUMMARY:${state.eventName}`,
                        `DTSTART:${fmt(start)}`,
                        `DTEND:${fmt(end)}`,
                        `LOCATION:${state.venueName}`,
                        `DESCRIPTION:Billet BilletGab — Réf: ${orderId}`,
                        'END:VEVENT', 'END:VCALENDAR',
                      ].join('\r\n');
                      const blob = new Blob([ics], { type: 'text/calendar' });
                      const a = document.createElement('a');
                      a.href = URL.createObjectURL(blob);
                      a.download = `${state.eventName.replace(/\s+/g, '-')}.ics`;
                      a.click();
                    }}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-white/10 text-white/60 hover:border-violet-neon/40 hover:text-violet-neon transition-all text-sm font-semibold"
                  >
                    <CalendarDays className="w-4 h-4" />
                    Ajouter au calendrier
                  </button>
                  <button
                    onClick={() => {
                      const text = `Je viens d'acheter mes billets pour ${state.eventName} ! Rejoins-moi sur BilletGab : ${window.location.origin}/evenements`;
                      if (navigator.share) {
                        navigator.share({ title: state.eventName, text }).catch(() => {});
                      } else {
                        navigator.clipboard.writeText(text).then(() => {
                          import('react-hot-toast').then(({ default: toast }) => toast.success('Lien copié !'));
                        });
                      }
                    }}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-white/10 text-white/60 hover:border-violet-neon/40 hover:text-violet-neon transition-all text-sm font-semibold"
                  >
                    <Share2 className="w-4 h-4" />
                    Partager
                  </button>
                </div>
              )}

              {isAuthenticated ? <InfoBlock /> : <GuestInfoBlock />}
            </motion.div>
          )}

          {/* ── TIMEOUT ── */}
          {confirmationState === 'TIMEOUT' && (
            <motion.div
              key="timeout"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center space-y-6"
            >
              <div className="w-24 h-24 mx-auto bg-violet-neon/10 border-2 border-violet-neon/30 rounded-full flex items-center justify-center">
                <Clock className="w-11 h-11 text-violet-neon" />
              </div>

              <div>
                <h1 className="font-bebas text-3xl sm:text-4xl tracking-wide text-white mb-2">
                  Vérification en cours
                </h1>
                <p className="text-white/55 text-sm max-w-sm mx-auto leading-relaxed">
                  La confirmation prend plus de temps que prévu. Vos billets apparaîtront
                  automatiquement dans "Mes billets" dès que le paiement sera validé.
                </p>
              </div>

              <div className="glass-card p-4 border border-violet-neon/15 text-sm text-white/50 leading-relaxed space-y-3">
                <div className="flex items-start gap-2 p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/30">
                  <AlertCircle className="w-4 h-4 text-yellow-400 flex-shrink-0 mt-0.5" />
                  <p className="text-yellow-200/80 text-sm">
                    <span className="font-semibold text-yellow-300">Vous avez reçu un email BilletGab ou un SMS de votre opérateur ?</span>{' '}
                    Votre paiement est passé — vos billets sont en route. <strong className="text-yellow-300">Ne rachetez pas.</strong>
                  </p>
                </div>
                <p>
                  <span className="text-white/80 font-semibold">Aucun SMS reçu ?</span>{' '}
                  Votre compte n'a pas été débité. Vous pouvez retourner sur la page de l'événement pour recommencer.
                </p>
              </div>

              {orderId && (
                <p className="text-white/20 font-mono text-xs">Réf : {orderId}</p>
              )}

              <div className="flex flex-col gap-3">
                <Button variant="primary" size="lg" className="w-full" onClick={() => navigate(isAuthenticated ? '/mes-billets' : '/retrouver-mes-billets', { replace: true })}>
                  <Ticket className="w-4 h-4" />
                  {isAuthenticated ? 'Vérifier dans mes billets' : 'Retrouver mes billets'}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => navigate('/')}>
                  Retour à l'accueil
                </Button>
              </div>
            </motion.div>
          )}

          {/* ── RETRYABLE FAILURE (solde insuffisant / annulé) ── */}
          {confirmationState === 'RETRYABLE_FAILURE' && (
            <motion.div
              key="retryable-failure"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-5"
            >
              {/* Alerte contextuelle */}
              <div className="flex items-start gap-3 p-4 rounded-xl bg-rose-neon/10 border border-rose-neon/30">
                <AlertCircle className="w-5 h-5 text-rose-neon flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-rose-neon font-semibold text-sm">
                    {failureType === 'insufficient_funds' ? 'Solde insuffisant' :
                     failureType === 'user_cancelled' ? 'Paiement annulé' : 'Paiement non abouti'}
                  </p>
                  <p className="text-white/55 text-sm mt-0.5 leading-relaxed">
                    {failureType === 'insufficient_funds'
                      ? 'Votre compte Mobile Money ne dispose pas de fonds suffisants. Rechargez votre compte puis retentez le paiement ci-dessous.'
                      : failureType === 'user_cancelled'
                      ? 'Vous avez annulé la confirmation. Vos places sont toujours réservées — retentez le paiement ci-dessous.'
                      : 'Le paiement n\'a pas abouti. Vos places sont toujours réservées — retentez ci-dessous ou changez d\'opérateur.'}
                  </p>
                </div>
              </div>

              {/* Formulaire de retry */}
              <div className="glass-card p-5 space-y-4">
                <h2 className="font-bebas text-xl tracking-wider text-white">Retenter le paiement</h2>

                {/* Opérateur */}
                <div>
                  <label className="text-xs text-white/50 uppercase tracking-widest block mb-2">
                    Opérateur <span className="text-rose-neon">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {PROVIDERS.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => { setRetryProvider(p.id); setRetryPhone(''); }}
                        className={`relative flex items-center gap-2 p-3 rounded-xl border-2 transition-all ${
                          retryProvider === p.id ? `${p.border} ${p.bg}` : 'border-white/10 hover:border-violet-neon/30'
                        }`}
                      >
                        {retryProvider === p.id && (
                          <div className="absolute top-1.5 right-1.5 w-4 h-4 bg-neon-gradient rounded-full flex items-center justify-center">
                            <Check className="w-2.5 h-2.5 text-white" />
                          </div>
                        )}
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center ${p.bg}`}>
                          <Smartphone className={`w-3.5 h-3.5 ${p.color}`} />
                        </div>
                        <span className={`font-bebas text-sm tracking-wider ${p.color}`}>{p.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Numéro */}
                {retryProvider && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <label className="text-xs text-white/50 uppercase tracking-widest block mb-2">
                      Numéro {retryProvider === 'AIRTEL_MONEY' ? 'Airtel' : 'Moov'} <span className="text-rose-neon">*</span>
                    </label>
                    <div className="flex gap-2">
                      <div className="flex items-center gap-2 bg-bg-secondary border border-violet-neon/20 rounded-xl px-3 py-2.5 text-white/60 text-sm flex-shrink-0">
                        <span>🇬🇦</span><span>+241</span>
                      </div>
                      <input
                        value={retryPhone}
                        onChange={(e) => setRetryPhone(e.target.value)}
                        type="tel"
                        autoFocus
                        placeholder={retryProvider === 'AIRTEL_MONEY' ? '07X XXX XXX' : '06X XXX XXX'}
                        className="flex-1 bg-bg-secondary border border-violet-neon/20 rounded-xl px-4 py-2.5 text-white placeholder-white/20 focus:outline-none focus:border-violet-neon transition-colors"
                      />
                    </div>
                    {retryPhone.length >= 2 && isValidGabonPhone(retryPhone) && !isPhoneMatchingProvider(retryPhone, retryProvider) && (
                      <p className="text-xs text-rose-neon mt-1">
                        Ce numéro ne correspond pas à {retryProvider === 'AIRTEL_MONEY' ? 'Airtel (07X...)' : 'Moov (06X...)'}
                      </p>
                    )}
                  </motion.div>
                )}

                {retryError && (
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-neon/10 border border-rose-neon/30">
                    <XCircle className="w-4 h-4 text-rose-neon flex-shrink-0 mt-0.5" />
                    <p className="text-rose-neon text-sm">{retryError}</p>
                  </div>
                )}

                <Button
                  variant="primary"
                  size="lg"
                  onClick={handleRetry}
                  disabled={!retryProvider || !isValidGabonPhone(retryPhone) || !isPhoneMatchingProvider(retryPhone, retryProvider ?? 'AIRTEL_MONEY')}
                  isLoading={retryLoading}
                >
                  <RefreshCw className="w-4 h-4" />
                  Payer {state?.amount != null ? formatPrice(state.amount) : ''}
                </Button>
              </div>

              {orderId && <p className="text-white/15 font-mono text-xs text-center">Réf : {orderId}</p>}

              <Button variant="ghost" size="sm" onClick={() => navigate('/')}>
                Annuler — Retour à l'accueil
              </Button>
            </motion.div>
          )}

          {/* ── FAILURE (définitif — timeout polling) ── */}
          {confirmationState === 'FAILURE' && (
            <motion.div
              key="failure"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center space-y-6"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                className="w-24 h-24 mx-auto bg-rose-neon/10 border-2 border-rose-neon/30 rounded-full flex items-center justify-center"
              >
                <XCircle className="w-11 h-11 text-rose-neon" />
              </motion.div>

              <div>
                <h1 className="font-bebas text-3xl sm:text-4xl tracking-wide text-white mb-2">
                  Paiement non abouti
                </h1>
                <p className="text-white/55 text-sm max-w-sm mx-auto leading-relaxed">
                  Aucun montant n'a été débité de votre compte Mobile Money. Si un débit
                  a été effectué par erreur, un remboursement automatique sera traité sous
                  24 à 48 heures.
                </p>
              </div>

              {orderId && (
                <p className="text-white/20 font-mono text-xs">Réf : {orderId}</p>
              )}

              <div className="flex flex-col gap-3">
                <Button variant="primary" size="lg" onClick={() => navigate('/checkout')}>
                  <RefreshCw className="w-4 h-4" />
                  Recommencer l'achat
                </Button>
                <a
                  href={supportUrl}
                  className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-white/10 text-white/60 hover:text-white hover:border-white/30 transition-all text-sm font-semibold"
                >
                  <Mail className="w-4 h-4" />
                  Contacter le support
                </a>
                <Button variant="ghost" size="sm" onClick={() => navigate('/')}>
                  Retour à l'accueil
                </Button>
              </div>
            </motion.div>
          )}

          {/* ── UNAUTHORIZED ── */}
          {confirmationState === 'UNAUTHORIZED' && (
            <motion.div
              key="unauthorized"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center space-y-6"
            >
              <div className="w-24 h-24 mx-auto bg-rose-neon/10 border-2 border-rose-neon/30 rounded-full flex items-center justify-center">
                <XCircle className="w-11 h-11 text-rose-neon" />
              </div>
              <div>
                <h1 className="font-bebas text-3xl sm:text-4xl tracking-wide text-white mb-2">
                  Accès refusé
                </h1>
                <p className="text-white/55 text-sm max-w-sm mx-auto leading-relaxed">
                  Cette page de confirmation n'est pas accessible directement. Si vous cherchez vos billets, consultez votre espace personnel.
                </p>
              </div>
              <div className="flex flex-col gap-3">
                <Button variant="primary" size="lg" onClick={() => navigate('/mes-billets', { replace: true })}>
                  <Ticket className="w-4 h-4" />
                  Mes billets
                </Button>
                <Button variant="ghost" size="sm" onClick={() => navigate('/')}>
                  Retour à l'accueil
                </Button>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  );
}
