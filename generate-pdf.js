const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

(async () => {
  try {
    console.log("Démarrage de la conversion PDF exécutive...");
    const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
    
    if (!fs.existsSync(edgePath)) {
      throw new Error("Microsoft Edge introuvable au chemin : " + edgePath);
    }

    const browser = await puppeteer.launch({
      executablePath: edgePath,
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
    });
    
    const page = await browser.newPage();
    const filePath = 'file:///' + path.resolve(__dirname, 'regles_de_gestion_vendam.html').replace(/\\/g, '/');
    console.log("Chargement de la page HTML :", filePath);
    
    await page.goto(filePath, { waitUntil: 'load' });
    
    const outputPath = path.resolve(__dirname, 'Regles_de_Gestion_VENDAM_Suite_Executive.pdf');
    await page.pdf({
      path: outputPath,
      format: 'A4',
      printBackground: true,
      margin: {
        top: '15mm',
        bottom: '15mm',
        left: '15mm',
        right: '15mm'
      }
    });
    
    await browser.close();
    console.log("✅ PDF_SUCCESSFULLY_CREATED:", outputPath);
    const stats = fs.statSync(outputPath);
    console.log("Taille du fichier :", stats.size, "octets");
  } catch (error) {
    console.error("Erreur lors de la génération PDF :", error);
    process.exit(1);
  }
})();
