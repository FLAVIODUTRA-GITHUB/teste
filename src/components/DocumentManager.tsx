import React, { useState } from "react";
import { DocumentoProcesso, ImpProcess } from "../types";
import { FileUp, FileText, Trash2, Download, ExternalLink, Calendar, User, Key, Search, HelpCircle, ArrowUpCircle } from "lucide-react";

interface DocumentManagerProps {
  documents: DocumentoProcesso[];
  processes: ImpProcess[];
  currentUser: { name: string; email: string };
  onUploadSuccess: (updatedState: any) => void;
  onDeleteSuccess: (updatedState: any) => void;
}

export default function DocumentManager({
  documents,
  processes,
  currentUser,
  onUploadSuccess,
  onDeleteSuccess
}: DocumentManagerProps) {
  const [selectedProcessId, setSelectedProcessId] = useState(processes[0]?.id || "");
  const [tipoDocumento, setTipoDocumento] = useState("Fatura Comercial");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [filterProcessId, setFilterProcessId] = useState("ALL");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError("");
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError("Por favor, selecione um arquivo para upload.");
      return;
    }
    if (!selectedProcessId) {
      setError("Selecione um Processo de importação ativo.");
      return;
    }

    setUploading(true);
    setError("");
    setSuccess("");

    try {
      // Parse file to Base64
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = async () => {
        const fileBase64 = reader.result as string;

        const response = await fetch("/api/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            processId: selectedProcessId,
            tipoDocumento,
            nomeArquivo: file.name,
            fileBase64,
            uploadedBy: currentUser.name
          })
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || "Erro no upload do arquivo.");
        }

        setSuccess(`Documento "${tipoDocumento}" anexado com sucesso!`);
        setFile(null);
        // Reset file input element manually
        const input = document.getElementById("file-upload-input") as HTMLInputElement;
        if (input) input.value = "";

        // Trigger parent state updates
        onUploadSuccess(data.state);
      };
      reader.onerror = () => {
        throw new Error("Erro de leitura do arquivo físico no dispositivo.");
      };
    } catch (err: any) {
      setError(err.message || "Não foi possível enviar o documento para o servidor.");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string, processId: string) => {
    if (!window.confirm("Deseja realmente remover esta pasta/anexo de documento definitivamente?")) {
      return;
    }

    try {
      const response = await fetch("/api/documents/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, processId, usuario: currentUser.name })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Erro ao deletar arquivo.");
      }

      onDeleteSuccess(data.state);
    } catch (err: any) {
      alert("Erro ao excluir arquivo: " + err.message);
    }
  };

  // Filtered document list
  const filteredDocs = filterProcessId === "ALL" 
    ? documents 
    : documents.filter(d => d.processId === filterProcessId);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 font-sans">
      
      {/* Left side: Upload Attachment Panel */}
      <div className="lg:col-span-4 bg-white/5 border border-white/10 rounded-3xl p-6 backdrop-blur-md shadow-xl h-fit space-y-6">
        <div>
          <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
            <FileUp className="h-4.5 w-4.5 text-blue-400" />
            Anexar Novo Documento
          </h3>
          <p className="text-[11px] text-slate-400 mt-1">
            Suporta imagens, PDFs, e faturas comerciais sincronizadas na nuvem.
          </p>
        </div>

        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-xs text-red-400">
            {error}
          </div>
        )}

        {success && (
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-xs text-emerald-400">
            {success}
          </div>
        )}

        <form onSubmit={handleUpload} className="space-y-4">
          
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">Processo Vinculado</label>
            <select
              value={selectedProcessId}
              onChange={(e) => setSelectedProcessId(e.target.value)}
              className="w-full bg-slate-950 border border-white/10 rounded-xl py-2.5 px-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {processes.map(p => (
                <option key={p.id} value={p.id} className="bg-slate-900">
                  {p.id} - {p.client.substring(0, 20)}...
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">Tipo do Documento</label>
            <select
              value={tipoDocumento}
              onChange={(e) => setTipoDocumento(e.target.value)}
              className="w-full bg-slate-950 border border-white/10 rounded-xl py-2.5 px-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="Draft MBL" className="bg-slate-900">Draft MBL</option>
              <option value="Draft HBL" className="bg-slate-900">Draft HBL</option>
              <option value="Fatura Comercial" className="bg-slate-900">Fatura Comercial (Invoice)</option>
              <option value="Packing List" className="bg-slate-900">Romaneio de Carga (Packing List)</option>
              <option value="Certificado Origem" className="bg-slate-900">Certificado de Origem</option>
              <option value="Registro DTA" className="bg-slate-900">Registro DTA / Extrato</option>
              <option value="Comprovante Seguro" className="bg-slate-900">Comprovante de Seguro</option>
              <option value="Outros Anexos" className="bg-slate-900">Outros Anexos</option>
            </select>
          </div>

          <div className="space-y-1.5 focus-within:ring-2 focus-within:ring-blue-500 rounded-xl overflow-hidden">
            <label className="text-[10px] font-bold text-slate-300 uppercase tracking-wider block mb-2">Arquivo</label>
            <div className="bg-slate-950/40 border border-dashed border-white/10 hover:border-blue-500/50 rounded-2xl p-6 text-center transition cursor-pointer relative">
              <input
                id="file-upload-input"
                type="file"
                onChange={handleFileChange}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
              <ArrowUpCircle className="h-8 w-8 text-slate-500 mx-auto mb-2" />
              <span className="text-xs text-slate-300 font-medium block">
                {file ? file.name : "Clique para selecionar arquivo"}
              </span>
              <span className="text-[10.5px] text-slate-500 block mt-1">
                {file ? `${Math.round(file.size / 1024)} KB` : "Tamanho Máx: 45MB"}
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={uploading}
            className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition duration-200 flex items-center justify-center gap-2 cursor-pointer shadow-lg"
          >
            {uploading ? "Salvando em Nuvem..." : "Fazer Upload Seguro"}
          </button>

        </form>
      </div>

      {/* Right side: Global Documents Search and File Explorer */}
      <div className="lg:col-span-8 bg-white/5 border border-white/10 rounded-3xl p-6 backdrop-blur-md shadow-xl flex flex-col justify-between">
        <div className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <h3 className="text-sm font-black text-white uppercase tracking-wider">
                📦 Repositório de Arquivos
              </h3>
              <p className="text-[11px] text-slate-400">
                Acesse todos os anexos eletrônicos associados por Operador e Tipo.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Search className="h-4 w-4 text-slate-500" />
              <select
                value={filterProcessId}
                onChange={(e) => setFilterProcessId(e.target.value)}
                className="bg-slate-950 border border-white/10 rounded-xl py-1.5 px-3 text-xs text-white focus:outline-none"
              >
                <option value="ALL">Exibir Todos Documentos</option>
                {processes.map(p => (
                  <option key={p.id} value={p.id}>{p.id}</option>
                ))}
              </select>
            </div>
          </div>

          {filteredDocs.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[480px] overflow-y-auto pr-1">
              {filteredDocs.map((doc) => (
                <div key={doc.id} className="p-4 bg-slate-950/40 border border-white/5 hover:border-white/15 rounded-2xl flex flex-col justify-between space-y-4 group transition">
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-xl shrink-0">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="space-y-0.5 min-w-0">
                      <span className="text-[9px] font-extrabold uppercase bg-blue-500/20 text-blue-300 px-1.5 py-0.5 rounded tracking-wide font-mono">
                        {doc.tipoDocumento}
                      </span>
                      <h4 className="text-xs font-bold text-white truncate pr-2 mt-1" title={doc.nomeArquivo}>
                        {doc.nomeArquivo}
                      </h4>
                      <p className="font-mono text-[10.5px] text-indigo-400 font-semibold">{doc.processId}</p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-white/5 flex items-center justify-between text-[11px] text-slate-400">
                    <div className="flex flex-col space-y-0.5">
                      <span className="flex items-center gap-1"><User className="h-3 w-3 text-slate-500" /> {doc.uploadedBy}</span>
                      <span className="flex items-center gap-1"><Calendar className="h-3 w-3 text-slate-500" /> {doc.uploadedAt} • {doc.tamanho}</span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <a
                        href={doc.linkArquivo}
                        target="_blank"
                        rel="noreferrer"
                        title="Ver Documento"
                        className="p-1.5 bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white rounded-lg transition"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      <button
                        onClick={() => handleDelete(doc.id, doc.processId)}
                        title="Excluir Anexo permanentemente"
                        className="p-1.5 bg-red-950/20 text-red-400 hover:text-red-300 hover:bg-red-950/50 rounded-lg transition cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-24 text-center text-slate-500 font-mono text-xs flex flex-col items-center justify-center space-y-3">
              <FileUp className="h-10 w-10 text-slate-600 bg-white/5 p-2.5 rounded-2xl" />
              <span>Nenhum documento eletrônico anexado para este escopo.</span>
            </div>
          )}
        </div>

        <div className="mt-8 pt-4 border-t border-white/5 text-[10.5px] text-slate-500 flex items-center gap-1">
          <Key className="h-3 w-3" />
          <span>Sua conta <strong>{currentUser.email}</strong> opera sob proteção SSL. Cópias de conformidade guardada por 5 anos.</span>
        </div>

      </div>

    </div>
  );
}
