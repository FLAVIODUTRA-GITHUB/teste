/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import ExcelImportModal from "./ExcelImportModal";
import {
  ModalType,
  DraftStatus,
  ImpProcess,
  CctCeMercanteDetail,
  DtaRodoDetail,
  InvoiceAgDetail,
  SeguroDetail,
  ActiveTab,
  HistoricoEvento
} from "../types";
import { IATA_LOCATIONS, getIataDetails } from "../iataCodes";
import { isWithin10DaysOfETA, isOverdueETA, isValidCeMercante, generateProcessId, generateProposalId } from "../utils";
import {
  Plus,
  Search,
  Filter,
  Check,
  AlertTriangle,
  Clock,
  ExternalLink,
  Edit2,
  Trash2,
  FileSpreadsheet,
  Layers,
  ChevronRight,
  Sparkles,
  RefreshCw,
  TrendingUp,
  X,
  History,
  Truck,
  ChevronDown,
  Save
} from "lucide-react";

interface SpreadsheetProps {
  processes: ImpProcess[];
  cctDetails: Record<string, CctCeMercanteDetail>;
  dtaDetails: Record<string, DtaRodoDetail>;
  invoiceDetails: Record<string, InvoiceAgDetail>;
  seguroDetails: Record<string, SeguroDetail>;
  history: HistoricoEvento[];
  
  onUpdateState: (
    processes: ImpProcess[],
    cctDetails: Record<string, CctCeMercanteDetail>,
    dtaDetails: Record<string, DtaRodoDetail>,
    invoiceDetails: Record<string, InvoiceAgDetail>,
    seguroDetails: Record<string, SeguroDetail>
  ) => void;
  
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  onSelectProcessForEmail: (id: string) => void;
}

const getStatusBadgeStyle = (status: string) => {
  const s = (status || "BOOKING").toUpperCase();
  if (s.includes("BOOKING")) {
    return "bg-blue-950/50 text-blue-300 border border-blue-800/60";
  }
  if (s.includes("SI") || s.includes("AGUARDANDO")) {
    return "bg-amber-950/50 text-amber-300 border border-amber-800/60";
  }
  if (s.includes("EMBARCADO") || s.includes("TRANSITO") || s.includes("EMBARQUE")) {
    return "bg-fuchsia-950/50 text-fuchsia-300 border border-fuchsia-800/60";
  }
  if (s.includes("DESTINO") || s.includes("PORT") || s.includes("AEROPORTO")) {
    return "bg-cyan-950/50 text-cyan-300 border border-cyan-800/60";
  }
  if (s.includes("FINAL") || s.includes("CONCLU") || s.includes("PAGO")) {
    return "bg-emerald-950/50 text-emerald-300 border border-emerald-800/60";
  }
  if (s.includes("CANCELA")) {
    return "bg-rose-950/50 text-rose-300 border border-rose-800/60 font-semibold";
  }
  return "bg-slate-800/60 text-slate-300 border border-slate-700/60";
};

const COMMON_OPERATIONAL_STATUSES = [
  "BOOKING",
  "RESERVA CONFIRMADA",
  "AG RESERVA",
  "AG COLETA",
  "AG EMBARQUE",
  "EM TRANSITO",
  "CHEGADA PROXIMA",
  "CARGA NO DESTINO",
  "AG REMOÇÃO",
  "FINALIZADO",
  "CANCELADO PELO CLIENTE",
  "CANCELADO",
];

export default function Spreadsheet({
  processes,
  cctDetails,
  dtaDetails,
  invoiceDetails,
  seguroDetails,
  history,
  onUpdateState,
  activeTab,
  onChangeTab,
  onSelectProcessForEmail,
}: SpreadsheetProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [modalFilter, setModalFilter] = useState<"ALL" | ModalType>("ALL");
  const [statusFilter, setStatusFilter] = useState<string[]>([]);
  const [isOpenStatusDropdown, setIsOpenStatusDropdown] = useState(false);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [isExcelImportModalOpen, setIsExcelImportModalOpen] = useState(false);
  const [editingProcess, setEditingProcess] = useState<ImpProcess | null>(null);
  const [editingOriginalId, setEditingOriginalId] = useState<string | null>(null);

  // States for bulk/mass modification of operational statuses
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState("");
  const [customBulkStatus, setCustomBulkStatus] = useState("");

  // State for single-process focused actions (transferred DTA / RODO / actions to left sidebar)
  const [focusedProcessId, setFocusedProcessId] = useState<string | null>(null);

  // States for manual saving / progress saving feedback
  const [isSaving, setIsSaving] = useState(false);
  const [showSaveSuccess, setShowSaveSuccess] = useState(false);

  // Trigger manual cloud-save sync with current state
  const handleManualSave = async () => {
    setIsSaving(true);
    setShowSaveSuccess(false);
    try {
      await onUpdateState(processes, cctDetails, dtaDetails, invoiceDetails, seguroDetails);
      setIsSaving(false);
      setShowSaveSuccess(true);
      setTimeout(() => {
        setShowSaveSuccess(false);
      }, 3000);
    } catch (e) {
      console.error("Erro ao salvar progresso:", e);
      setIsSaving(false);
    }
  };

  // Clear selected processes when search tab, modal, status filter, or search term modifications occur
  React.useEffect(() => {
    setSelectedIds([]);
  }, [activeTab, modalFilter, JSON.stringify(statusFilter), searchTerm]);

  // Dynamic list of unique operational statuses found in active processes
  const allOperationalStatuses = useMemo(() => {
    const statusesSet = new Set<string>();
    processes.forEach((p) => {
      if (p.statusOperacional) {
        statusesSet.add(p.statusOperacional);
      }
    });
    return Array.from(statusesSet).filter(Boolean).sort();
  }, [processes]);

  // Form State for creating a new process
  const [newClient, setNewClient] = useState("");
  const [newShipper, setNewShipper] = useState("");
  const [newAgent, setNewAgent] = useState("");
  const [newCarrier, setNewCarrier] = useState("");
  const [newModal, setNewModal] = useState<ModalType>(ModalType.SEA);
  const [newOrigin, setNewOrigin] = useState("SZX");
  const [newDest, setNewDest] = useState("SSZ");
  const [newETD, setNewETD] = useState("05/06");
  const [newETA, setNewETA] = useState("25/06");
  const [newVessel, setNewVessel] = useState("");
  const [newIncoterm, setNewIncoterm] = useState("FOB");
  const [newDescription, setNewDescription] = useState("");
  const [newShippingInstructions, setNewShippingInstructions] = useState("01/06");
  const [newBooking, setNewBooking] = useState("");
  const [newMawbMbl, setNewMawbMbl] = useState("");
  const [newHawbHbl, setNewHawbHbl] = useState("");
  const [newContainer, setNewContainer] = useState("");
  
  // Custom sync checkboxes
  const [newCctCheck, setNewCctCheck] = useState(false);
  const [newDtaCheck, setNewDtaCheck] = useState(false);
  const [newRodoCheck, setNewRodoCheck] = useState(false);
  const [newSeguroCheck, setNewSeguroCheck] = useState(false);

  // Stats Counters
  const stats = useMemo(() => {
    const total = processes.length;
    const air = processes.filter((p) => p.modal === ModalType.AIR).length;
    const sea = processes.filter((p) => p.modal === ModalType.SEA).length;
    
    // RED counts: CCT/CE Mercante is not manifestado
    const cctNotManifested = processes.filter((p) => !p.cctCeMercante && p.modal === ModalType.SEA).length;
    
    // Urgent ETA counts: ETA within 10 days or overdue, and no CE Mercante record
    const urgentETA = processes.filter((p) => {
      const detail = cctDetails[p.id];
      const hasCe = detail && isValidCeMercante(detail.ceMercanteNumero);
      return (isWithin10DaysOfETA(p.eta) || isOverdueETA(p.eta)) && !hasCe;
    }).length;

    // DTA count
    const dtaCount = processes.filter((p) => p.possuiDta || p.possuiEntregaRodo).length;

    return { total, air, sea, cctNotManifested, urgentETA, dtaCount };
  }, [processes, cctDetails]);

  // Handle addition of a new process
  const handleAddProcess = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClient || !newShipper) {
      alert("Por favor, preencha o Nome do Cliente e o Shipper.");
      return;
    }

    const nextIndex = processes.length + 1;
    const nextId = generateProcessId(nextIndex);
    const proposalId = generateProposalId();

    const newProc: ImpProcess = {
      id: nextId,
      proposalId,
      client: newClient,
      shipper: newShipper,
      agent: newAgent || "CSK Logística",
      carrier: newCarrier || "Maersk Line",
      modal: newModal,
      shippingInstructionsDate: newShippingInstructions || "01/06",
      coletaCarga: false,
      draftStatus: DraftStatus.NAO_ENVIADO,
      bookingReference: newBooking || `BK-${newOrigin}-${Math.floor(10000 + Math.random() * 90000)}`,
      mawbMbl: newMawbMbl || `MBL-${Math.floor(1000000 + Math.random() * 9000000)}`,
      hawbHbl: newHawbHbl || `HBL-${Math.floor(100000 + Math.random() * 900000)}`,
      containerNumber: newModal === ModalType.AIR ? "N/A" : (newContainer || "MSKU-TBD"),
      originIata: newOrigin,
      destIata: newDest,
      etd: newETD,
      eta: newETA,
      cctCeMercante: newCctCheck,
      possuiDta: newDtaCheck,
      possuiEntregaRodo: newRodoCheck,
      possuiSeguro: newSeguroCheck,
      vesselVoyage: newVessel || (newModal === ModalType.AIR ? "Voo LATAM Cargo" : "M/V CSK V.01"),
      incoterm: newIncoterm,
      cargoDescription: newDescription || "Insumos e Componentes Gerais",
      statusOperacional: "BOOKING",
      responsible: "Flávio Dutra",
      nextAction: "Confirmar reserva na companhia aérea",
      observations: newDescription || "Insumos e Componentes Gerais"
    };

    // Update child details mapping
    const nextCct = { ...cctDetails };
    nextCct[nextId] = {
      processId: nextId,
      ceMercanteNumero: newCctCheck ? "000" + Math.floor(10000000 + Math.random() * 90000000) : "",
      lastUpdated: new Date().toISOString()
    };

    const nextDta = { ...dtaDetails };
    if (newDtaCheck || newRodoCheck) {
      nextDta[nextId] = {
        processId: nextId,
        extratoDesovaFotos: "Pendente",
        envioDocRegistroDta: false,
        extratoDta: false,
        inicioTransito: "",
        conclusaoTransito: ""
      };
    }

    const nextInvoice = { ...invoiceDetails };
    nextInvoice[nextId] = {
      processId: nextId,
      invoiceNumero: `INV-AG-${Math.floor(1000 + Math.random() * 9000)}`,
      emissao: "01/06",
      vencimento: "30/06",
      valor: Math.floor(1200 + Math.random() * 8000),
      moeda: "USD"
    };

    const nextSeguro = { ...seguroDetails };
    if (newSeguroCheck) {
      nextSeguro[nextId] = {
        processId: nextId,
        solicitacaoAverbacao: "01/06",
        averbacaoRecebida: false
      };
    }

    onUpdateState(
      [...processes, newProc],
      nextCct,
      nextDta,
      nextInvoice,
      nextSeguro
    );

    // Reset Form
    setNewClient("");
    setNewShipper("");
    setNewAgent("");
    setNewCarrier("");
    setNewVessel("");
    setNewDescription("");
    setNewBooking("");
    setNewMawbMbl("");
    setNewHawbHbl("");
    setNewContainer("");
    setNewCctCheck(false);
    setNewDtaCheck(false);
    setNewRodoCheck(false);
    setNewSeguroCheck(false);
    setIsNewModalOpen(false);
  };

  // Delete a process
  const handleDeleteProcess = (id: string) => {
    if (window.confirm(`Tem certeza que deseja remover o processo ${id}?`)) {
      const updatedProcs = processes.filter((p) => p.id !== id);
      
      const updatedCct = { ...cctDetails };
      delete updatedCct[id];

      const updatedDta = { ...dtaDetails };
      delete updatedDta[id];

      const updatedInvoice = { ...invoiceDetails };
      delete updatedInvoice[id];

      const updatedSeguro = { ...seguroDetails };
      delete updatedSeguro[id];

      onUpdateState(updatedProcs, updatedCct, updatedDta, updatedInvoice, updatedSeguro);
    }
  };

  // Toggle quick inline fields or update process from detail drawer
  const handleUpdateProcess = (updatedProc: ImpProcess) => {
    const oldId = editingOriginalId;
    const newId = updatedProc.id.trim();

    if (!newId) {
      alert("O ID do Processo não pode ser vazio.");
      return;
    }

    if (oldId && oldId !== newId) {
      // Check for duplication
      const idExists = processes.some((p) => p.id === newId);
      if (idExists) {
        alert(`O ID de Processo "${newId}" já está sendo utilizado por outro registro.`);
        return;
      }
    }

    // Now map processes
    const updated = processes.map((p) => {
      if (oldId && p.id === oldId) {
        return { ...updatedProc, id: newId };
      }
      return p;
    });

    // Update cctDetails, dtaDetails, invoiceDetails, seguroDetails by migrating the oldId key to newId if needed
    const updatedCct = { ...cctDetails };
    if (oldId && oldId !== newId && updatedCct[oldId]) {
      updatedCct[newId] = { ...updatedCct[oldId], processId: newId };
      delete updatedCct[oldId];
    }

    // Auto sync DTA
    const updatedDta = { ...dtaDetails };
    if (oldId && oldId !== newId && updatedDta[oldId]) {
      updatedDta[newId] = { ...updatedDta[oldId], processId: newId };
      delete updatedDta[oldId];
    }
    if ((updatedProc.possuiDta || updatedProc.possuiEntregaRodo) && !updatedDta[newId]) {
      updatedDta[newId] = {
        processId: newId,
        extratoDesovaFotos: "Pendente",
        envioDocRegistroDta: false,
        extratoDta: false,
        inicioTransito: "",
        conclusaoTransito: ""
      };
    }

    // Auto sync invoice
    const updatedInvoice = { ...invoiceDetails };
    if (oldId && oldId !== newId && updatedInvoice[oldId]) {
      updatedInvoice[newId] = { ...updatedInvoice[oldId], processId: newId };
      delete updatedInvoice[oldId];
    }

    // Auto sync Seguro
    const updatedSeguro = { ...seguroDetails };
    if (oldId && oldId !== newId && updatedSeguro[oldId]) {
      updatedSeguro[newId] = { ...updatedSeguro[oldId], processId: newId };
      delete updatedSeguro[oldId];
    }
    if (updatedProc.possuiSeguro && !updatedSeguro[newId]) {
      updatedSeguro[newId] = {
        processId: newId,
        solicitacaoAverbacao: "",
        averbacaoRecebida: false
      };
    }

    if (oldId && oldId !== newId) {
      if (focusedProcessId === oldId) {
        setFocusedProcessId(newId);
      }
    }

    onUpdateState(updated, updatedCct, updatedDta, updatedInvoice, updatedSeguro);
    setEditingProcess(null);
    setEditingOriginalId(null);
  };

  // Quick switch inline toggle for main checkbox
  const handleToggleColeta = (id: string) => {
    const next = processes.map((p) => {
      if (p.id === id) {
        return { ...p, coletaCarga: !p.coletaCarga };
      }
      return p;
    });
    onUpdateState(next, cctDetails, dtaDetails, invoiceDetails, seguroDetails);
  };

  // Quick select change for Draft Status
  const handleDraftStatusChange = (id: string, status: DraftStatus) => {
    const next = processes.map((p) => {
      if (p.id === id) {
        return { ...p, draftStatus: status };
      }
      return p;
    });
    onUpdateState(next, cctDetails, dtaDetails, invoiceDetails, seguroDetails);
  };

  // Update CE Mercante Number internally in state and automatically flag cctCeMercante as true (and turn process green) if number is filled!
  const handleCeMercanteChange = (id: string, value: string) => {
    const updatedCct = { ...cctDetails };
    updatedCct[id] = {
      ...(updatedCct[id] || { processId: id, lastUpdated: "" }),
      ceMercanteNumero: value,
      lastUpdated: new Date().toISOString()
    };

    // "e assim que for preenchida com o numero do ce mercante, deve ser pintada de verde na aba imp air/sea"
    // We achieve this logically by turning cctCeMercante true!
    const updatedProcs = processes.map((p) => {
      if (p.id === id) {
        return { ...p, cctCeMercante: isValidCeMercante(value) };
      }
      return p;
    });

    onUpdateState(updatedProcs, updatedCct, dtaDetails, invoiceDetails, seguroDetails);
  };

  const handleDtaCheckboxChange = (id: string, field: "envioDocRegistroDta" | "extratoDta", checked: boolean) => {
    const updatedDta = { ...dtaDetails };
    if (updatedDta[id]) {
      updatedDta[id] = {
        ...updatedDta[id],
        [field]: checked
      };
      onUpdateState(processes, cctDetails, updatedDta, invoiceDetails, seguroDetails);
    }
  };

  const handleDtaDesovaChange = (id: string, value: "N/A" | "Pendente" | "Recebido" | "Aprovado") => {
    const updatedDta = { ...dtaDetails };
    if (updatedDta[id]) {
      updatedDta[id] = {
        ...updatedDta[id],
        extratoDesovaFotos: value
      };
      onUpdateState(processes, cctDetails, updatedDta, invoiceDetails, seguroDetails);
    }
  };

  const handleDtaDateChange = (id: string, field: "inicioTransito" | "conclusaoTransito", value: string) => {
    const updatedDta = { ...dtaDetails };
    if (updatedDta[id]) {
      updatedDta[id] = {
        ...updatedDta[id],
        [field]: value
      };
      onUpdateState(processes, cctDetails, updatedDta, invoiceDetails, seguroDetails);
    }
  };

  const handleInvoiceChange = (id: string, field: "invoiceNumero" | "emissao" | "vencimento" | "valor", value: any) => {
    const updatedInv = { ...invoiceDetails };
    if (updatedInv[id]) {
      updatedInv[id] = {
        ...updatedInv[id],
        [field]: value
      };
      onUpdateState(processes, cctDetails, dtaDetails, updatedInv, seguroDetails);
    }
  };

  const handleSeguroDateChange = (id: string, value: string) => {
    const updatedSeg = { ...seguroDetails };
    if (updatedSeg[id]) {
      updatedSeg[id] = {
        ...updatedSeg[id],
        solicitacaoAverbacao: value
      };
      onUpdateState(processes, cctDetails, dtaDetails, invoiceDetails, updatedSeg);
    }
  };

  const handleSeguroReceivedChange = (id: string, checked: boolean) => {
    const updatedSeg = { ...seguroDetails };
    if (updatedSeg[id]) {
      updatedSeg[id] = {
        ...updatedSeg[id],
        averbacaoRecebida: checked
      };
      onUpdateState(processes, cctDetails, dtaDetails, invoiceDetails, updatedSeg);
    }
  };

  // Filtered List based on Search, Modal selector, and Status selector
  const filteredProcesses = useMemo(() => {
    return processes.filter((p) => {
      const matchSearch =
        p.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.client.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.shipper.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.agent.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.carrier.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.bookingReference || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.mawbMbl || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.hawbHbl || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.containerNumber || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.statusOperacional || "").toLowerCase().includes(searchTerm.toLowerCase());
        
      const matchModal = modalFilter === "ALL" || p.modal === modalFilter;
      const matchStatus = statusFilter.length === 0 || statusFilter.includes(p.statusOperacional || "BOOKING");
      
      return matchSearch && matchModal && matchStatus;
    });
  }, [processes, searchTerm, modalFilter, statusFilter]);

  // Helper functions for bulk actions
  const isAllSelected = useMemo(() => {
    return filteredProcesses.length > 0 && filteredProcesses.every((p) => selectedIds.includes(p.id));
  }, [filteredProcesses, selectedIds]);

  const handleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredProcesses.map((p) => p.id));
    }
  };

  const handleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const applyBulkStatusUpdate = () => {
    const statusToApply = bulkStatus === "CUSTOM" ? customBulkStatus.toUpperCase().trim() : bulkStatus;
    if (!statusToApply || selectedIds.length === 0) return;

    const next = processes.map((p) => {
      if (selectedIds.includes(p.id)) {
        return { ...p, statusOperacional: statusToApply };
      }
      return p;
    });

    onUpdateState(next, cctDetails, dtaDetails, invoiceDetails, seguroDetails);
    
    // reset selection
    setSelectedIds([]);
    setBulkStatus("");
    setCustomBulkStatus("");
  };

  // Find currently active process for the left-hand sidebar
  const activeProc = useMemo(() => {
    if (filteredProcesses.length === 0) return null;
    const found = filteredProcesses.find((p) => p.id === focusedProcessId);
    return found || filteredProcesses[0];
  }, [filteredProcesses, focusedProcessId, processes]);

  // Sync focusedProcessId when current list structure changes
  React.useEffect(() => {
    if (filteredProcesses.length > 0) {
      if (!focusedProcessId || !filteredProcesses.some((p) => p.id === focusedProcessId)) {
        setFocusedProcessId(filteredProcesses[0].id);
      }
    } else {
      setFocusedProcessId(null);
    }
  }, [filteredProcesses, focusedProcessId]);

  return (
    <div className="space-y-6">
      
      {/* KPI Top Bar Widgets */}      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col justify-between backdrop-blur-md shadow-lg hover:bg-white/10 transition-all duration-300">
          <span className="text-xs text-slate-400 font-medium">Total de Processos</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-bold tracking-tight text-white">{stats.total}</span>
            <span className="text-xs text-blue-400 font-semibold flex items-center gap-0.5">
              <Layers className="h-3 w-3" /> {stats.sea} Mar / {stats.air} Aer
            </span>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col justify-between backdrop-blur-md shadow-lg hover:bg-white/10 transition-all duration-300">
          <span className="text-xs text-slate-400 font-medium">CCT Pendente</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-bold tracking-tight text-red-400">{stats.cctNotManifested}</span>
            <span className="text-[10px] text-red-400 font-medium bg-red-500/10 px-1.5 py-0.5 rounded-lg border border-red-500/25 flex items-center gap-0.5">
              <AlertTriangle className="h-3 w-3" /> Falta Manifestar
            </span>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col justify-between backdrop-blur-md shadow-lg hover:bg-white/10 transition-all duration-300">
          <span className="text-xs text-slate-400 font-medium font-bold text-amber-400">ETA Crítico (10d)</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-bold tracking-tight text-amber-400">{stats.urgentETA}</span>
            <span className="text-[10px] text-amber-400 font-medium bg-amber-500/10 px-1.5 py-0.5 rounded-lg border border-amber-500/25 flex items-center gap-0.5">
              <Clock className="h-3 w-3" /> Próximos
            </span>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col justify-between backdrop-blur-md shadow-lg hover:bg-white/10 transition-all duration-300">
          <span className="text-xs text-slate-400 font-medium">Em Trânsito DTA</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-bold tracking-tight text-teal-400">{stats.dtaCount}</span>
            <span className="text-[10px] text-teal-400 font-semibold bg-teal-500/10 px-1.5 py-0.5 rounded-lg border border-teal-500/25">
              Rodoviário Ativo
            </span>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col justify-between col-span-2 md:col-span-1 backdrop-blur-md shadow-lg hover:bg-white/10 transition-all duration-300">
          <span className="text-xs text-slate-400 font-medium">Acionador Automático</span>
          <div className="mt-2.5">
            <div className="text-[11px] font-mono leading-tight text-emerald-400 flex items-center gap-1.5 bg-emerald-500/10 px-2 py-1 rounded-lg border border-emerald-500/20">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>Sincronização Ativa</span>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-blue-500/10 to-white/5 border border-white/10 rounded-2xl p-4 flex flex-col justify-between col-span-2 md:col-span-1 shadow-lg hover:border-blue-500/30 transition-all duration-300">
          <span className="text-xs text-blue-200 font-semibold flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5 text-blue-400 fill-blue-400" /> Atalho de Comunicação
          </span>
          <button
            onClick={() => onChangeTab("NOTIFICACOES")}
            className="mt-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 py-1.5 px-3 rounded-xl flex items-center justify-between transition duration-200 cursor-pointer shadow-[0_0_10px_rgba(59,130,246,0.2)]"
          >
            Acessar E-mails <ChevronRight className="h-4 w-4" />
          </button>
        </div>

      </div>

      {/* Segment Search & Add bar */}
      <div className="relative z-40 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/5 border border-white/10 rounded-2xl p-4 backdrop-blur-md shadow-md">
        
        {/* Left filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-72">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              placeholder="Buscar por Processo, Cliente, Agente..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-950/40 border border-white/10 text-white rounded-xl py-2 pl-9 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 backdrop-blur-sm transition-all text-slate-200"
            />
          </div>

          <div className="flex bg-slate-950/40 border border-white/10 rounded-xl p-0.5 backdrop-blur-sm">
            <button
              onClick={() => setModalFilter("ALL")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                modalFilter === "ALL" ? "bg-blue-600 text-white shadow-sm" : "text-slate-400 hover:text-white"
              }`}
            >
              Todos Modais
            </button>
            <button
              onClick={() => setModalFilter(ModalType.SEA)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                modalFilter === ModalType.SEA ? "bg-blue-600 text-white shadow-sm" : "text-slate-400 hover:text-white"
              }`}
            >
              Marítimo (SEA)
            </button>
            <button
              onClick={() => setModalFilter(ModalType.AIR)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                modalFilter === ModalType.AIR ? "bg-blue-600 text-white shadow-sm" : "text-slate-400 hover:text-white"
              }`}
            >
              Aéreo (AIR)
            </button>
          </div>

          <div className="relative z-30">
            <button
              onClick={() => setIsOpenStatusDropdown(!isOpenStatusDropdown)}
              className="flex items-center gap-2 bg-slate-950/40 border border-white/10 hover:border-white/20 rounded-xl px-3 py-1.5 backdrop-blur-sm text-xs font-semibold text-white transition cursor-pointer"
            >
              <span className="text-slate-400">Status:</span>
              <span className="max-w-[120px] truncate">
                {statusFilter.length === 0
                  ? "Todos"
                  : statusFilter.length === 1
                  ? statusFilter[0]
                  : `${statusFilter.length} Selecionados`}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            </button>

            {isOpenStatusDropdown && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setIsOpenStatusDropdown(false)}
                />
                <div className="absolute left-0 mt-1.5 w-64 rounded-xl border border-slate-800 bg-slate-950 p-2.5 shadow-2xl z-50 space-y-1">
                  <button
                    onClick={() => {
                      setStatusFilter([]);
                    }}
                    className="flex items-center justify-between w-full text-left px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-300 hover:bg-slate-800 transition cursor-pointer"
                  >
                    <span>Todos os Status</span>
                    {statusFilter.length === 0 && <Check className="h-3 w-3 text-indigo-400" />}
                  </button>
                  <div className="border-t border-slate-800/60 my-1" />
                  <div className="max-h-48 overflow-y-auto space-y-0.5 pr-1">
                    {allOperationalStatuses.map((st) => {
                      const isChecked = statusFilter.includes(st);
                      return (
                        <label
                          key={st}
                          className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800 cursor-pointer transition select-none"
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              if (isChecked) {
                                setStatusFilter(statusFilter.filter((item) => item !== st));
                              } else {
                                setStatusFilter([...statusFilter, st]);
                              }
                            }}
                            className="rounded border-slate-800 text-indigo-600 focus:ring-indigo-500/20 bg-slate-900 h-3.5 w-3.5"
                          />
                          <span className="truncate">{st}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right buttons */}
        <div className="flex items-center gap-3">
          {showSaveSuccess && (
            <span className="text-xs text-emerald-400 font-bold bg-emerald-950/60 border border-emerald-500/30 px-3 py-2 rounded-xl animate-pulse flex items-center gap-1.5 shadow-[0_0_15px_rgba(16,185,129,0.15)]">
              <Check className="h-4 w-4 text-emerald-400" /> Progresso Salvo! ✅
            </span>
          )}

          <button
            onClick={handleManualSave}
            disabled={isSaving}
            className={`flex items-center gap-2 text-xs font-bold py-2.5 px-4 rounded-xl border transition-all duration-200 cursor-pointer ${
              isSaving
                ? "bg-slate-800 border-slate-700 text-slate-400 cursor-not-allowed"
                : "bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.2)] hover:scale-[1.02]"
            }`}
          >
            {isSaving ? (
              <RefreshCw className="h-4 w-4 text-slate-400 animate-spin" />
            ) : (
              <Save className="h-4 w-4 text-emerald-300" />
            )}
            {isSaving ? "Salvando..." : "Salvar Progresso"}
          </button>

          <button
            onClick={() => setIsExcelImportModalOpen(true)}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white text-xs font-bold py-2.5 px-4 rounded-xl border border-white/10 hover:border-white/20 transition-all duration-200 cursor-pointer"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-400" /> Importar Planilha
          </button>

          <button
            onClick={() => setIsNewModalOpen(true)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold py-2.5 px-4 rounded-xl shadow-[0_0_15px_rgba(59,130,246,0.25)] hover:scale-[1.02] transition-all duration-200 cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Novo Processo
          </button>
        </div>

      </div>

      {/* Tab Selectors */}
      <div className="flex border-b border-white/10 gap-1 overflow-x-auto">
        <button
          onClick={() => onChangeTab("IMP_AIR_SEA")}
          className={`px-4 py-2.5 text-xs font-bold transition whitespace-nowrap cursor-pointer border-b-2 ${
            activeTab === "IMP_AIR_SEA"
              ? "border-blue-500 text-white font-extrabold"
              : "border-transparent text-slate-400 hover:text-slate-205 hover:bg-white/5 rounded-t-xl"
          }`}
        >
          🚢 ✈️ IMP AIR/SEA (Parâmetro)
        </button>

        <button
          onClick={() => onChangeTab("CCT_CE_MERCANTE")}
          className={`px-4 py-2.5 text-xs font-bold transition whitespace-nowrap cursor-pointer border-b-2 ${
            activeTab === "CCT_CE_MERCANTE"
              ? "border-blue-500 text-white font-extrabold"
              : "border-transparent text-slate-400 hover:text-slate-205 hover:bg-white/5 rounded-t-xl"
          }`}
        >
          📄 CCT / CE Mercante
        </button>

        <button
          onClick={() => onChangeTab("DTA_RODO")}
          className={`px-4 py-2.5 text-xs font-bold transition whitespace-nowrap cursor-pointer border-b-2 ${
            activeTab === "DTA_RODO"
              ? "border-blue-500 text-white font-extrabold"
              : "border-transparent text-slate-400 hover:text-slate-205 hover:bg-white/5 rounded-t-xl"
          }`}
        >
          🚛 DTA / Rodoviário
        </button>

        <button
          onClick={() => onChangeTab("INVOICE_AG")}
          className={`px-4 py-2.5 text-xs font-bold transition whitespace-nowrap cursor-pointer border-b-2 ${
            activeTab === "INVOICE_AG"
              ? "border-blue-500 text-white font-extrabold"
              : "border-transparent text-slate-400 hover:text-slate-205 hover:bg-white/5 rounded-t-xl"
          }`}
        >
          💵 Invoice AG
        </button>

        <button
          onClick={() => onChangeTab("SEGURO")}
          className={`px-4 py-2.5 text-xs font-bold transition whitespace-nowrap cursor-pointer border-b-2 ${
            activeTab === "SEGURO"
              ? "border-blue-500 text-white font-extrabold"
              : "border-transparent text-slate-400 hover:text-slate-205 hover:bg-white/5 rounded-t-xl"
          }`}
        >
          🛡️ Seguro Carga
        </button>
      </div>

      {/* Bulk Status Update Panel */}
      {selectedIds.length > 0 && (
        <div className="bg-blue-900/20 border border-blue-500/30 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 backdrop-blur-md shadow-xl animate-in fade-in slide-in-from-top-4 duration-350">
          <div className="flex items-center gap-3">
            <span className="p-2 bg-blue-500/20 rounded-xl text-blue-400">
              <Check className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-white">
                {selectedIds.length} {selectedIds.length === 1 ? 'processo selecionado' : 'processos selecionados'}
              </p>
              <p className="text-xs text-blue-200/70">
                Altere o status operacional de todos os processos selecionados simultaneamente.
              </p>
            </div>
          </div>
          
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 font-semibold">Novo Status:</span>
              <select
                value={bulkStatus}
                onChange={(e) => setBulkStatus(e.target.value)}
                className="bg-slate-950 border border-white/10 text-white rounded-xl py-2 px-3 text-xs focus:ring-2 focus:ring-blue-500/50 focus:outline-none font-semibold cursor-pointer"
              >
                <option value="" className="bg-slate-950 text-slate-400">-- Selecionar Status --</option>
                {COMMON_OPERATIONAL_STATUSES.map((st) => (
                  <option key={st} value={st} className="bg-slate-950 text-white font-medium">
                    {st}
                  </option>
                ))}
                <option value="CUSTOM" className="bg-slate-950 text-blue-400 font-semibold">Outro Status (Personalizado)...</option>
              </select>
            </div>

            {bulkStatus === "CUSTOM" && (
              <input
                type="text"
                placeholder="Digitar status personalizado..."
                value={customBulkStatus}
                onChange={(e) => setCustomBulkStatus(e.target.value)}
                className="bg-slate-950 border border-white/10 text-white placeholder-slate-500 rounded-xl py-2 px-3 text-xs focus:ring-2 focus:ring-blue-500/50 focus:outline-none font-semibold w-52"
              />
            )}

            <button
              onClick={applyBulkStatusUpdate}
              disabled={!bulkStatus || (bulkStatus === "CUSTOM" && !customBulkStatus.trim())}
              className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold py-2.5 px-4 rounded-xl cursor-pointer shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all disabled:cursor-not-allowed"
            >
              Aplicar em Massa
            </button>

            <button
              onClick={() => {
                setSelectedIds([]);
                setBulkStatus("");
                setCustomBulkStatus("");
              }}
              className="text-slate-400 hover:text-white text-xs font-bold py-2.5 px-3 rounded-xl transition cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Split Layout: Left Sidebar + Right Spreadsheet Container */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        
        {/* Left Sidebar Actions Panel */}
        <div className="xl:col-span-3 space-y-4">
          {activeProc ? (
            <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 backdrop-blur-xl shadow-xl space-y-5 text-left sticky top-6">
              
              {/* Header */}
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 bg-blue-500/15 border border-blue-500/25 text-blue-400 rounded-xl">
                    <Truck className="h-4 w-4" />
                  </span>
                  <div>
                    <span className="text-[9px] text-slate-500 uppercase font-mono font-bold block">Controle do Processo</span>
                    <span className="text-xs font-black text-white uppercase tracking-wider">Painel de Ações</span>
                  </div>
                </div>
                <span className={`px-2 py-0.5 rounded text-[9px] uppercase font-mono font-bold tracking-wider ${
                  activeProc.modal === ModalType.AIR ? "bg-sky-950 text-sky-400 border border-sky-900/60" : "bg-indigo-950 text-indigo-400 border border-indigo-900/60"
                }`}>
                  {activeProc.modal === ModalType.AIR ? "Aéreo ✈️" : "Marít 🚢"}
                </span>
              </div>

              {/* General Process overview card */}
              <div className="bg-slate-950/60 rounded-2xl p-3.5 border border-white/5 space-y-2.5">
                <div>
                  <span className="text-[9px] text-slate-500 font-mono uppercase block">Processo ID</span>
                  <span className="text-sm font-black text-white font-mono flex items-center gap-1">
                    {activeProc.id}
                  </span>
                </div>
                
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-[9px] text-slate-500 font-mono uppercase block">Cliente</span>
                    <span className="font-semibold text-slate-200 truncate block max-w-[120px]" title={activeProc.client}>
                      {activeProc.client || "Não Informado"}
                    </span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-500 font-mono uppercase block">Status</span>
                    <span className="font-bold text-blue-400 uppercase truncate block max-w-[120px]" title={activeProc.statusOperacional}>
                      {activeProc.statusOperacional || "BOOKING"}
                    </span>
                  </div>
                </div>

                <div className="border-t border-white/5 pt-2 flex items-center justify-between text-[10px] text-slate-400">
                  <div>
                    <span className="block text-[8px] font-mono text-slate-500 uppercase font-bold">Origem</span>
                    <span className="font-bold text-indigo-400 font-mono">{activeProc.originIata}</span>
                  </div>
                  <ChevronRight className="h-3 w-3 text-slate-600" />
                  <div className="text-right">
                    <span className="block text-[8px] font-mono text-slate-500 uppercase font-bold">Destino</span>
                    <span className="font-bold text-teal-400 font-mono">{activeProc.destIata}</span>
                  </div>
                </div>
              </div>

              {/* Ativação de Trânsito DTA & RODOVIÁRIO (Toggles transferred from table!) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Ativação de Transporte</span>
                  <span className="text-[9px] text-blue-400 font-semibold uppercase font-mono">DTA / Rodo</span>
                </div>
                
                {/* 1. Ativar Trânsito DTA */}
                <button
                  onClick={() => {
                    const checked = !activeProc.possuiDta;
                    const updated = processes.map((x) => x.id === activeProc.id ? { ...x, possuiDta: checked } : x);
                    handleUpdateProcess({ ...activeProc, possuiDta: checked });
                  }}
                  className={`w-full flex items-center justify-between p-3 rounded-2xl border transition-all duration-200 cursor-pointer text-left ${
                    activeProc.possuiDta 
                      ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.06)]" 
                      : "bg-slate-950/40 border-white/5 text-slate-400 hover:border-white/10 hover:text-white"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Truck className={`h-4.5 w-4.5 shrink-0 ${activeProc.possuiDta ? "text-emerald-400" : "text-slate-500"}`} />
                    <div>
                      <span className="block text-xs font-bold leading-none">Ativar Trânsito DTA</span>
                      <span className="text-[9px] text-slate-500 font-medium leading-none mt-1 block">Requer liberação DTA</span>
                    </div>
                  </div>
                  <div className={`h-4.5 w-4.5 rounded-full border flex items-center justify-center transition shrink-0 ${
                    activeProc.possuiDta ? "border-emerald-400 bg-emerald-400 text-slate-950" : "border-slate-600 bg-transparent"
                  }`}>
                    {activeProc.possuiDta && <Check className="h-3 w-3 stroke-[3]" />}
                  </div>
                </button>

                {/* 2. Ativar Entrega Rodo */}
                <button
                  onClick={() => {
                    const checked = !activeProc.possuiEntregaRodo;
                    handleUpdateProcess({ ...activeProc, possuiEntregaRodo: checked });
                  }}
                  className={`w-full flex items-center justify-between p-3 rounded-2xl border transition-all duration-200 cursor-pointer text-left ${
                    activeProc.possuiEntregaRodo 
                      ? "bg-sky-500/10 border-sky-500/30 text-sky-300 shadow-[0_0_12px_rgba(14,165,233,0.06)]" 
                      : "bg-slate-950/40 border-white/5 text-slate-400 hover:border-white/10 hover:text-white"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Truck className={`h-4.5 w-4.5 shrink-0 ${activeProc.possuiEntregaRodo ? "text-sky-400" : "text-slate-500"}`} />
                    <div>
                      <span className="block text-xs font-bold leading-none">Entrega Rodoviária</span>
                      <span className="text-[9px] text-slate-500 font-medium leading-none mt-1 block">DTA Terminal ➔ Cliente</span>
                    </div>
                  </div>
                  <div className={`h-4.5 w-4.5 rounded-full border flex items-center justify-center transition shrink-0 ${
                    activeProc.possuiEntregaRodo ? "border-sky-400 bg-sky-400 text-slate-950" : "border-slate-600 bg-transparent"
                  }`}>
                    {activeProc.possuiEntregaRodo && <Check className="h-3 w-3 stroke-[3]" />}
                  </div>
                </button>
              </div>

              {/* Botões de Ações de Cadastro (Anteriormente Ações do Grid) */}
              <div className="space-y-2 border-t border-white/10 pt-4">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold block mb-1 font-sans">Ações Gerais</span>
                
                <button
                  onClick={() => {
                    setEditingProcess({ ...activeProc });
                    setEditingOriginalId(activeProc.id);
                  }}
                  title="Editar dados completos do processo"
                  className="w-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold py-2.5 px-4 rounded-xl shadow-lg hover:scale-[1.01] active:scale-[0.99] transition flex items-center justify-center gap-2 cursor-pointer font-sans"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                  <span>Editar Cadastro Completo</span>
                </button>

                <button
                  onClick={() => {
                    onSelectProcessForEmail(activeProc.id);
                    onChangeTab("NOTIFICACOES");
                  }}
                  title="Acessar tela de follow up por e-mail"
                  className="w-full bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white text-xs font-bold py-2.5 px-4 rounded-xl border border-white/10 transition flex items-center justify-center gap-2 cursor-pointer font-sans"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-indigo-400" />
                  <span>Gerar E-mails</span>
                </button>

                <button
                  onClick={() => handleDeleteProcess(activeProc.id)}
                  title="Excluir este processo de importação"
                  className="w-full bg-red-950/20 hover:bg-red-600 border border-red-500/20 hover:border-red-600 text-red-400 hover:text-white text-xs font-bold py-2.5 px-4 rounded-xl transition flex items-center justify-center gap-2 cursor-pointer font-sans"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Remover Registro</span>
                </button>
              </div>

            </div>
          ) : (
            <div className="bg-slate-900/40 border border-white/5 rounded-3xl p-6 text-center text-slate-500 text-xs py-10 sticky top-6">
              <Truck className="h-8 w-8 mx-auto text-slate-600 mb-3" />
              <p className="font-semibold text-slate-400 mb-1">Nenhum Processo Ativo</p>
              <p className="text-[11px] text-slate-500">Selecione um processo clicando em sua linha correspondente na tabela para gerenciar.</p>
            </div>
          )}
        </div>

        {/* Right Spreadsheet Container */}
        <div className="xl:col-span-9 bg-white/5 border border-white/10 rounded-3xl overflow-hidden shadow-2xl backdrop-blur-md">
          <div className="overflow-x-auto">
            
            {/* TAB 1: IMP AIR/SEA */}
            {activeTab === "IMP_AIR_SEA" && (
              <table className="w-full text-left text-xs border-collapse min-w-[1400px]">
                <thead className="bg-slate-950 text-slate-400 uppercase font-mono tracking-wider font-semibold border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4 text-center w-12">
                      <input
                        type="checkbox"
                        checked={isAllSelected}
                        onChange={handleSelectAll}
                        className="rounded border-white/20 bg-slate-950 text-blue-600 focus:ring-blue-500 cursor-pointer h-4 w-4"
                        title="Selecionar Todos da Lista"
                      />
                    </th>
                    <th className="py-3 px-4">Processo ID</th>
                    <th className="py-3 px-4 text-center">Status Operacional</th>
                    <th className="py-3 px-4">Proposta</th>
                    <th className="py-3 px-4">Cliente</th>
                    <th className="py-3 px-4">Fornecedor (Shipper)</th>
                    <th className="py-3 px-4">Agente</th>
                    <th className="py-3 px-4">Armador/Coloader</th>
                    <th className="py-3 px-4 text-center">Modal</th>
                    <th className="py-3 px-4 text-center">Enviar SI (DD/MM)</th>
                    <th className="py-3 px-4 text-center">Carga Coletada?</th>
                    <th className="py-3 px-4 font-center">Draft HBL/MBL</th>
                    <th className="py-3 px-4 text-center font-center">Origem (IATA)</th>
                    <th className="py-3 px-4 text-center font-center">Destino (IATA)</th>
                    <th className="py-3 px-4 text-center font-center">ETD</th>
                    <th className="py-3 px-4 text-center font-center">ETA</th>
                    <th className="py-3 px-4 text-center font-mono font-bold">CCT / CE Manifestado</th>
                    <th className="py-3 px-4 text-center font-center">Possui Seguro</th>
                  </tr>
                </thead>
              <tbody className="divide-y divide-slate-800/60 bg-slate-900 text-slate-300">
                {filteredProcesses.map((p) => {
                  // If CctCeMercante is false, paint cell background RED (only for SEA)
                  const manifestBgClass = p.modal === ModalType.AIR
                    ? "text-slate-500 italic"
                    : p.cctCeMercante 
                    ? "bg-green-950/40 text-emerald-300 border-green-800/55" 
                    : "bg-red-950/50 text-red-300 border-red-800/65 font-bold";

                  // Extra sync info: If there's a CE Mercante number inside CCT details, we paint green
                  const cctDetail = cctDetails[p.id];
                  const hasCeNumber = cctDetail && isValidCeMercante(cctDetail.ceMercanteNumero);
                  const etaPaintClass = hasCeNumber 
                    ? "bg-emerald-950/40 text-emerald-300 font-medium" 
                    : "text-slate-300";

                  const isRowFocused = activeProc && p.id === activeProc.id;
                  const isRowSelected = selectedIds.includes(p.id);

                  return (
                    <tr 
                      key={p.id} 
                      onClick={() => setFocusedProcessId(p.id)}
                      className={`transition-all duration-150 cursor-pointer ${
                        isRowFocused 
                          ? "bg-blue-600/15 hover:bg-blue-600/20 border-l-4 border-blue-505 text-white font-semibold" 
                          : isRowSelected 
                          ? "bg-blue-600/5 hover:bg-slate-800/40 border-l-2 border-blue-500/50" 
                          : "hover:bg-slate-800/40"
                      }`}
                    >
                      
                      {/* Selection Checkbox */}
                      <td className="py-3 px-4 text-center w-12" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isRowSelected}
                          onChange={() => handleSelectRow(p.id)}
                          className="rounded border-white/25 bg-slate-950 text-blue-600 focus:ring-blue-500 cursor-pointer h-4 w-4"
                        />
                      </td>

                      {/* Process Key ID */}
                      <td className="py-3 px-4 font-mono font-bold text-white whitespace-nowrap">
                        {p.id}
                      </td>

                      {/* Status Operacional with beautiful hover tooltip */}
                      <td className="py-3 px-4 relative group text-center whitespace-nowrap select-none">
                        <span className={`px-2.5 py-1 rounded text-[10px] font-bold tracking-wider uppercase cursor-help inline-block ${getStatusBadgeStyle(p.statusOperacional)}`}>
                          {p.statusOperacional || "BOOKING"}
                        </span>

                        {/* Interactive History Tooltip Popover */}
                        <div className="absolute left-1/2 bottom-full mb-2 -translate-x-1/2 w-80 bg-slate-950 border border-slate-800 rounded-2xl p-4 opacity-0 scale-95 pointer-events-none group-hover:opacity-100 group-hover:scale-100 group-hover:pointer-events-auto z-50 shadow-[0_12px_40px_rgba(0,0,0,0.95)] backdrop-blur-xl transition-all duration-200 ease-out text-left">
                          {/* Bottom Pointer Arrow */}
                          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-slate-950 border-r border-b border-slate-800 rotate-45"></div>

                          <div className="flex items-center gap-1.5 border-b border-white/10 pb-2 mb-2.5 relative z-10">
                            <History className="h-4 w-4 text-indigo-400 animate-pulse" />
                            <span className="font-bold text-white text-xs">Histórico Operacional (Últimos 3)</span>
                            <span className="ml-auto text-[9px] font-mono text-slate-400 bg-slate-850 px-2 py-0.5 rounded uppercase font-bold">{p.id}</span>
                          </div>

                          {((): React.ReactNode => {
                            const processHistory = (history || [])
                              .filter((h) => h.processId === p.id)
                              .slice(-3)
                              .reverse();

                            if (processHistory.length > 0) {
                              return (
                                <div className="space-y-3 pr-1">
                                  {processHistory.map((evt, idx) => (
                                    <div key={evt.id || idx} className="relative pl-3 border-l border-indigo-500/25">
                                      <span className="absolute -left-[3.5px] top-1.5 h-1.5 w-1.5 rounded-full bg-indigo-400" />
                                      <div className="flex items-center justify-between gap-2 text-[9px] text-slate-400 font-mono">
                                        <span className="font-bold text-slate-300 truncate max-w-[130px]">{evt.usuario}</span>
                                        <span className="shrink-0 text-slate-500 text-[8px]">{evt.dataHora}</span>
                                      </div>
                                      <p className="text-[10px] text-slate-350 leading-relaxed mt-0.5 whitespace-normal break-words">{evt.descricao}</p>
                                    </div>
                                  ))}
                                </div>
                              );
                            }
                            return (
                              <p className="text-[10px] text-slate-400 italic text-center py-2.5">
                                Nenhum evento registrado para este processo. O histórico será populado ao editar as informações deste processo.
                              </p>
                            );
                          })()}
                        </div>
                      </td>

                      {/* Proposal ID */}
                      <td className="py-3 px-4 font-mono text-slate-400 whitespace-nowrap">
                        {p.proposalId}
                      </td>

                      {/* Client */}
                      <td className="py-3 px-4 font-medium text-slate-100 max-w-[160px] truncate" title={p.client}>
                        {p.client}
                      </td>

                      {/* Shipper */}
                      <td className="py-3 px-4 text-slate-300 max-w-[160px] truncate" title={p.shipper}>
                        {p.shipper}
                      </td>

                      {/* Agent */}
                      <td className="py-3 px-4 max-w-[124px] truncate" title={p.agent}>
                        {p.agent}
                      </td>

                      {/* Carrier */}
                      <td className="py-3 px-4 max-w-[124px] truncate" title={p.carrier}>
                        {p.carrier}
                      </td>

                      {/* Modal */}
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider ${
                          p.modal === ModalType.AIR 
                            ? "bg-sky-950 text-sky-400 border border-sky-800" 
                            : "bg-indigo-950 text-indigo-400 border border-indigo-800"
                        }`}>
                          {p.modal === ModalType.AIR ? "Aéreo ✈️" : "Marit 🚢"}
                        </span>
                      </td>

                      {/* Shipping Instructions */}
                      <td className="py-3 px-4 text-center font-mono">
                        {p.shippingInstructionsDate}
                      </td>

                      {/* Coleta da Carga */}
                      <td className="py-3 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={p.coletaCarga}
                          onChange={() => handleToggleColeta(p.id)}
                          className="h-4 w-4 accent-indigo-600 rounded border-slate-700 bg-slate-800"
                        />
                      </td>

                      {/* Draft status Option */}
                      <td className="py-3 px-4 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={p.draftStatus}
                          onChange={(e) => handleDraftStatusChange(p.id, e.target.value as DraftStatus)}
                          className="bg-slate-950 text-[11px] border border-slate-800 text-slate-300 rounded py-1 px-2 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-semibold"
                        >
                          <option value={DraftStatus.NAO_ENVIADO}>Não Enviado</option>
                          <option value={DraftStatus.ENVIADO}>Enviado</option>
                          <option value={DraftStatus.APROVADO}>Aprovado</option>
                        </select>
                      </td>

                      {/* IATA Origem */}
                      <td className="py-3 px-4 text-center font-bold text-indigo-400">
                        {p.originIata}
                      </td>

                      {/* IATA Destino */}
                      <td className="py-3 px-4 text-center font-bold text-teal-400">
                        {p.destIata}
                      </td>

                      {/* ETD */}
                      <td className="py-3 px-4 text-center font-mono">
                        {p.etd}
                      </td>

                      {/* ETA */}
                      <td className={`py-3 px-4 text-center font-mono ${etaPaintClass}`}>
                        {p.eta}
                      </td>

                      {/* CCT / CE Mercante Manifestado. RED IF FALSE. */}
                      <td className={`py-3 px-4 text-center border-l border-slate-800 whitespace-nowrap ${manifestBgClass}`} onClick={(e) => e.stopPropagation()}>
                        {p.modal === ModalType.AIR ? (
                          <span className="text-slate-500 text-[10px] uppercase font-semibold">N/A (Aéreo)</span>
                        ) : (
                          <div className="flex items-center justify-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={p.cctCeMercante}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                const updated = processes.map((x) => x.id === p.id ? { ...x, cctCeMercante: checked } : x);
                                onUpdateState(updated, cctDetails, dtaDetails, invoiceDetails, seguroDetails);
                              }}
                              className="h-4 w-4 accent-indigo-505 rounded border-slate-700 bg-slate-800 cursor-pointer"
                            />
                            <span className="text-[10px] uppercase font-bold">
                              {p.cctCeMercante ? "Transmitido" : "PENDENTE ❌"}
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Possui Seguro */}
                      <td className="py-3 px-4 text-center border-l border-slate-800" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={p.possuiSeguro}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            handleUpdateProcess({ ...p, possuiSeguro: checked });
                          }}
                          className="h-4 w-4 accent-indigo-600 rounded border-slate-700 bg-slate-800"
                        />
                      </td>

                    </tr>
                  );
                })}

                {filteredProcesses.length === 0 && (
                  <tr>
                    <td colSpan={18} className="text-center py-8 text-slate-500 font-mono">
                      Nenhum processo de importação cadastrado ou correspondente aos termos de busca.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {/* TAB 2: CCT / CE MERCANTE */}
          {activeTab === "CCT_CE_MERCANTE" && (
            <table className="w-full text-left text-xs border-collapse min-w-[1000px]">
              <thead className="bg-slate-950 text-slate-400 uppercase font-mono tracking-wider font-semibold border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Processo ID (IMP MAR)</th>
                  <th className="py-3 px-4">MBL</th>
                  <th className="py-3 px-4">HBL</th>
                  <th className="py-3 px-4">Navio / Viagem</th>
                  <th className="py-3 px-4 text-center">ETA</th>
                  <th className="py-3 px-4">Status / Alerta ETA 10 Dias</th>
                  <th className="py-3 px-4">Número do CE Mercante</th>
                  <th className="py-3 px-4 text-indigo-400 font-bold">Automatização Vinculante</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 bg-slate-900 text-slate-300">
                {processes.filter(p => p.modal === ModalType.SEA).map((p) => {
                  const detail = cctDetails[p.id] || { processId: p.id, ceMercanteNumero: "" };
                  const hasValidCe = p.cctCeMercante || isValidCeMercante(detail.ceMercanteNumero);
                  const isUrgent = isWithin10DaysOfETA(p.eta) && !hasValidCe;
                  const isOverdue = isOverdueETA(p.eta) && !hasValidCe;
                  
                  // ETA color warning: 10 days priors to ETA or overdue, paint RED.
                  const rowClass = (isUrgent || isOverdue) 
                    ? "bg-red-950/20 text-red-100 hover:bg-red-950/30" 
                    : "hover:bg-slate-800/40";
                  
                  const etaCellClass = (isUrgent || isOverdue)
                    ? "bg-red-900/60 text-white font-extrabold border border-red-700 animate-pulse px-2 py-1 rounded"
                    : "font-mono";

                  return (
                    <tr key={p.id} className={`${rowClass} transition`}>
                      
                      {/* Process ID */}
                      <td className="py-4 px-4 font-mono font-bold text-white">
                        {p.id}
                      </td>

                      {/* MBL */}
                      <td className="py-4 px-4 font-mono">
                        {p.mawbMbl || "Pendente"}
                      </td>

                      {/* HBL */}
                      <td className="py-4 px-4 font-mono">
                        {p.hawbHbl || "Pendente"}
                      </td>

                      {/* Navio */}
                      <td className="py-4 px-4 font-semibold text-slate-200">
                        {p.vesselVoyage || "Pendente"}
                      </td>

                      {/* ETA */}
                      <td className="py-4 px-4 text-center">
                        <span className={etaCellClass}>
                          {p.eta}
                        </span>
                      </td>

                      {/* Alerta ETA */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        {hasValidCe ? (
                          <span className="px-2 py-1 bg-emerald-950 border border-emerald-800 text-emerald-300 text-[10px] uppercase font-bold rounded">
                            Manifestado ✅
                          </span>
                        ) : isOverdue ? (
                          <span className="px-2 py-1 bg-rose-950/80 border border-rose-750 text-rose-300 text-[10px] uppercase font-bold rounded inline-flex items-center gap-1">
                            <AlertTriangle className="h-3 w-3 text-rose-400 animate-pulse" /> ATRASADO ❌ (ETA Vencido)
                          </span>
                        ) : isUrgent ? (
                          <span className="px-2 py-1 bg-red-900/50 border border-red-600 text-red-200 text-[10px] uppercase font-bold rounded inline-flex items-center gap-1">
                            <AlertTriangle className="h-3 w-3 text-red-400" /> URGENTE - Menos de 10 dias!
                          </span>
                        ) : (
                          <span className="px-2 py-1 bg-slate-800 border border-slate-700 text-slate-400 text-[10px] uppercase font-bold rounded">
                            Aguardando Prazo
                          </span>
                        )}
                      </td>

                      {/* CE Mercante Text box (number started by 0) */}
                      <td className="py-4 px-4">
                        <input
                          type="text"
                          value={detail.ceMercanteNumero}
                          placeholder="Número CE (ex: 0824059...)"
                          onChange={(e) => handleCeMercanteChange(p.id, e.target.value)}
                          className="bg-slate-950 border border-slate-700 rounded py-1.5 px-3 text-sm font-mono text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 w-64"
                        />
                      </td>

                      {/* Auto Sync Result Indicator */}
                      <td className="py-4 px-4">
                        {isValidCeMercante(detail.ceMercanteNumero) ? (
                          <span className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-900/50">
                            <Check className="h-4 w-4" /> Vinculado com Verde no Painel IMP
                          </span>
                        ) : detail.ceMercanteNumero.trim() ? (
                          <span className="text-[11px] text-amber-400 font-semibold flex items-center gap-1 bg-amber-950/40 px-2 py-0.5 rounded border border-amber-900/50">
                            <AlertTriangle className="h-4 w-4 text-amber-400 animate-pulse" /> Requer sequência de exatamente 15 números
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-500 italic">
                            Preencha o CE para manifestar e ativar verde
                          </span>
                        )}
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {/* TAB 3: DTA RODOVIÁRIO */}
          {activeTab === "DTA_RODO" && (
            <table className="w-full text-left text-xs border-collapse min-w-[1100px]">
              <thead className="bg-slate-950 text-slate-400 uppercase font-mono tracking-wider font-semibold border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Processo ID</th>
                  <th className="py-3 px-4 text-center">ETA Origem</th>
                  <th className="py-3 px-4">Cliente de Destino</th>
                  <th className="py-3 px-4">Extrato de Desova + Fotos (DTA LCL)</th>
                  <th className="py-3 px-4 text-center">Envio Docs para Registro DTA</th>
                  <th className="py-3 px-4 text-center">Extrato de DTA Liberado</th>
                  <th className="py-3 px-4 text-center">Início de Trânsito (DD/MM)</th>
                  <th className="py-3 px-4 text-center">Conclusão de Trânsito (DD/MM)</th>
                  <th className="py-3 px-4 text-center">Status de Trânsito 🚚</th>
                  <th className="py-3 px-4">Vínculo Contratual</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 bg-slate-900 text-slate-300">
                {processes
                  .filter((p) => p.possuiDta || p.possuiEntregaRodo)
                  .map((p) => {
                    const detail = dtaDetails[p.id] || {
                      processId: p.id,
                      extratoDesovaFotos: "Pendente",
                      envioDocRegistroDta: false,
                      extratoDta: false,
                      inicioTransito: "",
                      conclusaoTransito: ""
                    };

                    return (
                      <tr key={p.id} className="hover:bg-slate-800/40 transition">
                        
                        {/* Process ID */}
                        <td className="py-4 px-4 font-mono font-bold text-white">
                          {p.id}
                        </td>

                        {/* ETA */}
                        <td className="py-4 px-4 text-center font-mono text-indigo-400">
                          {p.eta}
                        </td>

                        {/* Cliente */}
                        <td className="py-4 px-4 font-medium text-slate-300">
                          {p.client}
                        </td>

                        {/* Extrato de desova / fotos */}
                        <td className="py-4 px-4">
                          <select
                             value={detail.extratoDesovaFotos}
                             onChange={(e) => handleDtaDesovaChange(p.id, e.target.value as any)}
                             className="bg-slate-950 text-[11px] border border-slate-800 text-slate-300 rounded py-1 px-2 focus:outline-none focus:ring-1 focus:ring-indigo-505 font-bold"
                          >
                            <option value="Pendente">🔴 Pendente / Desovando</option>
                            <option value="Recebido">🟡 Recebido / Vistoriado</option>
                            <option value="Aprovado">🟢 Aprovado + Fotos Anexas</option>
                            <option value="N/A">⚪ Não Regulatório (FCL)</option>
                          </select>
                        </td>

                        {/* Envio de Documentos */}
                        <td className="py-4 px-4 text-center">
                          <input
                            type="checkbox"
                            checked={detail.envioDocRegistroDta}
                            onChange={(e) => handleDtaCheckboxChange(p.id, "envioDocRegistroDta", e.target.checked)}
                            className="h-4 w-4 accent-indigo-600 rounded border-slate-700 bg-slate-800"
                          />
                        </td>

                        {/* Extrato de DTA */}
                        <td className="py-4 px-4 text-center">
                          <input
                            type="checkbox"
                            checked={detail.extratoDta}
                            onChange={(e) => handleDtaCheckboxChange(p.id, "extratoDta", e.target.checked)}
                            className="h-4 w-4 accent-emerald-600 rounded border-slate-700 bg-slate-800"
                          />
                        </td>

                        {/* Inicio de transito */}
                        <td className="py-4 px-4 text-center">
                          <input
                            type="text"
                            placeholder="DD/MM"
                            value={detail.inicioTransito || ""}
                            onChange={(e) => handleDtaDateChange(p.id, "inicioTransito", e.target.value)}
                            className="bg-slate-950 border border-slate-700 text-center rounded py-1 px-2 text-xs font-mono w-20 text-white"
                          />
                        </td>

                        {/* Conclusao de transito */}
                        <td className="py-4 px-4 text-center">
                          <input
                            type="text"
                            placeholder="DD/MM"
                            value={detail.conclusaoTransito || ""}
                            onChange={(e) => handleDtaDateChange(p.id, "conclusaoTransito", e.target.value)}
                            className="bg-slate-950 border border-slate-700 text-center rounded py-1 px-2 text-xs font-mono w-20 text-white"
                          />
                        </td>

                        {/* Status de Trânsito Visual Badge */}
                        <td className="py-4 px-4 text-center whitespace-nowrap">
                          {detail.conclusaoTransito || p.statusOperacional === "FINALIZADO" ? (
                            <span className="px-2 py-1 bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-[10px] uppercase font-bold rounded inline-flex items-center gap-1.5">
                              <Check className="h-3 w-3" /> Entregue / Concluído 🚚
                            </span>
                          ) : detail.inicioTransito ? (
                            <span className="px-2 py-1 bg-blue-900/40 border border-blue-500 text-blue-300 text-[10px] uppercase font-bold rounded inline-flex items-center gap-1.5 animate-pulse">
                              <Truck className="h-3.5 w-3.5 text-blue-400" /> Em Trânsito 🚚
                            </span>
                          ) : (
                            <span className="px-2 py-1 bg-slate-800/80 border border-slate-700 text-slate-400 text-[10px] uppercase font-bold rounded inline-flex items-center gap-1.5">
                              <Clock className="h-3 w-3" /> Aguardando Saída ⏳
                            </span>
                          )}
                        </td>

                        {/* Contract labels */}
                        <td className="py-4 px-4 text-xs font-semibold whitespace-nowrap">
                          <div className="flex flex-col gap-1">
                            {p.possuiDta && (
                              <span className="text-[10px] text-teal-400 bg-teal-950/40 px-1 py-0.5 rounded border border-teal-800/40 tracking-wider font-mono">
                                DTA SOLICITADA
                              </span>
                            )}
                            {p.possuiEntregaRodo && (
                              <span className="text-[10px] text-amber-500 bg-amber-950/40 px-1 py-0.5 rounded border border-amber-800/40 tracking-wider font-mono">
                                ENTREGA RODOVIÁRIA
                              </span>
                            )}
                          </div>
                        </td>

                      </tr>
                    );
                  })}

                {processes.filter((p) => p.possuiDta || p.possuiEntregaRodo).length === 0 && (
                  <tr>
                    <td colSpan={10} className="text-center py-8 text-slate-500 font-mono">
                      Nenhum processo configurado com DTA ou Entrega Rodoviária. Clique em "Novo Processo" e marque as opções correspondentes.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {/* TAB 4: INVOICE AG */}
          {activeTab === "INVOICE_AG" && (
            <table className="w-full text-left text-xs border-collapse min-w-[900px]">
              <thead className="bg-slate-950 text-slate-400 uppercase font-mono tracking-wider font-semibold border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Processo ID</th>
                  <th className="py-3 px-4">Agente Executivo</th>
                  <th className="py-3 px-4">Número da Invoice</th>
                  <th className="py-3 px-4 text-center">Data Emissão (DD/MM)</th>
                  <th className="py-3 px-4 text-center">Data Vencimento (DD/MM)</th>
                  <th className="py-3 px-4 text-right">Valor Líquido</th>
                  <th className="py-3 px-4">Moeda</th>
                  <th className="py-3 px-4">Regra Tributária / Imposto BR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 bg-slate-900 text-slate-300">
                {processes.map((p) => {
                  const detail = invoiceDetails[p.id] || {
                    processId: p.id,
                    invoiceNumero: `INV-${p.id.split("-")[2]}`,
                    emissao: "10/05",
                    vencimento: "10/06",
                    valor: 1650,
                    moeda: "USD"
                  };

                  return (
                    <tr key={p.id} className="hover:bg-slate-800/40 transition">
                      
                      {/* Process ID */}
                      <td className="py-4 px-4 font-mono font-bold text-white">
                        {p.id}
                      </td>

                      {/* Agente */}
                      <td className="py-4 px-4 font-semibold text-slate-200">
                        {p.agent}
                      </td>

                      {/* Invoice Numero */}
                      <td className="py-4 px-4">
                        <input
                          type="text"
                          value={detail.invoiceNumero}
                          onChange={(e) => handleInvoiceChange(p.id, "invoiceNumero", e.target.value)}
                          className="bg-slate-950 border border-slate-700 rounded py-1 px-3 text-sm font-mono text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 w-44"
                        />
                      </td>

                      {/* Emissao */}
                      <td className="py-4 px-4 text-center">
                        <input
                          type="text"
                          placeholder="DD/MM"
                          value={detail.emissao}
                          onChange={(e) => handleInvoiceChange(p.id, "emissao", e.target.value)}
                          className="bg-slate-950 border border-slate-700 text-center rounded py-1 px-2 text-xs font-mono w-24 text-white"
                        />
                      </td>

                      {/* Vencimento */}
                      <td className="py-4 px-4 text-center">
                        <input
                          type="text"
                          placeholder="DD/MM"
                          value={detail.vencimento}
                          onChange={(e) => handleInvoiceChange(p.id, "vencimento", e.target.value)}
                          className="bg-slate-950 border border-slate-700 text-center rounded py-1 px-2 text-xs font-mono w-24 text-white"
                        />
                      </td>

                      {/* Valor */}
                      <td className="py-4 px-4 text-right">
                        <input
                          type="number"
                          value={detail.valor}
                          onChange={(e) => handleInvoiceChange(p.id, "valor", parseFloat(e.target.value) || 0)}
                          className="bg-slate-950 border border-slate-700 text-right rounded py-1 px-3 text-sm font-mono text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 w-32"
                        />
                      </td>

                      {/* Moeda */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span className="px-2 py-1 bg-slate-800 border border-slate-700 text-white rounded font-mono text-xs font-bold uppercase">
                          {detail.moeda || "USD"}
                        </span>
                      </td>

                      {/* Status / Tax labels */}
                      <td className="py-4 px-4">
                        <span className="text-[10px] text-indigo-400 bg-indigo-950/40 px-2 py-1 rounded border border-indigo-800/40 font-mono flex items-center gap-1.5 w-fit">
                          <TrendingUp className="h-3 w-3" /> Faturamento Agência Livre de ISS
                        </span>
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {/* TAB 5: SEGURO CARGA */}
          {activeTab === "SEGURO" && (
            <table className="w-full text-left text-xs border-collapse min-w-[800px]">
              <thead className="bg-slate-950 text-slate-400 uppercase font-mono tracking-wider font-semibold border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Processo ID</th>
                  <th className="py-3 px-4">Cliente / Segurado</th>
                  <th className="py-3 px-4 text-center">Incoterm do Seguro</th>
                  <th className="py-3 px-4 text-center">Solicitação Averbação (DD/MM)</th>
                  <th className="py-3 px-4 text-center">Averbação Recebida?</th>
                  <th className="py-3 px-4">Validação de Apólice Brasil</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 bg-slate-900 text-slate-300">
                {processes
                  .filter((p) => p.possuiSeguro)
                  .map((p) => {
                    const detail = seguroDetails[p.id] || {
                      processId: p.id,
                      solicitacaoAverbacao: "28/05",
                      averbacaoRecebida: false
                    };

                    return (
                      <tr key={p.id} className="hover:bg-slate-800/40 transition">
                        
                        {/* Process ID */}
                        <td className="py-4 px-4 font-mono font-bold text-white">
                          {p.id}
                        </td>

                        {/* Segurado */}
                        <td className="py-4 px-4 font-semibold text-slate-200">
                          {p.client}
                        </td>

                        {/* Incoterm */}
                        <td className="py-4 px-4 text-center">
                          <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider bg-slate-800 text-slate-300">
                            {p.incoterm}
                          </span>
                        </td>

                        {/* Solicitacao Averbacao date */}
                        <td className="py-4 px-4 text-center">
                          <input
                            type="text"
                            placeholder="DD/MM"
                            value={detail.solicitacaoAverbacao}
                            onChange={(e) => handleSeguroDateChange(p.id, e.target.value)}
                            className="bg-slate-950 border border-slate-700 text-center rounded py-1 px-2 text-xs font-mono w-28 text-white focus:outline-none focus:ring-1 focus:ring-indigo-505"
                          />
                        </td>

                        {/* Averbação recebida checkbox */}
                        <td className="py-4 px-4 text-center border-l border-slate-800">
                          <div className="flex items-center justify-center gap-2">
                            <input
                              type="checkbox"
                              checked={detail.averbacaoRecebida}
                              onChange={(e) => handleSeguroReceivedChange(p.id, e.target.checked)}
                              className="h-4 w-4 accent-indigo-600 rounded border-slate-700 bg-slate-800 cursor-pointer"
                            />
                            <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded leading-none ${
                              detail.averbacaoRecebida 
                                ? "bg-emerald-950 text-emerald-400" 
                                : "bg-amber-950 text-amber-400"
                            }`}>
                              {detail.averbacaoRecebida ? "Sim - Ativo" : "Pendente"}
                            </span>
                          </div>
                        </td>

                        {/* Apolice validations */}
                        <td className="py-4 px-4">
                          {detail.averbacaoRecebida ? (
                            <span className="text-emerald-400 font-semibold text-xs flex items-center gap-1">
                              <Check className="h-4 w-4 text-emerald-400" /> Cobertura Homologada pela Seguradora
                            </span>
                          ) : (
                            <span className="text-amber-500 text-xs flex items-center gap-1">
                              <AlertTriangle className="h-3.5 w-3.5 text-amber-500" /> Requer Averbação Imediata
                            </span>
                          )}
                        </td>

                      </tr>
                    );
                  })}

                {processes.filter((p) => p.possuiSeguro).length === 0 && (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-slate-500 font-mono">
                      Nenhum processo configurado com Seguro. Adicione ou edite um processo e verifique a caixa "Possui Seguro" para ativar a averbação de carga.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

        </div> {/* overflow-x-auto end */}
        </div> {/* Right Spreadsheet Container end */}
      </div> {/* Split Layout Grid end */}

      <ExcelImportModal
        isOpen={isExcelImportModalOpen}
        onClose={() => setIsExcelImportModalOpen(false)}
        processes={processes}
        cctDetails={cctDetails}
        dtaDetails={dtaDetails}
        invoiceDetails={invoiceDetails}
        seguroDetails={seguroDetails}
        onImport={(updatedProcesses, updatedCct, updatedDta, updatedInvoice, updatedSeguro) => {
          onUpdateState(updatedProcesses, updatedCct, updatedDta, updatedInvoice, updatedSeguro);
        }}
      />

      {/* MODAL / BOTTOM SHEET: NOVO PROCESSO DE IMPORTAÇÃO */}
      {isNewModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto text-white shadow-2xl">
            <div className="flex items-center justify-between p-6 border-b border-slate-800">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <Plus className="h-5 w-5 text-indigo-400" /> Cadastrar Processo de Importação
              </h3>
              <button
                onClick={() => setIsNewModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleAddProcess} className="p-6 space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Cliente (Razão Social) *</label>
                  <input
                    type="text"
                    required
                    value={newClient}
                    onChange={(e) => setNewClient(e.target.value)}
                    placeholder="Ex: Alfa Química Ltda"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Fornecedor (Shipper) *</label>
                  <input
                    type="text"
                    required
                    value={newShipper}
                    onChange={(e) => setNewShipper(e.target.value)}
                    placeholder="Ex: Shanghai Machinery Co"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Agente de Cargas</label>
                  <input
                    type="text"
                    value={newAgent}
                    onChange={(e) => setNewAgent(e.target.value)}
                    placeholder="Ex: Asia Shipping"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Armador / Cia Aérea</label>
                  <input
                    type="text"
                    value={newCarrier}
                    onChange={(e) => setNewCarrier(e.target.value)}
                    placeholder="Ex: MSC Cia Marítima"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Navio / Viagem ou Voo</label>
                  <input
                    type="text"
                    value={newVessel}
                    onChange={(e) => setNewVessel(e.target.value)}
                    placeholder="Ex: MSC GENEVA / V.21"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Código Booking / Reserva</label>
                  <input
                    type="text"
                    value={newBooking}
                    onChange={(e) => setNewBooking(e.target.value)}
                    placeholder="Ex: BK-SHG-002"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Modal Principal</label>
                  <div className="flex bg-slate-950 border border-slate-800 rounded-lg p-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setNewModal(ModalType.SEA);
                        setNewOrigin("SZX");
                        setNewDest("SSZ");
                      }}
                      className={`flex-1 py-1.5 rounded-md text-xs font-semibold transition ${
                        newModal === ModalType.SEA ? "bg-indigo-600 text-white" : "text-slate-400"
                      }`}
                    >
                      Marítimo (SEA)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewModal(ModalType.AIR);
                        setNewOrigin("MIA");
                        setNewDest("GRU");
                      }}
                      className={`flex-1 py-1.5 rounded-md text-xs font-semibold transition ${
                        newModal === ModalType.AIR ? "bg-indigo-600 text-white" : "text-slate-400"
                      }`}
                    >
                      Aéreo (AIR)
                    </button>
                  </div>
                </div>

                {/* Origin Location select dropdown with typical labels */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Aeroporto / Porto de Origem (Sigla IATA)</label>
                  <select
                    value={newOrigin}
                    onChange={(e) => setNewOrigin(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-bold"
                  >
                    {IATA_LOCATIONS.filter((l) => l.type === newModal && l.country !== "Brasil").map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.code} - {l.city} ({l.name})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Aeroporto / Porto de Destino (Sigla IATA)</label>
                  <select
                    value={newDest}
                    onChange={(e) => setNewDest(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-bold"
                  >
                    {IATA_LOCATIONS.filter((l) => l.type === newModal && l.country === "Brasil").map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.code} - {l.city} ({l.name})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">MBL / MAWB (Número)</label>
                  <input
                    type="text"
                    value={newMawbMbl}
                    onChange={(e) => setNewMawbMbl(e.target.value)}
                    placeholder="Ex: 045-9204..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-505"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">HBL / HAWB (Número)</label>
                  <input
                    type="text"
                    value={newHawbHbl}
                    onChange={(e) => setNewHawbHbl(e.target.value)}
                    placeholder="Ex: HAWB9201"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-505"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Número do Container</label>
                  <input
                    type="text"
                    disabled={newModal === ModalType.AIR}
                    value={newModal === ModalType.AIR ? "N/A" : newContainer}
                    onChange={(e) => setNewContainer(e.target.value)}
                    placeholder="Ex: MSKU120938-1"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-505 disabled:opacity-40"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Incoterm</label>
                  <select
                    value={newIncoterm}
                    onChange={(e) => setNewIncoterm(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm text-slate-300 focus:outline-none"
                  >
                    <option value="FOB">FOB (Free On Board)</option>
                    <option value="EXW">EXW (Ex Works)</option>
                    <option value="CIF">CIF (Cost Insurance & Freight)</option>
                    <option value="CIP">CIP (Carriage & Insurance Paid To)</option>
                    <option value="FCA">FCA (Free Carrier)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">E.T.D. (DD/MM) *</label>
                  <input
                    type="text"
                    required
                    value={newETD}
                    onChange={(e) => setNewETD(e.target.value)}
                    placeholder="Ex: 05/06"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm text-center font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">E.T.A. (DD/MM) *</label>
                  <input
                    type="text"
                    required
                    value={newETA}
                    onChange={(e) => setNewETA(e.target.value)}
                    placeholder="Ex: 25/06"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm text-center font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5 col-span-full">
                <label className="text-xs font-semibold text-slate-300">Descrição Comercial da Carga</label>
                <textarea
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Ex: Componentes eletrônicos e semicondutores industriais"
                  rows={2}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-505 resize-none"
                />
              </div>

              {/* Subsystems activations (Checkboxes) */}
              <div className="border-t border-slate-800 pt-6 space-y-3">
                <h4 className="text-sm font-semibold tracking-wider text-indigo-400">Ativações Automáticas por Aba</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 bg-slate-950/40 p-4 rounded-xl border border-slate-800">
                  <label className="flex items-start gap-2 max-w-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newCctCheck}
                      onChange={(e) => setNewCctCheck(e.target.checked)}
                      className="h-4 w-4 accent-indigo-600 rounded mt-0.5"
                    />
                    <div>
                      <span className="block text-xs font-bold text-white leading-none">CCT / CE Transmitido</span>
                      <span className="text-[10px] text-slate-400">Inicia como preenchido (verde na planilha)</span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2 max-w-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newDtaCheck}
                      onChange={(e) => setNewDtaCheck(e.target.checked)}
                      className="h-4 w-4 accent-indigo-600 rounded mt-0.5"
                    />
                    <div>
                      <span className="block text-xs font-bold text-white leading-none">Ativar Fluxo DTA</span>
                      <span className="text-[10px] text-slate-400">Gera linha correspondente na aba DTA/Rodo</span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2 max-w-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newRodoCheck}
                      onChange={(e) => setNewRodoCheck(e.target.checked)}
                      className="h-4 w-4 accent-indigo-600 rounded mt-0.5"
                    />
                    <div>
                      <span className="block text-xs font-bold text-white leading-none">Possui Entrega Rodo</span>
                      <span className="text-[10px] text-slate-400">Gera linha correspondente na aba DTA/Rodo</span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2 max-w-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newSeguroCheck}
                      onChange={(e) => setNewSeguroCheck(e.target.checked)}
                      className="h-4 w-4 accent-indigo-600 rounded mt-0.5"
                    />
                    <div>
                      <span className="block text-xs font-bold text-white leading-none">Seguro Contratado</span>
                      <span className="text-[10px] text-slate-400">Gera linha correspondente na aba Seguro</span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Form buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsNewModalOpen(false)}
                  className="bg-slate-800 hover:bg-slate-705 text-slate-200 text-xs font-bold py-2 px-4 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold py-2 px-5 rounded-lg cursor-pointer"
                >
                  Confirmar Cadastro
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* DETAILED EDIT DRAWER / SLIDE OVER */}
      {editingProcess && (
        <div className="fixed inset-y-0 right-0 w-full max-w-lg bg-slate-900 border-l border-slate-800 flex flex-col z-50 text-white shadow-2xl overflow-y-auto">
          <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-950">
            <div>
              <h3 className="text-base font-extrabold text-white">Editar Processo {editingProcess.id}</h3>
              <p className="text-xs text-slate-400 font-mono">Proposta: {editingProcess.proposalId}</p>
            </div>
            <button
              onClick={() => {
                setEditingProcess(null);
                setEditingOriginalId(null);
              }}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <div className="p-6 space-y-5 flex-1 select-text">

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Número do Processo (ID) *</label>
              <input
                type="text"
                required
                value={editingProcess.id}
                onChange={(e) => setEditingProcess({ ...editingProcess, id: e.target.value.toUpperCase().trim() })}
                placeholder="Ex: IMP-2026-0001"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 text-white font-mono font-bold"
              />
            </div>
            
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Cliente (Razão Social)</label>
              <input
                type="text"
                value={editingProcess.client}
                onChange={(e) => setEditingProcess({ ...editingProcess, client: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Fornecedor (Shipper)</label>
              <input
                type="text"
                value={editingProcess.shipper}
                onChange={(e) => setEditingProcess({ ...editingProcess, shipper: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm focus:outline-none text-white font-medium"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Agente Internacional</label>
              <input
                type="text"
                value={editingProcess.agent}
                onChange={(e) => setEditingProcess({ ...editingProcess, agent: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-505"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Armador / Cia de Co-loading</label>
              <input
                type="text"
                value={editingProcess.carrier}
                onChange={(e) => setEditingProcess({ ...editingProcess, carrier: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-505"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Origem IATA</label>
                <input
                  type="text"
                  maxLength={3}
                  value={editingProcess.originIata}
                  onChange={(e) => setEditingProcess({ ...editingProcess, originIata: e.target.value.toUpperCase() })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm font-mono text-center focus:outline-none text-white font-bold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Destino IATA</label>
                <input
                  type="text"
                  maxLength={3}
                  value={editingProcess.destIata}
                  onChange={(e) => setEditingProcess({ ...editingProcess, destIata: e.target.value.toUpperCase() })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm font-mono text-center focus:outline-none text-white font-bold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">E.T.D. (DD/MM)</label>
                <input
                  type="text"
                  value={editingProcess.etd}
                  onChange={(e) => setEditingProcess({ ...editingProcess, etd: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm font-mono text-center text-indigo-400"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">E.T.A. (DD/MM)</label>
                <input
                  type="text"
                  value={editingProcess.eta}
                  onChange={(e) => setEditingProcess({ ...editingProcess, eta: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm font-mono text-center text-teal-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">MBL / MAWB (Número)</label>
                <input
                  type="text"
                  value={editingProcess.mawbMbl}
                  onChange={(e) => setEditingProcess({ ...editingProcess, mawbMbl: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm font-mono text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">HBL / HAWB (Número)</label>
                <input
                  type="text"
                  value={editingProcess.hawbHbl}
                  onChange={(e) => setEditingProcess({ ...editingProcess, hawbHbl: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm font-mono text-white"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Status Operacional</label>
              <select
                value={editingProcess.statusOperacional || "BOOKING"}
                onChange={(e) => setEditingProcess({ ...editingProcess, statusOperacional: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-bold"
              >
                <option value="BOOKING">BOOKING</option>
                <option value="AGUARDANDO SI">AGUARDANDO SI</option>
                <option value="EMBARCADO">EMBARCADO</option>
                <option value="TRANSITO ADUANEIRO">TRANSITO ADUANEIRO</option>
                <option value="DESTINO">DESTINO</option>
                <option value="CARGA NO DESTINO">CARGA NO DESTINO</option>
                <option value="FINALIZADO">FINALIZADO</option>
                <option value="CANCELADO">CANCELADO</option>
                <option value="CANCELADO PELO CLIENTE">CANCELADO PELO CLIENTE</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Navio e Viagem / Voo de Conexão</label>
              <input
                type="text"
                value={editingProcess.vesselVoyage}
                onChange={(e) => setEditingProcess({ ...editingProcess, vesselVoyage: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Descrição Comercial Global</label>
              <textarea
                value={editingProcess.cargoDescription}
                onChange={(e) => setEditingProcess({ ...editingProcess, cargoDescription: e.target.value })}
                rows={2}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm focus:outline-none resize-none"
              />
            </div>

            {/* Checkbox triggers */}
            <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-3">
              <span className="block text-xs font-bold uppercase tracking-wider text-indigo-400">Gatilhos de Vinculação</span>
              
              <label className="flex items-center gap-2 cursor-pointer pb-2 border-b border-slate-800/60">
                <input
                  type="checkbox"
                  checked={editingProcess.cctCeMercante}
                  onChange={(e) => setEditingProcess({ ...editingProcess, cctCeMercante: e.target.checked })}
                  className="h-4 w-4 accent-indigo-650 rounded cursor-pointer"
                />
                <span className="text-xs text-slate-300">CCT Transmitido / CE Mercante Manifestado</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer pb-2 border-b border-slate-800/60">
                <input
                  type="checkbox"
                  checked={editingProcess.possuiDta}
                  onChange={(e) => setEditingProcess({ ...editingProcess, possuiDta: e.target.checked })}
                  className="h-4 w-4 accent-indigo-650 rounded"
                />
                <span className="text-xs text-slate-300">Possui Regime DTA (Subserviço)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer pb-2 border-b border-slate-800/60">
                <input
                  type="checkbox"
                  checked={editingProcess.possuiEntregaRodo}
                  onChange={(e) => setEditingProcess({ ...editingProcess, possuiEntregaRodo: e.target.checked })}
                  className="h-4 w-4 accent-indigo-650 rounded"
                />
                <span className="text-xs text-slate-300">Possui Entrega Rodoviária Local</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingProcess.possuiSeguro}
                  onChange={(e) => setEditingProcess({ ...editingProcess, possuiSeguro: e.target.checked })}
                  className="h-4 w-4 accent-indigo-650 rounded"
                />
                <span className="text-xs text-slate-300">Seguro de Carga Marítima ativo</span>
              </label>
            </div>

          </div>

          <div className="p-6 border-t border-slate-800 bg-slate-950 flex justify-end gap-3.5">
            <button
              onClick={() => {
                setEditingProcess(null);
                setEditingOriginalId(null);
              }}
              className="bg-slate-800 hover:bg-slate-705 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              onClick={() => handleUpdateProcess(editingProcess)}
              className="bg-indigo-600 hover:bg-indigo-505 px-5 py-2 rounded-lg text-xs font-bold text-white shadow-lg cursor-pointer"
            >
              Confirmar Edição
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
