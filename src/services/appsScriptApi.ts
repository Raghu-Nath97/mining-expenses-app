type PostResult = { ok: boolean; error?: string; tab?: string };

export type SheetGroup = "GENERAL_EXPENDITURE" | "MATERIAL_DISPATCH" | "PODISPATCH";

const ENDPOINTS: Record<SheetGroup, { url: string; key: string }> = {
  GENERAL_EXPENDITURE: {
    url: "https://script.google.com/macros/s/AKfycbzQDKJWikfQ5gIm_5zoa1HkvkvxD2WXCDiwDOozO6gx9xFjYwgW1gqdrxbo5vI4WytCpA/exec",
    key: "MINING_APP",
  },
  MATERIAL_DISPATCH: {
    url: "https://script.google.com/macros/s/AKfycbw0WvVnI-3tjE3d8iH_IV5j9ra20tLNbUguFmTc-kNrnPrp-j9imSziNQEEnVGIFqD0/exec",
    key: "MINING_APP",
  },
  PODISPATCH: {
    url: "https://script.google.com/macros/s/AKfycbzVS81xcmDjfRNAjT-b_Kq7lC38pNelfct7rY9L6_0Q-GU3PuhlpKAME7_FWt8LOAqn/exec",
    key: "MINING_APP",
  },
};

// ---------------------
// POST (append row)
// ---------------------
export async function appendToSheet(
  group: SheetGroup,
  tab: string,
  data: Record<string, any>
): Promise<PostResult & { raw?: string }> {
  const { url, key } = ENDPOINTS[group];
  const fullUrl = `${url}?key=${encodeURIComponent(key)}`;

  const body = JSON.stringify({ tab, data });

  try {
    // ✅ Web: avoid CORS/preflight (Apps Script can't answer OPTIONS)
    if (typeof window !== "undefined") {
      await fetch(fullUrl, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body,
      });
      return { ok: true, tab };
    }

    // ✅ Native (Android/iOS): normal JSON works fine
    const res = await fetch(fullUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });

    const text = await res.text();

    let jsonResp: any;
    try {
      jsonResp = JSON.parse(text);
    } catch {
      return { ok: false, error: "Server returned non-JSON", raw: text.slice(0, 400) };
    }

    if (!res.ok) return { ok: false, error: jsonResp?.error || `HTTP ${res.status}` };
    return jsonResp as PostResult;
  } catch (err: any) {
    return { ok: false, error: String(err?.message || err) };
  }
}

// ---------------------
// ITEMEXPREPORT (GET)
// ---------------------
export type ItemExpReport = {
  ok: boolean;
  error?: string;
  reasons: string[];
  months: string[];
  allTime: Record<string, number>;
  monthRows: Array<Record<string, any>>;
};

export async function getItemExpReport(): Promise<ItemExpReport & { raw?: string }> {
  const { url, key } = ENDPOINTS.GENERAL_EXPENDITURE;
  const fullUrl = `${url}?key=${encodeURIComponent(key)}&action=itemexp_report`;

  try {
    const res = await fetch(fullUrl);
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      return { ok: false, error: "Non-JSON response", raw: text.slice(0, 400), reasons: [], months: [], allTime: {}, monthRows: [] };
    }
  } catch (e: any) {
    return { ok: false, error: String(e?.message || e), reasons: [], months: [], allTime: {}, monthRows: [] };
  }
}

export type MembersReport = {
  ok: boolean;
  error?: string;
  members: string[];
  months: string[];
  allTime: Record<string, number>;
  monthRows: Array<Record<string, any>>;
};

export async function getMembersReport(): Promise<MembersReport & { raw?: string }> {
  const { url, key } = ENDPOINTS.GENERAL_EXPENDITURE;
  const fullUrl = `${url}?key=${encodeURIComponent(key)}&action=members_report`;

  try {
    const res = await fetch(fullUrl);
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      return { ok: false, error: "Non-JSON response", raw: text.slice(0, 400), members: [], months: [], allTime: {}, monthRows: [] };
    }
  } catch (e: any) {
    return { ok: false, error: String(e?.message || e), members: [], months: [], allTime: {}, monthRows: [] };
  }
}

// ---------------------
// OBL-ABT (GET)
// ---------------------
export type OblAbtSummary = {
  trips: number;
  suppliedTon: number;
  permitsTon: number;
  grossTotal: number;
  received: number;
  netBalance: number;
};

export type OblAbtBuyerRow = {
  buyerName: string;
  trips: number;
  suppliedTon: number;
  permitsTon: number;
  total: number;
  gst: number;
  gross: number;
  received: number;
  balance: number;
  net: number;
  badge?: "Advance" | "Due";
};

export type OblAbtReport = {
  ok: boolean;
  error?: string;
  months: string[];
  allTime: { summary: OblAbtSummary; buyers: OblAbtBuyerRow[] };
  monthWise: Record<string, { summary: OblAbtSummary; buyers: OblAbtBuyerRow[] }>;
};

const emptySummary: OblAbtSummary = {
  trips: 0,
  suppliedTon: 0,
  permitsTon: 0,
  grossTotal: 0,
  received: 0,
  netBalance: 0,
};

const emptyReport = (error?: string): OblAbtReport => ({
  ok: false,
  error,
  months: [],
  allTime: { summary: { ...emptySummary }, buyers: [] },
  monthWise: {},
});

export async function getOblAbtReport(): Promise<OblAbtReport & { raw?: string }> {
  const { url, key } = ENDPOINTS.PODISPATCH;
  const fullUrl = `${url}?key=${encodeURIComponent(key)}&action=obl_abt_report`;

  try {
    const res = await fetch(fullUrl, { method: "GET" });
    const text = await res.text();

    let jsonResp: any;
    try {
      jsonResp = JSON.parse(text);
    } catch {
      return { ...emptyReport("Server returned non-JSON."), raw: text.slice(0, 400) };
    }

    if (!res.ok) {
      return { ...emptyReport(jsonResp?.error || `HTTP ${res.status}`), ...jsonResp };
    }

    return jsonResp as OblAbtReport;
  } catch (err: any) {
    return emptyReport(String(err?.message || err));
  }
}
export const fetchOblAbtReport = getOblAbtReport;

// ---------------------
// OBLAPURAM BUYERS & EXPORT
// ---------------------
export type OblapuramBuyerList = { ok: boolean; error?: string; buyers: string[] };

export type OblapuramExportRow = {
  taxInvoiceNumber: string;
  date: string;
  toWhom: string;
  transitPermitTon: number;
  dispatchQtyTon: number;
  totalCost: number;
  igst: number;
  gross: number;
  paymentReceivedAmount?: number;
  balance?: number;
  netBalance?: number;
};

export type OblapuramExportResponse = { ok: boolean; error?: string; rows: OblapuramExportRow[] };

export async function getOblapuramBuyers(): Promise<OblapuramBuyerList> {
  const { url, key } = ENDPOINTS.PODISPATCH;
  const fullUrl = `${url}?key=${encodeURIComponent(key)}&action=oblapuram_buyers`;
  const res = await fetch(fullUrl);
  return res.json();
}

export async function getOblapuramExport(params: {
  from: string;
  to: string;
  buyers?: string[];
  cols?: string[];
}): Promise<OblapuramExportResponse> {
  const { url, key } = ENDPOINTS.PODISPATCH;

  const q = new URLSearchParams();
  q.set("key", key);
  q.set("action", "oblapuram_export");
  q.set("from", params.from);
  q.set("to", params.to);

  if (params.buyers && params.buyers.length > 0) q.set("buyers", params.buyers.join(","));
  else q.set("buyers", "ALL");

  if (params.cols && params.cols.length > 0) q.set("cols", params.cols.join(","));

  const fullUrl = `${url}?${q.toString()}`;
  const res = await fetch(fullUrl);
  return res.json();
}

// ---------------------
// ✅ PENDING FLOW (OBL_PENDING)
// ---------------------
export type OblPendingItem = {
  pendingId: string;
  createdAt: string;
  date: string;
  stationeryNumber: string;
  taxInvoiceNumber: string;
  vehicleNumber: string;

  transitPermitTon?: string;
  dispatchQtyTon?: string;
  costPerTon?: string;
  advanceTransport?: string;
  toWhom?: string;
  permitGenerated?: string;
};

export type OblPendingListResponse = { ok: boolean; error?: string; items: OblPendingItem[] };
export type OblPendingCreateResponse = { ok: boolean; error?: string; pendingId?: string };
export type OblPendingFinalizeResponse = { ok: boolean; error?: string; finalized?: boolean };

async function postPODispatchAction(body: Record<string, any>) {
  const { url, key } = ENDPOINTS.PODISPATCH;
  const fullUrl = `${url}?key=${encodeURIComponent(key)}`;
  const res = await fetch(fullUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json();
}

export async function getOblPendingList(): Promise<OblPendingListResponse> {
  const { url, key } = ENDPOINTS.PODISPATCH;
  const fullUrl = `${url}?key=${encodeURIComponent(key)}&action=pending_list`;
  const res = await fetch(fullUrl);
  return res.json();
}

export async function createOblPending(data: Record<string, any>): Promise<OblPendingCreateResponse> {
  return postPODispatchAction({ action: "pending_create", data });
}

export async function finalizeOblPending(pendingId: string, data: Record<string, any>): Promise<OblPendingFinalizeResponse> {
  return postPODispatchAction({ action: "pending_finalize", pendingId, data });
}

// ---------------------
// ✅ BANK_PENDING (IMPORT FLOW) - SVI + SVF
// ---------------------
export type BankPendingItem = {
  pendingId: string;
  createdAt: string;
  status: "PENDING" | "FINALIZED";
  date: string;
  narration: string;
  withdrawal: string;
  deposit: string;
  remarks: string;
  forReason: string;
  sourceFile?: string;
  rowIndex?: string | number;
};

export type BankPendingListResponse = { ok: boolean; error?: string; items: BankPendingItem[] };
export type BankPendingCreateBulkResponse = { ok: boolean; error?: string; created?: number };
export type BankPendingFinalizeBulkResponse = { ok: boolean; error?: string; finalized?: number };

export async function getBankPendingListSVI(): Promise<BankPendingListResponse> {
  const { url, key } = ENDPOINTS.GENERAL_EXPENDITURE;
  const fullUrl = `${url}?key=${encodeURIComponent(key)}&action=bank_pending_list_svi`;
  const res = await fetch(fullUrl);
  return res.json();
}

export async function getBankPendingListSVF(): Promise<BankPendingListResponse> {
  const { url, key } = ENDPOINTS.GENERAL_EXPENDITURE;
  const fullUrl = `${url}?key=${encodeURIComponent(key)}&action=bank_pending_list_svf`;
  const res = await fetch(fullUrl);
  return res.json();
}

export async function bankPendingCreateBulkSVI(params: {
  rows: Array<{ date: string; narration: string; withdrawal: string; deposit: string }>;
  sourceFile?: string;
}): Promise<BankPendingCreateBulkResponse> {
  const { url, key } = ENDPOINTS.GENERAL_EXPENDITURE;
  const fullUrl = `${url}?key=${encodeURIComponent(key)}`;

  const res = await fetch(fullUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "bank_pending_create_bulk_svi",
      rows: params.rows,
      sourceFile: params.sourceFile || "",
    }),
  });

  return res.json();
}

export async function bankPendingCreateBulkSVF(params: {
  rows: Array<{ date: string; narration: string; withdrawal: string; deposit: string }>;
  sourceFile?: string;
}): Promise<BankPendingCreateBulkResponse> {
  const { url, key } = ENDPOINTS.GENERAL_EXPENDITURE;
  const fullUrl = `${url}?key=${encodeURIComponent(key)}`;

  const res = await fetch(fullUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "bank_pending_create_bulk_svf",
      rows: params.rows,
      sourceFile: params.sourceFile || "",
    }),
  });

  return res.json();
}

export async function bankPendingFinalizeBulkSVI(params: {
  items: Array<{ pendingId: string; remarks: string; forReason: string }>;
}): Promise<BankPendingFinalizeBulkResponse> {
  const { url, key } = ENDPOINTS.GENERAL_EXPENDITURE;
  const fullUrl = `${url}?key=${encodeURIComponent(key)}`;

  const res = await fetch(fullUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "bank_pending_finalize_bulk_svi",
      items: params.items,
    }),
  });

  return res.json();
}

export async function bankPendingFinalizeBulkSVF(params: {
  items: Array<{ pendingId: string; remarks: string; forReason: string }>;
}): Promise<BankPendingFinalizeBulkResponse> {
  const { url, key } = ENDPOINTS.GENERAL_EXPENDITURE;
  const fullUrl = `${url}?key=${encodeURIComponent(key)}`;

  const res = await fetch(fullUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "bank_pending_finalize_bulk_svf",
      items: params.items,
    }),
  });

  return res.json();
}
