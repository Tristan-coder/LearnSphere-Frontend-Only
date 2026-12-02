import { jsPDF } from "jspdf";
import type { Certificate } from "../../domain/types";
export function downloadCertificate(cert: Certificate) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const mid = 148.5;
  doc.setFillColor(249, 247, 255);
  doc.rect(0, 0, 297, 210, "F");
  doc.setDrawColor(79, 70, 229);
  doc.setLineWidth(0.8);
  doc.roundedRect(10, 10, 277, 190, 5, 5, "S");
  doc.setFont("helvetica", "bold");
  doc.setTextColor(79, 70, 229);
  doc.setFontSize(13);
  doc.text("LEARNSPHERE  /  DEMONSTRATION CREDENTIAL", mid, 31, {
    align: "center",
  });
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(35);
  doc.text("Certificate of Completion", mid, 58, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(13);
  doc.text("This demonstration award recognizes", mid, 72, { align: "center" });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(27);
  doc.text(cert.student, mid, 91, { align: "center", maxWidth: 238 });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(13);
  doc.text("for completing", mid, 108, { align: "center" });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(21);
  doc.text(cert.course, mid, 125, { align: "center", maxWidth: 230 });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);
  doc.text(cert.instructor + "  |  " + cert.academy, mid, 155, {
    align: "center",
    maxWidth: 240,
  });
  doc.setFontSize(11);
  doc.text(
    "Completed: " + cert.at.slice(0, 10) + "  |  Reference: " + cert.id,
    mid,
    170,
    { align: "center" },
  );
  doc.setTextColor(94, 76, 165);
  doc.text(
    "Browser-generated demo only. This is not a verified educational credential.",
    mid,
    184,
    { align: "center" },
  );
  doc.save(cert.id + ".pdf");
}
