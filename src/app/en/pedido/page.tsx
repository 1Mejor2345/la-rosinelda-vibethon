import type { Metadata } from "next";
import { OrderTracker } from "@/components/OrderTracker";

export const metadata: Metadata = {
  title: "Your order · La Rosinelda",
  referrer: "no-referrer",
};

export default function OrderPage() {
  return <OrderTracker english />;
}
