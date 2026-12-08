import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { useDropzone } from "react-dropzone";
import { eventsAPI, photosAPI } from "../../lib/api";
import { formatEventDate } from "../../lib/eventDate";
import toast from "react-hot-toast";
import { Upload, Image, Loader2, CheckCircle, XCircle } from "lucide-react";
import VideoUpload from "../../components/VideoUpload";

export default function UploadPage() {
  const { id } = useParams();
  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState("");
  const [files, setFiles] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [mediaType, setMediaType] = useState("photo");

  useEffect(() => {
    loadEvents();
  }, []);

  useEffect(() => {
    if (id && events.some(event => event.id === id)) {
      setSelectedEvent(id);
    }
  }, [id, events]);

  const loadEvents = async () => {
    try {
      const response = await eventsAPI.getAll({
        page: 1,
        limit: 100,
        isActive: true,
        approvalStatus: "approved",
      });
      if (response.data.success) {
        setEvents(response.data.data.events);
        if (id && !response.data.data.events.some(event => event.id === id)) {
          setSelectedEvent("");
          toast.error("Evento indisponível para upload. Verifique a aprovação e o status.");
        }
      }
    } catch (error) {
      toast.error("Erro ao carregar eventos");
    }
  };

  const onDrop = (acceptedFiles) => {
    const newFiles = acceptedFiles.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
      status: "pending",
    }));
    setFiles((prev) => [...prev, ...newFiles]);
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/*": [".jpeg", ".jpg", ".png", ".webp"],
    },
    multiple: true,
    maxSize: 10 * 1024 * 1024,
  });

  const handleUpload = async () => {
    if (!selectedEvent || !events.some(event => event.id === selectedEvent)) {
      toast.error("Selecione um evento");
      return;
    }

    if (files.length === 0) {
      toast.error("Adicione pelo menos uma foto");
      return;
    }

    setIsUploading(true);
    const formData = new FormData();
    formData.append("eventId", selectedEvent);

    files.forEach(({ file }) => {
      formData.append("photos", file);
    });

    try {
      const response = await photosAPI.upload(formData, (progressEvent) => {
        // Upload representa 70% do progresso total
        const uploadProgress = Math.round(
          (progressEvent.loaded * 70) / progressEvent.total,
        );
        setUploadProgress(uploadProgress);
      });

      // Upload completo, iniciando processamento (70% -> 90%)
      setUploadProgress(70);
      await new Promise((resolve) => setTimeout(resolve, 300));
      setUploadProgress(85);
      await new Promise((resolve) => setTimeout(resolve, 300));
      setUploadProgress(95);

      if (response.data.success) {
        // Processamento concluído
        setUploadProgress(100);
        await new Promise((resolve) => setTimeout(resolve, 500));
        toast.success(response.data.message);
        setFiles([]);
        setSelectedEvent("");
        setUploadProgress(0);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Erro ao fazer upload");
    } finally {
      setIsUploading(false);
    }
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div>
      <h1 className="text-3xl font-bold font-sora mb-6">Upload</h1>
      <div
        className="flex gap-1 mb-6"
        role="tablist"
        aria-label="Tipo de mídia"
      >
        {[
          { value: "photo", label: "Fotos" },
          { value: "video", label: "Vídeos" },
        ].map((mode) => (
          <button
            key={mode.value}
            role="tab"
            aria-selected={mediaType === mode.value}
            className={`btn ${mediaType === mode.value ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setMediaType(mode.value)}
            disabled={isUploading}
          >
            {mode.label}
          </button>
        ))}
      </div>
      {mediaType === "video" ? (
        <div className="space-y-4 max-w-3xl">
          <label className="block text-xs font-medium text-muted uppercase tracking-wider">
            Evento
            <select
              className="input mt-2"
              value={selectedEvent}
              onChange={(event) => setSelectedEvent(event.target.value)}
              disabled={isUploading}
            >
              <option value="">Escolha um evento...</option>
              {events.map((event) => (
                <option key={event.id} value={event.id}>
                  {event.name}
                  {event.videoEnabled ? "" : " (vídeos desabilitados)"}
                </option>
              ))}
            </select>
          </label>
          <VideoUpload
            key={selectedEvent}
            eventId={selectedEvent}
            onBusyChange={setIsUploading}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Upload Area */}
          <div className="lg:col-span-2 space-y-6">
            {/* Event Selection */}
            <div className="card">
              <label className="block text-xs font-medium text-muted uppercase tracking-wider mb-2">
                Selecione o Evento
              </label>
              <select
                value={selectedEvent}
                onChange={(e) => setSelectedEvent(e.target.value)}
                className="input"
                disabled={isUploading}
              >
                <option value="">Escolha um evento...</option>
                {events.map((event) => (
                  <option key={event.id} value={event.id}>
                    {event.name} -{" "}
                    {formatEventDate(event.date)}
                  </option>
                ))}
              </select>
            </div>

            {/* Dropzone */}
            <div className="card">
              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all ${
                  isDragActive
                    ? "border-lime bg-lime/5"
                    : "border-white/10 hover:border-lime/40"
                } ${isUploading ? "opacity-50 pointer-events-none" : ""}`}
              >
                <input {...getInputProps()} />
                <Upload className="h-16 w-16 text-dim mx-auto mb-4" />
                <p className="text-lg font-medium mb-2">
                  {isDragActive
                    ? "Solte as imagens aqui"
                    : "Arraste fotos aqui ou clique para selecionar"}
                </p>
                <p className="text-sm text-muted">
                  Formatos aceitos: JPEG, PNG, WebP (máx. 10MB cada)
                </p>
              </div>
            </div>

            {/* Upload Progress */}
            {isUploading && (
              <div className="card">
                <div className="flex items-center mb-2">
                  <Loader2 className="h-5 w-5 animate-spin text-lime mr-2" />
                  <span className="text-sm font-medium">
                    Fazendo upload... {uploadProgress}%
                  </span>
                </div>
                <div
                  className="w-full rounded-full h-2"
                  style={{ background: "var(--bg)" }}
                >
                  <div
                    className="h-2 rounded-full transition-all duration-300"
                    style={{
                      width: `${uploadProgress}%`,
                      background: "var(--lime)",
                    }}
                  ></div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            {files.length > 0 && (
              <div className="flex space-x-4">
                <button
                  onClick={handleUpload}
                  disabled={isUploading || !selectedEvent}
                  className="btn btn-primary flex-1 flex items-center justify-center"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin mr-2" />
                      Enviando...
                    </>
                  ) : (
                    `Enviar ${files.length} foto(s)`
                  )}
                </button>
                <button
                  onClick={() => setFiles([])}
                  disabled={isUploading}
                  className="btn btn-secondary"
                >
                  Limpar
                </button>
              </div>
            )}
          </div>

          {/* Right Column - Preview */}
          <div className="lg:col-span-1">
            <div className="card sticky top-6">
              <h3 className="font-semibold font-sora mb-4">
                Fotos Selecionadas ({files.length})
              </h3>

              {files.length === 0 ? (
                <div className="text-center py-8">
                  <Image className="h-12 w-12 text-dim mx-auto mb-2" />
                  <p className="text-sm text-muted">Nenhuma foto selecionada</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[600px] overflow-y-auto">
                  {files.map((item, index) => (
                    <div key={index} className="relative group">
                      <img
                        src={item.preview}
                        alt={`Preview ${index + 1}`}
                        className="w-full h-32 object-cover rounded-lg"
                      />
                      {!isUploading && (
                        <button
                          onClick={() => removeFile(index)}
                          className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <XCircle className="h-5 w-5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
