export type ICOConfig = {
  supabaseUrl: string;
  supabaseServiceRoleKey: string;
  polygonRpcUrl: string;
  usdtContractAddress: string;
  b21ContractAddress: string;
  treasuryPrivateKey: string;
  confirmationsRequired: number;
  scanChunkSize: number;
};

export function getICOConfig(): ICOConfig {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const polygonRpcUrl = process.env.POLYGON_RPC_URL;
  const usdtContractAddress = process.env.USDT_CONTRACT_ADDRESS ?? "0xc2132D05D31c914a87C6611C10748AEb04B58e8F";
  const b21ContractAddress = process.env.B21_CONTRACT_ADDRESS ?? "";
  const treasuryPrivateKey = process.env.TREASURY_PRIVATE_KEY ?? "";
  const confirmationsRequired = Number(process.env.ICO_CONFIRMATIONS_REQUIRED ?? 20);
  const scanChunkSize = Number(process.env.ICO_SCAN_CHUNK_SIZE ?? 2000);

  if (!supabaseUrl || !supabaseServiceRoleKey) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  }
  if (!polygonRpcUrl) {
    throw new Error("Missing POLYGON_RPC_URL");
  }
  if (!b21ContractAddress) {
    throw new Error("Missing B21_CONTRACT_ADDRESS");
  }
  if (!treasuryPrivateKey) {
    throw new Error("Missing TREASURY_PRIVATE_KEY");
  }
  if (!Number.isFinite(confirmationsRequired) || confirmationsRequired <= 0) {
    throw new Error("Invalid ICO_CONFIRMATIONS_REQUIRED");
  }
  if (!Number.isFinite(scanChunkSize) || scanChunkSize <= 0) {
    throw new Error("Invalid ICO_SCAN_CHUNK_SIZE");
  }

  return {
    supabaseUrl,
    supabaseServiceRoleKey,
    polygonRpcUrl,
    usdtContractAddress,
    b21ContractAddress,
    treasuryPrivateKey,
    confirmationsRequired,
    scanChunkSize,
  };
}
