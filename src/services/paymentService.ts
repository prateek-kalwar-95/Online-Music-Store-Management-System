import { supabase } from '@/lib/supabase';

export interface ProcessPaymentRequest {
  order_id: string;
  payment_method: string;
  outcome: 'SUCCESS' | 'FAILED';
}

export interface ProcessPaymentResult {
  payment_id: string;
  order_id: string;
  amount: number;
  payment_status: 'SUCCESS' | 'FAILED';
  order_status: string;
  transaction_reference: string;
}

export async function processSimulatedPayment(
  payload: ProcessPaymentRequest
): Promise<ProcessPaymentResult> {
  const { data, error } = await supabase.functions.invoke('process-payment', {
    body: payload,
  });

  if (error) {
    throw new Error(error.message || 'Payment gateway request failed');
  }

  if (!data?.success) {
    throw new Error(data?.error || 'Payment processing failed');
  }

  return data.data as ProcessPaymentResult;
}
