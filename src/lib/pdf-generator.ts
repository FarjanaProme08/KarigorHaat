import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import QRCode from "qrcode";

interface ArtisanData {
    id: string;
    name: string;
}

export async function generateArtisanIdCard(artisan: ArtisanData) {
    // A simplified ID card function
    const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: [54, 86], // CR80 standard
    });

    // Background
    doc.setFillColor(238, 242, 255); // Light indigo
    doc.rect(0, 0, 54, 86, "F");

    // Header
    doc.setFillColor(79, 70, 229); // Indigo 600
    doc.rect(0, 0, 54, 15, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    // Add custom font later if needed, for now standard
    doc.text("Artisan ID Card", 27, 10, { align: "center" });

    // Photo Placeholder
    doc.setDrawColor(204, 251, 241);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(14.5, 20, 25, 25, 2, 2, "FD");

    doc.setTextColor(150);
    doc.setFontSize(8);
    doc.text("Photo", 27, 33, { align: "center" });

    // Name
    doc.setTextColor(30);
    doc.setFontSize(12);
    doc.text(artisan.name, 27, 52, { align: "center" });

    // ID
    doc.setFontSize(8);
    doc.text("Artisan ID:", 27, 58, { align: "center" });
    doc.setFontSize(10);
    doc.text(artisan.id.substring(0, 8).toUpperCase(), 27, 63, { align: "center" });

    // QR Code
    try {
        const qrDataUrl = await QRCode.toDataURL(`https://karigorhaat.app/artisan/${artisan.id}`);
        doc.addImage(qrDataUrl, "PNG", 19.5, 68, 15, 15);
    } catch (err) {
        console.error("QR Error", err);
    }

    doc.save(`artisan-id-${artisan.name.replace(/\s+/g, '-').toLowerCase()}.pdf`);
}


