import type { Metadata } from "next";
import { OrderTracker } from "@/components/OrderTracker";

export const metadata: Metadata = {
  title: "Tu pedido · La Rosinelda",
  referrer: "no-referrer",
};

export default function PedidoPage() {
  return <OrderTracker />;
}
