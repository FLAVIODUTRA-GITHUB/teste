import React, { useState, useRef } from "react";
import * as XLSX from "xlsx";
import { 
  X, 
  Upload, 
  FileSpreadsheet, 
  Check, 
  AlertCircle, 
  Download, 
  Info, 
  ArrowRight,
  TrendingUp
} from "lucide-react";
import { 
  ImpProcess, 
  ModalType, 
  DraftStatus, 
  CctCeMercanteDetail, 
  DtaRodoDetail, 
  InvoiceAgDetail, 
  SeguroDetail 
} from "../types";
import { generateProcessId, generateProposalId } from "../utils";

interface ExcelImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  processes: ImpProcess[];
  cctDetails: Record<string, CctCeMercanteDetail>;
  dtaDetails: Record<string, DtaRodoDetail>;
  invoiceDetails: Record<string, InvoiceAgDetail>;
  seguroDetails: Record<string, SeguroDetail>;
  onImport: (
    newProcesses: ImpProcess[],
    newCct: Record<string, CctCeMercanteDetail>,
    newDta: Record<string, DtaRodoDetail>,
    newInvoice: Record<string, InvoiceAgDetail>,
    newSeguro: Record<string, SeguroDetail>
  ) => void;
}

// Helper to normalize strings for comparison
function cleanKey(key: string): string {
  if (!key) return "";
  return key
    .toString()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // remove accents
    .replace(/[^a-z0-9]/g, ""); // remove non-alphanumeric chars
}

// Clean boolean values
function parseBoolean(val: any): boolean {
  if (val === undefined || val === null) return false;
  const str = val.toString().toLowerCase().trim();
  return str === "sim" || 
         str === "yes" || 
         str === "true" || 
         str === "1" || 
         str === "x" || 
         str === "ativo" || 
         str === "ok";
}

export default function ExcelImportModal({
  isOpen,
  onClose,
  processes,
  cctDetails,
  dtaDetails,
  invoiceDetails,
  seguroDetails,
  onImport
}: ExcelImportModalProps) {
  const [dragActive, setDragActive] = useState(false);
  const [parsedRows, setParsedRows] = useState<any[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [mappedProcesses, setMappedProcesses] = useState<ImpProcess[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  // Handle Drag & Drop events
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  // Main file reader & parser
  const processFile = (file: File) => {
    setErrorMsg(null);
    setSuccessMsg(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        if (!data) return;

        const workbook = XLSX.read(data, { type: "array" });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        // Read headers separately to see original column names
        const rowsJson: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: "" });
        
        if (rowsJson.length === 0) {
          setErrorMsg("A planilha está vazia ou não pôde ser lida.");
          return;
        }

        const keys = Object.keys(rowsJson[0]);
        setHeaders(keys);
        setParsedRows(rowsJson);

        // Map SheetJS rows to ImpProcess model
        const startingIndex = processes.length;
        const mappedList: ImpProcess[] = rowsJson.map((row, idx) => {
          const matchedProcess: any = {};
          
          // Generate a process ID
          const currentId = generateProcessId(startingIndex + idx + 1);
          matchedProcess.id = currentId;
          matchedProcess.proposalId = generateProposalId();

          // Default fallback values
          matchedProcess.client = "";
          matchedProcess.shipper = "";
          matchedProcess.agent = "CSK Logística";
          matchedProcess.carrier = "MSC Line";
          matchedProcess.modal = ModalType.SEA;
          matchedProcess.shippingInstructionsDate = "01/06";
          matchedProcess.coletaCarga = false;
          matchedProcess.draftStatus = DraftStatus.NAO_ENVIADO;
          matchedProcess.bookingReference = "BK-" + Math.floor(100000 + Math.random() * 900000);
          matchedProcess.mawbMbl = "MBL-" + Math.floor(10000000 + Math.random() * 90000000);
          matchedProcess.hawbHbl = "HBL-" + Math.floor(1000000 + Math.random() * 9000000);
          matchedProcess.containerNumber = "TBD-MSKU";
          matchedProcess.originIata = "SZX";
          matchedProcess.destIata = "SSZ";
          matchedProcess.etd = "01/06";
          matchedProcess.eta = "30/06";
          matchedProcess.cctCeMercante = false;
          matchedProcess.possuiDta = false;
          matchedProcess.possuiEntregaRodo = false;
          matchedProcess.possuiSeguro = false;
          matchedProcess.vesselVoyage = "M/V CSK V.01";
          matchedProcess.cargoDescription = "Insumos e Componentes Gerais";
          matchedProcess.statusOperacional = "BOOKING";
          matchedProcess.responsible = "Flávio Dutra";
          matchedProcess.nextAction = "Acompanhar confirmação da reserva";
          matchedProcess.observations = "Processo importado via planilha";

          // Match worksheet columns to known properties
          keys.forEach((originalKey) => {
            const clean = cleanKey(originalKey);
            const value = row[originalKey];
            if (value === undefined || value === "") return;

            if (clean.includes("idprocesso") || clean === "id" || clean === "ref" || clean === "referencia" || clean === "processo") {
              matchedProcess.id = String(value);
            } else if (clean.includes("proposta") || clean.includes(" proposta") || clean === "proposal" || clean === "proposalid") {
              matchedProcess.proposalId = String(value);
            } else if (clean.includes("cliente") || clean === "client" || clean.includes("empresa") || clean.includes("razaosocial")) {
              matchedProcess.client = String(value);
            } else if (clean.includes("shipper") || clean.includes("fornecedor") || clean === "exportador") {
              matchedProcess.shipper = String(value);
            } else if (clean.includes("agent") || clean.includes("agente")) {
              matchedProcess.agent = String(value);
            } else if (clean.includes("carrier") || clean.includes("armador") || clean.includes("companhia") || clean.includes("transportadora")) {
              matchedProcess.carrier = String(value);
            } else if (clean === "modal" || clean === "via" || clean === "modalidade" || clean === "tipo") {
              const valStr = String(value).toUpperCase();
              if (valStr.includes("AIR") || valStr.includes("AEREO")) {
                matchedProcess.modal = ModalType.AIR;
              } else {
                matchedProcess.modal = ModalType.SEA;
              }
            } else if (clean.includes("si") || clean.includes("instrucaobooking") || clean.includes("enviosi")) {
              matchedProcess.shippingInstructionsDate = String(value);
            } else if (clean.includes("coleta") || clean.includes("retirada")) {
              matchedProcess.coletaCarga = parseBoolean(value);
            } else if (clean.includes("draft") || clean.includes("statusdraft")) {
              const valStr = String(value).toLowerCase();
              if (valStr.includes("aprovado") || valStr.includes("approved")) {
                matchedProcess.draftStatus = DraftStatus.APROVADO;
              } else if (valStr.includes("enviado") || valStr.includes("sent")) {
                matchedProcess.draftStatus = DraftStatus.ENVIADO;
              } else {
                matchedProcess.draftStatus = DraftStatus.NAO_ENVIADO;
              }
            } else if (clean.includes("booking") || clean.includes("reserva")) {
              matchedProcess.bookingReference = String(value);
            } else if (clean.includes("mawb") || clean.includes("mbl") || clean.includes("conhecimentomaster")) {
              matchedProcess.mawbMbl = String(value);
            } else if (clean.includes("hawb") || clean.includes("hbl") || clean.includes("conhecimento")) {
              matchedProcess.hawbHbl = String(value);
            } else if (clean.includes("container") || clean.includes("conteiner")) {
              matchedProcess.containerNumber = String(value);
            } else if (clean.includes("origem") || clean.includes("iataorigem") || clean.includes("portoorigem")) {
              matchedProcess.originIata = String(value).toUpperCase().trim();
            } else if (clean.includes("destino") || clean.includes("iatadestino") || clean.includes("portodestino")) {
              matchedProcess.destIata = String(value).toUpperCase().trim();
            } else if (clean === "etd" || clean.includes("saida") || clean.includes("datasaida")) {
              matchedProcess.etd = String(value);
            } else if (clean === "eta" || clean.includes("chegada") || clean.includes("datachegada")) {
              matchedProcess.eta = String(value);
            } else if (clean.includes("cct") || clean.includes("cemercante") || clean.includes("mercante")) {
              matchedProcess.cctCeMercante = parseBoolean(value);
            } else if (clean.includes("dta") || clean.includes("possuidta")) {
              matchedProcess.possuiDta = parseBoolean(value);
            } else if (clean.includes("rodo") || clean.includes("rodoviario") || clean.includes("entrega")) {
              matchedProcess.possuiEntregaRodo = parseBoolean(value);
            } else if (clean.includes("seguro") || clean.includes("possuiseguro")) {
              matchedProcess.possuiSeguro = parseBoolean(value);
            } else if (clean.includes("navio") || clean.includes("viagem") || clean.includes("vessel") || clean.includes("voyage")) {
              matchedProcess.vesselVoyage = String(value);
            } else if (clean === "incoterm" || clean === "incoterms") {
              matchedProcess.incoterm = String(value);
            } else if (clean.includes("descricao") || clean.includes("mercadoria") || clean.includes("cargo")) {
              matchedProcess.cargoDescription = String(value);
            } else if (clean.includes("statusoperacional") || clean === "status") {
              matchedProcess.statusOperacional = String(value).toUpperCase();
            } else if (clean.includes("responsavel") || clean.includes("analista")) {
              matchedProcess.responsible = String(value);
            } else if (clean.includes("proximaacao") || clean.includes("nextaction")) {
              matchedProcess.nextAction = String(value);
            } else if (clean.includes("observacoes") || clean === "obs") {
              matchedProcess.observations = String(value);
            }
          });

          // Ensure basic client & shipper are set
          if (!matchedProcess.client) {
            matchedProcess.client = row[Object.keys(row)[0]] || "Cliente Desconhecido";
          }
          if (!matchedProcess.shipper) {
            matchedProcess.shipper = row[Object.keys(row)[1]] || "Fornecedor Desconhecido";
          }

          return matchedProcess;
        });

        setMappedProcesses(mappedList);
        setSuccessMsg(`Sucesso! Carregamos ${mappedList.length} registro(s) da planilha.`);
      } catch (err) {
        console.error(err);
        setErrorMsg("Falha ao analisar arquivo Excel. Certifique-se de que é um formato compatível.");
      }
    };

    reader.readAsArrayBuffer(file);
  };

  // Excute the state merge and update
  const handleConfirmImport = () => {
    if (mappedProcesses.length === 0) return;

    // Merge databases
    const updatedProcesses = [...processes];
    const updatedCct = { ...cctDetails };
    const updatedDta = { ...dtaDetails };
    const updatedInvoice = { ...invoiceDetails };
    const updatedSeguro = { ...seguroDetails };

    mappedProcesses.forEach((newProc) => {
      // 1. If exists already, overwrite or skip
      const existingIdx = updatedProcesses.findIndex((p) => p.id === newProc.id);
      if (existingIdx >= 0) {
        updatedProcesses[existingIdx] = newProc;
      } else {
        updatedProcesses.push(newProc);
      }

      const nextId = newProc.id;

      // 2. Initialize secondary details
      if (!updatedCct[nextId]) {
        updatedCct[nextId] = {
          processId: nextId,
          ceMercanteNumero: newProc.cctCeMercante ? "000" + Math.floor(10000000 + Math.random() * 90000000) : "",
          lastUpdated: new Date().toISOString()
        };
      }

      if ((newProc.possuiDta || newProc.possuiEntregaRodo) && !updatedDta[nextId]) {
        updatedDta[nextId] = {
          processId: nextId,
          extratoDesovaFotos: "Pendente",
          envioDocRegistroDta: false,
          extratoDta: false,
          inicioTransito: "",
          conclusaoTransito: ""
        };
      }

      if (!updatedInvoice[nextId]) {
        updatedInvoice[nextId] = {
          processId: nextId,
          invoiceNumero: `INV-AG-${Math.floor(1000 + Math.random() * 9000)}`,
          emissao: "01/06",
          vencimento: "30/06",
          valor: Math.floor(1200 + Math.random() * 8000),
          moeda: "USD"
        };
      }

      if (newProc.possuiSeguro && !updatedSeguro[nextId]) {
        updatedSeguro[nextId] = {
          processId: nextId,
          solicitacaoAverbacao: "01/06",
          averbacaoRecebida: false
        };
      }
    });

    onImport(updatedProcesses, updatedCct, updatedDta, updatedInvoice, updatedSeguro);
    
    // Clear state
    setParsedRows([]);
    setHeaders([]);
    setMappedProcesses([]);
    setSuccessMsg(null);
    onClose();
  };

  // Download simple Excel spreadsheet model
  const handleDownloadTemplate = () => {
    try {
      const templateData = [
        {
          "Processo ID": "IMP-2026-901",
          "Cliente": "Alfa Alimentos S/A",
          "Shipper": "Shanghai Cargo Services",
          "Agente": "CSK Logística",
          "Carrier": "Maersk Line",
          "Modal": "SEA",
          "Origem": "SZX",
          "Destino": "SSZ",
          "ETD": "05/06",
          "ETA": "28/06",
          "Booking": "BK-SHG-901",
          "Container": "SUDU-898218-0",
          "MBL": "MBL-89281982",
          "HBL": "HBL-28198902",
          "Transmissão CCT": "Sim",
          "Possui DTA": "Sim",
          "Entrega Rodo": "Sim",
          "Possui Seguro": "Sim",
          "Navio / Viagem": "M/V CAP SAN CARLOS V.21",
          "Incoterm": "FOB",
          "Status Operacional": "TRANSITO ADUANEIRO",
          "Responsável": "Flávio Dutra",
          "Próxima Ação": "Acompanhar Chegada do Navio",
          "Observações": "Desembaraço prioritário regulatório"
        }
      ];

      const ws = XLSX.utils.json_to_sheet(templateData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Template_Importacao");
      XLSX.writeFile(wb, "padrao_importacao_csk.xlsx");
    } catch (err) {
      alert("Erro ao gerar arquivo modelo.");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-4xl text-white shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="bg-blue-500/10 p-2.5 rounded-2xl border border-blue-500/20">
              <FileSpreadsheet className="h-6 w-6 text-blue-400" />
            </div>
            <div>
              <h3 className="text-lg font-bold flex items-center gap-2">
                Importador de Planilhas Excel
              </h3>
              <p className="text-xs text-slate-450 mt-0.5">Importe processos de importação em lote a partir de arquivos XLSX, XLS ou CSV.</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-white p-2 hover:bg-white/5 rounded-xl cursor-pointer transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          
          {/* Instructions and templates */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            
            <div className="lg:col-span-2 bg-slate-950/40 border border-white/5 rounded-2xl p-4 flex gap-3 text-xs leading-relaxed text-slate-350">
              <Info className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-slate-200 block mb-1">Mapeamento Inteligente:</span>
                Nosso sistema analisa os cabeçalhos de sua planilha e realiza o mapeamento automático das propriedades (Cliente, Shipper, Origem, Destino, ETD/ETA, Modal, Reservas). 
                Não se preocupe com layouts engessados: o sistema tolera colunas redundantes e preenche campos faltantes com valores padrão seguros.
              </div>
            </div>

            <button
              onClick={handleDownloadTemplate}
              className="bg-indigo-600/10 hover:bg-indigo-600/15 border border-indigo-500/20 rounded-2xl p-4 flex flex-col items-center justify-center text-center text-xs text-indigo-300 font-semibold cursor-pointer transition hover:border-indigo-500/40"
            >
              <Download className="h-6 w-6 mb-1.5 text-indigo-400" />
              <span>Baixar Planilha Modelo</span>
              <span className="text-[10px] text-indigo-400/75 mt-0.5 font-normal">Use como base para evitar erros, se desejar.</span>
            </button>

          </div>

          {/* Error and success alert */}
          {errorMsg && (
            <div className="bg-rose-500/10 border border-rose-500/20 rounded-2xl p-4 flex gap-3 text-xs text-rose-400">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-4 flex gap-3 text-xs text-emerald-400">
              <Check className="h-5 w-5 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Upload Dropbox Area */}
          {mappedProcesses.length === 0 && (
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-3xl p-10 flex flex-col items-center justify-center text-center cursor-pointer transition duration-300 ${
                dragActive 
                  ? "border-blue-500 bg-blue-500/5 shadow-[0_0_20px_rgba(59,130,246,0.15)]" 
                  : "border-slate-800 bg-slate-950/20 hover:border-slate-700 hover:bg-slate-950/30"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept=".xlsx, .xls, .csv"
                onChange={handleFileChange}
              />
              <div className="bg-blue-500/10 p-4 rounded-full border border-blue-500/15 mb-4 group-hover:scale-110 transition">
                <Upload className="h-8 w-8 text-blue-400" />
              </div>
              <h4 className="font-bold text-sm text-slate-200">Arraste e solte o arquivo aqui</h4>
              <p className="text-xs text-slate-450 mt-1 max-w-sm">Ou clique para procurar em seu computador. Formatos aceitos: .xlsx, .xls ou .csv</p>
            </div>
          )}

          {/* Interactive preview area if loaded */}
          {mappedProcesses.length > 0 && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-xs text-slate-300 uppercase tracking-wider flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-emerald-400" /> Prévia dos Processos Identificados
                </h4>
                <button
                  onClick={() => {
                    setMappedProcesses([]);
                    setParsedRows([]);
                    setHeaders([]);
                    setSuccessMsg(null);
                    setErrorMsg(null);
                  }}
                  className="text-xs text-rose-450 hover:text-rose-450 font-bold border border-rose-500/10 hover:border-rose-500/20 px-3 py-1.5 rounded-xl transition cursor-pointer"
                >
                  Limpar / Selecionar Outro
                </button>
              </div>

              {/* Grid view of mapped entries */}
              <div className="bg-slate-950/40 border border-white/5 rounded-2xl overflow-hidden max-h-64 overflow-y-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-950 border-b border-white/5 text-[10px] text-slate-400 uppercase tracking-wider font-bold">
                      <th className="py-2.5 px-3">Modal ID</th>
                      <th className="py-2.5 px-3">Cliente</th>
                      <th className="py-2.5 px-3">Shipper</th>
                      <th className="py-2.5 px-3">Modal</th>
                      <th className="py-2.5 px-3">Rotas (Portos/Iata)</th>
                      <th className="py-2.5 px-3">Booking</th>
                      <th className="py-2.5 px-3">ETD</th>
                      <th className="py-2.5 px-3">ETA</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-xs text-slate-350">
                    {mappedProcesses.map((p, idx) => (
                      <tr key={idx} className="hover:bg-white/5">
                        <td className="py-2 px-3 font-mono text-indigo-400 font-bold">{p.id}</td>
                        <td className="py-2 px-3 truncate max-w-[150px] font-medium">{p.client}</td>
                        <td className="py-2 px-3 truncate max-w-[150px] text-slate-400">{p.shipper}</td>
                        <td className="py-2 px-3 text-center">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                            p.modal === ModalType.AIR ? "bg-fuchsia-950/40 text-fuchsia-400" : "bg-cyan-950/40 text-cyan-400"
                          }`}>
                            {p.modal}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-slate-400 font-mono text-[11px] flex items-center gap-1">
                          <span>{p.originIata}</span>
                          <ArrowRight className="h-3 w-3" />
                          <span>{p.destIata}</span>
                        </td>
                        <td className="py-2 px-3 font-mono text-[11px] text-slate-400">{p.bookingReference}</td>
                        <td className="py-2 px-3 text-slate-450">{p.etd}</td>
                        <td className="py-2 px-3 text-slate-450">{p.eta}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>

        {/* Footer controls */}
        <div className="p-6 border-t border-slate-800 bg-slate-950/30 flex justify-between items-center rounded-b-3xl">
          <span className="text-xs text-slate-450">
            {mappedProcesses.length > 0 
              ? `${mappedProcesses.length} registro(s) pronto(s) para importação.` 
              : "Selecione ou solte uma planilha para iniciar."
            }
          </span>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-slate-800 hover:border-slate-700 rounded-xl text-slate-350 text-xs font-bold hover:text-white transition cursor-pointer"
            >
              Cancelar
            </button>
            <button
              disabled={mappedProcesses.length === 0}
              onClick={handleConfirmImport}
              className={`px-5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-lg ${
                mappedProcesses.length > 0
                  ? "bg-blue-600 hover:bg-blue-500 text-white shadow-blue-500/10"
                  : "bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-800/50"
              }`}
            >
              <Check className="h-4 w-4" /> Importar {mappedProcesses.length > 0 ? `(${mappedProcesses.length})` : ""} para a Planilha
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
