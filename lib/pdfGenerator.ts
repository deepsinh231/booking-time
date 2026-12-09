import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import type { Booking, BookingItem } from "@prisma/client";
import {
  computeDateWiseBreakdown,
  computeHeadcountFromItems,
  maskPhone,
} from "@/lib/bookingUtils";
import { DANDIYA_STICK_PRICE, FESTIVAL_NAME } from "@/lib/config/festivalConfig";

export type BookingWithItems = Booking & {
  items: BookingItem[];
};

const PASS_TYPE_LABELS: Record<string, string> = {
  DAY_ADULT: "Day Pass (Adult 12+)",
  DAY_CHILD: "Day Pass (Child 5-11)",
  ALL_DAYS_ADULT: "All-Days Pass (Adult 12+)",
  ALL_DAYS_CHILD: "All-Days Pass (Child 5-11)",
  FAMILY_PASS: "Family Pass (2 Adults + 2 Children)",
  UNDER_5: "Kids Under 5 (Free)",
};

const PAYMENT_LABELS: Record<string, string> = {
  ONLINE_MOCK: "Online Payment",
  COUNTER_CASH: "Counter Cash",
  COUNTER_UPI: "Counter UPI",
};

const SOURCE_LABELS: Record<string, string> = {
  ONLINE: "Online",
  TEMPLE_COUNTER: "Temple Counter",
};

export async function generateBookingPdfBuffer(
  booking: BookingWithItems
): Promise<Buffer> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:6541";
  const qrPayload = `${baseUrl}/gate?token=${booking.qrToken}`;
  const qrDataUrl = await QRCode.toDataURL(qrPayload, {
    errorCorrectionLevel: "H",
    margin: 1,
    width: 320,
  });

  const isDandiyaOnly = booking.items.length === 0 && booking.dandiyaCount > 0;

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a5",
  });

  const drawHeader = () => {
    // Deep Navratri Night header + Saffron/Gold accent bar
    doc.setFillColor(27, 10, 46);
    doc.rect(0, 0, 148, 28, "F");
    doc.setFillColor(255, 154, 31);
    doc.rect(0, 28, 148, 2.2, "F");

    doc.setTextColor(255, 209, 102);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.text(FESTIVAL_NAME.toUpperCase(), 12, 10);

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(15);
    doc.text(booking.bookingCode, 12, 18.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.text(
      isDandiyaOnly
        ? "DANDIYA-ONLY ORDER — PRESENT QR TO COLLECT DANDIYA"
        : booking.passDeliveryType === "PHYSICAL_PICKUP"
          ? "PICKUP PASS — REDEEM PHYSICAL CARD AT COUNTER"
          : "DIGITAL E-PASS — PRESENT QR AT ANY ENTRY GATE",
      12,
      24.5
    );
  };

  drawHeader();

  // QR Card frame
  doc.setDrawColor(229, 224, 235);
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(94, 34, 42, 42, 3, 3, "FD");
  doc.addImage(qrDataUrl, "PNG", 96.5, 36.5, 37, 37);

  // Left Metadata
  const generatedTime = new Date(booking.createdAt).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

  doc.setTextColor(120, 113, 108);
  doc.setFontSize(7);
  doc.text("DEVOTEE NAME", 12, 38);
  doc.setTextColor(28, 25, 23);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text(booking.payerName, 12, 42.5);

  doc.setTextColor(120, 113, 108);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.text("MOBILE (MASKED)", 12, 49);
  doc.setTextColor(28, 25, 23);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text(maskPhone(booking.payerPhone), 12, 53.5);

  doc.setTextColor(120, 113, 108);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.text("SOURCE & PAYMENT", 12, 60);
  doc.setTextColor(28, 25, 23);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.2);
  doc.text(
    `${SOURCE_LABELS[booking.source] ?? booking.source} · ${
      PAYMENT_LABELS[booking.paymentMethod] ?? booking.paymentMethod
    }`,
    12,
    64.5
  );

  doc.setTextColor(120, 113, 108);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.text("BOOKED AT", 12, 70.5);
  doc.setTextColor(28, 25, 23);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text(generatedTime, 12, 75);

  if (booking.physicalPassCode) {
    doc.setTextColor(4, 120, 87);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.text(`PHYSICAL PASS: ${booking.physicalPassCode}`, 12, 81);
  }
  if (booking.isDigitalQrRevoked) {
    doc.setTextColor(185, 28, 28);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.text("DIGITAL QR REVOKED — USE PHYSICAL CARD", 12, 85.5);
  }

  // Perforated dashed ticket divider
  let y = 89;
  doc.setDrawColor(214, 211, 209);
  doc.setLineDashPattern([2, 2], 0);
  doc.line(10, y, 138, y);
  doc.setLineDashPattern([], 0);
  y += 6.5;

  const ensureSpace = (needed: number) => {
    if (y + needed > 190) {
      doc.addPage("a5", "portrait");
      drawHeader();
      y = 36;
    }
  };

  // Headcount & Dandiya summary
  const hc = computeHeadcountFromItems(booking.items);
  doc.setTextColor(120, 113, 108);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.text("HEADCOUNT", 12, y);
  doc.text("DANDIYA STICKS", 88, y);
  y += 4.2;

  doc.setTextColor(28, 25, 23);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text(
    isDandiyaOnly
      ? "N/A (Dandiya-Only)"
      : `${hc.adults} Adults · ${hc.children} Kids · ${hc.under5} U5`,
    12,
    y
  );
  doc.text(
    booking.dandiyaCount > 0 ? `${booking.dandiyaCount} pair(s)` : "None",
    88,
    y
  );
  y += 7.5;

  // Pass Breakdown
  doc.setTextColor(127, 29, 29);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("ORDER BREAKDOWN", 12, y);
  y += 5;

  doc.setFontSize(8.2);
  for (const item of booking.items) {
    ensureSpace(12);
    const label = PASS_TYPE_LABELS[item.passType] ?? item.passType;
    const datesSummary =
      item.selectedDates.length >= 9
        ? "All 9 Days"
        : item.selectedDates.join(", ");

    doc.setTextColor(28, 25, 23);
    doc.setFont("helvetica", "bold");
    doc.text(`${item.quantity}x ${label}`, 12, y);
    doc.text(item.subtotal === 0 ? "Free" : `$${item.subtotal}`, 136, y, {
      align: "right",
    });
    y += 3.8;

    doc.setTextColor(120, 113, 108);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.2);
    doc.text(`Dates: ${datesSummary}`, 14, y, { maxWidth: 120 });
    y += 5.2;
    doc.setFontSize(8.2);
  }

  if (booking.dandiyaCount > 0) {
    ensureSpace(8);
    doc.setTextColor(28, 25, 23);
    doc.setFont("helvetica", "bold");
    doc.text(`Dandiya Sticks (${booking.dandiyaCount} pair(s))`, 12, y);
    doc.text(`$${booking.dandiyaCount * DANDIYA_STICK_PRICE}`, 136, y, {
      align: "right",
    });
    y += 6.5;
  }

  // Date-Wise Headcount Summary (when passes exist)
  const dateWise = computeDateWiseBreakdown(booking.items);
  if (dateWise.length > 0) {
    ensureSpace(12);
    doc.setTextColor(127, 29, 29);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.text("DATE-WISE HEADCOUNT", 12, y);
    y += 4.5;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    for (const row of dateWise) {
      ensureSpace(6);
      doc.setTextColor(28, 25, 23);
      doc.text(
        `${row.date}: ${row.adults} Adults, ${row.children} Kids, ${row.under5} U5 (Total ${row.total})`,
        12,
        y
      );
      y += 4.2;
    }
  }

  // Total Paid highlight bar
  ensureSpace(18);
  const footerY = Math.max(y + 3, 178);
  doc.setFillColor(254, 243, 199);
  doc.roundedRect(12, footerY, 124, 14, 3, 3, "F");
  doc.setTextColor(28, 25, 23);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("TOTAL PAID", 18, footerY + 9);
  doc.setTextColor(27, 10, 46);
  doc.setFontSize(13);
  doc.text(`$${booking.totalAmount}`, 130, footerY + 9, { align: "right" });

  const arrayBuffer = doc.output("arraybuffer");
  return Buffer.from(arrayBuffer);
}
