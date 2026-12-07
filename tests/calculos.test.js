// Pruebas de los cálculos (sin navegador). Correr con:  node tests/calculos.test.js
// Usan datos inventados: no tocan Supabase ni datos reales.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');

const nada = () => {};
const ctx = vm.createContext({
  console, Math, Date, JSON, Object, Array, String, Number, Set, Promise, isFinite, parseFloat, parseInt,
  window: { addEventListener: nada }, document: { addEventListener: nada, querySelector: () => null },
  navigator: { onLine: true }, matchMedia: () => ({ matches: false, addEventListener: nada })
});
const codigo = ['util', 'estado', 'datos', 'calculos'].map((f) => fs.readFileSync(path.join(__dirname, '..', 'js', f + '.js'), 'utf8')).join('\n');
vm.runInContext(codigo + `
  globalThis.T = { S, idx, reindex, resumen, plan, real, applyOp, montoCuota, venceResumen, cuotaInfo, parseMonto, amtNum, fmt, juntado, porResumen };`, ctx);
const T = ctx.T;

let ok = 0;
function prueba(nombre, fn) { try { fn(); ok++; console.log('  ✓ ' + nombre); } catch (e) { console.error('  ✗ ' + nombre + '\n    ' + e.message); process.exitCode = 1; } }
function datos({ movs = [], pres = [], tarjetas = [], modo = 'basico' } = {}) {
  T.S.modo = modo;
  T.S.data = {
    categorias: [
      { id: 'sueldo', nombre: 'Sueldo', tipo: 'ingreso', grupo: 'fijo' },
      { id: 'alquiler', nombre: 'Alquiler', tipo: 'gasto', grupo: 'fijo' },
      { id: 'comida', nombre: 'Comida', tipo: 'gasto', grupo: 'variable' },
      { id: 'tv', nombre: 'Tele', tipo: 'gasto', grupo: 'cuota', cuota_n: 3, cuota_total: 6, cuota_mes: '2026-12' },
      { id: 'ahorro', nombre: 'Ahorro', tipo: 'ahorro', grupo: 'meta' },
      { id: 'usd', nombre: 'Dólares', tipo: 'ahorro', grupo: 'meta', moneda: 'USD' }
    ],
    presupuesto: pres, movimientos: movs, tarjetas
  };
  T.idx.dirty = true;
}
const mov = (id, fecha, tipo, categoria, monto, extra) => Object.assign({ id, fecha, tipo, categoria, monto, nota: '' }, extra);

console.log('Balance y resumen del mes');
prueba('balance = cobrado − gastado − ahorrado (el retiro vuelve al mes)', () => {
  datos({ movs: [mov('1', '2026-12-01', 'ingreso', 'sueldo', 1000000), mov('2', '2026-12-03', 'gasto', 'comida', 300000), mov('3', '2026-12-04', 'ahorro', 'ahorro', 200000), mov('4', '2026-12-05', 'retiro', 'ahorro', 50000)] });
  const r = T.resumen('2026-12');
  assert.strictEqual(r.ingReal, 1000000); assert.strictEqual(r.gasReal, 300000); assert.strictEqual(r.ahoReal, 150000);
  assert.strictEqual(r.cierreReal, 550000);
});
prueba('los movimientos de otro mes no cuentan', () => {
  datos({ movs: [mov('1', '2026-11-30', 'gasto', 'comida', 999), mov('2', '2026-12-01', 'gasto', 'comida', 100)] });
  assert.strictEqual(T.resumen('2026-12').gasReal, 100);
});
prueba('centavos: se suman sin redondear', () => {
  datos({ movs: [mov('1', '2026-12-01', 'gasto', 'comida', 1234.56), mov('2', '2026-12-02', 'gasto', 'comida', 0.44)] });
  assert.strictEqual(T.resumen('2026-12').gasReal, 1235);
});

console.log('Tarjetas');
const visa = { id: 'visa', nombre: 'Visa', cierre: 25, vence: 5 };
const compra = mov('1', '2026-12-10', 'gasto', 'comida', 1200, { tarjeta: 'visa', cuotas: 3 });
prueba('modo básico: la compra con tarjeta cuenta entera el día de la compra', () => {
  datos({ movs: [compra], tarjetas: [visa] });
  assert.strictEqual(T.resumen('2026-12').gasReal, 1200); assert.strictEqual(T.resumen('2027-01').gasReal, 0);
  assert.strictEqual(T.porResumen(compra), false);
});
prueba('modo avanzado: va al resumen que vence y se reparte en cuotas', () => {
  datos({ movs: [compra], tarjetas: [visa], modo: 'avanzado' });
  assert.strictEqual(T.resumen('2026-12').gasReal, 0);
  assert.deepStrictEqual(['2027-01', '2027-02', '2027-03'].map((m) => T.resumen(m).gasReal), [400, 400, 400]);
  assert.strictEqual(T.porResumen(compra), true);
});
prueba('cierre: lo comprado después del cierre va al resumen siguiente', () => {
  assert.strictEqual(T.venceResumen(visa, '2026-12-25'), '2027-01');
  assert.strictEqual(T.venceResumen(visa, '2026-12-26'), '2027-02');
  assert.strictEqual(T.venceResumen({ cierre: 5, vence: 20 }, '2026-12-03'), '2026-12');
});
prueba('las cuotas suman exacto el total', () => {
  const c = [0, 1, 2].map((i) => T.montoCuota(1000, 3, i));
  assert.deepStrictEqual(c, [333, 333, 334]);
});

console.log('Plan del mes (modo avanzado)');
prueba('un fijo sin pagar se reserva; pagado, cuenta lo real', () => {
  const pres = [{ mes: '2026-12', categoria: 'sueldo', monto: 1000 }, { mes: '2026-12', categoria: 'alquiler', monto: 400 }];
  datos({ pres, movs: [mov('1', '2026-12-01', 'ingreso', 'sueldo', 1000)], modo: 'avanzado' });
  assert.strictEqual(T.resumen('2026-12').libreCobrado, 600);
  datos({ pres, movs: [mov('1', '2026-12-01', 'ingreso', 'sueldo', 1000), mov('2', '2026-12-02', 'gasto', 'alquiler', 450)], modo: 'avanzado' });
  const r = T.resumen('2026-12');
  assert.strictEqual(r.libreCobrado, 550); assert.strictEqual(r.cierreReal, 550);
});
prueba('ahorro: usa lo planificado hasta que cargás un ahorro', () => {
  const pres = [{ mes: '2026-12', categoria: 'ahorro', monto: 300 }];
  datos({ pres, modo: 'avanzado' }); assert.strictEqual(T.resumen('2026-12').ahoEff, 300);
  datos({ pres, movs: [mov('1', '2026-12-01', 'ahorro', 'ahorro', 100)], modo: 'avanzado' }); assert.strictEqual(T.resumen('2026-12').ahoEff, 100);
});
prueba('cuota: en qué cuota vas y cuándo termina', () => {
  datos();
  const ci = T.cuotaInfo(T.S.data.categorias[3], '2027-02');
  assert.strictEqual(ci.n, 5); assert.strictEqual(ci.fin, '2027-03'); assert.strictEqual(ci.activa, true);
});
prueba('fijar presupuesto en un rango, y 0 lo saca', () => {
  datos();
  T.applyOp(T.S.data, { a: 'fijarPresupuesto', categoria: 'alquiler', monto: 500, desde: '2026-11', hasta: '2027-01' });
  T.idx.dirty = true; assert.deepStrictEqual(['2026-11', '2026-12', '2027-01', '2027-02'].map((m) => T.plan(m, 'alquiler')), [500, 500, 500, 0]);
  T.applyOp(T.S.data, { a: 'fijarPresupuesto', categoria: 'alquiler', monto: 0, desde: '2026-12', hasta: '2026-12' });
  T.idx.dirty = true; assert.strictEqual(T.plan('2026-12', 'alquiler'), 0); assert.strictEqual(T.plan('2026-11', 'alquiler'), 500);
});

console.log('Dólares y montos');
prueba('cuenta en dólares: suma los dólares, no los pesos', () => {
  datos({ movs: [mov('1', '2026-10-01', 'ahorro', 'usd', 120000, { monto_usd: 100 }), mov('2', '2026-11-01', 'retiro', 'usd', 30000, { monto_usd: 25.5 })] });
  assert.strictEqual(T.juntado(T.S.data.categorias[5]), 74.5);
});
prueba('pegar montos copiados de cualquier lado', () => {
  const casos = { '$ 12.345,67': 12345.67, '12345.67': 12345.67, '12,345.67': 12345.67, '700.000': 700000, '1.500': 1500, '25,5': 25.5, 'hola': null };
  for (const [t, v] of Object.entries(casos)) assert.strictEqual(T.parseMonto(t), v, t);
});
prueba('la plata se muestra con centavos solo si los tiene', () => {
  assert.strictEqual(T.fmt(669250.5), '$ 669.250,50'); assert.strictEqual(T.fmt(-1000), '− $ 1.000'); assert.strictEqual(T.fmt(0.004), '$ 0');
});
prueba('el monto con coma de la calculadora', () => {
  assert.strictEqual(T.amtNum('1234,5'), 1234.5); assert.strictEqual(T.amtNum('0'), 0);
});

console.log(process.exitCode ? '\nHay pruebas que fallaron.' : `\nTodo bien: ${ok} pruebas.`);
