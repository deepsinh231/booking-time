import nodemailer from "nodemailer";
import {
  computeDateWiseBreakdown,
  computeHeadcountFromItems,
  maskPhone,
} from "@/lib/bookingUtils";
import { API_MESSAGES, ERROR_CODES } from "@/lib/config/apiConfig";
import { DANDIYA_STICK_PRICE, FESTIVAL_NAME } from "@/lib/config/festivalConfig";
import { AppError } from "@/lib/core/appError";
import type { BookingWithItems } from "@/lib/pdfGenerator";

const PASS_TYPE_LABELS: Record<string, string> = {
  DAY_ADULT: "Day Pass (Adult 12+)",
  DAY_CHILD: "Day Pass (Child 5-11)",
  ALL_DAYS_ADULT: "All-Days Pass (Adult 12+)",
  ALL_DAYS_CHILD: "All-Days Pass (Child 5-11)",
  FAMILY_PASS: "Family Pass (2 Adults + 2 Children)",
  UNDER_5: "Kids Under 5 (Free)",
};

const SOURCE_LABELS: Record<string, string> = {
  ONLINE: "Online Booking",
  TEMPLE_COUNTER: "Temple Counter POS",
};

const PAYMENT_LABELS: Record<string, string> = {
  ONLINE_MOCK: "Online Payment",
  COUNTER_CASH: "Counter Cash",
  COUNTER_UPI: "Counter UPI",
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function createSmtpTransporter() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || "587");
  const secure = process.env.SMTP_SECURE === "true";
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    throw AppError.internal(
      "SMTP email configuration is incomplete on the server.",
      ERROR_CODES.MAIL_SEND_FAILED,
      true
    );
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });
}

function buildBookingEmailHtml(booking: BookingWithItems): string {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const passUrl = `${baseUrl}/booking/${encodeURIComponent(booking.bookingCode)}`;
  const isDandiyaOnly = booking.items.length === 0 && booking.dandiyaCount > 0;
  const hc = computeHeadcountFromItems(booking.items);
  const dateWise = computeDateWiseBreakdown(booking.items);
  const bookedAt = new Date(booking.createdAt).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

  const statusText = booking.isDigitalQrRevoked
    ? `Digital QR Revoked — Physical Pass Issued (${escapeHtml(booking.physicalPassCode ?? "Card")})`
    : isDandiyaOnly
      ? "Dandiya-Only Order Confirmed (No Entry Pass)"
      : booking.passDeliveryType === "PHYSICAL_PICKUP"
        ? "Pickup Pass Ready — Collect Physical Card at Temple Counter"
        : "Digital E-Pass Confirmed — Present Attached QR at Any Gate";

  const itemRowsHtml = booking.items
    .map((item) => {
      const label = PASS_TYPE_LABELS[item.passType] ?? item.passType;
      const datesText =
        item.selectedDates.length >= 9
          ? "All 9 Days"
          : item.selectedDates.join(", ");
      return `
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #ece7f2;">
            <div style="font-weight:700;color:#1b0a2e;font-size:13px;">${item.quantity} &times; ${escapeHtml(label)}</div>
            <div style="font-size:11px;color:#6b6476;margin-top:2px;">Valid: ${escapeHtml(datesText)}</div>
          </td>
          <td style="padding:10px 0;border-bottom:1px solid #ece7f2;text-align:right;font-weight:700;color:#1b0a2e;font-size:13px;">
            ${item.subtotal === 0 ? "Free" : `$${item.subtotal}`}
          </td>
        </tr>
      `;
    })
    .join("");

  const dandiyaRowHtml =
    booking.dandiyaCount > 0
      ? `
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #ece7f2;">
            <div style="font-weight:700;color:#1b0a2e;font-size:13px;">Dandiya Sticks (${booking.dandiyaCount} pair${booking.dandiyaCount > 1 ? "s" : ""})</div>
            <div style="font-size:11px;color:#6b6476;margin-top:2px;">Collect at temple gate or counter</div>
          </td>
          <td style="padding:10px 0;border-bottom:1px solid #ece7f2;text-align:right;font-weight:700;color:#1b0a2e;font-size:13px;">
            $${booking.dandiyaCount * DANDIYA_STICK_PRICE}
          </td>
        </tr>
      `
      : "";

  const dateWiseHtml =
    dateWise.length > 0
      ? `
        <div style="margin-top:18px;background:#faf7fd;border:1px solid #e9e2f2;border-radius:12px;padding:14px;">
          <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#6b6476;margin-bottom:8px;">Date-Wise Headcount</div>
          ${dateWise
            .map(
              (row) => `
              <div style="font-size:12px;color:#1b0a2e;padding:4px 0;">
                <strong>${escapeHtml(row.date)}</strong>: ${row.adults} Adults, ${row.children} Kids (5-11), ${row.under5} U5 (Total ${row.total})
              </div>
            `
            )
            .join("")}
        </div>
      `
      : "";

  return `
    <div style="margin:0;padding:24px 12px;background-color:#12061f;font-family:Arial,Helvetica,sans-serif;">
      <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:18px;overflow:hidden;box-shadow:0 16px 40px rgba(0,0,0,0.35);">
        <div style="background:linear-gradient(135deg,#1b0a2e 0%,#3a0b2c 100%);padding:24px;text-align:center;border-bottom:4px solid #ff9a1f;">
          <div style="font-size:11px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;color:#ffd166;">
            ${escapeHtml(FESTIVAL_NAME)}
          </div>
          <div style="margin-top:8px;font-family:monospace;font-size:26px;font-weight:900;letter-spacing:0.08em;color:#ffffff;">
            ${escapeHtml(booking.bookingCode)}
          </div>
          <div style="margin-top:10px;display:inline-block;background:rgba(255,209,102,0.16);border:1px solid rgba(255,209,102,0.4);border-radius:999px;padding:5px 14px;font-size:11px;font-weight:700;color:#ffe29a;">
            ${statusText}
          </div>
        </div>

        <div style="padding:24px;">
          <p style="margin:0 0 16px 0;font-size:14px;color:#1b0a2e;">
            Namaste <strong>${escapeHtml(booking.payerName)}</strong>, your booking is confirmed. Your official QR pass PDF is attached to this email.
          </p>

          <table role="presentation" style="width:100%;border-collapse:collapse;background:#faf7fd;border:1px solid #e9e2f2;border-radius:12px;">
            <tr>
              <td style="padding:10px 14px;font-size:12px;color:#6b6476;">Mobile (Masked)</td>
              <td style="padding:10px 14px;font-size:12px;font-weight:700;color:#1b0a2e;text-align:right;font-family:monospace;">${escapeHtml(maskPhone(booking.payerPhone))}</td>
            </tr>
            <tr>
              <td style="padding:10px 14px;font-size:12px;color:#6b6476;border-top:1px solid #ece7f2;">Booking Source</td>
              <td style="padding:10px 14px;font-size:12px;font-weight:700;color:#1b0a2e;text-align:right;border-top:1px solid #ece7f2;">${escapeHtml(SOURCE_LABELS[booking.source] ?? booking.source)}</td>
            </tr>
            <tr>
              <td style="padding:10px 14px;font-size:12px;color:#6b6476;border-top:1px solid #ece7f2;">Payment Method</td>
              <td style="padding:10px 14px;font-size:12px;font-weight:700;color:#1b0a2e;text-align:right;border-top:1px solid #ece7f2;">${escapeHtml(PAYMENT_LABELS[booking.paymentMethod] ?? booking.paymentMethod)}</td>
            </tr>
            <tr>
              <td style="padding:10px 14px;font-size:12px;color:#6b6476;border-top:1px solid #ece7f2;">Headcount</td>
              <td style="padding:10px 14px;font-size:12px;font-weight:700;color:#1b0a2e;text-align:right;border-top:1px solid #ece7f2;">
                ${isDandiyaOnly ? "N/A (Dandiya-Only)" : `${hc.adults} Adults &middot; ${hc.children} Kids &middot; ${hc.under5} U5`}
              </td>
            </tr>
            <tr>
              <td style="padding:10px 14px;font-size:12px;color:#6b6476;border-top:1px solid #ece7f2;">Booked At</td>
              <td style="padding:10px 14px;font-size:12px;font-weight:700;color:#1b0a2e;text-align:right;border-top:1px solid #ece7f2;">${escapeHtml(bookedAt)}</td>
            </tr>
          </table>

          <div style="margin-top:18px;">
            <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#6b6476;margin-bottom:6px;">Order Breakdown</div>
            <table role="presentation" style="width:100%;border-collapse:collapse;">
              ${itemRowsHtml}
              ${dandiyaRowHtml}
            </table>
          </div>

          ${dateWiseHtml}

          <div style="margin-top:18px;background:#fef3c7;border-radius:12px;padding:14px 16px;display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:12px;font-weight:700;color:#78350f;">TOTAL PAID</span>
            <span style="font-size:20px;font-weight:900;color:#1b0a2e;margin-left:auto;">$${booking.totalAmount}</span>
          </div>

          <div style="margin-top:22px;text-align:center;">
            <a href="${passUrl}" style="display:inline-block;background:#ff9a1f;color:#12061f;text-decoration:none;font-weight:800;font-size:13px;padding:12px 24px;border-radius:12px;">
              View Digital Pass &amp; QR
            </a>
          </div>
        </div>
      </div>
    </div>
  `;
}

export async function sendBookingPassEmail(params: {
  to: string;
  booking: BookingWithItems;
  pdfBuffer: Buffer;
}): Promise<void> {
  const from =
    process.env.SMTP_FROM ||
    `${FESTIVAL_NAME} <${process.env.SMTP_USER || "noreply@templegarba.org"}>`;

  try {
    const transporter = createSmtpTransporter();
    await transporter.sendMail({
      from,
      to: params.to,
      subject: `${FESTIVAL_NAME} — Your Garba Pass (${params.booking.bookingCode})`,
      text: `Namaste ${params.booking.payerName},\n\nYour booking (${params.booking.bookingCode}) for ${FESTIVAL_NAME} is confirmed.\nTotal Paid: $${params.booking.totalAmount}\nYour official QR pass is attached as a PDF.`,
      html: buildBookingEmailHtml(params.booking),
      attachments: [
        {
          filename: `${params.booking.bookingCode}.pdf`,
          content: params.pdfBuffer,
          contentType: "application/pdf",
        },
      ],
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw AppError.internal(
      API_MESSAGES.MAIL_SEND_FAILED,
      ERROR_CODES.MAIL_SEND_FAILED,
      true
    );
  }
}
