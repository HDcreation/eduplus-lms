const PDFDocument = require('pdfkit');

exports.exportPaperPDF = (req, res) => {
  try {
    const { paperData } = req.body;

    if (!paperData || !paperData.header) {
      return res.status(400).json({ success: false, message: 'Paper data is missing.' });
    }

    const doc = new PDFDocument({ margin: 40, size: 'A4' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${paperData.header.subject}_Exam_Paper.pdf"`);

    doc.pipe(res);

    // Header Section
    doc.fontSize(16).font('Helvetica-Bold').text(paperData.header.institution, { align: 'center' });
    doc.fontSize(13).font('Helvetica').text(paperData.header.exam, { align: 'center' });
    doc.moveDown(0.5);

    doc.fontSize(10).font('Helvetica-Bold');
    doc.text(`Subject: ${paperData.header.subject}`, 40, doc.y, { continued: true });
    doc.text(`Time: ${paperData.header.time}`, { align: 'right' });

    doc.text(`Class/Grade: ${paperData.header.grade}`, 40, doc.y, { continued: true });
    doc.text(`Max Marks: ${paperData.header.totalMarks}`, { align: 'right' });

    doc.moveDown(0.5);
    doc.moveTo(40, doc.y).lineTo(555, doc.y).stroke();
    doc.moveDown(0.5);

    // General Instructions
    if (paperData.header.generalInstructions?.length) {
      doc.fontSize(9).font('Helvetica-Bold').text('General Instructions:');
      doc.font('Helvetica');
      paperData.header.generalInstructions.forEach((inst, index) => {
        doc.text(`\({index + 1}.\){inst}`);
      });
      doc.moveDown(0.5);
      doc.moveTo(40, doc.y).lineTo(555, doc.y).stroke();
      doc.moveDown(0.8);
    }

    // Sections & Questions
    paperData.sections.forEach((section) => {
      doc.fontSize(11).font('Helvetica-Bold').text(section.sectionName, { underline: true });
      doc.fontSize(9).font('Helvetica-Oblique').text(section.instruction);
      doc.moveDown(0.5);

      section.questions.forEach((q) => {
        doc.fontSize(10).font('Helvetica');
        doc.text(`Q\({q.questionNumber}.\){q.questionText}`, { continued: true });
        doc.font('Helvetica-Bold').text(`  [\({q.marks} Mark\){q.marks > 1 ? 's' : ''}]`, { align: 'right' });

        if (q.options && q.options.length > 0) {
          doc.font('Helvetica');
          q.options.forEach((opt) => {
            doc.text(`    ${opt}`);
          });
        }
        doc.moveDown(0.5);
      });
      doc.moveDown(0.5);
    });

    doc.end();

  } catch (error) {
    console.error('[PDF Export Error]:', error);
    res.status(500).json({ success: false, message: 'PDF creation failed.' });
  }
};