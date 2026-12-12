import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { eventsAPI, withdrawalsAPI } from "../../lib/api";
import { formatEventDate } from "../../lib/eventDate";
import { useAuthStore } from "../../store/authStore";
import toast from "react-hot-toast";
import {
  Calendar,
  MapPin,
  Image,
  Loader2,
  ArrowLeft,
  Edit2,
  Trash2,
  Upload,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  Users,
  Wallet,
} from "lucide-react";
import EventForm from "../../components/forms/EventForm";
import EventSales from "../../components/admin/EventSales";

export default function EventDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const isOrganizador = user?.role === "organizador";
  const isAdmin = user?.role === "admin";

  const [event, setEvent] = useState(null);
  const [statistics, setStatistics] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [approvalMode, setApprovalMode] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [balance, setBalance] = useState(null);
  const [isLoadingBalance, setIsLoadingBalance] = useState(false);
  const [withdrawalAmount, setWithdrawalAmount] = useState("");
  const [withdrawalNotes, setWithdrawalNotes] = useState("");
  const [isSubmittingWithdrawal, setIsSubmittingWithdrawal] = useState(false);
  const pending = event?.approvalStatus === "pending";
  const ownLink = user?.role === "fotografo" ? event?.photographers?.find(link => link.photographerId === user.id) : null;
  const salesHidden = ownLink?.commissionType === "fixed";
  const canWithdraw = event?.approvalStatus === "approved" && (
    (isOrganizador && event.organizerId === user?.id)
    || Boolean(ownLink)
  );

  useEffect(() => {
    loadEventDetails();
    loadStatistics();
  }, [id]);

  useEffect(() => {
    if (canWithdraw) {
      loadBalance();
    } else setBalance(null);
  }, [id, canWithdraw]);

  const loadBalance = async () => {
    setIsLoadingBalance(true);
    try {
      const response = await withdrawalsAPI.getBalance(id);
      if (response.data.success) {
        setBalance(response.data.data);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Erro ao carregar saldo");
    } finally {
      setIsLoadingBalance(false);
    }
  };

  const handleRequestWithdrawal = async (e) => {
    e.preventDefault();
    const amount = parseFloat(withdrawalAmount);
    if (!amount || amount <= 0) {
      toast.error("Informe um valor válido");
      return;
    }

    setIsSubmittingWithdrawal(true);
    try {
      const response = await withdrawalsAPI.create({
        eventId: id,
        amount,
        notes: withdrawalNotes || undefined,
      });
      if (response.data.success) {
        toast.success("Solicitação de resgate enviada!");
        setWithdrawalAmount("");
        setWithdrawalNotes("");
        loadBalance();
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Erro ao solicitar resgate"
      );
    } finally {
      setIsSubmittingWithdrawal(false);
    }
  };

  const loadEventDetails = async () => {
    try {
      const response = await eventsAPI.getById(id);
      if (response.data.success) {
        setEvent(response.data.data.event);
      }
    } catch (error) {
      toast.error("Erro ao carregar detalhes do evento");
      navigate("/admin/events");
    } finally {
      setIsLoading(false);
    }
  };

  const loadStatistics = async () => {
    try {
      const response = await eventsAPI.getStatistics(id);
      if (response.data.success) {
        setStatistics(response.data.data.statistics);
      }
    } catch (error) {
      console.error("Erro ao carregar estatísticas:", error);
    }
  };

  const handleUpdateEvent = async (formData) => {
    try {
      const response = approvalMode
        ? await eventsAPI.approve(id, formData)
        : await eventsAPI.update(id, formData);
      if (response.data.success) {
        toast.success(response.data.message || "Evento atualizado com sucesso!");
        setShowEditModal(false);
        loadEventDetails();
        loadStatistics();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Erro ao atualizar evento");
      throw error;
    }
  };

  const handleDeleteEvent = async () => {
    setIsDeleting(true);
    try {
      const response = await eventsAPI.delete(id);
      if (response.data.success) {
        toast.success("Evento excluído com sucesso!");
        navigate("/admin/events");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Erro ao excluir evento");
    } finally {
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-12 w-12 animate-spin text-lime" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="h-16 w-16 text-dim mx-auto mb-4" />
        <h2 className="text-xl font-semibold mb-2">
          Evento não encontrado
        </h2>
        <Link to="/admin/events" className="btn btn-primary mt-4">
          Voltar para Eventos
        </Link>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <Link
          to="/admin/events"
          className="inline-flex items-center text-muted hover:text-white mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Voltar para Eventos
        </Link>

        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center space-x-3 mb-2">
              <h1 className="text-3xl font-bold font-sora">{event.name}</h1>
              {pending ? (
                <span className="badge">Aguardando aprovação</span>
              ) : event.archivedAt ? (
                <span className="badge badge-danger">Arquivado</span>
              ) : event.isActive ? (
                <span className="badge badge-success">Ativo</span>
              ) : (
                <span className="badge badge-danger">Inativo</span>
              )}
            </div>

            <div className="flex flex-wrap gap-4 text-sm text-muted">
              <div className="flex items-center">
                <Calendar className="h-4 w-4 mr-2" />
                {formatEventDate(event.date, {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </div>

              {event.location && (
                <div className="flex items-center">
                  <MapPin className="h-4 w-4 mr-2" />
                  {event.location}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {isAdmin && pending && !event.archivedAt && (
              <button onClick={() => { setApprovalMode(true); setShowEditModal(true); }} className="btn btn-secondary flex items-center space-x-2">
                <CheckCircle className="h-4 w-4 text-muted" />
                <span>Aprovar e liberar</span>
              </button>
            )}
            {!isOrganizador && !event.archivedAt && (!pending || isAdmin) && (
              <>
                <button
                  onClick={() => { setApprovalMode(false); setShowEditModal(true); }}
                  className="btn btn-secondary flex items-center space-x-2"
                >
                  <Edit2 className="h-4 w-4" />
                  <span>Editar</span>
                </button>

                <button
                  onClick={() => setShowDeleteModal(true)}
                  className="btn bg-red-600 text-white hover:bg-red-700 flex items-center space-x-2"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Excluir</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {pending && (
        <div className="card mb-6 text-muted text-sm">
          Este evento aguarda a validação das comissões pelo administrador. Edição pelo fotógrafo, uploads, buscas e vendas ficam bloqueados até a liberação.
        </div>
      )}
      <div className="card mb-6">
        <h2 className="text-lg font-semibold font-sora mb-3">Comissões</h2>
        <div className="grid gap-4 md:grid-cols-2 text-sm">
          <div>Organizador: {event.organizer?.name || "Não associado"}{event.organizerId && ` — ${Number(event.organizerCommissionPercentage || 0).toLocaleString("pt-BR")}%`}</div>
          <div>
            {event.photographers?.length ? event.photographers.map(link => (
              <div key={link.photographerId}>
                Fotógrafo: {link.photographer?.name}
                {link.commissionType === "percentage" && ` — ${Number(link.commissionPercentage || 0).toLocaleString("pt-BR")}%`}
                {link.commissionType === "fixed" && link.fixedAmount !== undefined && ` — valor fixo ${Number(link.fixedAmount).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}`}
              </div>
            )) : "Fotógrafo: Não associado"}
          </div>
        </div>
      </div>

      {event.archivedAt && (
        <div className="card mb-6 text-muted text-sm">
          Evento arquivado em {new Date(event.archivedAt).toLocaleDateString("pt-BR")}.
          As fotos e vídeos foram removidos; vendas e métricas continuam disponíveis.
        </div>
      )}

      {/* Description */}
      {event.description && (
        <div className="card mb-6">
          <h2 className="text-lg font-semibold font-sora mb-3">
            Descrição
          </h2>
          <p className="text-muted whitespace-pre-wrap">
            {event.description}
          </p>
        </div>
      )}

      {/* Statistics */}
      {statistics && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          {/* Total Photos */}
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted mb-1">Total de Fotos</p>
                <p className="text-3xl font-bold">
                  {statistics.totalPhotos}
                </p>
              </div>
              <div className="p-3 rounded-xl" style={{ background: 'rgba(200,255,0,0.12)' }}>
                <Image className="h-8 w-8 text-lime" />
              </div>
            </div>
          </div>

          {/* Completed */}
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted mb-1">Processadas</p>
                <p className="text-3xl font-bold" style={{ color: '#00D4AA' }}>
                  {statistics.processingStatuses.completed}
                </p>
              </div>
              <div className="p-3 rounded-xl" style={{ background: 'rgba(0,212,170,0.12)' }}>
                <CheckCircle className="h-8 w-8 text-teal" />
              </div>
            </div>
          </div>

          {/* Processing */}
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted mb-1">Processando</p>
                <p className="text-3xl font-bold" style={{ color: '#FFC800' }}>
                  {statistics.processingStatuses.processing +
                    statistics.processingStatuses.pending}
                </p>
              </div>
              <div className="p-3 rounded-xl" style={{ background: 'rgba(255,200,0,0.12)' }}>
                <Clock className="h-8 w-8" style={{ color: '#FFC800' }} />
              </div>
            </div>
          </div>

          {/* Failed */}
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted mb-1">Com Erro</p>
                <p className="text-3xl font-bold" style={{ color: '#FF5050' }}>
                  {statistics.processingStatuses.failed}
                </p>
              </div>
              <div className="p-3 rounded-xl" style={{ background: 'rgba(255,80,80,0.12)' }}>
                <XCircle className="h-8 w-8" style={{ color: '#FF5050' }} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Face Recognition Stats */}
      {statistics && statistics.totalFaces > 0 && (
        <div className="card mb-6">
          <h2 className="text-lg font-semibold font-sora mb-4">
            Reconhecimento Facial
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex items-center space-x-4">
              <div className="p-3 rounded-xl" style={{ background: 'rgba(168,85,247,0.12)' }}>
                <Users className="h-8 w-8" style={{ color: '#A855F7' }} />
              </div>
              <div>
                <p className="text-sm text-muted">Total de Rostos</p>
                <p className="text-2xl font-bold">
                  {statistics.totalFaces}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="p-3 rounded-xl" style={{ background: 'rgba(56,189,248,0.12)' }}>
                <Image className="h-8 w-8" style={{ color: '#38BDF8' }} />
              </div>
              <div>
                <p className="text-sm text-muted">Fotos com Rostos</p>
                <p className="text-2xl font-bold">
                  {statistics.photosWithFaces}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      {!isOrganizador && !event.archivedAt && !pending && (
        <div className="card">
          <h2 className="text-lg font-semibold font-sora mb-4">Ações</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Link
              to={`/admin/events/${id}/upload`}
              className="btn btn-primary flex items-center justify-center space-x-2"
            >
              <Upload className="h-5 w-5" />
              <span>Upload de Fotos</span>
            </Link>

            <Link
              to={`/admin/events/${id}/photos`}
              className="btn btn-secondary flex items-center justify-center space-x-2"
            >
              <Image className="h-5 w-5" />
              <span>Ver Fotos do Evento</span>
            </Link>
          </div>
        </div>
      )}

      {/* Sales (admin/fotografo only — organizador vê apenas agregados no saldo) */}
      {!isOrganizador && !salesHidden && !pending && (
        <div className="mt-6">
          <EventSales eventId={id} archived={Boolean(event.archivedAt)} />
        </div>
      )}

      {/* Saldo e Resgate (organizador) */}
      {canWithdraw && (
        <div className="card mt-6">
          <h2 className="text-lg font-semibold font-sora mb-4 flex items-center gap-2">
            <Wallet className="h-5 w-5 text-lime" />
            Saldo e Resgate
          </h2>

          {isLoadingBalance ? (
            <Loader2 className="h-6 w-6 animate-spin text-lime" />
          ) : balance ? (
            <div>
              <div className={`grid grid-cols-1 ${salesHidden ? "md:grid-cols-2" : "md:grid-cols-3"} gap-4 mb-6`}>
                {!salesHidden && (
                  <div className="p-4 rounded-xl" style={{ background: 'var(--bg)' }}>
                    <p className="text-sm text-muted mb-1">Total Vendido</p>
                    <p className="text-xl font-bold">
                      R$ {parseFloat(balance.balance.totalRevenue || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                )}
                <div className="p-4 rounded-xl" style={{ background: 'var(--bg)' }}>
                  <p className="text-sm text-muted mb-1">{salesHidden ? "Valor a Receber" : "Comissão Total"}</p>
                  <p className="text-xl font-bold">
                    R$ {parseFloat(balance.balance.commissionTotal || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
                <div className="p-4 rounded-xl" style={{ background: 'rgba(200,255,0,0.12)' }}>
                  <p className="text-sm text-muted mb-1">Disponível para Resgate</p>
                  <p className="text-xl font-bold text-lime">
                    R$ {parseFloat(balance.balance.availableBalance || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
              </div>

              {balance.hasOpenRequest ? (
                <div className="p-4 rounded-xl text-sm" style={{ background: 'rgba(255,200,0,0.12)', color: '#FFC800' }}>
                  Já existe uma solicitação de resgate em aberto para este evento.
                </div>
              ) : !user?.pixKey ? (
                <div className="p-4 rounded-xl text-sm" style={{ background: 'rgba(255,80,80,0.12)', color: '#FF5050' }}>
                  Você ainda não possui uma chave PIX cadastrada. Entre em contato com o administrador para cadastrá-la antes de solicitar um resgate.
                </div>
              ) : (
                <form onSubmit={handleRequestWithdrawal} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-muted uppercase tracking-wider mb-2">
                      Chave PIX
                    </label>
                    <input
                      type="text"
                      value={user.pixKey}
                      className="input opacity-60 cursor-not-allowed"
                      disabled
                      readOnly
                    />
                    <p className="mt-1 text-xs text-muted">
                      A chave PIX é a mesma cadastrada no seu perfil e não pode ser alterada aqui.
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-muted uppercase tracking-wider mb-2">
                      Valor do Resgate (R$)
                    </label>
                    <input
                      type="number"
                      value={withdrawalAmount}
                      onChange={(e) => setWithdrawalAmount(e.target.value)}
                      step="0.01"
                      min="0.01"
                      max={Number(balance.balance.availableBalance).toFixed(2)}
                      className="input"
                      placeholder="0.00"
                      disabled={isSubmittingWithdrawal}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-muted uppercase tracking-wider mb-2">
                      Observação (opcional)
                    </label>
                    <textarea
                      value={withdrawalNotes}
                      onChange={(e) => setWithdrawalNotes(e.target.value)}
                      rows={3}
                      className="input resize-none"
                      disabled={isSubmittingWithdrawal}
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn btn-primary flex items-center gap-2"
                    disabled={
                      isSubmittingWithdrawal ||
                      !balance.balance.availableBalance ||
                      balance.balance.availableBalance <= 0
                    }
                  >
                    {isSubmittingWithdrawal ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Wallet className="h-4 w-4" />
                    )}
                    <span>Solicitar Resgate</span>
                  </button>
                </form>
              )}
            </div>
          ) : (
            <p className="text-muted">Não foi possível carregar o saldo.</p>
          )}
        </div>
      )}

      {/* Edit Modal */}
      {!isOrganizador && showEditModal && (
        <EventForm
          onClose={() => setShowEditModal(false)}
          onSuccess={handleUpdateEvent}
          initialData={event}
          approval={approvalMode}
        />
      )}

      {/* Delete Confirmation Modal */}
      {!isOrganizador && showDeleteModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="card p-6 max-w-md w-full">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-3 rounded-full" style={{ background: 'rgba(255,80,80,0.12)' }}>
                <AlertCircle className="h-6 w-6" style={{ color: '#FF5050' }} />
              </div>
              <h2 className="text-xl font-bold font-sora">
                Excluir Evento
              </h2>
            </div>

            <p className="text-muted mb-6">
              Tem certeza que deseja excluir o evento{" "}
              <strong>{event.name}</strong>?
              {statistics && statistics.totalPhotos > 0 && (
                <span className="block mt-2 text-red-600 font-medium">
                  Este evento possui {statistics.totalPhotos} foto(s). Você
                  precisará excluí-las primeiro.
                </span>
              )}
            </p>

            <div className="flex items-center justify-end space-x-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="btn btn-secondary"
                disabled={isDeleting}
              >
                Cancelar
              </button>
              <button
                onClick={handleDeleteEvent}
                className="btn bg-red-600 text-white hover:bg-red-700 flex items-center space-x-2"
                disabled={
                  isDeleting || (statistics && statistics.totalPhotos > 0)
                }
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Excluindo...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" />
                    <span>Excluir</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
