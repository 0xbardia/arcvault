declare namespace NodeJS {
  interface ProcessEnv {
    readonly NEXT_PUBLIC_APP_NAME?: string;
    readonly NEXT_PUBLIC_APP_URL?: string;
    readonly NEXT_PUBLIC_ARC_CHAIN_ID?: string;
    readonly NEXT_PUBLIC_ARC_CHAIN_NAME?: string;
    readonly NEXT_PUBLIC_ARC_RPC_URL?: string;
    readonly NEXT_PUBLIC_ARC_EXPLORER_URL?: string;
    readonly NEXT_PUBLIC_ARC_NATIVE_CURRENCY_NAME?: string;
    readonly NEXT_PUBLIC_ARC_NATIVE_CURRENCY_SYMBOL?: string;
    readonly NEXT_PUBLIC_ARC_NATIVE_CURRENCY_DECIMALS?: string;
    readonly NEXT_PUBLIC_ARC_USDC_ADDRESS?: string;
    readonly NEXT_PUBLIC_ARCVAULT_CONTRACT_ADDRESS?: string;
  }
}
