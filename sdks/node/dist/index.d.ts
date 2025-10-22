export type SdkOptions = {
    baseUrl?: string;
    apiKey: string;
    service: string;
    transport?: 'http' | 'ws';
};
export type IngestPayload = {
    apiKey: string;
    service: string;
    endpoint: string;
    method?: string;
    timestamp: number;
    latencyMs: number;
    statusCode: number;
    success: boolean;
    errorMessage?: string;
};
export declare class ApiMonClient {
    private baseUrl;
    private apiKey;
    private service;
    constructor(opts: SdkOptions);
    send(event: Omit<IngestPayload, 'apiKey' | 'service' | 'timestamp'> & {
        timestamp?: number;
    }): Promise<void>;
}
export declare function expressMiddleware(opts: SdkOptions): (req: any, res: any, next: any) => void;
