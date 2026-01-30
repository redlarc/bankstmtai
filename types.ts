export interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  category?: string;
}

export interface StatementData {
  bankName?: string;
  accountNumber?: string;
  transactions: Transaction[];
}

export enum AppStatus {
  IDLE = 'IDLE',
  CONVERTING_PDF = 'CONVERTING_PDF',
  EXTRACTING_DATA = 'EXTRACTING_DATA',
  REVIEW = 'REVIEW',
  ERROR = 'ERROR'
}

export interface ProcessingLog {
  message: string;
  timestamp: number;
}
