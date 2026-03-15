export type DocumentStatus = 'pending' | 'processing' | 'ready' | 'failed';

export interface Document {
    id: string;
    userId: string;
    name: string;
    ext: string;
    url: string;
    status: DocumentStatus;
    progress: number;
    createdAt: string;
    updatedAt: string;
}