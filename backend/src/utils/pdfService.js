const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

// Create invoices directory if it doesn't exist
const invoicesDir = path.join(__dirname, '../../invoices');
if (!fs.existsSync(invoicesDir)) {
  fs.mkdirSync(invoicesDir, { recursive: true });
}

const generateInvoicePDF = async (bookingDetails, paymentDetails) => {
  // Use async/await here because we may read hotel settings
  const Hotel = require('../models/Hotel');

  return new Promise(async (resolve, reject) => {
    try {
      const hotel = (await Hotel.findOne().lean()) || {};

      // PDF document
      const doc = new PDFDocument({ size: 'A4', margin: 48 });

      // Invoice numbering (prefer bookingNumber when available)
      const shortId = Math.random().toString(36).substr(2, 6).toUpperCase();
      const invoiceNumber = bookingDetails.bookingNumber ? `INV-${bookingDetails.bookingNumber}` : `INV-${new Date().toISOString().slice(0,10).replace(/-/g,'')}-${shortId}`;
      const filename = `invoice-${invoiceNumber}.pdf`;
      const filepath = path.join(invoicesDir, filename);

      const stream = fs.createWriteStream(filepath);
      doc.pipe(stream);

      const fmt = (v) => typeof v === 'number' ? new Intl.NumberFormat('en-IN').format(v) : v;
      const money = (v) => `₹${new Intl.NumberFormat('en-IN').format(Math.round(v || 0))}`;

      // Header: measured responsive layout (left: hotel name/address, right: invoice meta)
      const headerLeftX = 50;
      const headerRightX = 380;
      const headerTop = 48;

      // Hotel name (left)
      doc.font('Helvetica-Bold').fillColor('#0b2a66').fontSize(20).text(hotel.name || 'Hotel Management System', headerLeftX, headerTop);

      // Hotel address / descriptor (wrap within fixed width)
      doc.font('Helvetica').fontSize(10).fillColor('#444');
      const hotelAddr = hotel.address ? `${hotel.address.street || ''}, ${hotel.address.city || ''}, ${hotel.address.state || ''} ${hotel.address.zipCode || ''}` : (hotel.description || '');
      const addrWidth = 260;
      const addrY = headerTop + 26;
      const addrHeight = hotelAddr ? doc.heightOfString(hotelAddr, { width: addrWidth }) : 0;
      if (hotelAddr) doc.text(hotelAddr, headerLeftX, addrY, { width: addrWidth, align: 'left' });

      // Invoice meta (right) — keep right-aligned and vertically centered to header block
      const metaX = headerRightX;
      doc.font('Helvetica-Bold').fontSize(12).fillColor('#0b2a66').text('INVOICE', metaX, headerTop, { align: 'right' });
      doc.font('Helvetica').fontSize(10).fillColor('#333');
      const metaLine1Y = headerTop + 18;
      doc.text(`Invoice #: ${invoiceNumber}`, metaX, metaLine1Y, { align: 'right' });
      doc.text(`Invoice Date: ${new Date(paymentDetails.createdAt).toLocaleDateString('en-IN')}`, metaX, metaLine1Y + 16, { align: 'right' });
      doc.text(`Booking #: ${bookingDetails.bookingNumber || 'N/A'}`, metaX, metaLine1Y + 32, { align: 'right' });

      // Move cursor to below the taller of address/meta blocks
      const afterHeaderY = Math.max(addrY + addrHeight, metaLine1Y + 48);
      doc.moveTo(48, afterHeaderY).lineTo(547, afterHeaderY).stroke('#e6e9ef');
      doc.y = afterHeaderY + 12; // position for next section


      doc.moveTo(48, doc.y).lineTo(547, doc.y).stroke('#e6e9ef');
      doc.moveDown(1);

      // Billing & Booking columns
      const leftColX = 50;
      const rightColX = 320;
      doc.fontSize(11).fillColor('#0b2a66').font('Helvetica-Bold').text('Bill To', leftColX, doc.y);
      doc.fontSize(11).fillColor('#0b2a66').font('Helvetica-Bold').text('Stay Details', rightColX, doc.y);

      doc.moveDown(0.4);
      doc.fontSize(10).fillColor('#333').font('Helvetica');
      const guest = bookingDetails.guestDetails || {};
      doc.text(`${guest.firstName || ''} ${guest.lastName || ''}`, leftColX, doc.y);
      if (guest.address) doc.text(guest.address, leftColX, doc.y + 14);
      if (guest.email) doc.text(guest.email, leftColX, doc.y + 14);
      if (guest.phone) doc.text(guest.phone, leftColX, doc.y + 28);

      doc.text(`Check-in: ${new Date(bookingDetails.checkInDate).toLocaleDateString('en-IN')}`, rightColX, doc.y);
      doc.text(`Check-out: ${new Date(bookingDetails.checkOutDate).toLocaleDateString('en-IN')}`, rightColX, doc.y + 14);
      doc.text(`Nights: ${bookingDetails.numberOfNights || 1}`, rightColX, doc.y + 28);
      doc.text(`Guests: ${bookingDetails.numberOfGuests || 1}`, rightColX, doc.y + 42);

      doc.moveDown(2);

      // Items table header — measured columns and wrapping description
      const descX = 50;
      const rightMargin = 547;
      const amountColWidth = 100;
      const amountX = rightMargin - amountColWidth + 10; // right-aligned amount column
      const rateColWidth = 90;
      const rateX = amountX - rateColWidth - 12;
      const qtyColWidth = 50;
      const qtyX = rateX - qtyColWidth - 12;
      const descWidth = Math.max(qtyX - descX - 12, 120);
      let lineHeight = 18;

      doc.font('Helvetica-Bold').fontSize(10).fillColor('#0b2a66');
      const headerY = doc.y;
      doc.text('Description', descX, headerY, { width: descWidth });
      doc.text('Qty', qtyX, headerY, { width: qtyColWidth, align: 'right' });
      doc.text('Rate', rateX, headerY, { width: rateColWidth, align: 'right' });
      doc.text('Amount', amountX, headerY, { width: amountColWidth, align: 'right' });

      // thin divider below header
      const ruleY = headerY + lineHeight - 6;
      doc.moveTo(48, ruleY).lineTo(rightMargin, ruleY).lineWidth(0.6).stroke('#eef2fb');

      // Start rows slightly below the rule
      let rowY = ruleY + 10;
      doc.font('Helvetica').fillColor('#333').fontSize(10);

      // helper to render a row and advance y based on wrapped height
      const renderRow = (description, qty, rate, amount) => {
        const descHeight = doc.heightOfString(String(description || ''), { width: descWidth });
        const cellHeight = Math.max(lineHeight, descHeight);
        doc.text(String(description || ''), descX, rowY, { width: descWidth });
        if (qty != null) doc.text(String(qty), qtyX, rowY, { width: qtyColWidth, align: 'right' });
        if (rate != null) doc.text(money(rate), rateX, rowY, { width: rateColWidth, align: 'right' });
        if (amount != null) doc.text(money(amount), amountX, rowY, { width: amountColWidth, align: 'right' });
        rowY += cellHeight + 6;
      };

      // Room line (single, guaranteed)
      const roomRate = Number(bookingDetails.roomPrice || bookingDetails.pricePerNight || 0);
      const nights = Number(bookingDetails.numberOfNights || 1);
      const roomAmount = Math.round(roomRate * nights);
      renderRow(`${bookingDetails.roomId?.roomType || 'Room'} — Room ${bookingDetails.roomId?.roomNumber || ''}`, nights, roomRate, roomAmount);

      // Extra services (if any)
      const extras = bookingDetails.extraServices || [];
      extras.forEach((s) => {
        const qty = Number(s.quantity || 1);
        const price = Number(s.price || 0);
        const total = Math.round((s.total != null) ? s.total : price * qty);
        renderRow(s.serviceName, qty, price, total);
      });

      // Draw a separator before totals
      const separatorY = rowY + 4;
      doc.moveTo(48, separatorY).lineTo(rightMargin, separatorY).lineWidth(0.6).stroke('#e6e9ef');

      // Summary calculations
      const taxPerc = Number(hotel.taxPercentage || 12);
      const svcPerc = Number(hotel.serviceChargePercentage || 5);
      const extrasTotal = extras.reduce((acc, e) => acc + (Number(e.total) || (Number(e.price) || 0) * (Number(e.quantity) || 1)), 0);
      const subtotal = Math.round(roomAmount + extrasTotal - (Number(bookingDetails.discountAmount) || 0));
      const taxAmount = Math.round(subtotal * (taxPerc / 100));
      const svcAmount = Math.round(subtotal * (svcPerc / 100));
      const total = Math.round(subtotal + taxAmount + svcAmount - (Number(bookingDetails.discountAmount) || 0));

      // Prepare summary block and ensure it won't collide with footer
      const summaryStartY = separatorY + 14;
      const summaryLines = [];
      summaryLines.push({ label: 'Subtotal', value: subtotal });
      summaryLines.push({ label: `GST (${taxPerc}%)`, value: taxAmount });
      if (svcPerc > 0) summaryLines.push({ label: `Service Charge (${svcPerc}%)`, value: svcAmount });
      if (Number(bookingDetails.discountAmount)) summaryLines.push({ label: 'Discount', value: -Number(bookingDetails.discountAmount) });

      // Estimate required height for summary
      const summaryLineHeight = 16;
      const summaryHeight = summaryLines.length * summaryLineHeight + 48;

      // If we're too close to the footer, compact the font slightly
      const footerReserve = 140;
      if (summaryStartY + summaryHeight > doc.page.height - doc.page.margins.bottom - footerReserve) {
        doc.fontSize(9);
        lineHeight = 16;
      } else {
        doc.fontSize(10);
      }

      const labelX = rateX;
      const valueX = amountX + amountColWidth - 6;
      let sy = summaryStartY;
      doc.font('Helvetica').fillColor('#333');
      summaryLines.forEach((ln) => {
        const display = ln.value < 0 ? `- ${money(Math.abs(ln.value))}` : money(ln.value);
        doc.text(ln.label, labelX, sy, { width: amountColWidth + rateColWidth, align: 'right' });
        doc.text(display, valueX, sy, { width: amountColWidth, align: 'right' });
        sy += summaryLineHeight;
      });

      // Total — prominent
      doc.moveTo(labelX, sy + 6).lineTo(rightMargin, sy + 6).lineWidth(0.8).stroke('#e6e9ef');
      doc.font('Helvetica-Bold').fontSize(13).fillColor('#0b2a66');
      doc.text('Total', labelX, sy + 14, { width: amountColWidth + rateColWidth, align: 'right' });
      doc.text(money(total), valueX, sy + 14, { width: amountColWidth, align: 'right' });
      const summaryEndY = sy + 14 + 20;


      // Payment block — place below summary and ensure it doesn't overlap footer
      const payY = Math.max(summaryEndY + 18, rowY + 12);
      doc.font('Helvetica-Bold').fontSize(11).fillColor('#0b2a66').text('Payment Details', 50, payY);
      doc.font('Helvetica').fontSize(10).fillColor('#333');
      doc.text(`Method: ${paymentDetails.paymentMethod === 'razorpay' ? 'Razorpay' : 'Pay at hotel / Card'}`, 50, payY + 18);
      if (paymentDetails.transactionDetails?.transactionId) {
        doc.text(`Transaction ID: ${paymentDetails.transactionDetails.transactionId}`, 50, payY + 34, { width: 440 });
      }
      doc.text(`Paid on: ${new Date(paymentDetails.createdAt).toLocaleDateString('en-IN')}`, 50, payY + 54);

      // Footer / notes — anchored to page bottom
      const footerY = doc.page.height - doc.page.margins.bottom - 36;
      doc.fontSize(9).fillColor('#666').text(hotel.name ? `${hotel.name} • ${hotel.phone || ''} • ${hotel.email || ''}` : 'Hotel Management System', 50, footerY - 12, { align: 'center', width: 497 });
      doc.fontSize(8).fillColor('#999').text('This is a system generated invoice. For disputes, contact support within 7 days.', 50, footerY + 6, { align: 'center', width: 497 });

      doc.end();

      stream.on('finish', () => {
        resolve({ success: true, filename, filepath, invoiceNumber, total });
      });

      stream.on('error', (err) => reject(err));
    } catch (err) {
      reject(err);
    }
  });
};

const getInvoiceFile = (filename) => {
  const filepath = path.join(invoicesDir, filename);
  
  if (!fs.existsSync(filepath)) {
    throw new Error('Invoice not found');
  }

  return filepath;
};

module.exports = {
  generateInvoicePDF,
  getInvoiceFile,
};
