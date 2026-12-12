import { useState, useEffect } from "react";
import { usersAPI } from "../../lib/api";
import toast from "react-hot-toast";
import {
  Plus,
  Camera,
  Loader2,
  X,
  Power,
  Edit2,
} from "lucide-react";

export default function PhotographersPage({ uploadOnly = false }) {
  const role = uploadOnly ? "uploader" : "fotografo";
  const singular = uploadOnly ? "Usuário de Upload" : "Fotógrafo";
  const plural = uploadOnly ? "Usuários de upload" : "Fotógrafos";
  const [photographers, setPhotographers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingPhotographer, setEditingPhotographer] = useState(null);
  const [formData, setFormData] = useState({ name: "", email: "", password: "", pixKey: "" });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    loadPhotographers();
  }, [role]);

  const loadPhotographers = async () => {
    try {
      const response = await usersAPI.getAll({ role });
      if (response.data.success) {
        setPhotographers(response.data.data.users);
      }
    } catch (error) {
      toast.error(`Erro ao carregar ${plural.toLowerCase()}`);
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
    if ((!editingPhotographer || formData.password) && formData.password.length < 6) {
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
      const response = editingPhotographer
        ? await usersAPI.update(editingPhotographer.id, {
            name: formData.name,
            email: formData.email,
            pixKey: formData.pixKey,
            ...(!uploadOnly && formData.password ? { password: formData.password } : {}),
          })
        : await usersAPI.create({ ...formData, role });
      if (response.data.success) {
        toast.success(`${singular} ${editingPhotographer ? "atualizado" : "criado"} com sucesso!`);
        setFormData({ name: "", email: "", password: "", pixKey: "" });
        setShowCreateModal(false);
        loadPhotographers();
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || `Erro ao salvar ${singular.toLowerCase()}`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const openForm = (photographer = null) => {
    setEditingPhotographer(photographer);
    setFormData({ name: photographer?.name || "", email: photographer?.email || "", password: "", pixKey: photographer?.pixKey || "" });
    setErrors({});
    setShowCreateModal(true);
  };

  const handleToggleActive = async (id) => {
    try {
      const response = await usersAPI.toggleActive(id);
      if (response.data.success) {
        toast.success("Status atualizado!");
        loadPhotographers();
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
        <h1 className="text-2xl sm:text-3xl font-bold font-sora">{plural}</h1>
        <button
          onClick={() => openForm()}
          className="btn btn-primary flex items-center justify-center gap-2 shrink-0"
        >
          <Plus className="h-5 w-5" />
          <span>Novo {singular}</span>
        </button>
      </div>

      {uploadOnly && (
        <p className="text-muted mb-6">
          Estas contas enviam somente fotos pelo uploader atual, usando o ID do evento.
          Não têm acesso ao painel, galerias, vendas ou vídeos.
        </p>
      )}

      {photographers.length === 0 ? (
        <div className="card text-center py-12">
          <Camera className="h-16 w-16 text-dim mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">
            Nenhum {singular.toLowerCase()} cadastrado
          </h2>
          <p className="text-muted mb-6">
            {uploadOnly ? "Crie uma conta genérica para enviar fotos pelo uploader atual" : "Crie o primeiro fotógrafo para atribuí-lo a eventos"}
          </p>
          <button
            onClick={() => openForm()}
            className="btn btn-primary"
          >
            Criar Primeiro {singular}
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
                  <th className="w-24 px-4 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                    Status
                  </th>
                  <th className="w-72 px-4 lg:px-6 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="block md:table-row-group">
                {photographers.map((photo) => (
                  <tr
                    key={photo.id}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 p-4 md:table-row md:p-0"
                    style={{ borderBottom: "1px solid var(--border)" }}
                  >
                    <td className="order-1 min-w-0 break-words text-sm font-medium md:px-4 lg:px-6 md:py-3">
                      {photo.name}
                    </td>
                    <td className="order-3 col-span-2 min-w-0 break-all text-sm text-muted md:px-4 lg:px-6 md:py-3">
                      {photo.email}
                    </td>
                    <td className="order-2 whitespace-nowrap md:px-4 md:py-3">
                      {photo.isActive ? (
                        <span className="badge badge-success">Ativo</span>
                      ) : (
                        <span className="badge badge-danger">Inativo</span>
                      )}
                    </td>
                    <td className="order-4 col-span-2 pt-2 md:px-4 lg:px-6 md:py-3">
                      <div className="flex flex-wrap md:flex-nowrap items-center gap-2">
                      <button onClick={() => openForm(photo)} className="btn btn-secondary btn-sm min-h-11 md:min-h-0 inline-flex items-center gap-2 whitespace-nowrap">
                        <Edit2 className="h-4 w-4" />
                        Editar
                      </button>
                      <button
                        onClick={() => handleToggleActive(photo.id)}
                        className="btn btn-secondary btn-sm min-h-11 md:min-h-0 inline-flex items-center gap-2 whitespace-nowrap"
                      >
                        <Power className="h-4 w-4" />
                        {photo.isActive ? "Desativar" : "Ativar"}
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
          <div className="card w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto !p-0" role="dialog" aria-modal="true" aria-labelledby="photographer-form-title">
            <div
              className="flex items-center justify-between p-6"
              style={{ borderBottom: "1px solid var(--border)" }}
            >
              <h2 id="photographer-form-title" className="text-xl font-bold font-sora">
                {editingPhotographer ? "Editar" : "Novo"} {singular}
              </h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-dim hover:text-white transition-colors"
                aria-label="Fechar formulário"
                disabled={isSubmitting}
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label htmlFor="photographer-name" className="block text-xs font-medium text-muted uppercase tracking-wider mb-2">
                  Nome *
                </label>
                <input
                  type="text"
                  id="photographer-name"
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
                <label htmlFor="photographer-email" className="block text-xs font-medium text-muted uppercase tracking-wider mb-2">
                  Email *
                </label>
                <input
                  type="email"
                  id="photographer-email"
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

              {(!editingPhotographer || !uploadOnly) && <div>
                <label htmlFor="photographer-password" className="block text-xs font-medium text-muted uppercase tracking-wider mb-2">
                  {editingPhotographer ? "Nova senha" : "Senha *"}
                </label>
                <input
                  type="password"
                  id="photographer-password"
                  autoComplete="new-password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className={`input ${errors.password ? "border-red-500" : ""}`}
                  disabled={isSubmitting}
                  aria-describedby={editingPhotographer ? "photographer-password-hint" : undefined}
                />
                {editingPhotographer && (
                  <p id="photographer-password-hint" className="mt-1 text-sm text-muted">
                    Deixe em branco para manter a senha atual. Mínimo de 6 caracteres.
                  </p>
                )}
                {errors.password && (
                  <p className="mt-1 text-sm text-red-600">
                    {errors.password}
                  </p>
                )}
              </div>}

              {!uploadOnly && <label className="block text-xs font-medium text-muted uppercase tracking-wider">
                Chave PIX
                <input type="text" name="pixKey" value={formData.pixKey} onChange={handleChange} maxLength={255} className="input mt-2" disabled={isSubmitting} />
              </label>}

              <div className="flex flex-wrap items-center justify-end gap-3 pt-4" style={{ borderTop: "1px solid var(--border)" }}>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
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
                  <span>{editingPhotographer ? "Salvar Alterações" : `Criar ${singular}`}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
