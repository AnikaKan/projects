import type { PaymentStatus } from "./types";

export type CustomerStatusPresentation = {
  title: string;
  description: string;
  tone: "success" | "danger" | "warning";
} | null;

export function customerStatusFor(status?: PaymentStatus): CustomerStatusPresentation {
  switch (status) {
    case "PROCESSING":
      return { title: "Payment processing", description: "Please wait. We are checking this payment.", tone: "warning" };
    case "SUCCEEDED":
      return { title: "Payment confirmed", description: "Your simulated order is complete. You cannot be charged again.", tone: "success" };
    case "FAILED":
      return { title: "Payment not completed", description: "No charge was made. It is safe to try again.", tone: "danger" };
    case "UNKNOWN":
      return { title: "Confirmation pending", description: "Do not pay again yet. We need to check the first payment.", tone: "warning" };
    default:
      return null;
  }
}
