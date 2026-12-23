export function formatRupiah(amount) {
  const num = Number(amount) || 0;
  return 'Rp ' + num.toLocaleString('id-ID');
}

export function formatTanggal(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

/**
 * Evaluator aritmatika aman (pengganti eval() untuk kalkulator)
 */
export function evaluateExpression(expr) {
  const cleaned = String(expr || '').replace(/\s+/g, '');
  if (!cleaned || !/^[0-9+\-*/.]+$/.test(cleaned)) {
    throw new Error('Invalid expression');
  }

  // Tokenize angka dan operator
  const tokens = cleaned.match(/(\d+\.?\d*|\.\d+|[+\-*/])/g);
  if (!tokens) throw new Error('Invalid expression');

  // Tangani perkalian & pembagian dulu
  const firstPass = [];
  let i = 0;
  while (i < tokens.length) {
    const token = tokens[i];
    if (token === '*' || token === '/') {
      const prev = Number(firstPass.pop());
      const next = Number(tokens[i + 1]);
      if (Number.isNaN(prev) || Number.isNaN(next)) throw new Error('Invalid');
      if (token === '/' && next === 0) throw new Error('Divide by zero');
      firstPass.push(token === '*' ? prev * next : prev / next);
      i += 2;
    } else {
      firstPass.push(token);
      i += 1;
    }
  }

  // Penjumlahan & pengurangan
  let result = Number(firstPass[0]);
  if (Number.isNaN(result)) throw new Error('Invalid');
  for (let j = 1; j < firstPass.length; j += 2) {
    const op = firstPass[j];
    const next = Number(firstPass[j + 1]);
    if (Number.isNaN(next)) throw new Error('Invalid');
    if (op === '+') result += next;
    else if (op === '-') result -= next;
    else throw new Error('Invalid');
  }

  return Math.round(result * 10000) / 10000;
}
