const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');

(async () => {
  const gamePath = 'file://' + path.resolve(__dirname, 'index.html');
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu', '--window-size=1024,1200']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 800, height: 960, deviceScaleFactor: 1.5 });
  await page.goto(gamePath, { waitUntil: 'networkidle0', timeout: 30000 });

  // Attendi che la home sia visibile
  await page.waitForSelector('#homeScreen.show', { timeout: 10000 });

  // Clicca il pulsante GIOCA
  await page.click('#playBtn');

  // Attendi che la schermata di gioco sia visibile (home nascosta)
  await page.waitForFunction(() => !document.getElementById('homeScreen').classList.contains('show'), { timeout: 10000 });

  // Attendi che la griglia e il vassoio siano renderizzati
  await page.waitForSelector('#board .cell', { timeout: 5000 });
  await page.waitForSelector('.slot .piece', { timeout: 5000 });

  // Piccola pausa per rendering completo
  await new Promise(r => setTimeout(r, 800));

  // Opzionale: fai una mossa automatica per mostrare pezzi posizionati
  try {
    // Prendi il primo pezzo e trascinalo in una cella libera (es. riga 4, col 2)
    const board = await page.$('#boardFrame');
    const box = await board.boundingBox();
    const piece = await page.$('.slot[data-i="0"] .piece');
    const pieceBox = await piece.boundingBox();

    // Calcola destinazione: cella (4, 2) -> coordinate centro
    const cellSize = box.width / 8;
    const startX = pieceBox.x + pieceBox.width / 2;
    const startY = pieceBox.y + pieceBox.height / 2;
    const endX = box.x + 2 * cellSize + cellSize / 2;
    const endY = box.y + 4 * cellSize + cellSize / 2;

    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(endX, endY, { steps: 10 });
    await page.mouse.up();
    await new Promise(r => setTimeout(r, 600));

    // Seconda mossa se possibile
    const piece2 = await page.$('.slot[data-i="1"] .piece');
    if (piece2) {
      const piece2Box = await piece2.boundingBox();
      const startX2 = piece2Box.x + piece2Box.width / 2;
      const startY2 = piece2Box.y + piece2Box.height / 2;
      const endX2 = box.x + 5 * cellSize + cellSize / 2;
      const endY2 = box.y + 4 * cellSize + cellSize / 2;
      await page.mouse.move(startX2, startY2);
      await page.mouse.down();
      await page.mouse.move(endX2, endY2, { steps: 10 });
      await page.mouse.up();
      await new Promise(r => setTimeout(r, 600));
    }
  } catch (e) {
    console.log('Mossa automatica fallita, screenshot base:', e.message);
  }

  // Screenshot finale
  await page.screenshot({ path: path.resolve(__dirname, 'gameplay.png'), fullPage: false });
  console.log('Screenshot salvato: gameplay.png');
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });