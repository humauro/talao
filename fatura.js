// Código QR das faturas portuguesas (Portaria 195/2020): campos "X:valor" separados por *
// A NIF do emitente · D tipo · E estado · F data · G número · H ATCUD · I3..I8 bases e IVA · O total
const KNOWN = {
  500829993: ['Pingo Doce', 'super'], 502011475: ['Continente', 'super'],
  503340855: ['Lidl', 'super'], 502607920: ['Auchan', 'super'], 514038942: ['Mercadona', 'super'],
  500697370: ['Galp', 'fuel'], 500194670: ['BP', 'fuel'], 500246963: ['Repsol', 'fuel'],
};
const DOC_NOTE = {
  CM: 'Isto é uma consulta de mesa, não a fatura final. Se registar as duas, conta a dobrar.',
  RC: 'Isto é um recibo. Confirme que ainda não registou a fatura correspondente.',
  RG: 'Isto é um recibo. Confirme que ainda não registou a fatura correspondente.',
};

function parseFatura(text) {
  const f = {};
  for (const p of String(text).split('*')) { const i = p.indexOf(':'); if (i > 0) f[p.slice(0, i).trim()] = p.slice(i + 1).trim(); }
  if (!/^\d{9}$/.test(f.A || '') || !/^\d{8}$/.test(f.F || '') || !/^-?\d+([.,]\d+)?$/.test(f.O || '')) return null;
  const n = k => ['I', 'J', 'K'].reduce((s, r) => s + (parseFloat((f[r + k] || '0').replace(',', '.')) || 0), 0);
  const type = f.D || '';
  let cents = Math.round(parseFloat(f.O.replace(',', '.')) * 100);
  if (type === 'NC') cents = -Math.abs(cents);
  return {
    nif: f.A, cents, type, void: f.E === 'A',
    date: `${f.F.slice(0, 4)}-${f.F.slice(4, 6)}-${f.F.slice(6)}`,
    doc: `${f.A}|${f.G || f.H || f.F + f.O}`,
    direct: ['FT', 'FS', 'FR', 'ND', 'NC', 'VD'].includes(type),
    note: DOC_NOTE[type] || (['FT', 'FS', 'FR', 'ND', 'NC', 'VD'].includes(type) ? '' : 'Este documento pode não ser uma fatura. Confirme antes de adicionar.'),
    // Palpite pelo IVA: taxa intermédia é típica de restauração, reduzida de supermercado
    guess: n(5) > n(3) && n(5) > 0 ? 'rest' : n(3) > 0 ? 'super' : null,
  };
}

// Leitor: ZXing (WebAssembly) e, se não carregar, jsQR
const Reader = {
  p: null,
  script: src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); }),
  load() {
    return this.p ||= (async () => {
      try {
        await this.script('vendor/zxing.js');
        ZXingWASM.prepareZXingModule({ overrides: { locateFile: (f, b) => f.endsWith('.wasm') ? new URL('vendor/zxing_reader.wasm', document.baseURI).href : b + f } });
        const read = async img => (await ZXingWASM.readBarcodes(img, { formats: ['QRCode'], tryHarder: true, maxNumberOfSymbols: 4 })).map(r => r.text).filter(Boolean);
        await read(new ImageData(32, 32));
        return read;
      } catch {
        await this.script('vendor/jsqr.js');
        return async img => { const r = jsQR(img.data, img.width, img.height); return r?.data ? [r.data] : []; };
      }
    })().catch(e => { this.p = null; throw e; });
  },
};
