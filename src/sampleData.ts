import { ModalType, DraftStatus, SpreadsheetState } from "./types";

export const INITIAL_STATE: SpreadsheetState = {
  processes: [
    {
      id: "IMP-2026-0001",
      proposalId: "PROP-8420",
      client: "Inovação Tecnológica Ltda",
      shipper: "Shenzhen Global Components Co.",
      agent: "Asia Shipping Group",
      carrier: "Maersk Brazil",
      modal: ModalType.SEA,
      shippingInstructionsDate: "12/05",
      coletaCarga: true,
      draftStatus: DraftStatus.APROVADO,
      bookingReference: "BK-SHG-98412",
      mawbMbl: "MSK948123019",
      hawbHbl: "HB9402948",
      containerNumber: "MSKU849201-4",
      originIata: "SZX",
      destIata: "SSZ",
      etd: "15/05",
      eta: "04/06",
      cctCeMercante: false,
      possuiDta: true,
      possuiEntregaRodo: true,
      possuiSeguro: true,
      statusOperacional: "EMBARCADO",
      responsible: "Flávio Dutra",
      nextAction: "Monitorar chegada do navio e conferir CCT",
      observations: "Placas Eletrônicas e Microcontroladores",
      vesselVoyage: "MAERSK Ipanema / V.2405",
      incoterm: "FOB"
    },
    {
      id: "IMP-2026-0002",
      proposalId: "PROP-3942",
      client: "Alimentos do Brasil S.A.",
      shipper: "Haddad Food Products Corp",
      agent: "Kuehne + Nagel Limitada",
      carrier: "MSC Shipping",
      modal: ModalType.SEA,
      shippingInstructionsDate: "20/05",
      coletaCarga: true,
      draftStatus: DraftStatus.ENVIADO,
      bookingReference: "MSC-GEN-2049",
      mawbMbl: "MSCUA109842",
      hawbHbl: "HBLGEN1029",
      containerNumber: "TGHU492018-0",
      originIata: "GEN",
      destIata: "RIO",
      etd: "22/05",
      eta: "06/06",
      cctCeMercante: true,
      possuiDta: false,
      possuiEntregaRodo: true,
      possuiSeguro: false,
      statusOperacional: "DESTINO",
      responsible: "Flávio Dutra",
      nextAction: "Liberar no terminal e agendar entrega",
      observations: "Azeite de Oliva e Conservas",
      vesselVoyage: "MSC Geneva / V.84",
      incoterm: "FOB"
    },
    {
      id: "IMP-2026-0003",
      proposalId: "PROP-1084",
      client: "Metalúrgica Força Sul",
      shipper: "Essen GMBH Machinery",
      agent: "DHL Global Forwarding",
      carrier: "Hapag-Lloyd AG",
      modal: ModalType.SEA,
      shippingInstructionsDate: "05/05",
      coletaCarga: true,
      draftStatus: DraftStatus.APROVADO,
      bookingReference: "HL-HAM-11228",
      mawbMbl: "HAPG8491029",
      hawbHbl: "HBLHAM5011",
      containerNumber: "HLXU771029-3",
      originIata: "HAM",
      destIata: "SSZ",
      etd: "10/05",
      eta: "15/06",
      cctCeMercante: false,
      possuiDta: true,
      possuiEntregaRodo: true,
      possuiSeguro: true,
      statusOperacional: "AGUARDANDO SI",
      responsible: "Juliana Santos",
      nextAction: "Cobrar preenchimento das instruções do agente",
      observations: "Moldes Metálicos de Precisão Industrial",
      vesselVoyage: "HAPAG Hamburg / V.12E",
      incoterm: "CIF"
    },
    {
      id: "IMP-2026-0004",
      proposalId: "PROP-9311",
      client: "Farma Core Distribuidora",
      shipper: "Novartis Logistics Europe",
      agent: "DSV Air & Sea",
      carrier: "LATAM Cargo",
      modal: ModalType.AIR,
      shippingInstructionsDate: "28/05",
      coletaCarga: false,
      draftStatus: DraftStatus.NAO_ENVIADO,
      bookingReference: "LA-MIA-00921",
      mawbMbl: "045-9840291-8",
      hawbHbl: "HAWBMIA9401",
      containerNumber: "N/A (AÉREO)",
      originIata: "MIA",
      destIata: "VCP",
      etd: "30/05",
      eta: "02/06",
      cctCeMercante: false,
      possuiDta: false,
      possuiEntregaRodo: true,
      possuiSeguro: true,
      statusOperacional: "BOOKING",
      responsible: "Juliana Santos",
      nextAction: "Confirmar reserva na companhia aérea",
      observations: "Medicamentos e Insumos Térmicos",
      vesselVoyage: "Voo LATAM UC-8410",
      incoterm: "CIP"
    }
  ],
  cctDetails: {
    "IMP-2026-0002": {
      processId: "IMP-2026-0002",
      ceMercanteNumero: "0823091238910",
      lastUpdated: "2026-05-30",
      status: "TRANSMITIDO",
      navio: "MSC Geneva"
    }
  },
  dtaDetails: {
    "IMP-2026-0001": {
      processId: "IMP-2026-0001",
      extratoDesovaFotos: "Recebido",
      envioDocRegistroDta: true,
      extratoDta: false,
      inicioTransito: "22/05",
      conclusaoTransito: "25/05",
      tipo: "DTA + RODOVIARIO"
    },
    "IMP-2026-0003": {
      processId: "IMP-2026-0003",
      extratoDesovaFotos: "Pendente",
      envioDocRegistroDta: false,
      extratoDta: false,
      inicioTransito: "",
      conclusaoTransito: "",
      tipo: "DTA"
    }
  },
  invoiceDetails: {
    "IMP-2026-0001": {
      processId: "IMP-2026-0001",
      invoiceNumero: "INV-2026-881",
      emissao: "14/05",
      vencimento: "14/06",
      valor: 2450.00,
      moeda: "USD"
    },
    "IMP-2026-0002": {
      processId: "IMP-2026-0002",
      invoiceNumero: "INV-MSC-110",
      emissao: "21/05",
      vencimento: "21/06",
      valor: 1850.00,
      moeda: "EUR"
    },
    "IMP-2026-0003": {
      processId: "IMP-2026-0003",
      invoiceNumero: "INV-DEC-9942",
      emissao: "08/05",
      vencimento: "08/06",
      valor: 12400.00,
      moeda: "EUR"
    }
  },
  seguroDetails: {
    "IMP-2026-0001": {
      processId: "IMP-2026-0001",
      solicitacaoAverbacao: "14/05",
      averbacaoRecebida: true
    },
    "IMP-2026-0003": {
      processId: "IMP-2026-0003",
      solicitacaoAverbacao: "11/05",
      averbacaoRecebida: false
    },
    "IMP-2026-0004": {
      processId: "IMP-2026-0004",
      solicitacaoAverbacao: "29/05",
      averbacaoRecebida: true
    }
  },
  documents: [
    {
      id: "DOC-001",
      processId: "IMP-2026-0001",
      tipoDocumento: "Draft MBL",
      nomeArquivo: "draft-mbl-msk-98412.pdf",
      linkArquivo: "#",
      uploadedAt: "14/05/2026",
      uploadedBy: "Flávio Dutra",
      tamanho: "348 KB"
    },
    {
      id: "DOC-002",
      processId: "IMP-2026-0001",
      tipoDocumento: "Fatura Comercial",
      nomeArquivo: "commercial_invoice_szx_br.pdf",
      linkArquivo: "#",
      uploadedAt: "13/05/2026",
      uploadedBy: "Inovação Tecnológica",
      tamanho: "1.2 MB"
    }
  ],
  history: [
    {
      id: "HIS-001",
      processId: "IMP-2026-0001",
      dataHora: "01/06/2026 13:20",
      usuario: "Flávio Dutra",
      campoAlterado: "Status Operacional",
      valorAntigo: "BOOKING",
      valorNovo: "EMBARCADO",
      descricao: "Embarque confirmado e navio saiu na data prevista."
    }
  ]
};
