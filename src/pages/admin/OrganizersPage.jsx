import { useState, useEffect } from "react";
import { usersAPI } from "../../lib/api";
import toast from "react-hot-toast";
import {
  Plus,
  Users,
  Loader2,
  X,
  Power,
  Edit2,
} from "lucide-react";

export default function OrganizersPage() {
  const [organizers, setOrganizers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingOrganizer, setEditingOrganizer] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({ name: "", email: "", password: "", pixKey: "" });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    loadOrganizers();
  }, []);

  const loadOrganizers = async () => {
    try {
      const response = await usersAPI.getAll({ role: "organizador" });
      if (response.data.success) {
        setOrganizers(response.data.data.users);
      }
    } catch (error) {
      toast.error("Erro ao carregar organizadores");
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = "Nome é obrigatório";
    if (!formData.email.trim()) newErrors.email = "Email é obrigatório";
    if ((!editingOrganizer || formData.password) && formData.password.length < 6) {
      newErrors.password = "Senha deve ter pelo menos 6 caracteres";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      if (editingOrganizer) {
        const response = await usersAPI.update(editingOrganizer.id, {
          name: formData.name,
          email: formData.email,
          pixKey: formData.pixKey,
          ...(formData.password ? { password: formData.password } : {}),
        });
        if (response.data.success) {
          toast.success("Organizador atualizado com sucesso!");
          closeModal();
          loadOrganizers();
        }
      } else {
        const response = await usersAPI.create({
          ...formData,
          role: "organizador",
        });
        if (response.data.success) {
          toast.success("Organizador criado com sucesso!");
          closeModal();
          loadOrganizers();
        }
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          (editingOrganizer ? "Erro ao atualizar organizador" : "Erro ao criar organizador")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const openCreateModal = () => {
    setEditingOrganizer(null);
    setFormData({ name: "", email: "", password: "", pixKey: "" });
    setErrors({});
    setShowCreateModal(true);
  };

  const openEditModal = (org) => {
    setEditingOrganizer(org);
    setFormData({ name: org.name, email: org.email, password: "", pixKey: org.pixKey || "" });
    setErrors({});
    setShowCreateModal(true);
  };

  const closeModal = () => {
    setShowCreateModal(false);
    setEditingOrganizer(null);
    setFormData({ name: "", email: "", password: "", pixKey: "" });
  };

  const handleToggleActive = async (id) => {
    try {
      const response = await usersAPI.toggleActive(id);
      if (response.data.success) {
        toast.success("Status atualizado!");
        loadOrganizers();
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Erro ao atualizar status"
      );
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-12 w-12 animate-spin text-lime" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold font-sora">Organizadores</h1>
        <button
          onClick={openCreateModal}
          className="btn btn-primary flex items-center justify-center gap-2 shrink-0"
        >
          <Plus className="h-5 w-5" />
          <span>Novo Organizador</span>
        </button>
      </div>

      {organizers.length === 0 ? (
        <div className="card text-center py-12">
          <Users className="h-16 w-16 text-dim mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">
            Nenhum organizador cadastrado
          </h2>
          <p className="text-muted mb-6">
            Crie o primeiro organizador para atribuí-lo a eventos
          </p>
          <button
            onClick={openCreateModal}
            className="btn btn-primary"
          >
            Criar Primeiro Organizador
          </button>
        </div>
      ) : (
        <div className="card overflow-hidden !p-0">
          <div>
            <table className="block w-full md:table md:table-fixed">
              <thead className="hidden md:table-header-group">
                <tr style={{ borderBottom: "1px solid var(--border)" }}>
                  <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                    Nome
                  </th>
                  <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                    Email
                  </th>
                  <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                    Chave PIX
                  </th>
                  <th className="w-24 px-4 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                    Status
                  </th>
                  <th className="w-72 px-4 lg:px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="block md:table-row-group">
                {organizers.map((org) => (
                  <tr
                    key={org.id}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 p-4 md:table-row md:p-0"
                    style={{ borderBottom: "1px solid var(--border)" }}
                  >
                    <td className="order-1 min-w-0 break-words text-sm font-medium md:px-4 lg:px-6 md:py-3">
                      {org.name}
                    </td>
                    <td className="order-3 col-span-2 min-w-0 break-all text-sm text-muted md:px-4 lg:px-6 md:py-3">
                      {org.email}
                    </td>
                    <td className="order-4 col-span-2 min-w-0 break-all text-sm text-muted md:px-4 lg:px-6 md:py-3">
                      <span className="md:hidden">Chave PIX: </span>
                      {org.pixKey || (
                        <span className="text-dim">Não cadastrada</span>
                      )}
                    </td>
                    <td className="order-2 whitespace-nowrap md:px-4 md:py-3">
                      {org.isActive ? (
                        <span className="badge badge-success">Ativo</span>
                      ) : (
                        <span className="badge badge-danger">Inativo</span>
                      )}
                    </td>
                    <td className="order-5 col-span-2 pt-2 md:px-4 lg:px-6 md:py-3">
                      <div className="flex flex-wrap md:flex-nowrap items-center gap-2">
                        <button
                          onClick={() => openEditModal(org)}
                          className="btn btn-secondary btn-sm min-h-11 md:min-h-0 inline-flex items-center gap-2 whitespace-nowrap"
                        >
                          <Edit2 className="h-4 w-4" />
                          Editar
                        </button>
                        <button
                          onClick={() => handleToggleActive(org.id)}
                          className="btn btn-secondary btn-sm min-h-11 md:min-h-0 inline-flex items-center gap-2 whitespace-nowrap"
                        >
                          <Power className="h-4 w-4" />
                          {org.isActive ? "Desativar" : "Ativar"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto !p-0" role="dialog" aria-modal="true" aria-labelledby="organizer-form-title">
            <div
              className="flex items-center justify-between p-6"
              style={{ borderBottom: "1px solid var(--border)" }}
            >
              <h2 id="organizer-form-title" className="text-xl font-bold font-sora">
                {editingOrganizer ? "Editar Organizador" : "Novo Organizador"}
              </h2>
              <button
                onClick={closeModal}
                className="text-dim hover:text-white transition-colors"
                aria-label="Fechar formulário"
                disabled={isSubmitting}
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label htmlFor="organizer-name" className="block text-xs font-medium text-muted uppercase tracking-wider mb-2">
                  Nome *
                </label>
                <input
                  type="text"
                  id="organizer-name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className={`input ${errors.name ? "border-red-500" : ""}`}
                  disabled={isSubmitting}
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-red-600">{errors.name}</p>
                )}
              </div>

              <div>
                <label htmlFor="organizer-email" className="block text-xs font-medium text-muted uppercase tracking-wider mb-2">
                  Email *
                </label>
                <input
                  type="email"
                  id="organizer-email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className={`input ${errors.email ? "border-red-500" : ""}`}
                  disabled={isSubmitting}
                />
                {errors.email && (
                  <p className="mt-1 text-sm text-red-600">{errors.email}</p>
                )}
              </div>

              <div>
                <label htmlFor="organizer-password" className="block text-xs font-medium text-muted uppercase tracking-wider mb-2">
                  {editingOrganizer ? "Nova senha" : "Senha *"}
                </label>
                <input
                  type="password"
                  id="organizer-password"
                  autoComplete="new-password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className={`input ${errors.password ? "border-red-500" : ""}`}
                  disabled={isSubmitting}
                  aria-describedby={editingOrganizer ? "organizer-password-hint" : undefined}
                />
                {editingOrganizer && (
                  <p id="organizer-password-hint" className="mt-1 text-sm text-muted">
                    Deixe em branco para manter a senha atual. Mínimo de 6 caracteres.
                  </p>
                )}
                {errors.password && (
                  <p className="mt-1 text-sm text-red-600">
                    {errors.password}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="organizer-pix-key" className="block text-xs font-medium text-muted uppercase tracking-wider mb-2">
                  Chave PIX
                </label>
                <input
                  type="text"
                  id="organizer-pix-key"
                  name="pixKey"
                  value={formData.pixKey}
                  onChange={handleChange}
                  className="input"
                  placeholder="CPF, CNPJ, email, telefone ou chave aleatória"
                  disabled={isSubmitting}
                />
                <p className="mt-1 text-xs text-muted">
                  Usada como valor padrão nas solicitações de resgate deste organizador
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-4" style={{ borderTop: "1px solid var(--border)" }}>
                <button
                  type="button"
                  onClick={closeModal}
                  className="btn btn-secondary"
                  disabled={isSubmitting}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn btn-primary flex items-center gap-2"
                  disabled={isSubmitting}
                >
                  {isSubmitting && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  <span>{editingOrganizer ? "Salvar Alterações" : "Criar Organizador"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

