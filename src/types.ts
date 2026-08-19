/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum ModalType {
  AIR = "AIR",
  SEA = "SEA"
}

export enum DraftStatus {
  NAO_ENVIADO = "Não Enviado",
  ENVIADO = "Enviado",
  APROVADO = "Aprovado"
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "OPERADOR" | "CLIENTE";
  active: boolean;
}

export interface ImpProcess {
  id: string; // "IMP-2026-0001"
  proposalId: string; // Proposta Comercial
  client: string;
  shipper: string;
  agent: string;
  carrier: string; // Armador / Coloader
  modal: ModalType;
  
  // Status Steps
  shippingInstructionsDate: string; // Envio SI
  coletaCarga: boolean; // Coleta / Entrega
  draftStatus: DraftStatus; // Draft MBL/HBL
  bookingReference: string; // Confirmação Reserva
  mawbMbl: string;
  hawbHbl: string;
  containerNumber: string;
  
  // Locations
  originIata: string;
  destIata: string;
  
  // Dates
  etd: string;
  eta: string;
  
  // Transmissions & Flags
  cctCeMercante: boolean; // CCT/CE Transmitido
  possuiDta: boolean;
  possuiEntregaRodo: boolean;
  possuiSeguro: boolean;

  // Additional Audit Fields requested
  statusOperacional: string; // Status Operacional
  responsible: string; // Responsável
  nextAction: string; // Próxima Ação
  observations: string; // Observações
  cargoDescription?: string; // Observações antiga
  vesselVoyage?: string;
  incoterm?: string;
}

// CCT / CE MERCANTE Tab Details
export interface CctCeMercanteDetail {
  processId: string; // Refers to ImpProcess.id
  ceMercanteNumero: string; // Número CCT/CE
  lastUpdated: string;
  status?: "PENDENTE" | "TRANSMITIDO" | "MANIFESTADO" | "NÃO APLICÁVEL";
  navio?: string;
}

// DTA / RODOVIÁRIO Tab Details
export interface DtaRodoDetail {
  processId: string; // Refers to ImpProcess.id
  extratoDesovaFotos: "N/A" | "Pendente" | "Recebido" | "Aprovado" | string; 
  envioDocRegistroDta: boolean; // Envio docs registro DTA
  extratoDta: boolean; // Extrato DTA
  inicioTransito: string; // Date
  conclusaoTransito: string; // Date
  tipo?: "DTA" | "RODOVIARIO" | "DTA + RODOVIARIO" | "N/A";
  observacoes?: string;
}

// INVOICE AG Tab Details
export interface InvoiceAgDetail {
  processId: string; // Refers to ImpProcess.id
  invoiceNumero: string;
  emissao: string;
  vencimento: string;
  moeda: "USD" | "EUR" | "BRL";
  valor: number;
  observacoes?: string;
}

// SEGURO Tab Details
export interface SeguroDetail {
  processId: string; // Refers to ImpProcess.id
  solicitacaoAverbacao: string; // Date
  averbacaoRecebida: boolean; // Checkbox (Averbação Recebida)
  observacoes?: string;
}

// Documentos do Processo Collection Schema
export interface DocumentoProcesso {
  id: string;
  processId: string;
  tipoDocumento: string; // MSL, HSL, Invoice, Packing List, DI, etc.
  nomeArquivo: string;
  linkArquivo: string; // local file static server route
  uploadedAt: string;
  uploadedBy: string;
  tamanho: string;
}

// Historico / Eventos do Processo Schema
export interface HistoricoEvento {
  id: string;
  processId: string;
  dataHora: string;
  usuario: string; // User who changed
  campoAlterado: string;
  valorAntigo: string;
  valorNovo: string;
  descricao: string;
}

// Full State
export interface SpreadsheetState {
  processes: ImpProcess[];
  cctDetails: Record<string, CctCeMercanteDetail>;
  dtaDetails: Record<string, DtaRodoDetail>;
  invoiceDetails: Record<string, InvoiceAgDetail>;
  seguroDetails: Record<string, SeguroDetail>;
  documents: DocumentoProcesso[];
  history: HistoricoEvento[];
}

// Page Tabs
export type ActiveTab = 
  | "DASHBOARD"
  | "IMP_AIR_SEA" 
  | "CCT_CE_MERCANTE" 
  | "DTA_RODO" 
  | "INVOICE_AG" 
  | "SEGURO" 
  | "DOCUMENTOS" 
  | "HISTORICO" 
  | "PROCESSOS_FINALIZADOS" 
  | "CONFIGURACOES"
  | "NOTIFICACOES"
  | "STATUS";

