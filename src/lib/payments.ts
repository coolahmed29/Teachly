/** Payment gateway interface. Faysal is a stub until Phase 2. */
import { AppError } from "@/lib/api/errors";
import { errors } from "@/lib/messages";
import { getEnv } from "@/lib/env";

export type CheckoutInput = {
  orderId: string;
  amountCents: number;
  currency: string;
  returnUrl: string;
};

export type CheckoutSession = { redirectUrl: string; sessionId: string };
export type PaymentStatus = "PAID" | "FAILED" | "PENDING";
export type PaymentNotice = { orderId: string; status: PaymentStatus; gatewayRef: string };

export interface PaymentGateway {
  createCheckout: (input: CheckoutInput) => Promise<CheckoutSession>;
  verifyNotification: (req: Request) => Promise<PaymentNotice>;
  getStatus: (sessionId: string) => Promise<PaymentStatus>;
  refund: (input: { sessionId: string; amountCents: number }) => Promise<{ refundId: string }>;
}

function notConfigured(): never {
  throw new AppError("PAYMENT_NOT_CONFIGURED", errors.PAYMENT_NOT_CONFIGURED);
}

export class FaysalAdapter implements PaymentGateway {
  async createCheckout(input: CheckoutInput): Promise<CheckoutSession> {
    void input;
    return notConfigured();
  }
  async verifyNotification(req: Request): Promise<PaymentNotice> {
    void req;
    return notConfigured();
  }
  async getStatus(sessionId: string): Promise<PaymentStatus> {
    void sessionId;
    return notConfigured();
  }
  async refund(input: { sessionId: string; amountCents: number }): Promise<{ refundId: string }> {
    void input;
    return notConfigured();
  }
}

export class FakeGateway implements PaymentGateway {
  async createCheckout(input: CheckoutInput): Promise<CheckoutSession> {
    const sessionId = `fake_${input.orderId}`;
    const join = input.returnUrl.includes("?") ? "&" : "?";
    return { sessionId, redirectUrl: `${input.returnUrl}${join}session=${sessionId}` };
  }

  async verifyNotification(req: Request): Promise<PaymentNotice> {
    const body = (await req.json()) as Partial<PaymentNotice>;
    return {
      orderId: String(body.orderId ?? ""),
      status: body.status ?? "PENDING",
      gatewayRef: String(body.gatewayRef ?? "fake"),
    };
  }

  async getStatus(sessionId: string): Promise<PaymentStatus> {
    return sessionId.startsWith("fake_") ? "PAID" : "PENDING";
  }

  async refund(input: { sessionId: string; amountCents: number }) {
    return { refundId: `refund_${input.sessionId}_${input.amountCents}` };
  }
}

export function getPaymentGateway(): PaymentGateway {
  return getEnv().PAYMENT_PROVIDER === "faysal" ? new FaysalAdapter() : new FakeGateway();
}
